import {
  createProduct,
  inspectTradeIn,
  placeOrder,
  setStock,
  updateProduct,
} from "@kokrochina/api";
import { eq, schema } from "@kokrochina/db";
import { beforeEach, describe, expect, it } from "vitest";
import { checkoutBase, db, hasDb, key, reseed, sellerOf, shopId, variant } from "./helpers";

const caseInput = async () => ({
  shopId: await shopId("mobi-center"),
  slug: `case-orbi-s5-${Date.now()}`,
  name: "სილიკონის ქეისი Orbi S5",
  category: "ქეისი",
  art: "case" as const,
  color: "#1d2b4a",
  price: 4900,
  fits: ["orbi-s5"],
  variants: [{ label: "სტანდარტი", stock: 10 }],
});

describe.skipIf(!hasDb)("seller tools", () => {
  beforeEach(reseed);

  it("creates a product with variants and validated compatibility", async () => {
    const seller = await sellerOf("mobi-center");
    const p = await createProduct(db, seller, await caseInput());
    const vs = await db.query.variants.findMany({ where: eq(schema.variants.productId, p.id) });
    expect(vs).toHaveLength(1);
    await expect(
      createProduct(db, seller, { ...(await caseInput()), fits: ["iphone-99"] }),
    ).rejects.toMatchObject({ code: "VALIDATION" });
    await expect(
      createProduct(db, seller, { ...(await caseInput()), slug: p.slug }),
    ).rejects.toMatchObject({ code: "CONFLICT" });
  });

  it("forbids acting on another shop", async () => {
    const seller = await sellerOf("mobi-center");
    const foreign = { ...(await caseInput()), shopId: await shopId("kabeli") };
    await expect(createProduct(db, seller, foreign)).rejects.toMatchObject({ code: "FORBIDDEN" });
    const glass = await variant("glass-nova-12-pro"); // Kabeli
    await expect(setStock(db, seller, [{ variantId: glass.id, stock: 0 }])).rejects.toMatchObject({
      code: "FORBIDDEN",
    });
    await expect(updateProduct(db, seller, glass.product.id, { price: 100 })).rejects.toMatchObject(
      { code: "FORBIDDEN" },
    );
  });

  it("requires battery health for used phones and a discount above the price", async () => {
    const seller = await sellerOf("mobi-center");
    const used = {
      ...(await caseInput()),
      art: "phone" as const,
      category: "ტელეფონი",
      condition: "used" as const,
      deviceModel: "nova-11",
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
    await expect(createProduct(db, seller, used)).rejects.toThrow(/ბატარეის/);
    await expect(
      createProduct(db, seller, { ...(await caseInput()), compareAtPrice: 100 }),
    ).rejects.toThrow(/ძველი ფასი/);
  });

  it("lets the phone's shop inspect a trade-in, never above the quote", async () => {
    const phone = await variant("nova-12-pro");
    const order = await placeOrder(db, null, {
      ...checkoutBase,
      idempotencyKey: key(),
      items: [{ variantId: phone.id, quantity: 1 }],
      tradeIn: { model: "nova-10", storage: 128, condition: "perfect" },
    });
    const t = await db.query.tradeIns.findFirst({ where: eq(schema.tradeIns.orderId, order.id) });
    if (!t) throw new Error("no trade-in");
    const other = await sellerOf("kabeli");
    const mine = await sellerOf("mobi-center");
    await expect(inspectTradeIn(db, other, t.id, { accept: true })).rejects.toMatchObject({
      code: "FORBIDDEN",
    });
    await expect(
      inspectTradeIn(db, mine, t.id, { accept: true, finalValue: t.quotedValue + 1 }),
    ).rejects.toMatchObject({ code: "VALIDATION" });
    await expect(
      inspectTradeIn(db, mine, t.id, { accept: true, finalValue: 50000 }),
    ).resolves.toMatchObject({ status: "accepted", finalValue: 50000 });
    await expect(inspectTradeIn(db, mine, t.id, { accept: false })).rejects.toMatchObject({
      code: "INVALID_TRANSITION",
    });
  });
});
