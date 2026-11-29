import Link from "@/components/link";

export function StatCard({
  icon,
  label,
  value,
  href,
}: {
  icon: React.ReactNode;
  label: string;
  value: string | number;
  href?: string;
}) {
  const body = (
    <>
      <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-blush text-brand">
        {icon}
      </span>
      <span className="min-w-0">
        <small className="block text-[13px] leading-tight text-muted sm:truncate">{label}</small>
        <b className="font-extrabold text-[clamp(18px,2.2vw,24px)] whitespace-nowrap">{value}</b>
      </span>
    </>
  );
  const cls =
    "flex flex-col items-start gap-2.5 rounded-[20px] sm:flex-row sm:items-center sm:gap-3 border border-line bg-bg p-3.5 shadow-[0_1px_0_rgba(0,0,0,.02)]";
  return href ? (
    <Link href={href as "/"} className={`${cls} hover:border-brand/40`}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}
