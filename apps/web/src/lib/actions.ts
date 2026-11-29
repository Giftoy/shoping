"use server";
import { eq, getDb, inArray, schema } from "@molo/db";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { addToCart, removeFromCart } from "./cart";
import { fitFor, getFitProfile } from "./fit";

export async function addVariantAction(variantId: string) {
  z.uuid().parse(variantId);
  await addToCart([{ variantId, quantity: 1 }]);
  revalidatePath("/", "layout");
}

export async function removeVariantAction(variantId: string) {
  z.uuid().parse(variantId);
  await removeFromCart(variantId);
  revalidatePath("/", "layout");
}

/** "Full look in one click": adds every item of a look in the shopper's best size. */
export async function addLookAction(lookId: string) {
  z.uuid().parse(lookId);
  const db = getDb();
  const items = await db.query.lookItems.findMany({
    where: eq(schema.lookItems.lookId, lookId),
    with: { product: { with: { variants: true } } },
  });
  const profile = await getFitProfile();
  const picks = items.flatMap(({ product }) => {
    const best = fitFor(profile, product.sizeChart)?.size ?? "M";
    const inStock = product.variants.filter((v) => v.stock > 0);
    const v = inStock.find((x) => x.size === best) ?? inStock[0];
    return v ? [{ variantId: v.id, quantity: 1 }] : [];
  });
  await addToCart(picks);
  revalidatePath("/", "layout");
  return picks.length;
}

export async function variantsInStock(ids: string[]) {
  const rows = await getDb().query.variants.findMany({ where: inArray(schema.variants.id, ids) });
  return rows.filter((r) => r.stock > 0).map((r) => r.id);
}
