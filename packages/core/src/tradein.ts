import type { Tetri } from "./money";

/**
 * Trade-in estimate. The shop confirms the final price when the courier inspects the phone.
 */
export const CONDITIONS = {
  perfect: { label: "იდეალური", factor: 1 },
  good: { label: "კარგი", factor: 0.85 },
  scratched: { label: "ნაკაწრებით", factor: 0.6 },
} as const;
export type Condition = keyof typeof CONDITIONS;

export const STORAGE_BONUS = { 128: 0, 256: 6000, 512: 14000 } as const satisfies Record<
  number,
  Tetri
>;
export type Storage = keyof typeof STORAGE_BONUS;

export function estimateTradeIn(base: Tetri, storage: Storage, condition: Condition): Tetri {
  const raw = (base + STORAGE_BONUS[storage]) * CONDITIONS[condition].factor;
  return Math.round(raw / 500) * 500; // round to 5 ₾
}

export const isCondition = (v: unknown): v is Condition => typeof v === "string" && v in CONDITIONS;
export const isStorage = (v: unknown): v is Storage => Number(v) in STORAGE_BONUS;
