import type { Metadata } from "next";
import { AccountHello, AccountMenu } from "@/components/account-menu";
import { getAccountSummary } from "@/server/account-summary";

export const metadata: Metadata = { title: "ჩემი ანგარიში" };

/** Phones: the account's list of sections. Wider screens show it beside the orders. */
export default async function AccountPage() {
  const me = await getAccountSummary();
  return (
    <div className="grid gap-5">
      <div className="lg:hidden">
        <AccountHello me={me} />
      </div>
      <div className="lg:hidden">
        <AccountMenu me={me} />
      </div>
      <div className="max-lg:hidden">
        <h1 className="text-[clamp(24px,3.2vw,34px)] leading-tight font-extrabold">
          გამარჯობა, {me.name.split(" ")[0]}
        </h1>
        <p className="mt-2 text-muted">აირჩიე განყოფილება მარცხენა სიიდან.</p>
      </div>
    </div>
  );
}
