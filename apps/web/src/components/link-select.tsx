"use client";
import { useRouter } from "next/navigation";
import { IconChevronDown } from "@/components/icons";

/** A native select whose options are links: picking one navigates. */
export function LinkSelect({
  label,
  value,
  options,
  icon,
  className = "",
}: {
  label: string;
  value: string;
  options: { value: string; label: string; href: string }[];
  icon?: React.ReactNode;
  className?: string;
}) {
  const router = useRouter();
  return (
    <label
      className={`relative flex min-h-11 min-w-0 items-center gap-2 rounded-full border border-line bg-bg pr-9 pl-4 text-sm [&_svg]:size-[18px] [&_svg]:shrink-0 font-bold focus-within:border-brand/60 ${className}`}
    >
      {icon}
      <select
        aria-label={label}
        value={value}
        onChange={(e) => {
          const o = options.find((x) => x.value === e.target.value);
          if (o) router.push(o.href as "/", { scroll: false });
        }}
        className="absolute inset-0 cursor-pointer opacity-0"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <span className="truncate">{options.find((o) => o.value === value)?.label}</span>
      <span className="pointer-events-none absolute right-3 text-muted">
        <IconChevronDown />
      </span>
    </label>
  );
}
