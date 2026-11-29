import "server-only";
import { and, count, desc, eq, getDb, gte, notInArray, schema, sql, sum } from "@kokrochina/db";

const { orders, orderItems, tradeIns, deviceModels } = schema;

/** Store figures for the admin overview: the last 14 days of sales, top products, trade-ins. */
export async function getDashboard() {
  const db = getDb();
  const since = new Date(Date.now() - 14 * 86_400_000);
  const recentSales = and(
    gte(orders.createdAt, since),
    notInArray(orders.status, ["pending", "cancelled"]),
  );

  const [kpi] = await db
    .select({ revenue: sum(orders.total).mapWith(Number), orders: count() })
    .from(orders)
    .where(recentSales);

  const daily = await db
    .select({
      day: sql<string>`to_char(date_trunc('day', ${orders.createdAt}), 'MM-DD')`.as("day"),
      revenue: sum(orders.total).mapWith(Number),
    })
    .from(orders)
    .where(recentSales)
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
    .innerJoin(orders, eq(orderItems.orderId, orders.id))
    .where(recentSales)
    .groupBy(orderItems.productName)
    .orderBy(desc(sql`2`))
    .limit(5);

  const recent = await db
    .select({
      id: orders.id,
      number: orders.number,
      status: orders.status,
      total: orders.total,
      item: sql<string>`(select min(oi."product_name") from "order_items" oi where oi."order_id" = "orders"."id")`,
    })
    .from(orders)
    .orderBy(desc(orders.createdAt))
    .limit(6);

  const [ti] = await db
    .select({ count: count(), value: sum(tradeIns.quotedValue).mapWith(Number) })
    .from(tradeIns)
    .where(gte(tradeIns.createdAt, since));

  const recentTradeIns = await db
    .select({
      id: tradeIns.id,
      model: deviceModels.name,
      storage: tradeIns.storage,
      status: tradeIns.status,
      value: tradeIns.quotedValue,
    })
    .from(tradeIns)
    .innerJoin(deviceModels, eq(deviceModels.id, tradeIns.deviceModelId))
    .orderBy(desc(tradeIns.createdAt))
    .limit(5);

  const [ret] = await db
    .select({
      items: count(),
      returned: sql<number>`sum(case when ${orderItems.returned} then 1 else 0 end)`.mapWith(
        Number,
      ),
    })
    .from(orderItems)
    .innerJoin(orders, eq(orderItems.orderId, orders.id))
    .where(recentSales);

  return {
    revenue: kpi?.revenue ?? 0,
    orders: kpi?.orders ?? 0,
    tradeIns: ti?.count ?? 0,
    tradeInValue: ti?.value ?? 0,
    returnRate: ret?.items ? (ret.returned ?? 0) / ret.items : 0,
    daily,
    top,
    recent,
    recentTradeIns,
  };
}
