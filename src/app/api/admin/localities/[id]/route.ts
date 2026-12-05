import { count, eq } from "drizzle-orm";
import { requireAdmin } from "@/lib/auth/session";
import { db, t } from "@/lib/db";
import { slugify } from "@/lib/format";
import { badRequest, handler, json, readJson } from "@/lib/server/api";
import { localityBody, parseBoundary } from "@/lib/validation/admin";

type Ctx = { params: Promise<{ id: string }> };

export const PATCH = handler(async (req: Request, { params }: Ctx) => {
  await requireAdmin();
  const { id } = await params;
  const d = await readJson(req, localityBody);
  await db
    .update(t.localities)
    .set({ ...d, slug: slugify(d.slug || d.name), pinCode: d.pinCode || null, boundary: parseBoundary(d.boundary) })
    .where(eq(t.localities.id, id));
  return json({ ok: true });
});

export const DELETE = handler(async (_req: Request, { params }: Ctx) => {
  await requireAdmin();
  const { id } = await params;
  const [{ n }] = await db.select({ n: count() }).from(t.properties).where(eq(t.properties.localityId, id));
  if (n > 0) throw badRequest(`This locality has ${n} listing(s). Deactivate it instead of deleting.`);
  await db.delete(t.localities).where(eq(t.localities.id, id));
  return json({ ok: true });
});
