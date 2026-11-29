import { getShopSettings } from "@kokrochina/api";
import { getDb } from "@kokrochina/db";
import { Logo } from "@kokrochina/ui";
import Link from "next/link";
import { Header } from "@/components/header";
import { getSite } from "@/lib/site";

export default async function ShopLayout({ children }: { children: React.ReactNode }) {
  const [site, shop] = await Promise.all([getSite(), getShopSettings(getDb())]);
  return (
    <>
      <Header />
      <main>{children}</main>
      <footer id="contact" className="mt-10 border-t border-line bg-card">
        <div className="wrap grid gap-8 py-10 text-[15px] sm:grid-cols-3">
          <div>
            <Logo />
            <p className="mt-2 text-muted">ტელეფონები და აქსესუარები · მიტანა იმავე დღეს</p>
          </div>
          <div className="max-sm:hidden">
            <h3 className="mb-2 font-bold">მყიდველს</h3>
            <ul className="grid gap-1.5 text-muted">
              <li>
                <Link href="/catalog?sale=1">შეთავაზებები</Link>
              </li>
              <li>
                <Link href="/#installment">განვადება</Link>
              </li>
              <li>
                <Link href="/account/orders">ჩემი შეკვეთები</Link>
              </li>
            </ul>
          </div>
          <div>
            <h3 className="mb-2 font-bold">კონტაქტი</h3>
            <ul className="grid gap-1.5 text-muted">
              {site.phone && (
                <li>
                  <a href={`tel:${site.phone.replace(/\s/g, "")}`} className="font-bold text-ink">
                    {site.phone}
                  </a>
                </li>
              )}
              {site.address && <li>{site.address}</li>}
              {shop.pickupEnabled && shop.pickupHours && <li>{shop.pickupHours}</li>}
            </ul>
          </div>
        </div>
        <p className="wrap border-t border-line py-4 text-sm text-muted">
          © {new Date().getFullYear()} {site.storeName}
        </p>
      </footer>
    </>
  );
}
