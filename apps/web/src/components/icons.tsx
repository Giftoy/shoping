/** Small stroke icons used in the header and the mobile tab bar. */
const base = {
  width: 22,
  height: 22,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
};

export const IconSearch = () => (
  <svg {...base}>
    <circle cx="11" cy="11" r="7" />
    <path d="m20 20-4-4" />
  </svg>
);
export const IconHome = () => (
  <svg {...base}>
    <path d="M3 11 12 4l9 7" />
    <path d="M5 10v10h14V10" />
  </svg>
);
export const IconGrid = () => (
  <svg {...base}>
    <rect x="4" y="4" width="7" height="7" rx="1.5" />
    <rect x="13" y="4" width="7" height="7" rx="1.5" />
    <rect x="4" y="13" width="7" height="7" rx="1.5" />
    <rect x="13" y="13" width="7" height="7" rx="1.5" />
  </svg>
);
export const IconBag = () => (
  <svg {...base}>
    <path d="M5 8h14l-1.2 11H6.2z" />
    <path d="M9 8V6a3 3 0 0 1 6 0v2" />
  </svg>
);
export const IconUser = () => (
  <svg {...base}>
    <circle cx="12" cy="8" r="4" />
    <path d="M4 21c0-4 4-6 8-6s8 2 8 6" />
  </svg>
);
export const IconCompare = () => (
  <svg {...base}>
    <rect x="3" y="5" width="7" height="14" rx="2" />
    <rect x="14" y="5" width="7" height="14" rx="2" />
  </svg>
);
export const IconGear = () => (
  <svg {...base}>
    <circle cx="12" cy="12" r="3" />
    <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />
  </svg>
);

