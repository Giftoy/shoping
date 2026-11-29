import { estimateTradeIn, lari } from "@kokrochina/core";
import { hashPassword } from "better-auth/crypto";
import type { PostgresJsDatabase } from "drizzle-orm/postgres-js";
import type { PhoneSpecs } from "./schema";
import * as s from "./schema";

export const DEMO_SELLER = {
  email: "seller@kokrochina.ge",
  password: "kokrochina-demo-2026",
} as const;
export const DEMO_ADMIN = {
  email: "admin@kokrochina.ge",
  password: "kokrochina-admin-2026",
} as const;

const SHOPS = [
  { slug: "mobi-center", name: "Mobi Center", color: "#1d2b4a", initial: "M" },
  { slug: "tekno-sakhli", name: "ტექნო სახლი", color: "#c4122f", initial: "ტ" },
  { slug: "zari-mobile", name: "Zari Mobile", color: "#2f7d5b", initial: "Z" },
  { slug: "ekrani", name: "Ekrani", color: "#4a3b5c", initial: "E" },
  { slug: "kabeli", name: "Kabeli", color: "#7b4a2a", initial: "K" },
  { slug: "smart-corner", name: "Smart Corner", color: "#3b3b3b", initial: "S" },
] as const;
type ShopSlug = (typeof SHOPS)[number]["slug"];

const MODELS = [
  { slug: "nova-12-pro", brand: "Nova", name: "Nova 12 Pro", tradeIn: 1500 },
  { slug: "nova-12", brand: "Nova", name: "Nova 12", tradeIn: 1150 },
  { slug: "nova-11", brand: "Nova", name: "Nova 11", tradeIn: 900 },
  { slug: "nova-10", brand: "Nova", name: "Nova 10", tradeIn: 620 },
  { slug: "orbi-s5", brand: "Orbi", name: "Orbi S5", tradeIn: 1200 },
  { slug: "orbi-s4", brand: "Orbi", name: "Orbi S4", tradeIn: 700 },
  { slug: "lumo-a3", brand: "Lumo", name: "Lumo A3", tradeIn: 380 },
  { slug: "lumo-a2", brand: "Lumo", name: "Lumo A2", tradeIn: 280 },
  { slug: "vega-fold-2", brand: "Vega", name: "Vega Fold 2", tradeIn: 2000 },
  { slug: "vega-fold", brand: "Vega", name: "Vega Fold", tradeIn: 1400 },
] as const;
type ModelSlug = (typeof MODELS)[number]["slug"];

const spec = (
  screen: string,
  camera: string,
  mah: number,
  screenIn: number,
  cameraMp: number,
): PhoneSpecs => ({
  screen,
  camera,
  battery: `${mah} mAh`,
  screenIn,
  cameraMp,
  batteryMah: mah,
});

type Seed = {
  slug: string;
  name: string;
  shop: ShopSlug;
  price: number;
  was?: number;
  art: (typeof s.productArt.enumValues)[number];
  color: string;
  category: string;
  model?: ModelSlug;
  specs?: PhoneSpecs;
  storages?: Array<[string, number]>;
  used?: { battery: number };
  fits?: Array<ModelSlug | "*">;
};

const STORAGE_3: Array<[string, number]> = [
  ["128 GB", -250],
  ["256 GB", 0],
  ["512 GB", 450],
];

