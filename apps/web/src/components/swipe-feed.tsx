"use client";
import { formatGel } from "@molo/core";
import { Garment, type GarmentKind } from "@molo/ui";
import Link from "next/link";
import { useState } from "react";

type Card = {
  id: string;
  slug: string;
  name: string;
  shop: string;
  price: number;
  garment: GarmentKind;
  color: string;
};

/** "შენთვის" swipe feed. Choices stay client-side for now; next step is persisting them as taste signals. */
export function SwipeFeed({ cards }: { cards: Card[] }) {
  const [deck, setDeck] = useState(cards);
  const [leaving, setLeaving] = useState<"l" | "r">();
  const [liked, setLiked] = useState(0);

  const swipe = (dir: "l" | "r") => {
    if (!deck.length || leaving) return;
    setLeaving(dir);
    if (dir === "r") setLiked((n) => n + 1);
    setTimeout(() => {
      setDeck((d) => d.slice(0, -1));
      setLeaving(undefined);
    }, 300);
  };

  return (
    <div className="relative mx-auto h-[430px] w-full max-w-[340px]">
      {deck.length === 0 && (
        <div className="absolute inset-x-0 top-0 bottom-[70px] grid place-items-center rounded-2xl border border-dashed border-line p-10 text-center text-muted">
          <p>
            ფიდი მორგებულია ({liked} მოგეწონა).{" "}
            <Link href="/catalog" className="text-brand">
              ნახე შერჩევა
            </Link>
          </p>
        </div>
      )}
      {deck.map((c, i) => {
        const top = i === deck.length - 1;
        const out = top && leaving;
        return (
          <div
            key={c.id}
            className="absolute inset-x-0 top-0 bottom-[70px] overflow-hidden rounded-[22px] bg-card shadow-[0_10px_24px_rgba(40,0,10,.14)] transition-[transform,opacity] duration-300"
            style={
              out
                ? {
                    transform: `translateX(${leaving === "l" ? -120 : 120}%) rotate(${leaving === "l" ? -14 : 14}deg)`,
                    opacity: 0,
                  }
                : undefined
            }
          >
            <Garment kind={c.garment} color={c.color} />
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-b from-transparent to-[rgba(20,5,10,.75)] p-3.5 text-white">
              <small>{c.shop}</small>
              <p className="font-bold">{c.name}</p>
              <p className="font-display">{formatGel(c.price)}</p>
            </div>
          </div>
        );
      })}
      <div className="absolute inset-x-0 bottom-0 flex justify-center gap-[18px]">
        <button
          type="button"
          aria-label="არ მომწონს"
          onClick={() => swipe("l")}
          className="size-14 cursor-pointer rounded-full border border-line bg-bg text-xl"
        >
          ✕
        </button>
        <button
          type="button"
          aria-label="მომწონს"
          onClick={() => swipe("r")}
          className="size-14 cursor-pointer rounded-full border border-brand bg-brand text-xl text-white"
        >
          ♥
        </button>
      </div>
    </div>
  );
}
