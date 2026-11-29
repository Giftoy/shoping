import { describe, expect, it } from "vitest";
import { bestFit, type SizeRow } from "./fit";

const chart: SizeRow[] = [
  { size: "S", chestCm: [82, 88], waistCm: [64, 70] },
  { size: "M", chestCm: [88, 94], waistCm: [70, 76] },
  { size: "L", chestCm: [94, 100], waistCm: [76, 82] },
];

describe("bestFit", () => {
  it("recommends the size whose ranges contain the measurements", () => {
    expect(bestFit({ chestCm: 91, waistCm: 73 }, chart)).toEqual({ size: "M", score: 100 });
  });
  it("still recommends the nearest size when out of range", () => {
    expect(bestFit({ chestCm: 103, waistCm: 85 }, chart)?.size).toBe("L");
  });
  it("returns null without usable measurements", () => {
    expect(bestFit({}, chart)).toBeNull();
  });
});
