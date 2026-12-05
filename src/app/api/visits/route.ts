import { and, eq, gt, sql } from "drizzle-orm";
import { z } from "zod";
import { randomReference } from "@/lib/auth/crypto";
import { getCurrentUser } from "@/lib/auth/session";
import { TIME_SLOTS, VISIT_BOOKING_DAYS_AHEAD, slotLabel } from "@/lib/constants";
import { db, t } from "@/lib/db";
import { formatDate, normalizePhone } from "@/lib/format";
import { notifyContact, notifyUser } from "@/lib/notify";
import { badRequest, conflict, handler, json, notFound, pgErrorCode, readJson } from "@/lib/server/api";
import { assertPhoneVerified } from "@/lib/server/contact";
import { rateLimit } from "@/lib/server/rate-limit";
import { addDays, istMinutesNow, istToday, slotStartMinutes } from "@/lib/server/time";

const body = z.object({
  propertyId: z.uuid(),
  visitDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  timeSlot: z.enum(TIME_SLOTS),
  visitorName: z.string().trim().min(2, "Enter your name").max(120),
  phone: z.string().max(20),
  email: z.email().max(255).nullable().optional().or(z.literal("")),
  visitorsCount: z.number().int().min(1).max(10).default(1),
  message: z.string().trim().max(1000).nullable().optional(),
  verificationToken: z.string().max(1000).nullable().optional(),
});

/** Request a property visit. Stored as "pending" until the owner/agent responds. */
export const POST = handler(async (req: Request) => {
  const user = await getCurrentUser();
  const d = await readJson(req, body);
  const phone = normalizePhone(d.phone);
  if (!phone) throw badRequest("Enter a valid 10-digit mobile number.");
  assertPhoneVerified(user, phone, d.verificationToken);
  rateLimit(`visit:${phone}`, 6, 24 * 3600_000);

  const today = istToday();
  if (d.visitDate < today || d.visitDate > addDays(today, VISIT_BOOKING_DAYS_AHEAD)) throw badRequest("Choose a date within the next 30 days.");
  if (d.visitDate === today && slotStartMinutes(d.timeSlot) <= istMinutesNow() + 60) throw badRequest("That time has passed — choose a later slot.");

  const [p] = await db
    .select({ id: t.properties.id, title: t.properties.title, ownerId: t.properties.ownerId, status: t.properties.status, code: t.properties.listingCode })
    .from(t.properties)
    .where(eq(t.properties.id, d.propertyId))
    .limit(1);
  if (!p || p.status !== "approved") throw notFound("This property is not accepting visits.");
  if (user?.id === p.ownerId) throw badRequest("You can't book a visit to your own listing.");

  // One active request per visitor per property
  const [dup] = await db
    .select({ id: t.visitBookings.id })
    .from(t.visitBookings)
    .where(
      and(
        eq(t.visitBookings.propertyId, p.id),
        eq(t.visitBookings.phone, phone),
        sql`${t.visitBookings.status} in ('pending','confirmed','rescheduled')`,
        gt(t.visitBookings.visitDate, addDays(today, -1)),
      ),
    )
    .limit(1);
  if (dup) throw conflict("You already have an upcoming visit request for this property.");

  let reference = "";
  try {
    reference = randomReference("VIS");
    await db.insert(t.visitBookings).values({
      reference,
      propertyId: p.id,
      ownerId: p.ownerId,
      userId: user?.id ?? null,
      visitorName: d.visitorName,
      phone,
      email: d.email || null,
      visitDate: d.visitDate,
      timeSlot: d.timeSlot,
      visitorsCount: d.visitorsCount,
      message: d.message || null,
      phoneVerified: true,
    });
  } catch (e) {
    if (pgErrorCode(e) === "23505") throw conflict("Sorry, that slot was just booked. Please choose another time.");
    throw e;
  }

  const when = `${formatDate(d.visitDate)}, ${slotLabel(d.timeSlot)}`;
  await notifyUser(p.ownerId, {
    type: "visit_requested",
    title: "New visit request",
    body: `${d.visitorName} would like to visit "${p.title}" on ${when}. Please confirm, reschedule or decline.`,
    link: "/dashboard/visits?tab=requests",
  });
  const ack = {
    type: "visit_acknowledged" as const,
    title: "Visit request received",
    body: `Your request to visit "${p.title}" on ${when} was sent to the owner (ref ${reference}). You'll be notified when they respond.`,
    link: user ? "/dashboard/visits" : `/track?ref=${reference}`,
  };
  if (user) await notifyUser(user.id, ack);
  else await notifyContact({ email: d.email, phone }, ack);

  return json({ reference, status: "pending" }, 201);
});
