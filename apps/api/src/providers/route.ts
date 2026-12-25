import { windingShare } from "@vahro/core/engine/geo";
import { mainRoads, type Step, turnsOf } from "@vahro/core/engine/turns";
import type { Boat, LatLng, Point, Route } from "@vahro/core/engine/types";
import { toBoat } from "./boats";
import { readCache, writeCache } from "./diskCache";
import { getJson, HOUR, HttpError } from "./http";

interface Answer { distance: number; duration: number; geometry: { coordinates: [number, number][] }; legs?: { steps?: Step[] }[] }
interface Reply { code: string; routes?: Answer[] }
/** The same program and map at two free addresses. They are run by the same volunteers, so both can be down together. */
const SERVERS = ["https://router.project-osrm.org/route/v1/driving/", "https://routing.openstreetmap.de/routed-car/route/v1/driving/"];
const FRESH = 30 * 24 * HOUR, KEEP = 365 * 24 * HOUR;

/**
 * Returns null when no road connects the two points. `keep` is false when a point is where a visitor is now: that is never saved.
 * `via` is a point the road must pass; `heading` is the direction of travel there, so that the right side of a divided road is used.
 */
export async function roadRoute(a: Point, b: Point, keep = true, via?: LatLng | null, heading?: number): Promise<Route | null> {
  const ends = [`${a.lng.toFixed(4)},${a.lat.toFixed(4)}`, `${b.lng.toFixed(4)},${b.lat.toFixed(4)}`];
  const query = `${(via ? [ends[0], `${via[1].toFixed(5)},${via[0].toFixed(5)}`, ends[1]] : ends).join(";")}?overview=full&geometries=geojson&steps=true`
    + (via ? `&waypoints=0;2${heading === undefined ? "" : `&bearings=;${Math.round(heading) % 360},60;`}` : "");
  const id = `route3 ${query}`;
  const saved = await readCache<Route>(id, FRESH);
  if (saved) return saved;
  let last: unknown;
  for (const server of SERVERS) {
    try {
      const answer = (await getJson<Reply>(server + query, undefined, 0, 15_000)).routes?.[0];
      const route = answer ? toRoute(answer) : null;
      if (route && keep) await writeCache(id, route);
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

/** The usual road first, then any others the server itself suggests. Not saved here. */
export async function roadsBetween(a: Point, b: Point): Promise<Route[]> {
  const query = `${a.lng.toFixed(4)},${a.lat.toFixed(4)};${b.lng.toFixed(4)},${b.lat.toFixed(4)}?overview=full&geometries=geojson&steps=true&alternatives=3`;
  let last: unknown;
  for (const server of SERVERS) {
    try { return ((await getJson<Reply>(server + query, undefined, 0, 15_000)).routes ?? []).map(toRoute); } catch (e) {
      if (e instanceof HttpError && e.status === 400) return [];
      last = e;
    }
  }
  throw last;
}

/** Crossings shorter than this are treated as road. */
const SHORT_BOAT = 0.3;
const thinned = (line: LatLng[], most: number) => { const step = Math.max(1, Math.ceil(line.length / most)); return line.filter((_, i) => i % step === 0 || i === line.length - 1); };

/** The route server knows boat lines that take cars. This tells them from the road. */
function overWater(steps: Step[]) {
  const parts: LatLng[][] = [], boats: Boat[] = [];
  let km = 0, seaMin = 0, was = "";
  for (let i = 0; i < steps.length; ) {
    const sea = steps[i].mode === "ferry", group: Step[] = [];
    while (i < steps.length && (steps[i].mode === "ferry") === sea) group.push(steps[i++]);
    const line = group.flatMap((s) => s.geometry?.coordinates ?? []).map(([lng, lat]): LatLng => [lat, lng]);
    const length = group.reduce((s, x) => s + x.distance, 0) / 1000;
    if (sea && length >= SHORT_BOAT) {
      const minutes = group.reduce((s, x) => s + (x.duration ?? 0), 0) / 60;
      seaMin += minutes;
      // Without a time on the map the server counts 5 km an hour, which is no real boat.
      boats.push(toBoat(group.find((s) => s.name)?.name ?? "", thinned(line, 300), length, length / (minutes / 60) > 7 ? minutes : undefined, km));
      was = "sea";
    } else {
      if (was === "road") parts[parts.length - 1].push(...line); else parts.push(line);
      was = "road";
    }
    km += length;
  }
  return { parts: parts.filter((p) => p.length > 1), boats, seaMin };
}

function toRoute(r: Answer): Route {
  const all = r.geometry.coordinates.map(([lng, lat]): LatLng => [lat, lng]);
  const thin = (most: number) => { const step = Math.max(1, Math.ceil(all.length / most)); return all.filter((_, i) => i % step === 0 || i === all.length - 1); };
  const steps = r.legs?.flatMap((l) => l.steps ?? []) ?? [];
  const { parts, boats, seaMin } = overWater(steps);
  const road = boats.length ? { boats, parts: parts.map((p) => thinned(p, 1500)) } : {};
  return { ...road, distanceKm: r.distance / 1000, durationMin: r.duration / 60 - seaMin, coords: thin(1500), fine: thin(8000), winding: windingShare(all), turns: turnsOf(steps), roads: mainRoads(steps) };
}

