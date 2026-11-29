/** Line icon for a category tile, picked from the category name. */
const s = {
  width: 26,
  height: 26,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.7,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
};

export function CategoryIcon({ name }: { name: string | null }) {
  const n = name ?? "";
  if (!name)
    return (
      <svg {...s}>
        <rect x="6" y="2.5" width="12" height="19" rx="2.5" />
        <path d="M10.5 5h3" />
      </svg>
    );
  if (n.includes("ტელეფონ"))
    return (
      <svg {...s}>
        <rect x="6" y="2.5" width="12" height="19" rx="2.5" />
        <path d="M11 18.5h2" />
      </svg>
    );
  if (n.includes("ქეის"))
    return (
      <svg {...s}>
        <rect x="5.5" y="2.5" width="13" height="19" rx="3" />
        <rect x="8" y="5" width="4.5" height="5" rx="1.5" />
      </svg>
    );
  if (n.includes("მინა"))
    return (
      <svg {...s}>
        <rect x="6" y="2.5" width="12" height="19" rx="2.5" />
        <path d="m9 9 4-4M9 13l7-7" />
      </svg>
    );
  if (n.includes("დამტენ") || n.includes("კაბელ"))
    return (
      <svg {...s}>
        <rect x="7" y="6" width="10" height="9" rx="2" />
        <path d="M10 6V3M14 6V3M12 15v2.5a3 3 0 0 1-3 3H7" />
      </svg>
    );
  if (n.includes("პაუერბანკ"))
    return (
      <svg {...s}>
        <rect x="6" y="3" width="12" height="18" rx="2.5" />
        <path d="m12.5 7-2.5 5h4l-2.5 5" />
      </svg>
    );
  if (n.includes("საათ"))
    return (
      <svg {...s}>
        <rect x="6.5" y="6" width="11" height="12" rx="3" />
        <path d="M9 6V3h6v3M9 18v3h6v-3M12 10v2.5l1.5 1" />
      </svg>
    );
  if (n.includes("ყურსასმენ"))
    return (
      <svg {...s}>
        <path d="M4 15v-3a8 8 0 0 1 16 0v3" />
        <rect x="3.5" y="14" width="4" height="6.5" rx="1.5" />
        <rect x="16.5" y="14" width="4" height="6.5" rx="1.5" />
      </svg>
    );
  return (
    <svg {...s}>
      <rect x="4" y="4" width="7" height="7" rx="1.5" />
      <rect x="13" y="4" width="7" height="7" rx="1.5" />
      <rect x="4" y="13" width="7" height="7" rx="1.5" />
      <rect x="13" y="13" width="7" height="7" rx="1.5" />
    </svg>
  );
}
