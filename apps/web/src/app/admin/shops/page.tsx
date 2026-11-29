import { adminListShops } from "@kokrochina/api";
import { getDb } from "@kokrochina/db";
import type { Metadata } from "next";
import { RowButton } from "@/components/forms";
import { ListFilter, str } from "@/components/panel/search";
import { card, Empty, PageHead, Pill } from "@/components/panel/shell";
import { date, SHOP_STATUS } from "@/lib/labels";
import { setShopStatusAction } from "@/server/admin-actions";
import { needAdmin } from "@/server/guards";

export const metadata: Metadata = { title: "მაღაზიები" };

export default async function AdminShops({ searchParams }: PageProps<"/admin/shops">) {
  const actor = await needAdmin();
  const sp = await searchParams;
  const shops = await adminListShops(getDb(), actor, { q: str(sp.q), status: str(sp.status) });
  return (
    <>
      <PageHead title="მაღაზიები" />
      <ListFilter
        action="/admin/shops"
        q={str(sp.q)}
        status={str(sp.status)}
        statuses={[
          ["", "ყველა"],
          ["pending", "განხილვაში"],
          ["active", "აქტიური"],
          ["suspended", "შეჩერებული"],
        ]}
      />
      {shops.length === 0 ? (
        <Empty>ვერაფერი მოიძებნა.</Empty>
      ) : (
        <div className="grid gap-3">
          {shops.map((s) => {
            const [label, tone] = SHOP_STATUS[s.status] ?? [s.status, "neutral" as const];
            const owner = s.members[0]?.user;
            return (
              <section
                key={s.id}
                className={`${card} flex flex-wrap items-center justify-between gap-3`}
              >
                <div className="flex items-center gap-3">
                  <span
                    className="grid size-11 flex-none place-items-center rounded-full font-extrabold text-white"
                    style={{ background: s.color }}
                  >
                    {s.initial}
                  </span>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <b>{s.name}</b>
                      <Pill tone={tone}>{label}</Pill>
                    </div>
                    <p className="text-sm text-muted">
                      {s.slug} · {owner ? `${owner.name} (${owner.email})` : "მფლობელი არ არის"}
                      {s.phone && ` · ${s.phone}`}
                      {s.legalId && ` · ს/კ ${s.legalId}`} · {date(s.createdAt)}
                    </p>
                  </div>
                </div>
                <div className="flex gap-2">
                  {s.status !== "active" && (
                    <form action={setShopStatusAction.bind(null, s.id, "active")}>
                      <RowButton tone="brand">
                        {s.status === "pending" ? "დადასტურება" : "აღდგენა"}
                      </RowButton>
                    </form>
                  )}
                  {s.status !== "suspended" && (
                    <form action={setShopStatusAction.bind(null, s.id, "suspended")}>
                      <RowButton tone="outline">
                        {s.status === "pending" ? "უარყოფა" : "შეჩერება"}
                      </RowButton>
                    </form>
                  )}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </>
  );
}
