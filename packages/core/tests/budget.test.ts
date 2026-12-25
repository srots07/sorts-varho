import { expect, it } from "vitest";
import { findDestination } from "../src/data/destinations";
import { amountOf, editKey, EMPTY, limitOf, readMine, spending, tripKey, waysToSave, withEdits, type Edits, type MyBudget } from "../src/engine/myBudget";
import { buildPlans } from "../src/engine/plan";
import type { Plan, TripInput } from "../src/engine/types";

const ooty = findDestination("Ooty")!;
const input: TripInput = {
  from: "Bengaluru", to: "Ooty", startDate: "2027-01-15", startTime: "05:00", days: 3, men: 1, women: 1, children: 1, seniors: 0,
  mode: "car", fuel: "petrol", mileage: 15, tank: 40, fuelPrice: 103, budget: 10000,
};
const make = (i = input) => buildPlans(i, { distanceKm: 295, durationMin: 240, winding: 0.16, coords: [[12.97, 77.59], [12.3, 76.65], [11.41, 76.69]] }, ooty.places!, [], "Bengaluru", ooty);
const plans = make(), plan = plans[1];
const mine = (edits: Edits, i = input): MyBudget => ({ ...EMPTY, edits: { [editKey(i, "balanced")]: edits } });
const line = (p: Plan, id: string) => p.costs.find((c) => c.id === id);

it("changes nothing until the traveller does, in every way of travelling", () => {
  for (const mode of ["car", "bike", "ev", "rental", "govt_bus", "private_bus", "train"] as const) {
    const i = { ...input, mode };
    for (const p of make(i)) {
      expect(withEdits(p, i, EMPTY)).toEqual(p);
      expect(new Set(p.costs.map((c) => c.id)).size).toBe(p.costs.length);
    }
  }
});
it("uses the traveller's own prices in every total", () => {
  const p = withEdits(plan, input, mine({ stay: 1800, toll: 500, other: 1000 }));
  expect(line(p, "stay")!.amount).toBe(1800 * line(plan, "stay")!.rate!.times);
  expect(line(p, "toll")!.amount).toBe(500);
  const rest = p.costs.filter((c) => c.id !== "reserve").reduce((s, c) => s + c.amount, 0);
  expect(line(p, "reserve")!.amount).toBe(Math.round(rest * 0.1));
  expect(p.total).toBe(rest + line(p, "reserve")!.amount);
  expect(p.perPerson).toBe(Math.round(p.total / 3));
  expect(p.overBudgetBy).toBe(p.total - 10000);
  expect(withEdits(plans[2], input, mine({ stay: 1800 }))).toEqual(plans[2]); // other plans keep their prices
  expect(line(withEdits(plan, input, mine({ reserve: 0 })), "reserve")!.amount).toBe(0);
});
it("keeps a changed budget until the form asks for another one", () => {
  const m: MyBudget = { ...EMPTY, limit: { was: 10000, now: 30000 } };
  expect(withEdits(plan, input, m).overBudgetBy).toBe(0);
  expect(limitOf({ ...input, budget: 15000 }, m)).toBe(15000);
});
it("offers savings that come true when used", () => {
  const ways = waysToSave(plan, plans, input, {}, 295);
  expect(ways.map((w) => w.save)).toEqual(ways.map((w) => w.save).sort((a, b) => b - a));
  for (const w of ways) {
    expect(w.save).toBeGreaterThanOrEqual(100);
    if ("edit" in w.does) expect(plan.total - withEdits(plan, input, mine(w.does.edit)).total).toBe(w.save);
    if ("tier" in w.does) { const { tier } = w.does; expect(plan.total - plans.find((p) => p.tier === tier)!.total).toBe(w.save); }
  }
  expect(ways.some((w) => "mode" in w.does)).toBe(false); // three people in their own car: the bus is not cheaper
  const rental = { ...input, mode: "rental" as const }, hired = make(rental);
  const bus = waysToSave(hired[1], hired, rental, {}, 295).find((w) => "mode" in w.does)!;
  expect(Math.abs(hired[1].total - make({ ...input, mode: "govt_bus" })[1].total - bus.save)).toBeLessThan(300);
  const low = withEdits(plan, input, mine({ stay: 900 }));
  expect(waysToSave(low, plans, input, { stay: 900 }, 295).some((w) => "edit" in w.does && "stay" in w.does.edit)).toBe(false);
});
it("adds up the spending", () => {
  const s = (id: string, kind: "food" | "stay", amount: number) => ({ id, kind, amount, note: "", date: "2027-01-15" });
  const list = [s("a", "food", 450), s("b", "food", 50.5), s("c", "stay", 2000)];
  const before = spending(plan, 10000, list, "2027-01-10");
  expect(before).toMatchObject({ spent: 2500.5, left: 7499.5, percent: 25, perDay: undefined });
  expect(before.kinds.map((k) => [k.id, k.spent])).toEqual([["stay", 2000], ["food", 500.5]]);
  expect(spending(plan, 10000, list, "2027-01-16").perDay).toBe(3749);
  expect(spending(plan, 10000, list, "2027-02-01").perDay).toBeUndefined();
  expect(spending(plan, 2000, list, "2027-01-16")).toMatchObject({ left: -500.5, percent: 100, perDay: undefined });
  expect(spending(plan, 0, [], "2027-01-10").left).toBe(plan.total);
});
it("accepts only real amounts and undamaged saved data", () => {
  expect(["450", "₹1,200", "12.5", "0"].map(amountOf)).toEqual([450, 1200, 12.5, 0]);
  expect(["", "abc", "-5", "1e9", "99999999999"].map(amountOf)).toEqual([null, null, null, null, null]);
  for (const bad of [null, 5, "x", [], { spent: 3, edits: 4 }, { spent: [null, { amount: "5" }], edits: { a: null } }]) expect(readMine(bad)).toEqual(EMPTY);
  const good: MyBudget = { limit: { was: 1, now: 2 }, edits: { k: { food: 300 } }, spent: [{ id: "a", date: "2027-01-15", kind: "food", note: "lunch", amount: 450, by: "Ravi", for: ["Ravi", "Kiran"] }], friends: ["Ravi", "Kiran"], paid: [{ id: "p", from: "Kiran", to: "Ravi", amount: 225 }] };
  expect(readMine(JSON.parse(JSON.stringify(good)))).toEqual(good);
  expect(tripKey({ ...input, mode: "train", men: 4 })).toBe(tripKey(input));
});
