import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { requireUser } from "@/lib/auth/session";
import { db, t } from "@/lib/db";
import { handler, json, readJson } from "@/lib/server/api";

const body = z.object({ propertyId: z.uuid() });

export const POST = handler(async (req: Request) => {
  const user = await requireUser();
  const { propertyId } = await readJson(req, body);
  await db.insert(t.favourites).values({ userId: user.id, propertyId }).onConflictDoNothing();
  return json({ saved: true });
});

export const DELETE = handler(async (req: Request) => {
  const user = await requireUser();
  const { propertyId } = await readJson(req, body);
  await db.delete(t.favourites).where(and(eq(t.favourites.userId, user.id), eq(t.favourites.propertyId, propertyId)));
  return json({ saved: false });
});
