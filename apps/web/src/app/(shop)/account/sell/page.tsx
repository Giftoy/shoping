import { getMyShop } from "@kokrochina/api";
import { getDb } from "@kokrochina/db";
import { buttonClass } from "@kokrochina/ui";
import type { Metadata } from "next";
import Link from "next/link";
import { ActionForm, field, labelCls } from "@/components/forms";
import { card, PageHead, Pill } from "@/components/panel/shell";
import { SHOP_STATUS } from "@/lib/labels";
import { applyForShopAction } from "@/server/account-actions";
import { needUser } from "@/server/guards";

export const metadata: Metadata = { title: "გაყიდე კოკროჭინაზე" };

export default async function SellPage() {
  const actor = await needUser("/account/sell");
  const shop = await getMyShop(getDb(), actor);

  if (shop) {
    const [label, tone] = SHOP_STATUS[shop.status] ?? [shop.status, "neutral" as const];
    return (
      <div className="max-w-lg">
        <PageHead title={shop.name} sub="ჩემი მაღაზია" />
        <div className={`${card} grid gap-3`}>
          <p>
            სტატუსი: <Pill tone={tone}>{label}</Pill>
          </p>
          {shop.status === "pending" && (
            <p className="text-[15px] text-muted">
              განაცხადს ვამოწმებთ, ჩვეულებრივ 1 სამუშაო დღეში. მანამდე უკვე შეგიძლია პროდუქტების
              დამატება: დადასტურებისთანავე გამოჩნდება.
            </p>
          )}
          {shop.status === "suspended" && (
            <p className="text-[15px] text-brand">
              მაღაზია შეჩერებულია. დაგვიკავშირდი დეტალებისთვის.
            </p>
          )}
          {shop.status !== "suspended" && (
            <Link href="/seller" className={buttonClass("brand", "w-fit")}>
              გამყიდველის პანელი
            </Link>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-lg">
      <PageHead title="გაყიდე კოკროჭინაზე" sub="მაღაზიის განაცხადი" />
      <p className="mb-5 text-[15px] text-muted">
        საკომისიო მხოლოდ გაყიდულზე, მიწოდებას და ჩაბარებას ჩვენ ვაწყობთ. განაცხადს ადმინისტრატორი
        ამოწმებს.
      </p>
      <ActionForm action={applyForShopAction} submit="განაცხადის გაგზავნა">
        <label className={labelCls}>
          მაღაზიის სახელი
          <input name="name" required minLength={2} maxLength={60} className={field} />
        </label>
        <label className={labelCls}>
          მისამართი საიტზე (ლათინურად)
          <input
            name="slug"
            required
            pattern="[a-z0-9]+(-[a-z0-9]+)*"
            placeholder="mobi-center"
            className={field}
          />
          <small className="font-normal text-muted">kokrochina.ge/catalog?shop=…</small>
        </label>
        <label className={labelCls}>
          საიდენტიფიკაციო კოდი
          <input
            name="legalId"
            required
            inputMode="numeric"
            pattern="\d{9}(\d{2})?"
            placeholder="9 ან 11 ციფრი"
            className={field}
          />
        </label>
        <label className={labelCls}>
          საკონტაქტო ტელეფონი
          <input
            name="phone"
            required
            inputMode="tel"
            placeholder="5XX XX XX XX"
            className={field}
          />
        </label>
        <label className={labelCls}>
          მოკლე აღწერა
          <textarea name="description" rows={3} maxLength={1000} className={field} />
        </label>
      </ActionForm>
    </div>
  );
}
