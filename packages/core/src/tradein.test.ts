import { describe, expect, it } from "vitest";
import { estimateTradeIn } from "./tradein";

describe("estimateTradeIn", () => {
  it("applies storage bonus and condition, rounded to 5 ₾", () => {
    expect(estimateTradeIn(90000, 128, "good")).toBe(76500);
    expect(estimateTradeIn(90000, 256, "perfect")).toBe(96000);
    expect(estimateTradeIn(28000, 128, "scratched")).toBe(17000);
  });
});
