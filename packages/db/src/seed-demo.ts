import { estimateTradeIn, lari } from "@kokrochina/core";
import { hashPassword } from "better-auth/crypto";
import { and, eq, inArray, sql } from "drizzle-orm";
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

/**
 * Demo catalog with real phone models and accessories. Prices are simulated
 * (close to the Georgian market) and pictures are drawn, not photos.
 * `from` is the slug the item had in the older made-up demo catalog, so a live
 * store that still holds that catalog is upgraded in place (`upgradeDemoCatalog`).
 */
const MODELS = [
  {
    slug: "iphone-17-pro",
    from: "nova-12-pro",
    brand: "Apple",
    name: "iPhone 17 Pro",
    tradeIn: 2600,
  },
  { slug: "iphone-17", from: "nova-12", brand: "Apple", name: "iPhone 17", tradeIn: 1900 },
  { slug: "iphone-16", from: "nova-11", brand: "Apple", name: "iPhone 16", tradeIn: 1500 },
  { slug: "iphone-15", from: "nova-10", brand: "Apple", name: "iPhone 15", tradeIn: 1150 },
  { slug: "iphone-13", from: "orbi-s4", brand: "Apple", name: "iPhone 13", tradeIn: 650 },
  {
    slug: "galaxy-s25-ultra",
    from: "orbi-s5",
    brand: "Samsung",
    name: "Galaxy S25 Ultra",
    tradeIn: 2200,
  },
  { slug: "galaxy-a56", from: "lumo-a3", brand: "Samsung", name: "Galaxy A56", tradeIn: 600 },
  { slug: "galaxy-a55", from: "lumo-a2", brand: "Samsung", name: "Galaxy A55", tradeIn: 450 },
  {
    slug: "galaxy-z-fold7",
    from: "vega-fold-2",
    brand: "Samsung",
    name: "Galaxy Z Fold7",
    tradeIn: 3000,
  },
  {
    slug: "galaxy-z-fold6",
    from: "vega-fold",
    brand: "Samsung",
    name: "Galaxy Z Fold6",
    tradeIn: 2100,
  },
  { slug: "redmi-note-14-pro", brand: "Xiaomi", name: "Redmi Note 14 Pro", tradeIn: 350 },
] as const;
type ModelSlug = (typeof MODELS)[number]["slug"];
const modelFrom = new Map<string, string>(
  MODELS.flatMap((m) => ("from" in m ? [[m.from, m.slug] as [string, string]] : [])),
);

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
  /** Slug and name in the older made-up demo catalog. */
  from?: { slug: string; name: string };
  name: string;
  brand?: string;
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

