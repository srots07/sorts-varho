import { describe, expect, it } from "vitest";
import { boatFare, boatMinutes, boatsBack, crossing } from "@vahro/core/engine/boat";
import { travelMinutes } from "@vahro/core/engine/drive";
import { buildPlans } from "@vahro/core/engine/plan";
import type { Boat, LatLng, Route, TripInput } from "@vahro/core/engine/types";

const coords: LatLng[] = [[11.62, 92.72], [11.67, 92.73], [12.04, 92.98], [11.97, 92.99]];
const boat: Boat = { name: "", from: "Port Blair jetty", to: "Havelock jetty", km: 52, minutes: 125, atKm: 9, coords: [coords[1], coords[2]] };
const route: Route = { distanceKm: 71, durationMin: 25, coords, boats: [boat] };
const input: TripInput = {
  from: "Port Blair", to: "Havelock", startDate: "2027-01-15", startTime: "06:00", days: 3, men: 2, women: 0, children: 0, seniors: 0,
  mode: "car", fuel: "petrol", mileage: 15, tank: 40, fuelPrice: 103, budget: 40000,
};
const plan = (patch: Partial<TripInput> = {}, r = route) => buildPlans({ ...input, ...patch }, r, [], [], "Port Blair", { name: "Havelock", lat: 11.97, lng: 92.99 })[1];
const steps = (p: ReturnType<typeof plan>) => p.schedule.flatMap((d) => d.items);

describe("trips with a boat", () => {
  it("uses a sensible speed and believes only sensible times", () => {
    expect(boatMinutes(52)).toBeCloseTo(125, -1);
    expect(boatMinutes(43, 90)).toBe(90);
    expect(boatMinutes(3.2, 1440)).toBeLessThan(30);
    expect(boatFare(500)).toBe(1500);
  });
  it("goes jetty, boat, jetty, and the other way round coming back", () => {
    const s = steps(plan()), kinds = s.map((i) => i.type), boats = s.filter((i) => i.type === "boat");
    expect(kinds.indexOf("wait")).toBeLessThan(kinds.indexOf("boat"));
    expect(kinds.indexOf("boat")).toBeLessThan(kinds.indexOf("jetty"));
    expect(boats.map((b) => b.title)).toEqual(["Boat from Port Blair jetty to Havelock jetty", "Boat from Havelock jetty to Port Blair jetty"]);
    for (const d of plan().schedule) expect(d.items.map((i) => i.start)).toEqual([...d.items.map((i) => i.start)].sort((a, b) => a - b));
  });
  it("turns the boats round for the way back", () => {
    const [back] = boatsBack([boat], 71)!;
    expect(back.atKm).toBe(10);
    expect(back.coords[0]).toEqual(coords[2]);
    expect(boatsBack(undefined, 5)).toBeUndefined();
  });
  it("waits for the morning when it is late", () => {
    const late = crossing(boat, 18 * 60);
    expect(late.halted).toBe(true);
    expect(late.items.find((i) => i.type === "boat")!.start % 1440).toBeGreaterThanOrEqual(360);
    const start = steps(plan({ startTime: "17:00" })).find((i) => i.type === "boat")!.start;
    expect(start).toBeGreaterThanOrEqual(360);
    expect(start).toBeLessThan(960);
  });
  it("pays for boat tickets, and for fuel only on land", () => {
    const cost = (r: Route, id: string) => plan({}, r).costs.find((c) => c.id === id)?.amount ?? 0;
    expect(cost(route, "ferry")).toBe(boatFare(52) * 2 * 2);
    expect(cost(route, "travel")).toBeLessThan(cost({ ...route, boats: undefined }, "travel") / 2);
    expect(plan().warnings.filter((w) => w.includes("by boat")).length).toBe(1);
  });
  it("leaves trips without a boat as they were", () => {
    const dry = { ...route, boats: undefined };
    expect(travelMinutes(dry, "car")).toBeCloseTo(25 * 1.35, 5);
    expect(steps(plan({}, dry)).some((i) => i.type === "boat")).toBe(false);
  });
});
