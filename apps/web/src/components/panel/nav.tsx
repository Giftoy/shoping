"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

export type NavItem = { href: string; label: string; badge?: number };

/** Side navigation for account / seller / admin areas (horizontal scroll on phones). */
export function PanelNav({ items }: { items: NavItem[] }) {
  const path = usePathname();
  const active = items
    .filter((i) => path === i.href || path.startsWith(`${i.href}/`))
    .sort((a, b) => b.href.length - a.href.length)[0]?.href;
  return (
    <nav className="flex gap-1 overflow-x-auto lg:grid lg:content-start">
      {items.map((i) => (
        <Link
          key={i.href}
          href={i.href as "/"}
          aria-current={active === i.href ? "page" : undefined}
          className={`flex items-center justify-between gap-2 rounded-xl px-3.5 py-3 whitespace-nowrap ${
            active === i.href ? "bg-blush font-bold text-brand" : "font-medium"
          }`}
        >
          {i.label}
          {i.badge ? (
            <span className="grid h-5 min-w-5 place-items-center rounded-full bg-brand px-1.5 text-xs text-white">
              {i.badge}
            </span>
          ) : null}
        </Link>
      ))}
    </nav>
  );
}
