import "server-only";
import { getShopSettings } from "@kokrochina/api";
import {
  addItems,
  type CartItem,
  type CartLine,
  estimateTradeIn,
  isCondition,
  isStorage,
  removeItem,
  summarizeCart,
} from "@kokrochina/core";
import { eq, getDb, schema } from "@kokrochina/db";
import { cookies } from "next/headers";
import { cache } from "react";
import { z } from "zod";
import { getVariants } from "./queries";

const CART = "kk_cart";
const TRADE_IN = "kk_tradein";
const opts = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: 60 * 60 * 24 * 30,
};

const CartSchema = z
  .array(z.object({ variantId: z.uuid(), quantity: z.number().int().min(1).max(10) }))
  .max(50);
const TradeInSchema = z.object({
  model: z.string().min(1),
  storage: z.union([z.literal(128), z.literal(256), z.literal(512)]),
  condition: z.enum(["perfect", "good", "scratched"]),
});
export type TradeInChoice = z.infer<typeof TradeInSchema>;

async function readJson<T>(name: string, schema: z.ZodType<T>): Promise<T | null> {
  const raw = (await cookies()).get(name)?.value;
  if (!raw) return null;
  try {
    return schema.parse(JSON.parse(raw));
  } catch {
    return null;
  }
}

export async function readCart(): Promise<CartItem[]> {
  return (await readJson(CART, CartSchema)) ?? [];
}

export async function addToCart(add: CartItem[]) {
  (await cookies()).set(CART, JSON.stringify(addItems(await readCart(), add)), opts);
}

export async function setCartQuantity(variantId: string, quantity: number) {
  const q = Math.max(0, Math.min(10, Math.round(quantity)));
  const next = (await readCart())
    .map((i) => (i.variantId === variantId ? { ...i, quantity: q } : i))
    .filter((i) => i.quantity > 0);
  (await cookies()).set(CART, JSON.stringify(next), opts);
}

export async function removeFromCart(variantId: string) {
  (await cookies()).set(CART, JSON.stringify(removeItem(await readCart(), variantId)), opts);
}

export async function setTradeIn(choice: TradeInChoice | null) {
  const jar = await cookies();
  if (choice) jar.set(TRADE_IN, JSON.stringify(TradeInSchema.parse(choice)), opts);
  else jar.delete(TRADE_IN);
}

export async function readTradeIn(): Promise<TradeInChoice | null> {
  return readJson(TRADE_IN, TradeInSchema);
}

/* ───── Favorites: product ids in a cookie, like the cart ───── */
const FAV = "kk_fav";
const FavSchema = z.array(z.uuid()).max(100);

export const readFavorites = cache(
  async (): Promise<string[]> => (await readJson(FAV, FavSchema)) ?? [],
);

export async function toggleFavorite(productId: string) {
  const list = await readFavorites();
  const on = !list.includes(productId);
  const next = on ? [productId, ...list].slice(0, 100) : list.filter((id) => id !== productId);
  (await cookies()).set(FAV, JSON.stringify(next), opts);
  return on;
}

export async function cartCount() {
  return (await readCart()).reduce((a, i) => a + i.quantity, 0);
}

/** Resolve the cookie cart against the database (prices and trade-in values come from the DB). */
export async function loadCart(pickup = false) {
  const items = await readCart();
  const variants = await getVariants(items.map((i) => i.variantId));
  const lines: CartLine[] = items.flatMap((i) => {
    const v = variants.find((x) => x.id === i.variantId);
    if (!v) return [];
    return [
      {
        variantId: v.id,
        productName: v.product.name,
        label: v.label,
        unitPrice: v.product.price + v.priceDelta,
        quantity: i.quantity,
      },
    ];
  });

  let tradeIn: { modelName: string; value: number; choice: TradeInChoice } | null = null;
  // Trade-in was retired: old cookies are ignored.
  const choice = null as TradeInChoice | null;
  const hasPhone = variants.some((v) => v.product.deviceModelId);
  if (choice && hasPhone) {
    const model = await getDb().query.deviceModels.findFirst({
      where: eq(schema.deviceModels.slug, choice.model),
    });
    if (model && isStorage(choice.storage) && isCondition(choice.condition)) {
      tradeIn = {
        modelName: model.name,
        value: estimateTradeIn(model.tradeInBase, choice.storage, choice.condition),
        choice,
      };
    }
  }
  const shop = await getShopSettings(getDb());
  const summary = summarizeCart(lines, tradeIn?.value ?? 0, {
    fee: shop.deliveryFee,
    freeFrom: shop.freeDeliveryFrom,
    pickup,
  });
  return { summary, variants, tradeIn, shop };
}
