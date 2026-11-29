import { cn } from "./cn";

/** კოკროჭინა wordmark with the pomegranate seed pair. */
export function Logo({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-0.5 font-sans text-[24px] font-extrabold tracking-[-0.03em]",
        className,
      )}
    >
      კოკროჭინა
      <i
        aria-hidden
        className="ml-[3px] inline-block size-2.5 rounded-full bg-brand shadow-[5px_-6px_0_-2px_var(--color-brand)]"
      />
    </span>
  );
}
