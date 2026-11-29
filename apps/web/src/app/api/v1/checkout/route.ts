import { type CheckoutInput, placeOrder } from "@kokrochina/api";
import { rememberGuestOrder } from "@/server/guest-orders";
import { json, route } from "@/server/http";

/** Body: CheckoutInput. Send the same idempotencyKey when retrying. */
export const POST = route(
  async ({ db, actor, req }) => {
    const order = await placeOrder(db, actor, (await json(req)) as CheckoutInput);
    if (!actor) await rememberGuestOrder(order.id);
    return order;
  },
  { limit: 10, status: 201 },
);
