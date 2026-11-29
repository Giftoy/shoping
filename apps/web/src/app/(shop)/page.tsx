import { formatGel } from "@kokrochina/core";
import { buttonClass, DeviceArt } from "@kokrochina/ui";
import Link from "next/link";
import { AddBundleButton } from "@/components/add-buttons";
import { CompareTable } from "@/components/compare-table";
import { DevicePicker } from "@/components/device-picker";
import { ProductCard, ProductGrid } from "@/components/product-card";
import { ProductVisual } from "@/components/product-visual";
import { TradeInCalculator } from "@/components/trade-in-calculator";
import { toComparePhones } from "@/lib/compare";
import { getMyDevice } from "@/lib/device";
import { displayPrice, listBundles, listDeviceModels, listProducts } from "@/lib/queries";
import { getSite, mediaUrl } from "@/lib/site";

export const dynamic = "force-dynamic";

const h2 = "text-[clamp(22px,2.6vw,28px)] font-extrabold";
const band = "wrap pb-[clamp(24px,4vw,52px)]";

/** Shown in the hero before the first products are added. */
const HERO_ART = [
  ["phone", "#1d2b4a"],
  ["case", "#c4122f"],
  ["buds", "#f4efe9"],
] as const;

export default async function HomePage() {
  const [site, products, bundles, models, device] = await Promise.all([
    getSite(),
    listProducts(),
    listBundles(),
    listDeviceModels(),
    getMyDevice(),
  ]);
  const hero = ["nova-12-pro", "leather-case-nova-12-pro", "pods-air"].flatMap((slug) =>
    products.filter((p) => p.slug === slug),
  );
  const heroItems = hero.length === 3 ? hero : products.slice(0, 3);
  const phones = toComparePhones(products);

  return (
    <>
      <section className="bg-hero py-[clamp(24px,4vw,52px)] text-white">
        <div className="wrap grid items-center gap-8 md:grid-cols-[1fr_1.15fr]">
          <div>
            <h1 className="text-[clamp(28px,4.4vw,48px)] font-extrabold">{site.heroTitle}</h1>
            {site.heroText && (
              <p className="mt-3.5 max-w-[34em] text-[17px] opacity-90">{site.heroText}</p>
            )}
            <div className="mt-[22px] flex flex-wrap gap-2.5">
              {site.heroCta && (
                <Link href={site.heroCtaHref as "/"} className={buttonClass("white")}>
                  {site.heroCta}
                </Link>
              )}
              <a href="#tradein" className={buttonClass("outline")}>
                ჩააბარე ძველი
              </a>
            </div>
          </div>
          {site.heroImageId ? (
            <div className="aspect-[4/3] overflow-hidden rounded-[20px]">
              {/* biome-ignore lint/performance/noImgElement: served pre-sized from /media */}
              <img
                src={mediaUrl(site.heroImageId)}
                alt={site.heroTitle}
                className="h-full w-full object-cover"
              />
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-3">
              {heroItems.length === 0 &&
                HERO_ART.map(([kind, color], i) => (
                  <figure
                    key={kind}
                    className={`m-0 aspect-[3/4] overflow-hidden rounded-[18px] bg-white/10 ${i === 1 ? "md:-translate-y-[18px]" : ""}`}
                  >
                    <DeviceArt kind={kind} color={color} background="transparent" />
                  </figure>
                ))}
              {heroItems.map((p, i) => (
                <figure
                  key={p.id}
                  className={`relative m-0 aspect-[3/4] overflow-hidden rounded-[18px] bg-white/10 ${i === 1 ? "md:-translate-y-[18px]" : ""}`}
                >
                  <ProductVisual product={p} background="transparent" eager />
                  <figcaption className="absolute inset-x-2.5 bottom-2.5 rounded-xl bg-white px-2.5 py-1.5 text-[13px] leading-tight text-[#1d0f15]">
                    {p.name}
                    <br />
                    <b className="font-display">{formatGel(displayPrice(p))}</b>
                  </figcaption>
                </figure>
              ))}
            </div>
          )}
        </div>
      </section>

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

      <section id="tradein" className={`${band} grid items-center gap-7 md:grid-cols-2`}>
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

      <section className={band}>
        <h2 className={`${h2} mb-[18px]`}>რატომ კოკროჭინა</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {site.promises.map(({ title, text }) => (
            <div key={title} className="rounded-2xl border border-line p-4">
              <b className="block">{title}</b>
              <p className="mt-1 text-[15px] text-muted">{text}</p>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
