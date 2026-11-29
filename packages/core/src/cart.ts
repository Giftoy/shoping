import type { Tetri } from "./money";

/**
 * One cart, many shops, one courier.
 * Lines are grouped per shop (each shop gets its own sub-order and payout),
 * but the shopper pays a single delivery fee.
 */
export type CartLine = {
  variantId: string;
  productName: string;
  /** e.g. "256 GB" for phones, "სტანდარტი" for accessories. */
  shopId: string;
  shopName: string;
  label: string;
  unitPrice: Tetri;
  quantity: number;
};

export type ShopGroup = { shopId: string; shopName: string; lines: CartLine[]; subtotal: Tetri };

export type CartSummary = {
  groups: ShopGroup[];
  itemCount: number;
  subtotal: Tetri;
  delivery: Tetri;
  tradeInCredit: Tetri;
  total: Tetri;
};

export const DELIVERY_FEE: Tetri = 600;
export const FREE_DELIVERY_FROM: Tetri = 10000;

/** Trade-in credit is subtracted after delivery and never makes the total negative. */
export function summarizeCart(lines: CartLine[], tradeIn: Tetri = 0): CartSummary {
  const byShop = new Map<string, ShopGroup>();
  for (const line of lines) {
    const g = byShop.get(line.shopId) ?? {
      shopId: line.shopId,
      shopName: line.shopName,
      lines: [],
      subtotal: 0,
    };
    g.lines.push(line);
    g.subtotal += line.unitPrice * line.quantity;
    byShop.set(line.shopId, g);
  }
  const groups = [...byShop.values()];
  const subtotal = groups.reduce((a, g) => a + g.subtotal, 0);
  const itemCount = lines.reduce((a, l) => a + l.quantity, 0);
  const delivery = itemCount === 0 || subtotal >= FREE_DELIVERY_FROM ? 0 : DELIVERY_FEE;
  const tradeInCredit = itemCount === 0 ? 0 : Math.min(tradeIn, subtotal);
  return {
    groups,
    itemCount,
    subtotal,
    delivery,
    tradeInCredit,
    total: subtotal + delivery - tradeInCredit,
  };
}

/** Pure reducer over the serialized cart kept in a cookie. */
export type CartItem = { variantId: string; quantity: number };

export function addItems(cart: CartItem[], add: CartItem[]): CartItem[] {
  const next = cart.map((i) => ({ ...i }));
  for (const a of add) {
    const found = next.find((i) => i.variantId === a.variantId);
    if (found) found.quantity = Math.min(found.quantity + a.quantity, 10);
    else next.push({ variantId: a.variantId, quantity: Math.min(a.quantity, 10) });
  }
  return next;
}

export function removeItem(cart: CartItem[], variantId: string): CartItem[] {
  return cart.filter((i) => i.variantId !== variantId);
}
