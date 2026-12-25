import { beforeEach, expect, test, vi } from "vitest";

const DAY = 86_400_000;
const day = (n: number) => new Date(Date.now() + n * DAY + 5.5 * 3_600_000).toISOString().slice(0, 10);
const ist = (n: number) => { const [w, d, m, y] = new Date(`${day(n)}T00:00:00Z`).toUTCString().replace(",", "").split(" "); return `${w} ${m} ${d} 12:00:00 IST ${y}`; };
const alert = (identifier: number, colour: string, from = 0, to = 3) => ({ identifier, severity_color: colour, disaster_type: "Rain", area_description: "Test", warning_message: "Heavy rain", alert_source: "Test SDMA", effective_start_time: ist(from), effective_end_time: ist(to) });
const box = (lat: number, lng: number) => `<alert><polygon>${[[-1, -1], [-1, 1], [1, 1], [1, -1], [-1, -1]].map(([a, b]) => `${lat + a},${lng + b}`).join(" ")}</polygon></alert>`;

const to = { name: "B", lat: 20, lng: 80 };
const road: [number, number][] = [[10, 80], [20, 80]];
let sachet: typeof import("../src/providers/sachet");
const feed = (list: unknown[], areas: Record<string, string>) => vi.stubGlobal("fetch", async (url: string) => {
  const id = String(url).split("identifier=")[1];
  return !id ? Response.json(list) : areas[id] ? new Response(areas[id]) : new Response("", { status: 500 });
});
beforeEach(async () => { vi.resetModules(); vi.spyOn(console, "error").mockImplementation(() => {}); sachet = await import("../src/providers/sachet"); });

test("reads the feed's Indian time", () => {
  expect(new Date(sachet.indianTime("Sun Dec 27 00:00:00 IST 2026")).toISOString()).toBe("2026-12-26T18:30:00.000Z");
});
test("finds alerts at the destination and on the road, most serious first", async () => {
  feed([alert(1, "yellow"), alert(2, "red"), alert(3, "red")], { 1: box(20, 80), 2: box(15, 80), 3: box(15, 90) });
  await sachet.loadAlerts();
  expect(sachet.alertsFor(to, road, day(0), day(2))!.map((a) => [a.colour, a.where])).toEqual([["red", "route"], ["yellow", "destination"]]);
  expect(sachet.alertsFor(to, road, day(10), day(12))).toEqual([]);
});
test("does not promise 'no alert' when the feed or an area is missing", async () => {
  feed([], {});
  expect(sachet.alertsFor(to, road, day(0), day(2))).toBeNull();
  vi.resetModules(); sachet = await import("../src/providers/sachet");
  feed([alert(1, "red"), alert(2, "red")], { 1: box(20, 80) });
  await sachet.loadAlerts();
  expect(sachet.alertsFor(to, road, day(0), day(2))).toHaveLength(1);
  expect(sachet.alertsFor({ name: "C", lat: 5, lng: 70 }, [[5, 70], [6, 70]], day(0), day(2))).toBeNull();
});
