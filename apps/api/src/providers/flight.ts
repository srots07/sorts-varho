/** Chooses the airports and finds the roads to and from them. */
import { travelMinutes } from "@vahro/core/engine/drive";
import { boatMinutes, crossingMinutes } from "@vahro/core/engine/boat";
import { airOf, airportsFor, airTime, SHORTEST_FLIGHT_KM } from "@vahro/core/engine/flight";
import { haversineKm } from "@vahro/core/engine/geo";
import type { Airport, Flight, Ground, Point, Route } from "@vahro/core/engine/types";
import { AIRPORTS } from "@vahro/core/data/airports";
import { jettyName, wayTo } from "./boats";

async function ground(a: Point, b: Point, keep: boolean): Promise<Ground> {
  const route = await wayTo(a, b, keep), straight = haversineKm([a.lat, a.lng], [b.lat, b.lng]);
  // The router puts an island on the nearest road it knows, which can be far away on another island.
  const start = route?.coords[0], end = route?.coords[route.coords.length - 1];
  const reached = start && end && haversineKm(start, [a.lat, a.lng]) < 8 && haversineKm(end, [b.lat, b.lng]) < 8;
  if (route && reached) return { km: route.distanceKm, minutes: travelMinutes(route, "flight"), coords: route.coords, parts: route.parts, boats: route.boats };
  const line: [number, number][] = [[a.lat, a.lng], [b.lat, b.lng]];
  const boat = { name: "", from: jettyName(line[0]), to: jettyName(line[1]), km: straight, minutes: boatMinutes(straight), atKm: 0, coords: line, own: true, rough: true };
  return { km: straight, minutes: crossingMinutes(boat), coords: line, parts: [], boats: [boat] };
}
const point = (a: Airport): Point => ({ name: a.name, lat: a.lat, lng: a.lng });

/** The journey by air, or in words why it cannot be planned. */
export async function planFlight(from: Point, to: Point, chosen: string | undefined, keep: boolean): Promise<{ flight: Flight; route: Route } | string> {
  const fromChoices = airportsFor([from.lat, from.lng]), toChoices = airportsFor([to.lat, to.lng]);
  let [a, b]: Airport[] = [fromChoices[0], toChoices[0]];
  const codes = airOf(chosen);
  if (codes) {
    const find = (code: string) => { const r = AIRPORTS.find((x) => x[0] === code)!; return { code, city: r[1], name: r[2], lat: r[3], lng: r[4], size: r[5] }; };
    [a, b] = codes.map(find);
    // A changed or shared link could name an airport at the other end of the country.
    if (!fromChoices.some((x) => x.code === a.code) || !toChoices.some((x) => x.code === b.code)) [a, b] = [fromChoices[0], toChoices[0]];
  }
  const air = airTime(a, b);
  if (a.code === b.code || air.airKm < SHORTEST_FLIGHT_KM) {
    return `${from.name} and ${to.name} are too close for a flight${a.code === b.code ? `: the best airport for both is ${a.city} (${a.code})` : ""}. Choose a car, bus or train.`;
  }
  const [toAirport, toPlace] = await Promise.all([ground(from, point(a), keep), ground(point(b), to, keep)]);
  return {
    flight: { from: a, to: b, ...air, toAirport, toPlace, fromChoices, toChoices },
    route: { distanceKm: toAirport.km + toPlace.km, durationMin: toAirport.minutes + toPlace.minutes, coords: [...toAirport.coords, ...toPlace.coords] },
  };
}
