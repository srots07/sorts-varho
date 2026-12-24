import type { LatLng } from "./types";

export function haversineKm(a: LatLng, b: LatLng): number {
  const r = Math.PI / 180;
  const dLat = (b[0] - a[0]) * r;
  const dLng = (b[1] - a[1]) * r;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dLng / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}

export function cumulativeKm(coords: LatLng[]): number[] {
  const out = [0];
  for (let i = 1; i < coords.length; i++) out.push(out[i - 1] + haversineKm(coords[i - 1], coords[i]));
  return out;
}

/** Point at a distance along the line. `total` rescales to the router's road distance. */
export function pointAtKm(coords: LatLng[], km: number, total?: number): LatLng {
  const cum = cumulativeKm(coords);
  const len = cum[cum.length - 1];
  const target = total ? (km / total) * len : km;
  for (let i = 1; i < coords.length; i++) {
    if (cum[i] >= target) {
      const t = (target - cum[i - 1]) / (cum[i] - cum[i - 1] || 1);
      return [
        coords[i - 1][0] + t * (coords[i][0] - coords[i - 1][0]),
        coords[i - 1][1] + t * (coords[i][1] - coords[i - 1][1]),
      ];
    }
  }
  return coords[coords.length - 1];
}

/**
 * Share of a road (0 to 1) that winds: every stretch of about 1 km that gets you
 * less than 850 m closer. Needs the router's full line, not a thinned one.
 */
export function windingShare(coords: LatLng[]): number {
  let winding = 0, total = 0, from = 0, acc = 0;
  for (let i = 1; i < coords.length; i++) {
    acc += haversineKm(coords[i - 1], coords[i]);
    if (acc < 1) continue;
    if (haversineKm(coords[from], coords[i]) / acc < 0.85) winding += acc;
    total += acc;
    from = i;
    acc = 0;
  }
  return total ? winding / total : 0;
}

/** Evenly spaced points, used to keep map queries small. */
export function sampleLine(coords: LatLng[], everyKm: number, maxPoints = 120): LatLng[] {
  const cum = cumulativeKm(coords);
  const len = cum[cum.length - 1];
  const step = Math.max(everyKm, len / (maxPoints - 1));
  const out: LatLng[] = [coords[0]];
  let next = step;
  for (let i = 1; i < coords.length; i++) {
    while (cum[i] >= next && next < len) {
      out.push(pointAtKm(coords, next));
      next += step;
    }
  }
  out.push(coords[coords.length - 1]);
  return out;
}

/** First and last road-km where the line is inside a circle, or null. */
export function kmRangeInArea(
  coords: LatLng[], total: number, area: { lat: number; lng: number; radiusKm: number },
): [number, number] | null {
  const pts = sampleLine(coords, 3, 600);
  let first = -1, last = -1;
  pts.forEach((p, i) => {
    if (haversineKm(p, [area.lat, area.lng]) <= area.radiusKm) {
      if (first < 0) first = i;
      last = i;
    }
  });
  if (first < 0) return null;
  const n = pts.length - 1 || 1;
  return [(first / n) * total, (last / n) * total];
}
