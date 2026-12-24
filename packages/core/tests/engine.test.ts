import { describe, expect, it } from "vitest";
import { ADVENTURES, adventuresFor } from "@vahro/core/data/adventures";
import { DESTINATIONS, findDestination } from "@vahro/core/data/destinations";
import { rulesFor } from "@vahro/core/data/rules";
import { STATES } from "@vahro/core/data/states";
import { travelMinutes } from "@vahro/core/engine/drive";
import { windingShare } from "@vahro/core/engine/geo";
import { buildPlans } from "@vahro/core/engine/plan";
import type { LatLng, Route, TripInput } from "@vahro/core/engine/types";

// Rough Bengaluru → Mysuru → Bandipur → Gudalur → Ooty line.
const coords: LatLng[] = [[12.97, 77.59], [12.3, 76.65], [11.81, 76.69], [11.64, 76.6], [11.5, 76.49], [11.41, 76.69]];
const route: Route = { distanceKm: 295, durationMin: 240, winding: 0.16, coords };
const ooty = findDestination("Ooty")!;
const base: TripInput = {
  from: "Bengaluru", to: "Ooty", startDate: "2027-01-15", startTime: "05:00", days: 3,
  men: 1, women: 1, children: 1, seniors: 0, mode: "car", fuel: "petrol",
  mileage: 15, tank: 40, fuelPrice: 103, budget: 20000,
};
const plan = (patch: Partial<TripInput> = {}, r = route) => {
  const input = { ...base, ...patch };
  return buildPlans(input, r, ooty.places!, rulesFor(r.coords, ooty.state, 1), "Bengaluru", ooty);
};
const items = (p: ReturnType<typeof plan>[number]) => p.schedule.flatMap((d) => d.items);

describe("trip engine", () => {
  it("builds 2, 3 and 4 day plans with a return journey", () => {
    const plans = plan();
    expect(plans.map((p) => p.days)).toEqual([2, 3, 4]);
    for (const p of plans) {
      expect(p.schedule.at(-1)!.items.at(-1)!.title).toBe("Reach Bengaluru");
      expect(p.total).toBe(p.costs.reduce((s, c) => s + c.amount, 0));
    }
  });

  it("does not repeat a sight", () => {
    const names = items(plan()[2]).filter((i) => i.type === "sight").map((i) => i.title);
    expect(new Set(names).size).toBe(names.length);
    expect(names.length).toBeGreaterThan(3);
  });

  it("waits for the Bandipur gate instead of crossing at night", () => {
    const p = plan({ startTime: "20:00" })[1];
    expect(p.warnings.some((w) => w.includes("Bandipur"))).toBe(true);
    expect(items(p).some((i) => i.type === "halt" || i.type === "wait")).toBe(true);
  });

  it("adds a night halt when driving exceeds the daily limit", () => {
    const p = plan({}, { ...route, distanceKm: 1100, durationMin: 800 })[1];
    expect(items(p).some((i) => i.title.startsWith("Night halt"))).toBe(true);
    expect(p.days).toBeGreaterThanOrEqual(4);
  });

  it("allows realistic time for city traffic and hill roads", () => {
    const hours = (r: Partial<Route>) => travelMinutes({ ...route, ...r }, "car") / 60;
    expect(hours({})).toBeCloseTo(6.6, 1); // Bengaluru to Ooty
    expect(hours({ durationMin: 150, winding: 0.03 })).toBeCloseTo(3.5, 1); // Delhi to Agra
    expect(hours({ durationMin: 132, winding: 0.3 })).toBeCloseTo(4.2, 1); // Kochi to Munnar
  });

  it("does not stop for tea just before arriving", () => {
    for (let durationMin = 60; durationMin <= 420; durationMin += 20) {
      const list = plan({}, { ...route, durationMin })[1].schedule[0].items;
      const arrive = list.find((i) => i.type === "arrive");
      const tea = list.filter((i) => i.type === "tea").at(-1);
      if (arrive && tea) expect(arrive.start - tea.start).toBeGreaterThan(40);
    }
  });

  it("measures how much of a road winds", () => {
    const straight = Array.from({ length: 200 }, (_, i): LatLng => [12 + i * 0.002, 77]);
    const bends = Array.from({ length: 200 }, (_, i): LatLng => [12 + i * 0.002, 77 + (i % 2) * 0.004]);
    expect(windingShare(straight)).toBe(0);
    expect(windingShare(bends)).toBeGreaterThan(0.9);
  });

  it("charges an EV on the way and never refuels a bus", () => {
    const ev = plan({ mode: "ev", fuel: "ev", mileage: 7, tank: 40, fuelPrice: 22 })[1];
    expect(items(ev).some((i) => i.type === "charge")).toBe(true);
    const bus = plan({ mode: "govt_bus" })[1];
    expect(items(bus).some((i) => i.type === "fuel")).toBe(false);
    expect(bus.costs.some((c) => c.label.startsWith("Return tickets"))).toBe(true);
  });

  it("has one breakfast on the return day and refuels before leaving", () => {
    const last = plan()[1].schedule.at(-1)!.items;
    expect(last.filter((i) => i.type === "breakfast")).toHaveLength(1);
    expect(last.some((i) => i.type === "fuel" && i.title.startsWith("Fill up before leaving"))).toBe(true);
  });

  it("says when a plan is over budget", () => {
    expect(plan({ budget: 1000 })[1].overBudgetBy).toBeGreaterThan(0);
  });
});

describe("India data", () => {
  it("has 28 states and 8 UTs, each with a destination", () => {
    expect(STATES.filter((s) => !s.ut)).toHaveLength(28);
    expect(STATES.filter((s) => s.ut)).toHaveLength(8);
    for (const s of STATES) expect(DESTINATIONS.some((d) => d.state === s.name), s.name).toBe(true);
  });

  it("lists 98 unique activities and filters them by terrain", () => {
    expect(new Set(ADVENTURES.map((a) => a.name)).size).toBe(98);
    expect(ADVENTURES).toHaveLength(98);
    expect(adventuresFor(ooty.terrain).map((a) => a.name)).not.toContain("Scuba Diving");
  });
});
