"use client";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import Link from "@/components/link";

export type NavItem = { href: string; label: string; badge?: number };

/** Side navigation for account and admin areas (horizontal scroll on phones). */
export function PanelNav({ items }: { items: NavItem[] }) {
  const path = usePathname();
  const ref = useRef<HTMLElement>(null);
  const active = items
    .filter((i) => path === i.href || path.startsWith(`${i.href}/`))
    .sort((a, b) => b.href.length - a.href.length)[0]?.href;
  // On phones the menu scrolls sideways: keep the current section visible.
  // biome-ignore lint/correctness/useExhaustiveDependencies: re-run when the route changes
  useEffect(() => {
    ref.current
      ?.querySelector('[aria-current="page"]')
      ?.scrollIntoView({ block: "nearest", inline: "center" });
  }, [path]);
  return (
    <nav
      ref={ref}
      className="-mx-[max(4vw,16px)] flex gap-1 overflow-x-auto px-[max(4vw,16px)] [scrollbar-width:none] lg:mx-0 lg:grid lg:content-start lg:px-0"
    >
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
