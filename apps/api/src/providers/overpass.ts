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

/** Companies, housing and private homes that people put on the map as an "attraction". */
const NOT_A_SIGHT = /\b(ltd|limited|pvt|llp|industr(y|ies)|engineering|enterprises?|traders?|composites?|fib(er|re)s?|colony|society|apartments?|residency|chambers|chembers|bungalow no|mohalla|school|bowling|dlf)\b|khan house|bachchan|bacchan|\bmy (home|house)\b/i;
/** What kind of sight this is, or null when it is not one. */
export function sightKind(t: Record<string, string>): string | null {
  const name = t["name:en"] ?? t.name ?? "";
  if (!t.wikidata && !t.wikipedia && (NOT_A_SIGHT.test(name) || !/[a-z\u0900-\u0d7f]{3}/i.test(name))) return null;
  if (t.sight) return t.sight;
  if (/^(fort|monument|palace|ruins|castle|archaeological_site|tomb|monastery)$/.test(t.historic ?? "")) return t.historic.replace("_", " ");
  return /^(attraction|viewpoint|museum|zoo|theme_park|aquarium)$/.test(t.tourism ?? "") ? t.tourism.replace("_", " ") : null;
}
const isSight = (t: Record<string, string>) => !!sightKind(t);
/** Places with a Wikipedia or Wikidata link are more likely to be worth a visit. */
export const fame = (e: OsmElement) => (e.tags?.wikidata ? 2 : 0) + (e.tags?.wikipedia ? 1 : 0);

/** Sights for destinations that are not in our own table yet. Hours and fees stay unknown. */
export async function osmSights(at: Point): Promise<Place[]> {
  const q = `(nwr(around:15000,${at.lat},${at.lng})["tourism"~"^(attraction|viewpoint|museum|zoo)$"]["name"];nwr(around:15000,${at.lat},${at.lng})["historic"~"^(fort|monument|palace|ruins)$"]["name"];);out center 60;`;
  const els = hasOwnPlaces() ? ownPlaces([[at.lat, at.lng]], 15, isSight) : await overpass(q);
  return els.sort((a, b) => fame(b) - fame(a)).slice(0, 20).map((e) => ({
    name: e.tags!["name:en"] ?? e.tags!.name,
    lat: e.lat ?? e.center!.lat,
    lng: e.lon ?? e.center!.lon,
    kind: sightKind(e.tags!)!,
    minutes: 60,
  }));
}

