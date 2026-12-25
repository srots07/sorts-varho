/** A trip by air: home, airport, flight, airport, destination. Times are planning times; no airline timetable is used. */
import { AIRPORTS } from "../data/airports";
import { clock, splitDays, type LegResult } from "./drive";
import { haversineKm } from "./geo";
import type { Airport, Flight, Item, LatLng, TripInput } from "./types";

/** At the airport before the flight, and from landing until leaving with the bags. */
export const CHECK_IN_MIN = 120, BAGS_MIN = 40;
/** Extra time when there is probably no direct flight. */
const CHANGE_MIN = 150;
export const SHORTEST_FLIGHT_KM = 120;

const airport = ([code, city, name, lat, lng, size]: (typeof AIRPORTS)[number]): Airport => ({ code, city, name, lat, lng, size });

/** Airports for a place, the best choice first: near, but a bigger airport a little further has many more flights. */
export function airportsFor(p: LatLng, most = 4): (Airport & { km: number })[] {
  const all = AIRPORTS.map((r) => ({ ...airport(r), km: haversineKm(p, [r[3], r[4]]) }));
  const extra = [90, 45, 25, 0];
  const near = all.filter((a) => a.km <= 250).sort((a, b) => a.km + extra[a.size] - b.km - extra[b.size]).slice(0, most);
  return near.length ? near : all.sort((a, b) => a.km - b.km).slice(0, 1);
}

/** The airports the traveller chose, "BLR-CJB". */
export function airOf(text: unknown): [string, string] | null {
  const m = typeof text === "string" ? /^([A-Z]{3})-([A-Z]{3})$/.exec(text) : null;
  return m && m[1] !== m[2] && [m[1], m[2]].every((c) => AIRPORTS.some((a) => a[0] === c)) ? [m[1], m[2]] : null;
}

export function airTime(a: Airport, b: Airport): { airKm: number; airMin: number; change: boolean } {
  const airKm = haversineKm([a.lat, a.lng], [b.lat, b.lng]);
  // Smaller airports mostly have flights to the six metro cities.
  const change = a.size < 3 && b.size < 3;
  return { airKm, airMin: Math.round((40 + (airKm / 700) * 60) / 5) * 5 + (change ? CHANGE_MIN : 0), change };
}

export const doorToDoor = (f: Flight) => f.toAirport.minutes + CHECK_IN_MIN + f.airMin + BAGS_MIN + f.toPlace.minutes;
/** Going all the way by road would take about as long, or less. */
export function roadAsFast(f: Flight): boolean {
  if (f.toAirport.boat || f.toPlace.boat) return false;
  const km = haversineKm(f.toAirport.coords[0], f.toPlace.coords[f.toPlace.coords.length - 1]) * 1.35;
  return !(f.to.code === "IXZ" || f.from.code === "IXZ") && (km / 45) * 60 <= doorToDoor(f) * 1.1; // no road to Port Blair
}
const hm = (min: number) => { const m = Math.max(5, Math.round(min / 5) * 5); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ""}`; };

export function flightLeg(f: Flight, input: TripInput, startMin: number, from: string, to: string, back = false): LegResult {
  const [first, a, b, last] = back ? [f.toPlace, f.to, f.from, f.toAirport] : [f.toAirport, f.from, f.to, f.toPlace];
  const items: Item[] = [];
  let now = startMin;
  const add = (type: Item["type"], title: string, minutes: number, note: string, point: LatLng) => { items.push({ start: now, type, title, note, point }); now += minutes; };
  /** The road part, with a stop to eat when it runs through lunch time. */
  const road = (type: Item["type"], title: string, l: Flight["toPlace"], point: LatLng) => {
    const eat = Math.max(now + 45, Math.floor(now / 1440) * 1440 + 750);
    add(type, title, l.minutes, ride(l), point);
    if (l.boat || l.minutes < 120 || eat > now - 30 || eat % 1440 > 870) return;
    items.push({ start: eat, type: "lunch", title: "Lunch on the way" });
    now += 45;
  };
  const spot = (x: Airport): LatLng => [x.lat, x.lng], ride = (l: Flight["toPlace"]) => `${l.boat ? "Ferry or boat" : "Taxi or bus"}, ${Math.round(l.km)} km, about ${hm(l.minutes)}`;
  const home = first.coords[back ? first.coords.length - 1 : 0], end = last.coords[back ? 0 : last.coords.length - 1];
  road("depart", `Start from ${from} to ${a.city} airport (${a.code})`, first, home);
  add("wait", `Reach ${a.name} (${a.code})`, CHECK_IN_MIN, "Bag drop, security check and boarding. Be here 2 hours before the flight, with a photo ID for everyone.", spot(a));
  add("fly", `Fly ${a.city} (${a.code}) → ${b.city} (${b.code})`, f.airMin, `Book a flight that leaves at ${clock(now)} or a little later. ${f.change ? `Probably with a change of plane, about ${hm(f.airMin)} in all.` : `About ${hm(f.airMin)}.`}`, spot(a));
  const landed = now;
  add("land", `Get down at ${b.name} (${b.code})`, BAGS_MIN, "Collect your bags and go to the taxi or bus counter.", spot(b));
  road("drive", `${b.city} airport to ${to}`, last, spot(b));
  add("arrive", `Reach ${to}`, 0, "", end);
  const warnings = ["Flight times here are planning times, not a timetable. Book the flight first, then change the start time to match it."];
  if (roadAsFast(f)) warnings.push(`Going from ${from} to ${to} by road may take about the same time as this flight, or less, and costs less.`);
  if (f.change) warnings.push(`There may be no direct flight between ${f.from.city} and ${f.to.city}. The plan allows for a change of plane.`);
  if (landed % 1440 >= 1320 || landed % 1440 < 300) warnings.push("This flight lands late at night. An earlier start is safer for the road after it.");
  if (first.boat || last.boat) warnings.push("Part of this trip is by sea. Check the ferry timetable and book it before the flight.");
  return { days: splitDays(items, now), warnings, driveMin: now - startMin };
}
