import { describe, expect, it } from "vitest";
import { canTransition, nextStatuses, restocks } from "./orders";

describe("order status machine", () => {
  it("only allows forward moves", () => {
    expect(canTransition("paid", "packing")).toBe(true);
    expect(canTransition("packing", "paid")).toBe(false);
    expect(canTransition("out_for_delivery", "cancelled")).toBe(false);
    expect(canTransition("delivered", "returned")).toBe(true);
    expect(canTransition("cancelled", "paid")).toBe(false);
  });
  it("restocks on cancel and return", () => {
    expect(restocks("cancelled")).toBe(true);
    expect(restocks("delivered")).toBe(false);
  });
  it("lists next statuses", () => {
    expect(nextStatuses("pending")).toEqual(["paid", "cancelled"]);
    expect(nextStatuses("returned")).toEqual([]);
  });
});
