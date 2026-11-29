import type { ComponentProps } from "react";
import { cn } from "./cn";

/**
 * One button system for the whole site and the admin:
 * primary (violet, buy/save), secondary (white with a line), soft (light violet), danger (red).
 * Older names map onto these so every page looks the same.
 */
const variants = {
  primary: "bg-brand text-white hover:bg-brand-deep",
  secondary: "border border-line bg-bg text-ink hover:border-ink/25 hover:bg-card",
  soft: "bg-lav text-brand hover:bg-brand/15",
  danger: "bg-sale/10 text-sale hover:bg-sale/15",
  brand: "bg-brand text-white hover:bg-brand-deep",
  ink: "bg-brand text-white hover:bg-brand-deep",
  white: "border border-line bg-bg text-ink hover:bg-card",
  outline: "border border-line bg-bg text-ink hover:border-ink/25 hover:bg-card",
} as const;

const sizes = {
  sm: "min-h-9 px-3.5 text-sm",
  md: "min-h-11 px-5 text-[15px]",
  lg: "min-h-12 px-6 text-base",
} as const;

export type ButtonVariant = keyof typeof variants;
export type ButtonSize = keyof typeof sizes;

const base =
  "inline-flex cursor-pointer items-center justify-center gap-2 rounded-full font-bold whitespace-nowrap no-underline transition-colors disabled:cursor-not-allowed disabled:opacity-50 [&_svg]:size-[18px] [&_svg]:shrink-0";

export type ButtonProps = ComponentProps<"button"> & { variant?: ButtonVariant; size?: ButtonSize };

export function Button({ variant = "primary", size = "lg", className, ...props }: ButtonProps) {
  return <button className={cn(base, sizes[size], variants[variant], className)} {...props} />;
}

/** Same look for links and other elements. */
export const buttonClass = (
  variant: ButtonVariant = "primary",
  className?: string,
  size: ButtonSize = "lg",
) => cn(base, sizes[size], variants[variant], className);

/** Toggle chips for filters: selected ones are light violet. */
export const chipClass = (on: boolean, className?: string) =>
  cn(
    "inline-flex min-h-9 cursor-pointer items-center rounded-full border px-3.5 text-sm whitespace-nowrap no-underline transition-colors",
    on
      ? "border-brand bg-lav font-bold text-brand"
      : "border-line bg-bg font-medium text-ink hover:border-ink/25",
    className,
  );
