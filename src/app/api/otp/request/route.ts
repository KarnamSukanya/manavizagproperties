import { eq } from "drizzle-orm";
import { z } from "zod";
import { OTP_PURPOSES, parseOtpTarget, requestOtp } from "@/lib/auth/otp";
import { getCurrentUser } from "@/lib/auth/session";
import { db, t } from "@/lib/db";
import { clientIp, conflict, handler, json, notFound, readJson, unauthorized } from "@/lib/server/api";
import { rateLimit } from "@/lib/server/rate-limit";

const body = z.object({ target: z.string().min(3).max(255), purpose: z.enum(OTP_PURPOSES) });

export const POST = handler(async (req: Request) => {
  const ip = clientIp(req);
  rateLimit(`otp-ip:${ip}`, 12, 15 * 60_000);
  const { target, purpose } = await readJson(req, body);
  const parsed = parseOtpTarget(target);
  const column = parsed.channel === "sms" ? t.users.phone : t.users.email;
  const [existing] = await db.select({ id: t.users.id }).from(t.users).where(eq(column, parsed.target)).limit(1);

  if ((purpose === "login" || purpose === "reset") && !existing)
    throw notFound(`No account found for this ${parsed.channel === "sms" ? "mobile number" : "email"}. Please register first.`);
  if (purpose === "register" && existing) throw conflict(`This ${parsed.channel === "sms" ? "mobile number" : "email"} is already registered. Please log in.`);
  if (purpose === "change_contact") {
    const user = await getCurrentUser();
    if (!user) throw unauthorized();
    if (existing && existing.id !== user.id) throw conflict("That contact is already used by another account.");
  }
  const result = await requestOtp(parsed.target, purpose, ip);
  return json(result);
});
