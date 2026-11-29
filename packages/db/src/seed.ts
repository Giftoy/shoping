/**
 * Demo data matching the MoLo design prototype.
 * Idempotent: wipes marketplace tables and re-inserts. Never run against production data.
 */
import { lari, type SizeRow } from "@molo/core";
import { hashPassword } from "better-auth/crypto";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as s from "./schema";

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is not set");
if (process.env.NODE_ENV === "production" && !process.env.ALLOW_SEED) {
  throw new Error("Refusing to seed in production. Set ALLOW_SEED=1 to override.");
}

const client = postgres(url, { max: 1 });
const db = drizzle(client, { schema: s, casing: "snake_case" });

const SHOPS = [
  { slug: "kvali-studio", name: "Kvali Studio", color: "#7b2d26", initial: "K" },
  { slug: "ninia", name: "Ninia", color: "#1f3a5f", initial: "N" },
  { slug: "rike", name: "Rike", color: "#3b3b3b", initial: "R" },
  { slug: "peri", name: "ფერი", color: "#c4122f", initial: "ფ" },
  { slug: "basti", name: "Basti", color: "#1d1a1c", initial: "B" },
  { slug: "tsitsa", name: "Tsitsa", color: "#5a1b3d", initial: "ც" },
] as const;

type G = (typeof s.garmentKind.enumValues)[number];
const PRODUCTS: Array<{
  slug: string;
  name: string;
  shop: (typeof SHOPS)[number]["slug"];
  price: number;
  was?: number;
  garment: G;
  color: string;
  category: string;
}> = [
  {
    slug: "wool-long-coat",
    name: "მატყლის გრძელი პალტო",
    shop: "kvali-studio",
    price: 389,
    garment: "coat",
    color: "#7b2d26",
    category: "პალტო",
  },
  {
    slug: "knit-midi-dress",
    name: "ტრიკოტაჟის მიდი კაბა",
    shop: "ninia",
    price: 149,
    was: 189,
    garment: "dress",
    color: "#1f3a5f",
    category: "კაბა",
  },
  {
    slug: "wide-wool-trousers",
    name: "ფართო შალის შარვალი",
    shop: "rike",
    price: 129,
    garment: "pants",
    color: "#3b3b3b",
    category: "შარვალი",
  },
  {
    slug: "organic-cotton-tee",
    name: "ორგანული ბამბის მაისური",
    shop: "peri",
    price: 45,
    garment: "tee",
    color: "#f2efe8",
    category: "მაისური",
  },
  {
    slug: "leather-biker-jacket",
    name: "ტყავის ბაიკერ ქურთუკი",
    shop: "basti",
    price: 459,
    garment: "jacket",
    color: "#1d1a1c",
    category: "ქურთუკი",
  },
  {
    slug: "pleated-skirt",
    name: "პლისირებული ქვედაბოლო",
    shop: "ninia",
    price: 119,
    garment: "skirt",
    color: "#c4122f",
    category: "ქვედაბოლო",
  },
  {
    slug: "fleece-hoodie",
    name: "ფლისის ჰუდი",
    shop: "peri",
    price: 99,
    was: 129,
    garment: "hoodie",
    color: "#9fb4a2",
    category: "ჰუდი",
  },
  {
    slug: "cashmere-cardigan",
    name: "ქაშმირის კარდიგანი",
    shop: "kvali-studio",
    price: 239,
    garment: "jacket",
    color: "#d9b48f",
    category: "ქურთუკი",
  },
  {
    slug: "satin-evening-dress",
    name: "ატლასის საღამოს კაბა",
    shop: "tsitsa",
    price: 279,
    garment: "dress",
    color: "#5a1b3d",
    category: "კაბა",
  },
  {
    slug: "straight-jeans",
    name: "ჯინსის პირდაპირი შარვალი",
    shop: "rike",
    price: 139,
    garment: "pants",
    color: "#46658c",
    category: "შარვალი",
  },
  {
    slug: "felt-short-coat",
    name: "ქეჩის მოკლე პალტო",
    shop: "tsitsa",
    price: 319,
    garment: "coat",
    color: "#c8c2b8",
    category: "პალტო",
  },
  {
    slug: "striped-longsleeve",
    name: "ზოლიანი გრძელსახელო",
    shop: "basti",
    price: 69,
    garment: "tee",
    color: "#e8a33d",
    category: "მაისური",
  },
];

const LOOKS = [
  {
    slug: "office-to-dinner",
    title: "ოფისიდან ვახშამზე",
    items: ["wool-long-coat", "organic-cotton-tee", "wide-wool-trousers"],
  },
  {
    slug: "saturday-old-tbilisi",
    title: "შაბათი ძველ თბილისში",
    items: ["fleece-hoodie", "straight-jeans", "striped-longsleeve"],
  },
  {
    slug: "evening-out",
    title: "საღამოს გამოსვლა",
    items: ["satin-evening-dress", "cashmere-cardigan", "pleated-skirt"],
  },
];

