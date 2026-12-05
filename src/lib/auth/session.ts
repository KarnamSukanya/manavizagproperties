import "server-only";
import { and, eq, lt } from "drizzle-orm";
import { cookies, headers } from "next/headers";
import { cache } from "react";
import { db, t } from "@/lib/db";
import type { UserRole } from "@/lib/db/schema";
import { forbidden, unauthorized } from "@/lib/server/api";
import { isProduction } from "@/lib/server/env";
import { randomToken, sha256 } from "./crypto";

export const SESSION_COOKIE = "mvp_session";
const SESSION_DAYS = 30;

export interface SessionUser {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  emailVerified: boolean;
  phoneVerified: boolean;
  avatarUrl: string | null;
  hasPassword: boolean;
  roles: UserRole[];
}

export async function createSession(userId: string): Promise<void> {
  const token = randomToken(32);
  const h = await headers();
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 86400_000);
  await db.insert(t.sessions).values({
    id: sha256(token),
    userId,
    expiresAt,
    userAgent: h.get("user-agent")?.slice(0, 300) ?? null,
    ip: (h.get("x-forwarded-for")?.split(",")[0] ?? "").slice(0, 64) || null,
  });
  await db.update(t.users).set({ lastLoginAt: new Date() }).where(eq(t.users.id, userId));
  // Opportunistic cleanup of expired sessions for this user
  await db.delete(t.sessions).where(and(eq(t.sessions.userId, userId), lt(t.sessions.expiresAt, new Date())));
  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: isProduction,
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

export async function destroySession(): Promise<void> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (token) await db.delete(t.sessions).where(eq(t.sessions.id, sha256(token)));
  store.delete(SESSION_COOKIE);
}

export async function destroyAllSessions(userId: string): Promise<void> {
  await db.delete(t.sessions).where(eq(t.sessions.userId, userId));
}

/** Current user for this request (memoised per request). Suspended/blocked users are treated as logged out. */
export const getCurrentUser = cache(async (): Promise<SessionUser | null> => {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token || token.length > 200) return null;
  const [row] = await db
    .select({
      id: t.users.id,
      name: t.users.name,
      email: t.users.email,
      phone: t.users.phone,
      emailVerifiedAt: t.users.emailVerifiedAt,
      phoneVerifiedAt: t.users.phoneVerifiedAt,
      avatarUrl: t.users.avatarUrl,
      passwordHash: t.users.passwordHash,
      status: t.users.status,
      expiresAt: t.sessions.expiresAt,
    })
    .from(t.sessions)
    .innerJoin(t.users, eq(t.sessions.userId, t.users.id))
    .where(eq(t.sessions.id, sha256(token)))
    .limit(1);
  if (!row || row.expiresAt < new Date() || row.status !== "active") return null;
  const roles = await db.select({ role: t.userRoles.role }).from(t.userRoles).where(eq(t.userRoles.userId, row.id));
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    phone: row.phone,
    emailVerified: Boolean(row.emailVerifiedAt),
    phoneVerified: Boolean(row.phoneVerifiedAt),
    avatarUrl: row.avatarUrl,
    hasPassword: Boolean(row.passwordHash),
    roles: roles.map((r) => r.role),
  };
});

export async function requireUser(): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) throw unauthorized();
  return user;
}

export async function requireAdmin(): Promise<SessionUser> {
  const user = await requireUser();
  if (!user.roles.includes("admin")) throw forbidden();
  return user;
}

export const isAdmin = (u: SessionUser | null | undefined) => Boolean(u?.roles.includes("admin"));

export async function addRoles(userId: string, roles: UserRole[]): Promise<void> {
  if (!roles.length) return;
  await db
    .insert(t.userRoles)
    .values(roles.map((role) => ({ userId, role })))
    .onConflictDoNothing();
}
