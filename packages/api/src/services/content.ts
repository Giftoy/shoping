import { and, asc, type Db, eq, schema, sql } from "@kokrochina/db";
import type { ShopSettings, SiteContent } from "@kokrochina/db/schema";
import { type Actor, requireAdminWrite } from "../actor";
import { audit } from "../audit";
import { AppError } from "../errors";
import { MediaInput, ShopSettingsInput, SiteContentInput } from "../schemas";

const { media, productImages, products, settings } = schema;

/** What the site shows before the owner edits anything. */
export const DEFAULT_SITE: SiteContent = {
  storeName: "კოკროჭინა",
  phone: "",
  address: "თბილისი",
  heroTitle: "ახალი ტელეფონი და ყველა აქსესუარი ერთ ადგილას",
  heroText:
    "მიტანა იმავე დღეს, ოფიციალური გარანტია. ძველ ტელეფონს ჩაგიბარებთ, ქეისს კი მხოლოდ შენს მოდელზე გაჩვენებთ.",
  heroCta: "ნახე კატალოგი",
  heroCtaHref: "/catalog",
  heroImageId: null,
  promises: [
    { title: "მიტანა იმავე დღეს", text: "თბილისში 19:00-მდე, 100 ₾-დან უფასოდ." },
    { title: "ოფიციალური გარანტია", text: "ახალ ტელეფონებზე 24 თვე, მეორადებზე 6 თვე." },
    { title: "ძველის ჩაბარება", text: "კურიერი ძველ ტელეფონს ახლის მოტანისას წაიღებს." },
    { title: "ზუსტი თავსებადობა", text: "აქსესუარს მხოლოდ შენს მოდელზე გაჩვენებთ." },
  ],
  seoTitle: "კოკროჭინა · ტელეფონები და აქსესუარები",
  seoDescription:
    "ტელეფონები, ქეისები, დამტენები და საათები მიტანით იმავე დღეს. ძველი ტელეფონის ჩაბარება და თავსებადობის გარანტია.",
  ogImageId: null,
};

export async function getSiteContent(db: Db): Promise<SiteContent> {
  const row = await db.query.settings.findFirst({ where: eq(settings.key, "site") });
  return { ...DEFAULT_SITE, ...((row?.value as Partial<SiteContent> | undefined) ?? {}) };
}

export async function updateSiteContent(db: Db, actor: Actor | null, raw: unknown) {
  const a = requireAdminWrite(actor);
  const value = SiteContentInput.parse(raw);
  await db
    .insert(settings)
    .values({ key: "site", value })
    .onConflictDoUpdate({ target: settings.key, set: { value, updatedAt: new Date() } });
  await audit(db, a.userId, "site.updated", "settings", "site");
  return value;
}

/* ───── Delivery and payment options ───── */

export const DEFAULT_SHOP: ShopSettings = {
  deliveryFee: 600,
  freeDeliveryFrom: 10000,
  courierNote: "თბილისში იმავე დღეს, 19:00-მდე",
  pickupEnabled: true,
  pickupAddress: "თბილისი, მაღაზია კოკროჭინა",
  pickupHours: "ყოველდღე 10:00–20:00",
  transferEnabled: false,
  transferDetails: "",
  installmentEnabled: true,
  installmentMonths: 12,
};

export async function getShopSettings(db: Db): Promise<ShopSettings> {
  const row = await db.query.settings.findFirst({ where: eq(settings.key, "shop") });
  return { ...DEFAULT_SHOP, ...((row?.value as Partial<ShopSettings> | undefined) ?? {}) };
}

export async function updateShopSettings(db: Db, actor: Actor | null, raw: unknown) {
  const a = requireAdminWrite(actor, "delivery");
  const value = ShopSettingsInput.parse(raw);
  await db
    .insert(settings)
    .values({ key: "shop", value })
    .onConflictDoUpdate({ target: settings.key, set: { value, updatedAt: new Date() } });
  await audit(db, a.userId, "shop.updated", "settings", "shop");
  return value;
}

