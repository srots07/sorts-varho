import { haversineKm } from "../engine/geo";
import type { LatLng, Rule } from "../engine/types";

/** `checked` is the date the entry was last reviewed. "not verified" means confirm officially first. */
export const RULES: Rule[] = [
  {
    id: "bandipur", title: "Bandipur forest night closure (about 9 pm – 6 am)",
    detail: "Night traffic is stopped on the Bandipur–Mudumalai road. Watch for wildlife, do not stop or feed animals. Timing confirmed from travel sources only.",
    url: "https://aranya.gov.in", checked: "2026-12-24 (secondary sources)",
    area: { lat: 11.64, lng: 76.6, radiusKm: 12 }, closed: { from: 21 * 60, to: 6 * 60 },
  },
  {
    id: "nilgiris-pass", title: "Nilgiris vehicle e-pass",
    detail: "Vehicles from outside the district need an e-pass, and daily numbers are capped. Government buses are exempt. Apply before travel.",
    url: "https://epass.tnega.org", checked: "2026-12-24 (secondary sources)",
    area: { lat: 11.41, lng: 76.7, radiusKm: 30 },
  },
  {
    id: "kodai-pass", title: "Kodaikanal vehicle e-pass", detail: "Vehicles from outside need an e-pass. Apply before travel.",
    url: "https://epass.tnega.org", checked: "2026-12-24 (secondary sources)", area: { lat: 10.238, lng: 77.489, radiusKm: 20 },
  },
  {
    id: "rohtang", title: "Rohtang Pass permit and snow closure", detail: "A permit is needed for many vehicles and the pass closes in winter.",
    checked: "not verified", area: { lat: 32.37, lng: 77.25, radiusKm: 8 },
  },
  {
    id: "ilp", title: "Inner Line Permit needed", detail: "Indian visitors from other states need an Inner Line Permit. Apply before travel.",
    checked: "not verified", states: ["Arunachal Pradesh", "Nagaland", "Mizoram", "Manipur"],
  },
  {
    id: "ladakh", title: "Ladakh protected areas and high altitude", detail: "Some areas need a permit or fee. Rest 1–2 days on arrival to avoid altitude sickness.",
    checked: "not verified", states: ["Ladakh"],
  },
  { id: "lakshadweep", title: "Lakshadweep entry permit", detail: "An entry permit is required before travel.", url: "https://www.lakshadweep.gov.in", checked: "not verified", states: ["Lakshadweep"] },
  {
    id: "winter-pass", title: "Snow can close high roads", detail: "Check road status before leaving. Carry warm clothing and keep a spare day.",
    checked: "not verified", states: ["Ladakh", "Jammu and Kashmir", "Himachal Pradesh", "Sikkim", "Arunachal Pradesh"], months: [12, 1, 2, 3],
  },
  {
    id: "monsoon", title: "Monsoon landslide and flood risk", detail: "Check district warnings from IMD and avoid ghat roads at night in heavy rain.",
    url: "https://mausam.imd.gov.in", checked: "not verified",
    states: ["Kerala", "Karnataka", "Goa", "Maharashtra", "Himachal Pradesh", "Uttarakhand", "Sikkim", "Meghalaya", "Assam", "West Bengal"], months: [6, 7, 8, 9],
  },
  {
    id: "dry", title: "Alcohol restrictions", detail: "This state restricts alcohol. Do not carry it across the border.",
    checked: "not verified", states: ["Gujarat", "Bihar", "Nagaland", "Mizoram", "Lakshadweep"],
  },
  {
    id: "chardham", title: "Char Dham pilgrim registration", detail: "Registration is required for the yatra.",
    url: "https://registrationandtouristcare.uk.gov.in", checked: "not verified", area: { lat: 30.74, lng: 79.3, radiusKm: 120 }, months: [4, 5, 6, 7, 8, 9, 10, 11],
  },
];

/** Rules that touch this route or destination in the travel month. */
export function rulesFor(coords: LatLng[], destState: string | undefined, month: number): Rule[] {
  return RULES.filter((r) => {
    if (r.months && !r.months.includes(month)) return false;
    if (r.states) return !!destState && r.states.includes(destState);
    const a = r.area!;
    return coords.some((c) => haversineKm(c, [a.lat, a.lng]) <= a.radiusKm);
  });
}
