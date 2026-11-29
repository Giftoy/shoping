import "server-only";
import { and, count, desc, eq, getDb, gte, schema, sql, sum } from "@molo/db";

const { shopOrders, orderItems, shopMembers, orders } = schema;

export async function getSellerShop(userId: string) {
  const m = await getDb().query.shopMembers.findFirst({
    where: eq(shopMembers.userId, userId),
    with: { shop: true },
  });
  return m?.shop ?? null;
}

export async function getDashboard(shopId: string) {
  const db = getDb();
  const since = new Date(Date.now() - 14 * 86_400_000);
  const inShop = and(eq(shopOrders.shopId, shopId), gte(shopOrders.createdAt, since));

  const [kpi] = await db
    .select({ revenue: sum(shopOrders.subtotal).mapWith(Number), orders: count() })
    .from(shopOrders)
    .where(inShop);

  const daily = await db
    .select({
      day: sql<string>`to_char(date_trunc('day', ${shopOrders.createdAt}), 'MM-DD')`.as("day"),
      revenue: sum(shopOrders.subtotal).mapWith(Number),
    })
    .from(shopOrders)
    .where(inShop)
    .groupBy(sql`day`)
    .orderBy(sql`day`);

  const top = await db
    .select({
      name: orderItems.productName,
      units: sum(orderItems.quantity).mapWith(Number),
      returned: sql<number>`sum(case when ${orderItems.returned} then 1 else 0 end)`.mapWith(
        Number,
      ),
    })
    .from(orderItems)
    .innerJoin(shopOrders, eq(orderItems.shopOrderId, shopOrders.id))
    .where(inShop)
    .groupBy(orderItems.productName)
    .orderBy(desc(sql`2`))
    .limit(5);

  const recent = await db
    .select({
      number: orders.number,
      status: shopOrders.status,
      subtotal: shopOrders.subtotal,
      item: sql<string>`min(${orderItems.productName})`,
    })
    .from(shopOrders)
    .innerJoin(orders, eq(orders.id, shopOrders.orderId))
    .innerJoin(orderItems, eq(orderItems.shopOrderId, shopOrders.id))
    .where(eq(shopOrders.shopId, shopId))
    .groupBy(orders.number, shopOrders.status, shopOrders.subtotal, shopOrders.createdAt)
    .orderBy(desc(shopOrders.createdAt))
    .limit(6);

  return { revenue: kpi?.revenue ?? 0, orders: kpi?.orders ?? 0, daily, top, recent };
}
