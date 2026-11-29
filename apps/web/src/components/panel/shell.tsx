import { type NavItem, PanelNav } from "./nav";

export function PanelShell({
  title,
  items,
  children,
}: {
  title: string;
  items: NavItem[];
  children: React.ReactNode;
}) {
  return (
    <div className="wrap grid gap-7 py-[clamp(24px,4vw,52px)] lg:grid-cols-[220px_1fr]">
      <aside className="min-w-0">
        <h1 className="mb-3 text-[clamp(24px,3.2vw,34px)] leading-tight font-extrabold lg:px-3.5">
          {title}
        </h1>
        <PanelNav items={items} />
      </aside>
      <div className="min-w-0">{children}</div>
    </div>
  );
}

export function PageHead({
  title,
  sub,
  action,
}: {
  title: string;
  sub?: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        {sub && <p className="text-muted">{sub}</p>}
        <h1 className="text-[clamp(24px,3.2vw,34px)] leading-tight font-extrabold">{title}</h1>
      </div>
      {action}
    </div>
  );
}

export const card = "rounded-[20px] border border-line p-[18px]";
export const th = "border-b border-line py-2 pr-3 text-left font-medium text-muted";
export const td = "border-b border-line py-2.5 pr-3 align-middle";

export function Pill({
  tone = "neutral",
  children,
}: {
  tone?: "neutral" | "red" | "yellow" | "green" | "blue" | "brand";
  children: React.ReactNode;
}) {
  const tones = {
    neutral: "bg-card",
    red: "bg-sale/10 text-sale",
    yellow: "bg-[#fff1c9] text-[#7a5600]",
    green: "bg-ok/10 text-ok",
    blue: "bg-[#e4e7ff] text-[#2b3a9e]",
    brand: "bg-lav text-brand",
  };
  return (
    <span className={`rounded-full px-2 py-0.5 text-xs font-bold whitespace-nowrap ${tones[tone]}`}>
      {children}
    </span>
  );
}

export function Empty({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-dashed border-line p-10 text-center text-muted">
      {children}
    </div>
  );
}
