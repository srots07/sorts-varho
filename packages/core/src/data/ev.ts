/** Connector and speed filters for EV chargers, the same on the website and in the app. */
import type { Poi } from "../api";

export const PLUGS = ["CCS2", "Type 2", "CHAdeMO"] as const;
export type Plug = (typeof PLUGS)[number];
/** [name, lowest kW, text] fastest first */
export const SPEEDS = [["Ultra-fast", 100, "100 kW or more"], ["Fast", 23, "23 to 99 kW"], ["Slow", 0, "up to 22 kW"]] as const;
export type Speed = (typeof SPEEDS)[number][0];
export interface EvFilter { plug: Plug | null; speed: Speed | null }
export const NO_FILTER: EvFilter = { plug: null, speed: null };

/** Reads the names used by Open Charge Map ("CCS (Type 2)") and by OpenStreetMap ("type2_combo"). */
export function plugOf(name: string): Plug | null {
  const n = name.toLowerCase();
  if (n.includes("chademo")) return "CHAdeMO";
  if (n.includes("type2_combo") || (n.includes("ccs") && !n.includes("type 1"))) return "CCS2";
  return /^type[ _]?2(\b|_cable)/.test(n) ? "Type 2" : null;
}
export const speedOf = (kw: number): Speed => SPEEDS.find(([, from]) => kw >= from)?.[0] ?? "Slow";

/** One connector must match both choices: a slow Type 2 beside a fast CCS2 is not a fast Type 2. */
const fits = (p: Poi, f: EvFilter) => (!f.plug && !f.speed)
  || !!p.plugs?.some((c) => (!f.plug || c.plug === f.plug) && (!f.speed || (c.kw !== undefined && speedOf(c.kw) === f.speed)));

/** `unknown`: chargers left out only because the map does not say what they have. */
export function filterChargers(list: Poi[], f: EvFilter): { list: Poi[]; unknown: number } {
  const shown = list.filter((p) => fits(p, f));
  const silent = (p: Poi) => !p.plugs?.length || (!!f.speed && p.plugs.every((c) => c.kw === undefined));
  return { list: shown, unknown: f.plug || f.speed ? list.filter((p) => !shown.includes(p) && silent(p)).length : 0 };
}
export const unknownText = (n: number) => `${n} more ${n === 1 ? "charger does" : "chargers do"} not list ${n === 1 ? "its" : "their"} connector or power. Check the network's app.`;
