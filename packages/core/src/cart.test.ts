import { describe, expect, it } from "vitest";
import { addItems, type CartLine, DELIVERY_FEE, removeItem, summarizeCart } from "./cart";

const line = (shopId: string, unitPrice: number, quantity = 1): CartLine => ({
  variantId: `${shopId}-${unitPrice}`,
  productName: "x",
  shopId,
  shopName: shopId,
  size: "M",
  unitPrice,
  quantity,
});

describe("summarizeCart", () => {
  it("groups by shop and charges a single delivery fee", () => {
    const s = summarizeCart([line("a", 4500), line("b", 3000), line("a", 1000, 2)]);
    expect(s.groups).toHaveLength(2);
    expect(s.groups[0]?.subtotal).toBe(6500);
    expect(s.itemCount).toBe(4);
    expect(s.delivery).toBe(DELIVERY_FEE);
    expect(s.total).toBe(9500 + DELIVERY_FEE);
  });
  it("is free over the threshold and for an empty cart", () => {
    expect(summarizeCart([line("a", 20000)]).delivery).toBe(0);
    expect(summarizeCart([]).total).toBe(0);
  });
});

describe("cart reducer", () => {
  it("merges quantities and caps at 10", () => {
    const c = addItems([{ variantId: "v", quantity: 8 }], [{ variantId: "v", quantity: 5 }]);
    expect(c).toEqual([{ variantId: "v", quantity: 10 }]);
    expect(removeItem(c, "v")).toEqual([]);
  });
});
