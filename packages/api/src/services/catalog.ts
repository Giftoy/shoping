import { and, arrayOverlaps, asc, type Db, desc, eq, ilike, or, schema } from "@kokrochina/db";
import { AppError } from "../errors";
import { ProductQuery } from "../schemas";

const { products, deviceModels } = schema;

/** Public catalog read used by /api/v1 (and the future mobile app). */
export async function searchProducts(db: Db, raw: unknown) {
  const q = ProductQuery.parse(raw);
  const term = q.q ? `%${q.q.replace(/[%_\\]/g, (c) => `\\${c}`)}%` : undefined;
  return db.query.products.findMany({
    where: and(
      eq(products.published, true),
      q.category ? eq(products.category, q.category) : undefined,
      q.condition ? eq(products.condition, q.condition) : undefined,
      q.fits ? arrayOverlaps(products.fits, [q.fits, "*"]) : undefined,
      term ? or(ilike(products.name, term), ilike(products.category, term)) : undefined,
    ),
    with: {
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
    where: and(eq(products.slug, slug), eq(products.published, true)),
    with: {
      variants: { orderBy: (v, { asc }) => asc(v.position) },
      deviceModel: true,
    },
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
