import { buttonClass, chipClass } from "@kokrochina/ui";
import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { CategoryRow } from "@/components/category-row";
import { EmptyState } from "@/components/empty-state";
import { IconFilter, IconSearch, IconSort } from "@/components/icons";
import Link from "@/components/link";
import { LinkSelect } from "@/components/link-select";
import { ProductCard, ProductGrid } from "@/components/product-card";
import { getMyDevice } from "@/lib/device";
import { displayPrice, listCategories, listPopular, listProducts } from "@/lib/queries";

export const metadata: Metadata = { title: "კატალოგი" };
export const dynamic = "force-dynamic";

type Search = {
  category?: string;
  q?: string;
  mine?: string;
  condition?: string;
  sale?: string;
  price?: string;
  sort?: string;
  stock?: string;
};

function hrefWith(current: Search, patch: Partial<Search>) {
  const next = { ...current, ...patch };
  const qs = new URLSearchParams(
    Object.entries(next).filter(
      (e): e is [string, string] => typeof e[1] === "string" && e[1] !== "",
    ),
  );
  const s = qs.toString();
  return (s ? `/catalog?${s}` : "/catalog") as "/catalog";
}

/** Price ranges in tetri. */
const PRICES = [
  { value: "", label: "ყველა ფასი" },
  { value: "sale", label: "% მხოლოდ ფასდაკლებები" },
  { value: "0-100", label: "100 ₾-მდე", min: 0, max: 10_000 },
  { value: "100-500", label: "100 – 500 ₾", min: 10_000, max: 50_000 },
  { value: "500-1500", label: "500 – 1 500 ₾", min: 50_000, max: 150_000 },
  { value: "1500-", label: "1 500 ₾-დან", min: 150_000, max: Number.POSITIVE_INFINITY },
];

const SORTS = [
  { value: "", label: "პოპულარულობით" },
  { value: "price-asc", label: "ჯერ იაფი" },
  { value: "price-desc", label: "ჯერ ძვირი" },
  { value: "new", label: "ჯერ ახალი" },
];

const pill = (on: boolean) => chipClass(on, "flex-1 justify-center px-2");

