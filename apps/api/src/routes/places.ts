import type { Poi, PoiKind } from "@vahro/core/api";
import { sampleLine, haversineKm } from "@vahro/core/engine/geo";
import type { LatLng } from "@vahro/core/engine/types";
import { overpass, type OsmElement } from "../providers/overpass";
import { photon, type Search } from "../providers/photon";


const isPoint = (p: unknown): p is LatLng =>
  Array.isArray(p) && p.length === 2 && p.every((n) => typeof n === "number" && Number.isFinite(n) && Math.abs(n) <= 180);

function kindOf(t: Record<string, string>): PoiKind | null {
  if (t.amenity === "fuel") return "fuel";
  if (t.amenity === "charging_station") return "ev";
  if (t.amenity === "restaurant" || t.amenity === "cafe" || t.amenity === "fast_food") return "food";
  if (t.amenity === "toilets") return "toilet";
  if (t.tourism && /^(hotel|guest_house|hostel|motel|resort|apartment)$/.test(t.tourism)) return "hotel";
  if (t.amenity === "hospital") return "hospital";
  if (t.amenity === "police") return "police";
  return null;
}

function toPoi(e: OsmElement, where: Poi["where"]): Poi | null {
  const t = e.tags ?? {};
  const kind = kindOf(t);
  const lat = e.lat ?? e.center?.lat, lng = e.lon ?? e.center?.lon;
  if (!kind || lat === undefined || lng === undefined) return null;
  const fuels = ["petrol", "diesel", "cng", "lpg"].filter((f) => Object.keys(t).some((k) => k.startsWith("fuel:") && t[k] === "yes" && k.includes(f === "petrol" ? "octane" : f)));
  const sockets = Object.keys(t).filter((k) => /^socket:[a-z0-9_]+$/.test(k)).map((k) => k.slice(7).replace(/_/g, " "));
  const detail = [
    t.brand ?? t.operator, fuels.join("/"), sockets.join(", "), t.cuisine?.replace(/[_;]/g, " "),
    t.stars ? `${t.stars} star` : "", t.opening_hours, t.phone ?? t["contact:phone"],
  ].filter(Boolean).join(" · ");
  const fallback = { fuel: "Fuel station", ev: "EV charger", food: "Eatery", toilet: "Public toilet", hotel: "Stay", hospital: "Hospital", police: "Police station" }[kind];
  return { id: `${e.type}${e.id}`, kind, name: t["name:en"] ?? t.name ?? t.brand ?? fallback, lat, lng, detail, where };
}

export async function findPlaces(req: Request) {
  const body = await req.json().catch(() => null);
  const coords: unknown = body?.coords;
  const stops: unknown = body?.stops;
  if (!Array.isArray(coords) || coords.length < 2 || coords.length > 2000 || !coords.every(isPoint))
    return Response.json({ error: "Route missing" }, { status: 400 });
  // The website asks for the two parts separately, so the quicker one shows first.
  const part: unknown = body.part;
  const foodStops = Array.isArray(stops) ? stops.filter(isPoint).slice(0, 8) : [];
  const dest = coords[coords.length - 1];

  const near = (r: number, p: LatLng) => `(around:${r},${p[0].toFixed(4)},${p[1].toFixed(4)})`;

  // Small boxes along the road are far cheaper for Overpass than one long "around" line.
  const rough = sampleLine(coords, 8, 120);
  const boxes: string[] = [];
  for (let i = 0; i < rough.length - 1; i += 4) {
    const part = rough.slice(i, i + 5);
    const lat = part.map((p) => p[0]), lng = part.map((p) => p[1]);
    boxes.push([Math.min(...lat) - 0.02, Math.min(...lng) - 0.02, Math.max(...lat) + 0.02, Math.max(...lng) + 0.02].map((n) => n.toFixed(4)).join(","));
  }
  const line = sampleLine(coords, 1, 3000);
  const onRoute = (p: Poi) => line.some((q) => haversineKm(q, [p.lat, p.lng]) <= 2.5);
  const union = (parts: string[]) => `(${parts.join("")});out center 1500;`;

  const FUEL = ["amenity:fuel", "amenity:charging_station"], EAT = ["amenity:restaurant", "amenity:cafe", "amenity:fast_food"];
  const at = (points: LatLng[], km: number, ...groups: string[][]): Search[] => points.flatMap((p) => groups.map((tags) => ({ at: p, km, tags })));
  // Evenly spaced points for the backup search, never more than 10.
  const routeKm = line.reduce((sum, p, i) => (i ? sum + haversineKm(line[i - 1], p) : 0), 0);
  const spaced = sampleLine(coords, Math.max(20, routeKm / 9), 10);

  // Separate queries so one slow category does not blank the others. The heavy one is last.
  // Each has a smaller backup search, for when the main map servers are busy.
  const queries: { where: Poi["where"]; q: string; backup: Search[] }[] = [
    { where: "destination", q: union([`nw["tourism"~"^(hotel|guest_house|hostel|motel|resort|apartment)$"]["name"]${near(6000, dest)};`]),
      backup: at([dest], 6, ["hotel", "guest_house", "hostel", "motel", "resort", "apartment"].map((v) => `tourism:${v}`)) },
    { where: "destination", q: union(["restaurant", "cafe"].map((v) => `nw["amenity"="${v}"]["name"]${near(4000, dest)};`)),
      backup: at([dest], 4, EAT.slice(0, 2)) },
    { where: "destination", q: union(["hospital", "police", "fuel", "charging_station"].map((v) => `nw["amenity"="${v}"]${near(12000, dest)};`)),
      backup: at([dest], 12, ["amenity:hospital"], ["amenity:police"], FUEL) },
    { where: "route", q: union(boxes.flatMap((x) => [`nw["amenity"="fuel"](${x});`, `nw["amenity"="charging_station"](${x});`])),
      backup: at(spaced, 15, FUEL) },
  ];
  if (foodStops.length) queries.splice(3, 0, {
    where: "route", q: union(foodStops.flatMap((p) => ["restaurant", "cafe", "fast_food", "toilets"].map((v) => `nw["amenity"="${v}"]${near(4000, p)};`))),
    backup: at(foodStops.slice(0, 5), 4, EAT, ["amenity:toilets"]),
  });

  const deadline = Date.now() + 20_000;
  const pois = new Map<string, Poi>();
  let failed = 0;
  let limited = false;
  // One at a time: the public servers limit parallel requests.
  for (const { where, q, backup } of queries) {
    if (part && part !== where) continue;
    try {
      const found = await overpass(q, deadline).catch((e) => {
        console.error(`Using the backup place search: ${e}`);
        limited = true;
        return photon(backup, deadline + 20_000);
      });
      for (const e of found) {
        const p = toPoi(e, where);
        // The search area reaches well off the road, so keep only what is close to it.
        const isRouteFuel = where === "route" && (p?.kind === "fuel" || p?.kind === "ev");
        if (p && !pois.has(p.id) && (!isRouteFuel || onRoute(p))) pois.set(p.id, p);
      }
    } catch (e) {
      console.error(`Places did not load: ${e}`);
      failed++;
    }
  }
  const list = [...pois.values()].sort((a, b) => haversineKm(coords[0], [a.lat, a.lng]) - haversineKm(coords[0], [b.lat, b.lng]));
  return Response.json({ pois: list, failed, limited });
}
