import { afterEach, expect, it, vi } from "vitest";
import { app } from "../src/app";
import { sightKind } from "../src/providers/overpass";
import { ownPlaces } from "../src/providers/ownPlaces";
import { roadRoute } from "../src/providers/route";

afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); vi.restoreAllMocks(); });

it("finds places only within the distance, nearest first, across map squares", () => {
  const hospitals = ownPlaces([[28.6, 77.2]], 5, (t) => t.amenity === "hospital");
  expect(hospitals.length).toBeGreaterThan(20);
  const far = hospitals.map((h) => Math.hypot((h.lat! - 28.6) * 111.2, (h.lon! - 77.2) * 97.7));
  expect(Math.max(...far)).toBeLessThan(5.1);
  expect(far.every((d, i) => !i || d >= far[i - 1] - 0.05)).toBe(true);
});
it("lists fuel, food and stays while every outside server is down", async () => {
  vi.stubEnv("OPENCHARGEMAP_API_KEY", "");
  vi.stubGlobal("fetch", async () => { throw new Error("offline"); });
  const res = await app.request("/api/places", { method: "POST", body: JSON.stringify({ coords: [[26.91, 75.79], [25.35, 74.63], [24.58, 73.71]], stops: [[26.45, 74.64]] }) });
  const { pois, failed } = await res.json();
  const kinds = new Set(pois.map((p: { kind: string }) => p.kind));
  expect(failed).toBe(0);
  for (const k of ["fuel", "food", "hotel", "hospital", "police"]) expect(kinds.has(k), k).toBe(true);
});
it("lists stations, stands, stops, airports and boats, and the nearest ones when a hill town has none", async () => {
  vi.stubEnv("OPENCHARGEMAP_API_KEY", "");
  vi.stubGlobal("fetch", async () => { throw new Error("offline"); });
  const ask = async (coords: number[][]) => (await (await app.request("/api/places", { method: "POST", body: JSON.stringify({ coords, stops: [] }) })).json()).pois as { kind: string; where: string; name: string; detail: string }[];
  const kochi = await ask([[13.08, 80.27], [9.966, 76.242]]);
  for (const kind of ["train", "bus", "busstop", "airport", "ferry"]) expect(kochi.some((p) => p.kind === kind && p.where === "destination"), kind).toBe(true);
  expect(kochi.some((p) => p.kind === "airport" && p.where === "start" && p.detail.includes("MAA"))).toBe(true);
  const manali = await ask([[28.61, 77.2], [32.24, 77.19]]);
  const trains = manali.filter((p) => p.kind === "train" && p.where === "destination");
  expect(trains.length).toBe(3); // the nearest real stations, not halts
  expect(trains.some((p) => p.detail.includes("Small halt"))).toBe(false);
  expect(manali.some((p) => p.kind.startsWith("bus") && /private|taxi stand|jeep/i.test(p.name))).toBe(false);
  expect(manali.some((p) => p.kind === "airport" && p.where === "destination" && p.detail.includes("KUU"))).toBe(true);
}, 20_000);
it("lists sights on the way, in and near neither town, with their place along the road", async () => {
  vi.stubEnv("OPENCHARGEMAP_API_KEY", "");
  vi.stubGlobal("fetch", async () => { throw new Error("offline"); });
  const coords = [[12.97, 77.59], [12.3, 76.65], [11.41, 76.7]]; // Bengaluru, Mysuru, Ooty
  const { pois } = await (await app.request("/api/places", { method: "POST", body: JSON.stringify({ coords, stops: [], part: "route" }) })).json();
  const way = pois.filter((p: { kind: string }) => p.kind === "sight") as { name: string; lat: number; atKm: number; offKm: number }[];
  expect(way.some((p) => /mysore palace|mysuru palace|amba vilas/i.test(p.name))).toBe(true);
  expect(way.every((p) => p.offKm <= 10 && p.atKm > 10 && p.lat < 12.95 && p.lat > 11.5)).toBe(true);
  expect(new Set(way.map((p) => p.name)).size).toBeGreaterThan(30);
  const middle = (kind: string) => pois.filter((p: { kind: string; lat: number }) => p.kind === kind && p.lat < 12.85 && p.lat > 12.4).length;
  expect(middle("hospital")).toBeGreaterThan(3); // the live map must not say the next one is at the destination
  expect(middle("food")).toBeGreaterThan(3);
}, 20_000);
it("leaves out companies and housing marked as attractions, unless they are well known", () => {
  const a = (name: string, more = {}) => sightKind({ tourism: "attraction", name, ...more });
  expect([a("Evrest composites p ltd"), a("Kayam S.T. Colony"), a("17 | 36")]).toEqual([null, null, null]);
  expect([a("Pine Forest"), a("Modern School", { wikidata: "Q1" }), a("हवा महल")]).toEqual(["attraction", "attraction", "attraction"]);
});
it("uses the second route server when the first fails", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  const lng = 77 + Math.random(), hosts: string[] = [];
  vi.stubGlobal("fetch", async (url: string) => {
    hosts.push(new URL(url).host);
    if (hosts.length === 1) return new Response("busy", { status: 503 });
    return Response.json({ code: "Ok", routes: [{ distance: 20000, duration: 1200, geometry: { coordinates: [[lng, 12], [lng + 0.1, 12.1]] } }] });
  });
  expect((await roadRoute({ name: "a", lat: 12, lng }, { name: "b", lat: 12.1, lng: lng + 0.1 }))?.distanceKm).toBe(20);
  expect(hosts).toEqual(["router.project-osrm.org", "routing.openstreetmap.de"]);
});
