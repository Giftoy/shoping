import { PanelShell } from "@/components/panel/shell";
import { SignOutButton } from "@/components/sign-out";
import { needUser } from "@/server/guards";

export const dynamic = "force-dynamic";

export default async function AccountLayout({ children }: { children: React.ReactNode }) {
  const actor = await needUser("/account");
  const items = [
    { href: "/account", label: "ჩემი შეკვეთები" },
    { href: "/account/phone", label: "ჩემი ტელეფონი" },
    { href: "/account/profile", label: "პროფილი" },
    ...(actor.role === "admin" || actor.role === "staff"
      ? [{ href: "/admin", label: "⚙ ადმინ პანელი" }]
      : []),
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
