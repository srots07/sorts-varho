/** Explore India: themes, seasons, circuits and cost estimates, shared by the website and the app. */
import { haversineKm } from "../engine/geo";
import { RATES } from "../engine/budget";
import { ADVENTURES, adventuresFor } from "./adventures";
import { DESTINATIONS, ZONE_MONTHS, type Destination } from "./destinations";
import type { IconName } from "./icons";
import { STATES } from "./states";

export type Theme = "hills" | "beach" | "wildlife" | "heritage" | "pilgrimage" | "adventure" | "nature" | "water" | "desert" | "island";

/** place: [themes, usual stay in days, one line about it]. The order is our own pick, not a popularity ranking. */
const GUIDE: Record<string, [string, [number, number], string]> = {
  Ooty: ["hills nature water", [2, 3], "Nilgiri hill town with tea gardens, a botanical garden and the mountain toy train."],
  Manali: ["hills adventure nature", [3, 5], "Mountain town on the Beas river, the base for Solang Valley and the road to Lahaul."],
  Goa: ["beach heritage adventure water", [3, 5], "Beaches, old churches and forts, water sports and seafood."],
  Udaipur: ["heritage water", [2, 3], "City of lakes and palaces in the Aravalli hills."],
  Varanasi: ["pilgrimage heritage water", [2, 3], "Ancient city on the Ganga, known for its ghats and evening aarti."],
  Munnar: ["hills nature wildlife", [2, 3], "Tea-covered hills beside Eravikulam National Park, home of the Nilgiri tahr."],
  Leh: ["adventure heritage desert", [5, 7], "High-altitude capital of Ladakh, with monasteries and high passes. Rest on arrival to adjust to the height."],
  "Port Blair": ["island beach adventure heritage", [4, 6], "Gateway to the Andaman islands and the Cellular Jail memorial."],
  Jaipur: ["heritage", [2, 3], "The Pink City: Amber Fort, Hawa Mahal and Jantar Mantar."],
  Agra: ["heritage", [1, 2], "Home of the Taj Mahal and Agra Fort."],
  Rishikesh: ["adventure pilgrimage water", [2, 3], "Yoga, temples and river rafting where the Ganga leaves the hills."],
  Coorg: ["hills nature wildlife adventure", [2, 3], "Coffee estates, waterfalls and misty Western Ghats hills."],
  Srinagar: ["hills water nature", [3, 4], "Dal Lake houseboats, Mughal gardens and spring tulips."],
  Darjeeling: ["hills nature heritage", [2, 4], "Tea estates, the Himalayan railway and views of Kangchenjunga."],
  Shimla: ["hills heritage", [2, 3], "Hill capital with the Ridge, Mall Road and the Kalka–Shimla railway."],
  Jaisalmer: ["desert heritage adventure", [2, 3], "Golden sandstone fort city at the edge of the Thar desert."],
  Hampi: ["heritage nature", [2, 3], "Ruins of the Vijayanagara capital among giant boulders."],
  Wayanad: ["hills wildlife nature adventure", [2, 3], "Forests, waterfalls and the Edakkal caves in north Kerala."],
  Kodaikanal: ["hills nature water", [2, 3], "Hill town around a star-shaped lake, with pine forests and viewpoints."],
  Mysuru: ["heritage", [1, 2], "City of palaces, silk and sandalwood, famous for Dasara."],
  Gangtok: ["hills adventure nature", [3, 5], "Capital of Sikkim, with monasteries and high-altitude lakes nearby."],
  Amritsar: ["pilgrimage heritage", [1, 2], "Home of the Golden Temple and Jallianwala Bagh."],
  Puducherry: ["beach heritage", [2, 3], "French-quarter streets, a seaside promenade and Auroville nearby."],
  Kaziranga: ["wildlife nature", [2, 3], "National park known for the greater one-horned rhinoceros."],
  Delhi: ["heritage", [2, 3], "The capital: Red Fort, Qutub Minar, Humayun's Tomb and old bazaars."],
  Lakshadweep: ["island beach water adventure", [4, 5], "Coral islands and lagoons. Visitors need an entry permit."],
  Shillong: ["hills nature water", [3, 4], "Pine hills and waterfalls, the base for Sohra and the living root bridges."],
  Puri: ["pilgrimage beach heritage", [2, 3], "Jagannath Temple town by the sea, with Konark close by."],
  Khajuraho: ["heritage", [1, 2], "Medieval temples famous for their stone carving."],
  Tirupati: ["pilgrimage", [1, 2], "Pilgrim city below the Tirumala Venkateswara Temple."],
  Kutch: ["desert heritage nature", [3, 4], "White salt desert, craft villages and the ruins of Dholavira."],
  Mahabaleshwar: ["hills nature water", [2, 3], "Sahyadri hill station with strawberry farms and valley viewpoints."],
  Tawang: ["hills adventure pilgrimage", [3, 5], "Monastery town high in Arunachal. Indian visitors need an Inner Line Permit."],
  Hyderabad: ["heritage", [2, 3], "Charminar, Golconda Fort and biryani."],
  Chikkamagaluru: ["hills nature adventure", [2, 3], "Coffee country below Mullayanagiri, Karnataka's highest peak."],
  Coonoor: ["hills nature", [1, 2], "Quiet Nilgiri tea town on the toy train line, near Ooty."],
  "Araku Valley": ["hills nature", [1, 2], "Coffee-growing valley in the Eastern Ghats, near the Borra Caves."],
  "Bodh Gaya": ["pilgrimage heritage", [1, 2], "Where the Buddha attained enlightenment, at the Mahabodhi Temple."],
  Pachmarhi: ["hills nature adventure wildlife", [2, 3], "Satpura hill station with waterfalls, caves and forest trails."],
  Chitrakote: ["water nature", [1, 2], "Broad horseshoe waterfall on the Indravati river in Bastar."],
  Netarhat: ["hills nature", [1, 2], "Pine-covered plateau known for sunrise and sunset views."],
  Kohima: ["hills heritage", [2, 3], "Naga hill capital near Kisama, host of the Hornbill Festival in December."],
  Imphal: ["heritage water nature", [2, 3], "Manipur's capital, with Kangla Fort and Loktak Lake nearby."],
  Aizawl: ["hills nature", [2, 3], "Mizoram's ridge-top capital, with wide hill views."],
  Agartala: ["heritage water", [1, 2], "Tripura's capital, with Ujjayanta Palace and the Neermahal lake palace nearby."],
  Kurukshetra: ["pilgrimage heritage", [1, 1], "Pilgrim town of the Mahabharata, around the Brahma Sarovar tank."],
  Chandigarh: ["heritage water", [1, 2], "Planned city by Le Corbusier, with the Rock Garden and Sukhna Lake."],
  Daman: ["beach heritage", [1, 2], "Small coastal town with Portuguese forts and quiet beaches."],
};

