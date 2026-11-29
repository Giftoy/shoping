import { listCategories } from "@kokrochina/api";
import { eq, getDb, schema } from "@kokrochina/db";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionForm, field, labelCls } from "@/components/forms";
import { PhotoGrid } from "@/components/panel/photo-grid";
import { card, PageHead } from "@/components/panel/shell";
import { updateProductAction } from "@/server/admin-actions";
import { needAdmin } from "@/server/guards";

export const metadata: Metadata = { title: "პროდუქტის რედაქტირება" };

const counter = "text-xs font-normal text-muted";

export default async function EditProductPage({
  params,
  searchParams,
}: PageProps<"/admin/products/[id]">) {
  await needAdmin("products");
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const product = await getDb().query.products.findFirst({
    where: eq(schema.products.id, id),
    with: {
      images: { orderBy: (i, { asc }) => asc(i.position), columns: { mediaId: true } },
      deviceModel: { columns: { name: true } },
    },
  });
  if (!product) notFound();
  const categories = (await listCategories(getDb())).map((c) => c.name);
  const sp = await searchParams;
  const photoFailed = sp.photo === "failed";
  const lari = (t: number | null) => (t == null ? "" : String(t / 100));

  return (
    <>
      <PageHead
        title={product.name}
        sub={
          <Link href="/admin/products" className="text-brand">
            ← პროდუქტები
          </Link>
        }
        action={
          <Link href={`/product/${product.slug}`} className="text-sm font-bold text-brand">
            საიტზე ნახვა ↗
          </Link>
        }
      />
      {sp.copied && (
        <p
          role="status"
          className="mb-4 rounded-xl bg-[#dcf3e6] px-3.5 py-3 text-[15px] text-[#145f37]"
        >
          ✓ ასლი შეიქმნა და დამალულია. შეცვალე სახელი, ფოტოები და მარაგი, მერე ჩართე „გამოქვეყნება“.
        </p>
      )}
      {photoFailed && (
        <p role="alert" className="mb-4 rounded-xl bg-blush px-3.5 py-3 text-[15px] text-brand">
          ნივთი დაემატა, მაგრამ ზოგი ფოტო ვერ აიტვირთა. დაამატე ქვემოთ.
        </p>
      )}

      <section className={`${card} mb-4`}>
        <h2 className="mb-1 font-bold">ფოტოები</h2>
        <p className="mb-3 text-sm text-muted">
          პირველი ფოტო მთავარია: ის ჩანს კატალოგში და სოციალურ ქსელებში გაზიარებისას. ფოტო
          ავტომატურად მცირდება ატვირთვამდე.
        </p>
        <PhotoGrid productId={product.id} ids={product.images.map((i) => i.mediaId)} />
      </section>

      <ActionForm action={updateProductAction.bind(null, product.id)} submit="შენახვა">
        <section className={`${card} grid gap-3`}>
          <h2 className="font-bold">ძირითადი</h2>
          <label className={labelCls}>
            სახელი
            <input name="name" required defaultValue={product.name} className={field} />
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className={labelCls}>
              ბრენდი
              <input
                name="brand"
                maxLength={40}
                defaultValue={product.brand ?? ""}
                className={field}
              />
            </label>
            <label className={labelCls}>
              კატეგორია
              <select name="category" required defaultValue={product.category} className={field}>
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>
            <label className={labelCls}>
              გარანტია, თვე
              <input
                name="warrantyMonths"
                type="number"
                min={0}
                max={60}
                defaultValue={product.warrantyMonths}
                className={field}
              />
            </label>
            <label className={labelCls}>
              ფასი, ₾
              <input
                name="price"
                type="number"
                min={1}
                step="0.01"
                required
                defaultValue={lari(product.price)}
                inputMode="decimal"
                className={field}
              />
            </label>
            <label className={labelCls}>
              ძველი ფასი, ₾ <span className={counter}>ფასდაკლებისთვის, არასავალდებულო</span>
              <input
                name="compareAtPrice"
                type="number"
                min={0}
                step="0.01"
                defaultValue={lari(product.compareAtPrice)}
                inputMode="decimal"
                className={field}
              />
            </label>
          </div>
          <label className={labelCls}>
            აღწერა
            <textarea
              name="description"
              rows={5}
              defaultValue={product.description ?? ""}
              className={field}
            />
          </label>
          <label className="flex items-center gap-2.5 text-[15px]">
            <input
              type="checkbox"
              name="published"
              defaultChecked={product.published}
              className="size-5"
            />
            გამოქვეყნებულია საიტზე
          </label>
        </section>

        <section className={`${card} grid gap-3`}>
          <h2 className="font-bold">SEO</h2>
          <label className={labelCls}>
            მისამართი (slug) <span className={counter}>/product/…, ლათინური ასოები და ტირე</span>
            <input
              name="slug"
              required
              pattern="[a-z0-9]+(-[a-z0-9]+)*"
              defaultValue={product.slug}
              className={field}
            />
          </label>
          <label className={labelCls}>
            სათაური Google-ში <span className={counter}>მაქს. 70 სიმბოლო, ცარიელი = სახელი</span>
            <input
              name="seoTitle"
              maxLength={70}
              defaultValue={product.seoTitle ?? ""}
              placeholder={product.name}
              className={field}
            />
          </label>
          <label className={labelCls}>
            აღწერა Google-ში <span className={counter}>მაქს. 170 სიმბოლო</span>
            <textarea
              name="seoDescription"
              maxLength={170}
              rows={3}
              defaultValue={product.seoDescription ?? ""}
              placeholder={product.description?.slice(0, 160) ?? ""}
              className={field}
            />
          </label>
        </section>
      </ActionForm>
    </>
  );
}
