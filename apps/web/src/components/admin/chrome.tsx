"use client";
import { Logo } from "@kokrochina/ui";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { IconBell, IconMenu, IconSearch, IconStore } from "@/components/icons";
import Link from "@/components/link";

export type AdminNavItem = {
  href: string;
  label: string;
  icon: React.ReactNode;
  badge?: number;
  children?: { href: string; label: string }[];
};
export type AdminAlert = { href: string; text: string; icon?: React.ReactNode };

function useActive(items: AdminNavItem[]) {
  const path = usePathname();
  const all = items.flatMap((i) => [i.href, ...(i.children ?? []).map((c) => c.href)]);
  const best = all
    .filter((h) => path === h || (h !== "/admin" && path.startsWith(`${h}/`)))
    .sort((a, b) => b.length - a.length)[0];
  return { path, best };
}

function Nav({ items, onGo }: { items: AdminNavItem[]; onGo?: () => void }) {
  const { best } = useActive(items);
  return (
    <nav aria-label="ადმინის მენიუ" className="grid gap-1">
      {items.map((i) => {
        const inside = best === i.href || i.children?.some((c) => c.href === best);
        return (
          <div key={i.href}>
            <Link
              href={i.href as "/"}
              onClick={onGo}
              aria-current={best === i.href ? "page" : undefined}
              className={`flex min-h-12 items-center gap-3 rounded-xl px-3.5 font-medium ${
                best === i.href
                  ? "bg-brand text-white"
                  : inside
                    ? "bg-white/10 text-white"
                    : "text-white/80 hover:bg-white/10 hover:text-white"
              }`}
            >
              <span className="shrink-0">{i.icon}</span>
              <span className="flex-1">{i.label}</span>
              {i.badge ? (
                <b className="grid h-6 min-w-6 place-items-center rounded-full bg-brand px-1.5 text-xs text-white ring-2 ring-sidebar">
                  {i.badge}
                </b>
              ) : null}
            </Link>
            {i.children && inside && (
              <ul className="mt-1 mb-2 ml-[22px] grid gap-0.5 border-l border-white/15 pl-4">
                {i.children.map((c) => (
                  <li key={c.href}>
                    <Link
                      href={c.href as "/"}
                      onClick={onGo}
                      aria-current={best === c.href ? "page" : undefined}
                      className={`block rounded-lg px-2.5 py-2 text-[15px] ${
                        best === c.href ? "font-bold text-white" : "text-white/70 hover:text-white"
                      }`}
                    >
                      {c.label}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        );
      })}
    </nav>
  );
}

function SidebarBody({
  items,
  onGo,
  user,
}: {
  items: AdminNavItem[];
  onGo?: () => void;
  user?: { name: string; role: string };
}) {
  return (
    <div className="flex min-h-full flex-col gap-6 p-4">
      <Link href="/admin" onClick={onGo} className="block px-2 pt-2 text-white no-underline">
        <Logo />
        <small className="block text-[13px] text-white/60">ადმინ პანელი</small>
      </Link>
      {user && (
        <div className="flex items-center gap-3 rounded-2xl bg-white/5 p-3 text-white">
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-brand font-bold">
            {user.name.slice(0, 1).toUpperCase()}
          </span>
          <span className="min-w-0 leading-tight">
            <b className="block truncate">{user.name}</b>
            <small className="text-white/60">{user.role}</small>
          </span>
        </div>
      )}
      <Nav items={items} onGo={onGo} />
      <Link
        href="/"
        onClick={onGo}
        className="mt-auto flex min-h-12 items-center gap-3 rounded-xl px-3.5 text-white/80 hover:bg-white/10"
      >
        <IconStore /> საიტზე გადასვლა
      </Link>
    </div>
  );
}

/** Dark sidebar on computers; on phones a top bar with a menu drawer and a bell. */
export function AdminChrome({
  items,
  alerts,
  userName,
  role,
  banner,
  children,
}: {
  items: AdminNavItem[];
  alerts: AdminAlert[];
  userName: string;
  role: string;
  banner?: React.ReactNode;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const path = usePathname();
  // biome-ignore lint/correctness/useExhaustiveDependencies: close the drawer after navigation
  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
  }, [open]);

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[264px_minmax(0,1fr)]">
      <aside className="sticky top-0 hidden h-dvh overflow-y-auto bg-sidebar lg:block">
        <SidebarBody items={items} />
      </aside>

      <div
        className={`fixed inset-0 z-50 lg:hidden ${open ? "visible" : "invisible"}`}
        role="dialog"
        aria-modal="true"
        aria-label="მენიუ"
        aria-hidden={!open}
      >
        <button
          type="button"
          aria-label="მენიუს დახურვა"
          tabIndex={open ? 0 : -1}
          onClick={() => setOpen(false)}
          className={`absolute inset-0 bg-black/50 transition-opacity duration-300 ${open ? "opacity-100" : "opacity-0"}`}
        />
        <div
          className={`absolute inset-y-0 left-0 w-[min(86vw,320px)] overflow-y-auto rounded-r-3xl bg-sidebar pb-[env(safe-area-inset-bottom)] shadow-2xl transition-transform duration-300 ease-out ${open ? "translate-x-0" : "-translate-x-full"}`}
        >
          <SidebarBody items={items} onGo={() => setOpen(false)} user={{ name: userName, role }} />
        </div>
      </div>

      <div className="min-w-0">
        <header className="sticky top-0 z-30 border-b border-line bg-bg/95 backdrop-blur">
          <div className="flex h-16 items-center gap-2 px-[max(3vw,12px)]">
            <button
              type="button"
              onClick={() => setOpen(true)}
              aria-label="მენიუ"
              className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-full lg:hidden"
            >
              <IconMenu />
            </button>
            <Link href="/admin" className="shrink-0 text-ink no-underline lg:hidden">
              <Logo className="text-[20px]" />
            </Link>
            <form action="/admin/products" className="hidden min-w-0 flex-1 md:block">
              <label className="flex max-w-[520px] items-center gap-2 rounded-full border border-line bg-card px-4 py-2.5">
                <IconSearch />
                <input
                  name="q"
                  type="search"
                  placeholder="პროდუქტის ძებნა…"
                  aria-label="პროდუქტის ძებნა"
                  className="w-full min-w-0 bg-transparent outline-none"
                />
              </label>
            </form>
            <div className="ml-auto flex items-center gap-2">
              <details className="relative">
                <summary
                  aria-label={`შეტყობინებები: ${alerts.length}`}
                  className="relative grid size-11 cursor-pointer list-none place-items-center rounded-full border border-line [&::-webkit-details-marker]:hidden"
                >
                  <IconBell />
                  {alerts.length > 0 && (
                    <b className="absolute -top-0.5 -right-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-brand px-1 text-xs text-white">
                      {alerts.length}
                    </b>
                  )}
                </summary>
                <div className="absolute right-0 mt-2 w-[min(88vw,320px)] rounded-2xl border border-line bg-bg p-2 shadow-xl">
                  {alerts.length === 0 ? (
                    <p className="p-3 text-muted">ახალი არაფერია ✓</p>
                  ) : (
                    alerts.map((a) => (
                      <Link
                        key={a.href}
                        href={a.href as "/"}
                        className="flex items-center gap-3 rounded-xl p-3 text-[15px] hover:bg-card [&_svg]:size-5 [&_svg]:text-brand"
                      >
                        {a.icon}
                        {a.text}
                      </Link>
                    ))
                  )}
                </div>
              </details>
              <span className="hidden items-center gap-2 sm:flex">
                <span className="grid size-10 place-items-center rounded-full bg-blush font-bold text-brand">
                  {userName.slice(0, 1).toUpperCase()}
                </span>
                <span className="max-w-[160px] leading-tight">
                  <b className="block truncate">{userName}</b>
                  <small className="text-muted">{role}</small>
                </span>
              </span>
            </div>
          </div>
        </header>
        {banner}
        <main className="mx-auto w-full max-w-[1280px] px-[max(3vw,16px)] py-6 lg:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
