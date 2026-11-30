"use client";
import { formatGel } from "@kokrochina/core";
import { buttonClass } from "@kokrochina/ui";
import { useActionState, useRef, useState } from "react";
import {
  IconBank,
  IconCalendar,
  IconCard,
  IconCash,
  IconStore,
  IconTruck,
} from "@/components/icons";
import { type CheckoutState, checkoutAction } from "@/server/checkout-actions";

type Shop = {
  deliveryFee: number;
  freeDeliveryFrom: number;
  courierNote: string;
  pickupEnabled: boolean;
  pickupAddress: string;
  pickupHours: string;
  transferEnabled: boolean;
  installmentEnabled: boolean;
  installmentMonths: number;
};
type Pay = "card" | "cash" | "transfer" | "installment";

const STEPS = ["მიწოდება", "გადახდა", "დადასტურება"];

function Option({
  name,
  value,
  checked,
  onChange,
  icon,
  title,
  hint,
  aside,
}: {
  name: string;
  value: string;
  checked: boolean;
  onChange: () => void;
  icon: React.ReactNode;
  title: string;
  hint?: string;
  aside?: React.ReactNode;
}) {
  return (
    <label className="flex cursor-pointer items-center gap-3 rounded-2xl border border-line p-3.5 has-[:checked]:border-brand has-[:checked]:bg-blush/40">
      <input
        type="radio"
        name={name}
        value={value}
        checked={checked}
        onChange={onChange}
        className="size-5 accent-[var(--color-brand)]"
      />
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-card text-brand">
        {icon}
      </span>
      <span className="min-w-0 flex-1">
        <b className="block leading-tight">{title}</b>
        {hint && <small className="text-[13px] text-muted">{hint}</small>}
      </span>
      {aside}
    </label>
  );
}

