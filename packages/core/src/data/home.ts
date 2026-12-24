/** Home page content shared by the website and the app. Every figure comes from our own data or a live forecast. */
import { rulesFor } from "./rules";
import { ADVENTURES } from "./adventures";
import { DESTINATIONS, findDestination, ZONE_MONTHS, type Destination } from "./destinations";
import { STATES } from "./states";

export const STATS: [string, string][] = [
  // STATES holds 28 states followed by the 8 union territories.
  ["28", "States"],
  [String(STATES.length - 28), "UTs"],
  [String(DESTINATIONS.length), "Guided destinations"],
  [String(ADVENTURES.length), "Adventure activities"],
  ["7", "Transport modes"],
];

export const PROMISES = ["Best time to visit", "Estimated budget", "Route with stops", "Hotels & food", "Fuel & EV stations", "Safety & weather alerts"];

export const TRENDING = ["Ooty", "Manali", "Goa", "Udaipur"];

export interface Now { max: number; min: number; rain: number }

const KEPT = "vahro.weather";
const HOUR = 3_600_000;
type Kept = Record<string, Now & { at: number }>;
/** Kept for an hour, and between pages in a browser: the free forecast service counts every place as a request. */
let kept: Kept | null = null;
let queue: Promise<unknown> = Promise.resolve();
const fresh = (n: string) => !!kept?.[n] && Date.now() - kept[n].at < HOUR;

/** Today's forecast for each named destination; missing entries mean the service did not answer. */
export function todayWeather(names: string[]): Promise<Record<string, Now>> {
  // One at a time, so two parts of a page do not ask for the same places twice.
  const answer = queue.then(async () => {
    if (!kept) {
      kept = {};
      try { kept = (JSON.parse(globalThis.localStorage?.getItem(KEPT) ?? "{}") as Kept) ?? {}; } catch { /* no storage here, or bad data */ }
    }
    const places = [...new Set(names.map((n) => findDestination(n)).filter((d): d is Destination => !!d))];
    const missing = places.filter((d) => !fresh(d.name));
    if (missing.length) {
      Object.assign(kept, await ask(missing));
      try { globalThis.localStorage?.setItem(KEPT, JSON.stringify(kept)); } catch { /* storage is blocked */ }
    }
    return Object.fromEntries(places.filter((d) => fresh(d.name)).map((d) => [d.name, kept![d.name]]));
  });
  queue = answer.catch(() => {});
  return answer;
}

async function ask(places: Destination[]): Promise<Kept> {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${places.map((d) => d.lat)}&longitude=${places.map((d) => d.lng)}`
    + "&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=Asia%2FKolkata&forecast_days=1";
  try {
    const res = await fetch(url);
    if (!res.ok) return {};
    const json = await res.json();
    const list = (Array.isArray(json) ? json : [json]) as { daily: { temperature_2m_max: number[]; temperature_2m_min: number[]; precipitation_probability_max: number[] } }[];
    return Object.fromEntries(list.map((w, i) => [places[i].name, {
      max: Math.round(w.daily.temperature_2m_max[0]), min: Math.round(w.daily.temperature_2m_min[0]), rain: w.daily.precipitation_probability_max[0], at: Date.now(),
    }]));
  } catch {
    return {};
  }
}

export type Level = "Suitable" | "Caution" | "Alert";
export interface Notice { level: Level; title: string; text: string }

/** Season rating plus the travel rules we hold for a destination in the month of `date` (YYYY-MM-DD). */
export function noticesFor(to: string, date: string, now?: Now): Notice[] {
  const d = findDestination(to);
  if (!d) return [];
  const month = Number(date.slice(5, 7)) || new Date().getMonth() + 1;
  const rating = ZONE_MONTHS[d.zone][month - 1];
  const season: Notice = {
    level: rating === "G" ? "Suitable" : rating === "A" ? "Alert" : "Caution",
    title: `${d.name} – ${rating === "G" ? "good time to visit" : rating === "A" ? "consider other dates" : "travel with caution"}`,
    text: now ? `Today ${now.min}–${now.max}°C · rain ${now.rain}%` : "Typical for the season",
  };
  const rules = rulesFor([[d.lat, d.lng]], d.state, month).map((r): Notice => ({
    level: "Caution",
    title: r.title,
    text: r.checked === "not verified" ? "Not verified. Confirm officially before travel." : "Confirm officially before travel.",
  }));
  return [season, ...rules];
}
