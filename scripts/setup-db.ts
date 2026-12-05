import { sql } from "drizzle-orm";
import { databaseUrl, isServerless } from "../src/lib/db/client";
import { openDatabase, run, runMigrations } from "./_shared";
import { seed } from "./seed";

/** With STORAGE_DRIVER=supabase, make sure the public (media) and private (documents) buckets exist. */
async function ensureSupabaseBuckets() {
  if (process.env.STORAGE_DRIVER !== "supabase") return;
  const raw = process.env.SUPABASE_URL?.trim();
  let base: string | undefined;
  try {
    base = raw ? new URL(raw).origin : undefined; // tolerate a pasted …/rest/v1/ URL
  } catch {
    base = raw?.replace(/\/$/, "");
  }
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!base || !key) {
    console.warn("[storage] STORAGE_DRIVER=supabase but SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY are missing — uploads will fail.");
    return;
  }
  const headers = { ...(key.startsWith("eyJ") ? { Authorization: `Bearer ${key}` } : {}), apikey: key, "Content-Type": "application/json" };
  const buckets = [
    { id: process.env.SUPABASE_PUBLIC_BUCKET || "property-media", public: true },
    { id: process.env.SUPABASE_PRIVATE_BUCKET || "property-documents", public: false },
  ];
  for (const b of buckets) {
    try {
      const exists = await fetch(`${base}/storage/v1/bucket/${b.id}`, { headers });
      if (exists.ok) {
        console.log(`[storage] bucket "${b.id}" ready`);
        continue;
      }
      const res = await fetch(`${base}/storage/v1/bucket`, { method: "POST", headers, body: JSON.stringify({ id: b.id, name: b.id, public: b.public }) });
      console.log(res.ok ? `[storage] created ${b.public ? "public" : "private"} bucket "${b.id}"` : `[storage] could not create bucket "${b.id}": ${res.status} ${(await res.text()).slice(0, 200)}`);
    } catch (e) {
      console.warn(`[storage] could not reach Supabase Storage: ${String(e).slice(0, 200)}`);
    }
  }
}

/** Idempotent: apply migrations, then seed reference + sample data if the database is empty. */
run(async () => {
  if (isServerless) {
    const missing = [
      !databaseUrl() && "DATABASE_URL (connection string of a hosted PostgreSQL such as Neon or Supabase)",
      !(process.env.AUTH_SECRET && process.env.AUTH_SECRET.length >= 16) && "AUTH_SECRET (random string, 32+ characters)",
    ].filter(Boolean);
    if (missing.length) {
      console.error(
        [
          "",
          "[db] This deployment is missing required environment variables:",
          ...missing.map((m) => `  - ${m}`),
          "Add them in your host's settings (Netlify: Site configuration → Environment variables), then redeploy.",
          "",
        ].join("\n"),
      );
      process.exit(1);
    }
  }
  await ensureSupabaseBuckets();
  const h = openDatabase();
  await runMigrations(h);
  const res = await h.db.execute(sql`select count(*)::int as n from users`);
  const n = Number((res as unknown as { rows: { n: number }[] }).rows[0]?.n ?? 0);
  if (n === 0) {
    console.log("[db] empty database — seeding reference and sample data…");
    await seed(h);
  } else {
    console.log(`[db] ready (${h.driver}, ${n} users)`);
  }
  await h.close();
});
