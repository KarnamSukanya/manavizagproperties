import { eq } from "drizzle-orm";
import { z } from "zod";
import { OTP_PURPOSES, issueVerificationToken, verifyOtp } from "@/lib/auth/otp";
import { createSession, getCurrentUser } from "@/lib/auth/session";
import { db, t } from "@/lib/db";
import { clientIp, conflict, forbidden, handler, json, notFound, readJson, unauthorized } from "@/lib/server/api";
import { rateLimit } from "@/lib/server/rate-limit";

const body = z.object({ target: z.string().min(3).max(255), purpose: z.enum(OTP_PURPOSES), code: z.string().max(6) });

export const POST = handler(async (req: Request) => {
  rateLimit(`otp-verify:${clientIp(req)}`, 30, 15 * 60_000);
  const { target, purpose, code } = await readJson(req, body);
  const verified = await verifyOtp(target, purpose, code);
  const column = verified.channel === "sms" ? t.users.phone : t.users.email;
  const verifiedCol = verified.channel === "sms" ? { phoneVerifiedAt: new Date() } : { emailVerifiedAt: new Date() };

  if (purpose === "login") {
    const [user] = await db.select({ id: t.users.id, status: t.users.status }).from(t.users).where(eq(column, verified.target)).limit(1);
    if (!user) throw notFound("No account found. Please register first.");
    if (user.status !== "active") throw forbidden("This account is suspended. Please contact support.");
    await db.update(t.users).set(verifiedCol).where(eq(t.users.id, user.id));
    await createSession(user.id);
    return json({ ok: true, loggedIn: true });
  }

  if (purpose === "change_contact") {
    const me = await getCurrentUser();
    if (!me) throw unauthorized();
    const [other] = await db.select({ id: t.users.id }).from(t.users).where(eq(column, verified.target)).limit(1);
    if (other && other.id !== me.id) throw conflict("That contact is already used by another account.");
    await db
      .update(t.users)
      .set(verified.channel === "sms" ? { phone: verified.target, ...verifiedCol, updatedAt: new Date() } : { email: verified.target, ...verifiedCol, updatedAt: new Date() })
      .where(eq(t.users.id, me.id));
    return json({ ok: true, target: verified.target });
  }

  // Signed-in users who verify their own account number get it marked verified.
  const me = await getCurrentUser();
  if (me && purpose === "verify_contact" && ((verified.channel === "sms" && me.phone === verified.target) || (verified.channel === "email" && me.email === verified.target)))
    await db.update(t.users).set(verifiedCol).where(eq(t.users.id, me.id));

  return json({ ok: true, target: verified.target, verificationToken: issueVerificationToken(verified.target, purpose) });
});
