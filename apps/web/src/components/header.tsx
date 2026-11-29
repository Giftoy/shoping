import { Logo } from "@kokrochina/ui";
import Link from "next/link";
import { IconBag, IconSearch, IconUser } from "@/components/icons";
import { TabBar } from "@/components/tab-bar";
import { cartCount } from "@/lib/cart";
import { getActor } from "@/server/actor";

function Search({ className = "" }: { className?: string }) {
  return (
    <search className={className}>
      <form action="/catalog">
        <label className="flex min-w-0 items-center gap-2 rounded-full border border-line bg-card px-4 py-2.5">
          <IconSearch />
          <input
            name="q"
            type="search"
            enterKeyHint="search"
            placeholder="მოძებნე: ქეისი, დამტენი, Nova 12…"
            aria-label="ძებნა"
            className="w-full min-w-0 bg-transparent text-base outline-none"
          />
        </label>
      </form>
    </search>
  );
}

/**
 * Phones: logo + cart on top, search underneath, main navigation in a bottom tab bar.
 * Desktop: one row with search and links.
 */
export async function Header() {
  const [count, actor] = await Promise.all([cartCount(), getActor()]);
  const iconBtn =
    "relative grid size-11 shrink-0 place-items-center rounded-full border border-line";
  return (
    <>
      <header className="sticky top-0 z-20 border-b border-line bg-bg/95 backdrop-blur">
        <div className="wrap flex h-[60px] items-center gap-3 md:h-[68px] md:gap-4">
          <Link href="/" aria-label="კოკროჭინა, მთავარი" className="shrink-0 text-ink no-underline">
            <Logo />
          </Link>
          <Search className="hidden min-w-0 flex-1 md:block" />
          <nav className="ml-auto flex items-center gap-1.5 text-[15px]" aria-label="მთავარი მენიუ">
            <Link href="/catalog" className="hidden rounded-full px-3 py-2 font-medium md:inline">
              კატალოგი
            </Link>
            <Link href="/compare" className="hidden rounded-full px-3 py-2 font-medium lg:inline">
              შედარება
            </Link>
            {actor?.role === "admin" && (
              <Link href="/admin" className="hidden rounded-full px-3 py-2 font-medium md:inline">
                ადმინი
              </Link>
            )}
            <Link
              href={actor ? "/account" : "/sign-in"}
              aria-label={actor ? "ჩემი კაბინეტი" : "შესვლა"}
              className={`${iconBtn} hidden md:grid`}
            >
              <IconUser />
            </Link>
            <Link href="/cart" aria-label={`კალათა, ${count} ნივთი`} className={iconBtn}>
              <IconBag />
              {count > 0 && (
                <b className="absolute -top-0.5 -right-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-brand px-1 text-xs text-white">
                  {count}
                </b>
              )}
            </Link>
          </nav>
        </div>
        <div className="wrap pb-2.5 md:hidden">
          <Search />
        </div>
      </header>
      <TabBar count={count} signedIn={Boolean(actor)} isAdmin={actor?.role === "admin"} />
    </>
  );
}
