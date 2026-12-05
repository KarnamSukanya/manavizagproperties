import "server-only";
import fs from "node:fs/promises";
import path from "node:path";
import { isServerless } from "@/lib/db/client";
import { HttpError } from "@/lib/server/api";
import { integrations } from "@/lib/server/env";

export type Visibility = "public" | "private";

const LOCAL_ROOT = path.resolve(/* turbopackIgnore: true */ process.cwd(), process.env.STORAGE_DIR ?? "storage");

function safeKey(key: string): string {
  if (!/^[a-z0-9/_.-]+$/i.test(key) || key.includes("..")) throw new Error("Invalid storage key");
  return key;
}

/**
 * Supabase auth headers. Legacy service_role keys are JWTs (sent as Bearer too);
 * newer `sb_secret_…` keys are not JWTs and go in the `apikey` header only.
 */
export function supabaseAuthHeaders(key: string): Record<string, string> {
  return key.startsWith("eyJ") ? { apikey: key, Authorization: `Bearer ${key}` } : { apikey: key };
}

/** Project origin only — tolerates a pasted REST URL like https://xyz.supabase.co/rest/v1/ */
export function supabaseOrigin(raw: string): string {
  try {
    return new URL(raw.trim()).origin;
  } catch {
    return raw.trim().replace(/\/(rest|storage|auth)\/v1\/?.*$/i, "").replace(/\/$/, "");
  }
}

function supabase() {
  return {
    url: supabaseOrigin(process.env.SUPABASE_URL!),
    key: process.env.SUPABASE_SERVICE_ROLE_KEY!,
    bucket: (v: Visibility) =>
      v === "public" ? process.env.SUPABASE_PUBLIC_BUCKET || "property-media" : process.env.SUPABASE_PRIVATE_BUCKET || "property-documents",
  };
}

/** Public URL for a stored file (private files are only reachable through the authorised /api/files route). */
export function publicUrl(key: string, visibility: Visibility): string {
  if (visibility === "public" && integrations.supabaseStorage()) {
    const s = supabase();
    return `${s.url}/storage/v1/object/public/${s.bucket("public")}/${key}`;
  }
  return `/api/files/${visibility}/${key}`;
}

export async function putFile(key: string, data: Buffer, contentType: string, visibility: Visibility): Promise<string> {
  safeKey(key);
  if (integrations.supabaseStorage()) {
    const s = supabase();
    const res = await fetch(`${s.url}/storage/v1/object/${s.bucket(visibility)}/${key}`, {
      method: "POST",
      headers: { ...supabaseAuthHeaders(s.key), "Content-Type": contentType, "x-upsert": "false", "cache-control": "31536000" },
      body: new Uint8Array(data),
    });
    if (!res.ok) throw new Error(`Supabase upload failed: ${res.status} ${await res.text()}`);
  } else {
    // Serverless hosts lose (or refuse) files written to local disk, so uploads need cloud storage there.
    if (isServerless)
      throw new HttpError(
        503,
        "File uploads aren't configured on this deployment yet. The site owner needs to set STORAGE_DRIVER=supabase with SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.",
      );
    const file = path.join(LOCAL_ROOT, visibility, key);
    await fs.mkdir(path.dirname(file), { recursive: true });
    await fs.writeFile(file, data);
  }
  return publicUrl(key, visibility);
}

export async function getFile(key: string, visibility: Visibility): Promise<Buffer | null> {
  safeKey(key);
  if (integrations.supabaseStorage()) {
    const s = supabase();
    const res = await fetch(`${s.url}/storage/v1/object/${s.bucket(visibility)}/${key}`, {
      headers: supabaseAuthHeaders(s.key),
    });
    if (!res.ok) return null;
    return Buffer.from(await res.arrayBuffer());
  }
  try {
    return await fs.readFile(path.join(LOCAL_ROOT, visibility, key));
  } catch {
    return null;
  }
}

export async function deleteFile(key: string, visibility: Visibility): Promise<void> {
  safeKey(key);
  try {
    if (integrations.supabaseStorage()) {
      const s = supabase();
      await fetch(`${s.url}/storage/v1/object/${s.bucket(visibility)}`, {
        method: "DELETE",
        headers: { ...supabaseAuthHeaders(s.key), "Content-Type": "application/json" },
        body: JSON.stringify({ prefixes: [key] }),
      });
    } else {
      await fs.unlink(path.join(LOCAL_ROOT, visibility, key));
    }
  } catch {
    // best effort
  }
}

/** Detect the real file type from its first bytes (do not trust the browser-supplied MIME type). */
export function sniffMime(buf: Buffer): string | null {
  const hex = buf.subarray(0, 12).toString("hex");
  if (hex.startsWith("ffd8ff")) return "image/jpeg";
  if (hex.startsWith("89504e470d0a1a0a")) return "image/png";
  if (hex.startsWith("52494646") && buf.subarray(8, 12).toString() === "WEBP") return "image/webp";
  if (buf.subarray(0, 5).toString() === "%PDF-") return "application/pdf";
  if (buf.subarray(4, 8).toString() === "ftyp") {
    const brand = buf.subarray(8, 12).toString();
    return brand.startsWith("qt") ? "video/quicktime" : "video/mp4";
  }
  if (hex.startsWith("1a45dfa3")) return "video/webm";
  return null;
}

export const extensionFor: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "application/pdf": "pdf",
  "video/mp4": "mp4",
  "video/webm": "webm",
  "video/quicktime": "mov",
};

export function contentTypeForKey(key: string): string {
  const ext = key.split(".").pop()?.toLowerCase() ?? "";
  return Object.entries(extensionFor).find(([, e]) => e === ext)?.[0] ?? "application/octet-stream";
}
