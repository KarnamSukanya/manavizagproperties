import { and, count, eq } from "drizzle-orm";
import { z } from "zod";
import { requireUser } from "@/lib/auth/session";
import { MAX_COMPARE } from "@/lib/constants";
import { db, t } from "@/lib/db";
import { badRequest, handler, json, readJson } from "@/lib/server/api";

const body = z.object({ propertyId: z.uuid() });

export const POST = handler(async (req: Request) => {
  const user = await requireUser();
  const { propertyId } = await readJson(req, body);
  const [{ n }] = await db.select({ n: count() }).from(t.comparisons).where(eq(t.comparisons.userId, user.id));
  if (n >= MAX_COMPARE) throw badRequest(`You can compare up to ${MAX_COMPARE} properties.`);
  await db.insert(t.comparisons).values({ userId: user.id, propertyId }).onConflictDoNothing();
  return json({ ok: true });
});

export const DELETE = handler(async (req: Request) => {
  const user = await requireUser();
  const { propertyId } = await readJson(req, body);
  await db.delete(t.comparisons).where(and(eq(t.comparisons.userId, user.id), eq(t.comparisons.propertyId, propertyId)));
  return json({ ok: true });
});
