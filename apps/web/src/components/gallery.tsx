"use client";
import { useState } from "react";

/** Product photos: large image with thumbnails underneath. */
export function Gallery({ name, ids }: { name: string; ids: string[] }) {
  const [active, setActive] = useState(0);
  const current = ids[active] ?? ids[0];
  return (
    <div className="grid gap-3">
      <div className="aspect-[4/5] overflow-hidden rounded-[20px] bg-card">
        {/* biome-ignore lint/performance/noImgElement: served pre-sized from /media */}
        <img src={`/media/${current}`} alt={name} className="h-full w-full object-cover" />
      </div>
      {ids.length > 1 && (
        <div className="flex gap-2 overflow-x-auto">
          {ids.map((id, i) => (
            <button
              key={id}
              type="button"
              onClick={() => setActive(i)}
              aria-label={`${name}, ფოტო ${i + 1}`}
              aria-current={i === active}
              className={`size-16 shrink-0 cursor-pointer overflow-hidden rounded-xl border-2 ${i === active ? "border-brand" : "border-transparent"}`}
            >
              {/* biome-ignore lint/performance/noImgElement: thumbnail */}
              <img src={`/media/${id}`} alt="" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