/* ───── More icons for the admin panel and shop ───── */
const p = (d: string) => <path d={d} />;
export const IconBox = () => (
  <svg {...base}>
    {p("M3 7.5 12 3l9 4.5v9L12 21l-9-4.5z")}
    {p("M3 7.5 12 12l9-4.5M12 12v9")}
  </svg>
);
export const IconCart = () => (
  <svg {...base}>
    {p("M3 4h2l2.4 11h11l2-8H6.2")}
    <circle cx="9" cy="19.5" r="1.3" />
    <circle cx="17" cy="19.5" r="1.3" />
  </svg>
);
export const IconTruck = () => (
  <svg {...base}>
    {p("M2 6h11v10H2zM13 9h4.5l3.5 3.5V16h-8")}
    <circle cx="6" cy="17.5" r="1.8" />
    <circle cx="17" cy="17.5" r="1.8" />
  </svg>
);
export const IconUsers = () => (
  <svg {...base}>
    <circle cx="9" cy="8" r="3.5" />
    {p(
      "M2.5 20c.6-3.5 3.3-5.5 6.5-5.5s5.9 2 6.5 5.5M16 4.8a3.4 3.4 0 0 1 0 6.4M18 14.8c2 .7 3.2 2.4 3.5 5.2",
    )}
  </svg>
);
export const IconTag = () => (
  <svg {...base}>
    {p("M3 12V4h8l10 10-8 8z")}
    <circle cx="7.5" cy="8.5" r="1.5" />
  </svg>
);
export const IconChart = () => <svg {...base}>{p("M4 20V10M10 20V4M16 20v-7M21 20H3")}</svg>;
export const IconSwap = () => <svg {...base}>{p("M4 8h13l-3-3M20 16H7l3 3")}</svg>;
export const IconBell = () => (
  <svg {...base}>{p("M6 16V11a6 6 0 1 1 12 0v5l1.5 2h-15zM10 20.5a2.2 2.2 0 0 0 4 0")}</svg>
);
export const IconMenu = () => <svg {...base}>{p("M4 6h16M4 12h16M4 18h16")}</svg>;
export const IconEdit = () => (
  <svg {...base} width={18} height={18}>
    {p("M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4")}
  </svg>
);
export const IconCopy = () => (
  <svg {...base} width={18} height={18}>
    <rect x="8" y="8" width="12" height="12" rx="2" />
    {p("M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3")}
  </svg>
);
export const IconTrash = () => (
  <svg {...base} width={18} height={18}>
    {p("M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13")}
  </svg>
);
export const IconHeart = ({ filled = false }: { filled?: boolean }) => (
  <svg {...base} fill={filled ? "currentColor" : "none"}>
    {p(
      "M12 20s-7.5-4.6-9-9.2C1.9 7.4 4 4.5 7.2 4.5c2 0 3.6 1.2 4.8 3 1.2-1.8 2.8-3 4.8-3 3.2 0 5.3 2.9 4.2 6.3C19.5 15.4 12 20 12 20z",
    )}
  </svg>
);
export const IconStore = () => (
  <svg {...base}>
    {p(
      "M4 9.5 5.5 4h13L20 9.5M4 9.5h16M4 9.5c0 1.7 1.3 2.8 2.7 2.8s2.6-1.1 2.6-2.8c0 1.7 1.2 2.8 2.7 2.8s2.7-1.1 2.7-2.8c0 1.7 1.2 2.8 2.6 2.8S20 11.2 20 9.5M5.5 12v8h13v-8M10 20v-4.5h4V20",
    )}
  </svg>
);
export const IconCalendar = () => (
  <svg {...base}>
    <rect x="3.5" y="5" width="17" height="15" rx="2" />
    {p("M3.5 10h17M8 3v4M16 3v4M8 14h2M14 14h2M8 17h2")}
  </svg>
);
export const IconPercent = () => (
  <svg {...base}>
    {p("M19 5 5 19")}
    <circle cx="7" cy="7" r="2.3" />
    <circle cx="17" cy="17" r="2.3" />
  </svg>
);
export const IconTools = () => (
  <svg {...base}>
    {p("M14.5 6.5a4 4 0 0 0 5 5L12 19a2.1 2.1 0 0 1-3-3l7.5-7.5zM4 4l5 5M3 8l2-2")}
  </svg>
);
export const IconCard = () => (
  <svg {...base}>
    <rect x="2.5" y="5" width="19" height="14" rx="2" />
    {p("M2.5 10h19M6 15h4")}
  </svg>
);
export const IconCash = () => (
  <svg {...base}>
    <rect x="2.5" y="6" width="19" height="12" rx="2" />
    <circle cx="12" cy="12" r="2.5" />
    {p("M6 9v.01M18 15v.01")}
  </svg>
);
export const IconBank = () => (
  <svg {...base}>{p("M3 9 12 4l9 5M5 10v7M9.5 10v7M14.5 10v7M19 10v7M3 20h18")}</svg>
);
export const IconInfo = () => (
  <svg {...base}>
    <circle cx="12" cy="12" r="9" />
    {p("M12 11v5M12 8v.01")}
  </svg>
);
export const IconChevron = () => (
  <svg {...base} width={18} height={18}>
    {p("m9 6 6 6-6 6")}
  </svg>
);
export const IconPin = () => (
  <svg {...base}>
    {p("M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z")}
    <circle cx="12" cy="9.5" r="2.5" />
  </svg>
);
export const IconLayers = () => (
  <svg {...base}>{p("m12 3 9 5-9 5-9-5zM3 12.5l9 5 9-5M3 17l9 5 9-5")}</svg>
);
export const IconStaff = () => (
  <svg {...base}>
    <circle cx="12" cy="7.5" r="3.5" />
    {p(
      "M5 20.5c.8-4 3.5-6 7-6s6.2 2 7 6M16.5 3.5l1 1.8 2 .3-1.5 1.4.4 2-1.9-1-1.8 1 .3-2-1.4-1.4 2-.3z",
    )}
  </svg>
);
export const IconFilter = () => (
  <svg {...base}>
    <path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0" />
    <circle cx="16" cy="6" r="2" />
    <circle cx="10" cy="12" r="2" />
    <circle cx="18" cy="18" r="2" />
  </svg>
);
export const IconSort = () => (
  <svg {...base}>
    <path d="M7 4v16M3 8l4-4 4 4M17 20V4M13 16l4 4 4-4" />
  </svg>
);
export const IconChevronDown = () => (
  <svg {...base} width={18} height={18}>
    <path d="m6 9 6 6 6-6" />
  </svg>
);
export const IconHomeSolid = () => (
  <svg {...base} width={18} height={18} fill="currentColor" stroke="none">
    <path d="M12 3 2.5 11H5v9h5v-6h4v6h5v-9h2.5z" />
  </svg>
);
export const IconClose = () => (
  <svg {...base} width={18} height={18}>
    <path d="M6 6l12 12M18 6 6 18" />
  </svg>
);
export const IconCamera = () => (
  <svg {...base}>
    <path d="M4 8h3l2-3h6l2 3h3v11H4z" />
    <circle cx="12" cy="13" r="3.5" />
  </svg>
);
export const IconImage = () => (
  <svg {...base}>
    <rect x="3" y="4" width="18" height="16" rx="2" />
    <circle cx="9" cy="10" r="1.8" />
    <path d="m21 16-5-5-9 9" />
  </svg>
);
export const IconAlert = () => (
  <svg {...base}>
    <path d="M12 3 2 20h20z" />
    <path d="M12 10v4M12 17v.01" />
  </svg>
);
export const IconPhone = () => (
  <svg {...base}>
    <rect x="6.5" y="2.5" width="11" height="19" rx="2.5" />
    {p("M11 18.5h2")}
  </svg>
);
export const IconLogout = () => (
  <svg {...base}>{p("M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 16l-4-4 4-4M6 12h10")}</svg>
);
export const IconChevronLeft = () => (
  <svg {...base} width={20} height={20}>
    {p("m15 6-6 6 6 6")}
  </svg>
);
