import { eq } from "drizzle-orm";
import { z } from "zod";
import { requireUser } from "@/lib/auth/session";
import { ENQUIRY_STATUS_LABEL } from "@/lib/constants";
import { db, t } from "@/lib/db";
import { notifyUser } from "@/lib/notify";
import { badRequest, forbidden, handler, json, notFound, readJson } from "@/lib/server/api";

const body = z.object({
  status: z.enum(["new", "contacted", "in_progress", "closed"]).optional(),
  ownerNote: z.string().trim().max(2000).nullable().optional(),
  assignedToId: z.uuid().nullable().optional(),
});

/** Owner/agent updates status and notes; administrators can also assign enquiries. */
export const PATCH = handler(async (req: Request, { params }: { params: Promise<{ id: string }> }) => {
  const user = await requireUser();
  const { id } = await params;
  const d = await readJson(req, body);
  const [e] = await db
    .select({ e: t.enquiries, title: t.properties.title })
    .from(t.enquiries)
    .innerJoin(t.properties, eq(t.enquiries.propertyId, t.properties.id))
    .where(eq(t.enquiries.id, id))
    .limit(1);
  if (!e) throw notFound("Enquiry not found.");
  const admin = user.roles.includes("admin");
  const canEdit = admin || e.e.ownerId === user.id || e.e.assignedToId === user.id;
  if (!canEdit) throw forbidden();
  if (d.assignedToId !== undefined && !admin) throw forbidden("Only administrators can assign enquiries.");

  const patch: Partial<typeof t.enquiries.$inferInsert> = { updatedAt: new Date() };
  if (d.status) patch.status = d.status;
  if (d.ownerNote !== undefined) patch.ownerNote = d.ownerNote;
  if (d.assignedToId !== undefined) {
    if (d.assignedToId) {
      const roles = await db.select({ role: t.userRoles.role }).from(t.userRoles).where(eq(t.userRoles.userId, d.assignedToId));
      if (!roles.some((r) => r.role === "admin" || r.role === "agent")) throw badRequest("Enquiries can be assigned to agents or administrators only.");
    }
    patch.assignedToId = d.assignedToId;
  }
  await db.update(t.enquiries).set(patch).where(eq(t.enquiries.id, id));

  if (d.status && d.status !== e.e.status && e.e.userId)
    await notifyUser(e.e.userId, {
      type: "enquiry_updated",
      title: "Enquiry updated",
      body: `Your enquiry about "${e.title}" is now: ${ENQUIRY_STATUS_LABEL[d.status]}.`,
      link: "/dashboard/enquiries",
      channels: [],
    });
  if (d.assignedToId && d.assignedToId !== e.e.assignedToId)
    await notifyUser(d.assignedToId, {
      type: "enquiry_assigned",
      title: "Enquiry assigned to you",
      body: `${e.e.name}'s enquiry about "${e.title}" (${e.e.reference}) was assigned to you.`,
      link: "/dashboard/enquiries?tab=received",
    });
  return json({ ok: true });
});
