import { useId } from "react";

/**
 * Drawn garment illustration from the MoLo design, used until shops upload photos.
 */
const PATHS = {
  tee: "M30 22 42 14Q50 21 58 14L70 22 86 36 76 46 70 40V104H30V40L24 46 14 36Z",
  coat: "M32 16 44 10 50 24 56 10 68 16 80 26 86 96H76L72 46V112H28V46L24 96H14L20 26Z",
  jacket: "M32 18 44 12 50 24 56 12 68 18 80 28 84 88H74L71 46V96H29V46L26 88H16L20 28Z",
  dress: "M40 12H60L62 34 80 108H20L38 34Z",
  pants: "M32 12H68L72 110H56L50 42 44 110H28Z",
  skirt: "M34 26H66L80 100H20Z",
  hoodie: "M32 22 42 16Q50 8 58 16L68 22 82 32 86 92H76L71 50V100H29V50L24 92H14L18 32Z",
} as const;

export type GarmentKind = keyof typeof PATHS;

export function Garment({
  kind,
  color,
  background,
  className,
}: {
  kind: GarmentKind;
  color: string;
  /** Defaults to a soft tint of the garment colour. */
  background?: string;
  className?: string;
}) {
  const clip = useId();
  const d = PATHS[kind];
  const buttoned = kind === "coat" || kind === "jacket";
  return (
    <svg
      viewBox="0 0 100 125"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden
      className={className ?? "block size-full"}
    >
      <rect
        width="100"
        height="125"
        fill={background ?? `color-mix(in srgb,${color} 16%,var(--color-card))`}
      />
      <ellipse cx="50" cy="117" rx="30" ry="4" fill="rgba(0,0,0,.12)" />
      <defs>
        <clipPath id={clip}>
          <path d={d} />
        </clipPath>
      </defs>
      <path d={d} fill={color} stroke="rgba(0,0,0,.25)" strokeWidth=".6" />
      <rect x="50" width="50" height="125" fill="rgba(0,0,0,.13)" clipPath={`url(#${clip})`} />
      <path
        d={d}
        fill="none"
        stroke="rgba(255,255,255,.35)"
        strokeWidth=".8"
        transform="translate(-.6 -.6)"
        clipPath={`url(#${clip})`}
      />
      {buttoned && (
        <>
          <path
            d={`M50 26V${kind === "coat" ? 110 : 94}`}
            stroke="rgba(0,0,0,.3)"
            strokeWidth=".8"
          />
          <circle cx="53" cy="44" r="1.3" fill="rgba(0,0,0,.35)" />
          <circle cx="53" cy="60" r="1.3" fill="rgba(0,0,0,.35)" />
        </>
      )}
      {kind === "hoodie" && (
        <path d="M44 22Q50 34 56 22" fill="none" stroke="rgba(0,0,0,.3)" strokeWidth="1" />
      )}
    </svg>
  );
}
