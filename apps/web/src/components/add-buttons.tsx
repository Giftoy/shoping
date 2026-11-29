"use client";
import { Button } from "@molo/ui";
import { useState, useTransition } from "react";
import { addLookAction, addVariantAction } from "@/lib/actions";

export function AddLookButton({ lookId }: { lookId: string }) {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<string>();
  return (
    <Button
      variant="brand"
      className="min-h-10 px-4 text-sm"
      disabled={pending}
      onClick={() =>
        start(async () => {
          const n = await addLookAction(lookId);
          setMsg(`✓ ${n} ნივთი კალათაშია`);
        })
      }
    >
      {msg ?? (pending ? "ვამატებ…" : "მთლიანი სახე კალათაში")}
    </Button>
  );
}

export function SizePicker({
  sizes,
  best,
}: {
  sizes: Array<{ id: string; size: string; stock: number }>;
  best?: string;
}) {
  const initial =
    sizes.find((s) => s.size === best && s.stock > 0) ?? sizes.find((s) => s.stock > 0);
  const [selected, setSelected] = useState(initial?.id);
  const [pending, start] = useTransition();
  const [added, setAdded] = useState(false);
  return (
    <div>
      <div className="mt-5 mb-2.5 flex justify-between text-sm font-bold">
        <span>ზომა</span>
        {best && <span className="text-muted">ყვითელი წერტილი: შენი ზომა</span>}
      </div>
      <div className="grid grid-cols-5 gap-2">
        {sizes.map((s) => (
          <button
            key={s.id}
            type="button"
            disabled={s.stock === 0}
            aria-pressed={selected === s.id}
            onClick={() => setSelected(s.id)}
            className={`relative h-12 cursor-pointer rounded-xl border font-bold disabled:cursor-not-allowed disabled:line-through disabled:opacity-40 ${
              selected === s.id ? "border-ink bg-ink text-bg" : "border-line bg-bg"
            }`}
          >
            {s.size}
            {s.size === best && (
              <span className="absolute -top-1.5 -right-1.5 size-3.5 rounded-full border-2 border-bg bg-sun" />
            )}
          </button>
        ))}
      </div>
      <Button
        variant="brand"
        className="mt-5 w-full"
        disabled={!selected || pending}
        onClick={() =>
          selected &&
          start(async () => {
            await addVariantAction(selected);
            setAdded(true);
          })
        }
      >
        {added ? "✓ კალათაშია" : pending ? "ვამატებ…" : "კალათაში დამატება"}
      </Button>
    </div>
  );
}
