"use server";
import { recordStoreSale, type StoreSaleInput, toAppError } from "@kokrochina/api";
import { getDb } from "@kokrochina/db";
import { revalidatePath } from "next/cache";
import { getActor } from "./actor";

export type SaleResult =
  | { ok: true; number: number | null; total: number; label?: string }
  | { ok: false; error: string };

/** Register "sell" button. */
export async function storeSaleAction(input: StoreSaleInput): Promise<SaleResult> {
  try {
    const sale = await recordStoreSale(getDb(), await getActor(), input);
    revalidatePath("/admin", "layout");
    revalidatePath("/", "layout");
    return { ok: true, number: sale.number, total: sale.total };
  } catch (err) {
    const e = toAppError(err);
    if (!e) throw err;
    return { ok: false, error: e.message };
  }
}
