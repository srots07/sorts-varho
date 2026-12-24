/** Backup place search (Photon, OpenStreetMap data). It returns at most 50 places a call, nearest first. */
import type { LatLng } from "@vahro/core/engine/types";
import { getJson, HOUR } from "./http";
import type { OsmElement } from "./overpass";

export interface Search { at: LatLng; km: number; tags: string[] }
interface Reply { features: { properties: { osm_type: string; osm_id: number; osm_key: string; osm_value: string; name?: string }; geometry: { coordinates: [number, number] } }[] }
const TYPE: Record<string, string> = { N: "node", W: "way", R: "relation" };

async function search({ at, km, tags }: Search, timeout: number): Promise<OsmElement[]> {
  const q = new URLSearchParams({ lat: at[0].toFixed(3), lon: at[1].toFixed(3), radius: String(km), limit: "50" });
  for (const t of tags) q.append("osm_tag", t);
  const data = await getJson<Reply>(`https://photon.komoot.io/reverse?${q}`, undefined, 6 * HOUR, timeout);
  return data.features.map(({ properties: p, geometry: g }) => ({
    type: TYPE[p.osm_type] ?? p.osm_type, id: p.osm_id, lat: g.coordinates[1], lon: g.coordinates[0],
    tags: { [p.osm_key]: p.osm_value, ...(p.name && { name: p.name }) },
  }));
}

/** Set after two failures in a row, so a silent server does not keep people waiting. */
let misses = 0;
let restUntil = 0;

/** Two at a time, because Photon turns away bursts. Stops at `deadline`; throws only if every search failed. */
export async function photon(searches: Search[], deadline = Date.now() + 15_000): Promise<OsmElement[]> {
  const queue = [...searches];
  const found: OsmElement[] = [];
  let ok = 0;
  let last: unknown = new Error("The backup place search is too slow");
  await Promise.all([0, 1].map(async () => {
    for (let s = queue.shift(); s; s = queue.shift()) {
      const left = Math.min(6_000, deadline - Date.now());
      if (left < 500 || Date.now() < restUntil) break;
      try { found.push(...(await search(s, left))); ok++; misses = 0; } catch (e) {
        last = e;
        if (++misses >= 2) { misses = 0; restUntil = Date.now() + 60_000; }
      }
    }
  }));
  if (!ok && searches.length) throw last;
  return found;
}
