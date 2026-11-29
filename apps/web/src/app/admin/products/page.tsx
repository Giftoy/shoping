import { adminListProducts } from "@kokrochina/api";
import { formatGel } from "@kokrochina/core";
import { getDb } from "@kokrochina/db";
import { buttonClass, DeviceArt } from "@kokrochina/ui";
import type { Metadata } from "next";
import Link from "next/link";
import { RowButton } from "@/components/forms";
import { ListFilter, str } from "@/components/panel/search";
import { card, Empty, PageHead, Pill } from "@/components/panel/shell";
import { saveStockAction, setProductPublishedAction } from "@/server/admin-actions";
import { needAdmin } from "@/server/guards";

export const metadata: Metadata = { title: "პროდუქტები და მარაგი" };

export default async function AdminProducts({ searchParams }: PageProps<"/admin/products">) {
  const actor = await needAdmin();
  const q = str((await searchParams).q);
  const products = await adminListProducts(getDb(), actor, { q, limit: 200 });
  return (
    <>
      <PageHead
        title="პროდუქტები და მარაგი"
        sub={`${products.length} პროდუქტი`}
        action={
          <Link href="/admin/products/new" className={buttonClass("brand")}>
            + ახალი პროდუქტი
          </Link>
        }
      />
      <ListFilter action="/admin/products" q={q} />
      {products.length === 0 ? (
        <Empty>{q ? "ვერაფერი მოიძებნა." : "ჯერ პროდუქტი არ არის. დაამატე პირველი."}</Empty>
      ) : (
        <div className="grid gap-3">
          {products.map((p) => {
            const stock = p.variants.reduce((a, v) => a + v.stock, 0);
            return (
              <section key={p.id} className={`${card} grid gap-3 md:grid-cols-[64px_1fr_auto]`}>
                <div className="hidden aspect-[4/5] overflow-hidden rounded-[10px] md:block">
                  <DeviceArt kind={p.art} color={p.color} />
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link href={`/product/${p.slug}`} className="font-bold">
                      {p.name}
                    </Link>
                    {p.published ? <Pill tone="green">გამოქვეყნებული</Pill> : <Pill>დამალული</Pill>}
                    {stock === 0 ? (
                      <Pill tone="red">ამოიწურა</Pill>
                    ) : (
                      p.variants.some((v) => v.stock <= 2) && (
                        <Pill tone="yellow">მცირე მარაგი</Pill>
                      )
                    )}
                  </div>
                  <p className="text-sm text-muted">
                    {p.category} · {formatGel(p.price)}
                    {p.fits.length > 0 &&
                      ` · ერგება: ${p.fits.includes("*") ? "ყველას" : p.fits.join(", ")}`}
                    {p.deviceModel && ` · მოდელი: ${p.deviceModel.name}`}
                  </p>
                  <form action={saveStockAction} className="mt-2 flex flex-wrap items-end gap-2">
                    {p.variants.map((v) => (
                      <label key={v.id} className="grid gap-0.5 text-xs text-muted">
                        {v.label}
                        <input type="hidden" name="variantId" value={v.id} />
                        <input
                          name="stock"
                          type="number"
                          min={0}
                          defaultValue={v.stock}
                          aria-label={`${v.label} მარაგი`}
                          className="w-20 rounded-lg border border-line bg-bg px-2 py-1.5 text-sm text-ink"
                        />
                      </label>
                    ))}
                    <RowButton tone="outline">მარაგის შენახვა</RowButton>
                  </form>
                </div>
                <form
                  action={setProductPublishedAction.bind(null, p.id, !p.published)}
                  className="self-start"
                >
                  <RowButton tone={p.published ? "outline" : "ink"}>
                    {p.published ? "დამალვა" : "გამოქვეყნება"}
                  </RowButton>
                </form>
              </section>
            );
          })}
        </div>
      )}
    </>
  );
}
