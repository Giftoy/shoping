"use client";
import { formatGel } from "@kokrochina/core";
import { DeviceArt } from "@kokrochina/ui";
import Link from "next/link";
import { useState, useTransition } from "react";
import { ActionForm, field, labelCls } from "@/components/forms";
import { IconCopy, IconEdit, IconTrash } from "@/components/icons";
import {
  bulkProductsAction,
  duplicateProductAction,
  quickEditAction,
} from "@/server/admin-actions";

export type ProductRow = {
  id: string;
  name: string;
  sub: string;
  brand: string | null;
  category: string;
  price: number;
  compareAtPrice: number | null;
  stock: number;
  low: boolean;
  /** Stock of the only variant; null when the product has several (edit those on its page). */
  singleStock: number | null;
  published: boolean;
  cover: string | null;
  art: Parameters<typeof DeviceArt>[0]["kind"];
  color: string;
};

function Thumb({ r }: { r: ProductRow }) {
  return (
    <span className="block size-12 shrink-0 overflow-hidden rounded-xl border border-line bg-card">
      {r.cover ? (
        // biome-ignore lint/performance/noImgElement: pre-sized media
        <img src={r.cover} alt="" loading="lazy" className="size-full object-cover" />
      ) : (
        <DeviceArt kind={r.art} color={r.color} />
      )}
    </span>
  );
}

function Status({ r }: { r: ProductRow }) {
  if (!r.published)
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-card px-2.5 py-1 text-xs font-bold text-muted">
        <i className="size-2 rounded-full bg-muted" /> დამალული
      </span>
    );
  if (r.stock === 0)
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-blush px-2.5 py-1 text-xs font-bold text-brand">
        <i className="size-2 rounded-full bg-brand" /> ამოიწურა
      </span>
    );
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#dcf3e6] px-2.5 py-1 text-xs font-bold text-[#145f37]">
      <i className="size-2 rounded-full bg-ok" /> აქტიური
    </span>
  );
}

function QuickEdit({ r, onClose }: { r: ProductRow; onClose: () => void }) {
  return (
    <div
      className="fixed inset-0 z-50 grid items-end sm:place-items-center"
      role="dialog"
      aria-modal="true"
      aria-label={`${r.name}: სწრაფი რედაქტირება`}
    >
      <button
        type="button"
        aria-label="დახურვა"
        onClick={onClose}
        className="absolute inset-0 bg-black/50"
      />
      <div className="relative w-full rounded-t-[24px] bg-bg p-5 pb-[calc(20px+env(safe-area-inset-bottom))] sm:max-w-md sm:rounded-[24px]">
        <div className="mb-4 flex items-center gap-3">
          <Thumb r={r} />
          <div className="min-w-0">
            <b className="block truncate">{r.name}</b>
            <small className="text-muted">{r.sub}</small>
          </div>
        </div>
        <ActionForm
          action={quickEditAction.bind(null, r.id)}
          submit="შენახვა"
          className="grid gap-3"
        >
          <div className="grid grid-cols-2 gap-3">
            <label className={labelCls}>
              ახალი ფასი (₾)
              <input
                name="price"
                type="number"
                inputMode="decimal"
                step="0.01"
                min={1}
                required
                defaultValue={r.price / 100}
                className={field}
              />
            </label>
            {r.singleStock !== null ? (
              <label className={labelCls}>
                მარაგი (ცალი)
                <input
                  name="stock"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  required
                  defaultValue={r.singleStock}
                  className={field}
                />
              </label>
            ) : (
              <p className="self-end text-sm text-muted">
                მარაგი ვარიანტებით:{" "}
                <Link href={`/admin/products/${r.id}` as "/"} className="font-bold text-brand">
                  გახსენი
                </Link>
              </p>
            )}
          </div>
          <label className="flex min-h-12 cursor-pointer items-center justify-between rounded-xl bg-card px-4 font-bold">
            აქტიური (საიტზე ჩანს)
            <input
              name="published"
              type="checkbox"
              defaultChecked={r.published}
              className="peer sr-only"
            />
            <span className="relative h-7 w-12 rounded-full bg-line transition-colors peer-checked:bg-brand after:absolute after:top-1 after:left-1 after:size-5 after:rounded-full after:bg-white after:transition-transform peer-checked:after:translate-x-5" />
          </label>
        </ActionForm>
        <button
          type="button"
          onClick={onClose}
          className="mt-2 min-h-11 w-full cursor-pointer rounded-full border border-line font-bold"
        >
          დახურვა
        </button>
      </div>
    </div>
  );
}

