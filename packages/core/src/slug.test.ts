import { describe, expect, it } from "vitest";
import { slugify } from "./slug";

describe("slugify", () => {
  it("romanizes Georgian and keeps Latin and digits", () => {
    expect(slugify("სილიკონის ქეისი Nova 11")).toBe("silikonis-keisi-nova-11");
    expect(slugify("  Power Bank 20 000 mAh! ")).toBe("power-bank-20-000-mah");
    expect(slugify("ჭკვიანი საათი")).toBe("chkviani-saati");
  });
  it("returns empty for symbols only", () => {
    expect(slugify("★★★")).toBe("");
  });
});
