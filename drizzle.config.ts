import { defineConfig } from "drizzle-kit";

// Used only to generate SQL migrations from src/lib/db/schema.ts (`npm run db:generate`).
// Migrations are applied by scripts/migrate.ts for both PGlite (local) and PostgreSQL (DATABASE_URL).
export default defineConfig({
  dialect: "postgresql",
  schema: "./src/lib/db/schema.ts",
  out: "./drizzle",
});
