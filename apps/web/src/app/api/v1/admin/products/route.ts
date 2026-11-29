import { createProduct, listInventory, type ProductInput } from "@kokrochina/api";
import { json, route } from "@/server/http";

/** GET — the whole catalogue, including unpublished products. */
export const GET = route(({ db, actor }) => listInventory(db, actor));

export const POST = route(
  async ({ db, actor, req }) => createProduct(db, actor, (await json(req)) as ProductInput),
  {
    status: 201,
    limit: 30,
  },
);
