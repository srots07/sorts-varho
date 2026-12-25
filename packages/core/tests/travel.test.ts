import { expect, it } from "vitest";
import type { Poi, TripData } from "../src/api";
import { locate, makeRoad, nextStops, progress, roadHeading, stopsOnRoad, travelled } from "../src/engine/travel";
import type { LatLng } from "../src/engine/types";

const line: LatLng[] = Array.from({ length: 101 }, (_, i) => [10 + i / 100, 77]); // 111 km north, drawn as 120 road km
const road = makeRoad(line, 120);

it("finds the position along the road, both ways", () => {
  expect(locate(road, [10.5, 77.001]).km).toBeCloseTo(60, 0);
  expect(locate(road, [10.5, 77.001]).offKm).toBeCloseTo(0.11, 1);
  expect(locate(makeRoad(line, 120, true), [10.25, 77]).km).toBeCloseTo(90, 0);
  const done = travelled(road, locate(road, [10.505, 77]));
  expect(done.length).toBe(52);
  expect(done.at(-1)![0]).toBeCloseTo(10.505, 3);
});
it("points the arrow along the road", () => {
  expect(roadHeading(road, locate(road, [10.5, 77]))).toBeCloseTo(0, 0);
  const back = makeRoad(line, 120, true);
  expect(roadHeading(back, locate(back, [10.5, 77]))).toBeCloseTo(180, 0);
});
it("stays on the right stretch where a road passes itself", () => {
  const loop = makeRoad([[10, 77], [10.2, 77], [10.2, 77.001], [10, 77.001]], 44.6);
  expect(locate(loop, [10.1, 77.0004], 10).km).toBeLessThan(12);
  expect(locate(loop, [10.1, 77.0006], 32).km).toBeGreaterThan(32);
});
it("tells on the road, off it, far away and arrived", () => {
  const at = (p: LatLng, accuracy = 20) => progress(road, locate(road, p), p, accuracy, 1.5);
  expect(at([10.5, 77.001])).toMatchObject({ state: "on", percent: 50 });
  expect(at([10.5, 77]).leftMin).toBeCloseTo(90, 0);
  expect(at([10.5, 77.03]).state).toBe("off");
  expect(at([10.5, 77.03], 4000).state).toBe("on"); // a rough position is no reason for an alarm
  const parked = makeRoad(line, 120, false, 3);
  expect(progress(parked, locate(parked, [10, 77.03]), [10, 77.03], 20, 1.5).state).toBe("on"); // new directions from a place away from the road
  expect(at([10.5, 78]).state).toBe("far");
  expect(at([10.999, 77]).state).toBe("arrived");
});
it("gives the next stop of each kind, never one already passed", () => {
  const poi = (id: string, kind: Poi["kind"], lat: number, lng = 77) => ({ id, kind, name: id, lat, lng, detail: "", where: "route" }) as Poi;
  const data = { places: [{ name: "Palace", lat: 10.9, lng: 77.05, kind: "", minutes: 1 }] } as unknown as TripData;
  const stops = stopsOnRoad(road, data, [poi("pump1", "fuel", 10.2), poi("pump3", "fuel", 10.8), poi("pump2", "fuel", 10.6), poi("lost", "food", 10.7, 77.2)]);
  expect(nextStops(stops, 60, ["fuel", "food", "sight"]).map((s) => s.name)).toEqual(["pump2", "Palace"]);
  expect(nextStops(stops, 119, ["fuel", "sight"])).toEqual([]);
});
