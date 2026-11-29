"use server";
import {
  addCategory,
  addProductImage,
  cancelInvite,
  createDeviceModel,
  createProduct,
  deleteProducts,
  duplicateProduct,
  freeSlug,
  getSiteContent,
  inspectTradeIn,
  inviteStaff,
  moveCategory,
  moveProductImage,
  type ProductInput,
  quickEditProduct,
  removeCategory,
  removeProductImage,
  removeStaff,
  renameCategory,
  setDiscount,
  setProductPublished,
  setProductsPublished,
  setStock,
  setUserBanned,
  setUserRole,
  toAppError,
  updateDeviceModel,
  updateOrderStatus,
  updateProduct,
  updateShopSettings,
  updateSiteContent,
  updateStaff,
  uploadMedia,
} from "@kokrochina/api";
import { lari, slugify } from "@kokrochina/core";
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
  const name = String(form.get("name") ?? "");
  const db = getDb();
  const typed = String(form.get("slug") ?? "")
    .trim()
    .toLowerCase();
  const input: ProductInput = {
    slug: typed || (await freeSlug(db, slugify(name))),
    name,
    description: String(form.get("description") ?? "") || undefined,
    category: isPhone ? "ტელეფონი" : String(form.get("category") ?? ""),
    brand: String(form.get("brand") ?? "").trim() || null,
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
    seoTitle: String(form.get("seoTitle") ?? "").trim() || null,
    seoDescription: String(form.get("seoDescription") ?? "").trim() || null,
    published: form.get("published") === "on",
    variants: labels
      .map((label, i) => ({
        label: label.trim(),
        priceDelta: lari(deltas[i] ?? 0),
        stock: stocks[i] ?? 0,
      }))
      .filter((v) => v.label),
  };
  const actor = await getActor();
  let productId: string | undefined;
  const res = await attempt(async () => {
    productId = (await createProduct(db, actor, input)).id;
  });
  if (!res?.ok || !productId) return res;
  // Photos go in after the product exists; a bad photo should not lose the product.
  let photoError: string | undefined;
  for (const f of filesOf(form)) {
    try {
      await addProductImage(db, actor, productId, await toMedia(f));
    } catch (err) {
      const e = toAppError(err);
      if (!e) throw err;
      photoError = e.message;
    }
  }
  done();
  revalidatePath("/", "layout");
  redirect(photoError ? `/admin/products/${productId}?photo=failed` : "/admin/products?added=1");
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

/* ───── Product details, photos and SEO ───── */

const text = (form: FormData, key: string) => String(form.get(key) ?? "").trim();

export async function updateProductAction(
  productId: string,
  _: FormState,
  form: FormData,
): Promise<FormState> {
  const was = num(form.get("compareAtPrice"));
  const res = await attempt(
    async () =>
      updateProduct(getDb(), await getActor(), productId, {
        name: text(form, "name"),
        slug: text(form, "slug").toLowerCase(),
        category: text(form, "category"),
        brand: text(form, "brand") || null,
        description: text(form, "description"),
        price: lari(Number(form.get("price") ?? 0)),
        compareAtPrice: was ? lari(was) : null,
        warrantyMonths: num(form.get("warrantyMonths")),
        seoTitle: text(form, "seoTitle") || null,
        seoDescription: text(form, "seoDescription") || null,
        published: form.get("published") === "on",
      }),
    "შენახულია",
  );
  done();
  revalidatePath("/", "layout");
  return res;
}

/** Reads the resized files sent by <ImageUpload>. */
function filesOf(form: FormData) {
  const files = form.getAll("file").filter((f): f is File => f instanceof File);
  const widths = form.getAll("width").map(Number);
  const heights = form.getAll("height").map(Number);
  return files.map((file, i) => ({ file, width: widths[i] || null, height: heights[i] || null }));
}

const MIME = new Set(["image/webp", "image/jpeg", "image/png", "image/avif"]);
async function toMedia({ file, width, height }: ReturnType<typeof filesOf>[number]) {
  return {
    mime: (MIME.has(file.type) ? file.type : "image/webp") as "image/webp",
    bytes: new Uint8Array(await file.arrayBuffer()),
    width,
    height,
  };
}

