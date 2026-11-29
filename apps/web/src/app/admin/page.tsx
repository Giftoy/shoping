import { adminStats } from "@kokrochina/api";
import { formatGel } from "@kokrochina/core";
import { getDb } from "@kokrochina/db";
import type { Metadata } from "next";
import Link from "next/link";
import { Pill } from "@/components/panel/shell";
import { getDashboard } from "@/lib/dashboard";
import { ORDER_STATUS, TRADE_IN_STATUS } from "@/lib/labels";
import { needAdmin } from "@/server/guards";

export const metadata: Metadata = { title: "ადმინ პანელი" };
export const dynamic = "force-dynamic";

export default async function AdminHome() {
  const actor = await needAdmin();
  const [d, s] = await Promise.all([getDashboard(), adminStats(getDb(), actor)]);
  const max = Math.max(1, ...d.daily.map((x) => x.revenue));
  const topMax = Math.max(1, ...d.top.map((x) => x.units));
  const worst = d.top
    .filter((t) => t.units >= 3)
    .sort((a, b) => b.returned / b.units - a.returned / a.units)[0];

  return (
    <div>
      <p className="text-muted">კოკროჭინა · მიმოხილვა</p>
      <h1 className="text-[clamp(30px,4.4vw,48px)] font-extrabold">ბოლო 14 დღე</h1>

      <div className="mt-4 grid grid-cols-2 gap-2 sm:flex">
        <Link
          href="/admin/products/new"
          className="col-span-2 flex min-h-12 items-center justify-center rounded-full bg-brand px-5 font-bold text-white"
        >
          + ახალი ნივთი
        </Link>
        <Link
          href="/admin/orders"
          className="flex min-h-12 items-center justify-center rounded-full border border-line px-5 font-bold"
        >
          შეკვეთები
        </Link>
        <Link
          href="/admin/categories"
          className="flex min-h-12 items-center justify-center rounded-full border border-line px-5 font-bold"
        >
          კატეგორიები
        </Link>
      </div>

      <div className="my-[18px] grid grid-cols-[repeat(auto-fit,minmax(10em,1fr))] gap-3">
        {[
          ["შემოსავალი", formatGel(d.revenue)],
          ["შეკვეთები", String(d.orders)],
          ["ჩაბარებული ტელეფონები", String(d.tradeIns)],
          ["დაბრუნებები", `${(d.returnRate * 100).toFixed(1)}%`],
          ["მომხმარებლები", String(s.users)],
          ["მცირე მარაგის ვარიანტები", String(s.lowStock)],
        ].map(([label, value]) => (
          <div key={label} className="rounded-2xl border border-line px-4 py-3.5">
            <small className="text-[13px] text-muted">{label}</small>
            <b className="my-1 block font-display text-[clamp(20px,2.4vw,26px)] whitespace-nowrap">
              {value}
            </b>
          </div>
        ))}
      </div>

      <section className="rounded-[18px] border border-line p-[18px]">
        <h3 className="font-bold">დღიური გაყიდვები, ₾</h3>
        <div
          className="mt-4 flex h-[200px] items-end gap-1.5"
          role="img"
          aria-label="დღიური გაყიდვების დიაგრამა"
        >
          {d.daily.map((x) => (
            <div key={x.day} className="flex flex-1 flex-col items-center gap-1">
              <div
                className="w-full rounded-t-md bg-brand"
                style={{ height: `${(x.revenue / max) * 170}px` }}
                title={formatGel(x.revenue)}
              />
              <span className="text-[11px] text-muted">{x.day.slice(3)}</span>
            </div>
          ))}
        </div>
      </section>

      <div className="mt-4 grid gap-4 md:grid-cols-[1.3fr_1fr]">
        <section className="rounded-[18px] border border-line p-[18px]">
          <h3 className="font-bold">ბოლო შეკვეთები</h3>
          <table className="mt-2 w-full border-collapse text-sm">
            <thead>
              <tr className="text-left text-muted">
                <th className="border-b border-line py-2 font-medium">შეკვეთა</th>
                <th className="border-b border-line py-2 font-medium">პროდუქტი</th>
                <th className="border-b border-line py-2 font-medium">სტატუსი</th>
                <th className="border-b border-line py-2 text-right font-medium">თანხა</th>
              </tr>
            </thead>
            <tbody>
              {d.recent.map((o) => {
                const [label, tone] = ORDER_STATUS[o.status] ?? [o.status, "neutral" as const];
                return (
                  <tr key={o.id}>
                    <td className="border-b border-line py-2.5">
                      <Link href={`/orders/${o.id}`} className="font-bold">
                        #{o.number}
                      </Link>
                    </td>
                    <td className="border-b border-line py-2.5">{o.item}</td>
                    <td className="border-b border-line py-2.5">
                      <Pill tone={tone}>{label}</Pill>
                    </td>
                    <td className="border-b border-line py-2.5 text-right tabular-nums">
                      {formatGel(o.total)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>
        <section className="rounded-[18px] border border-line p-[18px]">
          <h3 className="font-bold">ტოპ პროდუქტები</h3>
          {d.top.map((t) => (
            <div key={t.name} className="mt-3">
              <div className="flex justify-between gap-2 text-sm">
                <span>{t.name}</span>
                <b>{t.units}</b>
              </div>
              <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-card">
                <i
                  className="block h-full rounded-full bg-brand"
                  style={{ width: `${(t.units / topMax) * 100}%` }}
                />
              </div>
            </div>
          ))}
        </section>
      </div>

      <section className="mt-4 rounded-[18px] border border-line p-[18px]">
        <h3 className="font-bold">ჩაბარებები</h3>
        <p className="text-sm text-muted">
          ბოლო 14 დღეში: {d.tradeIns} ტელეფონი, {formatGel(d.tradeInValue)} კრედიტი
        </p>
        <table className="mt-2 w-full border-collapse text-sm">
          <tbody>
            {d.recentTradeIns.map((t) => {
              const [label, tone] = TRADE_IN_STATUS[t.status] ?? [t.status, "neutral" as const];
              return (
                <tr key={t.id}>
                  <td className="border-b border-line py-2.5">
                    {t.model} · {t.storage} GB
                  </td>
                  <td className="border-b border-line py-2.5">
                    <Pill tone={tone}>{label}</Pill>
                  </td>
                  <td className="border-b border-line py-2.5 text-right tabular-nums">
                    {formatGel(t.value)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>

      {worst && worst.returned > 0 && (
        <div className="mt-4 grid grid-cols-[auto_1fr] items-center gap-4 rounded-[18px] bg-ink p-[18px] text-bg">
          <div className="font-display text-[34px] font-extrabold text-sun">
            {Math.round((worst.returned / worst.units) * 100)}%
          </div>
          <div>
            <b>„{worst.name}“ ყველაზე ხშირად ბრუნდება.</b>
            <p className="mt-1 text-[15px] opacity-80">
              ხშირად მიზეზი თავსებადობაა: შეამოწმე, რომელ მოდელებზეა მონიშნული. საიტი ნივთს მხოლოდ
              თავსებადი ტელეფონის მფლობელებს სთავაზობს.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
