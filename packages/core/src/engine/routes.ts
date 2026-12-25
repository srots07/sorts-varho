/** Comparing roads between the same two towns. */
import { cumulativeKm, haversineKm } from "./geo";
import type { LatLng } from "./types";

/** A chosen road is kept as one point it must pass, written "lat,lng". */
const VIA = /^-?\d{1,2}\.\d{1,6},-?\d{1,3}\.\d{1,6}$/;
export function viaOf(text: unknown): LatLng | null {
  if (typeof text !== "string" || !VIA.test(text)) return null;
  const [lat, lng] = text.split(",").map(Number);
  return lat > 6 && lat < 37.5 && lng > 68 && lng < 97.5 ? [lat, lng] : null;
}
export const viaText = ([lat, lng]: LatLng) => `${lat.toFixed(5)},${lng.toFixed(5)}`;

/** Points no more than `gapKm` apart, so two drawings of one road can be compared. */
function dense(line: LatLng[], gapKm: number): LatLng[] {
  const out: LatLng[] = line.slice(0, 1);
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1], b = line[i], n = Math.max(1, Math.ceil(haversineKm(a, b) / gapKm));
    for (let k = 1; k <= n; k++) out.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]);
  }
  return out;
}

/** Quick answer to "is this point within `km` of the line?" */
export function nearLine(line: LatLng[], km: number): (p: LatLng) => boolean {
  const size = km / 90; // degrees; a little more than `km` in both directions anywhere in India
  const cells = new Map<string, LatLng[]>();
  const cell = (p: LatLng) => [Math.floor(p[0] / size), Math.floor(p[1] / size)];
  for (const p of dense(line, km / 2)) {
    const key = cell(p).join();
    const list = cells.get(key);
    if (list) list.push(p); else cells.set(key, [p]);
  }
  return (p) => {
    const [y, x] = cell(p);
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (cells.get(`${y + dy},${x + dx}`)?.some((q) => haversineKm(p, q) <= km)) return true;
    return false;
  };
}

/** How much of `line` (0 to 1) runs along `other`, and the middle of its longest stretch that does not. */
export function compareRoads(line: LatLng[], others: LatLng[][]): { shared: number; apart: LatLng | null } {
  const tests = others.map((o) => nearLine(o, 0.3)), points = dense(line, 0.5), cum = cumulativeKm(points);
  let same = 0, from = 0, best = 0, apart: LatLng | null = null;
  for (let i = 1; i < points.length; i++) {
    if (tests.some((near) => near(points[i]))) { same += cum[i] - cum[i - 1]; from = i; continue; }
    if (cum[i] - cum[from] > best) {
      best = cum[i] - cum[from];
      const half = cum[from] + best / 2;
      let k = from; while (cum[k] < half) k++;
      apart = points[k];
    }
  }
  return { shared: same / (cum[cum.length - 1] || 1), apart };
}

/**
 * A road through any chosen point often goes there and back along one side road. This gives the place where
 * the way in and the way out part, and how long that side road is. Passing there instead leaves it out.
 */
export function sideRoad(line: LatLng[], at: LatLng): { point: LatLng; km: number } {
  let split = 0, nearest = Infinity;
  line.forEach((p, i) => { const d = haversineKm(p, at); if (d < nearest) { nearest = d; split = i; } });
  const near = nearLine(line.slice(0, split + 1), 0.08);
  let last = split;
  for (let i = line.length - 1; i > split; i--) if (near(line[i])) { last = i; break; }
  const cum = cumulativeKm(line.slice(split, last + 1));
  return { point: line[last], km: cum[cum.length - 1] };
}

/** Areas to try on both sides of the straight line between two towns. */
export function areasBetween(a: LatLng, b: LatLng): LatLng[] {
  const squeeze = Math.cos((((a[0] + b[0]) / 2) * Math.PI) / 180), dy = b[0] - a[0], dx = (b[1] - a[1]) * squeeze;
  return [0.15, -0.15, 0.3, -0.3, 0.45, -0.45].map((k) => [(a[0] + b[0]) / 2 + dx * k, (a[1] + b[1]) / 2 - (dy * k) / squeeze]);
}
