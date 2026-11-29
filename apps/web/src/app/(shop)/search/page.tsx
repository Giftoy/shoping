import type { Metadata } from "next";
import { CategoryRow } from "@/components/category-row";
import { SearchBox } from "@/components/search-box";
import { listCategories } from "@/lib/queries";

export const metadata: Metadata = { title: "ძებნა" };

/** Phones' search tab: a query box and the categories to browse. */
export default async function SearchPage() {
  const categories = await listCategories();
  return (
    <div className="wrap grid gap-6 py-5">
      <h1 className="text-[clamp(24px,3.2vw,34px)] leading-tight font-extrabold">ძებნა</h1>
      <SearchBox autoFocus />
      <section className="grid gap-3">
        <h2 className="text-lg font-bold">კატეგორიები</h2>
        <CategoryRow
          categories={categories}
          withAll
          hrefFor={(c) => (c ? `/catalog?category=${encodeURIComponent(c)}` : "/catalog")}
        />
      </section>
    </div>
  );
}
