import { eq } from "drizzle-orm";
import { requireAdmin } from "@/lib/auth/session";
import { db, t } from "@/lib/db";
import { slugify } from "@/lib/format";
import { badRequest, handler, json, readJson } from "@/lib/server/api";
import { categoryBody } from "@/lib/validation/admin";

export const POST = handler(async (req: Request) => {
  await requireAdmin();
  const d = await readJson(req, categoryBody);
  const slug = slugify(d.slug || d.name);
  const [exists] = await db.select({ id: t.propertyCategories.id }).from(t.propertyCategories).where(eq(t.propertyCategories.slug, slug)).limit(1);
  if (exists) throw badRequest("A category with this slug already exists.");
  const [row] = await db.insert(t.propertyCategories).values({ ...d, slug, imageUrl: d.imageUrl || null }).returning({ id: t.propertyCategories.id });
  return json(row, 201);
});
