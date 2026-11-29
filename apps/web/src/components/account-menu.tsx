"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  IconBox,
  IconChevron,
  IconGear,
  IconHeart,
  IconLogout,
  IconPhone,
  IconUser,
} from "@/components/icons";
import { SignOutButton } from "@/components/sign-out";

export type AccountSummary = {
  name: string;
  email: string;
  orders: number;
  device?: string;
  favorites: number;
  /** Owner or staff: show the way into the admin panel. */
  admin: boolean;
};

const row =
  "flex min-h-16 w-full cursor-pointer items-center gap-3.5 px-4 py-3 text-left transition-colors hover:bg-card";
const tile = "grid size-10 shrink-0 place-items-center rounded-full [&_svg]:size-5";

/** The account's list of sections: the phone home of /account and the desktop sidebar. */
export function AccountMenu({ me }: { me: AccountSummary }) {
  const path = usePathname();
  const items = [
    {
      href: "/account/orders",
      label: "ჩემი შეკვეთები",
      sub: me.orders ? `${me.orders} შეკვეთა` : "ჯერ არ გაქვს",
      icon: <IconBox />,
    },
    {
      href: "/account/phone",
      label: "ჩემი ტელეფონი",
      sub: me.device ?? "აირჩიე მოდელი",
      icon: <IconPhone />,
    },
    {
      href: "/favorites",
      label: "სურვილები",
      sub: me.favorites ? `${me.favorites} პროდუქტი` : "ცარიელია",
      icon: <IconHeart />,
    },
    { href: "/account/profile", label: "პროფილი", sub: "სახელი და ტელეფონი", icon: <IconUser /> },
  ];
  return (
    <nav className="grid min-w-0 gap-3">
      {me.admin && (
        <Link
          href="/admin"
          className={`${row} min-w-0 rounded-[20px] bg-brand text-white hover:bg-brand-deep`}
        >
          <span className={`${tile} bg-white/15`}>
            <IconGear />
          </span>
          <span className="min-w-0 flex-1">
            <b className="block">ადმინ პანელი</b>
            <span className="block truncate text-sm text-white/75">
              პროდუქტები და შეკვეთები
            </span>
          </span>
          <IconChevron />
        </Link>
      )}
      <div className="divide-y divide-line overflow-hidden rounded-[20px] border border-line">
        {items.map((i) => {
          const on = path === i.href || path.startsWith(`${i.href}/`);
          return (
            <Link
              key={i.href}
              href={i.href as "/"}
              aria-current={on ? "page" : undefined}
              className={`${row} ${on ? "bg-lav" : ""}`}
            >
              <span className={`${tile} ${on ? "bg-brand text-white" : "bg-lav text-brand"}`}>
                {i.icon}
              </span>
              <span className="min-w-0 flex-1">
                <b className={`block ${on ? "text-brand" : ""}`}>{i.label}</b>
                <span className="block truncate text-sm text-muted">{i.sub}</span>
              </span>
              <span className="text-muted">
                <IconChevron />
              </span>
            </Link>
          );
        })}
      </div>
      <div className="overflow-hidden rounded-[20px] border border-line">
        <SignOutButton className={`${row} font-bold text-sale`}>
          <span className={`${tile} bg-sale/10`}>
            <IconLogout />
          </span>
          <span className="flex-1">გასვლა</span>
        </SignOutButton>
      </div>
    </nav>
  );
}

/** Name and e-mail on top of the account. */
export function AccountHello({ me }: { me: AccountSummary }) {
  const initial = (me.name.trim()[0] ?? "?").toUpperCase();
  return (
    <div className="flex items-center gap-3.5">
      <span className="grid size-14 shrink-0 place-items-center rounded-full bg-brand text-xl font-extrabold text-white">
        {initial}
      </span>
      <div className="min-w-0">
        <p className="truncate text-xl font-extrabold">{me.name}</p>
        <p className="truncate text-sm text-muted">{me.email}</p>
      </div>
    </div>
  );
}
