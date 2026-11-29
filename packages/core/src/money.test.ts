import { describe, expect, it } from "vitest";
import { formatGel, lari } from "./money";

describe("money", () => {
  it("converts and formats lari", () => {
    expect(lari(389)).toBe(38900);
    expect(formatGel(289900)).toBe("2 899 ₾");
    expect(formatGel(3550)).toBe("35,50 ₾");
    expect(formatGel(0)).toBe("0 ₾");
  });
});
