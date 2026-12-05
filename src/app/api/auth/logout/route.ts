import { destroySession } from "@/lib/auth/session";
import { handler, json } from "@/lib/server/api";

export const POST = handler(async () => {
  await destroySession();
  return json({ ok: true });
});