const PRODUCTS: Seed[] = [
  {
    slug: "iphone-17-pro",
    from: { slug: "nova-12-pro", name: "Nova 12 Pro" },
    name: "iPhone 17 Pro",
    price: 4299,
    art: "phone",
    color: "#2c3a55",
    category: "ტელეფონი",
    model: "iphone-17-pro",
    storages: [
      ["256 GB", 0],
      ["512 GB", 700],
      ["1 TB", 1400],
    ],
    specs: spec("6.3″ OLED 120 Hz", "48 MP × 3", 4000, 6.3, 48),
  },
  {
    slug: "galaxy-s25-ultra",
    from: { slug: "orbi-s5", name: "Orbi S5" },
    name: "Samsung Galaxy S25 Ultra",
    price: 3699,
    was: 4199,
    art: "phone",
    color: "#9fb0c4",
    category: "ტელეფონი",
    model: "galaxy-s25-ultra",
    storages: [
      ["256 GB", 0],
      ["512 GB", 500],
      ["1 TB", 1300],
    ],
    specs: spec("6.9″ AMOLED 120 Hz", "200 MP × 4", 5000, 6.9, 200),
  },
  {
    slug: "galaxy-a56",
    from: { slug: "lumo-a3", name: "Lumo A3" },
    name: "Samsung Galaxy A56",
    price: 1199,
    art: "phone",
    color: "#3a3d42",
    category: "ტელეფონი",
    model: "galaxy-a56",
    storages: [
      ["128 GB", 0],
      ["256 GB", 150],
    ],
    specs: spec("6.7″ AMOLED 120 Hz", "50 MP × 3", 5000, 6.7, 50),
  },
  {
    slug: "galaxy-z-fold7",
    from: { slug: "vega-fold-2", name: "Vega Fold 2" },
    name: "Samsung Galaxy Z Fold7",
    price: 5499,
    art: "fold",
    color: "#1f2a44",
    category: "ტელეფონი",
    model: "galaxy-z-fold7",
    storages: [["512 GB", 0]],
    specs: spec("8″ დასაკეცი AMOLED", "200 MP × 3", 4400, 8, 200),
  },
  {
    slug: "iphone-13-used-91",
    from: { slug: "orbi-s4-used-91", name: "Orbi S4, ბატარეა 91%" },
    name: "iPhone 13, ბატარეა 91%",
    price: 1099,
    art: "phone",
    color: "#1f2430",
    category: "ტელეფონი",
    model: "iphone-13",
    storages: [["128 GB", 0]],
    used: { battery: 91 },
    specs: spec("6.1″ OLED", "12 MP × 2", 3240, 6.1, 12),
  },
  {
    slug: "iphone-17",
    name: "iPhone 17",
    price: 2999,
    art: "phone",
    color: "#c8b8e0",
    category: "ტელეფონი",
    model: "iphone-17",
    storages: [
      ["256 GB", 0],
      ["512 GB", 700],
    ],
    specs: spec("6.3″ OLED 120 Hz", "48 MP × 2", 3700, 6.3, 48),
  },
  {
    slug: "redmi-note-14-pro",
    name: "Xiaomi Redmi Note 14 Pro",
    price: 949,
    was: 1049,
    art: "phone",
    color: "#6b4fa0",
    category: "ტელეფონი",
    model: "redmi-note-14-pro",
    storages: [["256 GB", 0]],
    specs: spec("6.67″ AMOLED 120 Hz", "200 MP × 3", 5500, 6.67, 200),
  },
  {
    slug: "silicone-case-iphone-16",
    from: { slug: "silicone-case-nova-11", name: "სილიკონის ქეისი Nova 11" },
    name: "სილიკონის ქეისი iPhone 16",
    brand: "Apple",
    price: 79,
    art: "case",
    color: "#c4122f",
    category: "ქეისი",
    fits: ["iphone-16"],
  },
  {
    slug: "glass-iphone-17-pro",
    from: { slug: "glass-nova-12-pro", name: "დამცავი მინა Nova 12 Pro" },
    name: "დამცავი მინა iPhone 17 Pro",
    brand: "Spigen",
    price: 39,
    art: "glass",
    color: "#99aabb",
    category: "დამცავი მინა",
    fits: ["iphone-17-pro"],
  },
  {
    slug: "charger-45w",
    from: { slug: "charger-45w", name: "სწრაფი დამტენი 45W USB-C" },
    name: "Samsung სწრაფი დამტენი 45W USB-C",
    brand: "Samsung",
    price: 79,
    was: 99,
    art: "charger",
    color: "#f4f2ee",
    category: "დამტენი",
    fits: ["*"],
  },
  {
    slug: "airpods-pro-2",
    from: { slug: "pods-air", name: "უსადენო ყურსასმენი Pods Air" },
    name: "Apple AirPods Pro 2",
    brand: "Apple",
    price: 649,
    art: "buds",
    color: "#f4f2ee",
    category: "ყურსასმენი",
    fits: ["*"],
  },
  {
    slug: "galaxy-watch-8",
    from: { slug: "orbi-watch-3", name: "ჭკვიანი საათი Orbi Watch 3" },
    name: "Samsung Galaxy Watch8",
    brand: "Samsung",
    price: 899,
    art: "watch",
    color: "#1d1a1c",
    category: "საათი",
    fits: ["galaxy-s25-ultra", "galaxy-a56", "galaxy-z-fold7", "redmi-note-14-pro"],
  },
  {
    slug: "powerbank-20k",
    from: { slug: "powerbank-20k", name: "პაუერბანკი 20 000 mAh" },
    name: "Anker პაუერბანკი 20 000 mAh",
    brand: "Anker",
    price: 129,
    art: "power",
    color: "#2f5d8c",
    category: "პაუერბანკი",
    fits: ["*"],
  },
  {
    slug: "leather-case-iphone-17-pro",
    from: { slug: "leather-case-nova-12-pro", name: "ტყავის ქეისი Nova 12 Pro" },
    name: "MagSafe ქეისი iPhone 17 Pro",
    brand: "Apple",
    price: 149,
    art: "case",
    color: "#7b4a2a",
    category: "ქეისი",
    fits: ["iphone-17-pro"],
  },
  {
    slug: "case-galaxy-s25-ultra",
    from: { slug: "magnetic-case-orbi-s5", name: "მაგნიტური ქეისი Orbi S5" },
    name: "ქეისი Galaxy S25 Ultra",
    brand: "Samsung",
    price: 89,
    art: "case",
    color: "#e8a33d",
    category: "ქეისი",
    fits: ["galaxy-s25-ultra"],
  },
  {
    slug: "case-iphone-17",
    from: { slug: "case-nova-12", name: "Nova 12 ქეისი" },
    name: "სილიკონის ქეისი iPhone 17",
    brand: "Apple",
    price: 79,
    art: "case",
    color: "#2f5d8c",
    category: "ქეისი",
    fits: ["iphone-17"],
  },
];

