import fs from "node:fs";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { drizzle as drizzlePg, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { drizzle as drizzlePglite } from "drizzle-orm/pglite";
import { Pool } from "pg";
import * as schema from "./schema";

export type Database = NodePgDatabase<typeof schema>;

export interface DatabaseHandle {
  db: Database;
  driver: "postgres" | "pglite";
  /** underlying client, used by the migrator */
  raw: unknown;
  close: () => Promise<void>;
}

function processAlive(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch (e) {
    return (e as NodeJS.ErrnoException).code === "EPERM";
  }
}

function sleepSync(ms: number) {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
}

/**
 * PGlite stores a real PostgreSQL data directory but allows only ONE process to open it.
 * Two processes (e.g. a running dev server + `npm run db:seed`) writing to it at once corrupt it,
 * so we hold a PID lock file next to the data directory. A second process waits briefly
 * (covers Next.js dev-server restarts) and then fails with a clear message instead.
 */
function acquirePgliteLock(dir: string): () => void {
  const lockFile = `${dir}.lock`;
  const deadline = Date.now() + Number(process.env.PGLITE_LOCK_WAIT_MS ?? 20000);
  for (;;) {
    try {
      fs.writeFileSync(lockFile, String(process.pid), { flag: "wx" });
      break;
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code !== "EEXIST") throw e;
      const holder = Number(fs.readFileSync(lockFile, "utf8").trim());
      if (!holder || holder === process.pid || !processAlive(holder)) {
        fs.rmSync(lockFile, { force: true }); // stale lock from a process that has exited
        continue;
      }
      if (Date.now() > deadline)
        throw new Error(
          `The local database (${dir}) is already in use by another process (PID ${holder}). ` +
            "Stop the other dev server or script first — only one process can use the embedded database at a time.",
        );
      sleepSync(300);
    }
  }
  let released = false;
  const release = () => {
    if (released) return;
    released = true;
    try {
      if (fs.readFileSync(lockFile, "utf8").trim() === String(process.pid)) fs.rmSync(lockFile, { force: true });
    } catch {
      // already gone
    }
  };
  process.once("exit", release);
  return release;
}

/** Hosted PostgreSQL connection string: DATABASE_URL, or the one Netlify DB (Neon) sets automatically. */
export function databaseUrl(): string | undefined {
  return (process.env.DATABASE_URL || process.env.NETLIFY_DATABASE_URL || "").trim() || undefined;
}

/** True on serverless hosts (Netlify, Vercel, AWS Lambda) where the local disk is read-only / temporary. */
export const isServerless = Boolean(
  process.env.NETLIFY || process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME || process.env.LAMBDA_TASK_ROOT,
);

/**
 * PostgreSQL when DATABASE_URL is set (production / Supabase / Neon / RDS),
 * otherwise an embedded PostgreSQL (PGlite) persisted on disk for local development.
 * Both speak the same SQL dialect, so the schema, migrations and queries are identical.
 */
export function createDatabase(): DatabaseHandle {
  const rawUrl = databaseUrl();
  if (rawUrl) {
    // Supabase requires SSL; its certificate chain isn't in Node's default store, so connect with
    // encryption but without CA verification (DATABASE_SSL=true does the same for other hosts).
    const relaxedSsl = process.env.DATABASE_SSL === "true" || /\.supabase\.(co|com)(:|\/|$)/i.test(rawUrl);
    // node-postgres lets sslmode=… in the URL override the `ssl` option, so drop it when we manage SSL.
    const url = relaxedSsl ? rawUrl.replace(/([?&])(sslmode|sslrootcert|sslcert|sslkey)=[^&]*(&|$)/gi, (_m, p, _k, tail) => (tail ? p : "")).replace(/[?&]$/, "") : rawUrl;
    const pool = new Pool({
      connectionString: url,
      // Serverless functions run many small instances — keep each one's pool small.
      max: Number(process.env.DATABASE_POOL_MAX ?? (isServerless ? 3 : 10)),
      ssl: relaxedSsl ? { rejectUnauthorized: false } : undefined,
    });
    const db = drizzlePg({ client: pool, schema });
    return { db, driver: "postgres", raw: pool, close: () => pool.end() };
  }
  if (isServerless || (process.env.NODE_ENV === "production" && process.env.ALLOW_PGLITE_IN_PRODUCTION !== "true")) {
    throw new Error(
      "DATABASE_URL is not set. This deployment needs a hosted PostgreSQL database (Neon, Supabase, Netlify DB…): " +
        "add its connection string as DATABASE_URL in the host's environment variables and redeploy. " +
        "(For a single-server demo on your own machine you may set ALLOW_PGLITE_IN_PRODUCTION=true.)",
    );
  }
  const dir = path.resolve(/* turbopackIgnore: true */ process.cwd(), process.env.PGLITE_DATA_DIR ?? ".data/pglite");
  fs.mkdirSync(dir, { recursive: true });
  const release = acquirePgliteLock(dir);
  const client = new PGlite(dir);
  const db = drizzlePglite({ client, schema }) as unknown as Database;
  return {
    db,
    driver: "pglite",
    raw: client,
    close: async () => {
      try {
        await client.close();
      } finally {
        release();
      }
    },
  };
}
