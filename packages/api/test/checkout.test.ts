import { AppError, placeOrder } from "@kokrochina/api";
import { eq, schema } from "@kokrochina/db";
import { beforeEach, describe, expect, it } from "vitest";
import { checkoutBase, db, hasDb, key, reseed, setStockRaw, stockOf, variant } from "./helpers";

describe.skipIf(!hasDb)("checkout", () => {
  beforeEach(reseed);

  it("creates one order split per shop, decrements stock and applies trade-in", async () => {
    const phone = await variant("nova-12-pro", "256 GB");
    const glass = await variant("glass-nova-12-pro");
    const before = [await stockOf(phone.id), await stockOf(glass.id)];

    const res = await placeOrder(db, null, {
      ...checkoutBase,
      idempotencyKey: key(),
      items: [
        { variantId: phone.id, quantity: 1 },
        { variantId: glass.id, quantity: 2 },
      ],
      tradeIn: { model: "nova-11", storage: 128, condition: "good" },
    });

    expect(res.created).toBe(true);
    const order = await db.query.orders.findFirst({
      where: eq(schema.orders.id, res.id),
      with: { shopOrders: { with: { items: true } }, tradeIns: true },
    });
    expect(order?.shopOrders).toHaveLength(2); // Mobi Center + Kabeli
    expect(order?.subtotal).toBe(289900 + 2 * 3500);
    expect(order?.tradeInCredit).toBe(76500);
    expect(order?.total).toBe(289900 + 7000 - 76500);
    expect(order?.phone).toBe("599123456");
    expect(order?.tradeIns[0]?.status).toBe("scheduled");
    expect(await stockOf(phone.id)).toBe((before[0] ?? 0) - 1);
    expect(await stockOf(glass.id)).toBe((before[1] ?? 0) - 2);
  });

  it("is idempotent for the same key", async () => {
    const v = await variant("charger-45w");
    const k = key();
    const input = { ...checkoutBase, idempotencyKey: k, items: [{ variantId: v.id, quantity: 1 }] };
    const a = await placeOrder(db, null, input);
    const b = await placeOrder(db, null, input);
    expect(b.id).toBe(a.id);
    expect(b.created).toBe(false);
    const rows = await db.select().from(schema.orders).where(eq(schema.orders.idempotencyKey, k));
    expect(rows).toHaveLength(1);
  });

  it("rejects out-of-stock carts without touching stock", async () => {
    const a = await variant("pods-air");
    const b = await variant("powerbank-20k");
    await setStockRaw(a.id, 1);
    const stockB = await stockOf(b.id);
    await expect(
      placeOrder(db, null, {
        ...checkoutBase,
        idempotencyKey: key(),
        items: [
          { variantId: a.id, quantity: 2 },
          { variantId: b.id, quantity: 1 },
        ],
      }),
    ).rejects.toMatchObject({ code: "OUT_OF_STOCK" });
    expect(await stockOf(a.id)).toBe(1);
    expect(await stockOf(b.id)).toBe(stockB);
  });

  it("never oversells the last unit under concurrency", async () => {
    const v = await variant("orbi-watch-3");
    await setStockRaw(v.id, 1);
    const attempts = await Promise.allSettled(
      Array.from({ length: 5 }, () =>
        placeOrder(db, null, {
          ...checkoutBase,
          idempotencyKey: key(),
          items: [{ variantId: v.id, quantity: 1 }],
        }),
      ),
    );
    expect(attempts.filter((a) => a.status === "fulfilled")).toHaveLength(1);
    for (const a of attempts.filter((x) => x.status === "rejected")) {
      expect((a as PromiseRejectedResult).reason).toBeInstanceOf(AppError);
    }
    expect(await stockOf(v.id)).toBe(0);
  });

  it("refuses a trade-in without a phone in the cart", async () => {
    const v = await variant("charger-45w");
    await expect(
      placeOrder(db, null, {
        ...checkoutBase,
        idempotencyKey: key(),
        items: [{ variantId: v.id, quantity: 1 }],
        tradeIn: { model: "nova-11", storage: 128, condition: "good" },
      }),
    ).rejects.toMatchObject({ code: "VALIDATION" });
  });

  it("validates input (Georgian phone number)", async () => {
    const v = await variant("charger-45w");
    await expect(
      placeOrder(db, null, {
        ...checkoutBase,
        phone: "12345",
        idempotencyKey: key(),
        items: [{ variantId: v.id, quantity: 1 }],
      }),
    ).rejects.toThrow();
  });
});
