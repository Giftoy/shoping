import { adminListOrders } from "@kokrochina/api";
import { formatGel, nextStatuses } from "@kokrochina/core";
import { getDb } from "@kokrochina/db";
import type { Metadata } from "next";
import { RowButton } from "@/components/forms";
import Link from "@/components/link";
import { ListFilter, str } from "@/components/panel/search";
import { card, Empty, PageHead, Pill } from "@/components/panel/shell";
import { date, FULFILLMENT, ORDER_ACTION, ORDER_STATUS, PAYMENT_METHOD } from "@/lib/labels";
import { setOrderStatusAction } from "@/server/admin-actions";
import { needAdmin } from "@/server/guards";

export const metadata: Metadata = { title: "შეკვეთები" };

export default async function AdminOrders({ searchParams }: PageProps<"/admin/orders">) {
  const actor = await needAdmin("orders");
  const sp = await searchParams;
  const orders = await adminListOrders(getDb(), actor, {
    q: str(sp.q),
    status: str(sp.status),
    limit: 100,
  });
  return (
    <>
      <PageHead title="შეკვეთები" sub="ძებნა: სახელი, ტელეფონი ან შეკვეთის ნომერი" />
      <ListFilter
        action="/admin/orders"
        q={str(sp.q)}
        status={str(sp.status)}
        statuses={[
          ["", "ყველა სტატუსი"],
          ...Object.entries(ORDER_STATUS).map(([v, [l]]) => [v, l] as [string, string]),
        ]}
      />
      {orders.length === 0 ? (
        <Empty>შეკვეთები არ არის.</Empty>
      ) : (
        <div className="grid gap-3">
          {orders.map((o) => {
            const [label, tone] = ORDER_STATUS[o.status] ?? [o.status, "neutral" as const];
            const payment = o.payments[0];
            return (
              <section key={o.id} className={`${card} grid gap-2`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Link href={`/orders/${o.id}`} className="font-bold">
                    #{o.number} · {date(o.createdAt)}
                  </Link>
                  <div className="flex items-center gap-2">
                    <Pill tone="blue">{FULFILLMENT[o.fulfillment] ?? o.fulfillment}</Pill>
                    <b className="tabular-nums">{formatGel(o.total)}</b>
                    <Pill tone={tone}>{label}</Pill>
                  </div>
                </div>
                <ul className="text-[15px]">
                  {o.items.map((i) => (
                    <li key={`${i.productName}-${i.label}`}>
                      {i.productName} · {i.label} × {i.quantity}
                    </li>
                  ))}
                </ul>
                <p className="text-sm text-muted">
                  {[o.customerName, o.phone, o.address].filter(Boolean).join(" · ")}
                  {" · "}
                  {PAYMENT_METHOD[o.paymentMethod]}
                  {payment && ` (${payment.status})`}
                  {o.tradeInCredit > 0 && ` · ჩაბარება −${formatGel(o.tradeInCredit)}`}
                </p>
                {nextStatuses(o.status).length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {nextStatuses(o.status).map((s) => (
                      <form key={s} action={setOrderStatusAction.bind(null, o.id, s)}>
                        <RowButton tone={s === "cancelled" || s === "returned" ? "outline" : "ink"}>
                          {ORDER_ACTION[s] ?? s}
                        </RowButton>
                      </form>
                    ))}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}
    </>
  );
}
