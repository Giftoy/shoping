import type { Metadata } from "next";
import { CompareTable } from "@/components/compare-table";
import { toComparePhones } from "@/lib/compare";
import { listProducts } from "@/lib/queries";

export const metadata: Metadata = { title: "შედარება" };
export const dynamic = "force-dynamic";

export default async function ComparePage() {
  const products = await listProducts({ category: "ტელეფონი" });
  return (
    <div className="wrap py-[clamp(24px,4vw,52px)]">
      <h1 className="text-[clamp(30px,4.4vw,48px)] font-extrabold">შეადარე ტელეფონები</h1>
      <p className="mt-2 mb-6 text-muted">
        სამამდე მოდელი გვერდიგვერდ: ეკრანი, კამერა, ბატარეა და ფასი.
      </p>
      <CompareTable phones={toComparePhones(products)} />
    </div>
  );
}