/** Products with checkboxes for bulk actions, quick edit, copy and delete. Table on computers, cards on phones. */
export function ProductsTable({ rows }: { rows: ProductRow[] }) {
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [editing, setEditing] = useState<ProductRow | null>(null);
  const [note, setNote] = useState<string>();
  const [pending, start] = useTransition();

  const toggle = (id: string) =>
    setPicked((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  const all = rows.length > 0 && picked.size === rows.length;

  function bulk(op: "publish" | "hide" | "delete", ids = [...picked]) {
    if (!ids.length) return;
    if (op === "delete" && !confirm(`წავშალო ${ids.length} პროდუქტი? ეს ვეღარ დაბრუნდება.`)) return;
    start(async () => {
      const r = await bulkProductsAction(op, ids);
      setNote(r.message);
      setPicked(new Set());
    });
  }

  const iconBtn =
    "grid size-10 cursor-pointer place-items-center rounded-full text-muted hover:bg-card hover:text-ink";
  const actions = (r: ProductRow) => (
    <div className="flex items-center justify-end gap-0.5">
      <button
        type="button"
        onClick={() => setEditing(r)}
        aria-label={`${r.name}: ფასი და მარაგი`}
        title="ფასი / მარაგი"
        className={iconBtn}
      >
        <IconEdit />
      </button>
      <form action={duplicateProductAction.bind(null, r.id)}>
        <button
          type="submit"
          aria-label={`${r.name}: დუბლირება`}
          title="დუბლირება"
          className={iconBtn}
        >
          <IconCopy />
        </button>
      </form>
      <button
        type="button"
        onClick={() => bulk("delete", [r.id])}
        aria-label={`${r.name}: წაშლა`}
        title="წაშლა"
        className={`${iconBtn} hover:text-brand`}
      >
        <IconTrash />
      </button>
    </div>
  );

  return (
    <>
      {note && (
        <p
          role="status"
          className="mb-3 rounded-xl bg-[#dcf3e6] px-3.5 py-3 text-[15px] text-[#145f37]"
        >
          ✓ {note}
        </p>
      )}
      {picked.size > 0 && (
        <div className="sticky top-[72px] z-20 mb-3 flex flex-wrap items-center gap-2 rounded-2xl bg-ink p-2.5 pl-4 text-bg shadow-lg">
          <b className="mr-auto">მონიშნულია {picked.size}</b>
          <button
            type="button"
            disabled={pending}
            onClick={() => bulk("publish")}
            className="min-h-10 cursor-pointer rounded-full bg-bg/15 px-3.5 text-sm font-bold"
          >
            გამოქვეყნება
          </button>
          <button
            type="button"
            disabled={pending}
            onClick={() => bulk("hide")}
            className="min-h-10 cursor-pointer rounded-full bg-bg/15 px-3.5 text-sm font-bold"
          >
            დამალვა
          </button>
          <button
            type="button"
            disabled={pending}
            onClick={() => bulk("delete")}
            className="min-h-10 cursor-pointer rounded-full bg-brand px-3.5 text-sm font-bold text-white"
          >
            წაშლა
          </button>
        </div>
      )}

      {/* Computers */}
      <div className="hidden overflow-hidden rounded-[20px] border border-line md:block">
        <table className="w-full border-collapse text-[15px]">
          <thead className="bg-card text-left text-sm text-muted">
            <tr>
              <th className="w-12 p-3">
                <input
                  type="checkbox"
                  aria-label="ყველას მონიშვნა"
                  checked={all}
                  onChange={() => setPicked(all ? new Set() : new Set(rows.map((r) => r.id)))}
                  className="size-4"
                />
              </th>
              <th className="p-3 font-medium">პროდუქტი</th>
              <th className="p-3 font-medium">ბრენდი</th>
              <th className="p-3 text-right font-medium">ფასი</th>
              <th className="p-3 text-right font-medium">მარაგი</th>
              <th className="p-3 font-medium">სტატუსი</th>
              <th className="p-3 text-right font-medium">მოქმედება</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr
                key={r.id}
                className={`border-t border-line ${picked.has(r.id) ? "bg-blush/40" : ""}`}
              >
                <td className="p-3">
                  <input
                    type="checkbox"
                    aria-label={`${r.name}: მონიშვნა`}
                    checked={picked.has(r.id)}
                    onChange={() => toggle(r.id)}
                    className="size-4"
                  />
                </td>
                <td className="p-3">
                  <Link href={`/admin/products/${r.id}` as "/"} className="flex items-center gap-3">
                    <Thumb r={r} />
                    <span className="min-w-0">
                      <b className="block">{r.name}</b>
                      <small className="text-muted">{r.sub}</small>
                    </span>
                  </Link>
                </td>
                <td className="p-3">
                  {r.brand ? (
                    <span className="rounded-lg bg-card px-2.5 py-1 text-sm font-bold">
                      {r.brand}
                    </span>
                  ) : (
                    <span className="text-muted">—</span>
                  )}
                </td>
                <td className="p-3 text-right font-bold whitespace-nowrap">
                  {formatGel(r.price)}
                  {r.compareAtPrice && (
                    <s className="block text-xs font-normal text-muted">
                      {formatGel(r.compareAtPrice)}
                    </s>
                  )}
                </td>
                <td
                  className={`p-3 text-right font-bold ${r.stock === 0 ? "text-brand" : r.low ? "text-[#a86b00]" : "text-ok"}`}
                >
                  {r.stock}
                </td>
                <td className="p-3">
                  <Status r={r} />
                </td>
                <td className="p-3">{actions(r)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Phones */}
      <ul className="grid gap-2 md:hidden">
        {rows.map((r) => (
          <li
            key={r.id}
            className={`rounded-[18px] border p-3 ${picked.has(r.id) ? "border-brand bg-blush/30" : "border-line"}`}
          >
            <div className="flex items-start gap-3">
              <input
                type="checkbox"
                aria-label={`${r.name}: მონიშვნა`}
                checked={picked.has(r.id)}
                onChange={() => toggle(r.id)}
                className="mt-4 size-5 shrink-0"
              />
              <Link href={`/admin/products/${r.id}` as "/"} className="flex min-w-0 flex-1 gap-3">
                <Thumb r={r} />
                <span className="min-w-0">
                  <b className="block leading-tight">{r.name}</b>
                  <small className="block text-muted">
                    {[r.brand, r.sub].filter(Boolean).join(" · ")}
                  </small>
                </span>
              </Link>
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
              <b className="whitespace-nowrap">{formatGel(r.price)}</b>
              <span className={`text-sm ${r.stock === 0 ? "text-brand" : "text-muted"}`}>
                {r.stock} ცალი
              </span>
              <Status r={r} />
              <span className="-mr-2 ml-auto">{actions(r)}</span>
            </div>
          </li>
        ))}
      </ul>

      {editing && <QuickEdit r={editing} onClose={() => setEditing(null)} />}
    </>
  );
}
