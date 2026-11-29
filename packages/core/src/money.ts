/** All money is stored as integer tetri (1 ₾ = 100 tetri) to avoid float errors. */
export type Tetri = number;

export const lari = (amount: number): Tetri => Math.round(amount * 100);

export function formatGel(tetri: Tetri): string {
  const value = tetri / 100;
  const digits = Number.isInteger(value) ? 0 : 2;
  return `${value.toLocaleString("ka-GE", { minimumFractionDigits: digits, maximumFractionDigits: digits })} ₾`;
}
