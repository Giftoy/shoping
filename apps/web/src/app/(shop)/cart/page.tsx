import { formatGel } from "@kokrochina/core";
import { buttonClass } from "@kokrochina/ui";
import type { Metadata } from "next";
import Link from "next/link";
import { IconTrash } from "@/components/icons";
import { ProductVisual } from "@/components/product-visual";
import { clearTradeInAction, removeVariantAction, setQuantityAction } from "@/lib/actions";
import { loadCart } from "@/lib/cart";

export const metadata: Metadata = { title: "კალათა" };
export const dynamic = "force-dynamic";

export default async function CartPage() {
  const { summary, variants, tradeIn, shop } = await loadCart();

  if (summary.itemCount === 0) {
    return (
      <div className="wrap py-20 text-center">
        <h1 className="text-3xl font-extrabold">კალათა ცარიელია</h1>
        <Link href="/catalog" className={buttonClass("brand", "mt-6")}>
          ნახე კატალოგი
        </Link>
      </div>
    );
  }
  const step =
    "grid size-9 cursor-pointer place-items-center rounded-full border border-line text-lg font-bold hover:border-brand hover:text-brand";

  return (
    <div className="wrap grid max-w-5xl gap-8 py-[clamp(20px,4vw,48px)] md:grid-cols-[1.4fr_1fr]">
      <div>
        <h1 className="text-[clamp(26px,4vw,40px)] font-extrabold">კალათა ({summary.itemCount})</h1>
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
          {tradeIn && (
            <li className="grid grid-cols-[76px_minmax(0,1fr)_auto] items-center gap-3 rounded-[20px] border border-dashed border-brand/40 bg-lav p-3">
              <span className="grid aspect-square place-items-center rounded-2xl bg-bg text-2xl text-brand">
                ↺
              </span>
              <span className="min-w-0">
                <b className="block">{tradeIn.modelName}-ის ჩაბარება</b>
                <small className="text-muted">
                  კურიერი წაიღებს, საბოლოო ფასს შემოწმებისას დაადასტურებენ
                </small>
              </span>
              <span className="text-right">
                <b className="block text-brand">−{formatGel(summary.tradeInCredit)}</b>
                <form action={clearTradeInAction}>
                  <button type="submit" className="cursor-pointer text-[13px] text-muted underline">
                    გაუქმება
                  </button>
                </form>
              </span>
            </li>
          )}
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
        {summary.tradeInCredit > 0 && (
          <div className="mt-2 flex justify-between text-brand">
            <span>ჩაბარება</span>
            <b>−{formatGel(summary.tradeInCredit)}</b>
          </div>
        )}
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
