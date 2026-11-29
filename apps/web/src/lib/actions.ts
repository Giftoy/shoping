"use server";
import { type Condition, isCondition, isStorage, type Storage } from "@kokrochina/core";
import { eq, getDb, schema } from "@kokrochina/db";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { addToCart, removeFromCart, setCartQuantity, setTradeIn, toggleFavorite } from "./cart";
import { setMyDevice } from "./device";

const refresh = () => revalidatePath("/", "layout");

export async function addVariantAction(
  variantId: string,
  tradeIn?: { model: string; storage: Storage; condition: Condition },
) {
  z.uuid().parse(variantId);
  await addToCart([{ variantId, quantity: 1 }]);
  if (tradeIn && isStorage(tradeIn.storage) && isCondition(tradeIn.condition))
    await setTradeIn(tradeIn);
  refresh();
}

export async function removeVariantAction(variantId: string) {
  z.uuid().parse(variantId);
  await removeFromCart(variantId);
  refresh();
}

export async function clearTradeInAction() {
  await setTradeIn(null);
  refresh();
}

/** "Ready bundle in one click": adds the default in-stock variant of every item. */
export async function addBundleAction(bundleId: string) {
  z.uuid().parse(bundleId);
  const items = await getDb().query.bundleItems.findMany({
    where: eq(schema.bundleItems.bundleId, bundleId),
    with: { product: { with: { variants: true } } },
  });
  const picks = items.flatMap(({ product }) => {
    const inStock = product.variants.filter((v) => v.stock > 0);
    const v = inStock.find((x) => x.priceDelta === 0) ?? inStock[0];
    return v ? [{ variantId: v.id, quantity: 1 }] : [];
  });
  await addToCart(picks);
  refresh();
  return picks.length;
}

export async function setDeviceAction(slug: string) {
  await setMyDevice(z.string().min(1).max(64).parse(slug));
  refresh();
}

export async function toggleFavoriteAction(productId: string) {
  const on = await toggleFavorite(z.uuid().parse(productId));
  refresh();
  return on;
}

/** Adds the default in-stock variant of a product (used by the "add to cart" button on cards). */
export async function quickAddAction(productId: string) {
  z.uuid().parse(productId);
  const variants = await getDb().query.variants.findMany({
    where: eq(schema.variants.productId, productId),
  });
  const inStock = variants.filter((v) => v.stock > 0);
  const v = inStock.find((x) => x.priceDelta === 0) ?? inStock[0];
  if (!v) return false;
  await addToCart([{ variantId: v.id, quantity: 1 }]);
  refresh();
  return true;
}

export async function setQuantityAction(variantId: string, quantity: number) {
  z.uuid().parse(variantId);
  await setCartQuantity(variantId, z.number().int().min(0).max(10).parse(quantity));
  refresh();
}
