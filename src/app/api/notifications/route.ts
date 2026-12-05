import { and, eq, inArray, isNull } from "drizzle-orm";
import { z } from "zod";
import { requireUser } from "@/lib/auth/session";
import { db, t } from "@/lib/db";
import { handler, json, readJson } from "@/lib/server/api";

const body = z.object({ ids: z.array(z.uuid()).max(200).optional(), all: z.boolean().optional() });

/** Mark notifications as read. */
export const PATCH = handler(async (req: Request) => {
  const user = await requireUser();
  const { ids, all } = await readJson(req, body);
  const where = all
    ? and(eq(t.notifications.userId, user.id), isNull(t.notifications.readAt))
    : and(eq(t.notifications.userId, user.id), inArray(t.notifications.id, ids ?? []));
  if (all || ids?.length) await db.update(t.notifications).set({ readAt: new Date() }).where(where);
  return json({ ok: true });
});
