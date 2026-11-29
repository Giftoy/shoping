import "server-only";
import { activeShopIds } from "@kokrochina/api";
import { and, arrayOverlaps, asc, desc, eq, getDb, inArray, schema } from "@kokrochina/db";

const { products, shops, bundles, deviceModels } = schema;

export async function listProducts(
  filter: {
    category?: string;
    shop?: string;
    condition?: "new" | "used";
    fits?: string;
    limit?: number;
  } = {},
) {
  const db = getDb();
  const shopRow = filter.shop
    ? await db.query.shops.findFirst({ where: eq(shops.slug, filter.shop) })
    : undefined;
  return db.query.products.findMany({
    where: and(
      eq(products.published, true),
      inArray(products.shopId, activeShopIds(db)),
      filter.category ? eq(products.category, filter.category) : undefined,
      shopRow ? eq(products.shopId, shopRow.id) : undefined,
      filter.condition ? eq(products.condition, filter.condition) : undefined,
      filter.fits ? arrayOverlaps(products.fits, [filter.fits, "*"]) : undefined,
    ),
    with: { shop: true, variants: { orderBy: (v, { asc }) => asc(v.position) }, deviceModel: true },
    orderBy: desc(products.createdAt),
    limit: filter.limit,
  });
}

export type ProductFull = Awaited<ReturnType<typeof listProducts>>[number];

export async function getProduct(slug: string) {
  const db = getDb();
  return db.query.products.findFirst({
    where: and(
      eq(products.slug, slug),
      eq(products.published, true),
      inArray(products.shopId, activeShopIds(db)),
    ),
    with: { shop: true, variants: { orderBy: (v, { asc }) => asc(v.position) }, deviceModel: true },
  });
}

export async function listShops() {
  return getDb().query.shops.findMany({
    where: eq(shops.status, "active"),
    orderBy: asc(shops.createdAt),
  });
}

export async function listCategories() {
  const rows = await getDb()
    .selectDistinct({ category: products.category })
    .from(products)
    .orderBy(products.category);
  return rows.map((r) => r.category);
}

export async function listDeviceModels() {
  return getDb().query.deviceModels.findMany({
    orderBy: [asc(deviceModels.brand), desc(deviceModels.tradeInBase)],
  });
}

export async function listBundles() {
  return getDb().query.bundles.findMany({
    orderBy: asc(bundles.position),
    with: {
      items: {
        orderBy: (i, { asc }) => asc(i.position),
        with: { product: { with: { shop: true, variants: true } } },
      },
    },
  });
}

export async function getVariants(ids: string[]) {
  if (!ids.length) return [];
  return getDb().query.variants.findMany({
    where: inArray(schema.variants.id, ids),
    with: { product: { with: { shop: true } } },
  });
}

/** Lowest price of the default variant, for cards. */
export function displayPrice(p: { price: number; variants: { priceDelta: number }[] }) {
  const deltas = p.variants.map((v) => v.priceDelta);
  return p.price + (deltas.includes(0) || !deltas.length ? 0 : Math.min(...deltas));
}
