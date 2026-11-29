"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { IconGrid, IconHeart, IconHome, IconUser } from "@/components/icons";

/** Bottom navigation on phones: home, categories, wishlist, account. */
export function TabBar({ count, signedIn }: { count: number; signedIn: boolean }) {
  const path = usePathname();
  // Checkout gets the whole screen: no distractions on the way to paying.
  if (path.startsWith("/checkout") || path.startsWith("/pay")) return null;
  const tabs = [
    { href: "/", label: "მთავარი", icon: <IconHome />, on: path === "/" },
    {
      href: "/catalog",
      label: "კატეგორიები",
      icon: <IconGrid />,
      on: path.startsWith("/catalog") || path.startsWith("/product"),
    },
    {
      href: "/favorites",
      label: "სურვილები",
      icon: <IconHeart />,
      badge: count,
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
      <ul className="grid grid-cols-4">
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