export default async function CatalogPage({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const device = await getMyDevice();
  const mine = sp.mine === "1" && device !== null;
  const condition = sp.condition === "new" || sp.condition === "used" ? sp.condition : undefined;
  const priceKey =
    sp.sale === "1" ? "sale" : (PRICES.find((p) => p.value === sp.price)?.value ?? "");
  const range = PRICES.find((p) => p.value === priceKey && "min" in p);

  const [all, categories] = await Promise.all([
    listProducts({
      category: sp.category,
      condition,
      fits: mine ? device.slug : undefined,
      sale: priceKey === "sale",
    }),
    listCategories(),
  ]);

  const q = sp.q?.trim().toLowerCase();
  let products = all.filter((p) => {
    if (q && !`${p.name} ${p.category} ${p.brand ?? ""}`.toLowerCase().includes(q)) return false;
    if (range && "min" in range) {
      const price = displayPrice(p);
      if (price < (range.min ?? 0) || price >= (range.max ?? Number.POSITIVE_INFINITY))
        return false;
    }
    if (sp.stock === "1" && !p.variants.some((v) => v.stock > 0)) return false;
    return true;
  });
  const sort = SORTS.find((s) => s.value === sp.sort)?.value ?? "";
  if (sort === "price-asc") products.sort((a, b) => displayPrice(a) - displayPrice(b));
  else if (sort === "price-desc") products.sort((a, b) => displayPrice(b) - displayPrice(a));
  else if (sort === "new") products.sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt));
  else products = await listPopular(products, products.length);

  const filters = [sp.category, priceKey, condition, mine, sp.stock === "1", q].filter(
    Boolean,
  ).length;
  const title = q
    ? `„${sp.q}“`
    : priceKey === "sale"
      ? "შეთავაზებები"
      : (sp.category ?? "ყველა პროდუქტი");

  return (
    <div className="wrap py-[clamp(14px,3vw,40px)]">
      <Breadcrumbs
        items={[
          { label: "კატალოგი", href: title === "ყველა პროდუქტი" ? undefined : "/catalog" },
          ...(title === "ყველა პროდუქტი" ? [] : [{ label: title }]),
        ]}
      />
      <div className="mb-3.5 flex items-baseline justify-between gap-3">
        <h1 className="truncate text-[clamp(24px,3.2vw,34px)] leading-tight font-extrabold">
          {title}
        </h1>
        <span className="shrink-0 text-sm text-muted">{products.length} პროდუქტი</span>
      </div>

      <h2 className="mb-3 text-lg font-extrabold md:text-xl">კატეგორიები</h2>
      <div className="mb-5">
        <CategoryRow
          withAll
          categories={categories}
          current={sp.category ?? null}
          hrefFor={(c) => hrefWith(sp, { category: c ?? undefined })}
        />
      </div>

      <div className="mb-4 flex items-center justify-between gap-3">
        <details className="group relative">
          <summary
            className={buttonClass(
              "secondary",
              "relative list-none [&::-webkit-details-marker]:hidden",
              "md",
            )}
          >
            <IconFilter /> ფილტრი
            {filters > 0 && (
              <b className="absolute -top-2 -right-2 grid size-5 place-items-center rounded-full bg-brand text-xs text-white">
                {filters}
              </b>
            )}
          </summary>
          <div className="absolute top-full left-0 z-20 mt-2 grid w-[min(300px,86vw)] gap-3 rounded-2xl border border-line bg-bg p-3 shadow-xl">
            <div>
              <h3 className="mb-1.5 text-sm font-bold">ფასი</h3>
              <LinkSelect
                label="ფასი"
                value={priceKey}
                options={PRICES.map((p) => ({
                  value: p.value,
                  label: p.label,
                  href: hrefWith(sp, {
                    sale: p.value === "sale" ? "1" : undefined,
                    price: p.value && p.value !== "sale" ? p.value : undefined,
                  }),
                }))}
              />
            </div>
            <div>
              <h3 className="mb-1.5 text-sm font-bold">მდგომარეობა</h3>
              <div className="flex gap-1.5">
                <Link href={hrefWith(sp, { condition: undefined })} className={pill(!condition)}>
                  ყველა
                </Link>
                <Link
                  href={hrefWith(sp, { condition: "new" })}
                  className={pill(condition === "new")}
                >
                  ახალი
                </Link>
                <Link
                  href={hrefWith(sp, { condition: "used" })}
                  className={pill(condition === "used")}
                >
                  მეორადი
                </Link>
              </div>
            </div>
            {device ? (
              <Link
                href={hrefWith(sp, { mine: mine ? undefined : "1" })}
                aria-pressed={mine}
                className="flex items-center justify-between gap-2 rounded-xl bg-lav p-3 text-sm font-bold"
              >
                მხოლოდ ჩემს {device.name}-ზე
                <span
                  className={`relative h-6 w-10 flex-none rounded-full ${mine ? "bg-brand" : "bg-line"}`}
                >
                  <span
                    className={`absolute top-[3px] size-[18px] rounded-full bg-white ${mine ? "left-[19px]" : "left-[3px]"}`}
                  />
                </span>
              </Link>
            ) : (
              <Link href="/account/phone" className="rounded-xl bg-lav p-3 text-sm font-bold">
                მიუთითე შენი ტელეფონი და ნახე, რა ერგება →
              </Link>
            )}
            <Link
              href={hrefWith(sp, { stock: sp.stock === "1" ? undefined : "1" })}
              aria-pressed={sp.stock === "1"}
              className="flex items-center justify-between gap-2 rounded-xl border border-line p-3 text-sm font-bold"
            >
              მხოლოდ მარაგში
              <span
                className={`relative h-6 w-10 flex-none rounded-full ${sp.stock === "1" ? "bg-brand" : "bg-line"}`}
              >
                <span
                  className={`absolute top-[3px] size-[18px] rounded-full bg-white ${sp.stock === "1" ? "left-[19px]" : "left-[3px]"}`}
                />
              </span>
            </Link>
            {filters > 0 && (
              <Link href="/catalog" className="p-2 text-center text-sm font-bold text-brand">
                ფილტრების გასუფთავება
              </Link>
            )}
          </div>
        </details>
        <LinkSelect
          label="დალაგება"
          value={sort}
          icon={<IconSort />}
          className="max-w-[60%]"
          options={SORTS.map((s) => ({
            value: s.value,
            label: s.label,
            href: hrefWith(sp, { sort: s.value || undefined }),
          }))}
        />
      </div>

      {products.length ? (
        <ProductGrid cols={4}>
          {products.map((p) => (
            <ProductCard key={p.id} product={p} device={device} />
          ))}
        </ProductGrid>
      ) : (
        <EmptyState
          icon={<IconSearch />}
          title="ამ ფილტრით ნივთი ვერ მოიძებნა"
          text="შეცვალე ფილტრი ან ნახე ყველა პროდუქტი."
          action="ფილტრების გასუფთავება"
        />
      )}
    </div>
  );
}
