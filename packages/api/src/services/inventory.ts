import { UNIVERSAL } from "@kokrochina/core";
import { type Db, desc, eq, inArray, schema } from "@kokrochina/db";
import { type Actor, requireAdmin, requireAdminWrite } from "../actor";
import { audit } from "../audit";
import { AppError } from "../errors";
import {
  DiscountInput,
  ProductInput,
  ProductPatch,
  QuickEditInput,
  StockUpdate,
  TradeInInspection,
} from "../schemas";

const { products, variants, deviceModels, tradeIns, orderItems, productImages } = schema;

async function assertKnownModels(db: Db, slugs: string[]) {
  const wanted = [...new Set(slugs.filter((s) => s !== UNIVERSAL))];
  if (!wanted.length) return;
  const found = await db
    .select({ slug: deviceModels.slug })
    .from(deviceModels)
    .where(inArray(deviceModels.slug, wanted));
  const missing = wanted.filter((w) => !found.some((f) => f.slug === w));
  if (missing.length)
    throw new AppError("VALIDATION", `უცნობი მოდელები: ${missing.join(", ")}`, missing);
}

/** Every product, published or not, for the admin panel. */
export async function listInventory(db: Db, actor: Actor | null) {
  requireAdmin(actor, "products");
  return db.query.products.findMany({
    with: { variants: { orderBy: (v, { asc }) => asc(v.position) }, deviceModel: true },
    orderBy: desc(products.createdAt),
  });
}

export async function createProduct(db: Db, actor: Actor | null, raw: ProductInput) {
  const input = ProductInput.parse(raw);
  const a = requireAdminWrite(actor, "products");
  await assertKnownModels(db, input.fits);

  let deviceModelId: string | null = null;
  if (input.deviceModel) {
    const m = await db.query.deviceModels.findFirst({
      where: eq(deviceModels.slug, input.deviceModel),
    });
    if (!m) throw new AppError("VALIDATION", `უცნობი მოდელი: ${input.deviceModel}`);
    deviceModelId = m.id;
    if (!input.specs) throw new AppError("VALIDATION", "ტელეფონს სპეციფიკაციები სჭირდება");
  }
  if (await db.query.products.findFirst({ where: eq(products.slug, input.slug) })) {
    throw new AppError("CONFLICT", "ეს მისამართი (slug) უკვე დაკავებულია");
  }

  return db.transaction(async (tx) => {
    const { variants: vs, deviceModel: _m, ...fields } = input;
    const [product] = await tx
      .insert(products)
      .values({ ...fields, deviceModelId, specs: input.specs ?? null })
      .returning();
    if (!product) throw new Error("product insert failed");
    await tx
      .insert(variants)
      .values(vs.map((v, position) => ({ ...v, productId: product.id, position })));
    await audit(tx, a.userId, "product.created", "product", product.id, { slug: product.slug });
    return product;
  });
}

export async function updateProduct(db: Db, actor: Actor | null, productId: string, raw: unknown) {
  const patch = ProductPatch.parse(raw);
  const a = requireAdminWrite(actor, "products");
  const product = await db.query.products.findFirst({ where: eq(products.id, productId) });
  if (!product) throw new AppError("NOT_FOUND", "პროდუქტი ვერ მოიძებნა");
  if (patch.fits) await assertKnownModels(db, patch.fits);
  if (patch.slug && patch.slug !== product.slug) {
    const taken = await db.query.products.findFirst({ where: eq(products.slug, patch.slug) });
    if (taken) throw new AppError("CONFLICT", "ეს მისამართი (slug) უკვე დაკავებულია");
  }
  const price = patch.price ?? product.price;
  const was = patch.compareAtPrice === undefined ? product.compareAtPrice : patch.compareAtPrice;
  if (was != null && was <= price)
    throw new AppError("VALIDATION", "ძველი ფასი ახალზე მეტი უნდა იყოს");
  const [updated] = await db
    .update(products)
    .set(patch)
    .where(eq(products.id, productId))
    .returning();
  await audit(db, a.userId, "product.updated", "product", productId, patch);
  return updated;
}

/** Bulk stock update. */
export async function setStock(db: Db, actor: Actor | null, raw: unknown) {
  const a = requireAdminWrite(actor, "products");
  const updates = StockUpdate.parse(raw);
  const rows = await db
    .select({ id: variants.id })
    .from(variants)
    .where(
      inArray(
        variants.id,
        updates.map((u) => u.variantId),
      ),
    );
  if (rows.length !== updates.length) throw new AppError("NOT_FOUND", "ვარიანტი ვერ მოიძებნა");
  await db.transaction(async (tx) => {
    for (const u of updates)
      await tx.update(variants).set({ stock: u.stock }).where(eq(variants.id, u.variantId));
    await audit(
      tx,
      a.userId,
      "stock.updated",
      "variant",
      updates.map((u) => u.variantId).join(","),
      updates,
    );
  });
  return { updated: updates.length };
}

/** The courier brought the old phone back; the shop confirms or rejects the final value. */
export async function inspectTradeIn(db: Db, actor: Actor | null, tradeInId: string, raw: unknown) {
  const a = requireAdminWrite(actor, "orders");
  const input = TradeInInspection.parse(raw);
  const t = await db.query.tradeIns.findFirst({ where: eq(tradeIns.id, tradeInId) });
  if (!t) throw new AppError("NOT_FOUND", "ჩაბარება ვერ მოიძებნა");
  if (t.status === "accepted" || t.status === "rejected")
    throw new AppError("INVALID_TRANSITION", "ჩაბარება უკვე დასრულებულია");
  const finalValue = input.accept ? (input.finalValue ?? t.quotedValue) : 0;
  if (finalValue > t.quotedValue)
    throw new AppError("VALIDATION", "საბოლოო ფასი შეფასებულზე მეტი ვერ იქნება");
  const [updated] = await db
    .update(tradeIns)
    .set({ status: input.accept ? "accepted" : "rejected", finalValue })
    .where(eq(tradeIns.id, t.id))
    .returning();
  await audit(db, a.userId, "trade_in.inspected", "trade_in", t.id, {
    ...input,
    quoted: t.quotedValue,
  });
  return updated;
}

