import {
  aggregateStatus,
  canTransition,
  type OrderStatus,
  restocks,
  SELLER_SETTABLE,
} from "@kokrochina/core";
import { and, type Db, desc, eq, inArray, schema, sql } from "@kokrochina/db";
import { type Actor, requireShop, requireUser } from "../actor";
import { audit } from "../audit";
import { AppError } from "../errors";
import { ShopOrderStatusInput } from "../schemas";

const { orders, shopOrders, orderItems, variants } = schema;

const orderWith = {
  shopOrders: { with: { shop: true, items: true } },
  payments: true,
  tradeIns: { with: { deviceModel: true } },
} as const;

/** The customer's own orders. */
export async function listMyOrders(db: Db, actor: Actor | null) {
  const a = requireUser(actor);
  return db.query.orders.findMany({
    where: eq(orders.userId, a.userId),
    orderBy: desc(orders.createdAt),
    with: orderWith,
    limit: 50,
  });
}

/**
 * One order, visible to its customer, to guests holding its id from their own checkout,
 * to admins, and to sellers (who only see their shop's part).
 */
export async function getOrder(
  db: Db,
  actor: Actor | null,
  id: string,
  opts: { guestOrderIds?: string[] } = {},
) {
  const order = await db.query.orders.findFirst({ where: eq(orders.id, id), with: orderWith });
  if (!order) throw new AppError("NOT_FOUND", "შეკვეთა ვერ მოიძებნა");
  const isOwner = actor && order.userId === actor.userId;
  const isGuest = !order.userId && opts.guestOrderIds?.includes(order.id);
  if (isOwner || isGuest || actor?.role === "admin") return order;
  const mine = actor ? order.shopOrders.filter((so) => actor.shopIds.includes(so.shopId)) : [];
  if (mine.length) return { ...order, shopOrders: mine, customerView: false as const };
  throw new AppError("NOT_FOUND", "შეკვეთა ვერ მოიძებნა");
}

export async function listShopOrders(
  db: Db,
  actor: Actor | null,
  shopId: string,
  status?: OrderStatus,
) {
  requireShop(actor, shopId);
  return db.query.shopOrders.findMany({
    where: and(eq(shopOrders.shopId, shopId), status ? eq(shopOrders.status, status) : undefined),
    orderBy: desc(shopOrders.createdAt),
    with: {
      items: true,
      order: { columns: { number: true, customerName: true, phone: true, address: true } },
    },
    limit: 100,
  });
}

/**
 * Seller moves their part of an order along. Cancelling or returning puts stock back.
 * The parent order's status follows the least advanced shop order.
 */
export async function updateShopOrderStatus(
  db: Db,
  actor: Actor | null,
  shopOrderId: string,
  raw: unknown,
) {
  const { status } = ShopOrderStatusInput.parse(raw);
  return db.transaction(async (tx) => {
    const [so] = await tx
      .select()
      .from(shopOrders)
      .where(eq(shopOrders.id, shopOrderId))
      .for("update");
    if (!so) throw new AppError("NOT_FOUND", "შეკვეთა ვერ მოიძებნა");
    const a = requireShop(actor, so.shopId);
    if (a.role !== "admin" && !SELLER_SETTABLE.includes(status)) {
      throw new AppError("FORBIDDEN", "ამ სტატუსს გამყიდველი ვერ დააყენებს");
    }
    if (!canTransition(so.status, status)) {
      throw new AppError(
        "INVALID_TRANSITION",
        `სტატუსის შეცვლა ${so.status} → ${status} შეუძლებელია`,
      );
    }

    await tx.update(shopOrders).set({ status }).where(eq(shopOrders.id, so.id));

    if (restocks(status)) {
      const items = await tx.select().from(orderItems).where(eq(orderItems.shopOrderId, so.id));
      for (const i of items) {
        await tx
          .update(variants)
          .set({ stock: sql`${variants.stock} + ${i.quantity}` })
          .where(eq(variants.id, i.variantId));
      }
      if (status === "returned") {
        await tx
          .update(orderItems)
          .set({ returned: true })
          .where(eq(orderItems.shopOrderId, so.id));
      }
    }

    const siblings = await tx
      .select({ status: shopOrders.status })
      .from(shopOrders)
      .where(eq(shopOrders.orderId, so.orderId));
    await tx
      .update(orders)
      .set({ status: aggregateStatus(siblings.map((s) => s.status)) })
      .where(eq(orders.id, so.orderId));

    await audit(tx, a.userId, "shop_order.status", "shop_order", so.id, {
      from: so.status,
      to: status,
    });
    return { id: so.id, status };
  });
}

/** Mark every pending shop order of an order as paid (called by the payment webhook). */
export async function markOrderPaid(
  tx: Parameters<Parameters<Db["transaction"]>[0]>[0],
  orderId: string,
) {
  await tx
    .update(shopOrders)
    .set({ status: "paid" })
    .where(and(eq(shopOrders.orderId, orderId), eq(shopOrders.status, "pending")));
  await tx
    .update(orders)
    .set({ status: "paid" })
    .where(and(eq(orders.id, orderId), eq(orders.status, "pending")));
}

export async function ordersByIds(db: Db, ids: string[]) {
  if (!ids.length) return [];
  return db.query.orders.findMany({
    where: inArray(orders.id, ids),
    orderBy: desc(orders.createdAt),
  });
}