const GEMS = ["Chitrakote", "Netarhat", "Tawang", "Pachmarhi", "Araku Valley", "Aizawl", "Imphal", "Kohima", "Agartala", "Daman", "Coonoor", "Kutch"];

/** Big cities people usually start from; used for weekend trips and the travel part of the cost estimate. */
const CITIES: [string, number, number][] = [
  ["Delhi", 28.614, 77.209], ["Mumbai", 19.076, 72.878], ["Bengaluru", 12.972, 77.595], ["Chennai", 13.083, 80.271], ["Kolkata", 22.573, 88.364],
  ["Hyderabad", 17.385, 78.487], ["Ahmedabad", 23.023, 72.571], ["Pune", 18.52, 73.857], ["Guwahati", 26.144, 91.736], ["Lucknow", 26.847, 80.946],
  ["Kochi", 9.931, 76.267], ["Coimbatore", 11.017, 76.956], ["Visakhapatnam", 17.687, 83.219], ["Bhopal", 23.26, 77.413], ["Raipur", 21.251, 81.63],
];

export interface Guide extends Destination {
  rank: number;
  themes: Theme[];
  days: [number, number];
  about: string;
  /** Nearest big city, with the approximate road distance. */
  city: { name: string; km: number };
  /** Low-cost estimate for one of two people sharing, for the shortest usual stay. Islands leave out the crossing. */
  cost: number;
  gem: boolean;
  weekend: boolean;
}

const isIsland = (d: Destination) => d.zone === "island";

