import { describe, expect, it } from "vitest";
import { bestColumns, toggleCompare } from "./compare";

describe("compare", () => {
  it("finds best columns", () => {
    expect([...bestColumns([2899, 2349, 899], "min")]).toEqual([2]);
    expect([...bestColumns([5000, 5500, 5500], "max")]).toEqual([1, 2]);
    expect(bestColumns([1], "max").size).toBe(0);
  });
  it("keeps between one and three phones", () => {
    expect(toggleCompare(["a", "b", "c"], "d")).toEqual(["b", "c", "d"]);
    expect(toggleCompare(["a"], "a")).toEqual(["a"]);
    expect(toggleCompare(["a", "b"], "a")).toEqual(["b"]);
  });
});
