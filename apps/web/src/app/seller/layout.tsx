import { Logo } from "@kokrochina/ui";
import Link from "next/link";

export default function SellerLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <header className="border-b border-line">
        <div className="wrap flex h-[68px] items-center gap-4">
          <Link href="/">
            <Logo />
          </Link>
          <span className="rounded-full bg-blush px-3 py-1 text-sm font-bold text-brand">
            გამყიდველი
          </span>
        </div>
      </header>
      <main className="wrap py-[clamp(24px,4vw,52px)]">{children}</main>
    </>
  );
}
