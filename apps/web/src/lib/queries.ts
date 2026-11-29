import { listCategories as allCategories } from "@kokrochina/api";
import { cache } from "react";
import "server-only";
import {
  and,
  arrayOverlaps,
  asc,
  desc,
  eq,
  getDb,
  inArray,
  isNotNull,
  isNull,
  schema,
  sum,
} from "@kokrochina/db";

const { products, bundles, deviceModels } = schema;

export async function listProducts(
  filter: {
    category?: string;
    condition?: "new" | "used";
    fits?: string;
    limit?: number;
    sale?: boolean;
    phones?: boolean;
  } = {},
) {
  return getDb().query.products.findMany({
    where: and(
      eq(products.published, true),
      filter.category ? eq(products.category, filter.category) : undefined,
      filter.condition ? eq(products.condition, filter.condition) : undefined,
      filter.fits ? arrayOverlaps(products.fits, [filter.fits, "*"]) : undefined,
      filter.sale ? isNotNull(products.compareAtPrice) : undefined,
      filter.phones === true
        ? isNotNull(products.deviceModelId)
        : filter.phones === false
          ? isNull(products.deviceModelId)
          : undefined,
    ),
    with: {
      variants: { orderBy: (v, { asc }) => asc(v.position) },
      deviceModel: true,
      images: { orderBy: (i, { asc }) => asc(i.position), columns: { mediaId: true } },
    },
    orderBy: desc(products.createdAt),
    limit: filter.limit,
  });
}

export type ProductFull = Awaited<ReturnType<typeof listProducts>>[number];

export async function getProduct(slug: string) {
  return getDb().query.products.findFirst({
    where: and(eq(products.slug, slug), eq(products.published, true)),
    with: {
      variants: { orderBy: (v, { asc }) => asc(v.position) },
      deviceModel: true,
      images: { orderBy: (i, { asc }) => asc(i.position), columns: { mediaId: true } },
    },
  });
}

/** Categories with published products, in the order the owner set in the admin panel. */
export const listCategories = cache(async () => {
  const db = getDb();
  const [ordered, rows] = await Promise.all([
    allCategories(db),
    db
      .selectDistinct({ category: products.category })
      .from(products)
      .where(eq(products.published, true)),
  ]);
  const live = new Set(rows.map((r) => r.category));
  return ordered.map((c) => c.name).filter((c) => live.has(c));
});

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
        with: {
          product: {
            with: {
              variants: true,
              images: { orderBy: (i, { asc }) => asc(i.position), columns: { mediaId: true } },
            },
          },
        },
      },
    },
  });
}

export async function getVariants(ids: string[]) {
  if (!ids.length) return [];
  return getDb().query.variants.findMany({
    where: inArray(schema.variants.id, ids),
    with: {
      product: {
        with: { images: { orderBy: (i, { asc }) => asc(i.position), columns: { mediaId: true } } },
      },
    },
  });
}

/** Lowest price of the default variant, for cards. */
export function displayPrice(p: { price: number; variants: { priceDelta: number }[] }) {
  const deltas = p.variants.map((v) => v.priceDelta);
  return p.price + (deltas.includes(0) || !deltas.length ? 0 : Math.min(...deltas));
}

/** Best sellers by units ordered, topped up with the newest products. */
export async function listPopular(all: ProductFull[], limit = 4) {
  const rows = await getDb()
    .select({ id: schema.variants.productId, n: sum(schema.orderItems.quantity).mapWith(Number) })
    .from(schema.orderItems)
    .innerJoin(schema.variants, eq(schema.variants.id, schema.orderItems.variantId))
    .groupBy(schema.variants.productId)
    .orderBy(desc(sum(schema.orderItems.quantity)))
    .limit(limit * 3);
  const byId = new Map(all.map((p) => [p.id, p]));
  const top = rows.flatMap((r) => byId.get(r.id) ?? []);
  const rest = all.filter((p) => !top.includes(p));
  return [...top, ...rest].slice(0, limit);
}
