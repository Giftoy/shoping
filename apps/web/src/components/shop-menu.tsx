"use client";
import { Logo } from "@kokrochina/ui";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { IconChevron, IconClose, IconMenu } from "@/components/icons";
import Link from "@/components/link";

/** Phone menu behind the ☰ button: categories and shop links. */
export function ShopMenu({
  categories,
  links,
}: {
  categories: string[];
  links: { href: string; label: string }[];
}) {
  const [open, setOpen] = useState(false);
  const path = usePathname();
  // biome-ignore lint/correctness/useExhaustiveDependencies: close after navigation
  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
  }, [open]);
  const row = "flex min-h-12 items-center justify-between rounded-xl px-3 font-medium hover:bg-lav";
  return (
    <>
      <button
        type="button"
        aria-label="მენიუ"
        onClick={() => setOpen(true)}
        className="-ml-2 grid size-11 shrink-0 cursor-pointer place-items-center rounded-full md:hidden"
      >
        <IconMenu />
      </button>
      {open && (
        <div
          className="fixed inset-0 z-50 md:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="მენიუ"
        >
          <button
            type="button"
            aria-label="დახურვა"
            onClick={() => setOpen(false)}
            className="absolute inset-0 bg-black/40"
          />
          <nav className="absolute inset-y-0 left-0 w-[min(86vw,330px)] overflow-y-auto bg-bg p-4 pb-[calc(16px+env(safe-area-inset-bottom))]">
            <div className="mb-4 flex items-center justify-between">
              <Logo className="text-[20px]" tagline="ტელეფონები & აქსესუარები" />
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="დახურვა"
                className="grid size-10 cursor-pointer place-items-center rounded-full text-xl"
              >
                <IconClose />
              </button>
            </div>
            <p className="px-3 pb-1 text-sm font-bold text-muted">კატეგორიები</p>
            {categories.map((c) => (
              <Link
                key={c}
                href={`/catalog?category=${encodeURIComponent(c)}` as "/"}
                className={row}
              >
                {c}
                <span className="text-muted">
                  <IconChevron />
                </span>
              </Link>
            ))}
            <Link href="/catalog" className={`${row} font-bold text-brand`}>
              ყველა პროდუქტი
            </Link>
            <hr className="my-3 border-line" />
            {links.map((l) => (
              <Link key={l.href} href={l.href as "/"} className={row}>
                {l.label}
              </Link>
            ))}
          </nav>
        </div>
      )}
    </>
  );
}
