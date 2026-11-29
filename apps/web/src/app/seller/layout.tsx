import { and, count, eq, getDb, schema } from "@kokrochina/db";
import { Header } from "@/components/header";
import { PanelShell } from "@/components/panel/shell";
import { needSeller } from "@/server/guards";

export const dynamic = "force-dynamic";

export default async function SellerLayout({ children }: { children: React.ReactNode }) {
  const actor = await needSeller();
  const db = getDb();
  const shop = await db.query.shops.findFirst({ where: eq(schema.shops.id, actor.shopId) });
  const [toPack] = await db
    .select({ n: count() })
    .from(schema.shopOrders)
    .where(and(eq(schema.shopOrders.shopId, actor.shopId), eq(schema.shopOrders.status, "paid")));
  const [toInspect] = await db
    .select({ n: count() })
    .from(schema.tradeIns)
    .where(and(eq(schema.tradeIns.shopId, actor.shopId), eq(schema.tradeIns.status, "scheduled")));

  return (
    <>
      <Header />
      {shop?.status === "pending" && (
        <div className="bg-sun/40">
          <p className="wrap py-2.5 text-[15px]">
            <b>მაღაზია განხილვაშია.</b> პროდუქტები დადასტურების შემდეგ გამოჩნდება მყიდველებისთვის.
          </p>
        </div>
      )}
      <PanelShell
        title={`${shop?.name ?? ""} · გამყიდველი`}
        items={[
          { href: "/seller", label: "მიმოხილვა" },
          { href: "/seller/orders", label: "შეკვეთები", badge: toPack?.n },
          { href: "/seller/products", label: "პროდუქტები" },
          { href: "/seller/trade-ins", label: "ჩაბარებები", badge: toInspect?.n },
          { href: "/account", label: "ჩემი კაბინეტი" },
        ]}
      >
        {children}
      </PanelShell>
    </>
  );
}
