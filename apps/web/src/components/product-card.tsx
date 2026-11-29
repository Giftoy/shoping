import { compatibility, formatGel } from "@kokrochina/core";
import Link from "next/link";
import { ProductVisual } from "@/components/product-visual";
import { FavButton, QuickAddButton } from "@/components/shop-buttons";
import { readFavorites } from "@/lib/cart";
import type { MyDevice } from "@/lib/device";
import { displayPrice, type ProductFull } from "@/lib/queries";

const NEW_DAYS = 21;

function Fit({ product, device }: { product: ProductFull; device: MyDevice | null }) {
  const base =
    "absolute inset-x-2 bottom-2 truncate rounded-full px-2.5 py-1 text-center text-xs font-bold";
  if (product.deviceModelId) {
    return device && device.estimate > 0 ? (
      <span className={`${base} bg-ink text-bg`}>ჩაბარებით −{formatGel(device.estimate)}</span>
    ) : null;
  }
  const c = compatibility(product.fits, device?.slug);
  if (c === "fits")
    return <span className={`${base} bg-sun text-[#1d0f15]`}>✓ ერგება {device?.name}-ს</span>;
  if (c === "no")
    return <span className={`${base} bg-white text-[#6e5a62]`}>არ ერგება {device?.name}-ს</span>;
  return null;
}

/** Shop card: photo, badges, favorite, price and a one-tap "add to cart". */
export async function ProductCard({
  product,
  device,
  compact = false,
  top = false,
}: {
  product: ProductFull;
  device: MyDevice | null;
  compact?: boolean;
  /** Best seller badge. */
  top?: boolean;
}) {
  const favs = await readFavorites();
  const href = `/product/${product.slug}` as const;
  const price = displayPrice(product);
  const pct = product.compareAtPrice
    ? Math.round(100 - (product.price / product.compareAtPrice) * 100)
    : 0;
  const fresh = Date.now() - new Date(product.createdAt).getTime() < NEW_DAYS * 86_400_000;
  const inStock = product.variants.some((v) => v.stock > 0);
  const sub = product.deviceModelId
    ? product.variants.map((v) => v.label).join(" / ")
    : product.brand
      ? `${product.brand} · ${product.category}`
      : product.category;

  return (
    <div className="group flex h-full flex-col rounded-[22px] border border-line bg-bg p-2.5 shadow-[0_4px_18px_rgba(30,20,70,.05)] transition-shadow hover:shadow-[0_12px_34px_rgba(30,20,70,.12)] sm:p-3">
      <div className="relative">
        <Link
          href={href}
          className="relative block aspect-square overflow-hidden rounded-2xl bg-card"
        >
          <ProductVisual product={product} />
          <Fit product={product} device={device} />
        </Link>
        <div className="absolute top-2 left-2 flex flex-col items-start gap-1">
          {pct > 0 && (
            <span className="rounded-full bg-sale px-2 py-0.5 text-xs font-bold text-white">
              {compact ? `−${pct}%` : `ფასდაკლება −${pct}%`}
            </span>
          )}
          {top && !pct && (
            <span className="rounded-full bg-brand px-2 py-0.5 text-xs font-bold text-white">
              ტოპ
            </span>
          )}
          {product.condition === "used" ? (
            <span className="rounded-full bg-ink px-2 py-0.5 text-xs font-bold text-bg">
              მეორადი
            </span>
          ) : (
            fresh &&
            !pct &&
            !top && (
              <span className="rounded-full bg-ok px-2 py-0.5 text-xs font-bold text-white">
                ახალი
              </span>
            )
          )}
        </div>
        <FavButton
          productId={product.id}
          on={favs.includes(product.id)}
          className="absolute top-2 right-2"
        />
      </div>
      <Link href={href} className="block flex-1 px-0.5 pt-2.5">
        <span className="line-clamp-2 leading-tight font-bold">{product.name}</span>
        {!compact && <small className="mt-0.5 block truncate text-[13px] text-muted">{sub}</small>}
        <span className="mt-1.5 flex flex-wrap items-baseline gap-x-2">
          <b
            className={`font-display text-[clamp(16px,1.8vw,20px)] whitespace-nowrap ${pct ? "text-brand" : ""}`}
          >
            {formatGel(price)}
          </b>
          {product.compareAtPrice && (
            <s className="text-[13px] text-muted">{formatGel(product.compareAtPrice)}</s>
          )}
        </span>
      </Link>
      {!compact && (
        <div className="mt-2.5">
          <QuickAddButton productId={product.id} disabled={!inStock} />
        </div>
      )}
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
