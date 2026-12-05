import { and, eq, sql } from "drizzle-orm";
import { getCurrentUser } from "@/lib/auth/session";
import { db, t } from "@/lib/db";
import { HttpError, clientIp, handler, json } from "@/lib/server/api";
import { rateLimit } from "@/lib/server/rate-limit";

/** Count a view (once per visitor per 30 min) and record "recently viewed" for signed-in users. */
export const POST = handler(async (req: Request, { params }: { params: Promise<{ id: string }> }) => {
  const { id } = await params;
  const user = await getCurrentUser();
  const [p] = await db.select({ ownerId: t.properties.ownerId, status: t.properties.status }).from(t.properties).where(eq(t.properties.id, id)).limit(1);
  if (!p || p.status !== "approved") return json({ ok: false });
  if (user)
    await db
      .insert(t.recentlyViewed)
      .values({ userId: user.id, propertyId: id })
      .onConflictDoUpdate({ target: [t.recentlyViewed.userId, t.recentlyViewed.propertyId], set: { viewedAt: new Date() } });
  if (user?.id === p.ownerId) return json({ ok: true });
  try {
    rateLimit(`view:${id}:${user?.id ?? clientIp(req)}`, 1, 30 * 60_000);
  } catch (e) {
    if (e instanceof HttpError) return json({ ok: true });
    throw e;
  }
  await db
    .update(t.properties)
    .set({ viewCount: sql`${t.properties.viewCount} + 1` })
    .where(and(eq(t.properties.id, id), eq(t.properties.status, "approved")));
  return json({ ok: true });
});
