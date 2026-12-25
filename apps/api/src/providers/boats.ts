/** The way between two points when water is in between: road to a jetty, a boat line from our own list, and the road after it. */
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { boatMinutes, boatsBack } from "@vahro/core/engine/boat";
import { haversineKm } from "@vahro/core/engine/geo";
import type { Boat, LatLng, Point, Route } from "@vahro/core/engine/types";
import { nearest } from "./ownPlaces";
import { townNear } from "./ownTowns";
import { roadRoute } from "./route";

/** name, minutes on the map or 0, km, line. Made by scripts/build-ferries.py from OpenStreetMap. */
type Line = [string, number, number, LatLng[]];
interface Trip { name: string; minutes: number; km: number; line: LatLng[] }
let trips: Trip[] | undefined;
/** Every line in both directions. */
function load(): Trip[] {
  if (trips) return trips;
  try {
    trips = (JSON.parse(gunzipSync(readFileSync(new URL("../../data/ferries.gz", import.meta.url))).toString("utf8")) as Line[])
      .flatMap(([name, minutes, km, line]) => [line, [...line].reverse()].map((l) => ({ name, minutes, km, line: l })));
  } catch (e) {
    console.error(`No own list of boat lines: ${e}`);
    trips = [];
  }
  return trips;
}

const last = <T,>(a: T[]) => a[a.length - 1];
const at = (p: Point): LatLng => [p.lat, p.lng];
const pt = ([lat, lng]: LatLng): Point => ({ name: "", lat, lng });
/** A road that ends this close to a place has reached it. */
const REACHED = 1.5;
/** The furthest from a jetty that a place can be to be served by it, and the furthest between two boats. */
const FROM_JETTY = 7, CHANGE = 1.5, TO_JETTY = 4;

/** What people call the landing place. */
export function jettyName(p: LatLng, place = ""): string {
  const own = nearest("ferry", p, 1, 1, (t) => !!t.name)[0]?.tags?.name?.trim();
  const plain = /^(boat|ferry|passenger|the|old|new|jetty|ghat|point|terminal|service|landing|\s)+$/i; // "Boat Jetty" helps nobody
  if (own && !plain.test(own)) return /jetty|ghat|terminal|port|harbour|wharf|boat|ferry|pier/i.test(own) ? own : `${own} jetty`;
  if (place) return `${place} jetty`;
  const town = townNear(p, 3) ?? townNear(p, 15);
  if (town) return `${town} jetty`;
  const far = townNear(p, 80);
  return far ? `the jetty near ${far}` : "the jetty";
}

export function toBoat(name: string, line: LatLng[], km: number, minutes: number | undefined, atKm: number, extra: Partial<Boat> = {}): Boat {
  let from = jettyName(line[0]), to = jettyName(last(line));
  if (from === to) { from = `${from} (one side)`; to = `${to} (other side)`; }
  return { name, from, to, km, minutes: boatMinutes(km, minutes), atKm, coords: line, ...extra };
}

/** Lines, one or two after each other, that end near `b`, the most promising first. */
function chains(a: LatLng, b: LatLng, within: number): Trip[][] {
  const all = load().filter((t) => t.km < 700), out: { list: Trip[]; score: number }[] = [];
  const score = (list: Trip[]) => haversineKm(a, list[0].line[0]) * 1.4 + list.reduce((s, t) => s + t.km, 0) + haversineKm(last(last(list).line), b) * 3 + list.length * 15;
  for (const end of all) {
    if (haversineKm(last(end.line), b) > within) continue;
    out.push({ list: [end], score: score([end]) });
    for (const first of all) {
      if (haversineKm(last(first.line), end.line[0]) <= CHANGE && haversineKm(first.line[0], last(end.line)) > CHANGE) out.push({ list: [first, end], score: score([first, end]) });
    }
  }
  const starts: LatLng[] = [];
  return out.sort((x, y) => x.score - y.score).filter(({ list }) => {
    if (starts.some((s) => haversineKm(s, list[0].line[0]) < 1)) return false;
    starts.push(list[0].line[0]);
    return true;
  }).slice(0, 3).map((x) => x.list);
}

/** A short line from the shore to where the big boat lies is part of the same trip. */
function oneBoat(list: Trip[]): Trip[] {
  const [x, y] = list, short = [x, y].find((t) => t && t.km < 3 && jettyName(t.line[0]) === jettyName(last(t.line)));
  if (!y || !short) return list;
  const big = short === x ? y : x;
  return [{ name: big.name, minutes: 0, km: x.km + y.km, line: [...x.line, ...y.line] }];
}

