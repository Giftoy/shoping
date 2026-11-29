import { compatibility, formatGel } from "@kokrochina/core";
import Link from "@/components/link";
import { ProductVisual } from "@/components/product-visual";
import { FavButton, QuickAddButton } from "@/components/shop-buttons";
import { readFavorites } from "@/lib/cart";
import type { MyDevice } from "@/lib/device";
import { displayPrice, type ProductFull } from "@/lib/queries";

function Fit({ product, device }: { product: ProductFull; device: MyDevice | null }) {
  const base =
    "absolute inset-x-2 bottom-2 truncate rounded-full px-2.5 py-1 text-center text-xs font-bold";
  if (product.deviceModelId) return null;
  const c = compatibility(product.fits, device?.slug);
  if (c === "fits")
    return <span className={`${base} bg-ok text-white`}>✓ ერგება {device?.name}-ს</span>;
  if (c === "no")
    return <span className={`${base} bg-bg text-muted`}>არ ერგება {device?.name}-ს</span>;
  return null;
}

/** Shop card: photo, badges, favorite, price and a one-tap "add to cart". */
export async function ProductCard({
  product,
  device,
  compact = false,
  top: _top = false,
}: {
  product: ProductFull;
  device: MyDevice | null;
  compact?: boolean;
  /** Kept for callers; the clean card shows no extra badges. */
  top?: boolean;
}) {
  const favs = await readFavorites();
  const href = `/product/${product.slug}` as const;
  const price = displayPrice(product);
  const pct = product.compareAtPrice
    ? Math.round(100 - (product.price / product.compareAtPrice) * 100)
    : 0;
  const inStock = product.variants.some((v) => v.stock > 0);
  // Phones show their memory options; accessories need nothing more than the name.
  const sub = product.deviceModelId ? product.variants.map((v) => v.label).join(" / ") : "";

  return (
    <div className="group flex h-full flex-col rounded-[20px] bg-bg p-1.5 transition-shadow hover:shadow-[0_10px_30px_rgba(24,24,27,.08)] sm:p-2">
      <div className="relative">
        <Link
          href={href}
          className="relative block aspect-square overflow-hidden rounded-2xl bg-card"
        >
          <ProductVisual product={product} />
          <Fit product={product} device={device} />
        </Link>
        {product.condition === "used" && (
          <span className="absolute top-2 left-2 rounded-full bg-bg px-2 py-0.5 text-xs font-bold text-ink shadow-sm">
            მეორადი
          </span>
        )}
        <FavButton
          productId={product.id}
          on={favs.includes(product.id)}
          className="absolute top-2 right-2"
        />
      </div>
      <Link href={href} className="block flex-1 px-1 pt-2.5">
        <span className="line-clamp-2 leading-tight font-bold">{product.name}</span>
        {!compact && sub && (
          <small className="mt-0.5 block truncate text-[13px] text-muted">{sub}</small>
        )}
      </Link>
      <div className="mt-2 flex items-end justify-between gap-2 px-1">
        <Link href={href} className="min-w-0">
          {product.compareAtPrice && (
            <span className="flex items-baseline gap-1.5 text-[13px] leading-none">
              <s className="text-muted">{formatGel(product.compareAtPrice)}</s>
              {pct > 0 && <b className="text-sale">−{pct}%</b>}
            </span>
          )}
          <b
            className={`block font-sans text-[clamp(17px,1.9vw,21px)] font-extrabold whitespace-nowrap ${pct ? "text-sale" : ""}`}
          >
            {formatGel(price)}
          </b>
        </Link>
        {!compact &&
          (inStock ? (
            <QuickAddButton productId={product.id} icon />
          ) : (
            <span className="pb-2 text-[13px] font-bold text-muted">ამოიწურა</span>
          ))}
      </div>
    </div>
  );
}

export function ProductGrid({
  children,
  cols = 4,
}: {
  children: React.ReactNode;
  cols?: 3 | 4 | 5;
}) {
  const c = {
    3: "md:grid-cols-3",
    4: "md:grid-cols-3 lg:grid-cols-4",
    5: "md:grid-cols-3 lg:grid-cols-5",
  }[cols];
  return <div className={`grid grid-cols-2 gap-2.5 sm:gap-4 ${c}`}>{children}</div>;
}
