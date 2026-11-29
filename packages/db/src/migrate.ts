import { fileURLToPath } from "node:url";
import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";
import { sslFor } from "./ssl";

export const MIGRATIONS = fileURLToPath(new URL("../drizzle", import.meta.url));

/** Safe to run on every start: an advisory lock keeps parallel replicas from racing. */
export async function runMigrations(url: string) {
  const client = postgres(url, { max: 1, onnotice: () => {}, ...sslFor(url) });
  try {
    await client`select pg_advisory_lock(728001)`;
    await migrate(drizzle(client), { migrationsFolder: MIGRATIONS });
  } finally {
    await client`select pg_advisory_unlock(728001)`.catch(() => {});
    await client.end();
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  await runMigrations(url);
  console.log("✓ migrations applied");
}
