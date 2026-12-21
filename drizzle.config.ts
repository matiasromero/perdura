import { defineConfig } from "drizzle-kit";

// `pnpm db:generate` writes a migration from the changes to the schema. Vercel
// applies the pending ones when it builds main: see scripts/migrate.mjs.
export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema.ts",
  out: "./src/db/migrations",
});
