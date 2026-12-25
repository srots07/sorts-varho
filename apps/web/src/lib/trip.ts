import { VEHICLE } from "@vahro/core/data/vehicles";
import { airOf } from "@vahro/core/engine/flight";
import { viaOf } from "@vahro/core/engine/routes";
import { isDate } from "@vahro/core/validate";
import { DEFAULTS, MODE_NAMES, nextWeek } from "@vahro/core/data/tripForm";
import type { Tab } from "@vahro/core/data/tripView";
import type { TripInput } from "@vahro/core/engine/types";

const NUMBERS = ["days", "men", "women", "children", "seniors", "mileage", "tank", "fuelPrice", "budget"];

/** The trip page keeps the whole trip in its address, so any trip can be shared or bookmarked. */
export const tripUrl = (input: TripInput, tab?: Tab, find?: string) =>
  `/trip?${new URLSearchParams({ ...Object.fromEntries(Object.entries(input).filter(([, v]) => v !== undefined).map(([k, v]) => [k, String(v)])), ...(tab && { tab }), ...(find && { find }) })}`;

export function tripFromQuery(query: string): TripInput | null {
  const q = new URLSearchParams(query);
  if (!q.get("from") || !q.get("to")) return null;
  const out: Record<string, unknown> = { ...DEFAULTS, startDate: nextWeek() };
  for (const k of Object.keys(DEFAULTS)) if (q.get(k)) out[k] = NUMBERS.includes(k) ? Number(q.get(k)) : q.get(k);
  // A mistyped or cut-off link still opens: anything unusable gets its usual value.
  const trip = out as unknown as TripInput;
  for (const k of NUMBERS) if (!Number.isFinite(out[k])) out[k] = DEFAULTS[k as keyof TripInput];
  if (!isDate(trip.startDate)) trip.startDate = nextWeek();
  if (!(trip.mode in MODE_NAMES)) trip.mode = DEFAULTS.mode;
  if (!(trip.fuel in VEHICLE)) trip.fuel = DEFAULTS.fuel;
  const via = q.get("via");
  if (via && viaOf(via)) trip.via = via;
  const air = airOf(q.get("air"));
  if (air) trip.air = air.join("-");
  return trip;
}
