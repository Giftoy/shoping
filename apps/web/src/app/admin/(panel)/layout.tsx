import { adminStats } from "@kokrochina/api";
import { getDb } from "@kokrochina/db";
import { type AdminAlert, AdminChrome } from "@/components/admin/chrome";
import {
  IconBox,
  IconCart,
  IconChart,
  IconGear,
  IconHome,
  IconSwap,
  IconTag,
  IconTruck,
  IconUsers,
} from "@/components/icons";
import { getSession } from "@/lib/auth";
import { needAdmin } from "@/server/guards";

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const actor = await needAdmin();
  const [stats, session] = await Promise.all([
    adminStats(getDb(), actor),
    getSession().catch(() => null),
  ]);
  const alerts: AdminAlert[] = [];
  if (stats.toPack)
    alerts.push({
      href: "/admin/orders?status=paid",
      text: `📦 ${stats.toPack} შეკვეთა ელოდება შეფუთვას`,
    });
  if (stats.openTradeIns)
    alerts.push({
      href: "/admin/trade-ins",
      text: `🔄 ${stats.openTradeIns} ძველი ტელეფონი ჩასაბარებელია`,
    });
  if (stats.lowStock)
    alerts.push({
      href: "/admin/products?stock=low",
      text: `⚠️ ${stats.lowStock} ვარიანტს მცირე მარაგი აქვს`,
    });

  return (
    <AdminChrome
      userName={actor.readOnly ? "დემო" : (session?.user.name ?? "ადმინი")}
      alerts={alerts}
      banner={
        actor.readOnly && (
          <p className="bg-sun/40 px-[max(3vw,16px)] py-2.5 text-[15px]">
            <b>დემო რეჟიმი.</b> ყველაფრის ნახვა შეგიძლია, ცვლილებები არ ინახება.
          </p>
        )
      }
      items={[
        { href: "/admin", label: "მთავარი", icon: <IconHome /> },
        {
          href: "/admin/products",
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
          label: "შეკვეთები",
          icon: <IconCart />,
          badge: stats.toPack || undefined,
        },
        { href: "/admin/delivery", label: "მიწოდება / გატანა", icon: <IconTruck /> },
        {
          href: "/admin/trade-ins",
          label: "ძველის ჩაბარება",
          icon: <IconSwap />,
          badge: stats.openTradeIns || undefined,
        },
        { href: "/admin/users", label: "მომხმარებლები", icon: <IconUsers /> },
        { href: "/admin/discounts", label: "ფასდაკლებები", icon: <IconTag /> },
        { href: "/admin/reports", label: "ანგარიშები", icon: <IconChart /> },
        { href: "/admin/content", label: "პარამეტრები", icon: <IconGear /> },
      ]}
    >
      {children}
    </AdminChrome>
  );
}
