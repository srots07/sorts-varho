/** Directions for the live map, and the name of the place where the visitor is. Neither is ever written to disk. */
import type { Directions } from "@vahro/core/api";
import { placeWithSpot } from "@vahro/core/data/myPlace";
import { viaOf } from "@vahro/core/engine/routes";
import type { LatLng } from "@vahro/core/engine/types";
import { nameOf } from "../providers/geocode";
import { wayTo } from "../providers/boats";

const isPoint = (p: unknown): p is LatLng => Array.isArray(p) && p.length === 2 && p.every((n) => typeof n === "number" && Number.isFinite(n));
/** Roughly India with its islands. */
const nearIndia = ([lat, lng]: LatLng) => lat > 6 && lat < 37.5 && lng > 68 && lng < 97.5;
const fail = (error: string, status = 400) => Response.json({ error }, { status });

export async function directions(req: Request) {
  const { from, to, via, heading } = (await req.json().catch(() => null)) ?? {};
  if (!isPoint(from) || !isPoint(to)) return fail("Position missing");
  if (!nearIndia(from) || !nearIndia(to)) return fail("Directions work only inside India.");
  try {
    const r = await wayTo({ name: "", lat: from[0], lng: from[1] }, { name: "", lat: to[0], lng: to[1] }, false, viaOf(via),
      typeof heading === "number" && heading >= 0 && heading <= 360 ? heading : undefined);
    if (!r) return fail("There is no road from here.");
    return Response.json({ distanceKm: r.distanceKm, coords: r.fine ?? r.coords, turns: r.turns ?? [], parts: r.parts, boats: r.boats } satisfies Directions);
  } catch {
    return fail("The route service is busy. Please try again in a moment.", 503);
  }
}

export async function whereAmI(req: Request) {
  const { at } = (await req.json().catch(() => null)) ?? {};
  if (!isPoint(at)) return fail("Position missing");
  if (!nearIndia(at)) return fail("Your location is outside India. Please type a starting place.");
  const place = await nameOf(at).catch(() => ({ name: "Your location", india: true }));
  if (!place.india) return fail("Your location is outside India. Please type a starting place.");
  return Response.json({ from: placeWithSpot(place.name, at[0], at[1]) });
}
