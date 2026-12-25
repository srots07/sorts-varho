import { expect, it } from "vitest";
import { findDestination } from "@vahro/core/data/destinations";
import { rulesFor } from "@vahro/core/data/rules";
import { buildPlans, clock } from "@vahro/core/engine/plan";
import { parseInput } from "@vahro/core/validate";
import type { LatLng, Mode, Plan, TripInput } from "@vahro/core/engine/types";

const coords: LatLng[] = [[12.97, 77.59], [12.3, 76.65], [11.81, 76.69], [11.64, 76.6], [11.5, 76.49], [11.41, 76.69]];
const ooty = findDestination("Ooty")!;
const HOURS = [0, 2, 5, 8, 11, 14, 17, 20, 22, 23];

/** Everything about a timetable that cannot happen in real life. */
function faults(p: Plan): string[] {
  const out: string[] = [];
  p.schedule.forEach((d, i) => {
    if (d.n !== i + 1) out.push("day numbers");
    d.items.forEach((x, k) => {
      if (!Number.isFinite(x.start)) out.push(`no time for ${x.title}`);
      if (x.start < 0) out.push(`starts before midnight: ${x.title}`);
      if (x.start >= 1440) out.push(`next day shown under this day: ${x.title}`);
      if (k && x.start < d.items[k - 1].start) out.push(`out of order: ${d.items[k - 1].title} ${clock(d.items[k - 1].start)}, ${x.title} ${clock(x.start)}`);
      if (["breakfast", "lunch", "dinner", "tea"].includes(x.type) && d.items[k - 1]?.type === "depart" && x.start - d.items[k - 1].start < 45) out.push(`eats right after leaving: ${x.title}`);
      if (x.type === "sight" && (x.start < 360 || x.start > 1200)) out.push(`sight at ${clock(x.start)}`);
    });
    if (!d.items.length) out.push("empty day");
  });
  const all = p.schedule.flatMap((d) => d.items);
  if (all.at(-1)?.title !== "Reach Bengaluru") out.push(`ends with ${all.at(-1)?.title}`);
  if (all.filter((x) => x.title === "Reach Ooty").length !== 1) out.push("arrival missing or twice");
  if (p.nights !== p.days - 1) out.push("nights");
  if (!(p.total > 0)) out.push("total");
  return out;
}

it("never makes an impossible timetable", () => {
  const found = new Map<string, string>();
  let trips = 0;
  for (const mode of ["car", "bike", "ev", "rental", "govt_bus", "private_bus", "train"] as Mode[])
    for (const [distanceKm, durationMin] of [[30, 40], [150, 150], [295, 240], [500, 420], [900, 720], [2600, 1900]])
      for (const hour of HOURS)
        for (const days of [1, 2, 5, 15])
          for (const winding of [0, 0.4]) {
            const input: TripInput = { from: "Bengaluru", to: "Ooty", startDate: "2027-02-26", startTime: clock(hour * 60), days, men: 1, women: 1, children: 1, seniors: 0, mode, fuel: mode === "ev" ? "ev" : "petrol", mileage: 15, tank: 40, fuelPrice: 100, budget: 20000 };
            for (const p of buildPlans(input, { distanceKm, durationMin, winding, coords }, ooty.places!, rulesFor(coords, ooty.state, 2), "Bengaluru", ooty)) {
              trips++;
              for (const f of faults(p)) { const kind = f.split(":")[0]; if (!found.has(kind)) found.set(kind, `${f} [${mode} ${distanceKm} km, ${hour}:00, ${days} days, ${p.tier}]`); }
            }
          }
  expect(trips).toBeGreaterThan(5000);
  expect([...found.values()]).toEqual([]);
});

it("puts a night bus's arrival under the next day", () => {
  const input: TripInput = { from: "Bengaluru", to: "Ooty", startDate: "2027-02-26", startTime: "22:00", days: 3, men: 1, women: 0, children: 0, seniors: 0, mode: "govt_bus", fuel: "petrol", mileage: 15, tank: 40, fuelPrice: 100, budget: 0 };
  const p = buildPlans(input, { distanceKm: 295, durationMin: 240, coords: [[12.97, 77.59], [12.97, 80]] }, ooty.places!, [], "Bengaluru", ooty)[1];
  const day = p.schedule.find((d) => d.items.some((i) => i.title === "Reach Ooty"))!;
  expect([day.n, day.date]).toEqual([2, "2027-02-27"]);
});

it("refuses dates that do not exist and trips without an adult", () => {
  const good = { from: "A", to: "B", startDate: "2027-02-28", startTime: "05:00", days: 3, men: 1, women: 0, children: 1, seniors: 0, mode: "ev", fuel: "petrol", mileage: 7, tank: 40, fuelPrice: 22, budget: 0 };
  expect(parseInput(good).fuel).toBe("ev");
  expect(() => parseInput({ ...good, startDate: "2027-02-31" })).toThrow("exists");
  expect(() => parseInput({ ...good, men: 0 })).toThrow("adult");
  expect(() => parseInput(null)).toThrow("travel date");
});
