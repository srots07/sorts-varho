import type { TripData } from "@vahro/core/api";
import type { Plan } from "@vahro/core/engine/types";

/** One road part of a trip by air, as a trip of its own for the live map. */
export function airLeg(data: TripData, plan: Plan, leg: "toAirport" | "toPlace"): { data: TripData; plan: Plan } {
  const { from, to, ...legs } = data.flight!, road = legs[leg];
  const at = (a: typeof from) => ({ ...data.from, name: `${a.city} airport (${a.code})`, lat: a.lat, lng: a.lng });
  return {
    data: { ...data, ...(leg === "toAirport" ? { to: at(from) } : { from: at(to) }), route: { distanceKm: road.km, coords: road.coords, parts: road.parts, boats: road.boats } },
    plan: { ...plan, driveHours: (road.minutes * 2) / 60 },
  };
}