export const GUIDES: Guide[] = Object.entries(GUIDE).map(([name, [themes, days, about]], i) => {
  const d = DESTINATIONS.find((x) => x.name === name)!;
  // Roads are longer than the straight line, more so in the hills.
  const bend = d.terrain.includes("mountain") ? 1.5 : 1.25;
  const city = CITIES.filter(([n]) => n !== name)
    .map(([n, lat, lng]) => ({ name: n, km: Math.round((haversineKm([d.lat, d.lng], [lat, lng]) * bend) / 10) * 10 }))
    .sort((a, b) => a.km - b.km)[0];
  const stay = (RATES.room.budget / 2) * Math.max(1, days[0] - 1) + (RATES.foodPerAdultDay.budget + RATES.localTravelDay.budget / 2) * days[0];
  const fare = isIsland(d) ? 0 : city.km * 2 * RATES.farePerKm.govt_bus;
  return {
    ...d, rank: i + 1, themes: themes.split(" ") as Theme[], days, about, city,
    cost: Math.round((stay + fare) / 100) * 100,
    gem: GEMS.includes(name), weekend: !isIsland(d) && days[0] <= 2 && city.km <= 300,
  };
});

export const guideFor = (name: string) => GUIDES.find((g) => g.name === name);
/** The address of a guide: "Port Blair" is at /explore/port-blair. */
export const slugOf = (name: string) => name.toLowerCase().replace(/ /g, "-");
export const guideBySlug = (slug: string) => GUIDES.find((g) => slugOf(g.name) === slug);
/** The nearest other guides, with the approximate straight distance. */
export const guidesNear = (g: Guide, most = 4) => GUIDES.filter((x) => x !== g).map((x) => ({ guide: x, km: Math.round(haversineKm([g.lat, g.lng], [x.lat, x.lng]) / 10) * 10 })).sort((a, b) => a.km - b.km).slice(0, most);

const LONG = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
/** Months with one rating in words, "October to March". Empty when there are none. */
export function monthsText(g: Destination, rating: "G" | "C" | "A"): string {
  const on = LONG.map((_, i) => ratingIn(g, i + 1) === rating);
  if (on.every(Boolean)) return "all year";
  const runs = on.flatMap((yes, i) => {
    if (!yes || on[(i + 11) % 12]) return [];
    let end = i;
    while (on[(end + 1) % 12]) end++;
    return [end === i ? LONG[i] : `${LONG[i]} to ${LONG[end % 12]}`];
  });
  return runs.join(" and ");
}
export const guidesIn = (state: string) => GUIDES.filter((g) => g.state === state);
export const COST_NOTE = "“From” prices are our estimate per person for two sharing: budget stay, food, local travel and a return government bus from the nearest big city. Island prices leave out the flight or ship.";

/** Everything a card or tab can filter by. */
export const GROUPS: Record<string, { label: string; test: (g: Guide) => boolean }> = {
  hills: { label: "Hill Stations", test: (g) => g.themes.includes("hills") },
  beach: { label: "Beaches", test: (g) => g.themes.includes("beach") },
  wild: { label: "Nature & Wildlife", test: (g) => g.themes.includes("nature") || g.themes.includes("wildlife") },
  heritage: { label: "Heritage & Culture", test: (g) => g.themes.includes("heritage") },
  adventure: { label: "Adventure", test: (g) => g.themes.includes("adventure") },
  pilgrimage: { label: "Spiritual", test: (g) => g.themes.includes("pilgrimage") },
  weekend: { label: "Weekend Getaways", test: (g) => g.weekend },
  gems: { label: "Hidden Gems", test: (g) => g.gem },
  wildlife: { label: "Wildlife & Safari", test: (g) => g.themes.includes("wildlife") },
  nature: { label: "Nature & Parks", test: (g) => g.themes.includes("nature") },
  water: { label: "Lakes & Rivers", test: (g) => g.themes.includes("water") },
  desert: { label: "Desert", test: (g) => g.themes.includes("desert") },
  island: { label: "Islands", test: (g) => g.themes.includes("island") },
};

export interface Season { id: string; label: string; months: number[]; span: string; text: string; photo: string }
export const SEASONS: Season[] = [
  { id: "spring", label: "Spring", months: [3, 4, 5], span: "Mar – May", text: "Pleasant & colourful", photo: "Srinagar" },
  { id: "monsoon", label: "Monsoon", months: [6, 7, 8, 9], span: "Jun – Sep", text: "Lush & scenic", photo: "Coorg" },
  { id: "autumn", label: "Autumn", months: [10, 11], span: "Oct – Nov", text: "Clear & ideal", photo: "Netarhat" },
  { id: "winter", label: "Winter", months: [12, 1, 2], span: "Dec – Feb", text: "Cool & festive", photo: "Manali" },
];

/** G good, C travel with caution, A consider other dates. `month` is 1 to 12. */
export const ratingIn = (g: Destination, month: number) => ZONE_MONTHS[g.zone][month - 1] as "G" | "C" | "A";
/** A season suits a place when none of its months is one to avoid. */
export const suitsSeason = (g: Destination, s: Season) => s.months.every((m) => ratingIn(g, m) !== "A");

