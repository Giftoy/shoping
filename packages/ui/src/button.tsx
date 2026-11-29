import type { ComponentProps } from "react";
import { cn } from "./cn";

const variants = {
  ink: "bg-ink text-bg",
  brand: "bg-brand text-white",
  white: "bg-white text-[#1d0f15]",
  outline: "border-[1.5px] border-current bg-transparent",
} as const;

export type ButtonProps = ComponentProps<"button"> & { variant?: keyof typeof variants };

export function Button({ variant = "ink", className, ...props }: ButtonProps) {
  return (
    <button
      className={cn(
        "inline-flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-full px-[22px] font-bold transition-opacity disabled:opacity-50",
        variants[variant],
        className,
      )}
      {...props}
    />
  );
}

/** Same look for links. */
export const buttonClass = (variant: keyof typeof variants = "ink", className?: string) =>
  cn(
    "inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-[22px] font-bold no-underline",
    variants[variant],
    className,
  );
