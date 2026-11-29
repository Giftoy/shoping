"use server";
import {
  createProduct,
  inspectTradeIn,
  type ProductInput,
  setStock,
  updateProduct,
  updateShopOrderStatus,
} from "@kokrochina/api";
import { lari } from "@kokrochina/core";
import { getDb } from "@kokrochina/db";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getActor } from "./actor";
import { attempt, type FormState } from "./result";

const num = (v: FormDataEntryValue | null) => (v === null || v === "" ? undefined : Number(v));

export async function createProductAction(_: FormState, form: FormData): Promise<FormState> {
  const isPhone = form.get("kind") === "phone";
  const labels = form.getAll("variantLabel").map(String);
  const deltas = form.getAll("variantDelta").map((v) => Number(v || 0));
  const stocks = form.getAll("variantStock").map((v) => Number(v || 0));
  const was = num(form.get("compareAtPrice"));
  const input: ProductInput = {
    shopId: String(form.get("shopId")),
    slug: String(form.get("slug") ?? "").toLowerCase(),
    name: String(form.get("name") ?? ""),
    description: String(form.get("description") ?? "") || undefined,
    category: isPhone ? "ტელეფონი" : String(form.get("category") ?? ""),
    art: String(form.get("art") ?? "case") as ProductInput["art"],
    color: String(form.get("color") ?? "#1d2b4a"),
    price: lari(Number(form.get("price") ?? 0)),
    compareAtPrice: was ? lari(was) : null,
    condition: form.get("condition") === "used" ? "used" : "new",
    batteryHealth: num(form.get("batteryHealth")) ?? null,
    warrantyMonths: num(form.get("warrantyMonths")) ?? (isPhone ? 24 : 12),
    deviceModel: isPhone ? String(form.get("deviceModel") ?? "") || null : null,
    specs: isPhone
      ? {
          screen: String(form.get("screen") ?? ""),
          camera: String(form.get("camera") ?? ""),
          battery: `${form.get("batteryMah") ?? ""} mAh`,
          screenIn: Number(form.get("screenIn") ?? 0),
          cameraMp: Number(form.get("cameraMp") ?? 0),
          batteryMah: Number(form.get("batteryMah") ?? 0),
        }
      : null,
    fits: isPhone ? [] : form.getAll("fits").map(String),
    published: form.get("published") === "on",
    variants: labels
      .map((label, i) => ({
        label: label.trim(),
        priceDelta: lari(deltas[i] ?? 0),
        stock: stocks[i] ?? 0,
      }))
      .filter((v) => v.label),
  };
  const res = await attempt(async () => createProduct(getDb(), await getActor(), input));
  if (res?.ok) {
    revalidatePath("/seller", "layout");
    redirect("/seller/products");
  }
  return res;
}

export async function saveStockAction(form: FormData) {
  const ids = form.getAll("variantId").map(String);
  const stocks = form.getAll("stock").map(Number);
  await setStock(
    getDb(),
    await getActor(),
    ids.map((variantId, i) => ({ variantId, stock: stocks[i] ?? 0 })),
  );
  revalidatePath("/seller/products");
}

export async function togglePublishedAction(productId: string, published: boolean) {
  await updateProduct(getDb(), await getActor(), productId, { published });
  revalidatePath("/seller/products");
}

export async function setShopOrderStatusAction(shopOrderId: string, status: string) {
  await updateShopOrderStatus(getDb(), await getActor(), shopOrderId, { status });
  revalidatePath("/seller", "layout");
}

export async function inspectTradeInAction(tradeInId: string, accept: boolean, form: FormData) {
  const value = num(form.get("finalValue"));
  await inspectTradeIn(getDb(), await getActor(), tradeInId, {
    accept,
    ...(accept && value !== undefined ? { finalValue: lari(value) } : {}),
  });
  revalidatePath("/seller", "layout");
}
