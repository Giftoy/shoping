"use client";
import { Button } from "@kokrochina/ui";
import { useActionState } from "react";
import { type CheckoutState, checkoutAction } from "@/server/checkout-actions";

const METHODS = [
  ["card", "ბარათით", "Visa / Mastercard, უსაფრთხო გვერდზე"],
  ["installment", "განვადებით", "12 თვე, 0%"],
  ["cash", "ადგილზე", "კურიერთან, ნაღდი ან ბარათი"],
] as const;

export function CheckoutForm({
  idempotencyKey,
  defaults,
}: {
  idempotencyKey: string;
  defaults?: { name?: string };
}) {
  const [state, action, pending] = useActionState<CheckoutState, FormData>(
    checkoutAction,
    undefined,
  );
  const f = state?.fields;
  const input = "w-full rounded-xl border border-line bg-bg px-4 py-3";
  return (
    <form action={action} className="grid gap-3">
      <input type="hidden" name="idempotencyKey" value={idempotencyKey} />
      <label className="grid gap-1 text-sm font-bold">
        სახელი და გვარი
        <input
          name="customerName"
          required
          minLength={2}
          autoComplete="name"
          defaultValue={f?.customerName ?? defaults?.name}
          className={input}
        />
      </label>
      <label className="grid gap-1 text-sm font-bold">
        ტელეფონი
        <input
          name="phone"
          required
          inputMode="tel"
          autoComplete="tel"
          placeholder="5XX XX XX XX"
          defaultValue={f?.phone}
          className={input}
        />
      </label>
      <label className="grid gap-1 text-sm font-bold">
        მისამართი
        <input
          name="address"
          required
          minLength={5}
          autoComplete="street-address"
          placeholder="თბილისი, ქუჩა, სახლი, ბინა"
          defaultValue={f?.address}
          className={input}
        />
      </label>
      <fieldset className="mt-2 grid gap-2">
        <legend className="mb-1 text-sm font-bold">გადახდა</legend>
        {METHODS.map(([value, label, hint], i) => (
          <label
            key={value}
            className="flex cursor-pointer items-start gap-3 rounded-2xl border border-line p-3.5 text-[15px] has-[:checked]:border-ink"
          >
            <input
              type="radio"
              name="paymentMethod"
              value={value}
              defaultChecked={(f?.paymentMethod ?? "card") === value || (!f && i === 0)}
              className="mt-1 size-4"
            />
            <span>
              <b className="block">{label}</b>
              <small className="text-[13px] text-muted">{hint}</small>
            </span>
          </label>
        ))}
      </fieldset>
      {state?.error && (
        <p role="alert" className="rounded-xl bg-blush px-3.5 py-3 text-[15px] text-brand">
          {state.error}
        </p>
      )}
      <Button variant="brand" disabled={pending} className="mt-2 w-full">
        {pending ? "ვაფორმებ…" : "შეკვეთის დადასტურება"}
      </Button>
    </form>
  );
}