const PRODUCTS: Seed[] = [
  {
    slug: "nova-12-pro",
    name: "Nova 12 Pro",
    shop: "mobi-center",
    price: 2899,
    art: "phone",
    color: "#2b2f3a",
    category: "ტელეფონი",
    model: "nova-12-pro",
    storages: STORAGE_3,
    specs: spec("6.7″ OLED 120 Hz", "50 MP × 3", 5000, 6.7, 50),
  },
  {
    slug: "orbi-s5",
    name: "Orbi S5",
    shop: "tekno-sakhli",
    price: 2349,
    was: 2599,
    art: "phone",
    color: "#c9d6e3",
    category: "ტელეფონი",
    model: "orbi-s5",
    storages: STORAGE_3,
    specs: spec("6.4″ OLED 120 Hz", "48 MP × 2", 4600, 6.4, 48),
  },
  {
    slug: "lumo-a3",
    name: "Lumo A3",
    shop: "zari-mobile",
    price: 899,
    art: "phone",
    color: "#9fc5a8",
    category: "ტელეფონი",
    model: "lumo-a3",
    storages: [
      ["128 GB", 0],
      ["256 GB", 120],
    ],
    specs: spec("6.5″ LCD 90 Hz", "50 MP × 2", 5500, 6.5, 50),
  },
  {
    slug: "vega-fold-2",
    name: "Vega Fold 2",
    shop: "ekrani",
    price: 3999,
    art: "fold",
    color: "#4a3b5c",
    category: "ტელეფონი",
    model: "vega-fold-2",
    storages: [["512 GB", 0]],
    specs: spec("7.6″ დასაკეცი OLED", "50 MP × 3", 4400, 7.6, 50),
  },
  {
    slug: "orbi-s4-used-91",
    name: "Orbi S4, ბატარეა 91%",
    shop: "smart-corner",
    price: 1199,
    art: "phone",
    color: "#e8e2d6",
    category: "ტელეფონი",
    model: "orbi-s4",
    storages: [["128 GB", 0]],
    used: { battery: 91 },
    specs: spec("6.2″ OLED", "12 MP × 3", 4000, 6.2, 12),
  },
  {
    slug: "silicone-case-nova-11",
    name: "სილიკონის ქეისი Nova 11",
    shop: "kabeli",
    price: 59,
    art: "case",
    color: "#c4122f",
    category: "ქეისი",
    fits: ["nova-11"],
  },
  {
    slug: "glass-nova-12-pro",
    name: "დამცავი მინა Nova 12 Pro",
    shop: "kabeli",
    price: 35,
    art: "glass",
    color: "#99aabb",
    category: "დამცავი მინა",
    fits: ["nova-12-pro"],
  },
  {
    slug: "charger-45w",
    name: "სწრაფი დამტენი 45W USB-C",
    shop: "mobi-center",
    price: 79,
    was: 99,
    art: "charger",
    color: "#f4f2ee",
    category: "დამტენი",
    fits: ["*"],
  },
  {
    slug: "pods-air",
    name: "უსადენო ყურსასმენი Pods Air",
    shop: "tekno-sakhli",
    price: 249,
    art: "buds",
    color: "#f4f2ee",
    category: "ყურსასმენი",
    fits: ["*"],
  },
  {
    slug: "orbi-watch-3",
    name: "ჭკვიანი საათი Orbi Watch 3",
    shop: "tekno-sakhli",
    price: 599,
    art: "watch",
    color: "#1d1a1c",
    category: "საათი",
    fits: ["orbi-s5", "orbi-s4", "lumo-a3"],
  },
  {
    slug: "powerbank-20k",
    name: "პაუერბანკი 20 000 mAh",
    shop: "zari-mobile",
    price: 109,
    art: "power",
    color: "#2f5d8c",
    category: "პაუერბანკი",
    fits: ["*"],
  },
  {
    slug: "leather-case-nova-12-pro",
    name: "ტყავის ქეისი Nova 12 Pro",
    shop: "ekrani",
    price: 89,
    art: "case",
    color: "#7b4a2a",
    category: "ქეისი",
    fits: ["nova-12-pro"],
  },
  {
    slug: "magnetic-case-orbi-s5",
    name: "მაგნიტური ქეისი Orbi S5",
    shop: "smart-corner",
    price: 69,
    art: "case",
    color: "#e8a33d",
    category: "ქეისი",
    fits: ["orbi-s5"],
  },
  {
    slug: "case-nova-12",
    name: "Nova 12 ქეისი",
    shop: "mobi-center",
    price: 49,
    art: "case",
    color: "#2f5d8c",
    category: "ქეისი",
    fits: ["nova-12"],
  },
];

const BUNDLES = [
  {
    slug: "nova-12-pro-protected",
    title: "Nova 12 Pro, სრული დაცვით",
    items: ["nova-12-pro", "leather-case-nova-12-pro", "glass-nova-12-pro"],
  },
  {
    slug: "orbi-s5-watch",
    title: "Orbi S5 და საათი",
    items: ["orbi-s5", "magnetic-case-orbi-s5", "orbi-watch-3"],
  },
  { slug: "student", title: "სტუდენტის ნაკრები", items: ["lumo-a3", "pods-air", "powerbank-20k"] },
];

