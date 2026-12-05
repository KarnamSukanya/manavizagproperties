import { sql } from "drizzle-orm";
import { databaseUrl, isServerless } from "../src/lib/db/client";
import { openDatabase, run, runMigrations } from "./_shared";
import { seed } from "./seed";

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
