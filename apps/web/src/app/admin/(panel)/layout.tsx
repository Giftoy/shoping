import { adminStats, can } from "@kokrochina/api";
import { getDb } from "@kokrochina/db";
import type { AdminNavItem } from "@/components/admin/chrome";
import { type AdminAlert, AdminChrome } from "@/components/admin/chrome";
import {
  IconBox,
  IconCart,
  IconChart,
  IconGear,
  IconHome,
  IconStaff,
  IconSwap,
  IconTag,
  IconTruck,
  IconUsers,
} from "@/components/icons";
import { getSession } from "@/lib/auth";
import { needAdmin } from "@/server/guards";

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const actor = await needAdmin("panel");
  const [stats, session] = await Promise.all([
    adminStats(getDb(), actor),
    getSession().catch(() => null),
  ]);
  const alerts: AdminAlert[] = [];
  if (stats.toPack && can(actor, "orders"))
    alerts.push({
      href: "/admin/orders?status=paid",
      text: `📦 ${stats.toPack} შეკვეთა ელოდება შეფუთვას`,
    });
  if (stats.openTradeIns && can(actor, "orders"))
    alerts.push({
      href: "/admin/trade-ins",
      text: `🔄 ${stats.openTradeIns} ძველი ტელეფონი ჩასაბარებელია`,
    });
  if (stats.lowStock && can(actor, "products"))
    alerts.push({
      href: "/admin/products?stock=low",
      text: `⚠️ ${stats.lowStock} ვარიანტს მცირე მარაგი აქვს`,
    });

  const all: (AdminNavItem & { area?: Parameters<typeof can>[1] })[] = [
    { href: "/admin", label: "მთავარი", icon: <IconHome />, area: "panel" },
    {
      href: "/admin/products",
      area: "products",
      label: "პროდუქტები",
      icon: <IconBox />,
      badge: stats.lowStock || undefined,
      children: [
        { href: "/admin/products", label: "ყველა პროდუქტი" },
        { href: "/admin/products/new", label: "ახლის დამატება" },
        { href: "/admin/categories", label: "კატეგორიები" },
        { href: "/admin/models", label: "ტელეფონის მოდელები" },
      ],
    },
    {
      href: "/admin/orders",
      area: "orders",
      label: "შეკვეთები",
      icon: <IconCart />,
      badge: stats.toPack || undefined,
    },
    { href: "/admin/delivery", label: "მიწოდება / გატანა", icon: <IconTruck />, area: "delivery" },
    {
      href: "/admin/trade-ins",
      area: "orders",
      label: "ძველის ჩაბარება",
      icon: <IconSwap />,
      badge: stats.openTradeIns || undefined,
    },
    { href: "/admin/users", label: "მომხმარებლები", icon: <IconUsers /> },
    { href: "/admin/staff", label: "თანამშრომლები", icon: <IconStaff /> },
    { href: "/admin/discounts", label: "ფასდაკლებები", icon: <IconTag />, area: "products" },
    { href: "/admin/reports", label: "ანგარიშები", icon: <IconChart />, area: "reports" },
    { href: "/admin/content", label: "პარამეტრები", icon: <IconGear /> },
  ];
  const items = all.filter((i) => can(actor, i.area)).map(({ area: _a, ...i }) => i);

  return (
    <AdminChrome
      userName={actor.readOnly ? "დემო" : (session?.user.name ?? "ადმინი")}
      role={actor.role === "admin" ? "მფლობელი" : "თანამშრომელი"}
      alerts={alerts}
      banner={
        actor.readOnly && (
          <p className="bg-sun/40 px-[max(3vw,16px)] py-2.5 text-[15px]">
            <b>დემო რეჟიმი.</b> ყველაფრის ნახვა შეგიძლია, ცვლილებები არ ინახება.
          </p>
        )
      }
      items={items}
    >
      {children}
    </AdminChrome>
  );
}
