import { fileURLToPath } from "node:url";
import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";
import { sslFor } from "./ssl";

export const MIGRATIONS = fileURLToPath(new URL("../drizzle", import.meta.url));

/** Applies pending migrations. Idempotent: already-applied ones are skipped. */
export async function runMigrations(url: string) {
  const client = postgres(url, { max: 1, prepare: false, onnotice: () => {}, ...sslFor(url) });
  try {
    await migrate(drizzle(client), { migrationsFolder: MIGRATIONS });
  } finally {
    await client.end({ timeout: 5 });
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  // Never hang a deploy: give up after 2 minutes.
  const timer = setTimeout(() => {
    console.error("✗ migrations timed out");
    process.exit(1);
  }, 120_000);
  await runMigrations(url);
  clearTimeout(timer);
  console.log("✓ migrations applied");
}
