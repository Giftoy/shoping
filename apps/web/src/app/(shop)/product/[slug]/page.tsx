import { getShopSettings } from "@kokrochina/api";
import { compatibility, formatGel } from "@kokrochina/core";
import { getDb } from "@kokrochina/db";
import { DeviceArt } from "@kokrochina/ui";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BuyBox } from "@/components/add-buttons";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { Gallery } from "@/components/gallery";
import { IconTruck } from "@/components/icons";
import { ProductCard, ProductGrid } from "@/components/product-card";
import { FavButton } from "@/components/shop-buttons";
import { readFavorites } from "@/lib/cart";
import { getMyDevice } from "@/lib/device";
import { getProduct, listDeviceModels, listProducts } from "@/lib/queries";
import { mediaUrl, siteUrl } from "@/lib/site";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: PageProps<"/product/[slug]">): Promise<Metadata> {
  const product = await getProduct((await params).slug);
  if (!product) return { title: "პროდუქტი" };
  const description =
    product.seoDescription ||
    product.description?.slice(0, 160) ||
    `${product.name}: ${formatGel(product.price)}, მიტანა იმავე დღეს.`;
  const cover = product.images[0];
  return {
    title: product.seoTitle || product.name,
    description,
    alternates: { canonical: `/product/${product.slug}` },
    openGraph: {
      type: "website",
      title: product.seoTitle || product.name,
      description,
      url: `/product/${product.slug}`,
      ...(cover ? { images: [{ url: mediaUrl(cover.mediaId) }] } : {}),
    },
  };
}

