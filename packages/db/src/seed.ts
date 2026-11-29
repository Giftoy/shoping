/** CLI: `pnpm db:seed`. Never run against production data. */
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as s from "./schema";
import { DEMO_ADMIN, DEMO_SELLER, seedDemo } from "./seed-demo";

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is not set");
if (process.env.NODE_ENV === "production" && !process.env.ALLOW_SEED) {
  throw new Error("Refusing to seed in production. Set ALLOW_SEED=1 to override.");
}

const client = postgres(url, { max: 1 });
await seedDemo(drizzle(client, { schema: s, casing: "snake_case" }));
await client.end();
console.log(
  `✓ seeded demo data\n  seller: ${DEMO_SELLER.email} / ${DEMO_SELLER.password}\n  admin:  ${DEMO_ADMIN.email} / ${DEMO_ADMIN.password}`,
);
