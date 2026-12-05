import { eq } from "drizzle-orm";
import { z } from "zod";
import { requireUser } from "@/lib/auth/session";
import { db, t } from "@/lib/db";
import type { ListingStatus } from "@/lib/db/schema";
import { badRequest, forbidden, handler, json, notFound, readJson } from "@/lib/server/api";
import { canManage } from "@/lib/server/listing";

const body = z.object({ action: z.enum(["deactivate", "reactivate", "close"]) });

/** Owner availability controls: deactivate, reactivate, or mark as sold / rented / leased. */
export const PATCH = handler(async (req: Request, { params }: { params: Promise<{ id: string }> }) => {
  const user = await requireUser();
  const { id } = await params;
  const [p] = await db.select().from(t.properties).where(eq(t.properties.id, id)).limit(1);
  if (!p) throw notFound("Listing not found.");
  if (!canManage(user, p)) throw forbidden();
  const { action } = await readJson(req, body);

  let status: ListingStatus;
  const patch: Partial<typeof t.properties.$inferInsert> = { updatedAt: new Date() };
  if (action === "deactivate") {
    if (!["approved", "pending"].includes(p.status)) throw badRequest("Only live or pending listings can be deactivated.");
    status = "inactive";
  } else if (action === "reactivate") {
    if (!["inactive", "sold", "rented", "leased"].includes(p.status)) throw badRequest("This listing is already active.");
    // Previously approved listings go straight back live; others return to the review queue.
    status = p.approvedAt ? "approved" : "pending";
    patch.closedAt = null;
  } else {
    if (p.status !== "approved" && p.status !== "inactive") throw badRequest("Only live listings can be marked as closed.");
    status = p.purpose === "sale" ? "sold" : p.purpose === "rent" ? "rented" : "leased";
    patch.closedAt = new Date();
  }
  await db.update(t.properties).set({ ...patch, status }).where(eq(t.properties.id, p.id));
  return json({ ok: true, status });
});
