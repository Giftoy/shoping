import { formatGel } from "@kokrochina/core";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { CheckoutForm } from "@/components/checkout-form";
import { getSession } from "@/lib/auth";
import { loadCart } from "@/lib/cart";

export const metadata: Metadata = { title: "გაფორმება" };
export const dynamic = "force-dynamic";

export default async function CheckoutPage() {
  const [{ summary, tradeIn }, session] = await Promise.all([
    loadCart(),
    getSession().catch(() => null),
  ]);
  if (summary.itemCount === 0) redirect("/cart");

  return (
    <div className="wrap grid gap-10 py-[clamp(24px,4vw,52px)] md:grid-cols-[1.3fr_1fr]">
      <div>
        <h1 className="mb-6 text-[clamp(30px,4.4vw,48px)] font-extrabold">გაფორმება</h1>
        <CheckoutForm
          idempotencyKey={crypto.randomUUID()}
          defaults={{ name: session?.user.name }}
        />
      </div>
      <aside className="h-fit rounded-[18px] border border-line p-5">
        <h2 className="mb-3 font-bold">შეკვეთა</h2>
        {summary.groups.map((g) => (
          <div key={g.shopId} className="mb-3">
            <p className="text-[13px] font-bold text-muted">{g.shopName}</p>
            {g.lines.map((l) => (
              <div key={l.variantId} className="flex justify-between gap-3 text-[15px]">
                <span>
                  {l.productName} · {l.label} × {l.quantity}
                </span>
                <span className="whitespace-nowrap">{formatGel(l.unitPrice * l.quantity)}</span>
              </div>
            ))}
          </div>
        ))}
        <div className="mt-3 flex justify-between border-t border-line pt-3">
          <span>მიწოდება</span>
          <span>{summary.delivery ? formatGel(summary.delivery) : "უფასო"}</span>
        </div>
        {tradeIn && (
          <div className="mt-1 flex justify-between text-brand">
            <span>{tradeIn.modelName}-ის ჩაბარება</span>
            <span>−{formatGel(summary.tradeInCredit)}</span>
          </div>
        )}
        <div className="mt-3 flex justify-between border-t border-line pt-3 font-bold">
          <span>სულ</span>
          <span className="font-display">{formatGel(summary.total)}</span>
        </div>
        <p className="mt-2 text-[13px] text-muted">
          ფასები და მარაგი დადასტურებისას კიდევ ერთხელ მოწმდება.
        </p>
      </aside>
    </div>
  );
}
