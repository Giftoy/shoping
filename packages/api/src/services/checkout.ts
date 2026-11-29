import { type CartLine, estimateTradeIn, summarizeCart } from "@kokrochina/core";
import { asc, type Db, eq, inArray, schema } from "@kokrochina/db";
import type { Actor } from "../actor";
import { audit } from "../audit";
import { AppError } from "../errors";
import { CheckoutInput } from "../schemas";
import { getShopSettings } from "./content";

const { orders, orderItems, variants, products, deviceModels, tradeIns } = schema;

export type PlacedOrder = { id: string; number: number | null; total: number; created: boolean };

/**
 * Turns a cart into one order. Everything happens in one transaction with the variant rows locked, so two shoppers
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

  const shop = await getShopSettings(db);
  const pickup = input.fulfillment === "pickup";
  if (pickup && !shop.pickupEnabled)
    throw new AppError("VALIDATION", "მაღაზიიდან გატანა ახლა არ არის ხელმისაწვდომი");
  if (input.paymentMethod === "transfer" && !shop.transferEnabled)
    throw new AppError("VALIDATION", "საბანკო გადარიცხვა ახლა არ არის ხელმისაწვდომი");
  if (input.paymentMethod === "installment" && !shop.installmentEnabled)
    throw new AppError("VALIDATION", "განვადება ახლა არ არის ხელმისაწვდომი");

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

      const lines: CartLine[] = [];
      const short: string[] = [];
      for (const { v, p } of rows) {
        const q = qty.get(v.id) ?? 0;
        if (!p.published) throw new AppError("NOT_FOUND", `${p.name} აღარ იყიდება`);
        if (v.stock < q) short.push(`${p.name} (${v.label})`);
        lines.push({
          variantId: v.id,
          productName: p.name,
          label: v.label,
          unitPrice: p.price + v.priceDelta,
          quantity: q,
        });
      }
      if (short.length)
        throw new AppError("OUT_OF_STOCK", `მარაგში აღარ არის: ${short.join(", ")}`, short);

      // Trade-in only together with a phone.
      let trade: { modelId: string; value: number } | null = null;
      if (input.tradeIn) {
        if (!rows.some((r) => r.p.deviceModelId))
          throw new AppError("VALIDATION", "ჩაბარება შესაძლებელია მხოლოდ ახალი ტელეფონის ყიდვისას");
        const model = await tx.query.deviceModels.findFirst({
          where: eq(deviceModels.slug, input.tradeIn.model),
        });
        if (!model || model.tradeInBase <= 0)
          throw new AppError("VALIDATION", "ეს მოდელი ჩასაბარებლად არ მიიღება");
        trade = {
          modelId: model.id,
          value: estimateTradeIn(model.tradeInBase, input.tradeIn.storage, input.tradeIn.condition),
        };
      }

      for (const { v } of rows) {
        await tx
          .update(variants)
          .set({ stock: v.stock - (qty.get(v.id) ?? 0) })
          .where(eq(variants.id, v.id));
      }

      const summary = summarizeCart(lines, trade?.value ?? 0, {
        fee: shop.deliveryFee,
        freeFrom: shop.freeDeliveryFrom,
        pickup,
      });
      const [order] = await tx
        .insert(orders)
        .values({
          userId: actor?.userId ?? null,
          idempotencyKey: input.idempotencyKey,
          status: "pending",
          paymentMethod: input.paymentMethod,
          fulfillment: input.fulfillment,
          customerName: input.customerName,
          phone: input.phone,
          address: pickup ? `გატანა: ${shop.pickupAddress}` : (input.address ?? null),
          subtotal: summary.subtotal,
          delivery: summary.delivery,
          tradeInCredit: summary.tradeInCredit,
          total: summary.total,
        })
        .returning();
      if (!order) throw new Error("order insert failed");

      await tx.insert(orderItems).values(
        summary.lines.map((l) => ({
          orderId: order.id,
          variantId: l.variantId,
          productName: l.productName,
          label: l.label,
          unitPrice: l.unitPrice,
          quantity: l.quantity,
        })),
      );

      if (trade && input.tradeIn) {
        await tx.insert(tradeIns).values({
          orderId: order.id,
          deviceModelId: trade.modelId,
          storage: input.tradeIn.storage,
          condition: input.tradeIn.condition,
          quotedValue: summary.tradeInCredit,
          status: "scheduled",
        });
      }

      await audit(tx, actor?.userId ?? null, "order.placed", "order", order.id, {
        total: order.total,
        items: summary.itemCount,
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
