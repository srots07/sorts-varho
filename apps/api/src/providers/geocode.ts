import type { LatLng, Point } from "@vahro/core/engine/types";
import { readCache, writeCache } from "./diskCache";
import { getJson, HOUR } from "./http";
import { findTown, townNear } from "./ownTowns";

interface Row { category: string; type: string; lat: string; lon: string; name: string; display_name: string; address?: { state?: string } }

/** Towns, areas and sights are places to travel to; a street or shop that shares the name is not. */
const isPlace = (r: Pick<Row, "category" | "type">) =>
  ["place", "boundary", "natural", "waterway", "tourism", "historic", "aeroway"].includes(r.category)
  || (r.category === "railway" && r.type === "station")
  || (r.category === "amenity" && r.type === "place_of_worship")
  || (r.category === "leisure" && ["park", "nature_reserve"].includes(r.type));

/** The same map data from another free service, for when the first one is down. */
interface Found { properties: { osm_key: string; osm_value: string; name?: string; countrycode?: string; state?: string; city?: string; district?: string; county?: string }; geometry: { coordinates: [number, number] } }
const backup = async (path: string, ttl: number) => (await getJson<{ features: Found[] }>(`https://photon.komoot.io/${path}`, undefined, ttl, 8_000)).features;

async function backupSearch(query: string): Promise<Point | null> {
  const rows = (await backup(`api?limit=10&lang=en&bbox=68,6,97.5,37.5&q=${encodeURIComponent(query)}`, 24 * HOUR))
    // This service guesses when it does not know a name, so the beginning has to fit.
    .filter(({ properties: p }) => p.countrycode === "IN" && p.name && (query.includes(",") || p.name.slice(0, 2).toLowerCase() === query.trim().slice(0, 2).toLowerCase()));
  const kind = (r: Found) => ({ category: r.properties.osm_key, type: r.properties.osm_value });
  const r = rows.find((x) => x.properties.osm_key === "place") ?? rows.find((x) => isPlace(kind(x))) ?? (query.includes(",") ? rows[0] : undefined);
  return r ? { name: r.properties.name!, lat: r.geometry.coordinates[1], lng: r.geometry.coordinates[0], state: r.properties.state } : null;
}

/** Name of the area around a position, such as "Indiranagar, Bengaluru". */
export async function nameOf(at: LatLng): Promise<{ name: string; india: boolean }> {
  try { return await nominatimName(at); } catch (e) {
    console.error(`Place names: ${e}`);
    const p = (await backup(`reverse?lat=${at[0].toFixed(3)}&lon=${at[1].toFixed(3)}&lang=en&limit=1`, 0).catch(() => []))[0]?.properties;
    if (!p) return { name: townNear(at) ?? "Your location", india: true };
    const town = p.city ?? p.county, area = p.district ?? (p.osm_key === "place" ? p.name : undefined);
    return { name: [...new Set([area, town].filter(Boolean))].join(", ") || "Your location", india: !p.countrycode || p.countrycode === "IN" };
  }
}

async function nominatimName([lat, lng]: LatLng): Promise<{ name: string; india: boolean }> {
  const r = await getJson<{ address?: Record<string, string> }>(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat.toFixed(3)}&lon=${lng.toFixed(3)}&zoom=14&accept-language=en`, undefined, 0, 8_000);
  const a = r.address ?? {}, town = a.city ?? a.town ?? a.county ?? a.state_district, area = a.suburb ?? a.neighbourhood ?? a.village;
  return { name: [...new Set([area, town].filter(Boolean))].join(", ") || "Your location", india: !a.country_code || a.country_code === "in" };
}

export async function geocode(query: string): Promise<Point | null> {
  const own = findTown(query);
  if (own?.sure) return own.point;
  const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=10&countrycodes=in&q=${encodeURIComponent(query)}`;
  const id = `place ${query.trim().toLowerCase()}`;
  const saved = await readCache<Point>(id, 90 * 24 * HOUR);
  if (saved) return saved;
  let rows: Row[];
  try { rows = await getJson<Row[]>(url, undefined, 24 * HOUR, 10_000); } catch (e) {
    console.error(`Place search: ${e}`);
    // Not saved, so the better search is asked again next time.
    if (own) return own.point;
    return backupSearch(query);
  }
  // A full address, such as "100 Feet Road, Indiranagar, Bengaluru", may also be a street or a building.
  const r = rows.find(isPlace) ?? (query.includes(",") ? rows[0] : undefined);
  if (!r) return own?.point ?? null;
  const point = { name: r.name || r.display_name.split(",")[0], lat: Number(r.lat), lng: Number(r.lon), state: r.address?.state };
  await writeCache(id, point);
  return point;
}

