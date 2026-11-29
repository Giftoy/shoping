import { getOrder, getProvider, startPayment } from "@kokrochina/api";
import { guestOrderIds } from "@/server/guest-orders";
import { route } from "@/server/http";

/** Returns { paymentId, redirectUrl } — send the shopper to redirectUrl. */
export const POST = route<{ id: string }>(
  async ({ db, actor, params }) => {
    await getOrder(db, actor, params.id, { guestOrderIds: await guestOrderIds() });
    return startPayment(db, getProvider(), params.id);
  },
  { limit: 10 },
);
