import { boatKm, boatWarning, crossing, crossingMinutes } from "./boat";
import { kmRangeInArea, pointAtKm } from "./geo";
import type { Item, ItemType, Route, Rule, TripInput } from "./types";

export const DAILY_DRIVE_LIMIT_MIN = 8 * 60;
const BREAK_EVERY_MIN = 135;
const STEP = 5;
const DAY = 1440;
const SLEEP_MIN = 8 * 60;
/** With less than this left, drive on instead of stopping. */
const NEARLY_THERE_MIN = 40;

/**
 * Router times ignore Indian traffic, so they are padded. The numbers were set by
 * comparing 15 routes (Delhi to Agra, Kochi to Munnar, Guwahati to Tawang and others)
 * with the hours those drives usually take.
 */
const SLOWDOWN: Record<TripInput["mode"], number> = {
  car: 1.35, ev: 1.35, rental: 1.35, bike: 1.4, govt_bus: 1.55, private_bus: 1.45, train: 1.25, flight: 1.35, // for a flight: the road to and from the airport
};
/** Added for a road that winds all the way; a train does not take the hill road. */
const WINDING = 1.8;

export const travelMinutes = (route: Route, mode: TripInput["mode"]) =>
  route.durationMin * (SLOWDOWN[mode] + (mode === "train" ? 0 : WINDING * (route.winding ?? 0))) + (route.boats ?? []).reduce((s, b) => s + crossingMinutes(b), 0);

export const isSelfDrive = (m: TripInput["mode"]) => m === "car" || m === "bike" || m === "ev" || m === "rental";

export function rangeKm(input: TripInput): number {
  return Math.max(40, input.mileage * input.tank);
}

/** One calendar day of a journey. `arrivedAt` is in minutes from that day's midnight. */
export interface LegDay { items: Item[]; arrivedAt?: number }
export interface LegResult { days: LegDay[]; warnings: string[]; driveMin: number }

