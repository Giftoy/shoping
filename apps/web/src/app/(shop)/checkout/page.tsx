import { formatGel } from "@kokrochina/core";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { CheckoutForm } from "@/components/checkout-form";
import { getSession } from "@/lib/auth";
import { loadCart } from "@/lib/cart";

export const metadata: Metadata = { title: "გაფორმება" };
export const dynamic = "force-dynamic";

export default async function CheckoutPage({ searchParams }: PageProps<"/checkout">) {
  const pay = (await searchParams).pay;
  const [{ summary, tradeIn, shop }, session] = await Promise.all([
    loadCart(),
    getSession().catch(() => null),
  ]);
  if (summary.itemCount === 0) redirect("/cart");

  return (
    <div className="wrap grid gap-10 py-[clamp(24px,4vw,52px)] md:grid-cols-[1.3fr_1fr] max-w-5xl">
      <div>
        <h1 className="mb-5 text-[clamp(26px,4vw,40px)] font-extrabold">შეკვეთის გაფორმება</h1>
        <CheckoutForm
          idempotencyKey={crypto.randomUUID()}
          defaults={{ name: session?.user.name }}
          shop={shop}
          subtotal={summary.subtotal}
          tradeInCredit={summary.tradeInCredit}
          initialPay={pay === "installment" && shop.installmentEnabled ? "installment" : undefined}
        />
      </div>
      <aside className="h-fit rounded-[18px] border border-line p-5">
        <h2 className="mb-3 font-bold">შეკვეთა</h2>
        {summary.lines.map((l) => (
          <div key={l.variantId} className="flex justify-between gap-3 text-[15px]">
            <span>
              {l.productName} · {l.label} × {l.quantity}
            </span>
            <span className="whitespace-nowrap">{formatGel(l.unitPrice * l.quantity)}</span>
          </div>
        ))}
        <div className="mt-3 flex justify-between border-t border-line pt-3 text-[15px]">
          <span>ნივთები</span>
          <span>{formatGel(summary.subtotal)}</span>
        </div>
        <p className="text-[13px] text-muted">
          მიწოდება: კურიერი {summary.delivery ? formatGel(summary.delivery) : "უფასო"}
          {shop.pickupEnabled && ", გატანა უფასოა"}
        </p>
        {tradeIn && (
          <div className="mt-1 flex justify-between text-brand">
            <span>{tradeIn.modelName}-ის ჩაბარება</span>
            <span>−{formatGel(summary.tradeInCredit)}</span>
          </div>
        )}
        <p className="mt-2 text-[13px] text-muted">
          ფასები და მარაგი დადასტურებისას კიდევ ერთხელ მოწმდება.
        </p>
      </aside>
    </div>
  );
}
