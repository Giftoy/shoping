"use client";
import {
  CONDITIONS,
  type Condition,
  estimateTradeIn,
  formatGel,
  STORAGE_BONUS,
  type Storage,
} from "@kokrochina/core";
import { useState } from "react";

type Model = { slug: string; name: string; tradeInBase: number };

export function TradeInCalculator({ models, initial }: { models: Model[]; initial?: string }) {
  const accepted = models.filter((m) => m.tradeInBase > 0);
  const [slug, setSlug] = useState(
    initial && accepted.some((m) => m.slug === initial) ? initial : accepted[0]?.slug,
  );
  const [storage, setStorage] = useState<Storage>(128);
  const [condition, setCondition] = useState<Condition>("good");
  const model = accepted.find((m) => m.slug === slug);
  const value = model ? estimateTradeIn(model.tradeInBase, storage, condition) : 0;
  const field =
    "h-12 rounded-xl border border-white/30 bg-white/10 px-3 text-base text-inherit [&>option]:text-[#1d0f15]";

  return (
    <div className="grid gap-3.5 rounded-3xl bg-ink p-6 text-bg">
      <label className="grid gap-1.5 text-sm">
        მოდელი
        <select value={slug} onChange={(e) => setSlug(e.target.value)} className={field}>
          {accepted.map((m) => (
            <option key={m.slug} value={m.slug}>
              {m.name}
            </option>
          ))}
        </select>
      </label>
      <label className="grid gap-1.5 text-sm">
        მეხსიერება
        <select
          value={storage}
          onChange={(e) => setStorage(Number(e.target.value) as Storage)}
          className={field}
        >
          {Object.keys(STORAGE_BONUS).map((s) => (
            <option key={s} value={s}>
              {s} GB
            </option>
          ))}
        </select>
      </label>
      <div>
        <p className="mb-1.5 text-sm">მდგომარეობა</p>
        <div className="grid grid-cols-3 gap-1.5">
          {(Object.keys(CONDITIONS) as Condition[]).map((c) => (
            <button
              key={c}
              type="button"
              aria-pressed={condition === c}
              onClick={() => setCondition(c)}
              className={`min-h-11 cursor-pointer rounded-xl border text-sm ${condition === c ? "border-sun bg-sun font-bold text-[#1d0f15]" : "border-white/30"}`}
            >
              {CONDITIONS[c].label}
            </button>
          ))}
        </div>
      </div>
      <div className="mt-1.5">
        <p className="text-sm">მიიღებ</p>
        <p
          className="font-display text-[clamp(34px,5vw,48px)] leading-none font-extrabold text-sun"
          aria-live="polite"
        >
          {formatGel(value)}
        </p>
      </div>
    </div>
  );
}