export async function uploadProductImagesAction(productId: string, form: FormData) {
  const actor = await getActor();
  try {
    for (const f of filesOf(form))
      await addProductImage(getDb(), actor, productId, await toMedia(f));
  } catch (err) {
    const e = toAppError(err);
    if (!e) throw err;
    return { error: e.message };
  } finally {
    done();
    revalidatePath(`/product`, "layout");
  }
}

export async function removeProductImageAction(productId: string, mediaId: string) {
  const actor = await writer();
  if (!actor) return;
  await removeProductImage(getDb(), actor, productId, mediaId);
  done();
}

export async function moveProductImageAction(
  productId: string,
  mediaId: string,
  direction: "up" | "down",
) {
  const actor = await writer();
  if (!actor) return;
  await moveProductImage(getDb(), actor, productId, mediaId, direction);
  done();
}

/* ───── Site content ───── */

export async function updateSiteAction(_: FormState, form: FormData): Promise<FormState> {
  const titles = form.getAll("promiseTitle").map(String);
  const texts = form.getAll("promiseText").map(String);
  const res = await attempt(
    async () =>
      updateSiteContent(getDb(), await getActor(), {
        storeName: text(form, "storeName"),
        brandColor:
          form.get("brandColor") === "custom"
            ? text(form, "brandColorCustom")
            : text(form, "brandColor") || "#7047eb",
        phone: text(form, "phone"),
        address: text(form, "address"),
        heroTitle: text(form, "heroTitle"),
        heroText: text(form, "heroText"),
        heroCta: text(form, "heroCta"),
        heroCtaHref: text(form, "heroCtaHref") || "/catalog",
        heroImageId: text(form, "heroImageId") || null,
        promises: titles.map((title, i) => ({
          title: title.trim(),
          text: (texts[i] ?? "").trim(),
        })),
        seoTitle: text(form, "seoTitle"),
        seoDescription: text(form, "seoDescription"),
        ogImageId: text(form, "ogImageId") || null,
      }),
    "შენახულია",
  );
  revalidatePath("/", "layout");
  return res;
}

/** Uploads one image for the site (hero or social preview) and stores it in the setting. */
export async function uploadSiteImageAction(slot: "heroImageId" | "ogImageId", form: FormData) {
  const actor = await getActor();
  try {
    const [f] = filesOf(form);
    if (!f) return { error: "ფაილი არ არის არჩეული" };
    const m = await uploadMedia(getDb(), actor, await toMedia(f));
    const site = await getSiteContent(getDb());
    await updateSiteContent(getDb(), actor, { ...site, [slot]: m.id });
  } catch (err) {
    const e = toAppError(err);
    if (!e) throw err;
    return { error: e.message };
  } finally {
    revalidatePath("/", "layout");
  }
}

export async function clearSiteImageAction(slot: "heroImageId" | "ogImageId") {
  const actor = await writer();
  if (!actor) return;
  const site = await getSiteContent(getDb());
  await updateSiteContent(getDb(), actor, { ...site, [slot]: null });
  revalidatePath("/", "layout");
}

/* ───── Categories ───── */

function categoriesChanged() {
  done();
  revalidatePath("/", "layout");
}

export async function addCategoryAction(_: FormState, form: FormData): Promise<FormState> {
  const res = await attempt(
    async () => addCategory(getDb(), await getActor(), text(form, "name")),
    "კატეგორია დაემატა",
  );
  categoriesChanged();
  return res;
}

export async function renameCategoryAction(
  from: string,
  _: FormState,
  form: FormData,
): Promise<FormState> {
  const res = await attempt(
    async () => renameCategory(getDb(), await getActor(), from, text(form, "name")),
    "სახელი შეიცვალა",
  );
  categoriesChanged();
  return res;
}

export async function removeCategoryAction(name: string) {
  const actor = await writer();
  if (!actor) return;
  await removeCategory(getDb(), actor, name).catch((err) => {
    if (!toAppError(err)) throw err;
  });
  categoriesChanged();
}

export async function moveCategoryAction(name: string, dir: "up" | "down") {
  const actor = await writer();
  if (!actor) return;
  await moveCategory(getDb(), actor, name, dir);
  categoriesChanged();
}

/* ───── Products table: quick edit, copy, bulk ───── */

