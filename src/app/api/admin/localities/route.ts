import { eq } from "drizzle-orm";
import { requireAdmin } from "@/lib/auth/session";
import { db, t } from "@/lib/db";
import { slugify } from "@/lib/format";
import { badRequest, handler, json, readJson } from "@/lib/server/api";
import { localityBody, parseBoundary } from "@/lib/validation/admin";

export const POST = handler(async (req: Request) => {
  await requireAdmin();
  const d = await readJson(req, localityBody);
  const slug = slugify(d.slug || d.name);
  const [exists] = await db.select({ id: t.localities.id }).from(t.localities).where(eq(t.localities.slug, slug)).limit(1);
  if (exists) throw badRequest("A locality with this slug already exists.");
  const [row] = await db
    .insert(t.localities)
    .values({ ...d, slug, pinCode: d.pinCode || null, boundary: parseBoundary(d.boundary) })
    .returning({ id: t.localities.id });
  return json(row, 201);
});
