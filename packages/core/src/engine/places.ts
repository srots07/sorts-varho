/** Loads fuel, food, stays and emergency points for a planned trip, for the website and the app. */
import type { Poi, PoiState, TripData } from "../api";

/** The places kept before, plus the new ones, each once. Later lists win. */
export const mergePlaces = (...lists: Poi[][]) => [...new Map(lists.flat().map((p) => [p.id, p])).values()];

/**
 * Asks for the destination and the route separately and reports each as soon as it arrives.
 * `ask` sends one request; `before` are places already on the screen, kept until better ones come.
 */
export async function loadPlaces(
  trip: TripData, ask: (body: unknown) => Promise<PoiState>, show: (state: PoiState) => void, before: Poi[] = [],
): Promise<void> {
  const stops = trip.plans[1].schedule.flatMap((d) => d.items)
    .filter((i) => ["breakfast", "lunch", "tea"].includes(i.type) && (i.km ?? 0) > 0).map((i) => i.point);
  // By air there is only the road after the flight to look along; its start is an airport, not home.
  const coords = trip.flight?.toPlace.coords ?? trip.route.coords;
  let pois = before, failed = 0, limited = false;
  show({ loading: true, pois, failed });
  await Promise.all(["destination", "route"].map(async (part) => {
    try {
      const got = await ask({ coords, stops, part });
      if (trip.flight) got.pois = got.pois.filter((p) => p.where !== "start");
      failed += got.failed;
      limited ||= !!got.limited;
      // Destination places win when both parts have the same one.
      pois = part === "destination" ? mergePlaces(pois, got.pois) : mergePlaces(got.pois, pois);
    } catch { failed++; }
    show({ loading: true, pois, failed: 0 });
  }));
  show({ loading: false, pois, failed, limited });
}
