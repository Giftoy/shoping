import type { Metadata } from "next";
import Link from "next/link";
import { ProductCard, ProductGrid } from "@/components/product-card";
import { readFavorites } from "@/lib/cart";
import { getMyDevice } from "@/lib/device";
import { listProducts } from "@/lib/queries";

export const metadata: Metadata = { title: "რჩეულები", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function FavoritesPage() {
  const [ids, all, device] = await Promise.all([readFavorites(), listProducts(), getMyDevice()]);
  const products = ids.flatMap((id) => all.find((p) => p.id === id) ?? []);
  return (
    <div className="wrap py-[clamp(24px,4vw,52px)]">
      <h1 className="mb-5 text-[clamp(24px,3.2vw,34px)] leading-tight font-extrabold">რჩეულები</h1>
      {products.length ? (
        <ProductGrid>
          {products.map((p) => (
            <ProductCard key={p.id} product={p} device={device} />
          ))}
        </ProductGrid>
      ) : (
        <div className="rounded-2xl border border-dashed border-line p-10 text-center text-muted">
          ჯერ ცარიელია. დააჭირე ♡-ს ნებისმიერ ნივთზე და აქ შეინახება.{" "}
          <Link href="/catalog" className="font-bold text-brand">
            კატალოგი →
          </Link>
        </div>
      )}
    </div>
  );
}
