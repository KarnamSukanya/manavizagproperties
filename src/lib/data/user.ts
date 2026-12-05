import "server-only";
import { and, count, desc, eq, isNull } from "drizzle-orm";
import { db, t } from "@/lib/db";

export async function getFavouriteIds(userId: string): Promise<string[]> {
  const rows = await db.select({ id: t.favourites.propertyId }).from(t.favourites).where(eq(t.favourites.userId, userId));
  return rows.map((r) => r.id);
}

export async function getCompareIds(userId: string): Promise<string[]> {
  const rows = await db
    .select({ id: t.comparisons.propertyId })
    .from(t.comparisons)
    .where(eq(t.comparisons.userId, userId))
    .orderBy(t.comparisons.createdAt);
  return rows.map((r) => r.id);
}

export async function getUnreadCount(userId: string): Promise<number> {
  const [row] = await db
    .select({ n: count() })
    .from(t.notifications)
    .where(and(eq(t.notifications.userId, userId), isNull(t.notifications.readAt)));
  return row?.n ?? 0;
}

export async function getRecentlyViewedIds(userId: string, limit = 24): Promise<string[]> {
  const rows = await db
    .select({ id: t.recentlyViewed.propertyId })
    .from(t.recentlyViewed)
    .where(eq(t.recentlyViewed.userId, userId))
    .orderBy(desc(t.recentlyViewed.viewedAt))
    .limit(limit);
  return rows.map((r) => r.id);
}
