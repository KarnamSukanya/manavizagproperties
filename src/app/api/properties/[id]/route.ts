import { eq } from "drizzle-orm";
import { z } from "zod";
import { requireUser } from "@/lib/auth/session";
import { db, t } from "@/lib/db";
import { forbidden, handler, json, notFound, readJson } from "@/lib/server/api";
import { canManage, updateListing } from "@/lib/server/listing";
import { listingInputSchema } from "@/lib/validation/listing";

type Ctx = { params: Promise<{ id: string }> };

async function load(id: string) {
  if (!/^[0-9a-f-]{36}$/i.test(id)) throw notFound("Listing not found.");
  const [p] = await db.select().from(t.properties).where(eq(t.properties.id, id)).limit(1);
  if (!p) throw notFound("Listing not found.");
  return p;
}

const patchBody = z.object({ data: listingInputSchema, action: z.enum(["save", "submit"]) });

export const PATCH = handler(async (req: Request, { params }: Ctx) => {
  const user = await requireUser();
  const existing = await load((await params).id);
  if (!canManage(user, existing)) throw forbidden();
  const { data, action } = await readJson(req, patchBody);
  return json(await updateListing(user, existing, data, action));
});

/** Owners may delete listings that are not live; administrators may remove any listing. */
export const DELETE = handler(async (_req: Request, { params }: Ctx) => {
  const user = await requireUser();
  const existing = await load((await params).id);
  const admin = user.roles.includes("admin");
  if (!canManage(user, existing)) throw forbidden();
  if (!admin && existing.status === "approved") throw forbidden("Deactivate the listing first, then delete it.");
  await db.delete(t.properties).where(eq(t.properties.id, existing.id));
  return json({ ok: true });
});
