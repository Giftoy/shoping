import { formatGel } from "@kokrochina/core";
import { buttonClass } from "@kokrochina/ui";
import type { Metadata } from "next";
import { EmptyState } from "@/components/empty-state";
import { IconCart, IconTrash } from "@/components/icons";
import Link from "@/components/link";
import { ProductVisual } from "@/components/product-visual";
import { removeVariantAction, setQuantityAction } from "@/lib/actions";
import { loadCart } from "@/lib/cart";

export const metadata: Metadata = { title: "კალათა" };
export const dynamic = "force-dynamic";

export default async function CartPage() {
  const { summary, variants, shop } = await loadCart();

  if (summary.itemCount === 0) {
    return (
      <div className="wrap py-[clamp(24px,4vw,52px)]">
        <EmptyState
          icon={<IconCart />}
          title="კალათა ცარიელია"
          text="დაამატე ნივთები კატალოგიდან და აქ გამოჩნდება."
        />
      </div>
    );
  }
  const step =
    "grid size-9 cursor-pointer place-items-center rounded-full border border-line text-lg font-bold hover:border-brand hover:text-brand";

  return (
    <div className="wrap grid max-w-5xl gap-8 py-[clamp(20px,4vw,48px)] md:grid-cols-[1.4fr_1fr]">
      <div>
        <h1 className="text-[clamp(24px,3.2vw,34px)] leading-tight font-extrabold">
          კალათა ({summary.itemCount})
        </h1>
        <ul className="mt-4 grid gap-3">
          {summary.lines.map((l) => {
            const v = variants.find((x) => x.id === l.variantId);
            return (
              <li
                key={l.variantId}
                className="grid grid-cols-[76px_minmax(0,1fr)] gap-3 rounded-[20px] border border-line bg-bg p-3 shadow-[0_2px_12px_rgba(20,10,60,.04)]"
              >
                <Link
                  href={`/product/${v?.product.slug ?? ""}` as "/"}
                  className="aspect-square overflow-hidden rounded-2xl bg-lav"
                >
                  {v && <ProductVisual product={v.product} />}
                </Link>
                <div className="grid gap-1">
                  <div className="flex items-start justify-between gap-2">
                    <span className="min-w-0">
                      <b className="block leading-tight">{l.productName}</b>
                      <small className="text-muted">{l.label}</small>
                    </span>
                    <form action={removeVariantAction.bind(null, l.variantId)}>
                      <button
                        type="submit"
                        aria-label={`${l.productName}: წაშლა`}
                        className="grid size-9 cursor-pointer place-items-center rounded-full text-muted hover:text-sale"
                      >
                        <IconTrash />
                      </button>
                    </form>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <b className="text-lg font-extrabold">{formatGel(l.unitPrice * l.quantity)}</b>
                    <div className="flex items-center gap-2">
                      <form action={setQuantityAction.bind(null, l.variantId, l.quantity - 1)}>
                        <button type="submit" aria-label="ერთით ნაკლები" className={step}>
                          −
                        </button>
                      </form>
                      <span className="w-5 text-center font-bold">{l.quantity}</span>
                      <form action={setQuantityAction.bind(null, l.variantId, l.quantity + 1)}>
                        <button
                          type="submit"
                          aria-label="ერთით მეტი"
                          disabled={l.quantity >= 10}
                          className={step}
                        >
                          +
                        </button>
                      </form>
                    </div>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
      <aside className="h-fit rounded-[24px] border border-line bg-bg p-5 shadow-[0_8px_30px_rgba(20,10,60,.06)] md:sticky md:top-40">
        <div className="flex justify-between">
          <span className="text-muted">ჯამი</span>
          <b>{formatGel(summary.subtotal)}</b>
        </div>
        <div className="mt-2 flex justify-between">
          <span className="text-muted">მიტანის საფასური</span>
          <b className={summary.delivery ? "" : "text-ok"}>
            {summary.delivery ? formatGel(summary.delivery) : "უფასო"}
          </b>
        </div>
        {summary.delivery > 0 && shop.freeDeliveryFrom > summary.subtotal && (
          <p className="mt-2 rounded-xl bg-lav px-3 py-2 text-[13px]">
            კიდევ {formatGel(shop.freeDeliveryFrom - summary.subtotal)} და მიტანა უფასოა
          </p>
        )}
        <div className="mt-4 flex items-baseline justify-between border-t border-line pt-4">
          <b className="text-lg">სულ</b>
          <b className="text-2xl font-extrabold">{formatGel(summary.total)}</b>
        </div>
        {shop.installmentEnabled && (
          <p className="mt-1 text-sm text-muted">
            ან {shop.installmentMonths} ×{" "}
            {formatGel(Math.ceil(summary.total / shop.installmentMonths / 100) * 100)} განვადებით
          </p>
        )}
        <Link href="/checkout" className={buttonClass("brand", "mt-5 w-full")}>
          შეკვეთის გაფორმება →
        </Link>
      </aside>
    </div>
  );
}
