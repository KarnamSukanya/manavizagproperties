import { eq } from "drizzle-orm";
import { z } from "zod";
import { hashPassword } from "@/lib/auth/crypto";
import { checkVerificationToken, parseOtpTarget } from "@/lib/auth/otp";
import { createSession, destroyAllSessions } from "@/lib/auth/session";
import { db, t } from "@/lib/db";
import { badRequest, handler, json, notFound, readJson } from "@/lib/server/api";

const body = z.object({
  target: z.string().min(3).max(255),
  verificationToken: z.string().max(1000),
  password: z.string().min(8, "Password must be at least 8 characters").max(200),
});

export const POST = handler(async (req: Request) => {
  const d = await readJson(req, body);
  const parsed = parseOtpTarget(d.target);
  if (!checkVerificationToken(d.verificationToken, "reset", parsed.target)) throw badRequest("Your verification has expired. Please request a new code.");
  const column = parsed.channel === "sms" ? t.users.phone : t.users.email;
  const [user] = await db.select({ id: t.users.id }).from(t.users).where(eq(column, parsed.target)).limit(1);
  if (!user) throw notFound("Account not found.");
  await db.update(t.users).set({ passwordHash: await hashPassword(d.password), updatedAt: new Date() }).where(eq(t.users.id, user.id));
  await destroyAllSessions(user.id);
  await createSession(user.id);
  return json({ ok: true });
});
