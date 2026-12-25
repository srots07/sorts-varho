import { afterEach, beforeEach, expect, it, vi } from "vitest";

const writeCache = vi.hoisted(() => vi.fn(async () => {}));
vi.mock("../src/providers/diskCache", () => ({ readCache: async () => null, writeCache }));
import { app } from "../src/app";
import { geocode } from "../src/providers/geocode";

beforeEach(() => { writeCache.mockClear(); vi.spyOn(console, "error").mockImplementation(() => {}); });
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });
const ask = async (path: string, body: unknown) => { const r = await app.request(path, { method: "POST", body: JSON.stringify(body) }); return { status: r.status, ...(await r.json()) }; };
const route = { code: "Ok", routes: [{ distance: 1200, duration: 120, geometry: { coordinates: [[77, 12], [77, 12.01]] }, legs: [{ steps: [
  { distance: 1000, name: "MG Road", maneuver: { type: "depart", modifier: "left", location: [77, 12] } },
  { distance: 200, name: "Ooty Road", maneuver: { type: "turn", modifier: "right", location: [77, 12.009] } },
  { distance: 0, maneuver: { type: "arrive", location: [77, 12.01] } }] }] }] };

it("gives every turn and never saves the visitor's position", async () => {
  vi.stubGlobal("fetch", async () => Response.json(route));
  const r = await ask("/api/directions", { from: [12, 77], to: [12.01, 77] });
  expect(r.turns.map((t: { text: string }) => t.text)).toEqual(["Start on MG Road", "Turn right onto Ooty Road", "You have arrived"]);
  vi.stubGlobal("fetch", async () => Response.json({ address: { suburb: "Indiranagar", city: "Bengaluru", country_code: "in" } }));
  expect((await ask("/api/where", { at: [12.97841, 77.64083] })).from).toBe("Indiranagar, Bengaluru @12.978,77.641");
  expect(writeCache).not.toHaveBeenCalled();
});
it("refuses positions outside India and bad input, and says when the service is down", async () => {
  vi.stubGlobal("fetch", async () => { throw new Error("offline"); });
  expect((await ask("/api/directions", { from: [51.5, 0], to: [12, 77] })).error).toMatch(/inside India/);
  expect((await ask("/api/where", { at: [51.5, 0] })).error).toMatch(/outside India/);
  expect((await ask("/api/directions", { from: ["x", 1] })).status).toBe(400);
  expect((await ask("/api/directions", { from: [12, 77.1], to: [12.2, 77] })).status).toBe(503);
  expect((await ask("/api/where", { at: [12, 77] })).from).toBe("Your location @12.000,77.000");
});
it("finds a full street address, but not a street for a bare name", async () => {
  vi.stubGlobal("fetch", async () => Response.json([{ category: "highway", type: "primary", lat: "12.97", lon: "77.64", name: "100 Feet Road", display_name: "" }]));
  expect((await geocode("100 Feet Road, Indiranagar"))?.name).toBe("100 Feet Road");
  expect(await geocode("100 Feet Road")).toBeNull();
});
