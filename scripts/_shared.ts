import path from "node:path";
import { loadEnvConfig } from "@next/env";
import { createDatabase, type DatabaseHandle } from "../src/lib/db/client";

export function openDatabase(): DatabaseHandle {
  loadEnvConfig(process.cwd(), process.env.NODE_ENV !== "production");
  // Scripts shouldn't wait long if a dev server holds the embedded database — fail fast with a clear message.
  process.env.PGLITE_LOCK_WAIT_MS ??= "2000";
  return createDatabase();
}

export async function runMigrations(h: DatabaseHandle): Promise<void> {
  const migrationsFolder = path.resolve(process.cwd(), "drizzle");
  if (h.driver === "pglite") {
    const { migrate } = await import("drizzle-orm/pglite/migrator");
    await migrate(h.db as never, { migrationsFolder });
  } else {
    const { migrate } = await import("drizzle-orm/node-postgres/migrator");
    await migrate(h.db as never, { migrationsFolder });
  }
}

export function run(main: () => Promise<void>) {
  main().then(
    () => process.exit(0),
    (e) => {
      console.error(e);
      process.exit(1);
    },
  );
}
