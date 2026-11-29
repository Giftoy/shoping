import { getShopSettings } from "@kokrochina/api";
import { formatGel } from "@kokrochina/core";
import { getDb } from "@kokrochina/db";
import { buttonClass, DeviceArt } from "@kokrochina/ui";
import Link from "next/link";
import { AddBundleButton } from "@/components/add-buttons";
import { CompareTable } from "@/components/compare-table";
import { DevicePicker } from "@/components/device-picker";
import { IconCalendar, IconStore, IconTools, IconTruck } from "@/components/icons";
import { ProductCard, ProductGrid } from "@/components/product-card";
import { ProductVisual } from "@/components/product-visual";
import { TradeInCalculator } from "@/components/trade-in-calculator";
import { toComparePhones } from "@/lib/compare";
import { getMyDevice } from "@/lib/device";
import {
  displayPrice,
  listBundles,
  listCategories,
  listDeviceModels,
  listPopular,
  listProducts,
} from "@/lib/queries";
import { getSite, mediaUrl } from "@/lib/site";

export const dynamic = "force-dynamic";

const h2 = "text-[clamp(22px,2.6vw,28px)] font-extrabold";
const band = "wrap pb-[clamp(24px,4vw,52px)]";

export default async function HomePage() {
  const [site, products, bundles, models, device, categories, shop] = await Promise.all([
    getSite(),
    listProducts(),
    listBundles(),
    listDeviceModels(),
    getMyDevice(),
    listCategories(),
    getShopSettings(getDb()),
  ]);
  const popular = await listPopular(products, 4);
  const sale = products.filter((p) => p.compareAtPrice).slice(0, 10);
  const tiles = categories.map((c) => ({
    name: c,
    product: products.find((p) => p.category === c),
  }));
  const heroProduct =
    products.find((p) => p.deviceModelId && p.images.length) ??
    products.find((p) => p.deviceModelId);
  const promiseIcons = [
    <IconTruck key="t" />,
    <IconStore key="s" />,
    <IconCalendar key="c" />,
    <IconTools key="w" />,
  ];
  const phones = toComparePhones(products);

  return (
    <>
      <section className="wrap grid gap-4 pt-3 md:pt-6 lg:grid-cols-[minmax(0,1fr)_330px]">
        <div className="relative overflow-hidden rounded-[24px] bg-gradient-to-br from-blush via-lav to-blush md:rounded-[28px]">
          <div className="grid min-h-[200px] grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] items-center gap-2 p-[clamp(18px,4vw,52px)] md:min-h-[340px]">
            <div className="relative z-10">
              <h1 className="text-[clamp(22px,4.2vw,52px)] leading-[1.08] font-extrabold">
                {site.heroTitle}
              </h1>
              {site.heroText && (
                <p className="mt-2 text-[clamp(13px,1.6vw,19px)] text-muted md:mt-4">
                  {site.heroText}
                </p>
              )}
              {site.heroCta && (
                <Link
                  href={site.heroCtaHref as "/"}
                  className="relative z-10 mt-4 inline-flex min-h-10 items-center gap-2 whitespace-nowrap rounded-full bg-brand px-4 text-[13px] font-bold text-white shadow-[0_8px_24px_color-mix(in_srgb,var(--color-brand)_35%,transparent)] md:mt-7 md:min-h-13 md:px-7 md:text-base"
                >
                  {site.heroCta} →
                </Link>
              )}
            </div>
            <div className="relative aspect-square w-full self-end justify-self-end md:max-w-[360px]">
              <i aria-hidden className="absolute inset-[8%] rounded-full bg-brand/15 blur-2xl" />
              {site.heroImageId ? (
                // biome-ignore lint/performance/noImgElement: served pre-sized from /media
                <img
                  src={mediaUrl(site.heroImageId)}
                  alt={site.heroTitle}
                  className="relative h-full w-full rounded-[22px] object-cover"
                />
              ) : heroProduct ? (
                <span className="relative block h-full w-full">
                  <ProductVisual product={heroProduct} background="transparent" eager />
                </span>
              ) : (
                <DeviceArt kind="phone" color="#6a45f0" background="transparent" />
              )}
            </div>
          </div>
          <div
            aria-hidden
            className="absolute inset-x-0 bottom-3 hidden justify-center gap-1.5 md:flex"
          >
            <i className="h-2 w-5 rounded-full bg-brand" />
            <i className="size-2 rounded-full bg-brand/25" />
            <i className="size-2 rounded-full bg-brand/25" />
          </div>
        </div>
        <ul className="hidden content-center gap-1 rounded-[28px] bg-lav p-3 lg:grid">
          {site.promises.slice(0, 4).map(({ title, text }, i) => (
            <li key={title} className="flex items-center gap-3.5 rounded-2xl p-3">
              <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-bg text-brand shadow-sm">
                {promiseIcons[i]}
              </span>
              <span>
                <b className="block leading-tight">{title}</b>
                <small className="text-[13px] text-muted">{text}</small>
              </span>
            </li>
          ))}
        </ul>
      </section>

      {tiles.length > 0 && (
        <nav aria-label="კატეგორიები" className="wrap pt-6">
          <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3 lg:grid-cols-8">
            {tiles.map(({ name, product }) => (
              <li key={name}>
                <Link
                  href={`/catalog?category=${encodeURIComponent(name)}` as "/catalog"}
                  className="flex h-full flex-col items-center gap-1.5 rounded-[20px] bg-lav p-2.5 text-center transition hover:bg-blush sm:p-3"
                >
                  <span className="block aspect-[4/3] w-full overflow-hidden rounded-xl">
                    {product && <ProductVisual product={product} background="transparent" />}
                  </span>
                  <span className="line-clamp-2 text-[12px] leading-tight font-medium sm:text-sm">
                    {name}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}

      {popular.length > 0 && (
        <section className="wrap pt-[clamp(28px,4vw,52px)]">
          <div className="mb-4 flex items-end justify-between gap-3">
            <h2 className={h2}>პოპულარული მოდელები</h2>
            <Link href="/catalog" className="font-bold whitespace-nowrap text-brand">
              ყველა პროდუქტი →
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-2.5 sm:gap-4 md:grid-cols-3 lg:grid-cols-5">
            {popular.map((p, i) => (
              <ProductCard key={p.id} product={p} device={device} top={i === 0} />
            ))}
            {shop.installmentEnabled && (
              <Link
                id="installment"
                href={"/catalog?category=ტელეფონი" as "/catalog"}
                className="relative col-span-2 flex scroll-mt-40 flex-col justify-between gap-4 overflow-hidden rounded-[22px] bg-gradient-to-br from-blush to-lav p-5 md:col-span-3 lg:col-span-1"
              >
                <span className="relative z-10">
                  <b className="block text-[22px] leading-tight font-extrabold">
                    ტელეფონის განვადება
                  </b>
                  <span className="mt-2 block max-w-[16em] text-[15px] text-muted">
                    {shop.installmentMonths} თვემდე, მოქნილი პირობებით, ონლაინ განაცხადით.
                  </span>
                </span>
                <span className="relative z-10 grid size-14 place-items-center rounded-2xl bg-bg text-brand shadow-sm">
                  <IconCalendar />
                </span>
                <span className="relative z-10 inline-flex min-h-11 w-fit items-center rounded-full border-[1.5px] border-brand bg-bg px-4 font-bold text-brand">
                  განვადების პირობები →
                </span>
                {heroProduct && (
                  <span
                    aria-hidden
                    className="absolute -right-6 -bottom-4 h-[70%] w-[55%] rotate-[-12deg] opacity-90"
                  >
                    <ProductVisual product={heroProduct} background="transparent" />
                  </span>
                )}
              </Link>
            )}
          </div>
        </section>
      )}

      {sale.length > 0 && (
        <section className="wrap pt-[clamp(28px,4vw,52px)]">
          <div className="mb-4 flex items-end justify-between gap-3">
            <h2 className={`${h2} flex items-center gap-2`}>
              ფასდაკლებები{" "}
              <span className="grid size-8 place-items-center rounded-full bg-brand text-base text-white">
                %
              </span>
            </h2>
            <Link href="/catalog?sale=1" className="font-bold whitespace-nowrap text-brand">
              ყველა →
            </Link>
          </div>
          <div className="-mx-[max(4vw,16px)] flex snap-x gap-2.5 overflow-x-auto px-[max(4vw,16px)] pb-2 [scrollbar-width:none] sm:gap-4">
            {sale.map((p) => (
              <div key={p.id} className="w-[46%] shrink-0 snap-start sm:w-[220px]">
                <ProductCard product={p} device={device} compact />
              </div>
            ))}
          </div>
        </section>
      )}

      <div className="h-[clamp(28px,4vw,52px)]" />
      <div className="bg-blush">
        <div className="wrap flex flex-wrap items-center gap-4 py-3.5">
          <span className="inline-flex min-h-10 items-center rounded-full bg-sun px-3.5 text-sm font-bold text-[#1d0f15]">
            ✓ ჩემი ტელეფონი
          </span>
          {device ? (
            <>
              <strong className="text-[17px]">{device.name}</strong>
              <span className="text-[15px] text-muted">
                აქსესუარებზე ვაჩვენებთ, ერგება თუ არა. ჩაბარების ღირებულება:{" "}
                <b className="font-display text-ink">~{formatGel(device.estimate)}</b>
              </span>
            </>
          ) : (
            <span className="text-[15px] text-muted">
              მიუთითე შენი მოდელი და ყველა ქეისზე და მინაზე დაინახავ, ერგება თუ არა.
            </span>
          )}
          <DevicePicker models={models} current={device?.slug} />
        </div>
      </div>

      <section id="bundles" className="wrap py-[clamp(24px,4vw,52px)]">
        <div className="mb-[18px]">
          <h2 className={h2}>მზა ნაკრებები</h2>
          <p className="text-muted">
            ტელეფონი და მისი აქსესუარები სხვადასხვა მაღაზიიდან, ერთი დაჭერით კალათაში
          </p>
        </div>
        <div className="flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2">
          {bundles.map((b) => {
            const items = b.items.map((i) => i.product);
            const sum = items.reduce((a, p) => a + displayPrice(p), 0);
            return (
              <div
                key={b.id}
                className="flex-[0_0_min(340px,82%)] snap-start rounded-[20px] border border-line bg-card p-4"
              >
                <h3 className="text-[17px] font-bold">{b.title}</h3>
                <p className="text-sm text-muted">{items.length} ნივთი ერთად</p>
                <div className="my-3 grid grid-cols-3 gap-2">
                  {items.map((p) => (
                    <Link
                      key={p.id}
                      href={`/product/${p.slug}`}
                      className="aspect-[3/4] overflow-hidden rounded-xl"
                      aria-label={p.name}
                    >
                      <ProductVisual product={p} />
                    </Link>
                  ))}
                </div>
                <div className="flex items-center justify-between gap-2.5">
                  <b className="font-display">{formatGel(sum)}</b>
                  <AddBundleButton bundleId={b.id} />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section
        id="tradein"
        className={`${band} scroll-mt-40 grid items-center gap-7 md:grid-cols-2`}
      >
        <div>
          <h2 className={h2}>ჩააბარე ძველი ტელეფონი და ფასი მაშინვე დააკლდება</h2>
          <p className="mt-3.5 text-lg text-muted">
            აირჩიე მოდელი და მდგომარეობა. თანხა ახალი ტელეფონის ფასს მაშინვე აკლდება, ძველს კი
            კურიერი იმავე ვიზიტზე წაიღებს.
          </p>
          <p className="mt-3.5 text-[15px] text-muted">
            საბოლოო ფასს მაღაზია ადასტურებს, როცა კურიერი ტელეფონს შეამოწმებს.
          </p>
        </div>
        <TradeInCalculator models={models} initial={device?.slug} />
      </section>

      {phones.length > 1 && (
        <section className={band}>
          <div className="mb-[18px] flex items-end justify-between">
            <div>
              <h2 className={h2}>შეადარე ტელეფონები</h2>
              <p className="text-muted">აირჩიე სამამდე მოდელი</p>
            </div>
            <Link href="/compare" className="font-bold text-brand">
              სრულად →
            </Link>
          </div>
          <CompareTable
            phones={phones}
            tradeIn={device ? { name: device.name, value: device.estimate } : undefined}
          />
        </section>
      )}

      <section className={band}>
        <div className="mb-[18px] flex items-end justify-between">
          <h2 className={h2}>ახალი შემოსვლები</h2>
          <Link href="/catalog" className="font-bold text-brand">
            ყველა →
          </Link>
        </div>
        <ProductGrid>
          {products.slice(0, 8).map((p) => (
            <ProductCard key={p.id} product={p} device={device} />
          ))}
        </ProductGrid>
      </section>
    </>
  );
}
