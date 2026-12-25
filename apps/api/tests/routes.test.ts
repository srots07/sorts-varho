import { afterEach, beforeEach, expect, it, vi } from "vitest";

const writeCache = vi.hoisted(() => vi.fn(async () => {}));
vi.mock("../src/providers/diskCache", () => ({ readCache: async () => null, writeCache }));
import { app } from "../src/app";

const line = (lng: number) => [[77, 12], [77, 11.9], [lng, 11.5], [77, 11.1], [77, 11]];
const answer = (lng: number, minutes: number) => ({ distance: 130_000, duration: minutes * 60, geometry: { coordinates: line(lng) }, legs: [{ steps: [{ distance: 130_000, ref: lng > 77 ? "SH1" : "NH1", maneuver: { type: "depart", location: [77, 12] } }] }] });
let urls: string[], down: boolean;
beforeEach(() => {
  urls = []; down = false; writeCache.mockClear();
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.stubGlobal("fetch", async (u: string) => {
    urls.push(String(u));
    if (down) throw new Error("offline");
    const middle = Number(new URL(u).pathname.split(";")[1]?.split(",")[0]);
    // East of the usual road there is another good road; west of it only a very slow one.
    return Response.json({ code: "Ok", routes: [String(u).includes("waypoints") ? (middle > 77 ? answer(77.3, 150) : answer(76.7, 400)) : answer(77, 100)] });
  });
});
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });
const trip = { from: "Start @12.000,77.000", to: "End @11.000,77.000", startDate: "2027-01-05", startTime: "05:00", days: 2, men: 2, women: 0, children: 0, seniors: 0, mode: "car", fuel: "petrol", mileage: 15, tank: 40, fuelPrice: 100, budget: 0 };
const ask = async (body: unknown) => { const r = await app.request("/api/routes", { method: "POST", body: JSON.stringify(body) }); return { status: r.status, ...(await r.json()) }; };

it("lists the usual road and roads that really differ, without the very slow ones", async () => {
  const { routes } = await ask(trip);
  expect(routes).toHaveLength(2);
  expect(routes[0]).toMatchObject({ via: "", roads: ["NH 1"], fastest: true });
  expect(routes[1]).toMatchObject({ roads: ["SH 1"], fastest: false });
  expect(routes[1].via).toMatch(/^11\.\d+,77\.\d+$/);
  expect(routes[1].cost).toBeGreaterThan(0);
  expect(writeCache).not.toHaveBeenCalled(); // the trip starts at a visitor's position
});
it("adds the chosen road of an older link", async () => {
  const { routes } = await ask({ ...trip, via: "11.50000,77.29000" });
  expect(routes.some((r: { via: string }) => r.via === "11.50000,77.29000")).toBe(true);
});
it("asks nothing for buses and trains and says when the service is down", async () => {
  expect((await ask({ ...trip, mode: "train" })).routes).toEqual([]);
  expect(urls).toEqual([]);
  down = true;
  expect((await ask(trip)).status).toBe(502);
  expect((await ask({})).status).toBe(400);
});
it("names the roads from our own list, without asking a name service", async () => {
  const { routes } = await ask(trip);
  expect(routes.every((r: { name: string }) => r.name)).toBe(true);
  expect(urls.every((u) => u.includes("/route/v1/"))).toBe(true);
});
