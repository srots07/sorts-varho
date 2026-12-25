/** Following a trip on the road: where a position is along the route, what is left and what comes next. */
import type { Poi, PoiKind, TripData } from "../api";
import { cumulativeKm, haversineKm } from "./geo";
import type { LatLng } from "./types";

export interface Road {
  coords: LatLng[];
  /** road km at each point, stretched to the router's distance because our line has fewer points */
  at: number[];
  km: number;
  /** the line cuts corners between its points, so being this far from it still counts as on the road */
  slack: number;
}
export interface Spot { km: number; offKm: number; point: LatLng }

/** `gapKm`: how far the traveller was from the nearest road when the directions were made, such as inside a large car park. */
export function makeRoad(line: LatLng[], km: number, back = false, gapKm = 0): Road {
  const coords = back ? [...line].reverse() : line;
  const cum = cumulativeKm(coords), len = cum[cum.length - 1] || 1;
  return { coords, at: cum.map((c) => (c / len) * km), km, slack: 0.3 + Math.min(1, len / coords.length / 2) + gapKm };
}

/** Nearest spot on the road. `last` is the road km a moment ago: where a road passes itself, the nearer stretch wins. */
export function locate(road: Road, p: LatLng, last?: number): Spot {
  const ky = 111.2, kx = 111.2 * Math.cos((p[0] * Math.PI) / 180);
  let best: Spot = { km: 0, offKm: Infinity, point: road.coords[0] }, score = Infinity;
  for (let i = 1; i < road.coords.length; i++) {
    const a = road.coords[i - 1], b = road.coords[i];
    const ax = (a[1] - p[1]) * kx, ay = (a[0] - p[0]) * ky, dx = (b[1] - a[1]) * kx, dy = (b[0] - a[0]) * ky;
    const t = Math.max(0, Math.min(1, -(ax * dx + ay * dy) / (dx * dx + dy * dy || 1)));
    const offKm = Math.hypot(ax + t * dx, ay + t * dy), km = road.at[i - 1] + t * (road.at[i] - road.at[i - 1]);
    const s = offKm + (last === undefined ? 0 : Math.abs(km - last) * 0.02);
    if (s < score) { score = s; best = { km, offKm, point: [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])] }; }
  }
  return best;
}

/** Compass direction of the road ahead, for phones that do not say which way they face. */
export function roadHeading(road: Road, spot: Spot): number {
  const next = road.coords.find((_, i) => road.at[i] > spot.km + 0.05) ?? road.coords[road.coords.length - 1];
  const dx = (next[1] - spot.point[1]) * Math.cos((spot.point[0] * Math.PI) / 180), dy = next[0] - spot.point[0];
  return ((Math.atan2(dx, dy) * 180) / Math.PI + 360) % 360;
}

/** The part of the road already travelled. */
export const travelled = (road: Road, spot: Spot): LatLng[] => [...road.coords.filter((_, i) => road.at[i] < spot.km), spot.point];

export interface Stop { id: string; kind: PoiKind; name: string; lat: number; lng: number; km: number; offKm: number }
/** Every useful place close to the road, in the order it comes. */
export function stopsOnRoad(road: Road, data: TripData, pois: Poi[]): Stop[] {
  const all = [...data.places.map((p, i) => ({ id: `plan${i}`, kind: "sight" as const, name: p.name, lat: p.lat, lng: p.lng })), ...pois];
  return all.flatMap(({ id, kind, name, lat, lng }) => {
    const { km, offKm } = locate(road, [lat, lng]);
    return offKm <= (kind === "sight" || kind === "hospital" ? 10 : 3) ? [{ id, kind, name, lat, lng, km, offKm }] : [];
  }).sort((a, b) => a.km - b.km);
}
/** The next stop of each kind, nearest first. */
export function nextStops(stops: Stop[], km: number, kinds: PoiKind[]): Stop[] {
  return kinds.flatMap((kind) => stops.find((s) => s.kind === kind && s.km > km + 0.2) ?? []).sort((a, b) => a.km - b.km);
}

export type Progress = { state: "far" | "off" | "on" | "arrived"; doneKm: number; leftKm: number; leftMin: number; percent: number; offKm: number };
/** `accuracyM`: how wrong the phone says the position may be. */
export function progress(road: Road, spot: Spot, p: LatLng, accuracyM: number, minutesPerKm: number): Progress {
  const leftKm = Math.max(0, road.km - spot.km), end = road.coords[road.coords.length - 1];
  const state = haversineKm(p, end) < 1 ? "arrived" : spot.offKm > 20 ? "far" : spot.offKm > road.slack + accuracyM / 1000 ? "off" : "on";
  return { state, doneKm: spot.km, leftKm, leftMin: leftKm * minutesPerKm, percent: Math.round((spot.km / (road.km || 1)) * 100), offKm: spot.offKm };
}
