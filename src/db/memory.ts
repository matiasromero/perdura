import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { join } from "node:path";
import type { Database } from ".";

// Postgres compiled to WebAssembly, in the memory of the server of the e2e
// suite, with the same migrations as Neon. It starts empty on every start.
export async function open() {
  const db = drizzle(new PGlite());
  await migrate(db, { migrationsFolder: join(process.cwd(), "src/db/migrations") });
  // The same queries as on Neon: only the driver differs.
  return db as unknown as Database;
}