export default async function ProductPage({ params }: PageProps<"/product/[slug]">) {
  const { slug } = await params;
  const [product, device, models, shop, favs] = await Promise.all([
    getProduct(slug),
    getMyDevice(),
    listDeviceModels(),
    getShopSettings(getDb()),
    readFavorites(),
  ]);
  if (!product) notFound();

  const isPhone = Boolean(product.deviceModelId);
  const compat = compatibility(product.fits, device?.slug);
  const fitNames = product.fits.map((f) => models.find((m) => m.slug === f)?.name ?? f).join(", ");
  const all = await listProducts();
  const related = isPhone
    ? all
        .filter(
          (p) =>
            product.deviceModel &&
            (p.fits.includes(product.deviceModel.slug) || p.fits.includes("*")),
        )
        .sort((a, b) => Number(a.fits.includes("*")) - Number(b.fits.includes("*")))
    : all.filter(
        (p) =>
          p.id !== product.id &&
          p.fits.length > 0 &&
          (!device || compatibility(p.fits, device.slug) !== "no"),
      );
  const warranty = isPhone
    ? product.condition === "used"
      ? `კოკროჭინას გარანტია ${product.warrantyMonths} თვე`
      : `ოფიციალური გარანტია ${product.warrantyMonths / 12} წელი`
    : null;

  const inStock = product.variants.some((v) => v.stock > 0);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.seoDescription || product.description || undefined,
    image: product.images.map((i) => `${siteUrl()}${mediaUrl(i.mediaId)}`),
    sku: product.slug,
    itemCondition:
      product.condition === "used"
        ? "https://schema.org/UsedCondition"
        : "https://schema.org/NewCondition",
    offers: {
      "@type": "Offer",
      priceCurrency: "GEL",
      price: (product.price / 100).toFixed(2),
      availability: inStock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      url: `${siteUrl()}/product/${product.slug}`,
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        // biome-ignore lint/security/noDangerouslySetInnerHtml: JSON-LD, escaped below
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <div className="wrap grid gap-6 py-[clamp(16px,4vw,52px)] max-md:pb-24 md:grid-cols-[1.1fr_1fr] md:gap-10">
        {product.images.length > 0 ? (
          <Gallery name={product.name} ids={product.images.map((i) => i.mediaId)} />
        ) : (
          <div className="aspect-[4/5] overflow-hidden rounded-[20px]">
            <DeviceArt kind={product.art} color={product.color} />
          </div>
        )}
        <div>
          <Breadcrumbs
            items={[
              { label: "კატალოგი", href: "/catalog" },
              {
                label: product.category,
                href: `/catalog?category=${encodeURIComponent(product.category)}`,
              },
            ]}
          />
          <small className="text-muted">
            {[product.brand, product.condition === "used" ? "მეორადი" : "ახალი", warranty]
              .filter(Boolean)
              .join(" · ")}
          </small>
          <div className="flex items-start justify-between gap-3">
            <h1 className="text-[clamp(24px,3.2vw,34px)] leading-tight font-extrabold">
              {product.name}
            </h1>
            <FavButton
              productId={product.id}
              on={favs.includes(product.id)}
              className="mt-1 shrink-0 border border-line"
            />
          </div>

          <BuyBox
            installmentMonths={shop.installmentEnabled ? shop.installmentMonths : 0}
            compareAtPrice={product.compareAtPrice}
            basePrice={product.price}
            variants={product.variants}
          />

          {product.specs && (
            <div className="mt-3 grid grid-cols-2 gap-2">
              {[
                ["ეკრანი", product.specs.screen],
                ["კამერა", product.specs.camera],
                ["ბატარეა", product.specs.battery],
                ...(product.batteryHealth
                  ? [["ბატარეის მდგომარეობა", `${product.batteryHealth}% · შემოწმებული`]]
                  : []),
              ].map(([label, value]) => (
                <div key={label} className="rounded-xl bg-card px-3 py-2.5 text-sm">
                  <small className="text-muted">{label}</small>
                  <b className="block text-[15px]">{value}</b>
                </div>
              ))}
            </div>
          )}

          {!isPhone && compat !== "unknown" && (
            <div
              className={`mt-4 rounded-2xl px-3.5 py-3 text-[15px] ${compat === "no" ? "bg-sale/10" : "bg-ok/10"}`}
            >
              {compat === "universal" && (
                <>
                  <b>✓ უნივერსალურია.</b> მუშაობს ნებისმიერ USB-C / Bluetooth ტელეფონთან.
                </>
              )}
              {compat === "fits" && (
                <>
                  <b>✓ ერგება შენს {device?.name}-ს.</b> მაღაზიამ ზუსტი მოდელი დაადასტურა.
                </>
              )}
              {compat === "no" && (
                <>
                  <b>არ ერგება შენს {device?.name}-ს.</b> თავსებადია: {fitNames}.{" "}
                  <Link
                    href={`/catalog?category=${encodeURIComponent(product.category)}&mine=1`}
                    className="font-bold text-brand"
                  >
                    ნახე {device?.name}-ის {product.category.toLowerCase()}
                  </Link>
                </>
              )}
            </div>
          )}
          {!isPhone && compat === "unknown" && product.fits.length > 0 && (
            <p className="mt-4 rounded-2xl bg-blush px-3.5 py-3 text-[15px]">
              თავსებადია: {fitNames}.
            </p>
          )}

          {product.sameDay && (
            <div className="mt-2.5 rounded-2xl border border-line p-3.5 text-[15px]">
              <b className="flex items-center gap-2 text-brand [&_svg]:size-5">
                <IconTruck /> <span className="text-ink">{shop.courierNote}</span>
              </b>
              <small className="text-[13px] text-muted">
                კურიერი {formatGel(shop.deliveryFee)}
                {shop.freeDeliveryFrom > 0 && ` · უფასო ${formatGel(shop.freeDeliveryFrom)}-დან`}
                {shop.pickupEnabled && " · ან უფასოდ გაიტანე მაღაზიიდან"}
              </small>
            </div>
          )}
          {product.description && (
            <p className="mt-5 border-t border-line pt-4 text-[15px]">{product.description}</p>
          )}
        </div>
      </div>
      {related.length > 0 && (
        <section className="wrap pb-[clamp(24px,4vw,52px)]">
          <h2 className="mb-[18px] text-[clamp(22px,2.6vw,28px)] font-extrabold">
            {isPhone ? `${product.name.split(",")[0]}-ის აქსესუარები` : "შეიძლება დაგჭირდეს"}
          </h2>
          <ProductGrid>
            {related.slice(0, 4).map((p) => (
              <ProductCard key={p.id} product={p} device={device} />
            ))}
          </ProductGrid>
        </section>
      )}
    </>
  );
}
