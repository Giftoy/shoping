import { cn } from "./cn";

/** MoLo wordmark: Unbounded + a pomegranate seed pair. */
export function Logo({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-0.5 font-display text-[26px] font-extrabold tracking-[-0.04em]",
        className,
      )}
    >
      MoLo
      <i
        aria-hidden
        className="ml-[3px] inline-block size-2.5 rounded-full bg-brand shadow-[5px_-6px_0_-2px_var(--color-brand)]"
      />
    </span>
  );
}
