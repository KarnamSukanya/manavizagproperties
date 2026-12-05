import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthShell } from "@/components/auth/auth-shell";
import { LoginForm } from "@/components/auth/auth-forms";
import { getCurrentUser } from "@/lib/auth/session";
import { integrations } from "@/lib/server/env";

export const metadata: Metadata = { title: "Log in", robots: { index: false } };

const ERRORS: Record<string, string> = {
  google_not_configured: "Google login isn't configured on this server yet.",
  google_state: "Google sign-in expired. Please try again.",
  google_cancelled: "Google sign-in was cancelled.",
  google_email: "Your Google account email isn't verified.",
  suspended: "This account is suspended. Please contact support.",
};

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const { next, error } = await searchParams;
  if (await getCurrentUser()) redirect(next && next.startsWith("/") && !next.startsWith("//") ? next : "/dashboard");
  return (
    <AuthShell title="Welcome back" subtitle="Log in with your password or a one-time code.">
      <LoginForm next={next} googleEnabled={integrations.google()} error={error ? (ERRORS[error] ?? "Sign-in failed. Please try again.") : undefined} />
    </AuthShell>
  );
}
