"use client";
import type { RegisterItem } from "@kokrochina/api";
import { formatGel } from "@kokrochina/core";
import { type ArtKind, buttonClass, DeviceArt } from "@kokrochina/ui";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, useTransition } from "react";
import { CategoryIcon } from "@/components/category-icon";
import { IconCard, IconCash, IconClose, IconSearch } from "@/components/icons";
import { type SaleResult, storeSaleAction } from "@/server/pos-actions";

type Payment = "cash" | "tbc" | "bog";
const PAYMENTS: { id: Payment; label: string; icon: React.ReactNode }[] = [
  { id: "cash", label: "ნაღდით", icon: <IconCash /> },
  { id: "tbc", label: "TBC ბარათით", icon: <IconCard /> },
  { id: "bog", label: "საქართველოს ბანკით", icon: <IconCard /> },
];

const newKey = () => `pos-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

/** Register: tap items to add, pick how the customer paid, sell. */
type DemoSale = { number: string; total: number; payment: Payment; sold: Record<string, number> };
const DEMO_KEY = "kk_pos_demo";

export function PosRegister({
  items: fromServer,
  readOnly,
}: {
  items: RegisterItem[];
  readOnly?: boolean;
}) {
  const router = useRouter();
  // Demo account: sales are simulated in this browser tab and never reach the database.
  const [demo, setDemo] = useState<DemoSale[]>([]);
  useEffect(() => {
    if (!readOnly) return;
    try {
      setDemo(JSON.parse(sessionStorage.getItem(DEMO_KEY) ?? "[]"));
    } catch {}
  }, [readOnly]);
  const items = useMemo(
    () =>
      fromServer
        .map((i) => ({
          ...i,
          stock: i.stock - demo.reduce((s, d) => s + (d.sold[i.variantId] ?? 0), 0),
        }))
        .filter((i) => i.stock > 0),
    [fromServer, demo],
  );
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<string | null>(null);
  const [cart, setCart] = useState<Record<string, number>>({});
  const [paying, setPaying] = useState<Payment | null>(null);
  const [discount, setDiscount] = useState("");
  const [phone, setPhone] = useState("");
  const [open, setOpen] = useState(false);
  const [result, setResult] = useState<SaleResult | null>(null);
  const [key, setKey] = useState(newKey);
  const [pending, start] = useTransition();

  const cats = useMemo(() => [...new Set(items.map((i) => i.category))], [items]);
  const shown = items.filter(
    (i) =>
      (!cat || i.category === cat) &&
      (!q.trim() || `${i.productName} ${i.label}`.toLowerCase().includes(q.trim().toLowerCase())),
  );
  const lines = items.filter((i) => cart[i.variantId]);
  const count = lines.reduce((s, i) => s + (cart[i.variantId] ?? 0), 0);
  const subtotal = lines.reduce((s, i) => s + i.price * (cart[i.variantId] ?? 0), 0);
  const off = Math.min(subtotal, Math.round(Number(discount.replace(",", ".") || 0) * 100) || 0);
  const total = subtotal - off;

  const add = (i: RegisterItem, d = 1) => {
    setResult(null);
    setCart((c) => {
      const n = Math.max(0, Math.min(i.stock, (c[i.variantId] ?? 0) + d));
      const next = { ...c, [i.variantId]: n };
      if (!n) delete next[i.variantId];
      return next;
    });
  };

  const sell = (payment: Payment) =>
    start(async () => {
      setPaying(payment);
      if (readOnly) {
        const sale: DemoSale = {
          number: `დემო-${demo.length + 1}`,
          total,
          payment,
          sold: Object.fromEntries(lines.map((i) => [i.variantId, cart[i.variantId] ?? 0])),
        };
        const next = [sale, ...demo];
        setDemo(next);
        sessionStorage.setItem(DEMO_KEY, JSON.stringify(next));
        setResult({ ok: true, number: null, total, label: sale.number });
        setCart({});
        setDiscount("");
        setPhone("");
        setOpen(false);
        return;
      }
      const res = await storeSaleAction({
        items: lines.map((i) => ({ variantId: i.variantId, quantity: cart[i.variantId] ?? 0 })),
        payment,
        discount: off,
        phone: phone || undefined,
        idempotencyKey: key,
      });
      setResult(res);
      if (res.ok) {
        setCart({});
        setDiscount("");
        setPhone("");
        setKey(newKey());
        setOpen(false);
        router.refresh();
      }
    });

  const checkout = (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-4">
      {lines.length === 0 ? (
        <p className="py-6 text-center text-muted">დააჭირე ნივთს, რომ დაემატოს.</p>
      ) : (
        <ul className="divide-y divide-line">
          {lines.map((i) => (
            <li key={i.variantId} className="flex items-center gap-3 py-2.5">
              <span className="min-w-0 flex-1">
                <b className="block truncate text-[15px]">{i.productName}</b>
                <small className="text-muted">
                  {i.label === "სტანდარტი" ? "" : `${i.label} · `}
                  {formatGel(i.price)}
                </small>
              </span>
              <span className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => add(i, -1)}
                  className={stepper}
                  aria-label="მოკლება"
                >
                  −
                </button>
                <b className="w-6 text-center">{cart[i.variantId]}</b>
                <button
                  type="button"
                  onClick={() => add(i)}
                  disabled={(cart[i.variantId] ?? 0) >= i.stock}
                  className={stepper}
                  aria-label="მომატება"
                >
                  +
                </button>
              </span>
            </li>
          ))}
        </ul>
      )}
      <details className="rounded-2xl bg-card px-4 py-3" open={Boolean(discount || phone)}>
        <summary className="cursor-pointer list-none text-[15px] font-bold text-muted [&::-webkit-details-marker]:hidden">
          + ფასდაკლება ან მყიდველის ტელეფონი (არასავალდებულო)
        </summary>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <label className="grid min-w-0 gap-1 text-sm font-bold">
            ფასდაკლება, ₾
            <input
              value={discount}
              onChange={(e) => setDiscount(e.target.value)}
              inputMode="decimal"
              placeholder="0"
              className={`${input} w-full min-w-0`}
            />
          </label>
          <label className="grid min-w-0 gap-1 text-sm font-bold">
            ტელეფონი
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              inputMode="tel"
              placeholder="5XX XX XX XX"
              className={`${input} w-full min-w-0`}
            />
          </label>
        </div>
      </details>
      <div className="grid gap-1">
        {off > 0 && (
          <p className="flex justify-between text-muted">
            <span>ჯამი</span>
            <span>{formatGel(subtotal)}</span>
          </p>
        )}
        {off > 0 && (
          <p className="flex justify-between text-sale">
            <span>ფასდაკლება</span>
            <span>−{formatGel(off)}</span>
          </p>
        )}
        <p className="flex items-baseline justify-between text-xl font-extrabold">
          <span>გადასახდელი</span>
          <span>{formatGel(total)}</span>
        </p>
      </div>
      {result && !result.ok && (
        <p className="rounded-xl bg-sale/10 p-3 text-[15px] text-sale">{result.error}</p>
      )}
      {readOnly && (
        <p className="rounded-2xl bg-[#fff1c9] p-3 text-sm text-[#7a5600]">
          დემო რეჟიმი: გაყიდვა სიმულაციაა, მარაგი და ბაზა არ იცვლება.
        </p>
      )}
      <div className="grid gap-2">
        <p className="text-sm font-bold text-muted">როგორ გადაიხადა? დააჭირე და გაიყიდება:</p>
        {PAYMENTS.map((p, n) => (
          <button
            key={p.id}
            type="button"
            onClick={() => sell(p.id)}
            disabled={!lines.length || pending}
            className={buttonClass(n === 0 ? "primary" : "secondary", "w-full justify-between")}
          >
            <span className="flex items-center gap-2">
              {p.icon}
              {pending && paying === p.id ? "ვინახავ…" : p.label}
            </span>
            <span>{formatGel(total)}</span>
          </button>
        ))}
      </div>
    </div>
  );

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start">
      <section className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-3">
        {result?.ok && (
          <p className="flex items-center justify-between gap-3 rounded-2xl bg-ok/10 p-3.5 font-bold text-ok">
            ✓ გაყიდულია · {result.label ?? `#${result.number}`} · {formatGel(result.total)}
            <button
              type="button"
              onClick={() => setResult(null)}
              aria-label="დახურვა"
              className="cursor-pointer"
            >
              <IconClose />
            </button>
          </p>
        )}
        {readOnly && demo.length > 0 && (
          <div className="grid grid-cols-3 gap-2 rounded-2xl bg-card p-3 text-center text-sm">
            <p className="col-span-3 text-left font-bold">
              დემო სალარო · {demo.length} გაყიდვა ·{" "}
              {formatGel(demo.reduce((s, d) => s + d.total, 0))}
            </p>
            {PAYMENTS.map((p) => (
              <p key={p.id} className="rounded-xl bg-bg p-2">
                <small className="block text-muted">{p.label}</small>
                <b>
                  {formatGel(
                    demo.filter((d) => d.payment === p.id).reduce((s, d) => s + d.total, 0),
                  )}
                </b>
              </p>
            ))}
          </div>
        )}
        <label className="flex items-center gap-2 rounded-full border border-line bg-card px-4 py-2.5">
          <IconSearch />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            type="search"
            placeholder="ნივთის ძებნა…"
            className="w-full min-w-0 bg-transparent text-base outline-none"
          />
          {q && (
            <button
              type="button"
              onClick={() => setQ("")}
              aria-label="გასუფთავება"
              className="cursor-pointer text-muted"
            >
              <IconClose />
            </button>
          )}
        </label>
        <div className="-mx-[max(3vw,16px)] flex gap-2 overflow-x-auto px-[max(3vw,16px)] pb-1 [scrollbar-width:none]">
          {[null, ...cats].map((c) => (
            <button
              key={c ?? "all"}
              type="button"
              onClick={() => setCat(c)}
              aria-pressed={cat === c}
              className={`grid w-[96px] shrink-0 cursor-pointer place-items-center gap-1 rounded-2xl border px-1.5 py-3 text-center text-[13px] leading-tight font-bold ${
                cat === c ? "border-brand bg-lav text-brand" : "border-transparent bg-card"
              }`}
            >
              <CategoryIcon name={c} />
              {c ?? "ყველა"}
            </button>
          ))}
        </div>
        {shown.length === 0 ? (
          <p className="py-10 text-center text-muted">მარაგში ასეთი ნივთი არ არის.</p>
        ) : (
          <ul className="grid grid-cols-[minmax(0,1fr)] gap-2 sm:grid-cols-2 xl:grid-cols-3">
            {shown.map((i) => {
              const n = cart[i.variantId] ?? 0;
              return (
                <li key={i.variantId}>
                  <button
                    type="button"
                    onClick={() => add(i)}
                    disabled={n >= i.stock}
                    className={`flex w-full cursor-pointer items-center gap-3 rounded-2xl border p-2.5 text-left disabled:opacity-60 ${
                      n ? "border-brand bg-lav" : "border-line hover:border-brand/40"
                    }`}
                  >
                    <span className="grid size-14 shrink-0 place-items-center overflow-hidden rounded-xl bg-card">
                      <DeviceArt kind={i.art as ArtKind} color={i.color} background="transparent" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <b className="block truncate text-[15px]">{i.productName}</b>
                      <small className="block text-muted">
                        {i.label === "სტანდარტი" ? "" : `${i.label} · `}მარაგში {i.stock}
                      </small>
                      <b>{formatGel(i.price)}</b>
                    </span>
                    {n > 0 && (
                      <b className="grid size-8 shrink-0 place-items-center rounded-full bg-brand text-sm text-white">
                        {n}
                      </b>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <aside className="sticky top-24 rounded-[20px] border border-line p-[18px] max-lg:hidden">
        <h2 className="mb-2 text-lg font-bold">ჩეკი</h2>
        {checkout}
      </aside>

      {/* Phones: a bar with the total; tapping it opens the receipt from below. */}
      {count > 0 && !open && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-bg/95 p-3 pb-[calc(12px+env(safe-area-inset-bottom))] backdrop-blur lg:hidden">
          <button
            type="button"
            onClick={() => setOpen(true)}
            className={buttonClass("primary", "w-full justify-between")}
          >
            <span>{count} ნივთი</span>
            <span>გადახდა · {formatGel(total)} →</span>
          </button>
        </div>
      )}
      {open && (
        <div
          className="fixed inset-0 z-50 lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="ჩეკი"
        >
          <button
            type="button"
            aria-label="დახურვა"
            onClick={() => setOpen(false)}
            className="absolute inset-0 bg-black/50"
          />
          <div className="absolute inset-x-0 bottom-0 max-h-[88dvh] overflow-y-auto rounded-t-3xl bg-bg p-4 pb-[calc(16px+env(safe-area-inset-bottom))]">
            <div className="mb-2 flex items-center justify-between">
              <h2 className="text-lg font-bold">ჩეკი</h2>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="დახურვა"
                className="grid size-10 cursor-pointer place-items-center rounded-full bg-card"
              >
                <IconClose />
              </button>
            </div>
            {checkout}
          </div>
        </div>
      )}
    </div>
  );
}

const stepper =
  "grid size-9 cursor-pointer place-items-center rounded-full border border-line text-lg font-bold disabled:opacity-40";
const input =
  "min-h-11 rounded-xl border border-line px-3 text-base font-normal outline-none focus:border-brand";
