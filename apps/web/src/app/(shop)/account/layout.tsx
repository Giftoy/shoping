import { getMyShop } from "@kokrochina/api";
import { getDb } from "@kokrochina/db";
import { PanelShell } from "@/components/panel/shell";
import { SignOutButton } from "@/components/sign-out";
import { needUser } from "@/server/guards";

export const dynamic = "force-dynamic";

export default async function AccountLayout({ children }: { children: React.ReactNode }) {
  const actor = await needUser("/account");
  const shop = await getMyShop(getDb(), actor);
  const items = [
    { href: "/account", label: "ჩემი შეკვეთები" },
    { href: "/account/phone", label: "ჩემი ტელეფონი" },
    { href: "/account/profile", label: "პროფილი" },
    shop
      ? { href: "/seller", label: "ჩემი მაღაზია" }
      : { href: "/account/sell", label: "გაყიდე კოკროჭინაზე" },
    ...(actor.role === "admin" ? [{ href: "/admin", label: "ადმინ პანელი" }] : []),
  ];
  return (
    <PanelShell title="ჩემი კაბინეტი" items={items}>
      {children}
      <div className="mt-10 border-t border-line pt-4 lg:hidden">
        <SignOutButton />
      </div>
    </PanelShell>
  );
}
