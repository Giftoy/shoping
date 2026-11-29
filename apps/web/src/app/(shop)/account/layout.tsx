import { AccountHello, AccountMenu } from "@/components/account-menu";
import { getAccountSummary } from "@/server/account-summary";

export const dynamic = "force-dynamic";

export default async function AccountLayout({ children }: { children: React.ReactNode }) {
  const me = await getAccountSummary();
  return (
    <div className="wrap grid gap-8 py-[clamp(20px,4vw,52px)] lg:grid-cols-[300px_minmax(0,1fr)] lg:gap-12">
      <aside className="grid min-w-0 content-start gap-5 max-lg:hidden">
        <AccountHello me={me} />
        <AccountMenu me={me} />
      </aside>
      <div className="min-w-0">{children}</div>
    </div>
  );
}
