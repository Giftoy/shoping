import { CategoryIcon } from "@/components/category-icon";
import Link from "@/components/link";

/** The one category picker: small icon tiles that scroll sideways on phones. */
export function CategoryRow({
  categories,
  current,
  hrefFor,
  withAll = false,
}: {
  categories: string[];
  current?: string | null;
  hrefFor: (category: string | null) => string;
  withAll?: boolean;
}) {
  const list: (string | null)[] = withAll ? [null, ...categories] : categories;
  return (
    <nav
      aria-label="კატეგორიები"
      className="-mx-[max(4vw,16px)] flex snap-x scroll-px-[max(4vw,16px)] gap-2.5 overflow-x-auto px-[max(4vw,16px)] pb-1 [scrollbar-width:none]"
    >
      {list.map((c) => {
        const on = withAll && (current ?? null) === c;
        return (
          <Link
            key={c ?? "all"}
            href={hrefFor(c) as "/"}
            aria-current={on ? "page" : undefined}
            className={`flex w-[78px] flex-none snap-start flex-col items-center justify-center gap-1.5 rounded-2xl border px-1 py-3 text-center text-[11px] leading-tight transition-colors md:w-[112px] md:text-[13px] ${on ? "border-brand bg-lav font-bold text-brand" : "border-transparent bg-card text-ink hover:border-line"}`}
          >
            <span className={on ? "text-brand" : "text-ink/80"}>
              <CategoryIcon name={c} />
            </span>
            <span className="line-clamp-2">{c ?? "ყველა"}</span>
          </Link>
        );
      })}
    </nav>
  );
}
