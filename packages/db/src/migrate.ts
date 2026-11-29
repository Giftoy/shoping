import { fileURLToPath } from "node:url";
import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";
import * as schema from "./schema";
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
  console.log("✓ migrations applied");
  // An empty store gets demo products and the read-only demo admin (opt out: SEED_DEMO=0).
  if (process.env.SEED_DEMO !== "0") {
    const { seedDemoIfEmpty, upgradeDemoCatalog } = await import("./seed-demo");
    const client = postgres(url, { max: 1, prepare: false, onnotice: () => {}, ...sslFor(url) });
    const db = drizzle(client, { schema, casing: "snake_case" });
    const seeded = await seedDemoIfEmpty(db);
    if (seeded) console.log("✓ empty store filled with demo data");
    else if (await upgradeDemoCatalog(db)) console.log("✓ demo catalog switched to real models");
    await client.end({ timeout: 5 });
  }
  clearTimeout(timer);
}
