import { adminListProducts, adminProductCounts } from "@kokrochina/api";
import { getDb } from "@kokrochina/db";
import { buttonClass } from "@kokrochina/ui";
import type { Metadata } from "next";
import Link from "next/link";
import { ProductHelp } from "@/components/admin/help";
import { type ProductRow, ProductsTable } from "@/components/admin/products-table";
import { IconSearch } from "@/components/icons";
import { str } from "@/components/panel/search";
import { Empty, PageHead } from "@/components/panel/shell";
import { mediaUrl } from "@/lib/site";
import { needAdmin } from "@/server/guards";

export const metadata: Metadata = { title: "პროდუქტები" };

export default async function AdminProducts({ searchParams }: PageProps<"/admin/products">) {
  const actor = await needAdmin("products");
  const sp = await searchParams;
  const q = str(sp.q);
  const kind = sp.kind === "phone" || sp.kind === "accessory" ? sp.kind : undefined;
  const low = sp.stock === "low";
  const db = getDb();
  const [products, counts] = await Promise.all([
    adminListProducts(db, actor, { q, kind, limit: 200 }),
    adminProductCounts(db, actor),
  ]);
  const rows: ProductRow[] = products
    .map((p) => {
      const stock = p.variants.reduce((a, v) => a + v.stock, 0);
      return {
        id: p.id,
        name: p.name,
        sub: p.deviceModel
          ? p.variants.map((v) => v.label).join(" / ")
          : `${p.category}${p.variants.length > 1 ? ` · ${p.variants.length} ვარიანტი` : ""}`,
        brand: p.brand,
        category: p.category,
        price: p.price,
        compareAtPrice: p.compareAtPrice,
        stock,
        low: p.variants.some((v) => v.stock <= 2),
        singleStock: p.variants.length === 1 ? (p.variants[0]?.stock ?? 0) : null,
        published: p.published,
        cover: p.images[0] ? mediaUrl(p.images[0].mediaId) : null,
        art: p.art,
        color: p.color,
      };
    })
    .filter((r) => !low || r.low);

  const tab = (k: typeof kind, label: string, n: number) => {
    const on = kind === k && !low;
    const href = `/admin/products${k ? `?kind=${k}` : ""}`;
    return (
      <Link
        href={href as "/"}
        aria-current={on ? "page" : undefined}
        className={`inline-flex min-h-10 items-center rounded-full px-4 text-[15px] font-bold whitespace-nowrap ${on ? "bg-brand text-white" : "border border-line"}`}
      >
        {label} ({n})
      </Link>
    );
  };

  return (
    <>
      <PageHead
        title="პროდუქტების მართვა"
        action={
          <Link href="/admin/products/new" className={buttonClass("brand")}>
            + პროდუქტის დამატება
          </Link>
        }
      />
      {sp.added && (
        <p
          role="status"
          className="mb-4 rounded-xl bg-[#dcf3e6] px-3.5 py-3 text-[15px] text-[#145f37]"
        >
          ✓ ნივთი დაემატა
        </p>
      )}
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="-mx-1 flex gap-2 overflow-x-auto px-1 [scrollbar-width:none]">
          {tab(undefined, "ყველა", counts.all)}
          {tab("phone", "ტელეფონები", counts.phones)}
          {tab("accessory", "აქსესუარები", counts.accessories)}
          <Link
            href="/admin/products?stock=low"
            className={`inline-flex min-h-10 items-center rounded-full px-4 text-[15px] font-bold whitespace-nowrap ${low ? "bg-brand text-white" : "border border-line"}`}
          >
            მცირე მარაგი
          </Link>
        </div>
        <form action="/admin/products" className="w-full sm:ml-auto sm:w-72">
          {kind && <input type="hidden" name="kind" value={kind} />}
          <label className="flex items-center gap-2 rounded-full border border-line px-4 py-2.5">
            <IconSearch />
            <input
              name="q"
              type="search"
              defaultValue={q}
              placeholder="პროდუქტის ძებნა…"
              aria-label="პროდუქტის ძებნა"
              className="w-full min-w-0 bg-transparent outline-none"
            />
          </label>
        </form>
      </div>
      {rows.length === 0 ? (
        <Empty>{q || low ? "ვერაფერი მოიძებნა." : "ჯერ პროდუქტი არ არის. დაამატე პირველი."}</Empty>
      ) : (
        <ProductsTable rows={rows} />
      )}
      <div className="mt-8">
        <ProductHelp />
      </div>
      <Link
        href="/admin/products/new"
        aria-label="ახალი პროდუქტი"
        className="fixed right-4 bottom-[calc(20px+env(safe-area-inset-bottom))] z-30 grid size-14 place-items-center rounded-full bg-brand text-3xl text-white shadow-lg md:hidden"
      >
        +
      </Link>
    </>
  );
}
