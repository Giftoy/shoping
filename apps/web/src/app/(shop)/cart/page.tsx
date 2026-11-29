import { DELIVERY_FEE, FREE_DELIVERY_FROM, formatGel } from "@kokrochina/core";
import { Button, buttonClass, DeviceArt } from "@kokrochina/ui";
import type { Metadata } from "next";
import Link from "next/link";
import { clearTradeInAction, removeVariantAction } from "@/lib/actions";
import { loadCart } from "@/lib/cart";

export const metadata: Metadata = { title: "კალათა" };
export const dynamic = "force-dynamic";

export default async function CartPage() {
  const { summary, variants, tradeIn } = await loadCart();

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

  return (
    <div className="wrap grid gap-10 py-[clamp(24px,4vw,52px)] md:grid-cols-[1.4fr_1fr]">
      <div>
        <h1 className="text-[clamp(30px,4.4vw,48px)] font-extrabold">კალათა</h1>
        <p className="mt-2 text-muted">
          {summary.groups.length} მაღაზია, ერთი შეკვეთა, ერთი კურიერი.
        </p>
        {summary.groups.map((g) => (
          <section key={g.shopId}>
            <h2 className="mt-6 text-[13px] font-bold text-muted">{g.shopName}</h2>
            {g.lines.map((l) => {
              const v = variants.find((x) => x.id === l.variantId);
              return (
                <div
                  key={l.variantId}
                  className="grid grid-cols-[64px_1fr_auto] items-center gap-3 border-b border-line py-2.5 text-[15px]"
                >
                  <div className="aspect-[4/5] overflow-hidden rounded-[10px]">
                    {v && <DeviceArt kind={v.product.art} color={v.product.color} />}
                  </div>
                  <div>
                    <b className="block">{l.productName}</b>
                    <small className="text-muted">
                      {l.label} · {l.quantity} ც.
                    </small>
                  </div>
                  <div className="text-right">
                    <b className="block font-display">{formatGel(l.unitPrice * l.quantity)}</b>
                    <form action={removeVariantAction.bind(null, l.variantId)}>
                      <button
                        type="submit"
                        className="cursor-pointer text-[13px] text-muted underline"
                      >
                        წაშლა
                      </button>
                    </form>
                  </div>
                </div>
              );
            })}
          </section>
        ))}
        {tradeIn && (
          <div className="mt-4 grid grid-cols-[64px_1fr_auto] items-center gap-3 border-b border-line py-2.5 text-[15px]">
            <div className="grid aspect-[4/5] place-items-center rounded-[10px] bg-blush text-2xl">
              ↺
            </div>
            <div>
              <b className="block">{tradeIn.modelName}-ის ჩაბარება</b>
              <small className="text-muted">
                კურიერი წაიღებს · საბოლოო ფასს მაღაზია შემოწმებისას ადასტურებს
              </small>
            </div>
            <div className="text-right">
              <b className="block font-display text-brand">−{formatGel(summary.tradeInCredit)}</b>
              <form action={clearTradeInAction}>
                <button type="submit" className="cursor-pointer text-[13px] text-muted underline">
                  გაუქმება
                </button>
              </form>
            </div>
          </div>
        )}
      </div>
      <aside className="h-fit rounded-[18px] border border-line p-5">
        <div className="flex justify-between">
          <span>ნივთები</span>
          <span>{formatGel(summary.subtotal)}</span>
        </div>
        <div className="mt-2 flex justify-between">
          <span>მიწოდება (ერთი კურიერი)</span>
          <span>{summary.delivery ? formatGel(summary.delivery) : "უფასო"}</span>
        </div>
        {summary.tradeInCredit > 0 && (
          <div className="mt-2 flex justify-between text-brand">
            <span>ჩაბარება</span>
            <span>−{formatGel(summary.tradeInCredit)}</span>
          </div>
        )}
        {summary.delivery > 0 && (
          <p className="mt-2 text-[13px] text-muted">
            {formatGel(FREE_DELIVERY_FROM - summary.subtotal)} კიდევ და მიწოდება უფასოა (ჩვეულებრივ{" "}
            {formatGel(DELIVERY_FEE)}).
          </p>
        )}
        <div className="mt-4 flex justify-between border-t border-line pt-4 font-bold">
          <span>სულ</span>
          <span className="font-display">{formatGel(summary.total)}</span>
        </div>
        <p className="mt-1.5 text-sm text-muted">
          დღესვე 19:00-მდე · ან 12 × {formatGel(Math.ceil(summary.total / 1200) * 100)} განვადებით
        </p>
        <Button
          variant="brand"
          className="mt-5 w-full"
          disabled
          title="გადახდა შემდეგ ეტაპზე (BOG / TBC)"
        >
          გაფორმება · მალე
        </Button>
      </aside>
    </div>
  );
}
