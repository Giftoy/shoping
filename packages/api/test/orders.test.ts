import { getOrder, placeOrder, updateShopOrderStatus } from "@kokrochina/api";
import { eq, schema } from "@kokrochina/db";
import { beforeEach, describe, expect, it } from "vitest";
import { checkoutBase, db, hasDb, key, reseed, sellerOf, stockOf, variant } from "./helpers";

async function twoShopOrder() {
  const charger = await variant("charger-45w"); // Mobi Center
  const pods = await variant("pods-air"); // ტექნო სახლი
  const res = await placeOrder(db, null, {
    ...checkoutBase,
    idempotencyKey: key(),
    items: [
      { variantId: charger.id, quantity: 1 },
      { variantId: pods.id, quantity: 1 },
    ],
  });
  const order = await db.query.orders.findFirst({
    where: eq(schema.orders.id, res.id),
    with: { shopOrders: true },
  });
  const mobiId = charger.product.shopId;
  const mobiSo = order?.shopOrders.find((s) => s.shopId === mobiId);
  const otherSo = order?.shopOrders.find((s) => s.shopId !== mobiId);
  if (!order || !mobiSo || !otherSo) throw new Error("setup");
  return { order, mobiSo, otherSo, charger };
}

describe.skipIf(!hasDb)("shop order lifecycle", () => {
  beforeEach(reseed);

  it("lets a seller move only their own shop order, forward only", async () => {
    const { mobiSo, otherSo } = await twoShopOrder();
    const seller = await sellerOf("mobi-center");
    await db
      .update(schema.shopOrders)
      .set({ status: "paid" })
      .where(eq(schema.shopOrders.id, mobiSo.id));

    await expect(
      updateShopOrderStatus(db, seller, otherSo.id, { status: "packing" }),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(
      updateShopOrderStatus(db, seller, mobiSo.id, { status: "delivered" }),
    ).rejects.toMatchObject({ code: "INVALID_TRANSITION" });
    await expect(
      updateShopOrderStatus(db, seller, mobiSo.id, { status: "paid" }),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(
      updateShopOrderStatus(db, seller, mobiSo.id, { status: "packing" }),
    ).resolves.toMatchObject({ status: "packing" });
    await expect(
      updateShopOrderStatus(db, null, mobiSo.id, { status: "out_for_delivery" }),
    ).rejects.toMatchObject({ code: "UNAUTHORIZED" });
  });

  it("restocks on cancel and keeps the parent order status in sync", async () => {
    const { order, mobiSo, otherSo, charger } = await twoShopOrder();
    const seller = await sellerOf("mobi-center");
    const before = await stockOf(charger.id);
    await db
      .update(schema.shopOrders)
      .set({ status: "paid" })
      .where(eq(schema.shopOrders.id, otherSo.id));

    await updateShopOrderStatus(db, seller, mobiSo.id, { status: "cancelled" });
    expect(await stockOf(charger.id)).toBe(before + 1);
    const parent = await db.query.orders.findFirst({ where: eq(schema.orders.id, order.id) });
    expect(parent?.status).toBe("paid"); // the other shop's part is still active
  });

  it("shows sellers only their part of a shared order", async () => {
    const { order, mobiSo } = await twoShopOrder();
    const seller = await sellerOf("mobi-center");
    const seen = await getOrder(db, seller, order.id);
    expect(seen.shopOrders.map((s) => s.id)).toEqual([mobiSo.id]);
    await expect(getOrder(db, null, order.id)).rejects.toMatchObject({ code: "NOT_FOUND" });
    await expect(getOrder(db, null, order.id, { guestOrderIds: [order.id] })).resolves.toBeTruthy();
  });
});
