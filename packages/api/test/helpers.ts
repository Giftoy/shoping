import type { Actor } from "@kokrochina/api";
import { type Db, eq, schema } from "@kokrochina/db";
import { seedDemo } from "@kokrochina/db/seed";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";

export const hasDb = Boolean(process.env.TEST_DATABASE_URL);

const client = hasDb
  ? postgres(process.env.TEST_DATABASE_URL as string, { max: 5, onnotice: () => {} })
  : null;
export const db = (client ? drizzle(client, { schema, casing: "snake_case" }) : null) as Db;

export async function reseed() {
  await seedDemo(db);
}

export async function shopId(slug: string) {
  const s = await db.query.shops.findFirst({ where: eq(schema.shops.slug, slug) });
  if (!s) throw new Error(`no shop ${slug}`);
  return s.id;
}

export async function variant(productSlug: string, label?: string) {
  const p = await db.query.products.findFirst({
    where: eq(schema.products.slug, productSlug),
    with: { variants: true },
  });
  const v =
    p?.variants.find((x) => (label ? x.label === label : x.priceDelta === 0)) ?? p?.variants[0];
  if (!p || !v) throw new Error(`no variant ${productSlug}`);
  return { ...v, product: p };
}

export async function stockOf(variantId: string) {
  const v = await db.query.variants.findFirst({ where: eq(schema.variants.id, variantId) });
  return v?.stock ?? -1;
}

export async function setStockRaw(variantId: string, stock: number) {
  await db.update(schema.variants).set({ stock }).where(eq(schema.variants.id, variantId));
}

export async function sellerOf(slug: string): Promise<Actor> {
  return { userId: "demo-seller", role: "seller", shopIds: [await shopId(slug)] };
}

export const customer: Actor = { userId: "demo-seller", role: "customer", shopIds: [] };

let n = 0;
export const key = () => `test-key-${Date.now()}-${++n}`;

export const checkoutBase = {
  customerName: "ნინო ბერიძე",
  phone: "599 12 34 56",
  address: "თბილისი, ვაჟა-ფშაველას 12",
  paymentMethod: "card" as const,
};
