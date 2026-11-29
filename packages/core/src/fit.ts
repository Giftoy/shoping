/**
 * "ჩემი ზომა" — fit engine.
 * A shopper stores body measurements once; every shop publishes a size chart
 * per product line. We score each size and recommend the best one.
 */
export type Measurements = {
  chestCm?: number;
  waistCm?: number;
  hipsCm?: number;
};

export type SizeRow = {
  size: string;
  chestCm?: [number, number];
  waistCm?: [number, number];
  hipsCm?: [number, number];
};

export type FitResult = { size: string; score: number };

const KEYS = ["chestCm", "waistCm", "hipsCm"] as const;

/** Score 0..100 of how well a single measurement sits in a [min,max] range. */
function rangeScore(value: number, [min, max]: [number, number]): number {
  if (value >= min && value <= max) {
    const mid = (min + max) / 2;
    const half = (max - min) / 2 || 1;
    return 100 - (Math.abs(value - mid) / half) * 8; // 92..100 inside the range
  }
  const dist = value < min ? min - value : value - max;
  return Math.max(0, 92 - dist * 9);
}

export function scoreSizes(m: Measurements, chart: SizeRow[]): FitResult[] {
  return chart.map((row) => {
    const parts: number[] = [];
    for (const k of KEYS) {
      const v = m[k];
      const r = row[k];
      if (v !== undefined && r) parts.push(rangeScore(v, r));
    }
    const score = parts.length ? Math.round(parts.reduce((a, b) => a + b, 0) / parts.length) : 0;
    return { size: row.size, score };
  });
}

export function bestFit(m: Measurements, chart: SizeRow[]): FitResult | null {
  const scored = scoreSizes(m, chart).filter((r) => r.score > 0);
  if (!scored.length) return null;
  return scored.reduce((best, r) => (r.score > best.score ? r : best));
}
