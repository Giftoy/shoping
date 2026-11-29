/** CLI: `pnpm db:seed`. Never run against production data. */
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as s from "./schema";
import { DEMO_ADMIN, seedDemo } from "./seed-demo";
import { sslFor } from "./ssl";

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is not set");
if (process.env.NODE_ENV === "production" && !process.env.ALLOW_SEED) {
  throw new Error("Refusing to seed in production. Set ALLOW_SEED=1 to override.");
}

const client = postgres(url, { max: 1, prepare: false, ...sslFor(url) });
await seedDemo(drizzle(client, { schema: s, casing: "snake_case" }));
await client.end();
console.log(`✓ seeded demo data\n  admin:  ${DEMO_ADMIN.email} / ${DEMO_ADMIN.password}`);
