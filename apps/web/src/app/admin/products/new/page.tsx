import { listCategories } from "@kokrochina/api";
import { getDb } from "@kokrochina/db";
import type { Metadata } from "next";
import { PageHead } from "@/components/panel/shell";
import { ProductForm } from "@/components/product-form";
import { listDeviceModels } from "@/lib/queries";
import { needAdmin } from "@/server/guards";

export const metadata: Metadata = { title: "ახალი პროდუქტი" };

export default async function NewProductPage() {
  await needAdmin();
  const [models, categories] = await Promise.all([listDeviceModels(), listCategories(getDb())]);
  return (
    <>
      <PageHead title="ახალი პროდუქტი" sub="პროდუქტები" />
      <ProductForm
        models={models.map((m) => ({ slug: m.slug, name: m.name }))}
        categories={categories.map((c) => c.name).filter((c) => c !== "ტელეფონი")}
      />
    </>
  );
}
