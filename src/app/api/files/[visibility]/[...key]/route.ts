import { eq } from "drizzle-orm";
import { getCurrentUser } from "@/lib/auth/session";
import { db, t } from "@/lib/db";
import { contentTypeForKey, getFile } from "@/lib/storage";

type Ctx = { params: Promise<{ visibility: string; key: string[] }> };

/** Serves locally stored files. Private documents require the uploader, the listing owner or an admin. */
export async function GET(_req: Request, { params }: Ctx) {
  const { visibility, key: parts } = await params;
  const key = parts.join("/");
  if (visibility !== "public" && visibility !== "private") return new Response("Not found", { status: 404 });
  if (!/^[a-z0-9/_.-]+$/i.test(key) || key.includes("..")) return new Response("Not found", { status: 404 });

  if (visibility === "private") {
    const user = await getCurrentUser();
    if (!user) return new Response("Unauthorized", { status: 401 });
    let allowed = user.roles.includes("admin");
    if (!allowed) {
      const [up] = await db.select({ userId: t.uploads.userId }).from(t.uploads).where(eq(t.uploads.storageKey, key)).limit(1);
      allowed = up?.userId === user.id;
    }
    if (!allowed) {
      const [doc] = await db
        .select({ ownerId: t.properties.ownerId })
        .from(t.propertyDocuments)
        .innerJoin(t.properties, eq(t.propertyDocuments.propertyId, t.properties.id))
        .where(eq(t.propertyDocuments.storageKey, key))
        .limit(1);
      allowed = doc?.ownerId === user.id;
    }
    if (!allowed) return new Response("Forbidden", { status: 403 });
  }

  const data = await getFile(key, visibility);
  if (!data) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(data), {
    headers: {
      "Content-Type": contentTypeForKey(key),
      "Content-Length": String(data.length),
      "Cache-Control": visibility === "public" ? "public, max-age=31536000, immutable" : "private, no-store",
      "X-Content-Type-Options": "nosniff",
      ...(visibility === "private" ? { "Content-Disposition": "inline" } : {}),
    },
  });
}
