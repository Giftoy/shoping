import { and, type Db, eq, schema } from "@kokrochina/db";
import { audit } from "../audit";
import { AppError } from "../errors";
import type { PaymentProvider } from "../payments/provider";
import { markOrderPaid } from "./orders";

const { payments, orders } = schema;

/** Creates (or reuses) a pending payment for an unpaid card / installment order. */
export async function startPayment(db: Db, provider: PaymentProvider, orderId: string) {
  const order = await db.query.orders.findFirst({ where: eq(orders.id, orderId) });
  if (!order) throw new AppError("NOT_FOUND", "შეკვეთა ვერ მოიძებნა");
  if (order.paymentMethod === "cash" || order.paymentMethod === "transfer")
    throw new AppError(
      "VALIDATION",
      order.paymentMethod === "cash"
        ? "ეს შეკვეთა ადგილზე გადაიხდება"
        : "ეს შეკვეთა გადარიცხვით გადაიხდება",
    );
  if (order.status !== "pending")
    throw new AppError("CONFLICT", "შეკვეთა უკვე გადახდილია ან გაუქმებულია");

  const open = await db.query.payments.findFirst({
    where: and(
      eq(payments.orderId, order.id),
      eq(payments.status, "pending"),
      eq(payments.provider, provider.name),
    ),
  });
  const payment =
    open ??
    (
      await db
        .insert(payments)
        .values({ orderId: order.id, provider: provider.name, amount: order.total })
        .returning()
    )[0];
  if (!payment) throw new Error("payment insert failed");

  const res = await provider.createPayment({
    paymentId: payment.id,
    orderId: order.id,
    orderNumber: order.number,
    amount: payment.amount,
    method: order.paymentMethod === "installment" ? "installment" : "card",
    returnUrl: `/orders/${order.id}`,
  });
  await db
    .update(payments)
    .set({ providerRef: res.providerRef })
    .where(eq(payments.id, payment.id));
  return { paymentId: payment.id, redirectUrl: res.redirectUrl };
}

/**
 * Verifies and applies a provider webhook. Idempotent: replays of the same event are no-ops.
 * The paid amount must match what we asked for.
 */
export async function handleWebhook(
  db: Db,
  provider: PaymentProvider,
  rawBody: string,
  headers: Headers,
) {
  const event = await provider.parseWebhook(rawBody, headers);
  return db.transaction(async (tx) => {
    const [payment] = await tx
      .select()
      .from(payments)
      .where(and(eq(payments.provider, provider.name), eq(payments.providerRef, event.providerRef)))
      .for("update");
    if (!payment) throw new AppError("NOT_FOUND", "unknown payment");
    if (payment.status !== "pending")
      return { paymentId: payment.id, status: payment.status, replay: true };

    if (event.status === "paid" && event.amount !== payment.amount) {
      await tx
        .update(payments)
        .set({ status: "failed", raw: event.raw as object })
        .where(eq(payments.id, payment.id));
      await audit(tx, null, "payment.amount_mismatch", "payment", payment.id, {
        expected: payment.amount,
        got: event.amount,
      });
      throw new AppError("CONFLICT", "paid amount does not match");
    }

    await tx
      .update(payments)
      .set({ status: event.status, raw: event.raw as object })
      .where(eq(payments.id, payment.id));
    if (event.status === "paid") await markOrderPaid(tx, payment.orderId);
    await audit(tx, null, `payment.${event.status}`, "payment", payment.id, {
      orderId: payment.orderId,
    });
    return { paymentId: payment.id, status: event.status, replay: false };
  });
}
