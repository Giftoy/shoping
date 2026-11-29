import { listShopOrders } from "@kokrochina/api";
import { canTransition, formatGel, type OrderStatus, SELLER_SETTABLE } from "@kokrochina/core";
import { getDb } from "@kokrochina/db";
import type { Metadata } from "next";
import Link from "next/link";
import { RowButton } from "@/components/forms";
import { card, Empty, PageHead, Pill } from "@/components/panel/shell";
import { date, ORDER_STATUS } from "@/lib/labels";
import { needSeller } from "@/server/guards";
import { setShopOrderStatusAction } from "@/server/seller-actions";

export const metadata: Metadata = { title: "შეკვეთები" };

const ACTION_LABEL: Partial<Record<OrderStatus, string>> = {
  packing: "შეფუთვა",
  out_for_delivery: "კურიერს გადაეცა",
  delivered: "მიტანილია",
  cancelled: "გაუქმება",
};
const FILTERS: Array<[string, string]> = [
  ["", "ყველა"],
  ["paid", "ახალი"],
  ["packing", "იფუთება"],
  ["out_for_delivery", "გზაშია"],
  ["delivered", "მიტანილი"],
];

export default async function SellerOrdersPage({ searchParams }: PageProps<"/seller/orders">) {
  const actor = await needSeller();
  const raw = (await searchParams).status;
  const status = typeof raw === "string" && raw in ORDER_STATUS ? (raw as OrderStatus) : undefined;
  const list = await listShopOrders(getDb(), actor, actor.shopId, status);

  return (
    <>
      <PageHead title="შეკვეთები" />
      <div className="mb-4 flex flex-wrap gap-2">
        {FILTERS.map(([v, l]) => (
          <Link
            key={v}
            href={(v ? `/seller/orders?status=${v}` : "/seller/orders") as "/"}
            className={`inline-flex min-h-10 items-center rounded-full border px-3.5 text-sm ${(status ?? "") === v ? "border-ink bg-ink text-bg" : "border-line"}`}
          >
            {l}
          </Link>
        ))}
      </div>
      {list.length === 0 ? (
        <Empty>შეკვეთები არ არის.</Empty>
      ) : (
        <div className="grid gap-3">
          {list.map((so) => {
            const [label, tone] = ORDER_STATUS[so.status] ?? [so.status, "neutral" as const];
            const next = SELLER_SETTABLE.filter((s) => canTransition(so.status, s));
            return (
              <section key={so.id} className={`${card} grid gap-2`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <b>
                    #{so.order.number} · {date(so.createdAt)}
                  </b>
                  <Pill tone={tone}>{label}</Pill>
                </div>
                {so.items.map((i) => (
                  <div key={i.id} className="flex justify-between gap-3 text-[15px]">
                    <span>
                      {i.productName} · {i.label} × {i.quantity}
                    </span>
                    <span className="whitespace-nowrap">{formatGel(i.unitPrice * i.quantity)}</span>
                  </div>
                ))}
                <p className="text-sm text-muted">
                  {so.order.customerName} · {so.order.phone} · {so.order.address}
                </p>
                {next.length > 0 && so.status !== "pending" && (
                  <div className="flex flex-wrap gap-2">
                    {next.map((s) => (
                      <form key={s} action={setShopOrderStatusAction.bind(null, so.id, s)}>
                        <RowButton tone={s === "cancelled" ? "outline" : "ink"}>
                          {ACTION_LABEL[s] ?? s}
                        </RowButton>
                      </form>
                    ))}
                  </div>
                )}
                {so.status === "pending" && (
                  <p className="text-sm text-muted">
                    ელოდება გადახდას (ადგილზე გადახდისას კურიერთან).
                  </p>
                )}
              </section>
            );
          })}
        </div>
      )}
    </>
  );
}