/** Each shop cuts slightly differently: shift the base chart by a few cm. */
function chartFor(shift: number): SizeRow[] {
  const base: Array<[string, number, number, number]> = [
    ["XS", 78, 60, 86],
    ["S", 84, 66, 92],
    ["M", 90, 72, 98],
    ["L", 96, 78, 104],
    ["XL", 102, 84, 110],
  ];
  return base.map(([size, c, w, h]) => ({
    size,
    chestCm: [c + shift - 3, c + shift + 3],
    waistCm: [w + shift - 3, w + shift + 3],
    hipsCm: [h + shift - 3, h + shift + 3],
  }));
}

async function main() {
  await db.transaction(async (tx) => {
    await tx.delete(s.orders);
    await tx.delete(s.looks);
    await tx.delete(s.shops);
    await tx.delete(s.user);

    const shopRows = await tx
      .insert(s.shops)
      .values([...SHOPS])
      .returning();
    const shopId = (slug: string) => {
      const row = shopRows.find((r) => r.slug === slug);
      if (!row) throw new Error(`unknown shop ${slug}`);
      return row.id;
    };

    const productRows = await tx
      .insert(s.products)
      .values(
        PRODUCTS.map((p, i) => ({
          slug: p.slug,
          name: p.name,
          shopId: shopId(p.shop),
          price: lari(p.price),
          compareAtPrice: p.was ? lari(p.was) : null,
          garment: p.garment,
          color: p.color,
          category: p.category,
          description: "ქართული წარმოების, შეზღუდული რაოდენობით.",
          sizeChart: chartFor((i % 3) - 1),
          createdAt: new Date(Date.now() - i * 86_400_000),
        })),
      )
      .returning();

    const variantRows = await tx
      .insert(s.variants)
      .values(
        productRows.flatMap((p, i) =>
          ["XS", "S", "M", "L", "XL"].map((size, j) => ({
            productId: p.id,
            size,
            stock: (i + j) % 7 === 0 ? 0 : 3 + ((i * j) % 9),
          })),
        ),
      )
      .returning();

    const lookRows = await tx
      .insert(s.looks)
      .values(LOOKS.map((l, i) => ({ slug: l.slug, title: l.title, position: i })))
      .returning();
    await tx.insert(s.lookItems).values(
      LOOKS.flatMap((l, i) =>
        l.items.map((slug, position) => {
          const product = productRows.find((p) => p.slug === slug);
          const look = lookRows[i];
          if (!product || !look) throw new Error(`bad look item ${slug}`);
          return { lookId: look.id, productId: product.id, position };
        }),
      ),
    );

    // Demo seller for Kvali Studio.
    const sellerId = "demo-seller";
    await tx.insert(s.user).values({
      id: sellerId,
      name: "Kvali Studio",
      email: "seller@molo.ge",
      emailVerified: true,
      role: "seller",
    });
    await tx.insert(s.account).values({
      id: "demo-seller-account",
      accountId: sellerId,
      providerId: "credential",
      userId: sellerId,
      password: await hashPassword("molo-demo-2026"),
    });
    await tx.insert(s.shopMembers).values({ shopId: shopId("kvali-studio"), userId: sellerId });

    // 14 days of orders so the seller dashboard has something to show.
    const kvaliProducts = productRows.filter((p) => p.shopId === shopId("kvali-studio"));
    const statuses = ["delivered", "out_for_delivery", "packing", "paid"] as const;
    for (let day = 13; day >= 0; day--) {
      const perDay = 2 + ((day * 7) % 5);
      for (let k = 0; k < perDay; k++) {
        const product = kvaliProducts[(day + k) % kvaliProducts.length];
        if (!product) continue;
        const variant = variantRows.find((v) => v.productId === product.id && v.size === "M");
        if (!variant) continue;
        const createdAt = new Date(Date.now() - day * 86_400_000 - k * 3_600_000);
        const status = day > 2 ? "delivered" : (statuses[k % statuses.length] ?? "paid");
        const [order] = await tx
          .insert(s.orders)
          .values({
            status,
            subtotal: product.price,
            delivery: 0,
            total: product.price,
            address: "თბილისი",
            createdAt,
          })
          .returning();
        if (!order) continue;
        const [so] = await tx
          .insert(s.shopOrders)
          .values({
            orderId: order.id,
            shopId: product.shopId,
            status,
            subtotal: product.price,
            createdAt,
          })
          .returning();
        if (!so) continue;
        await tx.insert(s.orderItems).values({
          shopOrderId: so.id,
          variantId: variant.id,
          productName: product.name,
          size: "M",
          unitPrice: product.price,
          quantity: 1,
          returned: product.slug === "wool-long-coat" && k % 3 === 0,
        });
      }
    }
  });
  console.log("✓ seeded demo data (seller login: seller@molo.ge / molo-demo-2026)");
}

await main();
await client.end();
