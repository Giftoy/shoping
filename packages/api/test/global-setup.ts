import { runMigrations } from "@kokrochina/db/migrate";
import postgres from "postgres";

/**
 * Integration tests run against a real Postgres (TEST_DATABASE_URL).
 * The schema is dropped and migrated from scratch, so never point this at real data.
 */
export default async function setup() {
  const url = process.env.TEST_DATABASE_URL;
  if (!url) {
    console.warn("TEST_DATABASE_URL not set: skipping integration tests");
    return;
  }
  const sql = postgres(url, { max: 1, onnotice: () => {} });
  await sql.unsafe(
    "drop schema if exists public cascade; drop schema if exists drizzle cascade; create schema public;",
  );
  await sql.end();
  await runMigrations(url);
}
