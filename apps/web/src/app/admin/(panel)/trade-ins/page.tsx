import { adminListTradeIns } from "@kokrochina/api";
import { formatGel } from "@kokrochina/core";
import { getDb } from "@kokrochina/db";
import type { Metadata } from "next";
import { RowButton } from "@/components/forms";
import { card, Empty, PageHead, Pill } from "@/components/panel/shell";
import { date, TRADE_IN_CONDITION, TRADE_IN_STATUS } from "@/lib/labels";
import { inspectTradeInAction } from "@/server/admin-actions";
import { needAdmin } from "@/server/guards";

export const metadata: Metadata = { title: "ჩაბარებები" };

export default async function AdminTradeIns() {
  const actor = await needAdmin("orders");
  const list = await adminListTradeIns(getDb(), actor);
  return (
    <>
      <PageHead title="ჩაბარებები" sub="კურიერის მოტანილი ძველი ტელეფონები" />
      {list.length === 0 ? (
        <Empty>ჩაბარებები ჯერ არ არის.</Empty>
      ) : (
        <div className="grid gap-3">
          {list.map((t) => {
            const [label, tone] = TRADE_IN_STATUS[t.status] ?? [t.status, "neutral" as const];
            const open =
              t.status === "scheduled" || t.status === "quoted" || t.status === "inspected";
            return (
              <section key={t.id} className={`${card} grid gap-2`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <b>
                    {t.deviceModel.name} · {t.storage} GB · {TRADE_IN_CONDITION[t.condition]}
                  </b>
                  <Pill tone={tone}>{label}</Pill>
                </div>
                <p className="text-sm text-muted">
                  {t.order && <>შეკვეთა #{t.order.number} · </>}
                  {date(t.createdAt)} · შეფასება {formatGel(t.quotedValue)}
                  {t.finalValue != null && ` · საბოლოო ${formatGel(t.finalValue)}`}
                </p>
                {open && (
                  <div className="flex flex-wrap items-end gap-2">
                    <form
                      action={inspectTradeInAction.bind(null, t.id, true)}
                      className="flex flex-wrap items-end gap-2"
                    >
                      <label className="grid gap-0.5 text-xs text-muted">
                        საბოლოო ფასი, ₾
                        <input
                          name="finalValue"
                          type="number"
                          min={0}
                          max={t.quotedValue / 100}
                          step="0.01"
                          defaultValue={t.quotedValue / 100}
                          className="w-28 rounded-lg border border-line bg-bg px-2 py-1.5 text-sm text-ink"
                        />
                      </label>
                      <RowButton>მიღება</RowButton>
                    </form>
                    <form action={inspectTradeInAction.bind(null, t.id, false)}>
                      <RowButton tone="outline">უარყოფა</RowButton>
                    </form>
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
