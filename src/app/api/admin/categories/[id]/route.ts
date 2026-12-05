import { eq } from "drizzle-orm";
import { requireAdmin } from "@/lib/auth/session";
import { db, t } from "@/lib/db";
import { slugify } from "@/lib/format";
import { handler, json, readJson } from "@/lib/server/api";
import { categoryBody } from "@/lib/validation/admin";

export const PATCH = handler(async (req: Request, { params }: { params: Promise<{ id: string }> }) => {
  await requireAdmin();
  const { id } = await params;
  const d = await readJson(req, categoryBody);
  await db
    .update(t.propertyCategories)
    .set({ ...d, slug: slugify(d.slug || d.name), imageUrl: d.imageUrl || null })
    .where(eq(t.propertyCategories.id, id));
  return json({ ok: true });
});
