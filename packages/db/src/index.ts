import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";
import { sslFor } from "./ssl";

const globalForDb = globalThis as unknown as { pg?: ReturnType<typeof postgres> };

function createClient() {
  const url = process.env.DATABASE_URL;
  // `next build` imports server modules; postgres() connects lazily, so a placeholder is safe there.
  if (!url && process.env.NEXT_PHASE !== "phase-production-build") {
    throw new Error("DATABASE_URL is not set");
  }
  // prepare: false — managed Postgres (Laravel Cloud, Neon, Supabase) may sit behind a
  // transaction-mode pooler that cannot keep prepared statements between queries.
  return postgres(url ?? "postgres://build-placeholder/none", {
    max: 10,
    prepare: false,
    ...sslFor(url ?? ""),
  });
}

/** Lazily created so `next build` works without a database. */
let _db: ReturnType<typeof drizzle<typeof schema>> | undefined;
export function getDb() {
  if (!_db) {
    globalForDb.pg ??= createClient();
    _db = drizzle(globalForDb.pg, { schema, casing: "snake_case" });
  }
  return _db;
}

export type Db = ReturnType<typeof getDb>;
export * from "drizzle-orm";
export { schema };
