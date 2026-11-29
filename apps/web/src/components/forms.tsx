"use client";
import { Button } from "@kokrochina/ui";
import { useActionState } from "react";
import type { FormState } from "@/server/result";

export const field = "w-full rounded-xl border border-line bg-bg px-4 py-3";
export const labelCls = "grid gap-1 text-sm font-bold";

/** A form bound to a server action that returns FormState; shows the error or success line. */
export function ActionForm({
  action,
  submit,
  children,
  className = "grid gap-3",
}: {
  action: (state: FormState, form: FormData) => Promise<FormState>;
  submit: string;
  children: React.ReactNode;
  className?: string;
}) {
  const [state, formAction, pending] = useActionState(action, undefined);
  return (
    <form action={formAction} className={className}>
      {children}
      {state?.error && (
        <p role="alert" className="rounded-xl bg-blush px-3.5 py-3 text-[15px] text-brand">
          {state.error}
        </p>
      )}
      {state?.ok && state.message && (
        <p role="status" className="rounded-xl bg-[#dcf3e6] px-3.5 py-3 text-[15px] text-[#145f37]">
          ✓ {state.message}
        </p>
      )}
      <Button variant="brand" disabled={pending}>
        {pending ? "…" : submit}
      </Button>
    </form>
  );
}

/** Small inline submit button for row actions (approve, ship, hide…). */
export function RowButton({
  children,
  tone = "ink",
}: {
  children: React.ReactNode;
  tone?: "ink" | "brand" | "outline";
}) {
  const cls = {
    ink: "bg-ink text-bg",
    brand: "bg-brand text-white",
    outline: "border border-line",
  }[tone];
  return (
    <button
      type="submit"
      className={`min-h-9 cursor-pointer rounded-full px-3.5 text-sm font-bold whitespace-nowrap ${cls}`}
    >
      {children}
    </button>
  );
}
