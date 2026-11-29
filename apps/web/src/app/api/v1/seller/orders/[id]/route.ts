import { updateShopOrderStatus } from "@kokrochina/api";
import { json, route } from "@/server/http";

/** Body: { status } — packing → out_for_delivery → delivered, or cancelled. */
export const PATCH = route<{ id: string }>(async ({ db, actor, req, params }) =>
  updateShopOrderStatus(db, actor, params.id, await json(req)),
);
