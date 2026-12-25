/** District warnings of the India Meteorological Department, for today and the next four days. */
import type { DistrictWarnings } from "@vahro/core/api";
import type { Point } from "@vahro/core/engine/types";
import { getJson, HOUR } from "./http";
import { key } from "./keys";

const CODES: Record<string, string> = {
  2: "Heavy rain", 3: "Heavy snow", 4: "Thunderstorm, lightning or squall", 5: "Hailstorm", 6: "Dust storm", 7: "Dust-raising winds",
  8: "Strong surface winds", 9: "Heat wave", 10: "Hot day", 11: "Warm night", 12: "Cold wave", 13: "Cold day", 14: "Ground frost", 15: "Fog",
  16: "Very heavy rain", 17: "Extremely heavy rain",
};
const COLOURS: Record<string, "red" | "orange" | "yellow"> = { 1: "red", 2: "orange", 3: "yellow" };
type Row = Record<string, string | number | null>;

const plain = (name: string) => name.toLowerCase().replace(/\b(the|district)\b/g, "").replace(/[^a-z]/g, "");
/** Reads 2026-12-25 and 25-12-2026; anything else is refused, because a wrong day is worse than no warning. */
const issued = (text: string) => {
  const iso = /^(\d{4})-(\d\d)-(\d\d)/.exec(text), local = /^(\d\d)[-/](\d\d)[-/](\d{4})/.exec(text);
  return iso ? `${iso[1]}-${iso[2]}-${iso[3]}` : local ? `${local[3]}-${local[2]}-${local[1]}` : null;
};
const addDays = (date: string, n: number) => new Date(Date.parse(date) + n * 24 * HOUR).toISOString().slice(0, 10);

/** null: not connected, or the district is not certain. An empty list: IMD has no warning for these days. */
export async function districtWarnings(at: Point, start: string, end: string): Promise<DistrictWarnings | null> {
  const k = key("IMD_API_KEY");
  const today = addDays(new Date(Date.now() + 5.5 * HOUR).toISOString().slice(0, 10), 0);
  if (!k || start > addDays(today, 4) || end < today) return null;
  try {
    const place = await getJson<{ address?: Record<string, string> }>(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=8&accept-language=en&lat=${at.lat}&lon=${at.lng}`, undefined, 24 * HOUR, 7_000);
    const district = place.address?.state_district ?? place.address?.county;
    if (!district) return null;
    // IMD's public pages do not say how the key is sent. Its account pages do; set IMD_API_HEADER if it is not this one.
    const header = process.env.IMD_API_HEADER?.trim() || "X-API-KEY";
    const reply = await getJson<Row[] | { data?: Row[] }>("https://api.imd.gov.in/api/v1/districtwarning", {
      headers: { [header]: header.toLowerCase() === "authorization" ? `Bearer ${k}` : k },
    }, HOUR / 2, 8_000);
    const rows = (Array.isArray(reply) ? reply : reply.data ?? []).filter((r) => plain(String(r.District ?? "")) === plain(district));
    // Some states have a district of the same name; then it is not certain which one is meant.
    const date = rows.length === 1 ? issued(String(rows[0].Date)) : null;
    if (!date) return null;
    const days = [1, 2, 3, 4, 5].flatMap((n) => {
      const on = addDays(date, n - 1), colour = COLOURS[String(rows[0][`Day${n}_Color`])];
      const text = String(rows[0][`Day_${n}`] ?? "").split(",").map((c) => CODES[c.trim()]).filter(Boolean).join(", ");
      return on >= start && on <= end && on >= today && text ? [{ date: on, colour: colour ?? "yellow", text }] : [];
    });
    return { district, days };
  } catch (e) {
    console.error(`IMD warnings: ${e}`);
    return null;
  }
}
