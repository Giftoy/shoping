import { describe, expect, it } from "vitest";
import { compatibility, isCompatible } from "./compat";

describe("compatibility", () => {
  it("matches the shopper's model", () => {
    expect(compatibility(["nova-11"], "nova-11")).toBe("fits");
    expect(compatibility(["nova-12-pro"], "nova-11")).toBe("no");
  });
  it("treats * as universal, even without a device", () => {
    expect(compatibility(["*"], null)).toBe("universal");
    expect(isCompatible("universal")).toBe(true);
  });
  it("is unknown without a device or a list", () => {
    expect(compatibility(["nova-11"], undefined)).toBe("unknown");
    expect(compatibility([], "nova-11")).toBe("unknown");
  });
});
