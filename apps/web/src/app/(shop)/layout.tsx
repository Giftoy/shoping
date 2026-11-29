import { Logo } from "@kokrochina/ui";
import { DemoLogin } from "@/components/demo-login";
import { Header } from "@/components/header";

export default function ShopLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Header />
      <main>{children}</main>
      <footer className="mt-6 border-t border-line">
        <div className="wrap flex flex-wrap justify-between gap-4 py-6 text-sm text-muted">
          <Logo className="text-lg" />
          <span>ტელეფონები და აქსესუარები · თავსებადობის გარანტია · მიტანა იმავე დღეს</span>
          <DemoLogin variant="link" />
        </div>
      </footer>
    </>
  );
}
