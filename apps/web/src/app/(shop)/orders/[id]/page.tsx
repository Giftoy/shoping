import { getOrder, toAppError } from "@kokrochina/api";
import { formatGel } from "@kokrochina/core";
import { getDb } from "@kokrochina/db";
import { Button } from "@kokrochina/ui";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getActor } from "@/server/actor";
import { payAgainAction } from "@/server/checkout-actions";
import { guestOrderIds } from "@/server/guest-orders";

export const metadata: Metadata = { title: "შეკვეთა" };
export const dynamic = "force-dynamic";

const STATUS: Record<string, string> = {
  pending: "გადახდას ელოდება",
  paid: "გადახდილია",
  packing: "იფუთება",
  out_for_delivery: "გზაშია",
  delivered: "მიტანილია",
  returned: "დაბრუნებულია",
  cancelled: "გაუქმებულია",
};

export default async function OrderPage({ params }: PageProps<"/orders/[id]">) {
  const { id } = await params;
  let order: Awaited<ReturnType<typeof getOrder>>;
  try {
    order = await getOrder(getDb(), await getActor(), id, { guestOrderIds: await guestOrderIds() });
  } catch (err) {
    if (toAppError(err)?.code === "NOT_FOUND" || toAppError(err)?.code === "VALIDATION") notFound();
    throw err;
  }
  const canPay = order.status === "pending" && order.paymentMethod !== "cash";
  const trade = order.tradeIns[0];

  return (
    <div className="wrap max-w-3xl py-[clamp(24px,4vw,52px)]">
      <p className="text-muted">შეკვეთა #{order.number}</p>
      <h1 className="text-[clamp(30px,4.4vw,48px)] font-extrabold">
        {STATUS[order.status] ?? order.status}
      </h1>
      {order.status === "paid" && (
        <p className="mt-2 text-lg">მადლობა! კურიერი დღესვე 19:00-მდე მოვა.</p>
      )}
      {order.paymentMethod === "cash" && order.status === "pending" && (
        <p className="mt-2 text-lg">გადაიხდი კურიერთან. დღესვე 19:00-მდე.</p>
      )}

      {canPay && (
        <form action={payAgainAction.bind(null, order.id)} className="mt-5">
          <Button variant="brand">გადახდა · {formatGel(order.total)}</Button>
        </form>
      )}

      <div className="mt-8 grid gap-4">
        {order.shopOrders.map((so) => (
          <section key={so.id} className="rounded-[18px] border border-line p-4">
            <div className="flex justify-between gap-3">
              <b>{so.shop.name}</b>
              <span className="rounded-full bg-card px-2.5 py-0.5 text-xs font-bold">
                {STATUS[so.status] ?? so.status}
              </span>
            </div>
            {so.items.map((i) => (
              <div key={i.id} className="mt-2 flex justify-between gap-3 text-[15px]">
                <span>
                  {i.productName} · {i.label} × {i.quantity}
                </span>
                <span>{formatGel(i.unitPrice * i.quantity)}</span>
              </div>
            ))}
          </section>
        ))}
      </div>

      <div className="mt-6 grid gap-1 rounded-[18px] bg-card p-4 text-[15px]">
        <div className="flex justify-between">
          <span>ნივთები</span>
          <span>{formatGel(order.subtotal)}</span>
        </div>
        <div className="flex justify-between">
          <span>მიწოდება</span>
          <span>{order.delivery ? formatGel(order.delivery) : "უფასო"}</span>
        </div>
        {trade && (
          <div className="flex justify-between text-brand">
            <span>
              {trade.deviceModel.name}-ის ჩაბარება (
              {trade.status === "accepted" ? "დადასტურდა" : "კურიერი შეამოწმებს"})
            </span>
            <span>−{formatGel(order.tradeInCredit)}</span>
          </div>
        )}
        <div className="mt-2 flex justify-between border-t border-line pt-2 font-bold">
          <span>სულ</span>
          <span className="font-display">{formatGel(order.total)}</span>
        </div>
        <p className="mt-2 text-sm text-muted">
          {order.customerName} · {order.phone} · {order.address}
        </p>
      </div>
    </div>
  );
}
