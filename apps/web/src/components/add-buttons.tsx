"use client";
import { formatGel } from "@kokrochina/core";
import { Button, buttonClass } from "@kokrochina/ui";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { IconCalendar } from "@/components/icons";
import { addBundleAction, addVariantAction } from "@/lib/actions";

export function AddBundleButton({ bundleId }: { bundleId: string }) {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<string>();
  return (
    <Button
      variant="brand"
      className="min-h-10 px-4 text-sm"
      disabled={pending}
      onClick={() =>
        start(async () => {
          const n = await addBundleAction(bundleId);
          setMsg(`✓ ${n} ნივთი კალათაშია`);
        })
      }
    >
      {msg ?? (pending ? "ვამატებ…" : "ნაკრები კალათაში")}
    </Button>
  );
}

type Variant = { id: string; label: string; priceDelta: number; stock: number };

/** Storage picker, price and the buy buttons. */
export function BuyBox({
  basePrice,
  compareAtPrice,
  variants,
  installmentMonths,
}: {
  basePrice: number;
  compareAtPrice?: number | null;
  installmentMonths: number;
  variants: Variant[];
}) {
  const first =
    variants.find((v) => v.priceDelta === 0 && v.stock > 0) ?? variants.find((v) => v.stock > 0);
  const [selected, setSelected] = useState(first?.id);
  const [pending, start] = useTransition();
  const [added, setAdded] = useState(false);
  const v = variants.find((x) => x.id === selected);
  const price = basePrice + (v?.priceDelta ?? 0);
  const final = price;
  const many = variants.length > 1;
  const router = useRouter();
  const was = compareAtPrice ? compareAtPrice + (v?.priceDelta ?? 0) : null;

  function add(then?: () => void) {
    if (!selected) return;
    start(async () => {
      await addVariantAction(selected);
      setAdded(true);
      then?.();
    });
  }

  return (
    <div>
      <p className="mt-3.5 mb-1 flex flex-wrap items-baseline gap-x-2.5">
        <b className={`font-sans text-[30px] font-extrabold ${was ? "text-sale" : ""}`}>
          {formatGel(final)}
        </b>
        {was && (
          <>
            <s className="text-base text-muted">{formatGel(was)}</s>
            <b className="text-sm text-sale">−{Math.round(100 - (final / was) * 100)}%</b>
          </>
        )}
      </p>
      {installmentMonths > 0 && (
        <p className="text-sm text-muted">
          ან {installmentMonths} × {formatGel(Math.ceil(final / installmentMonths / 100) * 100)}-დან
          განვადებით
        </p>
      )}

      {many && (
        <>
          <div className="mt-5 mb-2.5 text-sm font-bold">მეხსიერება</div>
          <div className="grid grid-cols-3 gap-2">
            {variants.map((x) => (
              <button
                key={x.id}
                type="button"
                disabled={x.stock === 0}
                aria-pressed={selected === x.id}
                onClick={() => setSelected(x.id)}
                className={`min-h-14 cursor-pointer rounded-xl border leading-tight font-bold disabled:cursor-not-allowed disabled:opacity-40 ${
                  selected === x.id ? "border-brand bg-lav text-brand" : "border-line bg-bg"
                }`}
              >
                {x.label}
                <small className="block text-[13px] font-normal opacity-80">
                  {x.stock === 0 ? "ამოიწურა" : formatGel(basePrice + x.priceDelta)}
                </small>
              </button>
            ))}
          </div>
        </>
      )}

      <Button
        variant="brand"
        className="mt-5 w-full max-md:hidden"
        disabled={!selected || pending}
        onClick={() => add()}
      >
        {!selected
          ? "ამოიწურა"
          : added
            ? "✓ კალათაშია"
            : pending
              ? "ვამატებ…"
              : "კალათაში დამატება"}
      </Button>
      {/* Phones: price and the buy button stay on screen above the bottom menu. */}
      <div className="fixed inset-x-0 bottom-[calc(56px+env(safe-area-inset-bottom))] z-30 flex items-center gap-3 border-t border-line bg-bg/95 px-4 py-2.5 backdrop-blur md:hidden">
        <div className="min-w-0">
          <b className={`block text-xl leading-tight font-extrabold ${was ? "text-sale" : ""}`}>
            {formatGel(final)}
          </b>
          {v && <small className="block truncate text-xs text-muted">{v.label}</small>}
        </div>
        <Button
          variant="primary"
          size="md"
          className="ml-auto flex-1"
          disabled={!selected || pending}
          onClick={() => add()}
        >
          {!selected
            ? "ამოიწურა"
            : added
              ? "✓ კალათაშია"
              : pending
                ? "ვამატებ…"
                : "კალათაში დამატება"}
        </Button>
      </div>
      {installmentMonths > 0 && (
        <button
          type="button"
          disabled={!selected || pending}
          onClick={() => add(() => router.push("/checkout?pay=installment"))}
          className={buttonClass("secondary", "mt-5 w-full md:mt-2")}
        >
          <IconCalendar /> განვადებით ყიდვა
        </button>
      )}
    </div>
  );
}
