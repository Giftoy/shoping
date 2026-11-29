import "server-only";
import type { ComparePhone } from "@/components/compare-table";
import type { ProductFull } from "./queries";

export function toComparePhones(products: ProductFull[]): ComparePhone[] {
  return products.flatMap((p) => {
    if (!p.specs || !p.deviceModelId) return [];
    const def = p.variants.find((v) => v.priceDelta === 0) ?? p.variants[0];
    return [
      {
        id: p.id,
        slug: p.slug,
        name: p.name,
        price: p.price + (def?.priceDelta ?? 0),
        art: p.art,
        color: p.color,
        used: p.condition === "used",
        battery: p.batteryHealth,
        storage: def?.label ?? "",
        specs: p.specs,
      },
    ];
  });
}
