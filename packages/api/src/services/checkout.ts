import { type CartLine, estimateTradeIn, summarizeCart } from "@kokrochina/core";
import { asc, type Db, eq, inArray, schema } from "@kokrochina/db";
import type { Actor } from "../actor";
import { audit } from "../audit";
import { AppError } from "../errors";
import { CheckoutInput } from "../schemas";

const { orders, shopOrders, orderItems, variants, products, deviceModels, tradeIns } = schema;

export type PlacedOrder = { id: string; number: number | null; total: number; created: boolean };

/**
 * Turns a cart into one order (one payment, one courier) split into per-shop orders.
 * Everything happens in one transaction with the variant rows locked, so two shoppers
 * can never buy the last phone twice. Prices always come from the database.
 */
export async function placeOrder(
  db: Db,
  actor: Actor | null,
  raw: CheckoutInput,
): Promise<PlacedOrder> {
  const input = CheckoutInput.parse(raw);

  const existing = await findByKey(db, input.idempotencyKey);
  if (existing) return { ...existing, created: false };

  // Merge duplicate lines.
  const qty = new Map<string, number>();
  for (const i of input.items)
    qty.set(i.variantId, Math.min(10, (qty.get(i.variantId) ?? 0) + i.quantity));
  const ids = [...qty.keys()].sort();

  try {
    return await db.transaction(async (tx) => {
      const rows = await tx
        .select({ v: variants, p: products })
        .from(variants)
        .innerJoin(products, eq(products.id, variants.productId))
        .where(inArray(variants.id, ids))
        .orderBy(asc(variants.id))
        .for("update", { of: variants });

      if (rows.length !== ids.length)
        throw new AppError("NOT_FOUND", "კალათის ზოგიერთი ნივთი აღარ არსებობს");
      const shopNames = new Map(
        (
          await tx.query.shops.findMany({
            where: inArray(schema.shops.id, [...new Set(rows.map((r) => r.p.shopId))]),
          })
        ).map((s) => [s.id, s.name]),
      );

      const lines: CartLine[] = [];
      const short: string[] = [];
      for (const { v, p } of rows) {
        const q = qty.get(v.id) ?? 0;
        if (!p.published) throw new AppError("NOT_FOUND", `${p.name} აღარ იყიდება`);
        if (v.stock < q) short.push(`${p.name} (${v.label})`);
        lines.push({
          variantId: v.id,
          productName: p.name,
          shopId: p.shopId,
          shopName: shopNames.get(p.shopId) ?? "",
          label: v.label,
          unitPrice: p.price + v.priceDelta,
          quantity: q,
        });
      }
      if (short.length)
        throw new AppError("OUT_OF_STOCK", `მარაგში აღარ არის: ${short.join(", ")}`, short);

      // Trade-in only together with a phone; the phone's shop takes the old one.
      let trade: { modelId: string; value: number; shopId: string } | null = null;
      if (input.tradeIn) {
        const phone = rows.find((r) => r.p.deviceModelId);
        if (!phone)
          throw new AppError("VALIDATION", "ჩაბარება შესაძლებელია მხოლოდ ახალი ტელეფონის ყიდვისას");
        const model = await tx.query.deviceModels.findFirst({
          where: eq(deviceModels.slug, input.tradeIn.model),
        });
        if (!model || model.tradeInBase <= 0)
          throw new AppError("VALIDATION", "ეს მოდელი ჩასაბარებლად არ მიიღება");
        trade = {
          modelId: model.id,
          value: estimateTradeIn(model.tradeInBase, input.tradeIn.storage, input.tradeIn.condition),
          shopId: phone.p.shopId,
        };
      }

      for (const { v } of rows) {
        await tx
          .update(variants)
          .set({ stock: v.stock - (qty.get(v.id) ?? 0) })
          .where(eq(variants.id, v.id));
      }

      const summary = summarizeCart(lines, trade?.value ?? 0);
      const [order] = await tx
        .insert(orders)
        .values({
          userId: actor?.userId ?? null,
          idempotencyKey: input.idempotencyKey,
          status: "pending",
          paymentMethod: input.paymentMethod,
          customerName: input.customerName,
          phone: input.phone,
          address: input.address,
          subtotal: summary.subtotal,
          delivery: summary.delivery,
          tradeInCredit: summary.tradeInCredit,
          total: summary.total,
        })
        .returning();
      if (!order) throw new Error("order insert failed");

      for (const g of summary.groups) {
        const [so] = await tx
          .insert(shopOrders)
          .values({ orderId: order.id, shopId: g.shopId, subtotal: g.subtotal })
          .returning({ id: shopOrders.id });
        if (!so) throw new Error("shop order insert failed");
        await tx.insert(orderItems).values(
          g.lines.map((l) => ({
            shopOrderId: so.id,
            variantId: l.variantId,
            productName: l.productName,
            label: l.label,
            unitPrice: l.unitPrice,
            quantity: l.quantity,
          })),
        );
      }

      if (trade && input.tradeIn) {
        await tx.insert(tradeIns).values({
          orderId: order.id,
          shopId: trade.shopId,
          deviceModelId: trade.modelId,
          storage: input.tradeIn.storage,
          condition: input.tradeIn.condition,
          quotedValue: summary.tradeInCredit,
          status: "scheduled",
        });
      }

      await audit(tx, actor?.userId ?? null, "order.placed", "order", order.id, {
        total: order.total,
        shops: summary.groups.length,
      });
      return { id: order.id, number: order.number, total: order.total, created: true };
    });
  } catch (err) {
    // A concurrent request with the same key won the race: return its order.
    if (isUniqueViolation(err)) {
      const again = await findByKey(db, input.idempotencyKey);
      if (again) return { ...again, created: false };
    }
    throw err;
  }
}

async function findByKey(db: Db, key: string) {
  const row = await db.query.orders.findFirst({ where: eq(orders.idempotencyKey, key) });
  return row ? { id: row.id, number: row.number, total: row.total } : null;
}

function isUniqueViolation(err: unknown): boolean {
  const e = err as { code?: string; cause?: { code?: string } };
  return e?.code === "23505" || e?.cause?.code === "23505";
}
