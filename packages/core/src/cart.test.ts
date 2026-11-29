import { describe, expect, it } from "vitest";
import { addItems, type CartLine, DELIVERY_FEE, removeItem, summarizeCart } from "./cart";

const line = (id: string, unitPrice: number, quantity = 1): CartLine => ({
  variantId: `${id}-${unitPrice}`,
  productName: "x",
  label: "256 GB",
  unitPrice,
  quantity,
});

describe("summarizeCart", () => {
  it("sums lines and charges a single delivery fee", () => {
    const s = summarizeCart([line("a", 4500), line("b", 3000), line("a", 1000, 2)]);
    expect(s.subtotal).toBe(9500);
    expect(s.itemCount).toBe(4);
    expect(s.delivery).toBe(DELIVERY_FEE);
    expect(s.total).toBe(9500 + DELIVERY_FEE);
  });
  it("is free over the threshold and for an empty cart", () => {
    expect(summarizeCart([line("a", 20000)]).delivery).toBe(0);
    expect(summarizeCart([]).total).toBe(0);
  });
  it("subtracts trade-in credit, capped at the subtotal", () => {
    const s = summarizeCart([line("a", 289900)], 76500);
    expect(s.tradeInCredit).toBe(76500);
    expect(s.total).toBe(289900 - 76500);
    expect(summarizeCart([line("a", 3000)], 76500).total).toBe(DELIVERY_FEE);
    expect(summarizeCart([], 76500).tradeInCredit).toBe(0);
  });
});

describe("cart reducer", () => {
  it("merges quantities and caps at 10", () => {
    const c = addItems([{ variantId: "v", quantity: 8 }], [{ variantId: "v", quantity: 5 }]);
    expect(c).toEqual([{ variantId: "v", quantity: 10 }]);
    expect(removeItem(c, "v")).toEqual([]);
  });

  it("uses the shop's delivery rules and makes pickup free", () => {
    const line = { variantId: "v", productName: "x", label: "y", unitPrice: 5000, quantity: 1 };
    expect(summarizeCart([line], 0, { fee: 800, freeFrom: 20000 }).delivery).toBe(800);
    expect(summarizeCart([line], 0, { fee: 800, freeFrom: 0 }).delivery).toBe(800);
    expect(summarizeCart([line], 0, { fee: 800, freeFrom: 4000 }).delivery).toBe(0);
    expect(summarizeCart([line], 0, { fee: 800, freeFrom: 20000, pickup: true }).delivery).toBe(0);
  });
});
