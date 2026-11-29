import { type Db, eq, schema } from "@kokrochina/db";
import { type Actor, requireUser } from "../actor";
import { audit } from "../audit";
import { AppError } from "../errors";
import { ProfileUpdate, ShopApplication } from "../schemas";

const { shops, shopMembers, user } = schema;

const PALETTE = [
  "#1d2b4a",
  "#c4122f",
  "#2f7d5b",
  "#4a3b5c",
  "#7b4a2a",
  "#3b3b3b",
  "#2f5d8c",
  "#8c4a2f",
];

/**
 * A signed-in user applies to sell. The shop starts "pending": the owner can already
 * prepare products, which become visible once an admin approves the shop.
 */
export async function applyForShop(db: Db, actor: Actor | null, raw: ShopApplication) {
  const a = requireUser(actor);
  const input = ShopApplication.parse(raw);
  const existing = await db.query.shopMembers.findFirst({
    where: eq(shopMembers.userId, a.userId),
  });
  if (existing) throw new AppError("CONFLICT", "შენ უკვე გაქვს მაღაზია");
  if (await db.query.shops.findFirst({ where: eq(shops.slug, input.slug) })) {
    throw new AppError("CONFLICT", "ეს მისამართი უკვე დაკავებულია");
  }
  return db.transaction(async (tx) => {
    const [shop] = await tx
      .insert(shops)
      .values({
        ...input,
        initial: [...input.name][0]?.toUpperCase() ?? "?",
        color: PALETTE[input.slug.length % PALETTE.length] ?? "#c4122f",
        status: "pending",
      })
      .returning();
    if (!shop) throw new Error("shop insert failed");
    await tx.insert(shopMembers).values({ shopId: shop.id, userId: a.userId, role: "owner" });
    await audit(tx, a.userId, "shop.applied", "shop", shop.id, { name: shop.name });
    return shop;
  });
}

export async function getMyShop(db: Db, actor: Actor | null) {
  const a = requireUser(actor);
  const m = await db.query.shopMembers.findFirst({
    where: eq(shopMembers.userId, a.userId),
    with: { shop: true },
  });
  return m?.shop ?? null;
}

export async function updateProfile(db: Db, actor: Actor | null, raw: unknown) {
  const a = requireUser(actor);
  const patch = ProfileUpdate.parse(raw);
  const [u] = await db.update(user).set(patch).where(eq(user.id, a.userId)).returning({
    id: user.id,
    name: user.name,
    phone: user.phone,
  });
  return u;
}
