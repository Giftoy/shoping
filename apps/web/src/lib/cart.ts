import "server-only";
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

export async function cartCount() {
  return (await readCart()).reduce((a, i) => a + i.quantity, 0);
}

/** Resolve the cookie cart against the database (prices and trade-in values come from the DB). */
export async function loadCart() {
  const items = await readCart();
  const variants = await getVariants(items.map((i) => i.variantId));
  const lines: CartLine[] = items.flatMap((i) => {
    const v = variants.find((x) => x.id === i.variantId);
    if (!v) return [];
    return [
      {
        variantId: v.id,
        productName: v.product.name,
        shopId: v.product.shopId,
        shopName: v.product.shop.name,
        label: v.label,
        unitPrice: v.product.price + v.priceDelta,
        quantity: i.quantity,
      },
    ];
  });

  let tradeIn: { modelName: string; value: number; choice: TradeInChoice } | null = null;
  const choice = await readJson(TRADE_IN, TradeInSchema);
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
  return { summary: summarizeCart(lines, tradeIn?.value ?? 0), variants, tradeIn };
}
