import {
  and,
  count,
  type Db,
  desc,
  eq,
  ilike,
  inArray,
  or,
  schema,
  sql,
  sum,
} from "@kokrochina/db";
import { type Actor, requireAdmin } from "../actor";
import { audit } from "../audit";
import { AppError } from "../errors";
import { AdminListQuery, BanInput, DeviceModelInput, RoleInput, ShopStatusInput } from "../schemas";

const { user, shops, shopMembers, products, orders, tradeIns, deviceModels } = schema;

const like = (q?: string) => (q ? `%${q.replace(/[%_\\]/g, (c) => `\\${c}`)}%` : undefined);

export async function adminStats(db: Db, actor: Actor | null) {
  requireAdmin(actor);
  const since = sql`now() - interval '30 days'`;
  const [[u], [s], [p], [o], [t]] = await Promise.all([
    db.select({ n: count() }).from(user),
    db
      .select({
        n: count(),
        pending: sql<number>`count(*) filter (where ${shops.status} = 'pending')`.mapWith(Number),
      })
      .from(shops),
    db.select({ n: count() }).from(products),
    db
      .select({ n: count(), revenue: sum(orders.total).mapWith(Number) })
      .from(orders)
      .where(
        and(
          sql`${orders.createdAt} > ${since}`,
          sql`${orders.status} not in ('pending','cancelled')`,
        ),
      ),
    db.select({ n: count() }).from(tradeIns).where(eq(tradeIns.status, "scheduled")),
  ]);
  return {
    users: u?.n ?? 0,
    shops: s?.n ?? 0,
    pendingShops: s?.pending ?? 0,
    products: p?.n ?? 0,
    orders30d: o?.n ?? 0,
    revenue30d: o?.revenue ?? 0,
    openTradeIns: t?.n ?? 0,
  };
}

export async function adminListShops(db: Db, actor: Actor | null, raw: unknown = {}) {
  requireAdmin(actor);
  const q = AdminListQuery.parse(raw);
  const term = like(q.q);
  const status =
    q.status === "pending" || q.status === "active" || q.status === "suspended"
      ? q.status
      : undefined;
  return db.query.shops.findMany({
    where: and(
      status ? eq(shops.status, status) : undefined,
      term ? or(ilike(shops.name, term), ilike(shops.slug, term)) : undefined,
    ),
    with: { members: { with: { user: { columns: { id: true, name: true, email: true } } } } },
    orderBy: [
      sql`case ${shops.status} when 'pending' then 0 when 'active' then 1 else 2 end`,
      desc(shops.createdAt),
    ],
    limit: q.limit,
    offset: q.offset,
  });
}

/** Approving a shop makes its members sellers; suspending hides its products. */
export async function setShopStatus(db: Db, actor: Actor | null, shopId: string, raw: unknown) {
  const a = requireAdmin(actor);
  const { status } = ShopStatusInput.parse(raw);
  return db.transaction(async (tx) => {
    const [shop] = await tx.update(shops).set({ status }).where(eq(shops.id, shopId)).returning();
    if (!shop) throw new AppError("NOT_FOUND", "მაღაზია ვერ მოიძებნა");
    if (status === "active") {
      const members = await tx
        .select({ userId: shopMembers.userId })
        .from(shopMembers)
        .where(eq(shopMembers.shopId, shopId));
      if (members.length) {
        await tx
          .update(user)
          .set({ role: "seller" })
          .where(
            and(
              inArray(
                user.id,
                members.map((m) => m.userId),
              ),
              eq(user.role, "customer"),
            ),
          );
      }
    }
    await audit(tx, a.userId, "shop.status", "shop", shopId, { status });
    return shop;
  });
}

export async function adminListUsers(db: Db, actor: Actor | null, raw: unknown = {}) {
  requireAdmin(actor);
  const q = AdminListQuery.parse(raw);
  const term = like(q.q);
  const role =
    q.status === "customer" || q.status === "seller" || q.status === "admin" ? q.status : undefined;
  return db
    .select({
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role,
      banned: user.banned,
      createdAt: user.createdAt,
      orders: sql<number>`(select count(*) from "orders" o where o."user_id" = "user"."id")`.mapWith(Number),
    })
    .from(user)
    .where(
      and(
        role ? eq(user.role, role) : undefined,
        term ? or(ilike(user.name, term), ilike(user.email, term)) : undefined,
      ),
    )
    .orderBy(desc(user.createdAt))
    .limit(q.limit)
    .offset(q.offset);
}

