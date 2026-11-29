/** For each comparison row, which columns hold the best value (ties all win). */
export function bestColumns(values: readonly number[], better: "min" | "max"): Set<number> {
  if (values.length < 2) return new Set();
  const target = better === "min" ? Math.min(...values) : Math.max(...values);
  return new Set(values.flatMap((v, i) => (v === target ? [i] : [])));
}

export const MAX_COMPARE = 3;

/** Toggle an id in the comparison list, keeping at most MAX_COMPARE and at least one. */
export function toggleCompare(list: readonly string[], id: string): string[] {
  if (list.includes(id)) return list.length > 1 ? list.filter((x) => x !== id) : [...list];
  const next = [...list, id];
  return next.length > MAX_COMPARE ? next.slice(-MAX_COMPARE) : next;
}
