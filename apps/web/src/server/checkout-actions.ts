"use server";
import {
  getOrder,
  getProvider,
  handleWebhook,
  placeOrder,
  signTestWebhook,
  startPayment,
  toAppError,
} from "@kokrochina/api";
import { eq, getDb, schema } from "@kokrochina/db";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { readCart, readTradeIn } from "@/lib/cart";
import { getActor } from "./actor";
import { guestOrderIds, rememberGuestOrder } from "./guest-orders";

export type CheckoutState = { error?: string; fields?: Record<string, string> } | undefined;

export async function checkoutAction(_prev: CheckoutState, form: FormData): Promise<CheckoutState> {
  const db = getDb();
  const actor = await getActor();
  const items = await readCart();
  const fields = {
    customerName: String(form.get("customerName") ?? ""),
    phone: String(form.get("phone") ?? ""),
    address: String(form.get("address") ?? ""),
    paymentMethod: String(form.get("paymentMethod") ?? "card"),
    fulfillment: form.get("fulfillment") === "pickup" ? "pickup" : "courier",
  };
  let orderId: string;
  try {
    const order = await placeOrder(db, actor, {
      ...fields,
      paymentMethod: fields.paymentMethod as "card" | "installment" | "cash" | "transfer",
      fulfillment: fields.fulfillment as "courier" | "pickup",
      address: fields.fulfillment === "pickup" ? undefined : fields.address,
      items,
      tradeIn: await readTradeIn(),
      idempotencyKey: String(form.get("idempotencyKey") ?? ""),
    });
    orderId = order.id;
  } catch (err) {
    const e = toAppError(err);
    if (!e) throw err;
    const detail =
      Array.isArray(e.details) && e.code === "VALIDATION"
        ? (e.details[0] as { message?: string })?.message
        : undefined;
    return { error: detail ?? e.message, fields };
  }

  const jar = await cookies();
  jar.delete("kk_cart");
  jar.delete("kk_tradein");
  if (!actor) await rememberGuestOrder(orderId);

  let payUrl: string | null = null;
  if (fields.paymentMethod === "card" || fields.paymentMethod === "installment") {
    // If no payment provider is configured yet the order still exists: the order page offers "pay".
    payUrl = await startPayment(db, getProvider(), orderId)
      .then((r) => new URL(r.redirectUrl).pathname)
      .catch((err) => {
        console.error("payment start failed", err);
        return null;
      });
  }
  redirect((payUrl ?? `/orders/${orderId}?new=1`) as "/");
}

export async function payAgainAction(orderId: string) {
  const db = getDb();
  await getOrder(db, await getActor(), orderId, { guestOrderIds: await guestOrderIds() });
  const { redirectUrl } = await startPayment(db, getProvider(), orderId);
  redirect(new URL(redirectUrl).pathname as "/");
}

/** Test provider only: simulates the bank calling our webhook with a valid signature. */
export async function simulateTestPayment(paymentId: string, outcome: "paid" | "failed") {
  if (process.env.NODE_ENV === "production" && process.env.ALLOW_TEST_PAYMENTS !== "1")
    throw new Error("disabled");
  const db = getDb();
  const payment = await db.query.payments.findFirst({ where: eq(schema.payments.id, paymentId) });
  if (!payment?.providerRef) throw new Error("unknown payment");
  const body = JSON.stringify({
    providerRef: payment.providerRef,
    status: outcome,
    amount: payment.amount,
  });
  const secret = process.env.PAYMENT_WEBHOOK_SECRET ?? "dev-webhook-secret";
  await handleWebhook(
    db,
    getProvider("test"),
    body,
    new Headers({ "x-signature": signTestWebhook(body, secret) }),
  );
  redirect(`/orders/${payment.orderId}` as "/");
}
