import "server-only";
import { checkVerificationToken } from "@/lib/auth/otp";
import type { SessionUser } from "@/lib/auth/session";
import { badRequest } from "./api";

/** A phone number counts as verified if it is the user's verified account number or carries a fresh OTP token. */
export function isPhoneVerified(user: SessionUser | null, phone: string, token?: string | null): boolean {
  if (user?.phoneVerified && user.phone === phone) return true;
  return Boolean(checkVerificationToken(token, "verify_contact", phone));
}

export function assertPhoneVerified(user: SessionUser | null, phone: string, token?: string | null): void {
  if (!isPhoneVerified(user, phone, token)) throw badRequest("Please verify your mobile number with the OTP.", { field: "phone" });
}
