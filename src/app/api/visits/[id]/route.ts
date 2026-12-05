import { eq } from "drizzle-orm";
import { z } from "zod";
import { requireUser } from "@/lib/auth/session";
import { TIME_SLOTS, VISIT_BOOKING_DAYS_AHEAD, slotLabel } from "@/lib/constants";
import { db, t } from "@/lib/db";
import type { VisitStatus } from "@/lib/db/schema";
import { formatDate } from "@/lib/format";
import { notifyContact, notifyUser, type NotificationInput } from "@/lib/notify";
import { badRequest, conflict, forbidden, handler, json, notFound, pgErrorCode, readJson } from "@/lib/server/api";
import { addDays, istToday } from "@/lib/server/time";

const body = z.object({
  action: z.enum(["confirm", "reschedule", "cancel", "complete"]),
  visitDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  timeSlot: z.enum(TIME_SLOTS).optional(),
  note: z.string().trim().max(1000).nullable().optional(),
});

/**
 * Owner / agent (or admin): confirm, reschedule, decline (cancel) or mark completed.
 * Visitor: cancel their own request.
 */
export const PATCH = handler(async (req: Request, { params }: { params: Promise<{ id: string }> }) => {
  const user = await requireUser();
  const { id } = await params;
  const d = await readJson(req, body);
  const [v] = await db
    .select({ v: t.visitBookings, title: t.properties.title })
    .from(t.visitBookings)
    .innerJoin(t.properties, eq(t.visitBookings.propertyId, t.properties.id))
    .where(eq(t.visitBookings.id, id))
    .limit(1);
  if (!v) throw notFound("Visit request not found.");
  const b = v.v;
  const isOwner = b.ownerId === user.id || user.roles.includes("admin");
  const isVisitor = b.userId === user.id || (user.phoneVerified && user.phone === b.phone);
  if (!isOwner && !isVisitor) throw forbidden();
  if (["completed", "cancelled"].includes(b.status)) throw badRequest("This visit is already closed.");

  let status: VisitStatus = b.status;
  const patch: Partial<typeof t.visitBookings.$inferInsert> = { updatedAt: new Date() };
  if (d.action === "cancel") {
    status = "cancelled";
    patch.cancelledBy = isOwner && b.userId !== user.id ? "owner" : "visitor";
    patch.cancelReason = d.note || null;
  } else {
    if (!isOwner) throw forbidden("Only the owner or agent can do that.");
    if (d.action === "confirm") status = "confirmed";
    if (d.action === "complete") {
      if (b.visitDate > istToday()) throw badRequest("A visit can be marked completed on or after its date.");
      status = "completed";
    }
    if (d.action === "reschedule") {
      if (!d.visitDate || !d.timeSlot) throw badRequest("Choose a new date and time.");
      const today = istToday();
      if (d.visitDate < today || d.visitDate > addDays(today, VISIT_BOOKING_DAYS_AHEAD)) throw badRequest("Choose a date within the next 30 days.");
      status = "rescheduled";
      patch.previousDate = b.visitDate;
      patch.previousSlot = b.timeSlot;
      patch.visitDate = d.visitDate;
      patch.timeSlot = d.timeSlot;
    }
    if (d.note) patch.ownerNote = d.note;
  }

  try {
    await db.update(t.visitBookings).set({ ...patch, status }).where(eq(t.visitBookings.id, b.id));
  } catch (e) {
    if (pgErrorCode(e) === "23505") throw conflict("That slot is already booked for this property. Choose another time.");
    throw e;
  }

  const when = `${formatDate(patch.visitDate ?? b.visitDate)}, ${slotLabel(patch.timeSlot ?? b.timeSlot)}`;
  const messages: Record<VisitStatus, NotificationInput | null> = {
    pending: null,
    confirmed: { type: "visit_confirmed", title: "Visit confirmed", body: `Your visit to "${v.title}" on ${when} is confirmed (ref ${b.reference}).` },
    rescheduled: {
      type: "visit_rescheduled",
      title: "Visit rescheduled",
      body: `The owner proposed a new time for your visit to "${v.title}": ${when}.${d.note ? ` Note: ${d.note}` : ""}`,
    },
    completed: { type: "visit_completed", title: "Visit completed", body: `Thanks for visiting "${v.title}". We hope it went well.`, channels: ["email"] },
    cancelled: {
      type: "visit_cancelled",
      title: "Visit cancelled",
      body: `The visit to "${v.title}" on ${when} was cancelled${patch.cancelledBy === "owner" ? " by the owner" : ""}.${d.note ? ` Reason: ${d.note}` : ""}`,
    },
  };
  const msg = messages[status];
  if (msg) {
    if (patch.cancelledBy === "visitor") {
      await notifyUser(b.ownerId, { ...msg, title: "Visit cancelled by visitor", body: `${b.visitorName} cancelled their visit to "${v.title}" on ${when}.`, link: "/dashboard/visits?tab=requests" });
    } else if (b.userId) {
      await notifyUser(b.userId, { ...msg, link: "/dashboard/visits" });
    } else {
      await notifyContact({ email: b.email, phone: b.phone }, { ...msg, link: `/track?ref=${b.reference}` });
    }
  }
  return json({ ok: true, status });
});
