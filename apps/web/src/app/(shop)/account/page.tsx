import { listMyOrders } from "@kokrochina/api";
import { formatGel } from "@kokrochina/core";
import { getDb } from "@kokrochina/db";
import type { Metadata } from "next";
import Link from "next/link";
import { card, Empty, PageHead, Pill } from "@/components/panel/shell";
import { date, ORDER_STATUS } from "@/lib/labels";
import { needUser } from "@/server/guards";

export const metadata: Metadata = { title: "ჩემი შეკვეთები" };

export default async function MyOrdersPage() {
  const actor = await needUser("/account");
  const orders = await listMyOrders(getDb(), actor);
  return (
    <>
      <PageHead title="ჩემი შეკვეთები" />
      {orders.length === 0 ? (
        <Empty>
          შეკვეთები ჯერ არ გაქვს.{" "}
          <Link href="/catalog" className="font-bold text-brand">
            ნახე კატალოგი
          </Link>
        </Empty>
      ) : (
        <div className="grid gap-3">
          {orders.map((o) => {
            const [label, tone] = ORDER_STATUS[o.status] ?? [o.status, "neutral" as const];
            const items = o.shopOrders.flatMap((s) => s.items);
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
                <p className="font-display font-bold">{formatGel(o.total)}</p>
              </Link>
            );
          })}
        </div>
      )}
    </>
  );
}
