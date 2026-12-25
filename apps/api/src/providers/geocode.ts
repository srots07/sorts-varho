import type { LatLng, Point } from "@vahro/core/engine/types";
import { readCache, writeCache } from "./diskCache";
import { getJson, HOUR } from "./http";

interface Row { category: string; type: string; lat: string; lon: string; name: string; display_name: string; address?: { state?: string } }

/** Towns, areas and sights are places to travel to; a street or shop that shares the name is not. */
const isPlace = (r: Row) =>
  ["place", "boundary", "natural", "waterway", "tourism", "historic", "aeroway"].includes(r.category)
  || (r.category === "railway" && r.type === "station")
  || (r.category === "amenity" && r.type === "place_of_worship")
  || (r.category === "leisure" && ["park", "nature_reserve"].includes(r.type));

/** Name of the area around a position, such as "Indiranagar, Bengaluru". */
export async function nameOf([lat, lng]: LatLng): Promise<{ name: string; india: boolean }> {
  const r = await getJson<{ address?: Record<string, string> }>(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat.toFixed(3)}&lon=${lng.toFixed(3)}&zoom=14&accept-language=en`, undefined, 0, 8_000);
  const a = r.address ?? {}, town = a.city ?? a.town ?? a.county ?? a.state_district, area = a.suburb ?? a.neighbourhood ?? a.village;
  return { name: [...new Set([area, town].filter(Boolean))].join(", ") || "Your location", india: !a.country_code || a.country_code === "in" };
}

export async function geocode(query: string): Promise<Point | null> {
  const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=10&countrycodes=in&q=${encodeURIComponent(query)}`;
  const id = `place ${query.trim().toLowerCase()}`;
  const saved = await readCache<Point>(id, 90 * 24 * HOUR);
  if (saved) return saved;
  const rows = await getJson<Row[]>(url, undefined, 24 * HOUR);
  // A full address, such as "100 Feet Road, Indiranagar, Bengaluru", may also be a street or a building.
  const r = rows.find(isPlace) ?? (query.includes(",") ? rows[0] : undefined);
  if (!r) return null;
  const point = { name: r.name || r.display_name.split(",")[0], lat: Number(r.lat), lng: Number(r.lon), state: r.address?.state };
  await writeCache(id, point);
  return point;
}

