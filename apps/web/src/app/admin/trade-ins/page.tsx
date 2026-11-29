import { adminListTradeIns } from "@kokrochina/api";
import { formatGel } from "@kokrochina/core";
import { getDb } from "@kokrochina/db";
import type { Metadata } from "next";
import { Empty, PageHead, Pill, td, th } from "@/components/panel/shell";
import { date, TRADE_IN_STATUS } from "@/lib/labels";
import { needAdmin } from "@/server/guards";

export const metadata: Metadata = { title: "ჩაბარებები" };

export default async function AdminTradeIns() {
  const actor = await needAdmin();
  const list = await adminListTradeIns(getDb(), actor);
  return (
    <>
      <PageHead title="ჩაბარებები" />
      {list.length === 0 ? (
        <Empty>ჩაბარებები არ არის.</Empty>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[620px] border-collapse text-sm">
            <thead>
              <tr>
                <th className={th}>მოდელი</th>
                <th className={th}>შეკვეთა</th>
                <th className={th}>სტატუსი</th>
                <th className={`${th} text-right`}>შეფასება / საბოლოო</th>
              </tr>
            </thead>
            <tbody>
              {list.map((t) => {
                const [label, tone] = TRADE_IN_STATUS[t.status] ?? [t.status, "neutral" as const];
                return (
                  <tr key={t.id}>
                    <td className={td}>
                      {t.deviceModel.name} · {t.storage} GB
                    </td>
                    <td className={td}>
                      #{t.order?.number} · {date(t.createdAt)}
                    </td>
                    <td className={td}>
                      <Pill tone={tone}>{label}</Pill>
                    </td>
                    <td className={`${td} text-right whitespace-nowrap`}>
                      {formatGel(t.quotedValue)}
                      {t.finalValue != null && ` / ${formatGel(t.finalValue)}`}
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
