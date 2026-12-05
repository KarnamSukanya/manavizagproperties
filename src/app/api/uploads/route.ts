import { randomUUID } from "node:crypto";
import { requireUser } from "@/lib/auth/session";
import { UPLOAD_LIMITS } from "@/lib/constants";
import { db, t } from "@/lib/db";
import { badRequest, handler, json } from "@/lib/server/api";
import { rateLimit } from "@/lib/server/rate-limit";
import { extensionFor, putFile, sniffMime } from "@/lib/storage";

/**
 * Upload one file (multipart field "file", field "kind" = image | video | document).
 * Images & videos are public; documents are private (owner + admins only).
 */
export const POST = handler(async (req: Request) => {
  const user = await requireUser();
  rateLimit(`upload:${user.id}`, 80, 10 * 60_000);
  const form = await req.formData().catch(() => null);
  if (!form) throw badRequest("Expected a file upload.");
  const file = form.get("file");
  const kind = String(form.get("kind") ?? "image") as keyof typeof UPLOAD_LIMITS;
  if (!(file instanceof File)) throw badRequest("No file received.");
  const limits = UPLOAD_LIMITS[kind];
  if (!limits) throw badRequest("Unknown upload type.");
  if (file.size === 0) throw badRequest("The file is empty.");
  if (file.size > limits.maxBytes) throw badRequest(`File is too large (max ${Math.round(limits.maxBytes / 1024 / 1024)} MB).`);

  const buf = Buffer.from(await file.arrayBuffer());
  const mime = sniffMime(buf);
  if (!mime || !(limits.types as readonly string[]).includes(mime))
    throw badRequest(
      kind === "image" ? "Upload a JPG, PNG or WebP image." : kind === "video" ? "Upload an MP4, WebM or MOV video." : "Upload a PDF, JPG or PNG document.",
    );

  const visibility = kind === "document" ? "private" : "public";
  const now = new Date();
  const key = `${kind}s/${now.getUTCFullYear()}/${String(now.getUTCMonth() + 1).padStart(2, "0")}/${randomUUID()}.${extensionFor[mime]}`;
  const url = await putFile(key, buf, mime, visibility);
  await db.insert(t.uploads).values({
    userId: user.id,
    storageKey: key,
    visibility,
    mimeType: mime,
    sizeBytes: file.size,
    originalName: file.name.slice(0, 255),
  });
  return json({ key, url: visibility === "public" ? url : null, name: file.name, size: file.size, mime }, 201);
});
