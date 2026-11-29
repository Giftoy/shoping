import { canTransition, restocks } from "@kokrochina/core";
import { and, type Db, desc, eq, inArray, schema, sql } from "@kokrochina/db";
import { type Actor, can, requireAdminWrite, requireUser } from "../actor";
import { audit } from "../audit";
import { AppError } from "../errors";
import { OrderStatusInput } from "../schemas";

const { orders, orderItems, variants } = schema;

const orderWith = {
  items: true,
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

/** One order, visible to its customer, to guests holding its id from their own checkout, and to admins. */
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
  if (isOwner || isGuest || can(actor, "orders")) return order;
  throw new AppError("NOT_FOUND", "შეკვეთა ვერ მოიძებნა");
}

/** The shop moves an order along. Cancelling or returning puts the stock back. */
export async function updateOrderStatus(
  db: Db,
  actor: Actor | null,
  orderId: string,
  raw: unknown,
) {
  const a = requireAdminWrite(actor, "orders");
  const { status } = OrderStatusInput.parse(raw);
  return db.transaction(async (tx) => {
    const [order] = await tx.select().from(orders).where(eq(orders.id, orderId)).for("update");
    if (!order) throw new AppError("NOT_FOUND", "შეკვეთა ვერ მოიძებნა");
    if (!canTransition(order.status, status)) {
      throw new AppError(
        "INVALID_TRANSITION",
        `სტატუსის შეცვლა ${order.status} → ${status} შეუძლებელია`,
      );
    }
    await tx.update(orders).set({ status }).where(eq(orders.id, order.id));

    if (restocks(status)) {
      const items = await tx.select().from(orderItems).where(eq(orderItems.orderId, order.id));
      for (const i of items) {
        await tx
          .update(variants)
          .set({ stock: sql`${variants.stock} + ${i.quantity}` })
          .where(eq(variants.id, i.variantId));
      }
      if (status === "returned") {
        await tx.update(orderItems).set({ returned: true }).where(eq(orderItems.orderId, order.id));
      }
    }

    await audit(tx, a.userId, "order.status", "order", order.id, {
      from: order.status,
      to: status,
    });
    return { id: order.id, status };
  });
}

/** Mark a pending order as paid (called by the payment webhook). */
export async function markOrderPaid(
  tx: Parameters<Parameters<Db["transaction"]>[0]>[0],
  orderId: string,
) {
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
