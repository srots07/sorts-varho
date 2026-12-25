import type { Place, Point } from "@vahro/core/engine/types";
import { readCache, writeCache } from "./diskCache";
import { getJson, HOUR, HttpError } from "./http";
import { hasOwnPlaces, ownPlaces } from "./ownPlaces";

export interface OsmElement { type: string; id: number; lat?: number; lon?: number; center?: { lat: number; lon: number }; tags?: Record<string, string> }

const SERVERS = [
  "https://overpass-api.de/api/interpreter",
  "https://overpass.private.coffee/api/interpreter",
  "https://overpass.kumi.systems/api/interpreter",
];
const FRESH = 7 * 24 * HOUR, KEEP = 60 * 24 * HOUR;
/** The free servers are often full. One that says so is left alone until this time. */
const restUntil = new Map<string, number>();

/** Gives up at `deadline` (a time in milliseconds), so a caller can try something else. */
export async function overpass(body: string, deadline = Date.now() + 25_000): Promise<OsmElement[]> {
  const saved = await readCache<OsmElement[]>(body, FRESH);
  if (saved) return saved;
  let last: unknown = new Error("All map data servers are busy");
  for (const url of SERVERS) {
    const left = Math.min(12_000, deadline - Date.now());
    if (left < 2_000) break;
    if ((restUntil.get(url) ?? 0) > Date.now()) continue;
    try {
      const data = await getJson<{ elements: OsmElement[]; remark?: string }>(url, {
        method: "POST", body: "data=" + encodeURIComponent(`[out:json][timeout:12];${body}`),
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
      }, 0, left);
      if (data.remark?.includes("error")) throw new Error(data.remark);
      await writeCache(body, data.elements);
      return data.elements;
    } catch (e) {
      last = e;
      restUntil.set(url, Date.now() + Math.max(60_000, e instanceof HttpError ? e.retryAfter : 0));
    }
  }
  // An older copy is better than nothing.
  const old = await readCache<OsmElement[]>(body, KEEP);
  if (old) return old;
  throw last;
}

/** Sights for destinations that are not in our own table yet. Hours and fees stay unknown. */
export async function osmSights(at: Point): Promise<Place[]> {
  const q = `(nwr(around:15000,${at.lat},${at.lng})["tourism"~"^(attraction|viewpoint|museum|zoo)$"]["name"];nwr(around:15000,${at.lat},${at.lng})["historic"~"^(fort|monument|palace|ruins)$"]["name"];);out center 60;`;
  const isSight = (t: Record<string, string>) => /^(attraction|viewpoint|museum|zoo)$/.test(t.tourism ?? "") || /^(fort|monument|palace|ruins)$/.test(t.historic ?? "");
  const els = hasOwnPlaces() ? ownPlaces([[at.lat, at.lng]], 15, isSight) : await overpass(q);
  // Entries with a Wikipedia or Wikidata link are more likely to be worth a visit.
  const score = (e: OsmElement) => (e.tags?.wikidata ? 2 : 0) + (e.tags?.wikipedia ? 1 : 0);
  return els.sort((a, b) => score(b) - score(a)).slice(0, 20).map((e) => ({
    name: e.tags!["name:en"] ?? e.tags!.name,
    lat: e.lat ?? e.center!.lat,
    lng: e.lon ?? e.center!.lon,
    kind: (e.tags!.tourism ?? e.tags!.historic ?? "sight").replace("_", " "),
    minutes: 60,
  }));
}

