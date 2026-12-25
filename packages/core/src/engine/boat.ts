/** Crossing water on the way: jetty, boat, jetty. Sea times are planning times unless the map gives one; no timetable is used. */
import type { Boat, Item, LatLng } from "./types";

/** At the jetty before the boat leaves, and getting off it. */
export const boardingTime = (km: number) => (km < 12 ? 20 : 45);
export const GET_OFF_MIN = 10;
export const crossingMinutes = (b: Boat) => b.minutes + boardingTime(b.km) + GET_OFF_MIN;
export const boatKm = (boats: Boat[] = []) => boats.reduce((s, b) => s + b.km, 0);

/** `mapped` is the time written on the map, used when it makes sense for a boat. */
export function boatMinutes(km: number, mapped?: number): number {
  if (mapped && km / (mapped / 60) >= 3 && km / (mapped / 60) <= 70) return Math.round(mapped);
  return Math.max(5, Math.round((km / (km < 5 ? 10 : km < 30 ? 18 : 25)) * 60));
}

/** Estimated ticket for one person, one way. */
export const boatFare = (km: number) => (km < 3 ? 20 : Math.min(1500, Math.round((50 + km * 14) / 10) * 10));

/** The same boats on the way back over a road of `total` km. */
export const boatsBack = (boats: Boat[] | undefined, total: number): Boat[] | undefined =>
  boats && [...boats].reverse().map((b) => ({ ...b, from: b.to, to: b.from, atKm: Math.max(0, total - b.atKm - b.km), coords: [...b.coords].reverse() }));

const hm = (min: number) => { const m = Math.max(5, Math.round(min / 5) * 5); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ""}`; };
const DAY = 1440, FIRST = 6 * 60;

/** The steps of one crossing from `now`, in minutes from the first midnight. Late in the day it waits for the morning. */
export function crossing(b: Boat, now: number): { items: Item[]; end: number; halted: boolean } {
  const items: Item[] = [], t = now % DAY, start = b.coords[0], end: LatLng = b.coords[b.coords.length - 1];
  const halted = t > (b.km < 5 ? 18 : 16) * 60;
  if (halted) {
    items.push({ start: now, type: "halt", title: `Stay the night near ${b.from}`, note: "Most boats run only in the daytime.", point: start });
    now = Math.max((Math.floor(now / DAY) + 1) * DAY + FIRST, now + 480);
  }
  items.push({ start: now, type: "wait", title: `Reach ${b.from}`, note: b.km < 5 ? "Buy the ticket and board the boat here." : "Buy or show your ticket and board the boat here. Carry a photo ID.", point: start });
  now = now % DAY < FIRST ? Math.floor(now / DAY) * DAY + FIRST : now + boardingTime(b.km);
  items.push({
    start: now, type: "boat", title: `Boat from ${b.from} to ${b.to}`, point: start,
    note: `${b.km < 10 ? b.km.toFixed(1) : Math.round(b.km)} km by water, about ${hm(b.minutes)}. Check the boat times first.${b.rough ? " The exact boat line is not on our map." : ""}`,
  });
  now += b.minutes;
  items.push({ start: now, type: "jetty", title: `Get down at ${b.to}`, point: end });
  return { items, end: now + GET_OFF_MIN, halted };
}

export const boatWarning = (boats: Boat[] | undefined, drives: boolean) =>
  boats?.length ? `Part of this trip is by boat (${boats.map((b) => `${b.from} to ${b.to}`).join(", ")}). Times and fares are estimates. Check the timetable and the weather, and book before you go.${drives ? " Ask whether the boat takes your vehicle; many carry only people." : ""}` : "";
