// Brings the database up to src/db/migrations. Vercel runs it after a build
// of main succeeds (vercel.json), with the DATABASE_URL that the Neon
// integration gives that build: no one copies the secret anywhere. A
// migration already applied is skipped, so running it again changes nothing.
// Without DATABASE_URL, on any other computer, there is nothing to do.
import { Pool } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-serverless";
import { migrate } from "drizzle-orm/neon-serverless/migrator";

const url = process.env.DATABASE_URL;
if (!url) {
  console.log("migrate: no DATABASE_URL, nothing to do.");
} else {
  // Over a WebSocket, unlike the site's queries: each migration runs in one
  // transaction, whole or not at all.
  const pool = new Pool({ connectionString: url });
  try {
    await migrate(drizzle({ client: pool }), { migrationsFolder: "src/db/migrations" });
    console.log("migrate: the database is up to date.");
  } finally {
    await pool.end();
  }
}
