import { adminListShops, adminStats } from "@kokrochina/api";
import { formatGel } from "@kokrochina/core";
import { getDb } from "@kokrochina/db";
import type { Metadata } from "next";
import Link from "next/link";
import { card, PageHead } from "@/components/panel/shell";
import { needAdmin } from "@/server/guards";

export const metadata: Metadata = { title: "ადმინ პანელი" };

export default async function AdminHome() {
  const actor = await needAdmin();
  const db = getDb();
  const [s, pending] = await Promise.all([
    adminStats(db, actor),
    adminListShops(db, actor, { status: "pending", limit: 5 }),
  ]);
  const kpis = [
    ["შემოსავალი, 30 დღე", formatGel(s.revenue30d)],
    ["შეკვეთები, 30 დღე", String(s.orders30d)],
    ["მომხმარებლები", String(s.users)],
    ["მაღაზიები", `${s.shops}`],
    ["პროდუქტები", String(s.products)],
    ["ღია ჩაბარებები", String(s.openTradeIns)],
  ];
  return (
    <>
      <PageHead title="მიმოხილვა" sub="კოკროჭინა" />
      <div className="grid grid-cols-[repeat(auto-fit,minmax(11em,1fr))] gap-3">
        {kpis.map(([l, v]) => (
          <div key={l} className="rounded-2xl border border-line px-4 py-3.5">
            <small className="text-[13px] text-muted">{l}</small>
            <b className="my-1 block font-display text-[clamp(20px,2.4vw,26px)] whitespace-nowrap">
              {v}
            </b>
          </div>
        ))}
      </div>
      <section className={`${card} mt-4`}>
        <div className="flex items-center justify-between">
          <h3 className="font-bold">დასადასტურებელი მაღაზიები</h3>
          <Link href="/admin/shops?status=pending" className="text-sm font-bold text-brand">
            ყველა →
          </Link>
        </div>
        {pending.length === 0 ? (
          <p className="mt-2 text-muted">ახალი განაცხადი არ არის.</p>
        ) : (
          <ul className="mt-2 grid gap-1">
            {pending.map((sh) => (
              <li key={sh.id} className="flex justify-between gap-2 text-[15px]">
                <span>{sh.name}</span>
                <span className="text-muted">{sh.members[0]?.user.email}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