/** Puts road and boats together as one way. `town` is the name of `b`. */
function join(a: LatLng, b: LatLng, first: Route | null, chain: Trip[], after: Route | null, town: string): Route {
  const list = oneBoat(chain);
  const coords: LatLng[] = [], parts: LatLng[][] = [], boats: Boat[] = [], turns: NonNullable<Route["turns"]> = [];
  let km = 0, minutes = 0;
  const road = (r: Route | null, from: LatLng, to: LatLng) => {
    if (r) {
      turns.push(...(r.turns ?? []).filter((t) => t.text !== "You have arrived").map((t) => ({ ...t, km: t.km + km })));
      boats.push(...(r.boats ?? []).map((x) => ({ ...x, atKm: x.atKm + km })));
      parts.push(...(r.parts ?? [r.coords]));
      coords.push(...r.coords);
      km += r.distanceKm; minutes += r.durationMin;
      return;
    }
    const gap = haversineKm(from, to) * 1.3; // a short way without a mapped road, on foot or by local auto
    coords.push(from, to);
    if (gap > 0.05) parts.push([from, to]);
    km += gap; minutes += gap * 6;
  };
  road(first, a, list[0].line[0]);
  list.forEach((t, i) => {
    // The boat line can start a little way out in the harbour.
    const line: LatLng[] = i ? t.line : [last(coords), ...t.line];
    const boat = toBoat(t.name, line, t.km, t.minutes, km, { own: true });
    // With no road after it, the boat lands at the place itself.
    if (i === list.length - 1 && !after) boat.to = jettyName(last(line), town);
    turns.push({ km, point: line[0], text: `Take the boat to ${boat.to}`, angle: 0 });
    boats.push(boat);
    coords.push(...line);
    km += t.km;
  });
  road(after, last(last(list).line), b);
  turns.push({ km, point: b, text: "You have arrived", angle: 0 });
  return { distanceKm: km, durationMin: minutes, coords, fine: coords, parts, boats, turns, winding: first?.winding, roads: first?.roads };
}

function turned(r: Route): Route {
  // Turns cannot be read backwards, so only the shape is kept.
  return { ...r, coords: [...r.coords].reverse(), fine: undefined, turns: undefined, parts: r.parts?.map((p) => [...p].reverse()).reverse(), boats: boatsBack(r.boats, r.distanceKm) };
}

/** Like `roadRoute`, and by boat to places that no road reaches. Null when we know no way. */
export async function wayTo(a: Point, b: Point, keep = true, via?: LatLng | null, heading?: number, flipped = false): Promise<Route | null> {
  const direct = await roadRoute(a, b, keep, via, heading), A = at(a), B = at(b);
  const gapA = direct ? haversineKm(direct.coords[0], A) : Infinity, gapB = direct ? haversineKm(last(direct.coords), B) : Infinity;
  if (gapA <= REACHED && gapB <= REACHED) return direct;
  if (direct && gapA > gapB && !flipped) {
    const other = await wayTo(b, a, keep, null, undefined, true);
    return other?.boats?.some((x) => x.own) ? turned(other) : direct;
  }
  const found: Route[] = [];
  for (const list of chains(A, B, Math.min(FROM_JETTY, gapB * 0.7))) {
    const start = list[0].line[0], end = last(last(list).line);
    /** The road between a place and a jetty, or null when they are next to each other. Undefined: no road goes there. */
    const road = async (from: LatLng, to: LatLng) => {
      if (haversineKm(from, to) < 0.4) return null;
      const r = await roadRoute(pt(from), pt(to), keep);
      const fits = r && haversineKm(r.coords[0], from) < TO_JETTY && haversineKm(last(r.coords), to) < TO_JETTY && r.distanceKm < haversineKm(from, to) * 4 + 5;
      return fits ? r : haversineKm(from, to) < 3 ? null : undefined;
    };
    const [first, after] = [await road(A, start), await road(end, B)];
    if (first !== undefined && after !== undefined) found.push(join(A, B, first, list, after, b.name));
  }
  const time = (r: Route) => r.durationMin * 1.4 + r.boats!.reduce((s, x) => s + x.minutes + 55, 0);
  return found.sort((x, y) => time(x) - time(y))[0] ?? direct;
}
