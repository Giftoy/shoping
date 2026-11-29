import {
  and,
  asc,
  type Db,
  desc,
  eq,
  gt,
  gte,
  ilike,
  inArray,
  lt,
  notInArray,
  or,
  schema,
} from "@kokrochina/db";
import type { StorePayment } from "@kokrochina/db/schema";
import { type Actor, requireAdmin, requireAdminWrite } from "../actor";
import { audit } from "../audit";
import { AppError } from "../errors";
import { StoreSaleInput } from "../schemas";

const { orders, orderItems, variants, products, user } = schema;

/** The shop works on Tbilisi time (UTC+4, no daylight saving). */
const TBILISI_OFFSET_MS = 4 * 3_600_000;

/** Today's date in Tbilisi as YYYY-MM-DD. */
export function tbilisiToday(now = new Date()): string {
  return new Date(now.getTime() + TBILISI_OFFSET_MS).toISOString().slice(0, 10);
}

function dayRange(day: string): [Date, Date] {
  const start = new Date(`${day}T00:00:00.000Z`).getTime() - TBILISI_OFFSET_MS;
  if (Number.isNaN(start)) throw new AppError("VALIDATION", "თარიღი არასწორია");
  return [new Date(start), new Date(start + 86_400_000)];
}

export type RegisterItem = {
  variantId: string;
  productName: string;
  label: string;
  price: number;
  stock: number;
  art: string;
  color: string;
  category: string;
};

/** Variants in stock for the register, searched by name, brand or category. */
export async function listRegisterItems(
  db: Db,
  actor: Actor | null,
  q?: string,
): Promise<RegisterItem[]> {
  requireAdmin(actor, "sales");
  const term = q?.trim();
  const rows = await db
    .select({ v: variants, p: products })
    .from(variants)
    .innerJoin(products, eq(products.id, variants.productId))
    .where(
      and(
        gt(variants.stock, 0),
        term
          ? or(
              ilike(products.name, `%${term}%`),
              ilike(products.brand, `%${term}%`),
              ilike(products.category, `%${term}%`),
            )
          : undefined,
      ),
    )
    .orderBy(asc(products.category), asc(products.name), asc(variants.position))
    .limit(200);
  return rows.map(({ v, p }) => ({
    variantId: v.id,
    productName: p.name,
    label: v.label,
    price: p.price + v.priceDelta,
    stock: v.stock,
    art: p.art,
    color: p.color,
    category: p.category,
  }));
}

export type StoreSale = { id: string; number: number | null; total: number; created: boolean };

/**
 * Records a sale made in the shop: stock goes down at once and the order is complete
 * (status "delivered", fulfillment "store") with the register payment and the seller.
 */
export async function recordStoreSale(
  db: Db,
  actor: Actor | null,
  raw: StoreSaleInput,
): Promise<StoreSale> {
  const seller = requireAdminWrite(actor, "sales");
  const input = StoreSaleInput.parse(raw);

  const existing = await db.query.orders.findFirst({
    where: eq(orders.idempotencyKey, input.idempotencyKey),
  });
  if (existing)
    return { id: existing.id, number: existing.number, total: existing.total, created: false };

  const qty = new Map<string, number>();
  for (const i of input.items)
    qty.set(i.variantId, Math.min(50, (qty.get(i.variantId) ?? 0) + i.quantity));
  const ids = [...qty.keys()].sort();

  return db.transaction(async (tx) => {
    const rows = await tx
      .select({ v: variants, p: products })
      .from(variants)
      .innerJoin(products, eq(products.id, variants.productId))
      .where(inArray(variants.id, ids))
      .orderBy(asc(variants.id))
      .for("update", { of: variants });
    if (rows.length !== ids.length) throw new AppError("NOT_FOUND", "ზოგიერთი ნივთი აღარ არსებობს");

    const short = rows
      .filter(({ v }) => v.stock < (qty.get(v.id) ?? 0))
      .map(({ v, p }) => `${p.name} (${v.label}): მარაგში ${v.stock}`);
    if (short.length)
      throw new AppError("OUT_OF_STOCK", `მარაგი არ ჰყოფნის: ${short.join(", ")}`, short);

    const lines = rows.map(({ v, p }) => ({
      variantId: v.id,
      productName: p.name,
      label: v.label,
      unitPrice: p.price + v.priceDelta,
      quantity: qty.get(v.id) ?? 0,
    }));
    const subtotal = lines.reduce((s, l) => s + l.unitPrice * l.quantity, 0);
    if (input.discount > subtotal) throw new AppError("VALIDATION", "ფასდაკლება ჯამზე მეტია");

    for (const { v } of rows)
      await tx
        .update(variants)
        .set({ stock: v.stock - (qty.get(v.id) ?? 0) })
        .where(eq(variants.id, v.id));

    const [order] = await tx
      .insert(orders)
      .values({
        idempotencyKey: input.idempotencyKey,
        status: "delivered",
        fulfillment: "store",
        paymentMethod: input.payment === "cash" ? "cash" : "card",
        storePayment: input.payment,
        soldById: seller.userId,
        customerName: input.customerName || null,
        phone: input.phone ?? null,
        address: "მაღაზია",
        subtotal,
        delivery: 0,
        total: subtotal - input.discount,
      })
      .returning();
    if (!order) throw new Error("sale insert failed");
    await tx.insert(orderItems).values(lines.map((l) => ({ orderId: order.id, ...l })));
    await audit(tx, seller.userId, "sale.recorded", "order", order.id, {
      total: order.total,
      payment: input.payment,
    });
    return { id: order.id, number: order.number, total: order.total, created: true };
  });
}

export type RegisterDay = {
  day: string;
  totals: Record<StorePayment, number> & { all: number; count: number };
  sales: {
    id: string;
    number: number | null;
    createdAt: Date;
    total: number;
    discount: number;
    payment: StorePayment;
    seller: string | null;
    items: { productName: string; label: string; quantity: number }[];
  }[];
};

/**
 * One day at the register. The owner sees every seller; a staff member sees only
 * their own sales. Returned or cancelled sales are left out of the totals.
 */
export async function registerDay(
  db: Db,
  actor: Actor | null,
  day = tbilisiToday(),
): Promise<RegisterDay> {
  const a = requireAdmin(actor, "sales");
  const [from, to] = dayRange(day);
  const rows = await db.query.orders.findMany({
    where: and(
      eq(orders.fulfillment, "store"),
      gte(orders.createdAt, from),
      lt(orders.createdAt, to),
      notInArray(orders.status, ["returned", "cancelled"]),
      a.role === "admin" ? undefined : eq(orders.soldById, a.userId),
    ),
    with: { items: true },
    orderBy: desc(orders.createdAt),
  });
  const sellerIds = [...new Set(rows.flatMap((r) => (r.soldById ? [r.soldById] : [])))];
  const sellers = sellerIds.length
    ? await db
        .select({ id: user.id, name: user.name })
        .from(user)
        .where(inArray(user.id, sellerIds))
    : [];
  const totals = { cash: 0, tbc: 0, bog: 0, all: 0, count: rows.length };
  const sales = rows.map((r) => {
    const payment = r.storePayment ?? "cash";
    totals[payment] += r.total;
    totals.all += r.total;
    return {
      id: r.id,
      number: r.number,
      createdAt: r.createdAt,
      total: r.total,
      discount: r.subtotal - r.total,
      payment,
      seller: sellers.find((s) => s.id === r.soldById)?.name ?? null,
      items: r.items.map((i) => ({
        productName: i.productName,
        label: i.label,
        quantity: i.quantity,
      })),
    };
  });
  return { day, totals, sales };
}
