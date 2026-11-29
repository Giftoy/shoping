import { setStock } from "@kokrochina/api";
import { json, route } from "@/server/http";

/** Body: [{ variantId, stock }] */
export const PUT = route(async ({ db, actor, req }) => setStock(db, actor, await json(req)));
