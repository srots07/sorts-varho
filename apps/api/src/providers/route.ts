import { windingShare } from "@vahro/core/engine/geo";
import type { LatLng, Point, Route } from "@vahro/core/engine/types";
import { readCache, writeCache } from "./diskCache";
import { getJson, HOUR, HttpError } from "./http";

interface Reply { code: string; routes?: { distance: number; duration: number; geometry: { coordinates: [number, number][] } }[] }
/** The same program and map at two free addresses. They are run by the same volunteers, so both can be down together. */
const SERVERS = ["https://router.project-osrm.org/route/v1/driving/", "https://routing.openstreetmap.de/routed-car/route/v1/driving/"];
const FRESH = 30 * 24 * HOUR, KEEP = 365 * 24 * HOUR;

/** Returns null when no road connects the two points. */
export async function roadRoute(a: Point, b: Point): Promise<Route | null> {
  const query = `${a.lng.toFixed(4)},${a.lat.toFixed(4)};${b.lng.toFixed(4)},${b.lat.toFixed(4)}?overview=full&geometries=geojson`;
  const id = `route ${query}`;
  const saved = await readCache<Route>(id, FRESH);
  if (saved) return saved;
  let last: unknown;
  for (const server of SERVERS) {
    try {
      const route = toRoute(await getJson<Reply>(server + query, undefined, 0, 10_000));
      if (route) await writeCache(id, route);
      return route;
    } catch (e) {
      if (e instanceof HttpError && e.status === 400) return null;
      console.error(`Route server: ${e}`);
      last = e;
    }
  }
  // Roads change slowly, so an older answer is better than none.
  const old = await readCache<Route>(id, KEEP);
  if (old) return old;
  throw last;
}

function toRoute(data: Reply): Route | null {
  const r = data.routes?.[0];
  if (!r) return null;
  const all = r.geometry.coordinates.map(([lng, lat]): LatLng => [lat, lng]);
  const step = Math.max(1, Math.ceil(all.length / 1500));
  const coords = all.filter((_, i) => i % step === 0 || i === all.length - 1);
  return { distanceKm: r.distance / 1000, durationMin: r.duration / 60, coords, winding: windingShare(all) };
}

