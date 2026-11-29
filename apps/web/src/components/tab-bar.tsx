"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { IconBag, IconCompare, IconGear, IconGrid, IconHome, IconUser } from "@/components/icons";

/** Bottom navigation on phones: the five places people actually go. */
export function TabBar({
  count,
  signedIn,
  isAdmin,
}: {
  count: number;
  signedIn: boolean;
  isAdmin: boolean;
}) {
  const path = usePathname();
  const tabs = [
    { href: "/", label: "მთავარი", icon: <IconHome />, match: (p: string) => p === "/" },
    {
      href: "/catalog",
      label: "კატალოგი",
      icon: <IconGrid />,
      match: (p: string) => p.startsWith("/catalog") || p.startsWith("/product"),
    },
    isAdmin
      ? {
          href: "/admin",
          label: "ადმინი",
          icon: <IconGear />,
          match: (p: string) => p.startsWith("/admin"),
        }
      : {
          href: "/compare",
          label: "შედარება",
          icon: <IconCompare />,
          match: (p: string) => p.startsWith("/compare"),
        },
    {
      href: "/cart",
      label: "კალათა",
      icon: <IconBag />,
      badge: count,
      match: (p: string) => p.startsWith("/cart") || p.startsWith("/checkout"),
    },
    {
      href: signedIn ? "/account" : "/sign-in",
      label: signedIn ? "კაბინეტი" : "შესვლა",
      icon: <IconUser />,
      match: (p: string) => p.startsWith("/account") || p.startsWith("/sign-"),
    },
  ];
  return (
    <nav
      aria-label="ნავიგაცია"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-bg/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
    >
      <ul className="grid grid-cols-5">
        {tabs.map((t) => {
          const on = t.match(path);
          return (
            <li key={t.href}>
              <Link
                href={t.href as "/"}
                aria-current={on ? "page" : undefined}
                className={`relative flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${on ? "text-brand" : "text-muted"}`}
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
          );
        })}
      </ul>
    </nav>
  );
}
