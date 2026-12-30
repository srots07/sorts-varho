import { describe, expect, it } from "vitest";
import { splitBudget } from "../src/engine/splitBudget";

describe("splitBudget", () => {
  it("returns exact amounts for a single traveler (default 1)", () => {
    const res = splitBudget({ transport: 4000, stay: 6000, food: 2000, total: 12000 });
    expect(res).toEqual({
      travelers: 1,
      transport: 4000,
      stay: 6000,
      food: 2000,
      total: 12000,
    });
  });

  it("splits costs across multiple travelers with integer rounding", () => {
    const res = splitBudget({ transport: 1000, stay: 5000, food: 2500, total: 8500, travelers: 3 });
    expect(res).toEqual({
      travelers: 3,
      transport: 333,
      stay: 1667,
      food: 833,
      total: 2833,
    });
  });

  it("handles zero costs and invalid/non-positive traveler counts safely", () => {
    const res = splitBudget({ transport: 0, stay: 0, food: 0, total: 0, travelers: 0 });
    expect(res).toEqual({
      travelers: 1,
      transport: 0,
      stay: 0,
      food: 0,
      total: 0,
    });
  });
});
