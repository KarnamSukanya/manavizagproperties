import { eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { addRoles, createSession } from "@/lib/auth/session";
import { db, t } from "@/lib/db";
import { integrations, siteUrl } from "@/lib/server/env";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const fail = (reason: string) => NextResponse.redirect(new URL(`/login?error=${reason}`, req.url));
  if (!integrations.google()) return fail("google_not_configured");

  const store = await cookies();
  const raw = store.get("mvp_oauth")?.value;
  store.delete("mvp_oauth");
  let saved: { state: string; next: string } | null = null;
  try {
    saved = raw ? JSON.parse(raw) : null;
  } catch {}
  if (!saved || saved.state !== url.searchParams.get("state")) return fail("google_state");
  const code = url.searchParams.get("code");
  if (!code) return fail("google_cancelled");

  try {
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: process.env.GOOGLE_CLIENT_ID!,
        client_secret: process.env.GOOGLE_CLIENT_SECRET!,
        redirect_uri: `${siteUrl}/api/auth/google/callback`,
        grant_type: "authorization_code",
      }),
    });
    if (!tokenRes.ok) return fail("google_token");
    const { access_token } = (await tokenRes.json()) as { access_token: string };
    const infoRes = await fetch("https://openidconnect.googleapis.com/v1/userinfo", { headers: { Authorization: `Bearer ${access_token}` } });
    if (!infoRes.ok) return fail("google_profile");
    const info = (await infoRes.json()) as { sub: string; email?: string; email_verified?: boolean; name?: string; picture?: string };
    if (!info.email || !info.email_verified) return fail("google_email");
    const email = info.email.toLowerCase();

    let [user] = await db.select({ id: t.users.id, status: t.users.status }).from(t.users).where(eq(t.users.googleId, info.sub)).limit(1);
    if (!user) {
      const [byEmail] = await db.select({ id: t.users.id, status: t.users.status }).from(t.users).where(eq(t.users.email, email)).limit(1);
      if (byEmail) {
        await db.update(t.users).set({ googleId: info.sub, emailVerifiedAt: new Date() }).where(eq(t.users.id, byEmail.id));
        user = byEmail;
      } else {
        [user] = await db
          .insert(t.users)
          .values({ name: info.name || email.split("@")[0], email, googleId: info.sub, avatarUrl: info.picture ?? null, emailVerifiedAt: new Date() })
          .returning({ id: t.users.id, status: t.users.status });
        await addRoles(user.id, ["buyer"]);
      }
    }
    if (user.status !== "active") return fail("suspended");
    await createSession(user.id);
    return NextResponse.redirect(new URL(saved.next, req.url));
  } catch (e) {
    console.error("[google]", e);
    return fail("google_error");
  }
}
