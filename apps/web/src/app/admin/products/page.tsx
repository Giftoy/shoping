import { adminListProducts } from "@kokrochina/api";
import { formatGel } from "@kokrochina/core";
import { getDb } from "@kokrochina/db";
import type { Metadata } from "next";
import Link from "next/link";
import { RowButton } from "@/components/forms";
import { ListFilter, str } from "@/components/panel/search";
import { Empty, PageHead, Pill, td, th } from "@/components/panel/shell";
import { setProductPublishedAction } from "@/server/admin-actions";
import { needAdmin } from "@/server/guards";

export const metadata: Metadata = { title: "პროდუქტები" };

export default async function AdminProducts({ searchParams }: PageProps<"/admin/products">) {
  const actor = await needAdmin();
  const sp = await searchParams;
  const products = await adminListProducts(getDb(), actor, { q: str(sp.q), limit: 100 });
  return (
    <>
      <PageHead title="პროდუქტები" />
      <ListFilter action="/admin/products" q={str(sp.q)} />
      {products.length === 0 ? (
        <Empty>ვერაფერი მოიძებნა.</Empty>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] border-collapse text-sm">
            <thead>
              <tr>
                <th className={th}>პროდუქტი</th>
                <th className={th}>მაღაზია</th>
                <th className={th}>ფასი</th>
                <th className={th}>მარაგი</th>
                <th className={th} />
              </tr>
            </thead>
            <tbody>
              {products.map((p) => (
                <tr key={p.id}>
                  <td className={td}>
                    <Link href={`/product/${p.slug}`} className="font-bold">
                      {p.name}
                    </Link>{" "}
                    {!p.published && <Pill>დამალული</Pill>}
                    <br />
                    <span className="text-muted">{p.category}</span>
                  </td>
                  <td className={td}>{p.shop.name}</td>
                  <td className={`${td} whitespace-nowrap`}>{formatGel(p.price)}</td>
                  <td className={td}>{p.variants.reduce((a, v) => a + v.stock, 0)}</td>
                  <td className={td}>
                    <form action={setProductPublishedAction.bind(null, p.id, !p.published)}>
                      <RowButton tone="outline">{p.published ? "დამალვა" : "გამოჩენა"}</RowButton>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
