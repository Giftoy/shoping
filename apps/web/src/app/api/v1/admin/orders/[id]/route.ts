import { updateOrderStatus } from "@kokrochina/api";
import { json, route } from "@/server/http";

/** Body: { status } — paid → packing → out_for_delivery → delivered (→ returned), or cancelled. */
export const PATCH = route<{ id: string }>(async ({ db, actor, req, params }) =>
  updateOrderStatus(db, actor, params.id, await json(req)),
);
