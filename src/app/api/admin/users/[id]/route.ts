import { eq } from "drizzle-orm";
import { z } from "zod";
import { destroyAllSessions, requireAdmin } from "@/lib/auth/session";
import { db, t } from "@/lib/db";
import { badRequest, handler, json, notFound, readJson } from "@/lib/server/api";

const body = z.object({
  status: z.enum(["active", "suspended", "blocked"]).optional(),
  statusReason: z.string().trim().max(500).nullable().optional(),
  roles: z.array(z.enum(["buyer", "tenant", "owner", "agent", "admin"])).optional(),
  verifyEmail: z.boolean().optional(),
  verifyPhone: z.boolean().optional(),
});

export const PATCH = handler(async (req: Request, { params }: { params: Promise<{ id: string }> }) => {
  const admin = await requireAdmin();
  const { id } = await params;
  const d = await readJson(req, body);
  const [u] = await db.select({ id: t.users.id }).from(t.users).where(eq(t.users.id, id)).limit(1);
  if (!u) throw notFound("User not found.");
  if (id === admin.id && (d.status && d.status !== "active")) throw badRequest("You can't suspend your own account.");
  if (id === admin.id && d.roles && !d.roles.includes("admin")) throw badRequest("You can't remove your own administrator role.");

  const patch: Partial<typeof t.users.$inferInsert> = { updatedAt: new Date() };
  if (d.status) {
    patch.status = d.status;
    patch.statusReason = d.status === "active" ? null : (d.statusReason ?? null);
  }
  if (d.verifyEmail !== undefined) patch.emailVerifiedAt = d.verifyEmail ? new Date() : null;
  if (d.verifyPhone !== undefined) patch.phoneVerifiedAt = d.verifyPhone ? new Date() : null;
  await db.update(t.users).set(patch).where(eq(t.users.id, id));
  if (d.status && d.status !== "active") await destroyAllSessions(id);
  if (d.roles) {
    if (!d.roles.length) throw badRequest("A user needs at least one role.");
    await db.delete(t.userRoles).where(eq(t.userRoles.userId, id));
    await db.insert(t.userRoles).values(d.roles.map((role) => ({ userId: id, role })));
  }
  return json({ ok: true });
});
