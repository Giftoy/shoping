import { listMyOrders } from "@kokrochina/api";
import { formatGel } from "@kokrochina/core";
import { getDb } from "@kokrochina/db";
import type { Metadata } from "next";
import { AccountHead } from "@/components/account-head";
import { EmptyState } from "@/components/empty-state";
import { IconBox } from "@/components/icons";
import Link from "@/components/link";
import { card, Pill } from "@/components/panel/shell";
import { date, ORDER_STATUS } from "@/lib/labels";
import { needUser } from "@/server/guards";

export const metadata: Metadata = { title: "ჩემი შეკვეთები" };

export default async function MyOrdersPage() {
  const actor = await needUser("/account/orders");
  const orders = await listMyOrders(getDb(), actor);
  return (
    <>
      <AccountHead title="ჩემი შეკვეთები" />
      {orders.length === 0 ? (
        <EmptyState
          icon={<IconBox />}
          title="შეკვეთები ჯერ არ გაქვს"
          text="პირველი შეკვეთის შემდეგ აქ ნახავ მის სტატუსს."
        />
      ) : (
        <div className="grid gap-3">
          {orders.map((o) => {
            const [label, tone] = ORDER_STATUS[o.status] ?? [o.status, "neutral" as const];
            const items = o.items;
            return (
              <Link
                key={o.id}
                href={`/orders/${o.id}`}
                className={`${card} grid gap-1 hover:border-ink`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <b>
                    #{o.number} · {date(o.createdAt)}
                  </b>
                  <Pill tone={tone}>{label}</Pill>
                </div>
                <p className="text-[15px] text-muted">
                  {items.map((i) => `${i.productName} (${i.label})`).join(", ")}
                </p>
                <p className="font-extrabold">{formatGel(o.total)}</p>
              </Link>
            );
          })}
        </div>
      )}
    </>
  );
}
