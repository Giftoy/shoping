"use client";
import { useTransition } from "react";
import { setDeviceAction } from "@/lib/actions";

/** "ჩემი ტელეფონი" selector shown in the blush bar. */
export function DevicePicker({
  models,
  current,
}: {
  models: { slug: string; name: string }[];
  current?: string;
}) {
  const [pending, start] = useTransition();
  return (
    <label className="ml-auto inline-flex items-center gap-2 text-sm">
      <span className="sr-only">ჩემი ტელეფონი</span>
      <select
        value={current ?? ""}
        disabled={pending}
        onChange={(e) => start(() => setDeviceAction(e.target.value))}
        className="min-h-11 cursor-pointer rounded-full border border-line bg-bg px-4 text-[15px] font-bold"
      >
        {!current && <option value="">აირჩიე შენი ტელეფონი…</option>}
        {models.map((m) => (
          <option key={m.slug} value={m.slug}>
            {m.name}
          </option>
        ))}
      </select>
    </label>
  );
}
