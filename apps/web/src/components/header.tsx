import { Logo } from "@kokrochina/ui";
import Link from "next/link";
import { cartCount } from "@/lib/cart";
import { getActor } from "@/server/actor";

export async function Header() {
  const [count, actor] = await Promise.all([cartCount(), getActor()]);
  return (
    <header className="sticky top-0 z-10 border-b border-line bg-bg">
      <div className="wrap flex h-[68px] items-center gap-4">
        <Link href="/" aria-label="კოკროჭინა" className="text-ink no-underline">
          <Logo />
        </Link>
        <form action="/catalog" className="hidden flex-1 md:block">
          <label className="flex items-center gap-2 rounded-full border border-line bg-card px-4 py-2.5">
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden
            >
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-4-4" />
            </svg>
            <input
              name="q"
              placeholder="მოძებნე: ქეისი, დამტენი, Nova 12…"
              className="w-full bg-transparent outline-none"
            />
          </label>
        </form>
        <nav className="ml-auto flex items-center gap-1.5 text-[15px]">
          <Link href="/catalog" className="rounded-full px-3 py-2 font-medium">
            კატალოგი
          </Link>
          <Link href="/compare" className="hidden rounded-full px-3 py-2 font-medium sm:inline">
            შედარება
          </Link>
          {actor?.role === "admin" && (
            <Link href="/admin" className="hidden rounded-full px-3 py-2 font-medium md:inline">
              ადმინი
            </Link>
          )}
          {actor && actor.shopIds.length > 0 && (
            <Link href="/seller" className="hidden rounded-full px-3 py-2 font-medium md:inline">
              ჩემი მაღაზია
            </Link>
          )}
          <Link
            href={actor ? "/account" : "/sign-in"}
            aria-label={actor ? "ჩემი კაბინეტი" : "შესვლა"}
            className="grid size-11 place-items-center rounded-full border border-line"
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden
            >
              <circle cx="12" cy="8" r="4" />
              <path d="M4 21c0-4 4-6 8-6s8 2 8 6" />
            </svg>
          </Link>
          <Link
            href="/cart"
            aria-label={`კალათა, ${count} ნივთი`}
            className="relative grid size-11 place-items-center rounded-full border border-line"
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden
            >
              <path d="M5 8h14l-1.2 11H6.2z" />
              <path d="M9 8V6a3 3 0 0 1 6 0v2" />
            </svg>
            <b className="absolute -top-1 -right-1 grid h-5 min-w-5 place-items-center rounded-full bg-brand px-1.5 text-xs text-white">
              {count}
            </b>
          </Link>
        </nav>
      </div>
    </header>
  );
}