/** Inserts the demo marketplace. Destructive: wipes marketplace tables first. */
export async function seedDemo(db: PostgresJsDatabase<typeof s>) {
  await db.transaction(async (tx) => {
    await tx.delete(s.tradeIns);
    await tx.delete(s.orders);
    await tx.delete(s.bundles);
    await tx.delete(s.shops);
    await tx.delete(s.user);
    await tx.delete(s.deviceModels);

    const shopRows = await tx
      .insert(s.shops)
      .values([...SHOPS])
      .returning();
    const modelRows = await tx
      .insert(s.deviceModels)
      .values(
        MODELS.map((m) => ({
          slug: m.slug,
          brand: m.brand,
          name: m.name,
          tradeInBase: lari(m.tradeIn),
        })),
      )
      .returning();
    const shopId = (slug: string) => shopRows.find((r) => r.slug === slug)?.id ?? fail(slug);
    const modelId = (slug: string) => modelRows.find((r) => r.slug === slug)?.id ?? fail(slug);

    const productRows = await tx
      .insert(s.products)
      .values(
        PRODUCTS.map((p, i) => ({
          slug: p.slug,
          name: p.name,
          shopId: shopId(p.shop),
          price: lari(p.price),
          compareAtPrice: p.was ? lari(p.was) : null,
          art: p.art,
          color: p.color,
          category: p.category,
          condition: p.used ? ("used" as const) : ("new" as const),
          batteryHealth: p.used?.battery ?? null,
          warrantyMonths: p.used ? 6 : p.model ? 24 : 12,
          deviceModelId: p.model ? modelId(p.model) : null,
          specs: p.specs ?? null,
          fits: p.fits ?? [],
          description: p.used
            ? "შემოწმებული მეორადი: ბატარეა, ეკრანი და კამერები გატესტილია. კოკროჭინას გარანტია 6 თვე."
            : "ოფიციალური პროდუქტი, ქართული მაღაზიიდან.",
          createdAt: new Date(Date.now() - i * 86_400_000),
        })),
      )
      .returning();

    const variantRows = await tx
      .insert(s.variants)
      .values(
        productRows.flatMap((row, i) => {
          const seed = PRODUCTS[i];
          const storages = seed?.storages ?? [["სტანდარტი", 0] as [string, number]];
          return storages.map(([label, delta], position) => ({
            productId: row.id,
            label,
            priceDelta: lari(delta),
            stock: (i + position) % 6 === 5 ? 0 : 2 + ((i * 3 + position) % 9),
            position,
          }));
        }),
      )
      .returning();

    const bundleRows = await tx
      .insert(s.bundles)
      .values(BUNDLES.map((b, i) => ({ slug: b.slug, title: b.title, position: i })))
      .returning();
    await tx.insert(s.bundleItems).values(
      BUNDLES.flatMap((b, i) =>
        b.items.map((slug, position) => ({
          bundleId: bundleRows[i]?.id ?? fail(b.slug),
          productId: productRows.find((p) => p.slug === slug)?.id ?? fail(slug),
          position,
        })),
      ),
    );

    // Demo seller for Mobi Center.
    const sellerId = "demo-seller";
    await tx.insert(s.user).values({
      id: sellerId,
      name: "Mobi Center",
      email: DEMO_SELLER.email,
      emailVerified: true,
      role: "seller",
    });
    await tx.insert(s.account).values({
      id: "demo-seller-account",
      accountId: sellerId,
      providerId: "credential",
      userId: sellerId,
      password: await hashPassword(DEMO_SELLER.password),
    });
    await tx.insert(s.user).values({
      id: "demo-admin",
      name: "ადმინისტრატორი",
      email: DEMO_ADMIN.email,
      emailVerified: true,
      role: "admin",
    });
    await tx.insert(s.account).values({
      id: "demo-admin-account",
      accountId: "demo-admin",
      providerId: "credential",
      userId: "demo-admin",
      password: await hashPassword(DEMO_ADMIN.password),
    });
    const mobi = shopId("mobi-center");
    await tx.insert(s.shopMembers).values({ shopId: mobi, userId: sellerId });

    // 14 days of orders + trade-ins so the seller dashboard has something to show.
    const mobiProducts = productRows.filter((p) => p.shopId === mobi);
    const statuses = ["delivered", "out_for_delivery", "packing", "paid"] as const;
    const tradeModels: ModelSlug[] = ["nova-11", "nova-10", "orbi-s4", "lumo-a2"];
    for (let day = 13; day >= 0; day--) {
      const perDay = 3 + ((day * 7) % 5);
      for (let k = 0; k < perDay; k++) {
        const product = mobiProducts[(day + k) % mobiProducts.length];
        const variant = variantRows.find((v) => v.productId === product?.id && v.priceDelta === 0);
        if (!product || !variant) continue;
        const unit = product.price + variant.priceDelta;
        const createdAt = new Date(Date.now() - day * 86_400_000 - k * 3_600_000);
        const status = day > 2 ? "delivered" : (statuses[k % statuses.length] ?? "paid");
        const isPhone = product.art === "phone";
        const withTradeIn = isPhone && k % 2 === 0;
        const tModel = tradeModels[(day + k) % tradeModels.length] ?? "nova-11";
        const base = modelRows.find((m) => m.slug === tModel)?.tradeInBase ?? 0;
        const credit = withTradeIn ? estimateTradeIn(base, 128, "good") : 0;
        const [order] = await tx
          .insert(s.orders)
          .values({
            status,
            subtotal: unit,
            delivery: 0,
            tradeInCredit: credit,
            total: unit - credit,
            address: "თბილისი",
            createdAt,
          })
          .returning();
        if (!order) continue;
        const [so] = await tx
          .insert(s.shopOrders)
          .values({ orderId: order.id, shopId: mobi, status, subtotal: unit, createdAt })
          .returning();
        if (!so) continue;
        await tx.insert(s.orderItems).values({
          shopOrderId: so.id,
          variantId: variant.id,
          productName: product.name,
          label: variant.label,
          unitPrice: unit,
          quantity: 1,
          returned: product.slug === "case-nova-12" && k % 4 !== 3,
        });
        if (withTradeIn) {
          await tx.insert(s.tradeIns).values({
            orderId: order.id,
            shopId: mobi,
            deviceModelId: modelId(tModel),
            storage: 128,
            condition: "good",
            quotedValue: credit,
            finalValue: status === "delivered" ? credit : null,
            status: status === "delivered" ? "accepted" : "scheduled",
            createdAt,
          });
        }
      }
    }
  });
}

function fail(what: string): never {
  throw new Error(`seed: unknown reference ${what}`);
}
