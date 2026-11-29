import {
  DEFAULT_SHOP,
  deleteProducts,
  duplicateProduct,
  getShopSettings,
  placeOrder,
  quickEditProduct,
  setDiscount,
  updateShopSettings,
} from "@kokrochina/api";
import { eq, schema } from "@kokrochina/db";
import { beforeEach, describe, expect, it } from "vitest";
import { admin, checkoutBase, customer, db, hasDb, key, reseed, stockOf, variant } from "./helpers";

describe.skipIf(!hasDb)("shop options and product quick actions", () => {
  beforeEach(async () => {
    await reseed();
    await db.delete(schema.settings).where(eq(schema.settings.key, "shop"));
  });

  it("pickup is free, courier uses the owner's fee, disabled options are refused", async () => {
    const glass = await variant("glass-iphone-17-pro");
    await updateShopSettings(db, admin, { ...DEFAULT_SHOP, deliveryFee: 900, freeDeliveryFrom: 0 });
    const courier = await placeOrder(db, null, {
      ...checkoutBase,
      idempotencyKey: key(),
      items: [{ variantId: glass.id, quantity: 1 }],
    });
    const c = await db.query.orders.findFirst({ where: eq(schema.orders.id, courier.id) });
    expect(c?.delivery).toBe(900);
    const pickup = await placeOrder(db, null, {
      ...checkoutBase,
      address: undefined,
      fulfillment: "pickup",
      paymentMethod: "cash",
      idempotencyKey: key(),
      items: [{ variantId: glass.id, quantity: 1 }],
    });
    const p = await db.query.orders.findFirst({ where: eq(schema.orders.id, pickup.id) });
    expect(p?.delivery).toBe(0);
    expect(p?.fulfillment).toBe("pickup");
    await expect(
      placeOrder(db, null, {
        ...checkoutBase,
        paymentMethod: "transfer",
        idempotencyKey: key(),
        items: [{ variantId: glass.id, quantity: 1 }],
      }),
    ).rejects.toMatchObject({ code: "VALIDATION" });
    await expect(updateShopSettings(db, customer, DEFAULT_SHOP)).rejects.toMatchObject({
      code: "FORBIDDEN",
    });
    expect((await getShopSettings(db)).deliveryFee).toBe(900);
  });

  it("quick edit, discount, duplicate and delete", async () => {
    const glass = await variant("glass-iphone-17-pro");
    await quickEditProduct(db, admin, glass.productId, { price: 4500, stock: 7, published: true });
    expect(await stockOf(glass.id)).toBe(7);

    const d = await setDiscount(db, admin, glass.productId, { percent: 20 });
    expect(d).toEqual({ price: 3600, compareAtPrice: 4500 });
    expect(await setDiscount(db, admin, glass.productId, { percent: 0 })).toEqual({
      price: 4500,
      compareAtPrice: null,
    });

    const copy = await duplicateProduct(db, admin, glass.productId);
    expect(copy.published).toBe(false);
    expect(copy.slug).toBe(`${glass.product.slug}-copy`);
    const res = await deleteProducts(db, admin, [copy.id]);
    expect(res).toEqual({ deleted: 1, kept: 0 });
    expect(await db.query.products.findFirst({ where: eq(schema.products.id, copy.id) })).toBe(
      undefined,
    );
  });

  it("keeps ordered products for history and hides them instead", async () => {
    const glass = await variant("glass-iphone-17-pro");
    await placeOrder(db, null, {
      ...checkoutBase,
      idempotencyKey: key(),
      items: [{ variantId: glass.id, quantity: 1 }],
    });
    expect(await deleteProducts(db, admin, [glass.productId])).toEqual({ deleted: 0, kept: 1 });
    const p = await db.query.products.findFirst({ where: eq(schema.products.id, glass.productId) });
    expect(p?.published).toBe(false);
  });
});
