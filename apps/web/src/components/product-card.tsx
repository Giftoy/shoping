import { formatGel } from "@molo/core";
import { Garment } from "@molo/ui";
import Link from "next/link";
import { type FitProfile, fitFor } from "@/lib/fit";
import type { ProductWithShop } from "@/lib/queries";

export function ProductCard({
  product,
  profile,
}: {
  product: ProductWithShop;
  profile: FitProfile;
}) {
  const fit = fitFor(profile, product.sizeChart);
  const href = `/product/${product.slug}` as const;
  return (
    <div>
      <Link href={href} className="relative block aspect-[4/5] overflow-hidden rounded-2xl">
        <Garment kind={product.garment} color={product.color} />
        {fit && (
          <span className="absolute top-2.5 left-2.5 rounded-full bg-sun px-2.5 py-0.5 text-xs font-bold text-[#1d0f15]">
            {fit.size} · {fit.score}% მოგერგება
          </span>
        )}
      </Link>
      <Link href={href} className="block px-0.5 pt-2.5">
        <small className="block text-[13px] text-muted">{product.shop.name}</small>
        <span className="mt-0.5 mb-1 block leading-tight font-medium">{product.name}</span>
        <span
          className={`font-display text-[15px] font-semibold whitespace-nowrap ${product.compareAtPrice ? "text-brand" : ""}`}
        >
          {formatGel(product.price)}
          {product.compareAtPrice && (
            <s className="ml-1.5 text-[13px] font-normal text-muted">
              {formatGel(product.compareAtPrice)}
            </s>
          )}
        </span>
      </Link>
    </div>
  );
}

export function ProductGrid({ children, cols = 4 }: { children: React.ReactNode; cols?: 3 | 4 }) {
  return (
    <div
      className={`grid grid-cols-2 gap-3 sm:gap-[18px] ${cols === 4 ? "md:grid-cols-3 lg:grid-cols-4" : "md:grid-cols-3"}`}
    >
      {children}
    </div>
  );
}
