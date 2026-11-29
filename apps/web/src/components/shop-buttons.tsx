"use client";
import { useOptimistic, useState, useTransition } from "react";
import { IconCart, IconHeart } from "@/components/icons";
import { quickAddAction, toggleFavoriteAction } from "@/lib/actions";

export function FavButton({
  productId,
  on,
  className = "",
}: {
  productId: string;
  on: boolean;
  className?: string;
}) {
  const [optimistic, set] = useOptimistic(on);
  const [, start] = useTransition();
  return (
    <button
      type="button"
      aria-pressed={optimistic}
      aria-label={optimistic ? "რჩეულებიდან ამოღება" : "რჩეულებში დამატება"}
      onClick={() =>
        start(async () => {
          set(!optimistic);
          await toggleFavoriteAction(productId);
        })
      }
      className={`grid size-10 cursor-pointer place-items-center rounded-full bg-bg/90 shadow-sm ${optimistic ? "text-brand" : "text-muted hover:text-brand"} ${className}`}
    >
      <IconHeart filled={optimistic} />
    </button>
  );
}

export function QuickAddButton({
  productId,
  disabled,
  icon = false,
}: {
  productId: string;
  disabled?: boolean;
  /** Round icon-only button for the product card. */
  icon?: boolean;
}) {
  const [pending, start] = useTransition();
  const [state, setState] = useState<"idle" | "added" | "out">("idle");
  const label =
    disabled || state === "out"
      ? "ამოიწურა"
      : state === "added"
        ? "✓ კალათაშია"
        : pending
          ? "…"
          : "კალათაში";
  if (icon)
    return (
      <button
        type="button"
        aria-label={label}
        title={label}
        disabled={disabled || pending}
        onClick={() =>
          start(async () => {
            setState((await quickAddAction(productId)) ? "added" : "out");
          })
        }
        className="grid size-10 shrink-0 cursor-pointer place-items-center rounded-full bg-brand text-white transition hover:bg-brand-deep disabled:cursor-not-allowed disabled:bg-line disabled:text-muted [&_svg]:size-5"
      >
        {state === "added" ? "✓" : <IconCart />}
      </button>
    );
  return (
    <button
      type="button"
      disabled={disabled || pending}
      onClick={() =>
        start(async () => {
          setState((await quickAddAction(productId)) ? "added" : "out");
        })
      }
      className="flex min-h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-brand px-3 text-sm font-bold text-white transition hover:bg-brand-deep disabled:cursor-not-allowed disabled:bg-line disabled:text-muted [&_svg]:size-[18px]"
    >
      <IconCart />
      {disabled || state === "out"
        ? "ამოიწურა"
        : state === "added"
          ? "✓ კალათაშია"
          : pending
            ? "…"
            : "კალათაში"}
    </button>
  );
}
