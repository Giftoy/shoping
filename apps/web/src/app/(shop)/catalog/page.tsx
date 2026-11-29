import type { Metadata } from "next";
import Link from "next/link";
import { ProductCard, ProductGrid } from "@/components/product-card";
import { fitFor, getFitProfile } from "@/lib/fit";
import { listCategories, listProducts, listShops } from "@/lib/queries";

export const metadata: Metadata = { title: "კატალოგი" };
export const dynamic = "force-dynamic";

type Search = { category?: string; shop?: string; q?: string; fit?: string };

function chipHref(current: Search, patch: Partial<Search>) {
  const next = { ...current, ...patch };
  const qs = new URLSearchParams(
    Object.entries(next).filter(
      (e): e is [string, string] => typeof e[1] === "string" && e[1] !== "",
    ),
  );
  const s = qs.toString();
  return (s ? `/catalog?${s}` : "/catalog") as "/catalog";
}

const chip = (on: boolean) =>
  `inline-flex min-h-10 items-center rounded-full border px-3.5 text-sm whitespace-nowrap ${
    on ? "border-ink bg-ink text-bg" : "border-line bg-bg"
  }`;

export default async function CatalogPage({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const myOnly = sp.fit !== "all";
  const [all, categories, shops, profile] = await Promise.all([
    listProducts({ category: sp.category, shop: sp.shop }),
    listCategories(),
    listShops(),
    getFitProfile(),
  ]);
  const q = sp.q?.trim().toLowerCase();
  const products = all.filter((p) => {
    if (q && !`${p.name} ${p.category} ${p.shop.name}`.toLowerCase().includes(q)) return false;
    if (!myOnly) return true;
    const best = fitFor(profile, p.sizeChart);
    return best ? p.variants.some((v) => v.size === best.size && v.stock > 0) : false;
  });

  return (
    <div className="wrap py-[clamp(24px,4vw,52px)]">
      <div className="mb-2.5 text-sm text-muted">მთავარი / კატალოგი</div>
      <div className="mb-[18px] flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-[clamp(30px,4.4vw,48px)] font-extrabold">
          {q ? `„${sp.q}“` : "ტანსაცმელი"}
        </h1>
        <span className="text-muted">{products.length} ნივთი</span>
      </div>
      <div className="grid gap-7 lg:grid-cols-[250px_1fr]">
        <aside>
          <Link
            href={chipHref(sp, { fit: myOnly ? "all" : undefined })}
            className="flex items-center justify-between gap-2.5 rounded-2xl bg-blush p-3.5 text-[15px] font-bold"
            aria-pressed={myOnly}
          >
            მხოლოდ ჩემი ზომა
            <span
              className={`relative h-7 w-12 flex-none rounded-full ${myOnly ? "bg-brand" : "bg-line"}`}
            >
              <span
                className={`absolute top-[3px] size-[22px] rounded-full bg-white transition-[left] ${myOnly ? "left-[23px]" : "left-[3px]"}`}
              />
            </span>
          </Link>
          <h3 className="mt-[18px] mb-2.5 font-bold">კატეგორია</h3>
          <div className="flex flex-wrap gap-2">
            <Link href={chipHref(sp, { category: undefined })} className={chip(!sp.category)}>
              ყველა
            </Link>
            {categories.map((c) => (
              <Link
                key={c}
                href={chipHref(sp, { category: c })}
                className={chip(sp.category === c)}
              >
                {c}
              </Link>
            ))}
          </div>
          <h3 className="mt-[18px] mb-2.5 font-bold">მაღაზია</h3>
          <div className="flex flex-wrap gap-2">
            <Link href={chipHref(sp, { shop: undefined })} className={chip(!sp.shop)}>
              ყველა
            </Link>
            {shops.map((s) => (
              <Link
                key={s.id}
                href={chipHref(sp, { shop: s.slug })}
                className={chip(sp.shop === s.slug)}
              >
                {s.name}
              </Link>
            ))}
          </div>
        </aside>
        <div>
          {products.length ? (
            <ProductGrid cols={3}>
              {products.map((p) => (
                <ProductCard key={p.id} product={p} profile={profile} />
              ))}
            </ProductGrid>
          ) : (
            <div className="rounded-2xl border border-dashed border-line p-10 text-center text-muted">
              ამ ფილტრებით ნივთი ვერ მოიძებნა. სცადე „მხოლოდ ჩემი ზომის“ გამორთვა.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
