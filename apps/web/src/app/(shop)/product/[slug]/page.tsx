import { formatGel } from "@molo/core";
import { Garment } from "@molo/ui";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SizePicker } from "@/components/add-buttons";
import { ProductCard, ProductGrid } from "@/components/product-card";
import { fitFor, getFitProfile } from "@/lib/fit";
import { getProduct, listProducts } from "@/lib/queries";

export const dynamic = "force-dynamic";

const SIZE_ORDER = ["XS", "S", "M", "L", "XL"];

export async function generateMetadata({
  params,
}: PageProps<"/product/[slug]">): Promise<Metadata> {
  const product = await getProduct((await params).slug);
  return { title: product?.name ?? "პროდუქტი" };
}

export default async function ProductPage({ params }: PageProps<"/product/[slug]">) {
  const { slug } = await params;
  const [product, profile] = await Promise.all([getProduct(slug), getFitProfile()]);
  if (!product) notFound();

  const fit = fitFor(profile, product.sizeChart);
  const sizes = [...product.variants].sort(
    (a, b) => SIZE_ORDER.indexOf(a.size) - SIZE_ORDER.indexOf(b.size),
  );
  const pairs = (await listProducts({ limit: 12 }))
    .filter((p) => p.id !== product.id && p.category !== product.category)
    .slice(0, 4);

  return (
    <>
      <div className="wrap grid gap-10 py-[clamp(24px,4vw,52px)] md:grid-cols-[1.1fr_1fr]">
        <div className="aspect-[4/5] overflow-hidden rounded-[20px]">
          <Garment kind={product.garment} color={product.color} />
        </div>
        <div>
          <div className="mb-2.5 text-sm text-muted">
            <Link href="/catalog">კატალოგი</Link> / {product.category}
          </div>
          <Link href={`/catalog?shop=${product.shop.slug}`} className="text-[15px] text-muted">
            {product.shop.name}
          </Link>
          <h1 className="text-[clamp(30px,4.4vw,48px)] font-extrabold">{product.name}</h1>
          <p className="mt-3.5 mb-1 font-display text-[28px] font-extrabold">
            {formatGel(product.price)}
            {product.compareAtPrice && (
              <s className="ml-2 text-lg font-normal text-muted">
                {formatGel(product.compareAtPrice)}
              </s>
            )}
          </p>
          {fit && (
            <div className="mt-3 rounded-2xl bg-blush px-3.5 py-3 text-[15px]">
              <b>შენთვის ზომა {fit.size}</b> · {fit.score}% მოგერგება ({product.shop.name}-ის
              ზომების ცხრილით, შენი პროფილი: {profile.label})
            </div>
          )}
          <SizePicker sizes={sizes} best={fit?.size} />
          {product.tryAtHome && (
            <div className="mt-2.5 rounded-2xl border border-line p-3.5 text-[15px]">
              <b className="block">მოსინჯე სახლში</b>
              <small className="text-[13px] text-muted">
                კურიერი 15 წუთი გელოდება, ზედმეტს უკან წაიღებს უფასოდ.
              </small>
            </div>
          )}
          {product.sameDay && (
            <div className="mt-2.5 rounded-2xl border border-line p-3.5 text-[15px]">
              <b className="block">თბილისში დღესვე</b>
              <small className="text-[13px] text-muted">
                ერთი კურიერი ყველა მაღაზიის ნივთისთვის.
              </small>
            </div>
          )}
          {product.description && (
            <p className="mt-5 border-t border-line pt-4 text-[15px]">{product.description}</p>
          )}
        </div>
      </div>
      {pairs.length > 0 && (
        <section className="wrap pb-[clamp(24px,4vw,52px)]">
          <h2 className="mb-[18px] text-[clamp(22px,2.6vw,28px)] font-extrabold">შეუხამე</h2>
          <ProductGrid>
            {pairs.map((p) => (
              <ProductCard key={p.id} product={p} profile={profile} />
            ))}
          </ProductGrid>
        </section>
      )}
    </>
  );
}
