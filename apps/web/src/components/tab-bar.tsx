"use client";
import { usePathname } from "next/navigation";
import { IconCart, IconHeart, IconHome, IconSearch, IconUser } from "@/components/icons";
import Link from "@/components/link";

/** Bottom navigation on phones: home, search, cart, wishlist, account. */
export function TabBar({
  cart,
  favorites,
  signedIn,
}: {
  cart: number;
  favorites: number;
  signedIn: boolean;
}) {
  const path = usePathname();
  // Checkout gets the whole screen: no distractions on the way to paying.
  if (path.startsWith("/checkout") || path.startsWith("/pay")) return null;
  const tabs = [
    { href: "/", label: "მთავარი", icon: <IconHome />, on: path === "/" },
    {
      href: "/search",
      label: "ძებნა",
      icon: <IconSearch />,
      on: path.startsWith("/search") || path.startsWith("/catalog") || path.startsWith("/product"),
    },
    {
      href: "/cart",
      label: "კალათა",
      icon: <IconCart />,
      badge: cart,
      on: path.startsWith("/cart"),
    },
    {
      href: "/favorites",
      label: "სურვილები",
      icon: <IconHeart />,
      badge: favorites,
      on: path.startsWith("/favorites"),
    },
    {
      href: signedIn ? "/account" : "/sign-in",
      label: "ანგარიში",
      icon: <IconUser />,
      on: path.startsWith("/account") || path.startsWith("/sign-"),
    },
  ];
  return (
    <nav
      aria-label="ნავიგაცია"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-bg/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
    >
      <ul className="grid grid-cols-5">
        {tabs.map((t) => (
          <li key={t.href}>
            <Link
              href={t.href as "/"}
              aria-current={t.on ? "page" : undefined}
              className={`relative flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${t.on ? "text-brand" : "text-muted"}`}
            >
              {t.icon}
              {t.label}
              {t.badge ? (
                <b className="absolute top-1.5 left-[calc(50%+6px)] grid h-[18px] min-w-[18px] place-items-center rounded-full bg-brand px-1 text-[11px] text-white">
                  {t.badge}
                </b>
              ) : null}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
