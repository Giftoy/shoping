import { adminStats } from "@kokrochina/api";
import { getDb } from "@kokrochina/db";
import { Header } from "@/components/header";
import { PanelShell } from "@/components/panel/shell";
import { needAdmin } from "@/server/guards";

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const actor = await needAdmin();
  const stats = await adminStats(getDb(), actor);
  return (
    <>
      <Header />
      <PanelShell
        title="ადმინ პანელი"
        items={[
          { href: "/admin", label: "მიმოხილვა" },
          { href: "/admin/shops", label: "მაღაზიები", badge: stats.pendingShops },
          { href: "/admin/users", label: "მომხმარებლები" },
          { href: "/admin/products", label: "პროდუქტები" },
          { href: "/admin/orders", label: "შეკვეთები" },
          { href: "/admin/trade-ins", label: "ჩაბარებები", badge: stats.openTradeIns },
          { href: "/admin/models", label: "ტელეფონის მოდელები" },
        ]}
      >
        {children}
      </PanelShell>
    </>
  );
}
