/** Different roads between two towns. Every one is a real answer of the route server; nothing is drawn by us. */
import { haversineKm } from "@vahro/core/engine/geo";
import { areasBetween, compareRoads, sideRoad } from "@vahro/core/engine/routes";
import type { LatLng, Point, Route } from "@vahro/core/engine/types";
import { readCache, writeCache } from "./diskCache";
import { nameOf } from "./geocode";
import { HOUR } from "./http";
import { roadRoute, roadsBetween } from "./route";

/** `via`: null for the usual road. `middle` is on the part that the other roads do not use. */
export interface Option { via: LatLng | null; name: string; middle: LatLng; route: Route }

const MOST = 4, SHORTEST_TRIP = 20, TOO_ALIKE = 0.7, TOO_SLOW = 1.6;

/** `keep` is false when the trip starts where a visitor is now: that is never saved. */
export async function routeOptions(a: Point, b: Point, keep = true): Promise<Option[]> {
  const id = `options3 ${[a, b].map((p) => `${p.lat.toFixed(4)},${p.lng.toFixed(4)}`).join(" ")}`;
  const saved = await readCache<Option[]>(id, 30 * 24 * HOUR);
  if (saved) return saved;

  const [main, ...others] = await roadsBetween(a, b);
  if (!main) return [];
  const found: { via: LatLng | null; route: Route }[] = [{ via: null, route: main }];
  let complete = true;
  /** Asks for the road through a point and keeps it when it is a sensible road that really differs. */
  const consider = async (via: LatLng) => {
    const route = await roadRoute(a, b, keep, via);
    if (!route || route.durationMin > main.durationMin * TOO_SLOW || route.distanceKm > main.distanceKm * TOO_SLOW) return;
    if (sideRoad(route.fine ?? route.coords, via).km > 1) return;
    found.push({ via, route });
  };
  for (const o of others) {
    const { apart } = compareRoads(o.coords, [main.coords]);
    if (apart) await consider(nearestOn(o, apart)).catch(() => { complete = false; });
  }
  if (main.distanceKm >= SHORTEST_TRIP) {
    // Two at a time: quick enough for the visitor and light for the free server.
    const tries = areasBetween([a.lat, a.lng], [b.lat, b.lng]);
    for (let i = 0; i < tries.length; i += 2) {
      await Promise.all(tries.slice(i, i + 2).map(async (area) => {
        try {
          const rough = await roadRoute(a, b, false, area);
          if (!rough) return;
          const { point } = sideRoad(rough.fine ?? rough.coords, area);
          if (compareRoads([point, point], [main.coords]).shared === 0 && !near(point, main)) await consider(point);
        } catch { complete = false; }
      }));
    }
  }

  // The quickest first; one that mostly follows a road already in the list adds nothing.
  const list = found.slice(0, 1);
  for (const o of found.slice(1).sort((x, y) => x.route.durationMin - y.route.durationMin)) {
    if (list.length < MOST && compareRoads(o.route.coords, list.map((l) => l.route.coords)).shared <= TOO_ALIKE) list.push(o);
  }
  const out: Option[] = [];
  for (const o of list) {
    const middle = compareRoads(o.route.coords, list.filter((l) => l !== o).map((l) => l.route.coords)).apart ?? o.route.coords[o.route.coords.length >> 1];
    const { turns: _turns, fine: _fine, ...route } = o.route;
    out.push({ via: o.via, name: list.length > 1 ? await townAt(middle) : "", middle, route });
  }
  // An answer with gaps is shown but not saved, so the next visitor gets the full list.
  if (keep && complete) await writeCache(id, out);
  return out;
}

const near = (p: LatLng, r: Route) => (r.fine ?? r.coords).some((c) => haversineKm(p, c) < 0.3);
const nearestOn = (r: Route, p: LatLng) => (r.fine ?? r.coords).reduce((x, c) => (haversineKm(c, p) < haversineKm(x, p) ? c : x));
const townAt = async (p: LatLng) => {
  const { name } = await nameOf(p).catch(() => ({ name: "" }));
  return name === "Your location" ? "" : name.split(", ").pop()!.replace(/ (taluka?|tehsil|tahsil|mandal|district)$/i, "");
};