export const STYLES: Record<string, { label: string; themes: Theme[] }> = {
  relaxed: { label: "Relaxed", themes: ["beach", "water", "hills"] },
  active: { label: "Active", themes: ["adventure"] },
  culture: { label: "Culture", themes: ["heritage", "pilgrimage"] },
  nature: { label: "Nature", themes: ["nature", "wildlife"] },
};
export const BUDGETS: Record<string, { label: string; min: number; max: number }> = {
  low: { label: "Under ₹2,500", min: 0, max: 2499 },
  mid: { label: "₹2,500 – ₹3,500", min: 2500, max: 3500 },
  high: { label: "Above ₹3,500", min: 3501, max: Infinity },
};
export const DURATIONS: Record<string, { label: string; min: number; max: number }> = {
  short: { label: "1 – 2 days", min: 1, max: 2 },
  medium: { label: "3 – 4 days", min: 3, max: 4 },
  long: { label: "5 days or more", min: 5, max: 30 },
};

export interface Circuit { id: string; label: string; kind: "tourist" | "heritage"; stops: string[]; colour: string }
export const CIRCUITS: Circuit[] = [
  { id: "golden-triangle", label: "Golden Triangle", kind: "tourist", stops: ["Delhi", "Agra", "Jaipur"], colour: "#e8710a" },
  { id: "southern-hills", label: "Southern Hills", kind: "tourist", stops: ["Mysuru", "Coorg", "Wayanad", "Ooty", "Munnar"], colour: "#0b6b4f" },
  { id: "himachal-ladakh", label: "Himachal to Ladakh", kind: "tourist", stops: ["Chandigarh", "Shimla", "Manali", "Leh"], colour: "#1d4ed8" },
  { id: "eastern-himalaya", label: "Eastern Himalaya", kind: "tourist", stops: ["Darjeeling", "Gangtok"], colour: "#be185d" },
  { id: "royal-rajasthan", label: "Royal Rajasthan", kind: "heritage", stops: ["Jaipur", "Udaipur", "Jaisalmer"], colour: "#b45309" },
  { id: "ganga-heritage", label: "Ganga and Buddhist heritage", kind: "heritage", stops: ["Khajuraho", "Varanasi", "Bodh Gaya"], colour: "#7c3aed" },
  { id: "deccan", label: "Deccan capitals", kind: "heritage", stops: ["Hyderabad", "Hampi", "Mysuru"], colour: "#0e7490" },
];

export interface Filters {
  q?: string; theme?: string; state?: string; month?: string; season?: string; budget?: string; days?: string; style?: string; circuit?: string; sort?: string;
}
export const SORTS: Record<string, string> = { picks: "Our picks", season: "Best season now", cost: "Lowest cost", cool: "Coolest today", name: "Name A – Z" };

const words = (g: Guide) => [g.name, g.state, ...(g.aliases ?? []), ...(g.nearby ?? []), ...Object.values(GROUPS).filter((x) => x.test(g)).map((x) => x.label)].join(" ").toLowerCase();

/** Destinations for a set of filters. Unknown filter values are ignored. `today` gives this month and the day's minimum temperatures. */
export function explore(f: Filters, today: { month: number; min?: Record<string, number | undefined> }): Guide[] {
  const q = f.q?.trim().toLowerCase();
  const activity = q ? ADVENTURES.find((a) => a.name.toLowerCase() === q) : undefined;
  const season = SEASONS.find((s) => s.id === f.season);
  const budget = f.budget ? BUDGETS[f.budget] : undefined;
  const days = f.days ? DURATIONS[f.days] : undefined;
  const style = f.style ? STYLES[f.style] : undefined;
  const group = f.theme ? GROUPS[f.theme] : undefined;
  const circuit = CIRCUITS.find((c) => c.id === f.circuit);
  const month = Number(f.month);
  const list = GUIDES.filter((g) =>
    (!q || words(g).includes(q) || (!!activity && adventuresFor(g.terrain).includes(activity)))
    && (!group || group.test(g))
    && (!f.state || g.state === f.state)
    && (!(month >= 1 && month <= 12) || ratingIn(g, month) === "G")
    && (!season || suitsSeason(g, season))
    && (!budget || (g.cost >= budget.min && g.cost <= budget.max))
    && (!days || (g.days[0] <= days.max && g.days[1] >= days.min))
    && (!style || style.themes.some((t) => g.themes.includes(t)))
    && (!circuit || circuit.stops.includes(g.name)));
  const at = (g: Guide) => "GCA".indexOf(ratingIn(g, today.month));
  const by: Record<string, (a: Guide, b: Guide) => number> = {
    season: (a, b) => at(a) - at(b) || a.rank - b.rank,
    cost: (a, b) => a.cost - b.cost,
    cool: (a, b) => (today.min?.[a.name] ?? 99) - (today.min?.[b.name] ?? 99),
    name: (a, b) => a.name.localeCompare(b.name),
  };
  return by[f.sort ?? ""] ? list.sort(by[f.sort!]) : list;
}

