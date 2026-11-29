import { UNIVERSAL } from "@kokrochina/core";
import { and, type Db, desc, eq, inArray, schema } from "@kokrochina/db";
import { type Actor, requireShop, requireUser } from "../actor";
import { audit } from "../audit";
import { AppError } from "../errors";
import { ProductInput, ProductPatch, StockUpdate, TradeInInspection } from "../schemas";

const { products, variants, deviceModels, tradeIns } = schema;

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

export async function listSellerProducts(db: Db, actor: Actor | null, shopId: string) {
  requireShop(actor, shopId);
  return db.query.products.findMany({
    where: eq(products.shopId, shopId),
    with: { variants: { orderBy: (v, { asc }) => asc(v.position) }, deviceModel: true },
    orderBy: desc(products.createdAt),
  });
}

export async function createProduct(db: Db, actor: Actor | null, raw: ProductInput) {
  const input = ProductInput.parse(raw);
  const a = requireShop(actor, input.shopId);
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

async function ownedProduct(db: Db, actor: Actor | null, productId: string) {
  const product = await db.query.products.findFirst({ where: eq(products.id, productId) });
  if (!product) throw new AppError("NOT_FOUND", "პროდუქტი ვერ მოიძებნა");
  return { product, actor: requireShop(actor, product.shopId) };
}

export async function updateProduct(db: Db, actor: Actor | null, productId: string, raw: unknown) {
  const patch = ProductPatch.parse(raw);
  const { product, actor: a } = await ownedProduct(db, actor, productId);
  if (patch.fits) await assertKnownModels(db, patch.fits);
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

/** Bulk stock update; every variant must belong to a shop the actor manages. */
export async function setStock(db: Db, actor: Actor | null, raw: unknown) {
  const updates = StockUpdate.parse(raw);
  const a = requireUser(actor);
  const rows = await db
    .select({ id: variants.id, shopId: products.shopId })
    .from(variants)
    .innerJoin(products, eq(products.id, variants.productId))
    .where(
      inArray(
        variants.id,
        updates.map((u) => u.variantId),
      ),
    );
  if (rows.length !== updates.length) throw new AppError("NOT_FOUND", "ვარიანტი ვერ მოიძებნა");
  for (const r of rows) requireShop(a, r.shopId);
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
  const input = TradeInInspection.parse(raw);
  const t = await db.query.tradeIns.findFirst({ where: eq(tradeIns.id, tradeInId) });
  if (!t?.shopId) throw new AppError("NOT_FOUND", "ჩაბარება ვერ მოიძებნა");
  const a = requireShop(actor, t.shopId);
  if (t.status === "accepted" || t.status === "rejected")
    throw new AppError("INVALID_TRANSITION", "ჩაბარება უკვე დასრულებულია");
  const finalValue = input.accept ? (input.finalValue ?? t.quotedValue) : 0;
  if (finalValue > t.quotedValue)
    throw new AppError("VALIDATION", "საბოლოო ფასი შეფასებულზე მეტი ვერ იქნება");
  const [updated] = await db
    .update(tradeIns)
    .set({ status: input.accept ? "accepted" : "rejected", finalValue })
    .where(and(eq(tradeIns.id, t.id)))
    .returning();
  await audit(db, a.userId, "trade_in.inspected", "trade_in", t.id, {
    ...input,
    quoted: t.quotedValue,
  });
  return updated;
}
