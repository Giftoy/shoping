import { buttonClass } from "@kokrochina/ui";
import { demoSignInAction } from "@/server/demo-actions";

/** One-click entry to the admin panel as the read-only demo admin. */
export function DemoLogin({ variant = "card" }: { variant?: "card" | "link" }) {
  if (variant === "link") {
    return (
      <form action={demoSignInAction}>
        <button type="submit" className="cursor-pointer font-bold text-brand">
          დემო ადმინ პანელი →
        </button>
      </form>
    );
  }
  return (
    <form action={demoSignInAction} className="mt-8 rounded-2xl border border-line bg-card p-4">
      <b className="block">დემო შესვლა მართვის პანელში</b>
      <p className="mt-1 mb-3 text-sm text-muted">
        ნახე ადმინ პანელი პაროლის გარეშე: შეკვეთები, მარაგი, ჩაბარებები. დემო რეჟიმში ცვლილებები არ
        ინახება.
      </p>
      <button type="submit" className={`${buttonClass("ink")} w-full`}>
        დემო ადმინად შესვლა
      </button>
    </form>
  );
}
