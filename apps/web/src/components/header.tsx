import { Logo } from "@kokrochina/ui";
import Link from "next/link";
import {
  IconBag,
  IconCalendar,
  IconCart,
  IconGear,
  IconHeart,
  IconMenu,
  IconPercent,
  IconSearch,
  IconUser,
} from "@/components/icons";
import { TabBar } from "@/components/tab-bar";
import { cartCount, readFavorites } from "@/lib/cart";
import { listCategories } from "@/lib/queries";
import { getActor } from "@/server/actor";

function Search({ className = "" }: { className?: string }) {
  return (
    <search className={className}>
      <form action="/catalog">
        <label className="flex min-w-0 items-center gap-2 rounded-full border border-transparent bg-card px-4 py-3 focus-within:border-brand/50">
          <IconSearch />
          <input
            name="q"
            type="search"
            enterKeyHint="search"
            placeholder="პროდუქტის ძებნა…"
            aria-label="ძებნა"
            className="w-full min-w-0 bg-transparent text-base outline-none"
          />
        </label>
      </form>
    </search>
  );
}

const cat = (c: string) => `/catalog?category=${encodeURIComponent(c)}` as "/catalog";

/**
 * Phones: logo + cart on top, search underneath, main navigation in a bottom tab bar.
 * Computers: logo, search and icons, then a category bar.
 * The admin button shows only for accounts with the admin role.
 */
export async function Header() {
  const [count, actor, favs, categories] = await Promise.all([
    cartCount(),
    getActor(),
    readFavorites(),
    listCategories(),
  ]);
  const isAdmin = actor?.role === "admin" || actor?.role === "staff";
  const iconLink =
    "relative hidden flex-col items-center gap-0.5 rounded-xl px-2.5 py-1 text-xs font-medium text-muted hover:text-ink md:flex";
  const badge = (n: number) =>
    n > 0 ? (
      <b className="absolute -top-1 right-1 grid h-5 min-w-5 place-items-center rounded-full bg-brand px-1 text-xs text-white">
        {n}
      </b>
    ) : null;

  return (
    <>
      <header className="sticky top-0 z-20 border-b border-line bg-bg/95 backdrop-blur">
        <div className="wrap flex h-[68px] items-center gap-2 md:h-[84px] md:gap-8">
          <Link
            href="/"
            aria-label="კოკროჭინა, მთავარი"
            className="shrink-0 leading-none text-ink no-underline"
          >
            <Logo tagline="ტელეფონები & აქსესუარები" className="text-[22px] md:text-[24px]" />
          </Link>
          <Search className="hidden max-w-[560px] min-w-0 flex-1 md:block" />
          <nav className="ml-auto flex items-center gap-1" aria-label="ჩემი">
            {isAdmin && (
              <Link
                href="/admin"
                aria-label="ადმინ პანელი"
                className="inline-flex size-11 items-center justify-center gap-1.5 rounded-full bg-card text-ink md:size-auto md:min-h-10 md:bg-sidebar md:px-3.5 md:text-sm md:font-bold md:text-white"
              >
                <IconGear />
                <span className="max-md:sr-only">ადმინ პანელი</span>
              </Link>
            )}
            <Link href="/favorites" className={iconLink}>
              <IconHeart />
              სურვილები
              {badge(favs.length)}
            </Link>
            <Link href={actor ? "/account" : "/sign-in"} className={iconLink}>
              <IconUser />
              {actor ? "ჩემი ანგარიში" : "შესვლა"}
            </Link>
            <Link
              href="/cart"
              aria-label={`კალათა, ${count} ნივთი`}
              className="relative flex flex-col items-center gap-0.5 rounded-xl px-2.5 py-1 text-xs font-medium text-muted hover:text-ink"
            >
              <span className="grid size-11 place-items-center rounded-full bg-card text-ink md:size-auto md:bg-transparent">
                <span className="md:hidden">
                  <IconCart />
                </span>
                <span className="max-md:hidden">
                  <IconBag />
                </span>
              </span>
              <span className="hidden md:inline">კალათა</span>
              {badge(count)}
            </Link>
          </nav>
        </div>
        <div className="wrap pb-2.5 md:hidden">
          <Search />
        </div>
        <nav aria-label="კატეგორიები" className="hidden border-t border-line md:block">
          <div className="wrap flex h-14 items-center gap-1 text-[15px]">
            <details className="group relative">
              <summary className="flex min-h-10 cursor-pointer list-none items-center gap-2 rounded-xl bg-brand px-4 font-bold whitespace-nowrap text-white [&::-webkit-details-marker]:hidden">
                <IconMenu /> ყველა კატეგორია
              </summary>
              <div className="absolute top-full left-0 z-30 mt-2 grid w-64 gap-0.5 rounded-2xl border border-line bg-bg p-2 shadow-xl">
                {categories.map((c) => (
                  <Link key={c} href={cat(c)} className="rounded-xl px-3 py-2.5 hover:bg-card">
                    {c}
                  </Link>
                ))}
                <Link
                  href="/catalog"
                  className="rounded-xl px-3 py-2.5 font-bold text-brand hover:bg-card"
                >
                  ყველა პროდუქტი →
                </Link>
              </div>
            </details>
            <div className="flex min-w-0 items-center gap-1 overflow-x-auto [scrollbar-width:none]">
              {categories.slice(0, 4).map((c) => (
                <Link
                  key={c}
                  href={cat(c)}
                  className="rounded-xl px-3 py-2 font-medium whitespace-nowrap hover:bg-card"
                >
                  {c}
                </Link>
              ))}
              <Link
                href="/catalog?sale=1"
                className="flex items-center gap-1.5 rounded-xl px-3 py-2 font-medium whitespace-nowrap text-brand hover:bg-card"
              >
                <IconPercent /> შეთავაზებები
              </Link>
              <Link
                href="/#installment"
                className="flex items-center gap-1.5 rounded-xl px-3 py-2 font-medium whitespace-nowrap hover:bg-card"
              >
                <IconCalendar /> განვადება
              </Link>
              <Link
                href="/compare"
                className="rounded-xl px-3 py-2 font-medium whitespace-nowrap hover:bg-card"
              >
                შედარება
              </Link>
              <a
                href="#contact"
                className="rounded-xl px-3 py-2 font-medium whitespace-nowrap hover:bg-card"
              >
                კონტაქტი
              </a>
            </div>
          </div>
        </nav>
      </header>
      <TabBar count={favs.length} signedIn={Boolean(actor)} />
    </>
  );
}
