/** How a planned trip is shown: names, icons, colours and texts, the same on the website and in the app. */
import type { DistrictWarnings, Poi, PoiKind, TripData } from "../api";
import { haversineKm } from "../engine/geo";
import type { Item, ItemType } from "../engine/types";

/** Parts of a trip that a link or a button can open. */
export type Tab = "Day plan" | "Map" | "Budget" | "Sights" | "Stay & food" | "Fuel & EV" | "Transport" | "Safety" | "Adventure";

export type MapKind = PoiKind | "sight";
/** [kind, label, colour, icon], most useful first: when markers would overlap, the earlier kind wins. */
export const KINDS: [MapKind, string, string, string][] = [
  ["sight", "Sights", "#0f7a55", "M4 8h3l2-3h6l2 3h3v11H4z M12 16a3.200 3.200 0 1 0 0-6.400 3.200 3.200 0 0 0 0 6.400z"],
  ["fuel", "Fuel", "#e8710a", "M5 21V5a2 2 0 0 1 2-2h5a2 2 0 0 1 2 2v16 M3 21h13 M7 8h5 M14 11h2a2 2 0 0 1 2 2v3a1.500 1.500 0 0 0 3 0V9l-3-3"],
  ["ev", "EV Charging", "#1877f2", "M13 2L5 14h6l-1 8 8-12h-6z"],
  ["food", "Food", "#dc2626", "M7 3v18 M4 3v5a3 3 0 0 0 6 0V3 M17 21V3c-2.500 1-3.500 4-3.500 8H17"],
  ["hotel", "Stays", "#8e24aa", "M3 19V6 M3 15h18v4 M21 15v-3a3 3 0 0 0-3-3h-7v6"],
  ["hospital", "Hospitals", "#c62828", "M12 5v14 M5 12h14"],
  ["police", "Police", "#3949ab", "M12 3l8 3v5c0 5-3.500 8.500-8 10-4.500-1.500-8-5-8-10V6z"],
  ["toilet", "Toilets", "#00838f", "M8 6a1.500 1.500 0 1 0 0-3 1.500 1.500 0 0 0 0 3z M16 6a1.500 1.500 0 1 0 0-3 1.500 1.500 0 0 0 0 3z M6 9h4v6H9v6H7v-6H6z M16 9l3 7h-6z M16 16v5 M12 3v18"],
];

export const pathOf = (kind: MapKind) => KINDS.find((k) => k[0] === kind)![3];
const CAR = "M4 17v-5l2-5h12l2 5v5z M4 12h16 M7 20v-3 M17 20v-3";
const BED = pathOf("hotel");
const CUP = "M5 8h11v6a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4z M16 10h2a2 2 0 0 1 0 4h-2 M8 5V3 M12 5V3 M4 21h13";
const CLOCK = "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z M12 7v5l3 2";
/** Icon and colour of each kind of stop. */
export const LOOK: Record<ItemType, [string, string]> = {
  depart: [CAR, "#0f7a55"], drive: [CAR, "#0f7a55"], arrive: ["M12 21s-6-5.500-6-11a6 6 0 0 1 12 0c0 5.500-6 11-6 11z", "#dc2626"],
  breakfast: [CUP, "#16a34a"], tea: [CUP, "#b45309"], lunch: [pathOf("food"), "#dc2626"], dinner: [pathOf("food"), "#dc2626"],
  fuel: [pathOf("fuel"), "#e8710a"], charge: [pathOf("ev"), "#1877f2"], sight: [pathOf("sight"), "#0f7a55"],
  checkin: [BED, "#8e24aa"], halt: [BED, "#8e24aa"], rest: [BED, "#8e24aa"], wait: [CLOCK, "#b45309"],
};
const NEEDS: Partial<Record<ItemType, PoiKind>> = { breakfast: "food", lunch: "food", tea: "food", dinner: "food", fuel: "fuel", charge: "ev" };

/** Closest listed place to a stop, so the plan names a real option. */
export function nearestPlace(item: Item, pois: Poi[]): { place: Poi; km: number } | null {
  const kind = NEEDS[item.type];
  if (!kind || !item.point) return null;
  let place: Poi | undefined, km = 8;
  for (const p of pois) {
    if (p.kind !== kind) continue;
    const d = haversineKm(item.point, [p.lat, p.lng]);
    if (d < km) { place = p; km = d; }
  }
  return place ? { place, km } : null;
}

