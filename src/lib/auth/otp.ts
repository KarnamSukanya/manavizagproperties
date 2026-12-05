import "server-only";
import { and, desc, eq, gt, isNull } from "drizzle-orm";
import { db, t } from "@/lib/db";
import { normalizePhone } from "@/lib/format";
import { sendEmail, sendSms } from "@/lib/notify/providers";
import { HttpError, badRequest } from "@/lib/server/api";
import { isProduction, otpDevMode } from "@/lib/server/env";
import { randomOtp, readToken, safeEqual, sha256, signToken } from "./crypto";
import { authSecret } from "@/lib/server/env";

export const OTP_PURPOSES = ["register", "login", "reset", "verify_contact", "change_contact"] as const;
export type OtpPurpose = (typeof OTP_PURPOSES)[number];

const OTP_TTL_MS = 10 * 60 * 1000;
const MAX_ATTEMPTS = 5;

export interface OtpTarget {
  channel: "sms" | "email";
  target: string;
}

/** Accept a phone number or email and return the normalised OTP target. */
export function parseOtpTarget(raw: string): OtpTarget {
  const v = raw.trim();
  if (v.includes("@")) {
    const email = v.toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw badRequest("Enter a valid email address.");
    return { channel: "email", target: email };
  }
  const phone = normalizePhone(v);
  if (!phone) throw badRequest("Enter a valid 10-digit Indian mobile number.");
  return { channel: "sms", target: phone };
}

const hashCode = (target: string, purpose: string, code: string) => sha256(`${target}|${purpose}|${code}|${authSecret()}`);

export interface OtpRequestResult {
  channel: "sms" | "email";
  /** Only present in development when no SMS/email provider is configured. */
  devCode?: string;
}

export async function requestOtp(raw: string, purpose: OtpPurpose, ip: string): Promise<OtpRequestResult> {
  const { channel, target } = parseOtpTarget(raw);

  const recent = await db
    .select({ createdAt: t.otpCodes.createdAt })
    .from(t.otpCodes)
    .where(and(eq(t.otpCodes.target, target), gt(t.otpCodes.createdAt, new Date(Date.now() - 60 * 60 * 1000))))
    .orderBy(desc(t.otpCodes.createdAt));
  if (recent[0] && Date.now() - recent[0].createdAt.getTime() < 30_000)
    throw new HttpError(429, "Please wait 30 seconds before requesting another code.");
  if (recent.length >= 6) throw new HttpError(429, "Too many codes requested. Please try again in an hour.");

  const code = randomOtp();
  await db.insert(t.otpCodes).values({
    target,
    channel,
    purpose,
    codeHash: hashCode(target, purpose, code),
    expiresAt: new Date(Date.now() + OTP_TTL_MS),
    ip,
  });

  const text = `${code} is your Mana Vizag Properties verification code. It expires in 10 minutes. Do not share it with anyone.`;
  const result =
    channel === "sms"
      ? await sendSms(target, text, { otp: code })
      : await sendEmail(target, "Your verification code", `<p style="font-size:16px">Your verification code is</p><p style="font-size:28px;font-weight:800;letter-spacing:4px">${code}</p><p>It expires in 10 minutes. If you didn't request it, you can ignore this email.</p>`);

  if (result.status === "sent") return { channel };
  if (result.status === "not_configured" && otpDevMode && isProduction && !["register", "verify_contact"].includes(purpose)) {
    // Demo deployments must never show codes that log someone in or take over an account.
    throw new HttpError(503, `${channel === "sms" ? "SMS" : "Email"} delivery isn't configured on this demo, so this code can't be sent. Log in with your password instead.`);
  }
  if (result.status === "not_configured" && otpDevMode) {
    console.info(`[otp:dev] ${purpose} code for ${target}: ${code}`);
    return { channel, devCode: code };
  }
  if (result.status === "not_configured")
    throw new HttpError(503, channel === "sms" ? "SMS verification is not configured on this server yet." : "Email verification is not configured on this server yet.");
  throw new HttpError(502, "We couldn't send the code. Please try again shortly.");
}

/** Verify a code and consume it. Throws on failure. */
export async function verifyOtp(raw: string, purpose: OtpPurpose, code: string): Promise<OtpTarget> {
  const parsed = parseOtpTarget(raw);
  if (!/^\d{6}$/.test(code)) throw badRequest("Enter the 6-digit code.");
  const [row] = await db
    .select()
    .from(t.otpCodes)
    .where(
      and(
        eq(t.otpCodes.target, parsed.target),
        eq(t.otpCodes.purpose, purpose),
        isNull(t.otpCodes.consumedAt),
        gt(t.otpCodes.expiresAt, new Date()),
      ),
    )
    .orderBy(desc(t.otpCodes.createdAt))
    .limit(1);
  if (!row) throw badRequest("This code has expired. Please request a new one.");
  if (row.attempts >= MAX_ATTEMPTS) throw new HttpError(429, "Too many incorrect attempts. Please request a new code.");
  if (!safeEqual(row.codeHash, hashCode(parsed.target, purpose, code))) {
    await db.update(t.otpCodes).set({ attempts: row.attempts + 1 }).where(eq(t.otpCodes.id, row.id));
    throw badRequest("Incorrect code. Please check and try again.");
  }
  await db.update(t.otpCodes).set({ consumedAt: new Date() }).where(eq(t.otpCodes.id, row.id));
  return parsed;
}

/** Proof that a contact (phone/email) was verified by OTP, valid for 30 minutes. */
export function issueVerificationToken(target: string, purpose: OtpPurpose): string {
  return signToken({ sub: target, p: purpose, k: "otp" }, 30 * 60);
}

/** Returns the verified target if the token is valid for this purpose (and matches `expected` when given). */
export function checkVerificationToken(token: string | null | undefined, purpose: OtpPurpose, expected?: string): string | null {
  const data = readToken<{ sub: string; p: string; k: string }>(token);
  if (!data || data.k !== "otp" || data.p !== purpose) return null;
  if (expected && data.sub !== expected) return null;
  return data.sub;
}
