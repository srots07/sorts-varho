import type { Point } from "@vahro/core/engine/types";
import { getJson, HOUR } from "./http";

export async function geocode(query: string): Promise<Point | null> {
  const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=1&countrycodes=in&q=${encodeURIComponent(query)}`;
  const rows = await getJson<{ lat: string; lon: string; name: string; display_name: string; address?: { state?: string; "ISO3166-2-lvl4"?: string } }[]>(url, undefined, 24 * HOUR);
  const r = rows[0];
  if (!r) return null;
  return { name: r.name || r.display_name.split(",")[0], lat: Number(r.lat), lng: Number(r.lon), state: r.address?.state };
}

