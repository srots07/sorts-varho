import { expect, it } from "vitest";
import type { Poi, TripData } from "../src/api";
import { mapPoints, moreSights, wayText } from "../src/data/tripView";

const data = { from: { name: "Start" }, to: { name: "End", lat: 20, lng: 80 }, places: [{ name: "Old Fort", lat: 20.01, lng: 80, kind: "fort", minutes: 60 }] } as unknown as TripData;
const poi = (name: string, lat: number, where: Poi["where"], atKm?: number, offKm?: number) => ({ id: name, kind: "sight", name, lat, lng: 80, where, detail: "waterfall", atKm, offKm }) as Poi;
const pois = [poi("Late", 18, "route", 300, 0.2), poi("Early", 12, "route", 80, 6.4), poi("old fort", 20.02, "destination"), poi("Falls", 20.1, "destination")];

it("lists sights on the way in road order and does not repeat the planned ones", () => {
  const { near, way } = moreSights(data, pois);
  expect(way.map((p) => p.name)).toEqual(["Early", "Late"]);
  expect(near.map((p) => p.name)).toEqual(["Falls"]);
  expect(way.map((p) => wayText(p, data))).toEqual(["waterfall · 80 km from Start · about 6 km off the road", "waterfall · 300 km from Start · beside the road"]);
});
it("puts every sight on the map once", () => {
  expect(mapPoints(data, pois).map((p) => [p.name, !!p.more])).toEqual([["Old Fort", false], ["Falls", true], ["Early", true], ["Late", true]]);
});
