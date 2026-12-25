import { expect, it } from "vitest";
import { areasBetween, compareRoads, sideRoad, viaOf, viaText } from "../src/engine/routes";
import { mainRoads, type Step } from "../src/engine/turns";
import type { LatLng } from "../src/engine/types";
import { parseInput } from "../src/validate";

const main: LatLng[] = [[12, 77], [11.5, 77], [11, 77]];
const east: LatLng[] = [[12, 77], [11.8, 77], [11.5, 77.3], [11.2, 77], [11, 77]];

it("tells how much two roads share and where they are apart", () => {
  expect(compareRoads(main, [main])).toEqual({ shared: 1, apart: null });
  const { shared, apart } = compareRoads(east, [main]);
  expect(shared).toBeGreaterThan(0.3);
  expect(shared).toBeLessThan(0.45);
  expect(apart![0]).toBeCloseTo(11.5, 1);
  expect(apart![1]).toBeCloseTo(77.3, 1);
});
it("finds a side road that is driven there and back", () => {
  const spur: LatLng[] = [[12, 77], [11.8, 77], [11.5, 77.3], [11.5, 77.5], [11.5, 77.3], [11.2, 77], [11, 77]];
  const { point, km } = sideRoad(spur, [11.5, 77.5]);
  expect(point).toEqual([11.5, 77.3]);
  expect(km).toBeCloseTo(21.8, 0);
  expect(sideRoad(east, [11.5, 77.3]).km).toBeLessThan(0.1);
});
it("looks on both sides of the way", () => {
  const lngs = areasBetween([12, 77], [11, 77]).map((p) => p[1]);
  expect(Math.min(...lngs)).toBeLessThan(76.8);
  expect(Math.max(...lngs)).toBeGreaterThan(77.2);
});
it("accepts only a real point in India as the chosen road", () => {
  expect(viaOf(viaText([11.5, 77.3]))).toEqual([11.5, 77.3]);
  for (const bad of [undefined, 5, "", "x", "11.5", "51.5,0.1", "11.5,77.3;1.1,2.2", "11.5,77.3?a=b"]) expect(viaOf(bad)).toBeNull();
  const trip = { from: "A", to: "B", startDate: "2027-01-05", startTime: "05:00", days: 2, men: 1, women: 0, children: 0, seniors: 0, mode: "car", fuel: "petrol", mileage: 15, tank: 40, fuelPrice: 100, budget: 0 };
  expect(parseInput({ ...trip, via: "11.5,77.3" }).via).toBe("11.50000,77.30000");
  expect("via" in parseInput({ ...trip, via: "../x" })).toBe(false);
});
it("names the main roads in the order they come", () => {
  const s = (distance: number, ref?: string, name?: string): Step => ({ distance, ref, name, maneuver: { type: "turn", location: [77, 12] } });
  expect(mainRoads([s(1, undefined, "Lane"), s(50, "NH275;SH 4"), s(30, "5; SH17"), s(40, "NH275"), s(20, undefined, "Ooty Road"), s(40, "5", "5")])).toEqual(["NH 275", "SH 17", "Ooty Road"]);
});
