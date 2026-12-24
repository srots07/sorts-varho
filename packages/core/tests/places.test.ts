import { expect, it } from "vitest";
import type { Poi, PoiState, TripData } from "@vahro/core/api";
import { loadPlaces } from "@vahro/core/engine/places";
import { withMode } from "@vahro/core/data/tripForm";
import { fullDate, nearestPlace, time12, weekday } from "@vahro/core/data/tripView";

const poi = (id: string, where: Poi["where"] = "route"): Poi => ({ id, kind: "food", name: id, lat: 12, lng: 77, detail: "", where });
const trip = { plans: [{}, { schedule: [{ items: [{ type: "tea", km: 40, point: [12, 77] }, { type: "sight", point: [1, 1] }] }] }], route: { coords: [[12, 77], [13, 77]] } } as unknown as TripData;

it("shows each part as it arrives and counts what failed", async () => {
  const seen: PoiState[] = [];
  const asked: { part: string; stops: unknown[] }[] = [];
  await loadPlaces(trip, async (body) => {
    const b = body as { part: string; stops: unknown[] };
    asked.push(b);
    if (b.part === "route") throw new Error("busy");
    return { loading: false, pois: [poi("a", "destination")], failed: 0, limited: true };
  }, (s) => seen.push(s), [poi("old")]);
  expect(asked.map((a) => a.part)).toEqual(["destination", "route"]);
  expect(asked[0].stops).toEqual([[12, 77]]);
  expect(seen[0]).toMatchObject({ loading: true, pois: [{ id: "old" }] });
  expect(seen.at(-1)).toMatchObject({ loading: false, failed: 1, limited: true });
  expect(seen.at(-1)!.pois.map((p) => p.id)).toEqual(["old", "a"]);
});

it("names the closest place of the right kind for a stop", () => {
  const item = { start: 0, type: "tea" as const, title: "Tea", point: [12, 77.01] as [number, number] };
  expect(nearestPlace(item, [{ ...poi("far"), lng: 77.05 }, poi("near")])?.place.id).toBe("near");
  expect(nearestPlace(item, [{ ...poi("fuel"), kind: "fuel" }])).toBeNull();
});

it("writes dates and times the same everywhere", () => {
  expect(fullDate("2027-01-05")).toBe("5 Jan 2027");
  expect(weekday("2027-01-05")).toBe("Tue");
  expect([time12(0), time12(753), time12(1500)]).toEqual(["12:00 AM", "12:33 PM", "01:00 AM"]);
});

it("changes fuel, mileage and tank with the vehicle", () => {
  expect(withMode("ev", "diesel").fuel).toBe("ev");
  expect(withMode("car", "ev").fuel).toBe("petrol");
  expect(withMode("rental", "diesel").fuel).toBe("diesel");
  expect(withMode("bike", "diesel")).toMatchObject({ fuel: "petrol", mileage: 40, tank: 13 });
});
