import { expect, it } from "vitest";
import type { Poi, TripData } from "../src/api";
import { stopsOf } from "../src/data/tripView";

it("lists stops at the destination first, metro after railway, with the distance from the right town", () => {
  const data = { from: { name: "Start" }, to: { name: "End", lat: 20, lng: 80 }, route: { coords: [[10, 80], [20, 80]] } } as unknown as TripData;
  const poi = (name: string, lat: number, where: Poi["where"], detail = "") => ({ id: name, kind: "train", name, lat, lng: 80, where, detail }) as Poi;
  const list = stopsOf("train", [poi("way", 15, "route"), poi("from", 10.5, "start"), poi("metro", 20.01, "destination", "Metro"), poi("rail", 20.05, "destination")], data);
  expect(list.map((p) => p.name)).toEqual(["rail", "metro", "from", "way"]);
  expect(list.map((p) => p.near)).toEqual(["5.6 km from End", "1.1 km from End", "56 km from Start", "On the way"]);
});