export const MONTHS = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ");
const DAYS = "Sun Mon Tue Wed Thu Fri Sat".split(" ");
/** Dates are written here, not by the phone or browser, so they look the same everywhere. */
export const shortDay = (date: string) => `${Number(date.slice(8, 10))} ${MONTHS[Number(date.slice(5, 7)) - 1]}`;
export const fullDate = (date: string) => (date ? `${shortDay(date)} ${date.slice(0, 4)}` : "");
export const weekday = (date: string) => DAYS[new Date(date).getUTCDay()];
export const rupees = (n: number) => "₹" + Math.round(n).toLocaleString("en-IN");
export const time12 = (minutes: number) => {
  const m = ((Math.round(minutes) % 1440) + 1440) % 1440;
  const h = Math.floor(m / 60);
  return `${String(h % 12 || 12).padStart(2, "0")}:${String(m % 60).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
};

export const mapsLink = (lat: number, lng: number) => `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
export const searchLink = (what: string) => `https://www.google.com/search?q=${encodeURIComponent(what)}`;

/** Where to see real room prices, with the first stay's dates and the travellers filled in where the site allows it. */
export function stayLinks(data: TripData): { name: string; url: string }[] {
  const { schedule } = data.plans[1];
  const { men, women, seniors, children } = data.input;
  const first = (schedule.find((d) => d.items.some((i) => i.type === "checkin")) ?? schedule[0]).date;
  const last = schedule[schedule.length - 1].date;
  const out = last > first ? last : new Date(Date.parse(first) + 86_400_000).toISOString().slice(0, 10);
  const q = new URLSearchParams({ ss: `${data.to.name}, India`, checkin: first, checkout: out, group_adults: String(Math.max(1, men + women + seniors)), group_children: String(children), no_rooms: "1" });
  return [
    { name: "Booking.com", url: `https://www.booking.com/searchresults.html?${q}` },
    { name: "Agoda", url: "https://www.agoda.com/" },
    { name: "MakeMyTrip", url: "https://www.makemytrip.com/hotels/" },
  ];
}

/** The government's own list of public chargers. It has no public API, so we link to it. */
export const EV_YATRA = { name: "EV Yatra (BEE, Government of India)", url: "https://evyatra.beeindia.gov.in" };
export const IMD_SITE = "https://mausam.imd.gov.in";
/** One line for each day with a warning, or a clear "none". */
export const warningLines = (w: DistrictWarnings) => (w.days.length
  ? w.days.map((d) => `${shortDay(d.date)}: ${d.text} (${d.colour} alert)`) : [`IMD has no warning for ${w.district} on your dates.`]);

/** Season rating: [words, tone] */
export const RATING: Record<string, [string, "ok" | "warn" | "bad"]> = { G: ["Good Time to Visit", "ok"], C: ["Travel With Caution", "warn"], A: ["Consider Other Dates", "bad"] };

export const EMERGENCY: [string, string][] = [["112", "Emergency"], ["108", "Ambulance"], ["1033", "National highway help"]];
export const CHECKLIST = [
  "Share this plan and your live location with someone at home.",
  "Check tyres, brakes, lights, spare wheel, licence, RC, insurance and PUC.",
  "Take a break every 2 hours. Do not drive when sleepy.",
  "Download offline maps. Hills and forests have weak signal.",
];

/** The Transport menu; the planner shows the same four as cards. */
export const TRANSPORT: { label: string; note: string; tab?: Tab; href?: string; colour: string; icon: string }[] = [
  { label: "Transport for this trip", note: "Best travel options for your selected route", tab: "Transport", colour: "#0a6b45", icon: "M4 17v-5l2-5h12l2 5v5z M4 12h16 M6 17v2.500 M18 17v2.500 M7.500 14.500h.010 M16.500 14.500h.010" },
  { label: "Fuel and EV stations", note: "Petrol, diesel, CNG and EV charging on route", tab: "Fuel & EV", colour: "#1b8a2f", icon: "M5 21V5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v16 M3 21h14 M10.500 7l-2.500 4h4l-2.500 4 M15 11h1a2 2 0 0 1 2 2v3a1.500 1.500 0 0 0 3 0V9l-3-3" },
  { label: "Trains: IRCTC", note: "Search, check availability and book trains", href: "https://www.irctc.co.in", colour: "#1565c0", icon: "M6 17V6a3 3 0 0 1 3-3h6a3 3 0 0 1 3 3v11z M6 11h12 M12 5v6 M9 14.200h.010 M15 14.200h.010 M8 17l-2 4 M16 17l2 4 M7.500 19.500h9" },
  { label: "Private buses: redBus", note: "Search, compare and book bus tickets", href: "https://www.redbus.in", colour: "#a3123a", icon: "M3 17V8a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v9z M3 12h18 M9 6v6 M15 6v6 M7 19.500V17 M17 19.500V17 M6 14.500h.010 M18 14.500h.010" },
];

/** Text for the four transport cards: [title in the menu, picture, text, button] */
export const TRANSPORT_CARDS: [string, string, string, string][] = [
  ["Transport for this trip", "go-car.jpg", "Compare car, bus, train and other options for your selected route.", "Check Options"],
  ["Fuel and EV stations", "go-fuel.jpg", "Find petrol, diesel and CNG stations and EV charging points on your route.", "Find Stations"],
  ["Trains: IRCTC", "go-train.jpg", "Search trains, check live availability and book on the IRCTC website.", "Search Trains"],
  ["Private buses: redBus", "go-bus.jpg", "Search and compare operators and book bus tickets on the redBus website.", "Book Bus"],
];