/* ───── Media ───── */

export async function uploadMedia(db: Db, actor: Actor | null, raw: MediaInput) {
  const a = requireAdminWrite(actor, "products");
  const input = MediaInput.parse(raw);
  const [row] = await db
    .insert(media)
    .values({
      mime: input.mime,
      bytes: Buffer.from(input.bytes),
      size: input.bytes.byteLength,
      width: input.width ?? null,
      height: input.height ?? null,
      alt: input.alt ?? null,
    })
    .returning({ id: media.id });
  if (!row) throw new Error("media insert failed");
  await audit(db, a.userId, "media.uploaded", "media", row.id, { size: input.bytes.byteLength });
  return row;
}

/** Public read, used by the /media/:id route. */
export async function getMedia(db: Db, id: string) {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const row = await db.query.media.findFirst({ where: eq(media.id, id) });
  return row ?? null;
}

/* ───── Product photos ───── */

async function productExists(db: Db, productId: string) {
  const p = await db.query.products.findFirst({
    where: eq(products.id, productId),
    columns: { id: true },
  });
  if (!p) throw new AppError("NOT_FOUND", "პროდუქტი ვერ მოიძებნა");
}

export async function addProductImage(
  db: Db,
  actor: Actor | null,
  productId: string,
  raw: MediaInput,
) {
  requireAdminWrite(actor, "products");
  await productExists(db, productId);
  const [count] = await db
    .select({ n: sql<number>`count(*)`.mapWith(Number) })
    .from(productImages)
    .where(eq(productImages.productId, productId));
  if ((count?.n ?? 0) >= 12) throw new AppError("VALIDATION", "პროდუქტს მაქსიმუმ 12 ფოტო აქვს");
  const m = await uploadMedia(db, actor, raw);
  await db.insert(productImages).values({ productId, mediaId: m.id, position: count?.n ?? 0 });
  return m;
}

export async function removeProductImage(
  db: Db,
  actor: Actor | null,
  productId: string,
  mediaId: string,
) {
  const a = requireAdminWrite(actor, "products");
  await db.transaction(async (tx) => {
    await tx
      .delete(productImages)
      .where(and(eq(productImages.productId, productId), eq(productImages.mediaId, mediaId)));
    await tx.delete(media).where(eq(media.id, mediaId));
    await renumber(tx, productId);
  });
  await audit(db, a.userId, "product.image_removed", "product", productId, { mediaId });
}

/** Move a photo one step earlier or later; the first photo is the cover. */
export async function moveProductImage(
  db: Db,
  actor: Actor | null,
  productId: string,
  mediaId: string,
  direction: "up" | "down",
) {
  requireAdminWrite(actor, "products");
  await db.transaction(async (tx) => {
    const list = await tx
      .select()
      .from(productImages)
      .where(eq(productImages.productId, productId))
      .orderBy(asc(productImages.position));
    const i = list.findIndex((x) => x.mediaId === mediaId);
    const j = direction === "up" ? i - 1 : i + 1;
    if (i < 0 || j < 0 || j >= list.length) return;
    const ids = list.map((x) => x.mediaId);
    [ids[i], ids[j]] = [ids[j] as string, ids[i] as string];
    for (const [position, id] of ids.entries()) {
      await tx
        .update(productImages)
        .set({ position })
        .where(and(eq(productImages.productId, productId), eq(productImages.mediaId, id)));
    }
  });
}

async function renumber(tx: Parameters<Parameters<Db["transaction"]>[0]>[0], productId: string) {
  const list = await tx
    .select()
    .from(productImages)
    .where(eq(productImages.productId, productId))
    .orderBy(asc(productImages.position));
  for (const [position, x] of list.entries()) {
    await tx
      .update(productImages)
      .set({ position })
      .where(and(eq(productImages.productId, productId), eq(productImages.mediaId, x.mediaId)));
  }
}