/** Three steps on one form: delivery, payment, confirmation. Totals follow the delivery choice. */
export function CheckoutForm({
  idempotencyKey,
  defaults,
  shop,
  subtotal,
  initialPay,
  onlinePay = true,
}: {
  idempotencyKey: string;
  defaults?: { name?: string };
  shop: Shop;
  subtotal: number;
  initialPay?: Pay;
  /** False while no bank is connected: card payment is not offered. */
  onlinePay?: boolean;
}) {
  const [state, action, pending] = useActionState<CheckoutState, FormData>(
    checkoutAction,
    undefined,
  );
  const f = state?.fields;
  const [step, setStep] = useState(state?.error ? 2 : 0);
  const [how, setHow] = useState<"courier" | "pickup">(
    f?.fulfillment === "pickup" && shop.pickupEnabled ? "pickup" : "courier",
  );
  const [pay, setPay] = useState<Pay>(
    (f?.paymentMethod as Pay) ?? initialPay ?? (onlinePay ? "card" : "cash"),
  );
  const [contact, setContact] = useState({
    name: f?.customerName ?? defaults?.name ?? "",
    phone: f?.phone ?? "",
    address: f?.address ?? "",
  });
  const steps = useRef<(HTMLDivElement | null)[]>([]);

  const freeCourier = shop.freeDeliveryFrom > 0 && subtotal >= shop.freeDeliveryFrom;
  const delivery = how === "pickup" || freeCourier ? 0 : shop.deliveryFee;
  const total = subtotal + delivery;
  const input = "w-full rounded-xl border border-line bg-bg px-4 py-3";

  function next() {
    const box = steps.current[step];
    const fields = box ? [...box.querySelectorAll<HTMLInputElement>("input")] : [];
    if (fields.every((el) => el.reportValidity())) {
      setStep((s) => Math.min(2, s + 1));
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  const payOptions: [Pay, string, string, React.ReactNode][] = [
    ...(onlinePay
      ? [
          [
            "card",
            "ბარათით ონლაინ",
            "Visa / Mastercard, უსაფრთხო გვერდზე",
            <IconCard key="c" />,
          ] as [Pay, string, string, React.ReactNode],
        ]
      : []),
    [
      "cash",
      how === "pickup" ? "გადახდა მაღაზიაში" : "გადახდა კურიერთან",
      "ნაღდი ან ბარათი",
      <IconCash key="h" />,
    ],
    ...(shop.transferEnabled
      ? [
          [
            "transfer",
            "საბანკო გადარიცხვა",
            "რეკვიზიტებს შეკვეთის შემდეგ ნახავ",
            <IconBank key="b" />,
          ] as [Pay, string, string, React.ReactNode],
        ]
      : []),
    ...(shop.installmentEnabled
      ? [
          [
            "installment",
            "განვადება",
            onlinePay
              ? `${shop.installmentMonths} თვემდე, ონლაინ განაცხადით`
              : `${shop.installmentMonths} თვემდე, განაცხადისთვის დაგიკავშირდებით`,
            <IconCalendar key="i" />,
          ] as [Pay, string, string, React.ReactNode],
        ]
      : []),
  ];
  const payLabel = payOptions.find((p) => p[0] === pay)?.[1];

  return (
    <form action={action} className="grid gap-5">
      <input type="hidden" name="idempotencyKey" value={idempotencyKey} />
      <input type="hidden" name="fulfillment" value={how} />
      <input type="hidden" name="paymentMethod" value={pay} />

      <ol className="grid grid-cols-3 gap-2" aria-label="ნაბიჯები">
        {STEPS.map((s, i) => (
          <li key={s}>
            <button
              type="button"
              disabled={i > step}
              onClick={() => setStep(i)}
              aria-current={i === step ? "step" : undefined}
              className="flex w-full cursor-pointer flex-col items-center gap-1 text-xs font-bold disabled:cursor-default sm:text-sm"
            >
              <span
                className={`grid size-9 place-items-center rounded-full ${i <= step ? "bg-brand text-white" : "bg-card text-muted"}`}
              >
                {i < step ? "✓" : i + 1}
              </span>
              <span className={i === step ? "text-brand" : "text-muted"}>{s}</span>
            </button>
          </li>
        ))}
      </ol>

      <div
        ref={(el) => {
          steps.current[0] = el;
        }}
        className={step === 0 ? "grid gap-3" : "hidden"}
      >
        <h2 className="font-bold">მიწოდების მეთოდი</h2>
        <Option
          name="how"
          value="courier"
          checked={how === "courier"}
          onChange={() => setHow("courier")}
          icon={<IconTruck />}
          title="კურიერით მიტანა"
          hint={shop.courierNote}
          aside={
            <b className={`text-sm whitespace-nowrap ${freeCourier ? "text-ok" : ""}`}>
              {freeCourier ? "უფასო" : formatGel(shop.deliveryFee)}
            </b>
          }
        />
        {shop.pickupEnabled && (
          <Option
            name="how"
            value="pickup"
            checked={how === "pickup"}
            onChange={() => setHow("pickup")}
            icon={<IconStore />}
            title="მაღაზიიდან გატანა"
            hint={[shop.pickupAddress, shop.pickupHours].filter(Boolean).join(" · ")}
            aside={<b className="text-sm text-ok">უფასო</b>}
          />
        )}
        <h2 className="mt-2 font-bold">საკონტაქტო ინფორმაცია</h2>
        <label className="grid gap-1 text-sm font-bold">
          სახელი და გვარი
          <input
            name="customerName"
            required
            minLength={2}
            autoComplete="name"
            value={contact.name}
            onChange={(e) => setContact({ ...contact, name: e.target.value })}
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
            pattern="[+0-9 ()-]{9,}"
            value={contact.phone}
            onChange={(e) => setContact({ ...contact, phone: e.target.value })}
            className={input}
          />
        </label>
        {how === "courier" && (
          <label className="grid gap-1 text-sm font-bold">
            მიწოდების მისამართი
            <input
              name="address"
              required
              minLength={5}
              autoComplete="street-address"
              placeholder="თბილისი, ქუჩა, სახლი, ბინა"
              value={contact.address}
              onChange={(e) => setContact({ ...contact, address: e.target.value })}
              className={input}
            />
          </label>
        )}
        <button type="button" onClick={next} className={buttonClass("primary", "mt-2")}>
          გადახდა →
        </button>
      </div>

      <div
        ref={(el) => {
          steps.current[1] = el;
        }}
        className={step === 1 ? "grid gap-3" : "hidden"}
      >
        <h2 className="font-bold">გადახდის მეთოდი</h2>
        {payOptions.map(([value, title, hint, icon]) => (
          <Option
            key={value}
            name="pay"
            value={value}
            checked={pay === value}
            onChange={() => setPay(value)}
            icon={icon}
            title={title}
            hint={hint}
          />
        ))}
        <div className="mt-2 flex items-center justify-between rounded-2xl bg-card p-4">
          <span className="text-muted">გადასახდელი</span>
          <b className="font-extrabold text-2xl">{formatGel(total)}</b>
        </div>
        <button type="button" onClick={next} className={buttonClass("primary")}>
          შემდეგი →
        </button>
      </div>

      <div className={step === 2 ? "grid gap-3" : "hidden"}>
        <h2 className="font-bold">შეამოწმე და დაადასტურე</h2>
        <dl className="grid gap-2 rounded-2xl border border-line p-4 text-[15px]">
          {[
            [
              "მიწოდება",
              how === "pickup" ? `გატანა: ${shop.pickupAddress}` : `კურიერი: ${contact.address}`,
              0,
            ],
            ["მიმღები", `${contact.name} · ${contact.phone}`, 0],
            ["გადახდა", payLabel, 1],
          ].map(([k, v, back]) => (
            <div key={k as string} className="flex items-start justify-between gap-3">
              <dt className="text-muted">{k}</dt>
              <dd className="text-right">
                {v}{" "}
                <button
                  type="button"
                  onClick={() => setStep(back as number)}
                  className="cursor-pointer text-sm font-bold text-brand"
                >
                  შეცვლა
                </button>
              </dd>
            </div>
          ))}
        </dl>
        <div className="flex items-center justify-between rounded-2xl bg-card p-4">
          <span className="text-muted">სულ</span>
          <b className="font-extrabold text-2xl">{formatGel(total)}</b>
        </div>
        {state?.error && (
          <p role="alert" className="rounded-xl bg-sale/10 px-3.5 py-3 text-[15px] text-sale">
            {state.error}
          </p>
        )}
        <button type="submit" disabled={pending} className={buttonClass("primary")}>
          {pending ? "ვაფორმებ…" : "შეკვეთის დადასტურება ✓"}
        </button>
      </div>
    </form>
  );
}
