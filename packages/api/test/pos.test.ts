import {
  type Actor,
  listRegisterItems,
  recordStoreSale,
  registerDay,
  tbilisiToday,
} from "@kokrochina/api";
import { schema } from "@kokrochina/db";
import { beforeEach, describe, expect, it } from "vitest";
import { admin, customer, db, hasDb, reseed, stockOf, variant } from "./helpers";

const key = () => `pos-${Math.random().toString(36).slice(2)}-${Date.now()}`;

async function staffWith(id: string, permissions: ("sales" | "orders")[]): Promise<Actor> {
  await db
    .insert(schema.user)
    .values({ id, name: `გამყიდველი ${id}`, email: `${id}@test.ge`, role: "staff", permissions });
  return { userId: id, role: "staff", permissions };
}

describe.skipIf(!hasDb)("store register", () => {
  beforeEach(reseed);

  it("sells in store: stock down, order complete with payment and seller", async () => {
    const seller = await staffWith("pos-seller", ["sales"]);
    const glass = await variant("glass-iphone-17-pro");
    const charger = await variant("charger-45w");
    const before = [await stockOf(glass.id), await stockOf(charger.id)];

    const sale = await recordStoreSale(db, seller, {
      items: [
        { variantId: glass.id, quantity: 2 },
        { variantId: charger.id, quantity: 1 },
      ],
      payment: "tbc",
      discount: 800,
      idempotencyKey: key(),
    });
    expect(sale.created).toBe(true);
    expect(sale.total).toBe(2 * 3900 + 7900 - 800);
    expect(await stockOf(glass.id)).toBe((before[0] ?? 0) - 2);
    expect(await stockOf(charger.id)).toBe((before[1] ?? 0) - 1);

    const day = await registerDay(db, seller, tbilisiToday());
    expect(day.totals.tbc).toBe(sale.total);
    expect(day.totals.cash).toBe(0);
    expect(day.sales[0]?.seller).toBe("გამყიდველი pos-seller");
    expect(day.sales[0]?.discount).toBe(800);
  });

  it("refuses more than is in stock and repeats nothing on a double tap", async () => {
    const glass = await variant("glass-iphone-17-pro");
    const stock = await stockOf(glass.id);
    await expect(
      recordStoreSale(db, admin, {
        items: [{ variantId: glass.id, quantity: stock + 1 }],
        payment: "cash",
        idempotencyKey: key(),
      }),
    ).rejects.toMatchObject({ code: "OUT_OF_STOCK" });

    const k = key();
    const input = {
      items: [{ variantId: glass.id, quantity: 1 }],
      payment: "cash" as const,
      idempotencyKey: k,
    };
    const a = await recordStoreSale(db, admin, input);
    const b = await recordStoreSale(db, admin, input);
    expect(b.created).toBe(false);
    expect(b.id).toBe(a.id);
    expect(await stockOf(glass.id)).toBe(stock - 1);
  });

  it("needs the sales area; staff see only their own sales", async () => {
    const other = await staffWith("pos-orders", ["orders"]);
    const glass = await variant("glass-iphone-17-pro");
    const sale = { items: [{ variantId: glass.id, quantity: 1 }], payment: "bog" as const };
    await expect(
      recordStoreSale(db, customer, { ...sale, idempotencyKey: key() }),
    ).rejects.toMatchObject({
      code: "FORBIDDEN",
    });
    await expect(listRegisterItems(db, other)).rejects.toMatchObject({ code: "FORBIDDEN" });

    const s1 = await staffWith("pos-1", ["sales"]);
    const s2 = await staffWith("pos-2", ["sales"]);
    await recordStoreSale(db, s1, { ...sale, idempotencyKey: key() });
    await recordStoreSale(db, s2, { ...sale, idempotencyKey: key() });
    expect((await registerDay(db, s1)).sales).toHaveLength(1);
    expect((await registerDay(db, admin)).totals.count).toBe(2);
    expect((await listRegisterItems(db, s1, "iPhone 17 Pro")).length).toBeGreaterThan(0);
  });
});
