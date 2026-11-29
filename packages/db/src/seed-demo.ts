import { estimateTradeIn, lari } from "@kokrochina/core";
import { hashPassword } from "better-auth/crypto";
import type { PostgresJsDatabase } from "drizzle-orm/postgres-js";
import type { PhoneSpecs } from "./schema";
import * as s from "./schema";

/**
 * Public read-only demo account for the admin panel ("დემო შესვლა" button).
 * It can look at everything but every change is refused (see `requireAdminWrite`).
 */
export const DEMO_VIEWER = {
  id: "demo-viewer",
  email: "demo@kokrochina.ge",
  password: "kokrochina-demo-view",
} as const;

export const DEMO_ADMIN = {
  email: "admin@kokrochina.ge",
  password: "kokrochina-admin-2026",
} as const;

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
    price: 59,
    art: "case",
    color: "#c4122f",
    category: "ქეისი",
    fits: ["nova-11"],
  },
  {
    slug: "glass-nova-12-pro",
    name: "დამცავი მინა Nova 12 Pro",
    price: 35,
    art: "glass",
    color: "#99aabb",
    category: "დამცავი მინა",
    fits: ["nova-12-pro"],
  },
  {
    slug: "charger-45w",
    name: "სწრაფი დამტენი 45W USB-C",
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
    price: 249,
    art: "buds",
    color: "#f4f2ee",
    category: "ყურსასმენი",
    fits: ["*"],
  },
  {
    slug: "orbi-watch-3",
    name: "ჭკვიანი საათი Orbi Watch 3",
    price: 599,
    art: "watch",
    color: "#1d1a1c",
    category: "საათი",
    fits: ["orbi-s5", "orbi-s4", "lumo-a3"],
  },
  {
    slug: "powerbank-20k",
    name: "პაუერბანკი 20 000 mAh",
    price: 109,
    art: "power",
    color: "#2f5d8c",
    category: "პაუერბანკი",
    fits: ["*"],
  },
  {
    slug: "leather-case-nova-12-pro",
    name: "ტყავის ქეისი Nova 12 Pro",
    price: 89,
    art: "case",
    color: "#7b4a2a",
    category: "ქეისი",
    fits: ["nova-12-pro"],
  },
  {
    slug: "magnetic-case-orbi-s5",
    name: "მაგნიტური ქეისი Orbi S5",
    price: 69,
    art: "case",
    color: "#e8a33d",
    category: "ქეისი",
    fits: ["orbi-s5"],
  },
  {
    slug: "case-nova-12",
    name: "Nova 12 ქეისი",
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

type SeedOptions = {
  /**
   * "reset" (CLI, tests): wipe store tables and users, create the full demo admin too.
   * "fill" (live site start-up): only fill an empty store; never touches existing data
   * and never creates an account with full admin rights.
   */
  mode?: "reset" | "fill";
};

/** Fills an empty store with demo data on start-up. Returns true when it seeded. */
export async function seedDemoIfEmpty(db: PostgresJsDatabase<typeof s>) {
  const [p] = await db.select({ id: s.products.id }).from(s.products).limit(1);
  const [m] = await db.select({ id: s.deviceModels.id }).from(s.deviceModels).limit(1);
  if (p || m) return false;
  await seedDemo(db, { mode: "fill" });
  return true;
}

/** Inserts the demo store. */
export async function seedDemo(db: PostgresJsDatabase<typeof s>, opts: SeedOptions = {}) {
  const reset = (opts.mode ?? "reset") === "reset";
  await db.transaction(async (tx) => {
    if (reset) {
      await tx.delete(s.tradeIns);
      await tx.delete(s.orders);
      await tx.delete(s.bundles);
      await tx.delete(s.products);
      await tx.delete(s.media);
      await tx.delete(s.user);
      await tx.delete(s.deviceModels);
    }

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
    const modelId = (slug: string) => modelRows.find((r) => r.slug === slug)?.id ?? fail(slug);

    const productRows = await tx
      .insert(s.products)
      .values(
        PRODUCTS.map((p, i) => ({
          slug: p.slug,
          name: p.name,
          price: lari(p.price),
          compareAtPrice: p.was ? lari(p.was) : null,
          art: p.art,
          color: p.color,
          category: p.category,
          condition: p.used ? ("used" as const) : ("new" as const),
          batteryHealth: p.used?.battery ?? null,
          warrantyMonths: p.used ? 6 : p.model ? 24 : 12,
          deviceModelId: p.model ? modelId(p.model) : null,
          brand: p.model ? (MODELS.find((m) => m.slug === p.model)?.brand ?? null) : "კოკროჭინა",
          specs: p.specs ?? null,
          fits: p.fits ?? [],
          description: p.used
            ? "შემოწმებული მეორადი: ბატარეა, ეკრანი და კამერები გატესტილია. კოკროჭინას გარანტია 6 თვე."
            : "ოფიციალური პროდუქტი, კოკროჭინას გარანტიით.",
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

    await tx
      .insert(s.user)
      .values({
        id: DEMO_VIEWER.id,
        name: "დემო ადმინი",
        email: DEMO_VIEWER.email,
        emailVerified: true,
        role: "admin",
      })
      .onConflictDoNothing();
    await tx
      .insert(s.account)
      .values({
        id: `${DEMO_VIEWER.id}-account`,
        accountId: DEMO_VIEWER.id,
        providerId: "credential",
        userId: DEMO_VIEWER.id,
        password: await hashPassword(DEMO_VIEWER.password),
      })
      .onConflictDoNothing();
    if (reset) {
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
    }
    // 14 days of orders + trade-ins so the admin dashboard has something to show.
    const demoProducts = productRows;
    const statuses = ["delivered", "out_for_delivery", "packing", "paid"] as const;
    const tradeModels: ModelSlug[] = ["nova-11", "nova-10", "orbi-s4", "lumo-a2"];
    for (let day = 13; day >= 0; day--) {
      const perDay = 3 + ((day * 7) % 5);
      for (let k = 0; k < perDay; k++) {
        const product = demoProducts[(day + k) % demoProducts.length];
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
        await tx.insert(s.orderItems).values({
          orderId: order.id,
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
