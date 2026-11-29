import { PanelShell } from "@/components/panel/shell";
import { SignOutButton } from "@/components/sign-out";
import { needUser } from "@/server/guards";

export const dynamic = "force-dynamic";

export default async function AccountLayout({ children }: { children: React.ReactNode }) {
  await needUser("/account");
  const items = [
    { href: "/account", label: "ჩემი შეკვეთები" },
    { href: "/account/phone", label: "ჩემი ტელეფონი" },
    { href: "/account/profile", label: "პროფილი" },
  ];
  return (
    <PanelShell title="ჩემი ანგარიში" items={items}>
      {children}
      <div className="mt-10 border-t border-line pt-4 lg:hidden">
        <SignOutButton />
      </div>
    </PanelShell>
  );
}
