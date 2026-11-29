import { IconHomeSolid } from "@/components/icons";
import Link from "@/components/link";

/** Home icon / links / current page — the same on every shop page. */
export function Breadcrumbs({ items }: { items: { label: string; href?: string }[] }) {
  return (
    <nav aria-label="ნავიგაცია" className="mb-2 flex min-w-0 items-center gap-2 text-sm text-muted">
      <Link href="/" aria-label="მთავარი" className="shrink-0 text-muted hover:text-ink">
        <IconHomeSolid />
      </Link>
      {items.map((i) => (
        <span key={i.label} className="flex min-w-0 items-center gap-2">
          <span>/</span>
          {i.href ? (
            <Link href={i.href as "/"} className="truncate hover:text-ink">
              {i.label}
            </Link>
          ) : (
            <span className="truncate">{i.label}</span>
          )}
        </span>
      ))}
    </nav>
  );
}
