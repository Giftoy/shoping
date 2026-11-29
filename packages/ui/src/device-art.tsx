import { useId } from "react";

/**
 * Drawn device and accessory illustrations from the design, used until shops upload photos.
 */
export type ArtKind = "phone" | "fold" | "case" | "glass" | "charger" | "buds" | "watch" | "power";

const STROKE = { stroke: "rgba(0,0,0,.22)", strokeWidth: 0.6 };

type BodyProps = {
  x: number;
  y: number;
  w: number;
  h: number;
  r: number;
  c: string;
  shine: string;
};
function Body({ x, y, w, h, r, c, shine }: BodyProps) {
  return (
    <>
      <rect x={x} y={y} width={w} height={h} rx={r} fill={c} {...STROKE} />
      <rect x={x} y={y} width={w} height={h} rx={r} fill={shine} />
    </>
  );
}

const LENSES = [
  [5, 5],
  [12, 5],
  [5, 13],
] as const;
function Camera({ x, y }: { x: number; y: number }) {
  return (
    <>
      <rect x={x} y={y} width="17" height="19" rx="5" fill="rgba(0,0,0,.28)" />
      {LENSES.map(([a, b]) => (
        <g key={`${a}-${b}`}>
          <circle cx={x + a} cy={y + b} r="3.2" fill="#111" />
          <circle cx={x + a - 0.8} cy={y + b - 0.8} r="1" fill="rgba(255,255,255,.5)" />
        </g>
      ))}
    </>
  );
}

export function DeviceArt({
  kind,
  color,
  background,
  className,
}: {
  kind: ArtKind;
  color: string;
  /** Defaults to a soft tint of the product colour. */
  background?: string;
  className?: string;
}) {
  const id = useId().replace(/:/g, "");
  const bg = background ?? `color-mix(in srgb,${color} 18%,var(--color-card))`;
  const shine = `url(#${id}g)`;
  const screen = `url(#${id}s)`;

  const cord = "M50 53C50 80 26 70 30 96S62 104 70 112";

  let art: React.ReactNode;
  switch (kind) {
    case "phone":
      art = (
        <>
          <Body x={30} y={12} w={40} h={90} r={8} c={color} shine={shine} />
          <Camera x={34} y={17} />
        </>
      );
      break;
    case "fold":
      art = (
        <>
          <Body x={18} y={14} w={64} h={86} r={7} c={color} shine={shine} />
          <rect x="22" y="18" width="26" height="78" rx="4" fill={screen} opacity=".9" />
          <line x1="50" y1="14" x2="50" y2="100" stroke="rgba(0,0,0,.3)" />
          <Camera x={58} y={19} />
        </>
      );
      break;
    case "case":
      art = (
        <>
          <Body x={28} y={10} w={44} h={94} r={11} c={color} shine={shine} />
          <rect x="33" y="15" width="21" height="23" rx="6" fill={bg} />
          <Camera x={35} y={17} />
          <rect x="44" y="60" width="12" height="2" rx="1" fill="rgba(0,0,0,.2)" />
        </>
      );
      break;
    case "glass":
      art = (
        <>
          <rect
            x="34"
            y="18"
            width="40"
            height="88"
            rx="8"
            fill="rgba(160,190,210,.25)"
            stroke="rgba(80,110,140,.5)"
          />
          <rect
            x="26"
            y="12"
            width="40"
            height="88"
            rx="8"
            fill="rgba(200,225,240,.55)"
            stroke="rgba(80,110,140,.7)"
          />
          <path d="M32 40 50 18M32 58 62 22" stroke="#fff" strokeWidth="2.5" opacity=".8" />
        </>
      );
      break;
    case "charger":
      art = (
        <>
          <rect x="42" y="10" width="3" height="10" fill="#999" />
          <rect x="55" y="10" width="3" height="10" fill="#999" />
          <Body x={32} y={19} w={36} h={34} r={7} c={color} shine={shine} />
          <path
            d={cord}
            fill="none"
            stroke="rgba(0,0,0,.25)"
            strokeWidth="5"
            strokeLinecap="round"
          />
          <path d={cord} fill="none" stroke={color} strokeWidth="3.6" strokeLinecap="round" />
        </>
      );
      break;
    case "buds":
      art = (
        <>
          <Body x={28} y={58} w={44} h={38} r={16} c={color} shine={shine} />
          <line x1="28" y1="72" x2="72" y2="72" stroke="rgba(0,0,0,.2)" />
          <circle cx="50" cy="82" r="1.8" fill="#4caf50" />
          {[
            [36, -14],
            [64, 14],
          ].map(([x = 0, a = 0]) => (
            <g key={x} transform={`rotate(${a} ${x} 34)`}>
              <rect x={x - 3} y="32" width="6" height="18" rx="3" fill={color} {...STROKE} />
              <Body x={x - 7} y={20} w={14} h={16} r={7} c={color} shine={shine} />
            </g>
          ))}
        </>
      );
      break;
    case "watch":
      art = (
        <>
          <Body x={40} y={6} w={20} h={110} r={6} c="#3a3536" shine={shine} />
          <Body x={30} y={36} w={40} h={48} r={11} c={color} shine={shine} />
          <rect x="34" y="40" width="32" height="40" rx="8" fill={screen} />
          <text
            x="50"
            y="64"
            textAnchor="middle"
            style={{ font: "700 10px var(--font-unbounded),sans-serif", fill: "#fff" }}
          >
            10:09
          </text>
          <rect x="70" y="52" width="3" height="10" rx="1.5" fill="#777" />
        </>
      );
      break;
    default:
      art = (
        <>
          <Body x={32} y={18} w={36} h={86} r={9} c={color} shine={shine} />
          {[0, 1, 2, 3].map((i) => (
            <circle
              key={i}
              cx={42 + i * 5.5}
              cy="92"
              r="1.6"
              fill={i < 3 ? "#8fe3a1" : "rgba(255,255,255,.4)"}
            />
          ))}
          <rect x="44" y="98" width="12" height="3" rx="1.5" fill="rgba(0,0,0,.4)" />
        </>
      );
  }

  return (
    <svg
      viewBox="0 0 100 125"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden
      className={className ?? "block size-full"}
    >
      <defs>
        <linearGradient id={`${id}g`} x1="0" x2="1">
          <stop offset="0" stopColor="#fff" stopOpacity=".28" />
          <stop offset=".5" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity=".18" />
        </linearGradient>
        <linearGradient id={`${id}s`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#2a3550" />
          <stop offset="1" stopColor="#6a45f0" />
        </linearGradient>
      </defs>
      <rect width="100" height="125" fill={bg} />
      <ellipse cx="50" cy="117" rx="28" ry="4" fill="rgba(0,0,0,.12)" />
      {art}
    </svg>
  );
}
