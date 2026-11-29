import "server-only";
import { addItems, type CartItem, type CartLine, removeItem, summarizeCart } from "@molo/core";
import { cookies } from "next/headers";
import { z } from "zod";
import { getVariants } from "./queries";

const COOKIE = "molo_cart";
const CartSchema = z
  .array(z.object({ variantId: z.uuid(), quantity: z.number().int().min(1).max(10) }))
  .max(50);

export async function readCart(): Promise<CartItem[]> {
  const raw = (await cookies()).get(COOKIE)?.value;
  if (!raw) return [];
  try {
    return CartSchema.parse(JSON.parse(raw));
  } catch {
    return [];
  }
}

async function writeCart(items: CartItem[]) {
  (await cookies()).set(COOKIE, JSON.stringify(items), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
}

export async function addToCart(add: CartItem[]) {
  await writeCart(addItems(await readCart(), add));
}

export async function removeFromCart(variantId: string) {
  await writeCart(removeItem(await readCart(), variantId));
}

export async function cartCount() {
  return (await readCart()).reduce((a, i) => a + i.quantity, 0);
}

/** Resolve the cookie cart against the database (prices always come from the DB). */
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
        size: v.size,
        unitPrice: v.product.price,
        quantity: i.quantity,
      },
    ];
  });
  return { summary: summarizeCart(lines), variants };
}
