import { eq } from "drizzle-orm";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/session";
import { db, t } from "@/lib/db";
import { badRequest, handler, json, notFound, readJson } from "@/lib/server/api";
import { notifyUser } from "@/lib/notify";
import { propertyHref } from "@/lib/format";

const body = z.object({
  action: z.enum(["approve", "reject", "unpublish", "feature", "unfeature", "verify", "unverify"]),
  note: z.string().trim().max(2000).nullable().optional(),
});

type Ctx = { params: Promise<{ id: string }> };

export const PATCH = handler(async (req: Request, { params }: Ctx) => {
  const admin = await requireAdmin();
  const { id } = await params;
  const { action, note } = await readJson(req, body);
  const [p] = await db.select().from(t.properties).where(eq(t.properties.id, id)).limit(1);
  if (!p) throw notFound("Listing not found.");

  const patch: Partial<typeof t.properties.$inferInsert> = { updatedAt: new Date() };
  switch (action) {
    case "approve":
      if (!["pending", "rejected", "inactive"].includes(p.status)) throw badRequest("Only pending, rejected or deactivated listings can be approved.");
      Object.assign(patch, { status: "approved", approvedAt: new Date(), approvedById: admin.id, rejectionReason: null });
      break;
    case "reject":
      if (!note) throw badRequest("Please give the owner a reason for rejection.");
      Object.assign(patch, { status: "rejected", rejectionReason: note, isFeatured: false });
      break;
    case "unpublish":
      Object.assign(patch, { status: "inactive", isFeatured: false });
      break;
    case "feature":
      if (p.status !== "approved") throw badRequest("Only live listings can be featured.");
      patch.isFeatured = true;
      break;
    case "unfeature":
      patch.isFeatured = false;
      break;
    case "verify":
      Object.assign(patch, { isVerified: true, verifiedAt: new Date(), verificationNote: note || null });
      break;
    case "unverify":
      Object.assign(patch, { isVerified: false, verifiedAt: null, verificationNote: note || null });
      break;
  }
  await db.update(t.properties).set(patch).where(eq(t.properties.id, id));
  const logAction = ({ approve: "approved", reject: "rejected", unpublish: "unpublished", feature: "featured", unfeature: "unfeatured", verify: "verified", unverify: "unverified" } as const)[action];
  await db.insert(t.listingApprovals).values({ propertyId: id, actorId: admin.id, action: logAction, note: note || null });

  if (action === "approve")
    await notifyUser(p.ownerId, {
      type: "listing_approved",
      title: "Your listing is live",
      body: `"${p.title}" (${p.listingCode}) was approved and now appears in search.`,
      link: propertyHref(p),
    });
  if (action === "reject")
    await notifyUser(p.ownerId, {
      type: "listing_rejected",
      title: "Listing needs changes",
      body: `"${p.title}" (${p.listingCode}) was not approved: ${note}. Edit and resubmit it from your dashboard.`,
      link: `/dashboard/listings/${p.id}/edit`,
    });
  if (action === "unpublish")
    await notifyUser(p.ownerId, {
      type: "listing_updated",
      title: "Listing unpublished",
      body: `"${p.title}" was unpublished by an administrator${note ? `: ${note}` : "."}`,
      link: "/dashboard/listings",
    });
  return json({ ok: true });
});

export const DELETE = handler(async (_req: Request, { params }: Ctx) => {
  await requireAdmin();
  const { id } = await params;
  const [p] = await db.select({ ownerId: t.properties.ownerId, title: t.properties.title }).from(t.properties).where(eq(t.properties.id, id)).limit(1);
  if (!p) throw notFound("Listing not found.");
  await db.delete(t.properties).where(eq(t.properties.id, id));
  await notifyUser(p.ownerId, { type: "listing_updated", title: "Listing removed", body: `"${p.title}" was removed by an administrator.`, link: "/dashboard/listings" });
  return json({ ok: true });
});
