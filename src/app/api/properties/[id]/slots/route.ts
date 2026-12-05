import { and, eq, inArray } from "drizzle-orm";
import { TIME_SLOTS, VISIT_BOOKING_DAYS_AHEAD } from "@/lib/constants";
import { db, t } from "@/lib/db";
import { badRequest, handler, json, notFound } from "@/lib/server/api";
import { addDays, istMinutesNow, istToday, slotStartMinutes } from "@/lib/server/time";

/** Available visit slots for a date (booked and past slots are unavailable). */
export const GET = handler(async (req: Request, { params }: { params: Promise<{ id: string }> }) => {
  const { id } = await params;
  const date = new URL(req.url).searchParams.get("date") ?? "";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw badRequest("Invalid date.");
  const [p] = await db.select({ status: t.properties.status }).from(t.properties).where(eq(t.properties.id, id)).limit(1);
  if (!p || p.status !== "approved") throw notFound("This property is not accepting visits.");

  const today = istToday();
  if (date < today || date > addDays(today, VISIT_BOOKING_DAYS_AHEAD)) return json({ slots: TIME_SLOTS.map((slot) => ({ slot, available: false })) });
  const booked = await db
    .select({ slot: t.visitBookings.timeSlot })
    .from(t.visitBookings)
    .where(
      and(
        eq(t.visitBookings.propertyId, id),
        eq(t.visitBookings.visitDate, date),
        inArray(t.visitBookings.status, ["pending", "confirmed", "rescheduled"]),
      ),
    );
  const taken = new Set(booked.map((b) => b.slot));
  const now = istMinutesNow();
  return json({
    slots: TIME_SLOTS.map((slot) => ({
      slot,
      available: !taken.has(slot) && (date > today || slotStartMinutes(slot) > now + 60),
    })),
  });
});
