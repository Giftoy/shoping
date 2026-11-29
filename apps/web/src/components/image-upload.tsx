"use client";
import { useRef, useState, useTransition } from "react";

const MAX_SIDE = 1600;

/** Resize in the browser so uploads are small and fast, whatever the phone camera produced. */
export async function toWebp(file: File): Promise<{ blob: Blob; width: number; height: number }> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const width = Math.round(bitmap.width * scale);
  const height = Math.round(bitmap.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  canvas.getContext("2d")?.drawImage(bitmap, 0, 0, width, height);
  const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/webp", 0.85));
  if (!blob) throw new Error("ვერ დამუშავდა");
  return { blob, width, height };
}

/**
 * Picks one or more images, resizes them and hands them to a server action as FormData
 * fields `file`, `width`, `height`.
 */
export function ImageUpload({
  action,
  multiple = true,
  label = "+ ფოტოს დამატება",
}: {
  action: (form: FormData) => Promise<{ error?: string } | undefined>;
  multiple?: boolean;
  label?: string;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();

  function onPick(e: React.ChangeEvent<HTMLInputElement>) {
    const files = [...(e.target.files ?? [])];
    e.target.value = "";
    if (!files.length) return;
    setError(undefined);
    start(async () => {
      try {
        const form = new FormData();
        for (const f of files) {
          const { blob, width, height } = await toWebp(f);
          form.append("file", new File([blob], "photo.webp", { type: "image/webp" }));
          form.append("width", String(width));
          form.append("height", String(height));
        }
        const res = await action(form);
        if (res?.error) setError(res.error);
      } catch {
        setError("ფოტო ვერ აიტვირთა. სცადე JPG ან PNG ფაილი.");
      }
    });
  }

  return (
    <div>
      <input
        ref={input}
        type="file"
        accept="image/*"
        multiple={multiple}
        onChange={onPick}
        className="sr-only"
        aria-label={label}
      />
      <button
        type="button"
        onClick={() => input.current?.click()}
        disabled={pending}
        className="grid aspect-square w-full cursor-pointer place-items-center rounded-xl border-2 border-dashed border-line p-2 text-center text-sm font-bold text-muted disabled:opacity-60"
      >
        {pending ? "იტვირთება…" : label}
      </button>
      {error && (
        <p role="alert" className="mt-1 text-sm text-brand">
          {error}
        </p>
      )}
    </div>
  );
}
