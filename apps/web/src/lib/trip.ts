import { DEFAULTS, nextWeek } from "@vahro/core/data/tripForm";
import type { Tab } from "@vahro/core/data/tripView";
import type { TripInput } from "@vahro/core/engine/types";

const NUMBERS = ["days", "men", "women", "children", "seniors", "mileage", "tank", "fuelPrice", "budget"];

/** The trip page keeps the whole trip in its address, so any trip can be shared or bookmarked. */
export const tripUrl = (input: TripInput, tab?: Tab, find?: string) =>
  `/trip?${new URLSearchParams({ ...Object.fromEntries(Object.entries(input).map(([k, v]) => [k, String(v)])), ...(tab && { tab }), ...(find && { find }) })}`;

export function tripFromQuery(query: string): TripInput | null {
  const q = new URLSearchParams(query);
  if (!q.get("from") || !q.get("to")) return null;
  const out: Record<string, unknown> = { ...DEFAULTS, startDate: nextWeek() };
  for (const k of Object.keys(DEFAULTS)) if (q.get(k)) out[k] = NUMBERS.includes(k) ? Number(q.get(k)) : q.get(k);
  return out as unknown as TripInput;
}
