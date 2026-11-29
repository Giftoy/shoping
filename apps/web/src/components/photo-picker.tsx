"use client";
import { useEffect, useRef, useState } from "react";
import { IconCamera, IconClose, IconImage } from "@/components/icons";
import { toWebp } from "./image-upload";

export type PickedPhoto = { key: number; file: File; url: string; width: number; height: number };

/**
 * Lets the owner take or choose photos before the product exists. Photos are resized in the
 * browser right away; the form adds them on submit via `appendPhotos`.
 */
export function PhotoPicker({
  photos,
  onChange,
  max = 12,
}: {
  photos: PickedPhoto[];
  onChange: (next: PickedPhoto[]) => void;
  max?: number;
}) {
  const camera = useRef<HTMLInputElement>(null);
  const gallery = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const latest = useRef(photos);
  latest.current = photos;

  useEffect(
    () => () => {
      for (const p of latest.current) URL.revokeObjectURL(p.url);
    },
    [],
  );

  async function onPick(e: React.ChangeEvent<HTMLInputElement>) {
    const files = [...(e.target.files ?? [])].slice(0, max - photos.length);
    e.target.value = "";
    if (!files.length) return;
    setBusy(true);
    setError(undefined);
    const added: PickedPhoto[] = [];
    for (const f of files) {
      try {
        const { blob, width, height } = await toWebp(f);
        const file = new File([blob], "photo.webp", { type: "image/webp" });
        added.push({ key: Math.random(), file, url: URL.createObjectURL(blob), width, height });
      } catch {
        setError("ზოგი ფოტო ვერ დამუშავდა. სცადე JPG ან PNG.");
      }
    }
    onChange([...latest.current, ...added]);
    setBusy(false);
  }

  function remove(key: number) {
    const p = photos.find((x) => x.key === key);
    if (p) URL.revokeObjectURL(p.url);
    onChange(photos.filter((x) => x.key !== key));
  }

  function first(key: number) {
    const p = photos.find((x) => x.key === key);
    if (p) onChange([p, ...photos.filter((x) => x.key !== key)]);
  }

  const full = photos.length >= max;
  const btn =
    "flex min-h-12 flex-1 cursor-pointer whitespace-nowrap items-center justify-center gap-2 rounded-full border border-dashed border-brand/40 bg-lav px-4 font-bold text-brand disabled:opacity-50 [&_svg]:size-[18px]";

  return (
    <div className="grid gap-2">
      <input
        ref={camera}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={onPick}
        className="sr-only"
        tabIndex={-1}
        aria-hidden
      />
      <input
        ref={gallery}
        type="file"
        accept="image/*"
        multiple
        onChange={onPick}
        className="sr-only"
        tabIndex={-1}
        aria-hidden
      />
      {photos.length > 0 && (
        <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4">
          {photos.map((p, i) => (
            <li
              key={p.key}
              className="relative aspect-square overflow-hidden rounded-xl border border-line"
            >
              {/* biome-ignore lint/performance/noImgElement: local preview of a blob */}
              <img src={p.url} alt="" className="size-full object-cover" />
              {i === 0 ? (
                <span className="absolute inset-x-1 bottom-1 rounded-full bg-ink px-2 py-0.5 text-center text-xs font-bold text-bg">
                  მთავარი
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => first(p.key)}
                  className="absolute inset-x-1 bottom-1 cursor-pointer rounded-full bg-bg/90 px-2 py-0.5 text-xs font-bold"
                >
                  მთავრად
                </button>
              )}
              <button
                type="button"
                onClick={() => remove(p.key)}
                aria-label="ფოტოს წაშლა"
                className="absolute top-1 right-1 grid size-8 cursor-pointer place-items-center rounded-full bg-bg/90 font-bold"
              >
                <IconClose />
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="flex gap-2">
        <button
          type="button"
          disabled={busy || full}
          onClick={() => camera.current?.click()}
          className={btn}
        >
          <IconCamera /> კამერა
        </button>
        <button
          type="button"
          disabled={busy || full}
          onClick={() => gallery.current?.click()}
          className={btn}
        >
          <IconImage /> გალერეა
        </button>
      </div>
      <small className="text-muted">
        {busy
          ? "მუშავდება…"
          : `${photos.length}/${max} ფოტო. პირველი ფოტო მთავარია, ის ჩანს კატალოგში.`}
      </small>
      {error && (
        <p role="alert" className="text-sm text-sale">
          {error}
        </p>
      )}
    </div>
  );
}

/** Adds picked photos to the form data in the shape the server actions read. */
export function appendPhotos(form: FormData, photos: PickedPhoto[]) {
  for (const p of photos) {
    form.append("file", p.file);
    form.append("width", String(p.width));
    form.append("height", String(p.height));
  }
}
