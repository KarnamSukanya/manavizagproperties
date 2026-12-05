import { eq } from "drizzle-orm";
import { z } from "zod";
import { verifyPassword } from "@/lib/auth/crypto";
import { createSession } from "@/lib/auth/session";
import { db, t } from "@/lib/db";
import { normalizePhone } from "@/lib/format";
import { HttpError, clientIp, handler, json, readJson } from "@/lib/server/api";
import { rateLimit } from "@/lib/server/rate-limit";

const body = z.object({ identifier: z.string().trim().min(3).max(255), password: z.string().min(1).max(200) });

export const POST = handler(async (req: Request) => {
  const { identifier, password } = await readJson(req, body);
  rateLimit(`login:${clientIp(req)}`, 20, 15 * 60_000);
  rateLimit(`login-id:${identifier.toLowerCase()}`, 8, 15 * 60_000);
  const isEmail = identifier.includes("@");
  const phone = isEmail ? null : normalizePhone(identifier);
  const [user] = await db
    .select({ id: t.users.id, passwordHash: t.users.passwordHash, status: t.users.status })
    .from(t.users)
    .where(isEmail ? eq(t.users.email, identifier.toLowerCase()) : eq(t.users.phone, phone ?? "-"))
    .limit(1);
  const ok = user ? await verifyPassword(password, user.passwordHash) : false;
  if (!user || !ok) throw new HttpError(401, "Incorrect email/mobile or password.");
  if (user.status !== "active") throw new HttpError(403, "This account is suspended. Please contact support.");
  await createSession(user.id);
  return json({ ok: true });
});
