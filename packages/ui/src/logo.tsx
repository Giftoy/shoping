import { cn } from "./cn";

/** კოკროჭინა: phone mark + wordmark, optional tagline. */
export function Logo({ className, tagline }: { className?: string; tagline?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2 text-[24px]", className)}>
      <svg viewBox="0 0 28 40" aria-hidden className="h-[1.45em] w-auto shrink-0" fill="none">
        <rect
          x="2"
          y="2"
          width="24"
          height="36"
          rx="6"
          className="stroke-brand"
          strokeWidth="3.2"
        />
        <rect x="10.5" y="5.2" width="7" height="2" rx="1" className="fill-brand" />
        <rect x="6.5" y="10" width="15" height="22" rx="2.5" className="fill-brand" opacity=".2" />
      </svg>
      <span className="leading-none">
        <b className="block font-sans font-extrabold tracking-[-0.03em]">კოკროჭინა</b>
        {tagline && (
          <small className="mt-0.5 block text-[0.5em] font-normal tracking-normal text-muted">
            {tagline}
          </small>
        )}
      </span>
    </span>
  );
}
