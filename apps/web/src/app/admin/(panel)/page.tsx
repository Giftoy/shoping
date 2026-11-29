import { adminListOrders, adminStats, can } from "@kokrochina/api";
import { formatGel } from "@kokrochina/core";
import { getDb } from "@kokrochina/db";
import { buttonClass } from "@kokrochina/ui";
import type { Metadata } from "next";
import { ProductHelp } from "@/components/admin/help";
import { StatCard } from "@/components/admin/stat";
import { IconBox, IconCart, IconCash, IconLayers, IconUsers } from "@/components/icons";
import Link from "@/components/link";
import { Pill } from "@/components/panel/shell";
import { getSession } from "@/lib/auth";
import { FULFILLMENT, ORDER_STATUS } from "@/lib/labels";
import { needAdmin } from "@/server/guards";

export const metadata: Metadata = { title: "ადმინ პანელი" };
export const dynamic = "force-dynamic";

export default async function AdminHome() {
  const actor = await needAdmin("panel");
  const db = getDb();
  const [s, recent, session] = await Promise.all([
    adminStats(db, actor),
    can(actor, "orders") ? adminListOrders(db, actor, { limit: 6 }) : Promise.resolve([]),
    getSession().catch(() => null),
  ]);
  const name = actor.readOnly ? "" : (session?.user.name?.split(" ")[0] ?? "");

  return (
    <div className="grid gap-6">
      <section className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[clamp(24px,3.2vw,34px)] leading-tight font-extrabold">
            გამარჯობა{name ? `, ${name}` : ""}
          </h1>
          <p className="mt-0.5 text-muted">კოკროჭინა · ონლაინ მაღაზიის მართვა</p>
        </div>
        <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:flex-wrap">
          {can(actor, "products") && (
            <Link
              href="/admin/products/new"
              className={buttonClass("primary", "max-sm:px-3", "md")}
            >
              + პროდუქტი
            </Link>
          )}
          {can(actor, "orders") && (
            <Link
              href="/admin/orders?status=paid"
              className={buttonClass("secondary", "max-sm:px-3", "md")}
            >
              შესაფუთი{s.toPack ? ` (${s.toPack})` : ""}
            </Link>
          )}
        </div>
      </section>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5 max-md:[&>*:last-child]:col-span-2">
        <StatCard
          icon={<IconCart />}
          label="შესაფუთი შეკვეთები"
          value={s.toPack}
          href="/admin/orders?status=paid"
        />
        <StatCard icon={<IconBox />} label="პროდუქტები" value={s.products} href="/admin/products" />
        <StatCard
          icon={<IconLayers />}
          label="მარაგი (ერთეული)"
          value={s.unitsInStock}
          href="/admin/products"
        />
        <StatCard icon={<IconUsers />} label="მომხმარებლები" value={s.users} href="/admin/users" />
        <StatCard
          icon={<IconCash />}
          label="დღევანდელი გაყიდვა"
          value={formatGel(s.revenueToday)}
          href="/admin/reports"
        />
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <section className="rounded-[20px] border border-line p-[18px]">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-lg font-bold">ბოლო შეკვეთები</h2>
            <Link href="/admin/orders" className="text-sm font-bold text-brand">
              ყველა →
            </Link>
          </div>
          {recent.length === 0 ? (
            <p className="py-6 text-center text-muted">ჯერ შეკვეთა არ არის.</p>
          ) : (
            <ul className="divide-y divide-line">
              {recent.map((o) => {
                const [label, tone] = ORDER_STATUS[o.status] ?? [o.status, "neutral" as const];
                return (
                  <li key={o.id}>
                    <Link
                      href={`/admin/orders?q=${o.number}` as "/"}
                      className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-0.5 py-3"
                    >
                      <b>#{o.number}</b>
                      <span className="truncate text-[15px]">
                        {[o.customerName, o.items.map((i) => i.productName).join(", ")]
                          .filter(Boolean)
                          .join(" · ")}
                      </span>
                      <b className="text-right whitespace-nowrap">{formatGel(o.total)}</b>
                      <span />
                      <span className="text-sm text-muted">
                        {FULFILLMENT[o.fulfillment] ?? o.fulfillment}
                      </span>
                      <span className="text-right">
                        <Pill tone={tone}>{label}</Pill>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
        <ProductHelp />
      </div>
    </div>
  );
}
