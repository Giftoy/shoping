"use client";
import { bestColumns, formatGel, toggleCompare } from "@kokrochina/core";
import { type ArtKind, DeviceArt } from "@kokrochina/ui";
import Link from "next/link";
import { useState } from "react";

export type ComparePhone = {
  id: string;
  slug: string;
  name: string;
  price: number;
  art: ArtKind;
  color: string;
  used: boolean;
  battery: number | null;
  storage: string;
  specs: {
    screen: string;
    camera: string;
    battery: string;
    screenIn: number;
    cameraMp: number;
    batteryMah: number;
  };
};

export function CompareTable({
  phones,
  tradeIn,
}: {
  phones: ComparePhone[];
  tradeIn?: { name: string; value: number };
}) {
  const [ids, setIds] = useState(phones.slice(0, 3).map((p) => p.id));
  const list = ids.flatMap((id) => phones.filter((p) => p.id === id));

  type Row = {
    label: string;
    value: (p: ComparePhone) => number;
    better?: "min" | "max";
    show: (p: ComparePhone) => string;
  };
  const rows: Row[] = [
    { label: "ფასი", value: (p) => p.price, better: "min", show: (p) => formatGel(p.price) },
    ...(tradeIn
      ? [
          {
            label: `ჩაბარებით (${tradeIn.name})`,
            value: (p: ComparePhone) => p.price - tradeIn.value,
            better: "min" as const,
            show: (p: ComparePhone) => formatGel(Math.max(0, p.price - tradeIn.value)),
          },
        ]
      : []),
    { label: "ეკრანი", value: (p) => p.specs.screenIn, better: "max", show: (p) => p.specs.screen },
    {
      label: "მთავარი კამერა",
      value: (p) => p.specs.cameraMp,
      better: "max",
      show: (p) => p.specs.camera,
    },
    {
      label: "ბატარეა",
      value: (p) => p.specs.batteryMah,
      better: "max",
      show: (p) => p.specs.battery,
    },
    { label: "მეხსიერება", value: () => 0, show: (p) => p.storage },
    {
      label: "მდგომარეობა",
      value: () => 0,
      show: (p) => (p.used ? `მეორადი · ბატარეა ${p.battery}%` : "ახალი"),
    },
  ];

  return (
    <div>
      <div className="mb-3 flex flex-wrap gap-2">
        {phones.map((p) => (
          <button
            key={p.id}
            type="button"
            aria-pressed={ids.includes(p.id)}
            onClick={() => setIds((cur) => toggleCompare(cur, p.id))}
            className={`inline-flex min-h-10 cursor-pointer items-center rounded-full border px-3.5 text-sm whitespace-nowrap ${ids.includes(p.id) ? "border-ink bg-ink text-bg" : "border-line bg-bg"}`}
          >
            {p.name.split(",")[0]}
          </button>
        ))}
      </div>
      <div className="overflow-x-auto rounded-[18px] border border-line">
        <table className="w-full min-w-[560px] border-collapse text-sm">
          <thead>
            <tr>
              <th className="border-b border-line p-3.5" />
              {list.map((p) => (
                <th
                  key={p.id}
                  className="border-b border-line p-3.5 text-left align-bottom font-bold"
                >
                  <div className="mb-1.5 h-[70px] w-14 overflow-hidden rounded-[10px]">
                    <DeviceArt kind={p.art} color={p.color} />
                  </div>
                  {p.name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const best = r.better ? bestColumns(list.map(r.value), r.better) : new Set<number>();
              return (
                <tr key={r.label}>
                  <td className="border-b border-line p-3.5 text-muted">{r.label}</td>
                  {list.map((p, i) => (
                    <td
                      key={p.id}
                      className={`border-b border-line p-3.5 whitespace-nowrap ${best.has(i) ? "font-bold text-brand" : ""}`}
                    >
                      {r.show(p)}
                    </td>
                  ))}
                </tr>
              );
            })}
            <tr>
              <td className="p-3.5" />
              {list.map((p) => (
                <td key={p.id} className="p-3.5">
                  <Link
                    href={`/product/${p.slug}`}
                    className="inline-flex min-h-10 items-center rounded-full border border-line px-3.5"
                  >
                    ნახე
                  </Link>
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
