import { openDatabase, run, runMigrations } from "./_shared";

run(async () => {
  const h = openDatabase();
  console.log(`[db] applying migrations (${h.driver})…`);
  await runMigrations(h);
  console.log("[db] migrations up to date");
  await h.close();
});
