import { adminStats } from "@kokrochina/api";
import { count, eq, getDb, schema } from "@kokrochina/db";
import { Header } from "@/components/header";
import { PanelShell } from "@/components/panel/shell";
import { needAdmin } from "@/server/guards";

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const actor = await needAdmin();
  const db = getDb();
  const [stats, [toPack]] = await Promise.all([
    adminStats(db, actor),
    db.select({ n: count() }).from(schema.orders).where(eq(schema.orders.status, "paid")),
  ]);
  return (
    <>
      <Header />
      {actor.readOnly && (
        <div className="bg-sun/40">
          <p className="wrap py-2.5 text-[15px]">
            <b>დემო რეჟიმი.</b> ყველაფრის ნახვა შეგიძლია, ცვლილებები არ ინახება.
          </p>
        </div>
      )}
      <PanelShell
        title="ადმინ პანელი"
        items={[
          { href: "/admin", label: "მიმოხილვა" },
          { href: "/admin/orders", label: "შეკვეთები", badge: toPack?.n },
          { href: "/admin/products", label: "პროდუქტები და მარაგი", badge: stats.lowStock },
          { href: "/admin/categories", label: "კატეგორიები" },
          { href: "/admin/trade-ins", label: "ჩაბარებები", badge: stats.openTradeIns },
          { href: "/admin/content", label: "საიტი და SEO" },
          { href: "/admin/users", label: "მომხმარებლები" },
          { href: "/admin/models", label: "ტელეფონის მოდელები" },
        ]}
      >
        {children}
      </PanelShell>
    </>
  );
}
