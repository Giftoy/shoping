import { describe, expect, it } from "vitest";
import { formatGel, lari } from "./money";

describe("money", () => {
  it("converts and formats lari", () => {
    expect(lari(389)).toBe(38900);
    expect(formatGel(38900)).toMatch(/389\s?₾/);
  });
});
