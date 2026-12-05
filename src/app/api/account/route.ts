import { eq } from "drizzle-orm";
import { z } from "zod";
import { hashPassword, verifyPassword } from "@/lib/auth/crypto";
import { addRoles, requireUser } from "@/lib/auth/session";
import { db, t } from "@/lib/db";
import { and, inArray } from "drizzle-orm";
import { badRequest, handler, json, readJson } from "@/lib/server/api";

const body = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  roles: z.array(z.enum(["buyer", "tenant", "owner", "agent"])).optional(),
  currentPassword: z.string().max(200).optional(),
  newPassword: z.string().min(8, "Password must be at least 8 characters").max(200).optional(),
  preferences: z
    .object({ inAppEnabled: z.boolean(), emailEnabled: z.boolean(), smsEnabled: z.boolean(), whatsappEnabled: z.boolean() })
    .optional(),
});

/** Profile name, roles (non-admin), password and notification preferences. Contact changes go through OTP (change_contact). */
export const PATCH = handler(async (req: Request) => {
  const user = await requireUser();
  const d = await readJson(req, body);
  if (d.name) await db.update(t.users).set({ name: d.name, updatedAt: new Date() }).where(eq(t.users.id, user.id));
  if (d.roles) {
    if (!d.roles.length) throw badRequest("Keep at least one role.");
    const selectable = ["buyer", "tenant", "owner", "agent"] as const;
    await db.delete(t.userRoles).where(and(eq(t.userRoles.userId, user.id), inArray(t.userRoles.role, [...selectable])));
    await addRoles(user.id, d.roles);
  }
  if (d.newPassword) {
    if (user.hasPassword) {
      const [row] = await db.select({ hash: t.users.passwordHash }).from(t.users).where(eq(t.users.id, user.id)).limit(1);
      if (!(await verifyPassword(d.currentPassword ?? "", row?.hash))) throw badRequest("Your current password is incorrect.");
    }
    await db.update(t.users).set({ passwordHash: await hashPassword(d.newPassword), updatedAt: new Date() }).where(eq(t.users.id, user.id));
  }
  if (d.preferences)
    await db
      .insert(t.notificationPreferences)
      .values({ userId: user.id, ...d.preferences })
      .onConflictDoUpdate({ target: t.notificationPreferences.userId, set: { ...d.preferences, updatedAt: new Date() } });
  return json({ ok: true });
});
