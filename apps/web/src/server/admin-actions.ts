"use server";
import {
  createDeviceModel,
  createProduct,
  inspectTradeIn,
  type ProductInput,
  setProductPublished,
  setStock,
  setUserBanned,
  setUserRole,
  updateDeviceModel,
  updateOrderStatus,
} from "@kokrochina/api";
import { lari } from "@kokrochina/core";
import { getDb } from "@kokrochina/db";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getActor } from "./actor";
import { attempt, type FormState } from "./result";

/** Every admin mutation refreshes the whole panel (badges in the side nav included). */
const done = () => revalidatePath("/admin", "layout");
/** Buttons in the panel do nothing for the read-only demo admin (forms show the service error). */
async function writer() {
  const actor = await getActor();
  return actor?.readOnly ? null : actor;
}
const num = (v: FormDataEntryValue | null) => (v === null || v === "" ? undefined : Number(v));

/* ───── Products and stock ───── */

export async function createProductAction(_: FormState, form: FormData): Promise<FormState> {
  const isPhone = form.get("kind") === "phone";
  const labels = form.getAll("variantLabel").map(String);
  const deltas = form.getAll("variantDelta").map((v) => Number(v || 0));
  const stocks = form.getAll("variantStock").map((v) => Number(v || 0));
  const was = num(form.get("compareAtPrice"));
  const input: ProductInput = {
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
    done();
    redirect("/admin/products");
  }
  return res;
}

export async function saveStockAction(form: FormData) {
  const actor = await writer();
  if (!actor) return;
  const ids = form.getAll("variantId").map(String);
  const stocks = form.getAll("stock").map(Number);
  await setStock(
    getDb(),
    actor,
    ids.map((variantId, i) => ({ variantId, stock: stocks[i] ?? 0 })),
  );
  done();
}

export async function setProductPublishedAction(productId: string, published: boolean) {
  const actor = await writer();
  if (!actor) return;
  await setProductPublished(getDb(), actor, productId, published);
  done();
}

/* ───── Orders and trade-ins ───── */

export async function setOrderStatusAction(orderId: string, status: string) {
  const actor = await writer();
  if (!actor) return;
  await updateOrderStatus(getDb(), actor, orderId, { status });
  done();
}

export async function inspectTradeInAction(tradeInId: string, accept: boolean, form: FormData) {
  const actor = await writer();
  if (!actor) return;
  const value = num(form.get("finalValue"));
  await inspectTradeIn(getDb(), actor, tradeInId, {
    accept,
    ...(accept && value !== undefined ? { finalValue: lari(value) } : {}),
  });
  done();
}

/* ───── Users ───── */

export async function setUserRoleAction(userId: string, form: FormData) {
  const actor = await writer();
  if (!actor) return;
  await setUserRole(getDb(), actor, userId, { role: form.get("role") });
  done();
}

export async function setUserBannedAction(userId: string, banned: boolean) {
  const actor = await writer();
  if (!actor) return;
  await setUserBanned(getDb(), actor, userId, { banned });
  done();
}

/* ───── Phone models ───── */

export async function createModelAction(_: FormState, form: FormData): Promise<FormState> {
  const res = await attempt(
    async () =>
      createDeviceModel(getDb(), await getActor(), {
        slug: String(form.get("slug") ?? "").toLowerCase(),
        brand: String(form.get("brand") ?? ""),
        name: String(form.get("name") ?? ""),
        tradeInBase: lari(Number(form.get("tradeInBase") ?? 0)),
      }),
    "მოდელი დაემატა",
  );
  done();
  return res;
}

export async function updateModelAction(id: string, form: FormData) {
  const actor = await writer();
  if (!actor) return;
  await updateDeviceModel(getDb(), actor, id, lari(Number(form.get("tradeInBase") ?? 0)));
  done();
}
