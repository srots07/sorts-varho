import type { Point } from "@vahro/core/engine/types";
import { readCache, writeCache } from "./diskCache";
import { getJson, HOUR } from "./http";

interface Row { category: string; type: string; lat: string; lon: string; name: string; display_name: string; address?: { state?: string } }

/** Towns, areas and sights are places to travel to; a street or shop that shares the name is not. */
const isPlace = (r: Row) =>
  ["place", "boundary", "natural", "waterway", "tourism", "historic", "aeroway"].includes(r.category)
  || (r.category === "railway" && r.type === "station")
  || (r.category === "amenity" && r.type === "place_of_worship")
  || (r.category === "leisure" && ["park", "nature_reserve"].includes(r.type));

export async function geocode(query: string): Promise<Point | null> {
  const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=10&countrycodes=in&q=${encodeURIComponent(query)}`;
  const id = `place ${query.trim().toLowerCase()}`;
  const saved = await readCache<Point>(id, 90 * 24 * HOUR);
  if (saved) return saved;
  const rows = await getJson<Row[]>(url, undefined, 24 * HOUR);
  const r = rows.find(isPlace);
  if (!r) return null;
  const point = { name: r.name || r.display_name.split(",")[0], lat: Number(r.lat), lng: Number(r.lon), state: r.address?.state };
  await writeCache(id, point);
  return point;
}

