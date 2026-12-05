import { eq } from "drizzle-orm";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/session";
import { db, t } from "@/lib/db";
import { handler, json, readJson } from "@/lib/server/api";

const body = z.object({ status: z.enum(["open", "reviewed", "dismissed"]) });

export const PATCH = handler(async (req: Request, { params }: { params: Promise<{ id: string }> }) => {
  const admin = await requireAdmin();
  const { id } = await params;
  const { status } = await readJson(req, body);
  await db
    .update(t.listingReports)
    .set({ status, reviewedById: status === "open" ? null : admin.id, reviewedAt: status === "open" ? null : new Date() })
    .where(eq(t.listingReports.id, id));
  return json({ ok: true });
});
