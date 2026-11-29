import { getOrder } from "@kokrochina/api";
import { guestOrderIds } from "@/server/guest-orders";
import { route } from "@/server/http";

export const GET = route<{ id: string }>(async ({ db, actor, params }) =>
  getOrder(db, actor, params.id, { guestOrderIds: await guestOrderIds() }),
);
