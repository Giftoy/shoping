import { adminListProducts } from "@kokrochina/api";
import { formatGel } from "@kokrochina/core";
import { getDb } from "@kokrochina/db";
import type { Metadata } from "next";
import { RowButton } from "@/components/forms";
import { str } from "@/components/panel/search";
import { PageHead } from "@/components/panel/shell";
import { ProductVisual } from "@/components/product-visual";
import { setDiscountAction } from "@/server/admin-actions";
import { needAdmin } from "@/server/guards";

export const metadata: Metadata = { title: "ფასდაკლებები" };

const PRESETS = [0, 5, 10, 15, 20, 25, 30, 40, 50];

export default async function AdminDiscounts({ searchParams }: PageProps<"/admin/discounts">) {
  const actor = await needAdmin("products");
  const q = str((await searchParams).q);
  const products = await adminListProducts(getDb(), actor, { q, limit: 200 });
  const sorted = [...products].sort(
    (a, b) => Number(Boolean(b.compareAtPrice)) - Number(Boolean(a.compareAtPrice)),
  );
  const on = products.filter((p) => p.compareAtPrice).length;
  return (
    <>
      <PageHead
        title="ფასდაკლებები"
        sub={`${on} პროდუქტზე მოქმედებს. საიტზე „ფასდაკლებების“ ბლოკში ჩანს.`}
      />
      <form action="/admin/discounts" className="mb-4 max-w-md">
        <input
          name="q"
          type="search"
          defaultValue={q}
          placeholder="პროდუქტის ძებნა…"
          aria-label="ძებნა"
          className="w-full rounded-full border border-line px-4 py-2.5"
        />
      </form>
      <ul className="grid gap-2 md:grid-cols-2">
        {sorted.map((p) => {
          const regular = p.compareAtPrice ?? p.price;
          const pct = p.compareAtPrice ? Math.round(100 - (p.price / p.compareAtPrice) * 100) : 0;
          return (
            <li
              key={p.id}
              className="flex min-w-0 flex-wrap items-center gap-3 rounded-[20px] border border-line p-3"
            >
              <span className="block size-14 shrink-0 overflow-hidden rounded-xl bg-card">
                <ProductVisual product={p} />
              </span>
              <div className="min-w-0 flex-1">
                <b className="block truncate">{p.name}</b>
                <span className="text-sm">
                  {pct > 0 ? (
                    <>
                      <b className="text-brand">{formatGel(p.price)}</b>{" "}
                      <s className="text-muted">{formatGel(regular)}</s>{" "}
                      <span className="rounded-full bg-brand px-1.5 text-xs font-bold text-white">
                        −{pct}%
                      </span>
                    </>
                  ) : (
                    <span className="text-muted">{formatGel(regular)}</span>
                  )}
                </span>
              </div>
              <form
                action={setDiscountAction.bind(null, p.id)}
                className="ml-auto flex shrink-0 items-center gap-1.5"
              >
                <select
                  name="percent"
                  defaultValue={PRESETS.includes(pct) ? pct : 0}
                  aria-label={`${p.name}: ფასდაკლება`}
                  className="min-h-10 rounded-xl border border-line bg-bg px-2"
                >
                  {PRESETS.map((v) => (
                    <option key={v} value={v}>
                      {v === 0 ? "არა" : `−${v}%`}
                    </option>
                  ))}
                </select>
                <RowButton tone="ink">OK</RowButton>
              </form>
            </li>
          );
        })}
      </ul>
    </>
  );
}
