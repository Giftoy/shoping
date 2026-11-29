import { getOrder, placeOrder, updateOrderStatus } from "@kokrochina/api";
import { eq, schema } from "@kokrochina/db";
import { beforeEach, describe, expect, it } from "vitest";
import { admin, checkoutBase, customer, db, hasDb, key, reseed, stockOf, variant } from "./helpers";

async function newOrder() {
  const charger = await variant("charger-45w");
  const pods = await variant("airpods-pro-2");
  const res = await placeOrder(db, null, {
    ...checkoutBase,
    idempotencyKey: key(),
    items: [
      { variantId: charger.id, quantity: 1 },
      { variantId: pods.id, quantity: 1 },
    ],
  });
  return { id: res.id, charger, pods };
}

describe.skipIf(!hasDb)("order lifecycle", () => {
  beforeEach(reseed);

  it("lets only the admin move an order, forward only", async () => {
    const { id } = await newOrder();
    await expect(updateOrderStatus(db, customer, id, { status: "paid" })).rejects.toMatchObject({
      code: "FORBIDDEN",
    });
    await expect(updateOrderStatus(db, null, id, { status: "paid" })).rejects.toMatchObject({
      code: "UNAUTHORIZED",
    });
    await expect(updateOrderStatus(db, admin, id, { status: "delivered" })).rejects.toMatchObject({
      code: "INVALID_TRANSITION",
    });
    for (const status of ["paid", "packing", "out_for_delivery", "delivered"] as const) {
      await expect(updateOrderStatus(db, admin, id, { status })).resolves.toMatchObject({ status });
    }
  });

  it("restocks on cancel and marks items returned on return", async () => {
    const { id, charger, pods } = await newOrder();
    const before = await stockOf(charger.id);
    await updateOrderStatus(db, admin, id, { status: "cancelled" });
    expect(await stockOf(charger.id)).toBe(before + 1);

    const second = await newOrder();
    for (const status of ["paid", "packing", "out_for_delivery", "delivered", "returned"] as const)
      await updateOrderStatus(db, admin, second.id, { status });
    const items = await db.query.orderItems.findMany({
      where: eq(schema.orderItems.orderId, second.id),
    });
    expect(items.every((i) => i.returned)).toBe(true);
    expect(await stockOf(pods.id)).toBeGreaterThan(0);
  });

  it("shows an order to its guest, the admin, and nobody else", async () => {
    const { id } = await newOrder();
    await expect(getOrder(db, null, id)).rejects.toMatchObject({ code: "NOT_FOUND" });
    await expect(getOrder(db, customer, id)).rejects.toMatchObject({ code: "NOT_FOUND" });
    await expect(getOrder(db, null, id, { guestOrderIds: [id] })).resolves.toBeTruthy();
    await expect(getOrder(db, admin, id)).resolves.toMatchObject({ id });
  });
});
