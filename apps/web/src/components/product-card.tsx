import { compatibility, formatGel } from "@kokrochina/core";
import { DeviceArt } from "@kokrochina/ui";
import Link from "next/link";
import type { MyDevice } from "@/lib/device";
import { displayPrice, type ProductFull } from "@/lib/queries";

function Badge({ product, device }: { product: ProductFull; device: MyDevice | null }) {
  const base =
    "absolute top-2.5 left-2.5 max-w-[calc(100%-20px)] rounded-full px-2.5 py-0.5 text-xs font-bold";
  if (product.deviceModelId) {
    return device && device.estimate > 0 ? (
      <span className={`${base} bg-[#1d0f15] text-white`}>
        ჩაბარებით −{formatGel(device.estimate)}
      </span>
    ) : null;
  }
  const c = compatibility(product.fits, device?.slug);
  if (c === "universal")
    return <span className={`${base} bg-sun text-[#1d0f15]`}>✓ უნივერსალური</span>;
  if (c === "fits")
    return <span className={`${base} bg-sun text-[#1d0f15]`}>✓ ერგება {device?.name}-ს</span>;
  if (c === "no")
    return <span className={`${base} bg-white text-[#6e5a62]`}>არ ერგება {device?.name}-ს</span>;
  return null;
}

export function ProductCard({
  product,
  device,
}: {
  product: ProductFull;
  device: MyDevice | null;
}) {
  const href = `/product/${product.slug}` as const;
  return (
    <div>
      <Link href={href} className="relative block aspect-[4/5] overflow-hidden rounded-2xl">
        <DeviceArt kind={product.art} color={product.color} />
        <Badge product={product} device={device} />
      </Link>
      <Link href={href} className="block px-0.5 pt-2.5">
        <small className="block text-[13px] text-muted">
          {product.shop.name}
          {product.condition === "used" && " · მეორადი"}
        </small>
        <span className="mt-0.5 mb-1 block leading-tight font-medium">{product.name}</span>
        <span
          className={`font-display text-[15px] font-semibold whitespace-nowrap ${product.compareAtPrice ? "text-brand" : ""}`}
        >
          {formatGel(displayPrice(product))}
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