export interface StateCard { name: string; ut: boolean; photo: string; places: string[] }
const FIRST = ["Karnataka", "Tamil Nadu", "Kerala", "Goa", "Rajasthan", "Himachal Pradesh"];
/** Every state and union territory with a photo and the places to start with. */
export const STATE_CARDS: StateCard[] = STATES
  .map((s, i) => {
    const list = guidesIn(s.name);
    return { name: s.name, ut: i >= 28, photo: list[0]?.name ?? "", places: [...new Set([...list.map((g) => g.name), ...list.flatMap((g) => g.nearby ?? [])])].slice(0, 3) };
  })
  .sort((a, b) => (FIRST.indexOf(a.name) + 1 || 99) - (FIRST.indexOf(b.name) + 1 || 99));

/* What the Explore screens offer, in the order they show it. */
/** [group, colour] */
export const GROUP_TILES: [string, string][] = [
  ["hills", "#15803d"], ["beach", "#c2740a"], ["wildlife", "#5b21b6"], ["heritage", "#b91c1c"], ["pilgrimage", "#a16207"],
  ["adventure", "#1e40af"], ["nature", "#166534"], ["water", "#0284c7"], ["desert", "#ea580c"], ["island", "#be185d"],
];
/** [group, label] of the tabs over the top destinations */
export const TOP_TABS = [["", "Popular"], ["hills", "Hill Stations"], ["beach", "Beaches"], ["heritage", "Heritage"], ["wildlife", "Wildlife"], ["adventure", "Adventure"]];
/** Groups offered as tabs over the full list */
export const LIST_TABS = ["hills", "beach", "wild", "heritage", "adventure", "pilgrimage", "weekend", "gems"];
const options = (o: Record<string, { label: string }>) => Object.entries(o).map(([k, v]): [string, string] => [k, v.label]);
/** [filter, label when off, icon, choices] */
export const FILTER_CHOICES: [keyof Filters, string, IconName, [string, string][]][] = [
  ["state", "All India", "pin", STATES.map((s) => [s.name, s.name])],
  ["month", "Any Month", "calendar", "January February March April May June July August September October November December".split(" ").map((m, i) => [String(i + 1), m])],
  ["season", "Any Season", "sun", SEASONS.map((s) => [s.id, s.label])],
  ["budget", "Any Budget", "rupee", options(BUDGETS)],
  ["days", "Any Duration", "clock", options(DURATIONS)],
  ["style", "Any Travel Style", "people", options(STYLES)],
];
/** This month's season rating in words */
export const RATING_NOW = { G: "Good time now", C: "Go with care now", A: "Better in other months" };
export const RATING_WORDS = { G: "good time", C: "travel with caution", A: "consider other dates" };
export const stay = ([a, b]: [number, number]) => (a === b ? `${a} day${a > 1 ? "s" : ""}` : `${a}–${b} days`);
const COLOURS = ["#f6b74b", "#7ecbe8", "#c79ae8", "#f29a9a", "#8fd6a3", "#f3a56b", "#6fc7c2", "#e79ac4", "#a9b8f2", "#d9cf6b"];
export type MapMode = "all" | "states" | "uts" | "tourist" | "heritage" | "adventure";
/** [mode, label, icon] of the India map */
export const MAP_MODES: [MapMode, string, IconName][] = [
  ["all", "All India", "compass"], ["states", "States (28)", "heritage"], ["uts", "Union Territories (8)", "heritage"],
  ["tourist", "Top Tourist Circuits", "hills"], ["heritage", "Heritage Circuits", "pilgrimage"], ["adventure", "Adventure Zones", "adventure"],
];
/** Neighbouring states get different colours. `i` is the place in STATES. */
export const stateColour = (i: number) => COLOURS[(i * 3 + (i >> 2)) % COLOURS.length];
