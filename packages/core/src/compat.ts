/**
 * "ჩემი ტელეფონი" — accessory compatibility.
 * Each accessory lists the device model slugs it fits, or "*" when it is universal
 * (USB-C chargers, power banks, Bluetooth earbuds). Phones themselves have no list.
 */
export const UNIVERSAL = "*";

export type Compat = "fits" | "universal" | "no" | "unknown";

export function compatibility(
  fits: readonly string[] | null | undefined,
  device?: string | null,
): Compat {
  if (!fits || fits.length === 0) return "unknown";
  if (fits.includes(UNIVERSAL)) return "universal";
  if (!device) return "unknown";
  return fits.includes(device) ? "fits" : "no";
}

export const isCompatible = (c: Compat) => c === "fits" || c === "universal";