export async function setUserRole(db: Db, actor: Actor | null, userId: string, raw: unknown) {
  const a = requireAdmin(actor);
  const { role } = RoleInput.parse(raw);
  if (userId === a.userId && role !== "admin")
    throw new AppError("VALIDATION", "საკუთარ თავს ადმინის როლს ვერ ჩამოართმევ");
  const [u] = await db
    .update(user)
    .set({ role })
    .where(eq(user.id, userId))
    .returning({ id: user.id, role: user.role });
  if (!u) throw new AppError("NOT_FOUND", "მომხმარებელი ვერ მოიძებნა");
  await audit(db, a.userId, "user.role", "user", userId, { role });
  return u;
}

/** Banning also ends every active session of that user. */
export async function setUserBanned(db: Db, actor: Actor | null, userId: string, raw: unknown) {
  const a = requireAdmin(actor);
  const { banned } = BanInput.parse(raw);
  if (userId === a.userId) throw new AppError("VALIDATION", "საკუთარ თავს ვერ დაბლოკავ");
  return db.transaction(async (tx) => {
    const [u] = await tx
      .update(user)
      .set({ banned })
      .where(eq(user.id, userId))
      .returning({ id: user.id, banned: user.banned });
    if (!u) throw new AppError("NOT_FOUND", "მომხმარებელი ვერ მოიძებნა");
    if (banned) await tx.delete(schema.session).where(eq(schema.session.userId, userId));
    await audit(tx, a.userId, banned ? "user.banned" : "user.unbanned", "user", userId);
    return u;
  });
}

export async function adminListProducts(db: Db, actor: Actor | null, raw: unknown = {}) {
  requireAdmin(actor);
  const q = AdminListQuery.parse(raw);
  const term = like(q.q);
  return db.query.products.findMany({
    where: term ? or(ilike(products.name, term), ilike(products.slug, term)) : undefined,
    with: {
      shop: { columns: { name: true, status: true } },
      variants: { columns: { stock: true } },
    },
    orderBy: desc(products.createdAt),
    limit: q.limit,
    offset: q.offset,
  });
}

export async function setProductPublished(
  db: Db,
  actor: Actor | null,
  productId: string,
  published: boolean,
) {
  const a = requireAdmin(actor);
  const [p] = await db
    .update(products)
    .set({ published })
    .where(eq(products.id, productId))
    .returning({ id: products.id, published: products.published });
  if (!p) throw new AppError("NOT_FOUND", "პროდუქტი ვერ მოიძებნა");
  await audit(
    db,
    a.userId,
    published ? "product.published" : "product.hidden",
    "product",
    productId,
  );
  return p;
}

export async function adminListOrders(db: Db, actor: Actor | null, raw: unknown = {}) {
  requireAdmin(actor);
  const q = AdminListQuery.parse(raw);
  const term = like(q.q);
  const statuses = [
    "pending",
    "paid",
    "packing",
    "out_for_delivery",
    "delivered",
    "returned",
    "cancelled",
  ] as const;
  const status = statuses.find((s) => s === q.status);
  return db.query.orders.findMany({
    where: and(
      status ? eq(orders.status, status) : undefined,
      term
        ? or(
            ilike(orders.customerName, term),
            ilike(orders.phone, term),
            sql`${orders.number}::text = ${q.q}`,
          )
        : undefined,
    ),
    with: {
      shopOrders: { with: { shop: { columns: { name: true } } } },
      payments: { columns: { status: true, provider: true } },
    },
    orderBy: desc(orders.createdAt),
    limit: q.limit,
    offset: q.offset,
  });
}

export async function adminListTradeIns(db: Db, actor: Actor | null) {
  requireAdmin(actor);
  return db.query.tradeIns.findMany({
    with: { deviceModel: { columns: { name: true } }, order: { columns: { number: true } } },
    orderBy: desc(tradeIns.createdAt),
    limit: 100,
  });
}

export async function createDeviceModel(db: Db, actor: Actor | null, raw: unknown) {
  const a = requireAdmin(actor);
  const input = DeviceModelInput.parse(raw);
  if (await db.query.deviceModels.findFirst({ where: eq(deviceModels.slug, input.slug) })) {
    throw new AppError("CONFLICT", "ეს მოდელი უკვე არსებობს");
  }
  const [m] = await db.insert(deviceModels).values(input).returning();
  await audit(db, a.userId, "device_model.created", "device_model", m?.id ?? "", input);
  return m;
}

export async function updateDeviceModel(
  db: Db,
  actor: Actor | null,
  id: string,
  tradeInBase: number,
) {
  const a = requireAdmin(actor);
  const { tradeInBase: value } = DeviceModelInput.pick({ tradeInBase: true }).parse({
    tradeInBase,
  });
  const [m] = await db
    .update(deviceModels)
    .set({ tradeInBase: value })
    .where(eq(deviceModels.id, id))
    .returning();
  if (!m) throw new AppError("NOT_FOUND", "მოდელი ვერ მოიძებნა");
  await audit(db, a.userId, "device_model.updated", "device_model", id, { tradeInBase: value });
  return m;
}