export async function quickEditAction(
  productId: string,
  _: FormState,
  form: FormData,
): Promise<FormState> {
  const stock = num(form.get("stock"));
  const res = await attempt(
    async () =>
      quickEditProduct(getDb(), await getActor(), productId, {
        price: lari(Number(form.get("price") ?? 0)),
        stock,
        published: form.get("published") === "on",
      }),
    "შენახულია",
  );
  done();
  revalidatePath("/", "layout");
  return res;
}

export async function duplicateProductAction(productId: string) {
  const actor = await writer();
  if (!actor) return;
  const copy = await duplicateProduct(getDb(), actor, productId);
  done();
  redirect(`/admin/products/${copy.id}?copied=1` as "/");
}

export async function bulkProductsAction(
  op: "publish" | "hide" | "delete",
  ids: string[],
): Promise<{ message: string }> {
  const actor = await writer();
  if (!actor) return { message: "დემო რეჟიმში ცვლილებები არ ინახება" };
  const db = getDb();
  let message = "შესრულდა";
  if (op === "delete") {
    const r = await deleteProducts(db, actor, ids);
    message =
      `წაიშალა ${r.deleted}` +
      (r.kept ? `. ${r.kept} უკვე ნაყიდია, ამიტომ დაიმალა (შეკვეთების ისტორია რჩება)` : "");
  } else {
    await setProductsPublished(db, actor, ids, op === "publish");
    message = op === "publish" ? "გამოქვეყნდა" : "დაიმალა";
  }
  done();
  revalidatePath("/", "layout");
  return { message };
}

export async function setDiscountAction(productId: string, form: FormData) {
  const actor = await writer();
  if (!actor) return;
  await setDiscount(getDb(), actor, productId, { percent: Number(form.get("percent") ?? 0) }).catch(
    (err) => {
      if (!toAppError(err)) throw err;
    },
  );
  done();
  revalidatePath("/", "layout");
}

export async function updateShopAction(_: FormState, form: FormData): Promise<FormState> {
  const money = (k: string) => lari(Number(form.get(k) ?? 0));
  const res = await attempt(
    async () =>
      updateShopSettings(getDb(), await getActor(), {
        deliveryFee: money("deliveryFee"),
        freeDeliveryFrom: money("freeDeliveryFrom"),
        courierNote: text(form, "courierNote"),
        pickupEnabled: form.get("pickupEnabled") === "on",
        pickupAddress: text(form, "pickupAddress"),
        pickupHours: text(form, "pickupHours"),
        transferEnabled: form.get("transferEnabled") === "on",
        transferDetails: text(form, "transferDetails"),
        installmentEnabled: form.get("installmentEnabled") === "on",
        installmentMonths: Number(form.get("installmentMonths") ?? 12),
      }),
    "შენახულია",
  );
  done();
  revalidatePath("/", "layout");
  return res;
}

/* ───── Team ───── */

const staffInput = (form: FormData) => ({
  role: form.get("role") === "admin" ? "admin" : "staff",
  permissions: form.getAll("permissions").map(String),
});

export async function inviteStaffAction(_: FormState, form: FormData): Promise<FormState> {
  let message = "";
  const res = await attempt(async () => {
    const r = await inviteStaff(getDb(), await getActor(), {
      ...staffInput(form),
      email: text(form, "email"),
    });
    message =
      r.status === "added"
        ? `${r.name} დაემატა გუნდში`
        : "მოწვევა შენახულია. რეგისტრაციისთანავე მიიღებს წვდომას";
  });
  done();
  return res?.ok ? { ok: true, message } : res;
}

export async function updateStaffAction(
  userId: string,
  _: FormState,
  form: FormData,
): Promise<FormState> {
  const res = await attempt(
    async () => updateStaff(getDb(), await getActor(), userId, staffInput(form)),
    "შენახულია",
  );
  done();
  return res;
}

export async function removeStaffAction(userId: string) {
  const actor = await writer();
  if (!actor) return;
  await removeStaff(getDb(), actor, userId);
  done();
}

export async function cancelInviteAction(email: string) {
  const actor = await writer();
  if (!actor) return;
  await cancelInvite(getDb(), actor, email);
  done();
}
