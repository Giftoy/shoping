import { buttonClass } from "@kokrochina/ui";
import Link from "@/components/link";

/** The one empty-state block used on every shop page. */
export function EmptyState({
  icon,
  title,
  text,
  href = "/catalog",
  action = "კატალოგში გადასვლა",
}: {
  icon: React.ReactNode;
  title: string;
  text?: string;
  href?: string;
  action?: string;
}) {
  return (
    <div className="grid justify-items-center gap-2 rounded-[20px] bg-card px-6 py-12 text-center">
      <span className="grid size-14 place-items-center rounded-full bg-bg text-brand [&_svg]:size-6">
        {icon}
      </span>
      <h2 className="mt-1 text-lg font-extrabold">{title}</h2>
      {text && <p className="max-w-sm text-[15px] text-muted">{text}</p>}
      <Link href={href as "/"} className={buttonClass("primary", "mt-3", "md")}>
        {action}
      </Link>
    </div>
  );
}
