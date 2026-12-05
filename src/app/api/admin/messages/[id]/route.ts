import { eq } from "drizzle-orm";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/session";
import { db, t } from "@/lib/db";
import { handler, json, readJson } from "@/lib/server/api";

const body = z.object({ status: z.enum(["new", "read", "closed"]) });

export const PATCH = handler(async (req: Request, { params }: { params: Promise<{ id: string }> }) => {
  await requireAdmin();
  const { id } = await params;
  const { status } = await readJson(req, body);
  await db.update(t.contactMessages).set({ status }).where(eq(t.contactMessages.id, id));
  return json({ ok: true });
});
