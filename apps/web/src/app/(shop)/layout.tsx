import { Logo } from "@kokrochina/ui";
import Link from "next/link";
import { Header } from "@/components/header";

export default function ShopLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Header />
      <main>{children}</main>
      <footer className="mt-6 border-t border-line">
        <div className="wrap flex flex-wrap justify-between gap-4 py-6 text-sm text-muted">
          <Logo className="text-lg" />
          <span>ქართული ტელეფონის მაღაზიები ერთ დახლზე · ერთი კალათა, ერთი კურიერი</span>
          <Link href="/sign-up?seller=1" className="font-bold text-brand">
            გაყიდე კოკროჭინაზე →
          </Link>
        </div>
      </footer>
    </>
  );
}
