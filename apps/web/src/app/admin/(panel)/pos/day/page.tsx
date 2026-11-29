import { registerDay, tbilisiToday } from "@kokrochina/api";
import { formatGel } from "@kokrochina/core";
import { getDb } from "@kokrochina/db";
import type { Metadata } from "next";
import { StatCard } from "@/components/admin/stat";
import { IconCard, IconCash, IconChart } from "@/components/icons";
import { card, Empty, PageHead, Pill } from "@/components/panel/shell";
import { STORE_PAYMENT } from "@/lib/labels";
import { needAdmin } from "@/server/guards";

export const metadata: Metadata = { title: "დღის სალარო" };
export const dynamic = "force-dynamic";

const time = (d: Date) =>
  d.toLocaleTimeString("ka-GE", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Tbilisi" });

export default async function RegisterDayPage({
  searchParams,
}: {
  searchParams: Promise<{ day?: string }>;
}) {
  const actor = await needAdmin("sales");
  const asked = (await searchParams).day;
  const day = asked && /^\d{4}-\d{2}-\d{2}$/.test(asked) ? asked : tbilisiToday();
  const r = await registerDay(getDb(), actor, day);
  return (
    <div className="grid gap-5">
      <PageHead
        title="დღის სალარო"
        sub={actor.role === "admin" ? "ყველა გამყიდველის გაყიდვები" : "შენი გაყიდვები"}
        action={
          <form className="flex gap-2">
            <input
              type="date"
              name="day"
              defaultValue={day}
              max={tbilisiToday()}
              className="min-h-11 rounded-full border border-line px-4 text-base"
            />
            <button
              type="submit"
              className="min-h-11 cursor-pointer rounded-full bg-ink px-4 font-bold text-white"
            >
              ნახვა
            </button>
          </form>
        }
      />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatCard icon={<IconCash />} label="ნაღდი სალაროში" value={formatGel(r.totals.cash)} />
        <StatCard icon={<IconCard />} label="TBC ბარათი" value={formatGel(r.totals.tbc)} />
        <StatCard icon={<IconCard />} label="საქართველოს ბანკი" value={formatGel(r.totals.bog)} />
        <StatCard
          icon={<IconChart />}
          label={`სულ · ${r.totals.count} გაყიდვა`}
          value={formatGel(r.totals.all)}
        />
      </div>
      {r.sales.length === 0 ? (
        <Empty>ამ დღეს გაყიდვა არ ყოფილა.</Empty>
      ) : (
        <ul className={`${card} divide-y divide-line py-1`}>
          {r.sales.map((s) => (
            <li key={s.id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-1 py-3">
              <b>
                #{s.number} · {time(s.createdAt)}
              </b>
              <b className="text-right">{formatGel(s.total)}</b>
              <span className="text-[15px] text-muted">
                {s.items
                  .map(
                    (i) =>
                      `${i.productName}${i.label === "სტანდარტი" ? "" : ` (${i.label})`} × ${i.quantity}`,
                  )
                  .join(", ")}
                {s.seller ? ` · ${s.seller}` : ""}
                {s.discount ? ` · ფასდაკლება ${formatGel(s.discount)}` : ""}
              </span>
              <span className="text-right">
                <Pill tone={s.payment === "cash" ? "green" : "brand"}>
                  {STORE_PAYMENT[s.payment]}
                </Pill>
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
