import { handleWebhook, placeOrder, signTestWebhook, startPayment } from "@kokrochina/api";
import { eq, schema } from "@kokrochina/db";
import { beforeEach, describe, expect, it } from "vitest";
import { testProvider } from "../src/payments/test-provider";
import { checkoutBase, db, hasDb, key, reseed, variant } from "./helpers";

const SECRET = "test-secret";
const provider = testProvider(SECRET, "http://localhost:3000");

async function paidFlow() {
  const v = await variant("charger-45w");
  const order = await placeOrder(db, null, {
    ...checkoutBase,
    idempotencyKey: key(),
    items: [{ variantId: v.id, quantity: 1 }],
  });
  const { paymentId } = await startPayment(db, provider, order.id);
  const body = JSON.stringify({
    providerRef: `test_${paymentId}`,
    status: "paid",
    amount: order.total,
  });
  return { order, paymentId, body };
}

const headers = (body: string, secret = SECRET) =>
  new Headers({ "x-signature": signTestWebhook(body, secret) });

describe.skipIf(!hasDb)("payments", () => {
  beforeEach(reseed);

  it("rejects a forged webhook", async () => {
    const { body } = await paidFlow();
    await expect(handleWebhook(db, provider, body, headers(body, "wrong"))).rejects.toMatchObject({
      code: "BAD_SIGNATURE",
    });
  });

  it("marks the order and every shop order paid, once", async () => {
    const { order, body } = await paidFlow();
    await expect(handleWebhook(db, provider, body, headers(body))).resolves.toMatchObject({
      status: "paid",
      replay: false,
    });
    await expect(handleWebhook(db, provider, body, headers(body))).resolves.toMatchObject({
      replay: true,
    });
    const o = await db.query.orders.findFirst({
      where: eq(schema.orders.id, order.id),
      with: { shopOrders: true },
    });
    expect(o?.status).toBe("paid");
    expect(o?.shopOrders.every((s) => s.status === "paid")).toBe(true);
    await expect(startPayment(db, provider, order.id)).rejects.toMatchObject({ code: "CONFLICT" });
  });

  it("fails the payment when the amount does not match", async () => {
    const { order, paymentId } = await paidFlow();
    const body = JSON.stringify({ providerRef: `test_${paymentId}`, status: "paid", amount: 1 });
    await expect(handleWebhook(db, provider, body, headers(body))).rejects.toMatchObject({
      code: "CONFLICT",
    });
    const o = await db.query.orders.findFirst({ where: eq(schema.orders.id, order.id) });
    expect(o?.status).toBe("pending");
  });
});
