import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { randomToken } from "@/lib/auth/crypto";
import { integrations, isProduction, siteUrl } from "@/lib/server/env";

/** Start Google OAuth (only when GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET are configured). */
export async function GET(req: Request) {
  if (!integrations.google()) return NextResponse.redirect(new URL("/login?error=google_not_configured", req.url));
  const next = new URL(req.url).searchParams.get("next") ?? "/dashboard";
  const state = randomToken(16);
  const store = await cookies();
  store.set("mvp_oauth", JSON.stringify({ state, next: next.startsWith("/") && !next.startsWith("//") ? next : "/dashboard" }), {
    httpOnly: true,
    secure: isProduction,
    sameSite: "lax",
    path: "/",
    maxAge: 600,
  });
  const u = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  u.searchParams.set("client_id", process.env.GOOGLE_CLIENT_ID!);
  u.searchParams.set("redirect_uri", `${siteUrl}/api/auth/google/callback`);
  u.searchParams.set("response_type", "code");
  u.searchParams.set("scope", "openid email profile");
  u.searchParams.set("state", state);
  u.searchParams.set("prompt", "select_account");
  return NextResponse.redirect(u);
}
