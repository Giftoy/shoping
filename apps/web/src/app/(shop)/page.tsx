import { formatGel } from "@molo/core";
import { buttonClass, Garment } from "@molo/ui";
import Link from "next/link";
import { AddLookButton } from "@/components/add-buttons";
import { ProductCard, ProductGrid } from "@/components/product-card";
import { SwipeFeed } from "@/components/swipe-feed";
import { getFitProfile } from "@/lib/fit";
import { listLooks, listProducts, listShops } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [products, looks, shops, profile] = await Promise.all([
    listProducts(),
    listLooks(),
    listShops(),
    getFitProfile(),
  ]);
  const windowItems = products
    .filter((p) => ["coat", "skirt", "jacket"].includes(p.garment))
    .slice(0, 3);

  return (
    <>
      <section className="bg-hero py-[clamp(24px,4vw,52px)] text-white">
        <div className="wrap grid items-center gap-8 md:grid-cols-[1fr_1.15fr]">
          <div>
            <h1 className="text-[clamp(30px,4.4vw,48px)] font-extrabold">
              ზამთრის ახალი სახეები {shops.length}+ ქართული მაღაზიიდან
            </h1>
            <p className="mt-3.5 max-w-[34em] text-[17px] opacity-90">
              ერთი კალათა, ბევრი მაღაზია, ერთი კურიერი. თბილისში დღესვე მიიღებ, ზომას კი MoLo
              შეგირჩევს.
            </p>
            <div className="mt-[22px] flex flex-wrap gap-2.5">
              <Link href="/catalog" className={buttonClass("white")}>
                ნახე კატალოგი
              </Link>
              <a href="#looks" className={buttonClass("outline")}>
                სრული სახეები
              </a>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            {windowItems.map((p, i) => (
              <figure
                key={p.id}
                className={`relative m-0 aspect-[3/4] overflow-hidden rounded-[18px] bg-white/10 ${i === 1 ? "md:-translate-y-[18px]" : ""}`}
              >
                <Garment kind={p.garment} color={p.color} background="transparent" />
                <figcaption className="absolute inset-x-2.5 bottom-2.5 rounded-xl bg-white px-2.5 py-1.5 text-[13px] leading-tight text-[#1d0f15]">
                  {p.shop.name}
                  <br />
                  <b className="font-display">{formatGel(p.price)}</b>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      <div className="bg-blush">
        <div className="wrap flex flex-wrap items-center gap-4 py-3.5">
          <span className="inline-flex min-h-10 items-center rounded-full bg-sun px-3.5 text-sm font-bold text-[#1d0f15]">
            ✓ შენი ზომა
          </span>
          <strong className="text-[17px]">{profile.label}</strong>
          <span className="text-[15px] text-muted">
            ყველა პროდუქტზე ვაჩვენებთ, რომელი ზომა მოგერგება ამ კონკრეტულ ბრენდში.
          </span>
        </div>
      </div>

      <section id="looks" className="wrap py-[clamp(24px,4vw,52px)]">
        <div className="mb-[18px]">
          <h2 className="text-[clamp(22px,2.6vw,28px)] font-extrabold">სრული სახეები</h2>
          <p className="text-muted">
            სტილისტების აწყობილი, სხვადასხვა მაღაზიიდან, ერთი დაჭერით კალათაში
          </p>
        </div>
        <div className="flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2">
          {looks.map((look) => {
            const items = look.items.map((i) => i.product);
            const sum = items.reduce((a, p) => a + p.price, 0);
            return (
              <div
                key={look.id}
                className="flex-[0_0_min(340px,82%)] snap-start rounded-[20px] border border-line bg-card p-4"
              >
                <h3 className="text-[17px] font-bold">{look.title}</h3>
                <p className="text-sm text-muted">
                  {[...new Set(items.map((p) => p.shop.name))].join(", ")}
                </p>
                <div className="my-3 grid grid-cols-3 gap-2">
                  {items.map((p) => (
                    <Link
                      key={p.id}
                      href={`/product/${p.slug}`}
                      className="aspect-[3/4] overflow-hidden rounded-xl"
                    >
                      <Garment kind={p.garment} color={p.color} />
                    </Link>
                  ))}
                </div>
                <div className="flex items-center justify-between gap-2.5">
                  <b className="font-display">{formatGel(sum)}</b>
                  <AddLookButton lookId={look.id} />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="wrap grid items-center gap-7 pb-[clamp(24px,4vw,52px)] md:grid-cols-2">
        <div>
          <h2 className="text-[clamp(22px,2.6vw,28px)] font-extrabold">
            შენთვის: გადაფურცლე და გემოვნებას ვისწავლით
          </h2>
          <p className="mt-3.5 text-lg text-muted">
            მოგწონს: ♥, არა: ✕. რამდენიმე წამში მთავარი გვერდი შენს სტილს ერგება.
          </p>
        </div>
        <SwipeFeed
          cards={products.slice(0, 6).map((p) => ({
            id: p.id,
            slug: p.slug,
            name: p.name,
            shop: p.shop.name,
            price: p.price,
            garment: p.garment,
            color: p.color,
          }))}
        />
      </section>

      <section className="wrap pb-[clamp(24px,4vw,52px)]">
        <div className="mb-[18px] flex items-end justify-between">
          <h2 className="text-[clamp(22px,2.6vw,28px)] font-extrabold">ახალი შემოსვლები</h2>
          <Link href="/catalog" className="font-bold text-brand">
            ყველა →
          </Link>
        </div>
        <ProductGrid>
          {products.slice(0, 8).map((p) => (
            <ProductCard key={p.id} product={p} profile={profile} />
          ))}
        </ProductGrid>
      </section>

      <section className="wrap pb-[clamp(24px,4vw,52px)]">
        <h2 className="mb-[18px] text-[clamp(22px,2.6vw,28px)] font-extrabold">
          მაღაზიები MoLo-ზე
        </h2>
        <div className="grid grid-cols-3 gap-3 md:grid-cols-6">
          {shops.map((s) => (
            <Link
              key={s.id}
              href={`/catalog?shop=${s.slug}`}
              className="rounded-2xl border border-line px-3 py-4 text-center"
            >
              <span
                className="mx-auto mb-2 grid size-14 place-items-center rounded-full text-xl font-extrabold text-white"
                style={{ background: s.color }}
              >
                {s.initial}
              </span>
              <b>{s.name}</b>
            </Link>
          ))}
        </div>
      </section>
    </>
  );
}
