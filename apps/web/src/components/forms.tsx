"use client";
import { Button } from "@kokrochina/ui";
import { startTransition, useActionState } from "react";
import type { FormState } from "@/server/result";

export const field = "w-full rounded-xl border border-line bg-bg px-4 py-3";
export const labelCls = "grid gap-1 text-sm font-bold";

/** A form bound to a server action that returns FormState; shows the error or success line. */
export function ActionForm({
  action,
  submit,
  children,
  className = "grid gap-3",
  prepare,
}: {
  action: (state: FormState, form: FormData) => Promise<FormState>;
  submit: string;
  children: React.ReactNode;
  className?: string;
  /** Adds data that is not in the fields, such as resized photos. */
  prepare?: (form: FormData) => void;
}) {
  const [state, formAction, pending] = useActionState(action, undefined);
  // Submitting by hand keeps what was typed when the server says no (React resets action forms).
  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    prepare?.(data);
    startTransition(() => formAction(data));
  }
  return (
    <form action={formAction} onSubmit={onSubmit} className={className}>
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
