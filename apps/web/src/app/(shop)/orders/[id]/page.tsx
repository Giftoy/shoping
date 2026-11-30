import { getOrder, paymentsReady, toAppError } from "@kokrochina/api";
import { formatGel } from "@kokrochina/core";
import { getDb } from "@kokrochina/db";
import { Button, buttonClass } from "@kokrochina/ui";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { IconBag } from "@/components/icons";
import Link from "@/components/link";
import { getShop } from "@/lib/site";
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

export default async function OrderPage({ params, searchParams }: PageProps<"/orders/[id]">) {
  const { id } = await params;
  const fresh = (await searchParams).new === "1";
  const shop = await getShop();
  let order: Awaited<ReturnType<typeof getOrder>>;
  try {
    order = await getOrder(getDb(), await getActor(), id, { guestOrderIds: await guestOrderIds() });
  } catch (err) {
    if (toAppError(err)?.code === "NOT_FOUND" || toAppError(err)?.code === "VALIDATION") notFound();
    throw err;
  }
  const online = order.paymentMethod === "card" || order.paymentMethod === "installment";
  // Without a connected bank an online-payment order waits for the shop to call.
  const canPay = order.status === "pending" && online && paymentsReady();
  const placed = order.status === "paid" || (order.status === "pending" && !canPay);
  const trade = order.tradeIns[0];

  return (
    <div className="wrap max-w-3xl py-[clamp(24px,4vw,52px)]">
      {placed && (fresh || order.status === "paid") ? (
        <div className="grid justify-items-center rounded-[24px] bg-card px-4 py-8 text-center">
          <span className="grid size-20 place-items-center rounded-[24px] bg-brand text-white shadow-lg [&_svg]:size-10">
            <IconBag />
          </span>
          <h1 className="mt-4 text-[clamp(24px,3.2vw,34px)] leading-tight font-extrabold">
            შეკვეთა მიღებულია!
          </h1>
          <p className="mt-1 text-muted">
            შეკვეთის ნომერი: <b className="text-ink">#{order.number}</b>
          </p>
          <p className="mt-3 max-w-md text-[15px]">
            {order.fulfillment === "pickup"
              ? `გაიტანე მაღაზიიდან: ${shop.pickupAddress}${shop.pickupHours ? ` (${shop.pickupHours})` : ""}. მზადყოფნისას დაგიკავშირდებით.`
              : order.paymentMethod === "cash"
                ? `გადაიხდი კურიერთან. ${shop.courierNote}.`
                : online && order.status === "pending"
                  ? order.paymentMethod === "installment"
                    ? "განვადების გასაფორმებლად მალე დაგიკავშირდებით."
                    : "გადახდის დეტალებისთვის მალე დაგიკავშირდებით."
                  : `კურიერი მოგიტანს. ${shop.courierNote}.`}
          </p>
          {order.paymentMethod === "transfer" && shop.transferDetails && (
            <div className="mt-4 w-full max-w-md rounded-2xl border border-line bg-bg p-4 text-left text-[15px]">
              <b className="block">გადარიცხვის რეკვიზიტები</b>
              <p className="mt-1 whitespace-pre-line">{shop.transferDetails}</p>
              <p className="mt-2 text-sm text-muted">
                დანიშნულებაში მიუთითე: შეკვეთა #{order.number}
              </p>
            </div>
          )}
          <div className="mt-5 grid w-full max-w-sm gap-2">
            <a href="#details" className={buttonClass("primary")}>
              შეკვეთის დეტალები
            </a>
            <Link href="/" className={buttonClass("secondary")}>
              მთავარ გვერდზე დაბრუნება
            </Link>
          </div>
        </div>
      ) : (
        <>
          <p className="text-muted">შეკვეთა #{order.number}</p>
          <h1 className="text-[clamp(24px,3.2vw,34px)] leading-tight font-extrabold">
            {STATUS[order.status] ?? order.status}
          </h1>
        </>
      )}

      {canPay && (
        <form action={payAgainAction.bind(null, order.id)} className="mt-5">
          <Button variant="brand">გადახდა · {formatGel(order.total)}</Button>
        </form>
      )}

      <section id="details" className="mt-8 scroll-mt-28 rounded-[20px] border border-line p-4">
        {order.items.map((i) => (
          <div key={i.id} className="mt-2 flex justify-between gap-3 text-[15px] first:mt-0">
            <span>
              {i.productName} · {i.label} × {i.quantity}
              {i.returned && <span className="text-muted"> · დაბრუნებული</span>}
            </span>
            <span>{formatGel(i.unitPrice * i.quantity)}</span>
          </div>
        ))}
      </section>

      <div className="mt-6 grid gap-1 rounded-[20px] bg-card p-4 text-[15px]">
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
          <span className="font-extrabold">{formatGel(order.total)}</span>
        </div>
        <p className="mt-2 text-sm text-muted">
          {order.customerName} · {order.phone} · {order.address}
        </p>
      </div>
    </div>
  );
}
