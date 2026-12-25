import { describe, expect, it } from "vitest";
import { AIRPORTS } from "@vahro/core/data/airports";
import { airOf, airportsFor, airTime, flightLeg, roadAsFast } from "@vahro/core/engine/flight";
import { buildPlans } from "@vahro/core/engine/plan";
import type { Airport, Flight, LatLng, TripInput } from "@vahro/core/engine/types";
import { parseInput } from "@vahro/core/validate";

const bengaluru: LatLng = [12.97, 77.59], ooty: LatLng = [11.41, 76.7], delhi: LatLng = [28.61, 77.21];
const at = (code: string): Airport => { const r = AIRPORTS.find((a) => a[0] === code)!; return { code, city: r[1], name: r[2], lat: r[3], lng: r[4], size: r[5] }; };
const make = (a: string, b: string, home: LatLng, place: LatLng, out = 57, on = 256): Flight => ({
  from: at(a), to: at(b), ...airTime(at(a), at(b)), fromChoices: [], toChoices: [],
  toAirport: { km: 35, minutes: out, coords: [home, [at(a).lat, at(a).lng]] },
  toPlace: { km: 98, minutes: on, coords: [[at(b).lat, at(b).lng], place] },
});
const input: TripInput = {
  from: "Bengaluru", to: "Ooty", startDate: "2027-01-15", startTime: "06:00", days: 4, men: 2, women: 0, children: 0, seniors: 0,
  mode: "flight", fuel: "petrol", mileage: 15, tank: 40, fuelPrice: 103, budget: 40000,
};
const flight = make("BLR", "CJB", bengaluru, ooty);

describe("trips by air", () => {
  it("has a clean airport list", () => {
    expect(AIRPORTS.length).toBeGreaterThan(100);
    expect(new Set(AIRPORTS.map((a) => a[0])).size).toBe(AIRPORTS.length);
    for (const [code, town, name, lat, lng] of AIRPORTS) {
      expect(code).toMatch(/^[A-Z]{3}$/);
      expect(town && name).toBeTruthy();
      expect(lat > 6 && lat < 36 && lng > 68 && lng < 98, code).toBe(true);
    }
  });
  it("chooses the airports people really use", () => {
    expect(airportsFor(bengaluru)[0].code).toBe("BLR");
    expect(airportsFor(ooty)[0].code).toBe("CJB");
    expect(airportsFor(delhi)[0].code).toBe("DEL");
    expect(airportsFor([11.62, 92.73])[0].code).toBe("IXZ");
    expect(airportsFor(ooty).length).toBeGreaterThan(1);
  });
  it("reads only real airport codes from a link", () => {
    expect(airOf("BLR-CJB")).toEqual(["BLR", "CJB"]);
    for (const bad of ["BLR-BLR", "XXX-CJB", "blr-cjb", "BLR", 5, undefined, "BLR-CJB<b>"]) expect(airOf(bad)).toBeNull();
    const got = parseInput({ ...input, air: "BLR-CCJ" });
    expect(JSON.stringify(got)).toContain("BLR-CCJ");
    expect(JSON.stringify(parseInput({ ...input, air: "x" }))).not.toContain('"air"');
  });
  it("goes home, airport, flight, airport, place in time order, and back the other way", () => {
    const out = flightLeg(flight, input, 360, "Bengaluru", "Ooty"), items = out.days.flatMap((d) => d.items);
    expect(items.map((i) => i.type)).toEqual(["depart", "wait", "fly", "land", "drive", "lunch", "arrive"]);
    expect(items.map((i) => i.start)).toEqual([...items.map((i) => i.start)].sort((a, b) => a - b));
    expect(items[2].start - items[1].start).toBe(120);
    expect(items[2].title).toBe("Fly Bengaluru (BLR) → Coimbatore (CJB)");
    expect(items[0].point).toEqual(bengaluru);
    expect(items[6].point).toEqual(ooty);
    const back = flightLeg(flight, input, 540, "Ooty", "Bengaluru", true).days.flatMap((d) => d.items);
    expect(back[0].point).toEqual(ooty);
    expect(back.find((i) => i.type === "fly")!.title).toBe("Fly Coimbatore (CJB) → Bengaluru (BLR)");
    expect(back[back.length - 1].point).toEqual(bengaluru);
  });
  it("carries a late flight over to the next day", () => {
    const late = flightLeg(flight, input, 1200, "Bengaluru", "Ooty");
    expect(late.days.length).toBe(2);
    expect(late.days[1].arrivedAt).toBeLessThan(720);
    expect(late.warnings.join()).toContain("late at night");
  });
  it("says when a change of plane is likely, and when the road is as fast", () => {
    expect(airTime(at("DEL"), at("GOI")).change).toBe(false);
    expect(airTime(at("CJB"), at("IXJ")).change).toBe(true);
    expect(roadAsFast(flight)).toBe(true);
    expect(roadAsFast(make("DEL", "GOI", delhi, [15.49, 73.83], 40, 90))).toBe(false);
    expect(roadAsFast(make("MAA", "IXZ", [13.08, 80.27], [11.62, 92.73], 40, 10))).toBe(false);
  });
  it("counts a ticket for everyone and the airport taxis, and no fuel", () => {
    const place = { name: "Ooty", lat: ooty[0], lng: ooty[1] };
    const road = { distanceKm: 133, durationMin: 313, coords: [...flight.toAirport.coords, ...flight.toPlace.coords] };
    const cost = (men: number, id: string) => buildPlans({ ...input, men }, road, [], [], "Bengaluru", place, flight)[1].costs.find((c) => c.id === id)?.amount ?? 0;
    expect(cost(4, "travel")).toBe(cost(1, "travel") * 4);
    expect(cost(5, "transfer")).toBe(cost(4, "transfer") * 2);
    expect(cost(2, "toll") + cost(2, "parking")).toBe(0);
    for (const p of buildPlans(input, road, [], [], "Bengaluru", place, flight)) {
      expect(p.total).toBe(p.costs.reduce((s, c) => s + c.amount, 0));
      expect(p.schedule.flatMap((d) => d.items).filter((i) => i.type === "fly").length).toBe(2);
    }
  });
});