/* ───── Quick actions from the products table ───── */

/** Price, on/off and (for one-variant products) stock in one go. */
export async function quickEditProduct(
  db: Db,
  actor: Actor | null,
  productId: string,
  raw: unknown,
) {
  const a = requireAdminWrite(actor, "products");
  const input = QuickEditInput.parse(raw);
  const product = await db.query.products.findFirst({
    where: eq(products.id, productId),
    with: { variants: true },
  });
  if (!product) throw new AppError("NOT_FOUND", "პროდუქტი ვერ მოიძებნა");
  const compareAtPrice =
    product.compareAtPrice != null && product.compareAtPrice > input.price
      ? product.compareAtPrice
      : null;
  await db.transaction(async (tx) => {
    await tx
      .update(products)
      .set({
        price: input.price,
        compareAtPrice,
        published: input.published,
        updatedAt: new Date(),
      })
      .where(eq(products.id, productId));
    const only = product.variants.length === 1 ? product.variants[0] : undefined;
    if (input.stock !== undefined && only)
      await tx.update(variants).set({ stock: input.stock }).where(eq(variants.id, only.id));
    await audit(tx, a.userId, "product.quick_edit", "product", productId, input);
  });
}

/** Copies a product (variants with zero stock, same photos) as a hidden draft. */
export async function duplicateProduct(db: Db, actor: Actor | null, productId: string) {
  const a = requireAdminWrite(actor, "products");
  const src = await db.query.products.findFirst({
    where: eq(products.id, productId),
    with: { variants: true, images: true },
  });
  if (!src) throw new AppError("NOT_FOUND", "პროდუქტი ვერ მოიძებნა");
  let slug = `${src.slug}-copy`.slice(0, 76);
  for (let n = 2; await db.query.products.findFirst({ where: eq(products.slug, slug) }); n++)
    slug = `${src.slug}-copy-${n}`.slice(0, 80);
  return db.transaction(async (tx) => {
    const { id: _id, createdAt: _c, updatedAt: _u, variants: vs, images, ...fields } = src;
    const [copy] = await tx
      .insert(products)
      .values({ ...fields, slug, name: `${src.name} (ასლი)`, published: false })
      .returning();
    if (!copy) throw new Error("copy failed");
    if (vs.length)
      await tx.insert(variants).values(
        vs.map((v) => ({
          productId: copy.id,
          label: v.label,
          priceDelta: v.priceDelta,
          stock: 0,
          position: v.position,
        })),
      );
    if (images.length)
      await tx
        .insert(productImages)
        .values(
          images.map((i) => ({ productId: copy.id, mediaId: i.mediaId, position: i.position })),
        );
    await audit(tx, a.userId, "product.duplicated", "product", copy.id, { from: productId });
    return copy;
  });
}

/** Deletes products that were never ordered; ordered ones must stay for order history (hide them). */
export async function deleteProducts(db: Db, actor: Actor | null, ids: string[]) {
  const a = requireAdminWrite(actor, "products");
  if (!ids.length) return { deleted: 0, kept: 0 };
  const ordered = await db
    .selectDistinct({ productId: variants.productId })
    .from(orderItems)
    .innerJoin(variants, eq(variants.id, orderItems.variantId))
    .where(inArray(variants.productId, ids));
  const keep = new Set(ordered.map((o) => o.productId));
  const del = ids.filter((id) => !keep.has(id));
  if (del.length) {
    await db.transaction(async (tx) => {
      await tx.delete(products).where(inArray(products.id, del));
      await audit(tx, a.userId, "product.deleted", "product", del.join(","));
    });
  }
  if (keep.size)
    await db
      .update(products)
      .set({ published: false })
      .where(inArray(products.id, [...keep]));
  return { deleted: del.length, kept: keep.size };
}

export async function setProductsPublished(
  db: Db,
  actor: Actor | null,
  ids: string[],
  published: boolean,
) {
  const a = requireAdminWrite(actor, "products");
  if (!ids.length) return;
  await db.update(products).set({ published }).where(inArray(products.id, ids));
  await audit(
    db,
    a.userId,
    published ? "product.published" : "product.hidden",
    "product",
    ids.join(","),
  );
}

/** Sets a discount in percent off the regular price; 0 removes it. */
export async function setDiscount(db: Db, actor: Actor | null, productId: string, raw: unknown) {
  const a = requireAdminWrite(actor, "products");
  const { percent } = DiscountInput.parse(raw);
  const p = await db.query.products.findFirst({ where: eq(products.id, productId) });
  if (!p) throw new AppError("NOT_FOUND", "პროდუქტი ვერ მოიძებნა");
  const regular = p.compareAtPrice ?? p.price;
  const next =
    percent === 0
      ? { price: regular, compareAtPrice: null }
      : { price: Math.round((regular * (100 - percent)) / 10000) * 100, compareAtPrice: regular };
  if (next.compareAtPrice != null && next.price >= next.compareAtPrice)
    throw new AppError("VALIDATION", "ფასდაკლება ძალიან მცირეა");
  await db.update(products).set(next).where(eq(products.id, productId));
  await audit(db, a.userId, "product.discount", "product", productId, { percent });
  return next;
}
