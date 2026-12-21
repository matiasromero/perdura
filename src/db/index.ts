import { neon } from "@neondatabase/serverless";
import { drizzle, type NeonHttpDatabase } from "drizzle-orm/neon-http";

// The e2e suite runs with no database on the network and no secrets: started
// with PERDURA_E2E=1 and no DATABASE_URL, the server keeps a Postgres in its
// own memory, and the suite may sign in people who do not exist at Google.
// Never on Vercel, which sets VERCEL in every build and every function.
export const testing = () =>
  process.env.PERDURA_E2E === "1" && !process.env.DATABASE_URL && !process.env.VERCEL;

export type Database = NeonHttpDatabase;

const open = async (): Promise<Database> => {
  // Loaded only here, so that the package stays out of what Vercel deploys
  // (next.config.ts).
  if (testing()) return (await import("./memory")).open();
  // Without DATABASE_URL the server still starts: each query fails, without
  // reaching the network, and the routes that need one answer 503.
  return drizzle(neon(process.env.DATABASE_URL!));
};

// One for the whole server: every route of the e2e suite has to see the same
// database in memory, and Next.js may load this file once per route.
const shared = globalThis as typeof globalThis & { perduraDatabase?: Promise<Database> };

export const database = () => (shared.perduraDatabase ??= open());
