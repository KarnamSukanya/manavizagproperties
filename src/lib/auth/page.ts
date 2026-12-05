import "server-only";
import { redirect } from "next/navigation";
import { getCurrentUser, type SessionUser } from "./session";

/** For pages: redirect to login (returning to `path`) when signed out. */
export async function pageUser(path: string): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(path)}`);
  return user;
}

/** For admin pages: signed-out → login, signed-in non-admin → home. */
export async function pageAdmin(path: string): Promise<SessionUser> {
  const user = await pageUser(path);
  if (!user.roles.includes("admin")) redirect("/");
  return user;
}
