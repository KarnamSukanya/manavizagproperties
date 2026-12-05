import { sql } from "drizzle-orm";
import { openDatabase, run, runMigrations } from "./_shared";
import { seed } from "./seed";

/** Idempotent: apply migrations, then seed reference + sample data if the database is empty. */
run(async () => {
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
