import { adminListOrders } from "@kokrochina/api";
import { formatGel } from "@kokrochina/core";
import { getDb } from "@kokrochina/db";
import type { Metadata } from "next";
import Link from "next/link";
import { ListFilter, str } from "@/components/panel/search";
import { Empty, PageHead, Pill, td, th } from "@/components/panel/shell";
import { date, ORDER_STATUS, PAYMENT_METHOD } from "@/lib/labels";
import { needAdmin } from "@/server/guards";

export const metadata: Metadata = { title: "შეკვეთები" };

export default async function AdminOrders({ searchParams }: PageProps<"/admin/orders">) {
  const actor = await needAdmin();
  const sp = await searchParams;
  const orders = await adminListOrders(getDb(), actor, {
    q: str(sp.q),
    status: str(sp.status),
    limit: 100,
  });
  return (
    <>
      <PageHead title="შეკვეთები" />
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
        <Empty>ვერაფერი მოიძებნა.</Empty>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] border-collapse text-sm">
            <thead>
              <tr>
                <th className={th}>შეკვეთა</th>
                <th className={th}>მყიდველი</th>
                <th className={th}>მაღაზიები</th>
                <th className={th}>გადახდა</th>
                <th className={th}>სტატუსი</th>
                <th className={`${th} text-right`}>თანხა</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => {
                const [label, tone] = ORDER_STATUS[o.status] ?? [o.status, "neutral" as const];
                return (
                  <tr key={o.id}>
                    <td className={td}>
                      <Link href={`/orders/${o.id}`} className="font-bold">
                        #{o.number}
                      </Link>
                      <br />
                      <span className="text-muted">{date(o.createdAt)}</span>
                    </td>
                    <td className={td}>
                      {o.customerName ?? "—"}
                      <br />
                      <span className="text-muted">{o.phone}</span>
                    </td>
                    <td className={td}>{o.shopOrders.map((s) => s.shop.name).join(", ")}</td>
                    <td className={td}>
                      {PAYMENT_METHOD[o.paymentMethod]}
                      {o.payments[0] && (
                        <span className="text-muted"> · {o.payments[0].status}</span>
                      )}
                    </td>
                    <td className={td}>
                      <Pill tone={tone}>{label}</Pill>
                    </td>
                    <td className={`${td} text-right whitespace-nowrap tabular-nums`}>
                      {formatGel(o.total)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
