import { estimateCost, RATES, travellers } from "./budget";
import { clock, driveLeg, isSelfDrive } from "./drive";
import { boatsBack } from "./boat";
import { flightLeg } from "./flight";
import { haversineKm } from "./geo";
import type { Day, Flight, Item, Place, Plan, Route, Rule, Tier, TripInput } from "./types";

export { clock };

export const toMin = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + (m || 0);
};

export function addDays(date: string, n: number) {
  const d = new Date(date + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

const PACE: Record<Tier, { perDay: number; name: string; extraDays: number }> = {
  budget: { perDay: 4, name: "Short and saving", extraDays: -1 },
  balanced: { perDay: 4, name: "Recommended", extraDays: 0 },
  premium: { perDay: 3, name: "Relaxed explorer", extraDays: 1 },
};

/** Visits places between `from` and `until`, nearest first, within opening hours. */
function fillSights(pool: Place[], from: number, until: number, max: number, start: [number, number]) {
  const items: Item[] = [];
  let now = from, here = start, lunch = from >= 810, count = 0, fees = 0, km = 0;
  while (count < max) {
    if (!lunch && now >= 750) {
      items.push({ start: now, type: "lunch", title: "Lunch", point: here });
      now += 60;
      lunch = true;
    }
    const options = pool
      .map((p, index) => {
        const dist = haversineKm(here, [p.lat, p.lng]) * 1.35;
        const travel = Math.round((dist / 25) * 60) + 10;
        const arrive = Math.max(now + travel, p.open ?? 540);
        return { p, index, dist, arrive };
      })
      .filter((o) => o.arrive + o.p.minutes <= Math.min(until, o.p.close ?? 1080));
    if (!options.length) break;
    options.sort((a, b) => a.dist - b.dist);
    const best = options[0];
    pool.splice(best.index, 1);
    here = [best.p.lat, best.p.lng];
    km += best.dist;
    fees += best.p.fee ?? RATES.unknownEntryFee;
    items.push({
      start: best.arrive, type: "sight", title: best.p.name, point: here,
      note: `${best.p.kind} · about ${best.p.minutes} min · ${best.p.fee === undefined ? "entry fee not verified" : best.p.fee === 0 ? "free entry" : `entry about ₹${best.p.fee}`}`,
    });
    now = best.arrive + best.p.minutes;
    count++;
  }
  return { items, count, fees, km, end: now };
}

export function buildPlan(
  tier: Tier, input: TripInput, route: Route, places: Place[], rules: Rule[],
  from: string, to: { name: string; lat: number; lng: number }, flight?: Flight,
): Plan {
  const pace = PACE[tier];
  const back: Route = { ...route, coords: [...route.coords].reverse(), boats: boatsBack(route.boats, route.distanceKm) };
  const goBack = (startMin: number) => (flight ? flightLeg(flight, input, startMin, to.name, from, true) : driveLeg(back, input, rules, startMin, to.name, from, true));
  const out = flight ? flightLeg(flight, input, toMin(input.startTime), from, to.name) : driveLeg(route, input, rules, toMin(input.startTime), from, to.name);
  // The return start is checked against the same gates, so 07:00 is safe by default.
  const ret = goBack((flight ? 9 : 7) * 60);
  const warnings = [...new Set([...out.warnings, ...ret.warnings])];

  const home: [number, number] = [to.lat, to.lng];

  /** There and back on one day, or null when that leaves no time to see anything. */
  const dayTrip = () => {
    const arrived = out.days[0].arrivedAt!;
    const visit = fillSights(places.map((p) => ({ ...p })), arrived + 15, arrived + 270, 3, home);
    if (!visit.count) {
      if (places.length) return null;
      visit.items.push({ start: arrived + 15, type: "rest", title: `Free time in ${to.name}`, point: home });
      visit.end = arrived + 135;
    }
    const drive = goBack(visit.end + 15);
    return drive.days.length === 1 ? { visit, drive } : null;
  };

  let days = Math.max(1, input.days + pace.extraDays);
  const longLeg = out.driveMin > 5 * 60 || out.days.length > 1;
  const oneDay = longLeg ? null : dayTrip();
  const needed = oneDay ? 1 : out.days.length + ret.days.length;
  if (days < needed) {
    if (input.days < needed) warnings.push(`${input.days} ${input.days === 1 ? "day" : "days"} is too short for this journey. The plan uses ${needed} days.`);
    days = needed;
  }

  const pool = places.map((p) => ({ ...p }));
  const schedule: Day[] = [];
  let sightCount = 0, fees = 0, localKm = 0;
  const sights = (a: number, b: number, max: number) => {
    const r = fillSights(pool, a, b, max, home);
    sightCount += r.count;
    fees += r.fees;
    localKm += r.km;
    return r;
  };
  const push = (title: string, items: Item[]) =>
    schedule.push({ n: schedule.length + 1, date: addDays(input.startDate, schedule.length), title, items });
  const stay = (at: number): Item => ({ start: at, type: "checkin", title: `Dinner and overnight in ${to.name}`, point: home });

  // Outbound travel days
  out.days.forEach((d, i) => {
    const items = [...d.items];
    const last = i === out.days.length - 1;
    if (last && days > 1) {
      const arrived = d.arrivedAt!;
      if (arrived >= 1170) {
        items.push({ start: Math.max(arrived, Math.min(1439, arrived + 15)), type: "checkin", title: `Hotel check-in and overnight in ${to.name}`, point: home });
        return push(`${from} → ${to.name}`, items);
      }
      items.push({ start: arrived + 15, type: "rest", title: "Hotel check-in and rest", point: home });
      const evening = sights(arrived + 75, 1110, 2);
      items.push(...evening.items, stay(Math.max(1170, evening.end + 30)));
    }
    push(last ? `${from} → ${to.name}` : `On the road to ${to.name}`, items);
  });

  if (days === 1 && oneDay) {
    // Day trip: sightsee, then drive back the same day.
    const { visit, drive: home2 } = oneDay;
    sightCount = visit.count;
    fees = visit.fees;
    localKm = visit.km;
    schedule[0].items.push(...visit.items, ...home2.days[0].items);
    schedule[0].title = `${from} → ${to.name} → ${from}`;
    warnings.push(...home2.warnings.filter((w) => !warnings.includes(w)));
  } else {
    const middle = days - schedule.length - ret.days.length;
    for (let i = 0; i < middle; i++) {
      const day = sights(510, 1110, pace.perDay);
      const items: Item[] = [{ start: 450, type: "breakfast", title: "Breakfast", point: home }, ...day.items];
      if (!day.count) items.push({ start: 600, type: "rest", title: "Free day", note: "No more listed places. Add your own or explore nearby towns.", point: home });
      items.push(stay(Math.max(1170, day.end + 30)));
      push(`Explore ${to.name}`, items);
    }
    // Return days. On a short drive there is time to see one place before leaving.
    ret.days.forEach((d, i) => {
      let items = [...d.items];
      if (i === 0 && ret.days.length === 1 && ret.driveMin <= 4 * 60) {
        const morning = sights(510, 750, 2);
        if (morning.count) {
          const later = goBack(morning.end + 15);
          if (later.days.length === 1) items = [...morning.items, ...later.days[0].items];
        }
      }
      if (i === 0 && isSelfDrive(input.mode)) {
        const at = items.findIndex((x) => x.type === "depart");
        const ev = input.mode === "ev";
        items.splice(at, 0, { start: items[at].start, type: ev ? "charge" : "fuel", title: ev ? `Leave ${to.name} fully charged` : `Fill up before leaving ${to.name}`, point: home });
      }
      if (i === 0 || items[0].start >= 300) items.unshift({ start: items[0].start - 45, type: "breakfast", title: "Breakfast and hotel checkout", point: home });
      push(i === 0 ? `${to.name} → ${from}` : `On the road to ${from}`, items);
    });
  }

  const totalDays = schedule.length;
  const nights = totalDays - 1;
  const localTravelKm = localKm + Math.max(0, totalDays - 1) * 10;
  const costs = estimateCost({ input, tier, days: totalDays, nights, oneWayKm: route.distanceKm, sightFees: fees, localKm: localTravelKm, flight, boats: flight ? [...(flight.toAirport.boats ?? []), ...(flight.toPlace.boats ?? [])] : route.boats });
  const total = costs.reduce((s, c) => s + c.amount, 0);
  if (input.seniors || input.children) warnings.push("Travelling with children or seniors: carry medicines, plan extra breaks and check altitude or activity limits.");
  if (input.mode === "bike" && route.distanceKm > 250) warnings.push("Long ride: wear full gear, rest every 90 minutes and avoid night riding.");
  const late = schedule.some((d) => d.items.some((x) => (x.type === "arrive" || x.type === "halt") && (x.start % 1440 >= 1260 || x.start % 1440 < 300)));
  if (isSelfDrive(input.mode) && late) warnings.push("Part of this plan arrives after 9 pm. Start earlier to avoid night driving.");

  return {
    tier, name: pace.name, days: totalDays, nights,
    totalKm: Math.round(route.distanceKm * 2 + localTravelKm),
    driveHours: Math.round(((out.driveMin + ret.driveMin) / 60) * 10) / 10,
    sightCount, schedule, costs, total,
    perPerson: Math.round(total / Math.max(1, travellers(input).total)),
    overBudgetBy: input.budget > 0 ? Math.max(0, total - input.budget) : 0,
    warnings,
  };
}

export const buildPlans = (
  input: TripInput, route: Route, places: Place[], rules: Rule[], from: string,
  to: { name: string; lat: number; lng: number }, flight?: Flight,
): Plan[] => (["budget", "balanced", "premium"] as Tier[]).map((t) => buildPlan(t, input, route, places, rules, from, to, flight));
