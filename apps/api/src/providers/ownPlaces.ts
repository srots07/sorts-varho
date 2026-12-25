/**
 * Our own copy of India's map places, made by scripts/build-places.py. It answers in milliseconds and
 * does not depend on the free map servers. The file is kept packed in squares and only the squares asked for are read.
 */
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { haversineKm } from "@vahro/core/engine/geo";
import type { LatLng } from "@vahro/core/engine/types";
import type { OsmElement } from "./overpass";

const CELL = 10; // the same as in the script
type Row = [string, number, number, number, Record<string, string>];
let store: { bytes: Buffer; cells: Map<string, [number, number]> } | null | undefined;

function load() {
  if (store !== undefined) return store;
  try {
    const bytes = gunzipSync(readFileSync(new URL("../../data/places.gz", import.meta.url)));
    const cells = new Map<string, [number, number]>();
    for (let at = 0; at < bytes.length;) {
      const tab = bytes.indexOf(9, at), end = bytes.indexOf(10, tab);
      cells.set(bytes.toString("latin1", at, tab), [tab + 1, end]);
      at = end + 1;
    }
    store = { bytes, cells };
  } catch (e) {
    console.error(`No own places file, so the free map servers are used: ${e}`);
    store = null;
  }
  return store;
}
export const hasOwnPlaces = () => !!load();

/** The nearest stations, airports or jetties, however far, up to `km`. */
export function nearest(kind: "train" | "airport" | "ferry", p: LatLng, km: number, count: number, pick: (tags: Record<string, string>) => boolean = () => true): OsmElement[] {
  const s = load(), at = s?.cells.get(kind);
  if (!s || !at) return [];
  return (JSON.parse(s.bytes.toString("utf8", ...at)) as Row[]).filter((r) => pick(r[4]))
    .map(([type, id, lat, lon, tags]) => ({ e: { type, id, lat, lon, tags }, km: haversineKm(p, [lat, lon]) }))
    .filter((x) => x.km <= km).sort((a, b) => a.km - b.km).slice(0, count).map((x) => x.e);
}

/** Every place that `pick` accepts within `km` of any of the points, nearest first. */
export function ownPlaces(points: LatLng[], km: number, pick: (tags: Record<string, string>) => boolean): OsmElement[] {
  const s = load();
  if (!s) return [];
  // Each square with the points that can reach it.
  const squares = new Map<string, LatLng[]>();
  for (const p of points) {
    const dLat = km / 110.5, dLng = km / (111.3 * Math.cos((p[0] * Math.PI) / 180));
    for (let a = Math.floor((p[0] - dLat) * CELL); a <= Math.floor((p[0] + dLat) * CELL); a++) {
      for (let b = Math.floor((p[1] - dLng) * CELL); b <= Math.floor((p[1] + dLng) * CELL); b++) {
        const list = squares.get(`${a},${b}`);
        if (list) list.push(p); else squares.set(`${a},${b}`, [p]);
      }
    }
  }
  const found: { e: OsmElement; km: number }[] = [];
  for (const [id, near] of squares) {
    const at = s.cells.get(id);
    if (!at) continue;
    for (const [type, n, lat, lon, tags] of JSON.parse(s.bytes.toString("utf8", ...at)) as Row[]) {
      if (!pick(tags)) continue;
      const far = Math.min(...near.map((p) => haversineKm(p, [lat, lon])));
      if (far <= km) found.push({ e: { type, id: n, lat, lon, tags }, km: far });
    }
  }
  return found.sort((a, b) => a.km - b.km).map((f) => f.e);
}
