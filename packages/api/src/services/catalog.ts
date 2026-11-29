import {
  and,
  arrayOverlaps,
  asc,
  type Db,
  desc,
  eq,
  ilike,
  inArray,
  or,
  schema,
} from "@kokrochina/db";
import { AppError } from "../errors";
import { ProductQuery } from "../schemas";

const { products, shops, deviceModels } = schema;

/** Subquery: only approved shops are visible to shoppers. */
export const activeShopIds = (db: Db) =>
  db.select({ id: shops.id }).from(shops).where(eq(shops.status, "active"));

/** Public catalog read used by /api/v1 (and the future mobile app). */
export async function searchProducts(db: Db, raw: unknown) {
  const q = ProductQuery.parse(raw);
  const shop = q.shop
    ? await db.query.shops.findFirst({ where: eq(shops.slug, q.shop) })
    : undefined;
  if (q.shop && !shop) return [];
  const term = q.q ? `%${q.q.replace(/[%_\\]/g, (c) => `\\${c}`)}%` : undefined;
  return db.query.products.findMany({
    where: and(
      eq(products.published, true),
      inArray(products.shopId, activeShopIds(db)),
      q.category ? eq(products.category, q.category) : undefined,
      shop ? eq(products.shopId, shop.id) : undefined,
      q.condition ? eq(products.condition, q.condition) : undefined,
      q.fits ? arrayOverlaps(products.fits, [q.fits, "*"]) : undefined,
      term ? or(ilike(products.name, term), ilike(products.category, term)) : undefined,
    ),
    with: {
      shop: { columns: { slug: true, name: true } },
      variants: {
        columns: { id: true, label: true, priceDelta: true, stock: true },
        orderBy: (v, { asc }) => asc(v.position),
      },
      deviceModel: { columns: { slug: true, name: true } },
    },
    orderBy: desc(products.createdAt),
    limit: q.limit,
    offset: q.offset,
  });
}

export async function getProductBySlug(db: Db, slug: string) {
  const p = await db.query.products.findFirst({
    where: and(
      eq(products.slug, slug),
      eq(products.published, true),
      inArray(products.shopId, activeShopIds(db)),
    ),
    with: { shop: { columns: { slug: true, name: true } }, variants: true, deviceModel: true },
  });
  if (!p) throw new AppError("NOT_FOUND", "პროდუქტი ვერ მოიძებნა");
  return p;
}

export async function listModels(db: Db) {
  return db.query.deviceModels.findMany({
    columns: { slug: true, brand: true, name: true, tradeInBase: true },
    orderBy: [asc(deviceModels.brand), desc(deviceModels.tradeInBase)],
  });
}
