import { createDatabase, type Database, type DatabaseHandle } from "./client";

export * as t from "./schema";
export type { Database } from "./client";

const g = globalThis as unknown as { __mvpDatabase?: DatabaseHandle };

function instance(): Database {
  // Cached on globalThis so dev hot-reloads reuse one connection (PGlite allows one per data dir).
  if (!g.__mvpDatabase) g.__mvpDatabase = createDatabase();
  return g.__mvpDatabase.db;
}

/** Lazily-initialised Drizzle database. Nothing connects until the first query. */
export const db: Database = new Proxy({} as Database, {
  get(_target, prop) {
    const inst = instance() as unknown as Record<PropertyKey, unknown>;
    const value = inst[prop];
    return typeof value === "function" ? (value as (...a: unknown[]) => unknown).bind(inst) : value;
  },
});
