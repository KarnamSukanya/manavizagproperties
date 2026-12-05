import { eq } from "drizzle-orm";
import { z } from "zod";
import { hashPassword } from "@/lib/auth/crypto";
import { checkVerificationToken } from "@/lib/auth/otp";
import { addRoles, createSession } from "@/lib/auth/session";
import { db, t } from "@/lib/db";
import { normalizePhone } from "@/lib/format";
import { badRequest, clientIp, conflict, handler, json, readJson } from "@/lib/server/api";
import { rateLimit } from "@/lib/server/rate-limit";

const body = z.object({
  name: z.string().trim().min(2, "Enter your full name").max(120),
  email: z.email("Enter a valid email").max(255).nullable().optional().or(z.literal("")),
  phone: z.string().max(20).nullable().optional().or(z.literal("")),
  password: z.string().min(8, "Password must be at least 8 characters").max(200),
  roles: z.array(z.enum(["buyer", "tenant", "owner", "agent"])).min(1, "Choose at least one role"),
  verificationToken: z.string().max(1000),
});

export const POST = handler(async (req: Request) => {
  rateLimit(`register:${clientIp(req)}`, 10, 3600_000);
  const d = await readJson(req, body);
  const email = d.email ? d.email.toLowerCase() : null;
  const phone = d.phone ? normalizePhone(d.phone) : null;
  if (d.phone && !phone) throw badRequest("Enter a valid 10-digit Indian mobile number.");
  if (!email && !phone) throw badRequest("Enter a mobile number or email address.");

  // The primary contact (mobile if given, otherwise email) must be OTP-verified.
  const primary = phone ?? email!;
  if (!checkVerificationToken(d.verificationToken, "register", primary)) throw badRequest("Please verify your mobile number / email with the OTP.");

  if (email) {
    const [e] = await db.select({ id: t.users.id }).from(t.users).where(eq(t.users.email, email)).limit(1);
    if (e) throw conflict("This email is already registered. Please log in.");
  }
  if (phone) {
    const [p] = await db.select({ id: t.users.id }).from(t.users).where(eq(t.users.phone, phone)).limit(1);
    if (p) throw conflict("This mobile number is already registered. Please log in.");
  }

  const [user] = await db
    .insert(t.users)
    .values({
      name: d.name,
      email,
      phone,
      passwordHash: await hashPassword(d.password),
      phoneVerifiedAt: phone ? new Date() : null,
      emailVerifiedAt: !phone && email ? new Date() : null,
    })
    .returning({ id: t.users.id });
  await addRoles(user.id, d.roles);
  await db.insert(t.notificationPreferences).values({ userId: user.id }).onConflictDoNothing();
  await createSession(user.id);
  return json({ ok: true }, 201);
});
