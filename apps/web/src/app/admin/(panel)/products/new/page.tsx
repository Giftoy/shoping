import { listCategories } from "@kokrochina/api";
import { getDb, isNotNull, schema } from "@kokrochina/db";
import type { Metadata } from "next";
import { PageHead } from "@/components/panel/shell";
import { ProductForm } from "@/components/product-form";
import { listDeviceModels } from "@/lib/queries";
import { needAdmin } from "@/server/guards";

export const metadata: Metadata = { title: "ახალი პროდუქტი" };

export default async function NewProductPage() {
  await needAdmin("products");
  const db = getDb();
  const [models, categories, brands] = await Promise.all([
    listDeviceModels(),
    listCategories(db),
    db
      .selectDistinct({ b: schema.products.brand })
      .from(schema.products)
      .where(isNotNull(schema.products.brand)),
  ]);
  return (
    <>
      <PageHead title="ახალი პროდუქტი" sub="პროდუქტები" />
      <ProductForm
        models={models.map((m) => ({ slug: m.slug, name: m.name }))}
        categories={categories.map((c) => c.name).filter((c) => c !== "ტელეფონი")}
        brands={brands
          .map((r) => r.b ?? "")
          .filter(Boolean)
          .sort()}
      />
    </>
  );
}
