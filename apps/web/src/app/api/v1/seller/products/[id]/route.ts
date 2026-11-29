import { updateProduct } from "@kokrochina/api";
import { json, route } from "@/server/http";

export const PATCH = route<{ id: string }>(async ({ db, actor, req, params }) =>
  updateProduct(db, actor, params.id, await json(req)),
);