const BUNDLES = [
  {
    slug: "nova-12-pro-protected",
    from: "Nova 12 Pro, სრული დაცვით",
    title: "iPhone 17 Pro, სრული დაცვით",
    items: ["iphone-17-pro", "leather-case-iphone-17-pro", "glass-iphone-17-pro"],
  },
  {
    slug: "orbi-s5-watch",
    from: "Orbi S5 და საათი",
    title: "Galaxy S25 Ultra და საათი",
    items: ["galaxy-s25-ultra", "case-galaxy-s25-ultra", "galaxy-watch-8"],
  },
  {
    slug: "student",
    from: "სტუდენტის ნაკრები",
    title: "სტუდენტის ნაკრები",
    items: ["galaxy-a56", "airpods-pro-2", "powerbank-20k"],
  },
];

const stockFor = (i: number, position: number) =>
  (i + position) % 6 === 5 ? 0 : 2 + ((i * 3 + position) % 9);

const productValues = (p: Seed, modelId: (slug: string) => string) => ({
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
  brand: p.model ? (MODELS.find((m) => m.slug === p.model)?.brand ?? null) : (p.brand ?? null),
  specs: p.specs ?? null,
  fits: p.fits ?? [],
  description: p.used
    ? "შემოწმებული მეორადი: ბატარეა, ეკრანი და კამერები გატესტილია. კოკროჭინას გარანტია 6 თვე."
    : "ოფიციალური პროდუქტი, კოკროჭინას გარანტიით.",
});

/**
 * A live store that still shows the older made-up demo catalog (Nova, Orbi…) gets the
 * real models instead. Only rows still carrying their old demo name are touched, so
 * anything the shop edited or added stays as it is. Orders keep their ids. Safe to rerun.
 */
export async function upgradeDemoCatalog(db: PostgresJsDatabase<typeof s>) {
  return db.transaction(async (tx) => {
    let changed = 0;
    for (const m of MODELS) {
      if (!("from" in m)) continue;
      const r = await tx
        .update(s.deviceModels)
        .set({ slug: m.slug, brand: m.brand, name: m.name })
        .where(eq(s.deviceModels.slug, m.from))
        .returning({ id: s.deviceModels.id });
      changed += r.length;
    }
    const oldDemo = await tx
      .select({ id: s.products.id })
      .from(s.products)
      .where(
        inArray(
          s.products.name,
          PRODUCTS.flatMap((p) => (p.from ? [p.from.name] : [])),
        ),
      );
    if (!changed && !oldDemo.length) return false;

    await tx
      .insert(s.deviceModels)
      .values(
        MODELS.map((m) => ({
          slug: m.slug,
          brand: m.brand,
          name: m.name,
          tradeInBase: lari(m.tradeIn),
        })),
      )
      .onConflictDoNothing();
    const models = await tx.select().from(s.deviceModels);
    const modelId = (slug: string) => models.find((r) => r.slug === slug)?.id ?? fail(slug);

    // Accessories that point at old model slugs.
    for (const [from, to] of modelFrom) {
      await tx.execute(
        sql`update products set fits = array_replace(fits, ${from}, ${to}) where ${from} = any(fits)`,
      );
    }

    for (const [i, p] of PRODUCTS.entries()) {
      const values = productValues(p, modelId);
      if (p.from) {
        const [row] = await tx
          .update(s.products)
          .set(values)
          .where(and(eq(s.products.slug, p.from.slug), eq(s.products.name, p.from.name)))
          .returning({ id: s.products.id });
        if (!row) continue;
        const storages = p.storages ?? [["სტანდარტი", 0]];
        // Labels are unique per product: park them first, then rename.
        await tx
          .update(s.variants)
          .set({ label: sql`'~' || ${s.variants.position}` })
          .where(eq(s.variants.productId, row.id));
        for (const [position, [label, delta]] of storages.entries()) {
          await tx
            .update(s.variants)
            .set({ label, priceDelta: lari(delta), stock: 3 + ((i + position) % 5) })
            .where(and(eq(s.variants.productId, row.id), eq(s.variants.position, position)));
        }
        await tx
          .update(s.orderItems)
          .set({ productName: p.name })
          .where(eq(s.orderItems.productName, p.from.name));
      } else {
        const [row] = await tx
          .insert(s.products)
          .values(values)
          .onConflictDoNothing()
          .returning({ id: s.products.id });
        if (!row) continue;
        const storages = p.storages ?? [["სტანდარტი", 0]];
        await tx.insert(s.variants).values(
          storages.map(([label, delta], position) => ({
            productId: row.id,
            label,
            priceDelta: lari(delta),
            stock: 3 + ((i + position) % 5),
            position,
          })),
        );
      }
    }
    for (const b of BUNDLES) {
      await tx
        .update(s.bundles)
        .set({ title: b.title })
        .where(and(eq(s.bundles.slug, b.slug), eq(s.bundles.title, b.from)));
    }
    return true;
  });
}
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
          ...productValues(p, modelId),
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
            stock: stockFor(i, position),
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
    const tradeModels: ModelSlug[] = ["iphone-16", "iphone-15", "iphone-13", "galaxy-a55"];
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
        const tModel = tradeModels[(day + k) % tradeModels.length] ?? "iphone-16";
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
          returned: product.slug === "case-iphone-17" && k % 4 !== 3,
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
