import { DESTINATIONS, findDestination, SEASON_NOTE, ZONE_MONTHS } from "@vahro/core/data/destinations";
import { spotOf } from "@vahro/core/data/myPlace";
import { rulesFor } from "@vahro/core/data/rules";
import { viaOf } from "@vahro/core/engine/routes";
import { STATES } from "@vahro/core/data/states";
import { addDays, buildPlans } from "@vahro/core/engine/plan";
import type { Flight, Point, Route, TripInput } from "@vahro/core/engine/types";
import { airQuality } from "../providers/airQuality";
import { geocode } from "../providers/geocode";
import { districtWarnings } from "../providers/imd";
import { osmSights } from "../providers/overpass";
import { alertsFor } from "../providers/sachet";
import { planFlight } from "../providers/flight";
import { wayTo } from "../providers/boats";
import { forecast } from "../providers/weather";
import { parseInput } from "@vahro/core/validate";

export const locate = async (q: string): Promise<Point | null> => {
  const spot = spotOf(q);
  if (spot) return spot;
  const known = findDestination(q);
  return known ? { name: known.name, lat: known.lat, lng: known.lng, state: known.state } : geocode(q);
};

const fail = (error: string, status = 400) => Response.json({ error }, { status });

export async function planTrip(req: Request) {
  let input: TripInput;
  try {
    input = parseInput(await req.json().catch(() => null));
  } catch (e) {
    return fail(e instanceof Error ? e.message : "Bad request");
  }
  try {
    const from = await locate(input.from);
    const to = await locate(input.to);
    if (!from) return fail(`Could not find "${input.from}" in India.`);
    if (!to) return fail(`Could not find "${input.to}" in India.`);

    const keep = !spotOf(input.from) && !spotOf(input.to);
    let flight: Flight | undefined, route: Route | null;
    if (input.mode === "flight") {
      const found = await planFlight(from, to, input.air, keep);
      if (typeof found === "string") return fail(found);
      ({ flight, route } = found);
    } else route = await wayTo(from, to, keep, viaOf(input.via));
    const island = [from.state, to.state].some((s) => s === "Lakshadweep" || s?.startsWith("Andaman"));
    if (!route || (!flight && island && from.state !== to.state)) {
      return fail(`There is no road route from ${from.name} to ${to.name}. Choose “Flight” as the transport to plan it by air.`);
    }
    if (route.distanceKm < 1) return fail("Start and destination are the same place.");

    const known = findDestination(input.to);
    const notes: string[] = [];
    if (addDays(input.startDate, 1) < new Date().toISOString().slice(0, 10)) notes.push("This travel date has passed. Choose a new date before you plan around it.");
    let places = known?.places ?? [];
    if (!places.length) {
      try {
        places = await osmSights(to);
      } catch {
        notes.push("Could not load sightseeing places just now. Try again in a minute.");
      }
    }

    const month = Number(input.startDate.slice(5, 7));
    const rules = rulesFor(route.coords, to.state, month);
    const plans = buildPlans(input, route, places, rules, from.name, to, flight);
    const zone = known?.zone ?? "plains";
    const rating = ZONE_MONTHS[zone][month - 1];
    const longest = Math.max(...plans.map((p) => p.days));

    const lastDay = addDays(input.startDate, longest - 1);
    const [weather, air, warnings] = await Promise.all([forecast(to, input.startDate, lastDay), airQuality(to), districtWarnings(to, input.startDate, lastDay)]);

    return Response.json({
      input, from, to, plans, rules, notes,
      route: { distanceKm: route.distanceKm, coords: route.coords, parts: route.parts, boats: route.boats }, flight,
      places,
      weather, air, warnings, alerts: alertsFor(to, route.coords, input.startDate, lastDay),
      season: {
        rating,
        typical: !known,
        note: SEASON_NOTE[zone],
        bestMonths: [...ZONE_MONTHS[zone]].flatMap((r, i) => (r === "G" ? [i + 1] : [])),
        alternatives: rating === "G" ? [] : DESTINATIONS
          .filter((d) => ZONE_MONTHS[d.zone][month - 1] === "G")
          .map((d) => ({ name: d.name, state: d.state, km: Math.hypot(d.lat - from.lat, d.lng - from.lng) }))
          .sort((a, b) => a.km - b.km)
          .slice(0, 5),
      },
      destination: {
        curated: !!known,
        terrain: known?.terrain ?? [],
        food: known?.food ?? [],
        nearby: known?.nearby ?? [],
      },
      bus: [from.state, to.state].map((s) => STATES.find((x) => x.name === s)).filter(Boolean),
    });
  } catch (e) {
    console.error(e);
    return fail("A map service did not respond. Please try again in a minute.", 502);
  }
}
