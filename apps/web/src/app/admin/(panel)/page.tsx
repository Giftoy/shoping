import { adminListOrders, adminStats, can } from "@kokrochina/api";
import { formatGel } from "@kokrochina/core";
import { getDb } from "@kokrochina/db";
import { DeviceArt } from "@kokrochina/ui";
import type { Metadata } from "next";
import Link from "next/link";
import { ProductHelp } from "@/components/admin/help";
import { StatCard } from "@/components/admin/stat";
import {
  IconBox,
  IconCart,
  IconCash,
  IconChart,
  IconChevron,
  IconGear,
  IconLayers,
  IconSwap,
  IconTag,
  IconTruck,
  IconUsers,
} from "@/components/icons";
import { Pill } from "@/components/panel/shell";
import { getSession } from "@/lib/auth";
import { ORDER_STATUS } from "@/lib/labels";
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

  const AREA: Record<string, Parameters<typeof can>[1]> = {
    "/admin/products": "products",
    "/admin/discounts": "products",
    "/admin/orders": "orders",
    "/admin/trade-ins": "orders",
    "/admin/delivery": "delivery",
    "/admin/reports": "reports",
  };
  const menu = [
    { href: "/admin/products", label: "პროდუქტების მართვა", icon: <IconBox /> },
    { href: "/admin/orders", label: "შეკვეთები", icon: <IconCart />, badge: s.toPack },
    { href: "/admin/delivery", label: "მიწოდება / გატანა", icon: <IconTruck /> },
    {
      href: "/admin/trade-ins",
      label: "ძველის ჩაბარება",
      icon: <IconSwap />,
      badge: s.openTradeIns,
    },
    { href: "/admin/users", label: "მომხმარებლები", icon: <IconUsers /> },
    { href: "/admin/discounts", label: "ფასდაკლებები", icon: <IconTag /> },
    { href: "/admin/reports", label: "ანგარიშები", icon: <IconChart /> },
    { href: "/admin/content", label: "პარამეტრები", icon: <IconGear /> },
  ].filter((m) => can(actor, AREA[m.href]));

  return (
    <div className="grid gap-6">
      <h1 className="text-2xl font-extrabold lg:hidden">ადმინის პანელი</h1>
      <section className="relative hidden overflow-hidden rounded-[24px] bg-gradient-to-r from-lav via-blush to-brand/45 p-[clamp(18px,3vw,30px)] sm:block">
        <div className="relative z-10 max-w-[70%]">
          <h2 className="text-[clamp(20px,2.6vw,28px)] font-extrabold">
            კეთილი იყოს თქვენი მობრძანება{name ? `, ${name}` : ""}!
          </h2>
          <p className="mt-1 text-muted">კოკროჭინა · ონლაინ მაღაზიის მართვა</p>
          <div className="mt-4 flex flex-wrap gap-2">
            {can(actor, "products") && (
              <Link
                href="/admin/products/new"
                className="inline-flex min-h-11 items-center rounded-full bg-brand px-5 font-bold text-white"
              >
                + პროდუქტის დამატება
              </Link>
            )}
            {can(actor, "orders") && (
              <Link
                href="/admin/orders?status=paid"
                className="inline-flex min-h-11 items-center rounded-full border-[1.5px] border-brand bg-bg/70 px-5 font-bold text-brand"
              >
                შესაფუთი შეკვეთები{s.toPack ? ` (${s.toPack})` : ""}
              </Link>
            )}
          </div>
        </div>
        <span aria-hidden className="absolute -right-4 -bottom-10 h-[150%] w-[34%] rotate-[-14deg]">
          <DeviceArt kind="phone" color="#3b3355" background="transparent" />
        </span>
      </section>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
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

      <nav aria-label="სწრაფი მენიუ" className="grid gap-2 lg:hidden">
        {menu.map((m) => (
          <Link
            key={m.href}
            href={m.href as "/"}
            className="flex min-h-14 items-center gap-3 rounded-2xl border border-line px-4 font-bold"
          >
            <span className="text-brand">{m.icon}</span>
            <span className="flex-1">{m.label}</span>
            {m.badge ? (
              <b className="grid h-6 min-w-6 place-items-center rounded-full bg-brand px-1.5 text-xs text-white">
                {m.badge}
              </b>
            ) : null}
            <span className="text-muted">
              <IconChevron />
            </span>
          </Link>
        ))}
      </nav>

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
                        {o.customerName ?? "—"} · {o.items.map((i) => i.productName).join(", ")}
                      </span>
                      <b className="text-right whitespace-nowrap">{formatGel(o.total)}</b>
                      <span />
                      <span className="text-sm text-muted">
                        {o.fulfillment === "pickup" ? "გატანა" : "კურიერი"}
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
