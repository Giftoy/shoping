/** All money is stored as integer tetri (1 ₾ = 100 tetri) to avoid float errors. */
export type Tetri = number;

export const lari = (amount: number): Tetri => Math.round(amount * 100);

/** "2 899 ₾", "35,50 ₾" — Georgian style: space thousands, comma decimals. */
export function formatGel(tetri: Tetri): string {
  const negative = tetri < 0;
  const abs = Math.abs(Math.round(tetri));
  const whole = Math.floor(abs / 100)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  const cents = abs % 100;
  return `${negative ? "−" : ""}${whole}${cents ? `,${String(cents).padStart(2, "0")}` : ""} ₾`;
}