export const clock = (min: number) => {
  const m = ((Math.round(min) % 1440) + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
};

/** Items counted from the first midnight, as one list a day. */
export function splitDays(items: Item[], end: number): LegDay[] {
  const days: LegDay[] = Array.from({ length: Math.floor(end / DAY) + 1 }, (_, n) => {
    const list = items.filter((i) => Math.floor(i.start / DAY) === n).map((i) => ({ ...i, start: i.start - n * DAY }));
    return { items: list.length ? list : [{ start: 0, type: "drive", title: "On the road" }] };
  });
  days[days.length - 1].arrivedAt = end % DAY;
  return days;
}

/**
 * Walks a route minute by minute and adds meals, breaks, refuelling,
 * forest-gate waits and night halts. One entry in `days` per calendar day, so a
 * night bus that arrives the next morning gives two.
 */
export function driveLeg(
  route: Route, input: TripInput, rules: Rule[], startMin: number, from: string, to: string,
  hadBreakfast = false,
): LegResult {
  const self = isSelfDrive(input.mode);
  const driveMin = travelMinutes(route, input.mode);
  const boats = [...(route.boats ?? [])];
  const kmPerMin = Math.max((route.distanceKm - boatKm(boats)) / Math.max(driveMin - boats.reduce((s, b) => s + crossingMinutes(b), 0), 1), 0.05);
  const warnings: string[] = hadBreakfast || !boats.length ? [] : [boatWarning(boats, self)];

  const gates = rules.flatMap((r) => {
    if (!r.closed || !r.area) return [];
    const range = kmRangeInArea(route.coords, route.distanceKm, r.area);
    return range ? [{ rule: r, from: range[0], to: range[1] }] : [];
  });

  // `now` counts on from the first midnight; the stops are split into days at the end.
  let km = 0, now = startMin, halts = 0, mealDay = 0, today = 0, sinceBreak = 0, sinceFill = 0;
  const items: Item[] = [];
  let meals = new Set<ItemType>(hadBreakfast ? ["breakfast"] : []);
  if (startMin >= 20 * 60) meals.add("dinner"); // eaten before leaving
  const range = rangeKm(input);

  const at = () => pointAtKm(route.coords, km, route.distanceKm);
  const add = (type: ItemType, title: string, minutes: number, note?: string) => {
    items.push({ start: now, type, title, note, km: Math.round(km), point: at() });
    now += minutes;
  };
  const endDay = (title: string, note: string) => {
    add("halt", title, 0, note);
    halts++;
    // On the road again at 6 am, or later if that would mean too little sleep.
    const nextSix = (Math.floor((now - 5 * 60) / DAY) + 1) * DAY + 6 * 60;
    now = Math.max(nextSix, now + SLEEP_MIN);
    today = 0;
    sinceBreak = 0;
  };

  add("depart", `Start from ${from}`, 0, self ? "Check tyres, fluids, spare wheel and documents." : "Reach the boarding point 30 minutes early.");

  while (km < route.distanceKm - 0.5 && halts < 20) {
    if (boats[0] && km >= boats[0].atKm - 0.05) {
      const boat = boats.shift()!, over = crossing(boat, now);
      items.push(...over.items.map((i) => ({ ...i, km: Math.round(km) })));
      km = Math.max(km, boat.atKm + boat.km);
      now = over.end;
      sinceBreak = 0;
      if (over.halted) { halts++; today = 0; }
      continue;
    }
    if (Math.floor(now / DAY) !== mealDay) { mealDay = Math.floor(now / DAY); meals = new Set(); }
    const nearlyThere = (route.distanceKm - km) / kmPerMin < NEARLY_THERE_MIN;
    // Forest and ghat gates: never plan to be inside a closed stretch.
    const gate = gates.find((g) => km <= g.to && km + kmPerMin * STEP >= g.from);
    if (gate?.rule.closed) {
      const { from: shut, to: open } = gate.rule.closed;
      const exit = now + (gate.to - km) / kmPerMin + 30; // 30 min safety margin
      const isShut = (m: number) => { const t = m % 1440; return t >= shut || t < open; };
      if (isShut(now) || isShut(exit)) {
        warnings.push(`${gate.rule.title}: you would reach it around ${clock(now)}, too close to closing. The plan waits for the gate to open. Leave earlier to avoid this.`);
        if (now % 1440 < open) add("wait", "Wait for the gate to open", open - (now % 1440), gate.rule.title);
        else { endDay("Night halt before the forest gate", "Book a room in the last town before the reserve."); continue; }
      }
    }

    // Overnight travel on buses and trains is normal; the limit is for drivers.
    if (self && today >= DAILY_DRIVE_LIMIT_MIN && !nearlyThere) {
      endDay("Night halt (driving limit reached)", "8 hours of driving done. Stay in the nearest town.");
      add("depart", "Continue the journey", 0);
      continue;
    }

    const t = now % 1440;
    // No separate tea break when a meal is due within 45 minutes.
    const mealSoon = (!meals.has("breakfast") && t >= 405 && t < 450) || (!meals.has("lunch") && t >= 720 && t < 765);
    // Nobody stops to eat in the first hour.
    const settled = today >= 60;
    if (settled && !meals.has("breakfast") && t >= 450 && t < 630) { meals.add("breakfast"); add("breakfast", "Breakfast stop", 35); sinceBreak = 0; }
    else if (settled && !meals.has("lunch") && t >= 765 && t < 930) { meals.add("lunch"); add("lunch", "Lunch stop", 50); sinceBreak = 0; }
    else if (settled && !meals.has("dinner") && t >= 1185) { meals.add("dinner"); add("dinner", "Dinner stop", 45); sinceBreak = 0; }
    else if (sinceBreak >= BREAK_EVERY_MIN && !mealSoon && !nearlyThere) { add("tea", "Tea and restroom break", 20); sinceBreak = 0; }

    if (self && sinceFill >= range * 0.75) {
      if (input.mode === "ev") add("charge", "Charge the vehicle", 45, `About ${Math.round(range - sinceFill)} km of range left. Keep a backup charger in mind.`);
      else add("fuel", "Refuel", 10, `About ${Math.round(range - sinceFill)} km of range left.`);
      sinceFill = 0;
    }

    const remaining = route.distanceKm - km;
    const stepKm = Math.min(kmPerMin * STEP, remaining, boats[0] ? boats[0].atKm - km : Infinity);
    const stepMin = stepKm / kmPerMin;
    // Top up before a forest stretch: there is usually no fuel inside.
    const ahead = gates.find((g) => g.from > km && g.from <= km + stepKm);
    if (self && ahead && sinceFill > range * 0.35) {
      add(input.mode === "ev" ? "charge" : "fuel", input.mode === "ev" ? "Charge before the forest" : "Fill up before the forest", input.mode === "ev" ? 45 : 10, "Do not count on fuel or charging inside the reserve.");
      sinceFill = 0;
    }
    km += stepKm;
    now += stepMin;
    today += stepMin;
    sinceBreak += stepMin;
    sinceFill += stepKm;
  }

  km = route.distanceKm;
  add("arrive", `Reach ${to}`, 0);
  const days = splitDays(items, now);

  if (self && driveMin > 6 * 60) warnings.push(`${from} to ${to} is about ${Math.round(driveMin / 60)} hours of driving. Share the driving or add a night halt.`);
  if (!self) warnings.push("Bus and train times here are estimates from road time, not a timetable. Check the official booking site.");
  return { days, warnings, driveMin };
}
