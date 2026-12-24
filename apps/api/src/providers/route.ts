import { windingShare } from "@vahro/core/engine/geo";
import type { LatLng, Point, Route } from "@vahro/core/engine/types";
import { getJson, HOUR } from "./http";

/** Returns null when no road connects the two points. */
export async function roadRoute(a: Point, b: Point): Promise<Route | null> {
  const url = `https://router.project-osrm.org/route/v1/driving/${a.lng},${a.lat};${b.lng},${b.lat}?overview=full&geometries=geojson`;
  let data: { code: string; routes?: { distance: number; duration: number; geometry: { coordinates: [number, number][] } }[] };
  try {
    // The free server sometimes hangs; asking again usually works.
    data = await getJson<typeof data>(url, undefined, HOUR, 10_000).catch((e) => {
      if (String(e).includes("returned 400")) throw e;
      return getJson<typeof data>(url, undefined, HOUR, 15_000);
    });
  } catch (e) {
    if (String(e).includes("returned 400")) return null;
    throw e;
  }
  const r = data.routes?.[0];
  if (!r) return null;
  const all = r.geometry.coordinates.map(([lng, lat]): LatLng => [lat, lng]);
  const step = Math.max(1, Math.ceil(all.length / 1500));
  const coords = all.filter((_, i) => i % step === 0 || i === all.length - 1);
  return { distanceKm: r.distance / 1000, durationMin: r.duration / 60, coords, winding: windingShare(all) };
}

