import { describe, expect, it } from "vitest";
import { calculateSettleUp } from "../src/engine/settleUp";

describe("calculateSettleUp", () => {
  it("calculates settlements for unequal payers", () => {
    const res = calculateSettleUp(
      [
        { id: "1", title: "Fuel", amount: 3000, paidBy: "Rahul" },
        { id: "2", title: "Dinner", amount: 1500, paidBy: "Priya" },
      ],
      ["Rahul", "Priya", "Arun"],
    );

    expect(res.total).toBe(4500);
    expect(res.perPerson).toBe(1500);
    expect(res.settlements).toEqual([{ from: "Arun", to: "Rahul", amount: 1500 }]);
  });

  it("handles equal splits with no settlements", () => {
    const res = calculateSettleUp(
      [
        { id: "1", title: "Coffee", amount: 500, paidBy: "A" },
        { id: "2", title: "Snacks", amount: 500, paidBy: "B" },
      ],
      ["A", "B"],
    );
    expect(res.settlements).toEqual([]);
  });

  it("handles single traveler and zero expenses", () => {
    const res = calculateSettleUp([], ["Solo"]);
    expect(res).toEqual({
      total: 0,
      perPerson: 0,
      balances: { Solo: 0 },
      settlements: [],
    });
  });
});
