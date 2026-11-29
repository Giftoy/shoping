import {
  createProduct,
  inspectTradeIn,
  listInventory,
  placeOrder,
  setStock,
  updateProduct,
} from "@kokrochina/api";
import { eq, schema } from "@kokrochina/db";
import { beforeEach, describe, expect, it } from "vitest";
import { admin, checkoutBase, customer, db, hasDb, key, reseed, stockOf, variant } from "./helpers";

const caseInput = () => ({
  slug: `case-s25-${Date.now()}`,
  name: "სილიკონის ქეისი Galaxy S25 Ultra",
  category: "ქეისი",
  art: "case" as const,
  color: "#1d2b4a",
  price: 4900,
  fits: ["galaxy-s25-ultra"],
  variants: [{ label: "სტანდარტი", stock: 10 }],
});

describe.skipIf(!hasDb)("inventory (admin)", () => {
  beforeEach(reseed);

  it("creates a product with variants and validated compatibility", async () => {
    const p = await createProduct(db, admin, caseInput());
    const vs = await db.query.variants.findMany({ where: eq(schema.variants.productId, p.id) });
    expect(vs).toHaveLength(1);
    await expect(
      createProduct(db, admin, { ...caseInput(), fits: ["iphone-99"] }),
    ).rejects.toMatchObject({ code: "VALIDATION" });
    await expect(createProduct(db, admin, { ...caseInput(), slug: p.slug })).rejects.toMatchObject({
      code: "CONFLICT",
    });
    expect((await listInventory(db, admin)).some((x) => x.id === p.id)).toBe(true);
  });

  it("is closed to customers and guests", async () => {
    const glass = await variant("glass-iphone-17-pro");
    await expect(createProduct(db, customer, caseInput())).rejects.toMatchObject({
      code: "FORBIDDEN",
    });
    await expect(setStock(db, null, [{ variantId: glass.id, stock: 0 }])).rejects.toMatchObject({
      code: "UNAUTHORIZED",
    });
    await expect(
      updateProduct(db, customer, glass.product.id, { price: 100 }),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(listInventory(db, customer)).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("updates stock in bulk", async () => {
    const glass = await variant("glass-iphone-17-pro");
    await expect(setStock(db, admin, [{ variantId: glass.id, stock: 42 }])).resolves.toEqual({
      updated: 1,
    });
    expect(await stockOf(glass.id)).toBe(42);
  });

  it("requires battery health for used phones and a discount above the price", async () => {
    const used = {
      ...caseInput(),
      art: "phone" as const,
      category: "ტელეფონი",
      condition: "used" as const,
      deviceModel: "iphone-16",
      fits: [],
      specs: {
        screen: "6.1″",
        camera: "48 MP",
        battery: "4000 mAh",
        screenIn: 6.1,
        cameraMp: 48,
        batteryMah: 4000,
      },
    };
    await expect(createProduct(db, admin, used)).rejects.toThrow(/ბატარეის/);
    await expect(createProduct(db, admin, { ...caseInput(), compareAtPrice: 100 })).rejects.toThrow(
      /ძველი ფასი/,
    );
  });

  it("inspects a trade-in, never above the quote", async () => {
    const phone = await variant("iphone-17-pro");
    const order = await placeOrder(db, null, {
      ...checkoutBase,
      idempotencyKey: key(),
      items: [{ variantId: phone.id, quantity: 1 }],
      tradeIn: { model: "iphone-15", storage: 128, condition: "perfect" },
    });
    const t = await db.query.tradeIns.findFirst({ where: eq(schema.tradeIns.orderId, order.id) });
    if (!t) throw new Error("no trade-in");
    await expect(inspectTradeIn(db, customer, t.id, { accept: true })).rejects.toMatchObject({
      code: "FORBIDDEN",
    });
    await expect(
      inspectTradeIn(db, admin, t.id, { accept: true, finalValue: t.quotedValue + 1 }),
    ).rejects.toMatchObject({ code: "VALIDATION" });
    await expect(
      inspectTradeIn(db, admin, t.id, { accept: true, finalValue: 50000 }),
    ).resolves.toMatchObject({ status: "accepted", finalValue: 50000 });
    await expect(inspectTradeIn(db, admin, t.id, { accept: false })).rejects.toMatchObject({
      code: "INVALID_TRANSITION",
    });
  });
});
