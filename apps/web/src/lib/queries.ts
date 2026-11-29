import "server-only";
import { and, asc, desc, eq, getDb, inArray, schema } from "@molo/db";

const { products, shops, looks } = schema;

export async function listProducts(
  filter: { category?: string; shop?: string; limit?: number } = {},
) {
  const db = getDb();
  const shopRow = filter.shop
    ? await db.query.shops.findFirst({ where: eq(shops.slug, filter.shop) })
    : undefined;
  return db.query.products.findMany({
    where: and(
      eq(products.published, true),
      filter.category ? eq(products.category, filter.category) : undefined,
      shopRow ? eq(products.shopId, shopRow.id) : undefined,
    ),
    with: { shop: true, variants: true },
    orderBy: desc(products.createdAt),
    limit: filter.limit,
  });
}

export type ProductWithShop = Awaited<ReturnType<typeof listProducts>>[number];

export async function getProduct(slug: string) {
  return getDb().query.products.findFirst({
    where: eq(products.slug, slug),
    with: { shop: true, variants: { orderBy: (v, { asc }) => asc(v.id) } },
  });
}

export async function listShops() {
  return getDb().query.shops.findMany({ orderBy: asc(shops.createdAt) });
}

export async function listCategories() {
  const rows = await getDb()
    .selectDistinct({ category: products.category })
    .from(products)
    .orderBy(products.category);
  return rows.map((r) => r.category);
}

export async function listLooks() {
  return getDb().query.looks.findMany({
    orderBy: asc(looks.position),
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
