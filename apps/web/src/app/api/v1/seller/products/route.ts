import { AppError, createProduct, listSellerProducts, type ProductInput } from "@kokrochina/api";
import { json, query, route } from "@/server/http";

/** GET ?shopId=… — the seller's catalogue, including unpublished products. */
export const GET = route(({ db, actor, req }) => {
  const shopId = query(req).shopId ?? actor?.shopIds[0];
  if (!shopId) throw new AppError("VALIDATION", "shopId სავალდებულოა");
  return listSellerProducts(db, actor, shopId);
});

export const POST = route(
  async ({ db, actor, req }) => createProduct(db, actor, (await json(req)) as ProductInput),
  {
    status: 201,
    limit: 30,
  },
);
