import type { Poi, PoiKind } from "@vahro/core/api";
import { DESTINATIONS } from "@vahro/core/data/destinations";
import { plugOf } from "@vahro/core/data/ev";
import { sampleLine, haversineKm } from "@vahro/core/engine/geo";
import type { LatLng } from "@vahro/core/engine/types";
import { chargers, isCopy } from "../providers/chargers";
import { hasOwnPlaces, nearest, ownPlaces } from "../providers/ownPlaces";
import { fame, overpass, sightKind, type OsmElement } from "../providers/overpass";
import { photon, type Search } from "../providers/photon";


const isPoint = (p: unknown): p is LatLng =>
  Array.isArray(p) && p.length === 2 && p.every((n) => typeof n === "number" && Number.isFinite(n) && Math.abs(n) <= 180);

/** Private operators, taxi ranks and parking places are often on the map as bus stands. */
const NOT_PUBLIC_BUS = /private|travels\b|tuk ?tuk|rickshaw|\bjeeps?\b|parking|^(?!.*\bbus).*\btaxi/i;
/** Clinics that cannot help after a road accident. */
const NOT_EMERGENCY = /\b(eyes?|nethralaya|netralaya|dental|dentist|teeth|skin|hair|veterinary|vet|animal|pets?|ayur\w*|homo?eo\w*|unani|siddha|fertility|ivf|physio\w*|diagnostics?|labs?)\b/i;
const isMetro = (t: Record<string, string>) => /subway|light_rail|monorail/.test(t.station ?? "");

function kindOf(t: Record<string, string>): PoiKind | null {
  if (t.amenity === "fuel") return "fuel";
  if (t.amenity === "charging_station") return "ev";
  if (t.amenity === "restaurant" || t.amenity === "cafe" || t.amenity === "fast_food") return "food";
  if (t.amenity === "toilets") return "toilet";
  if (t.tourism && /^(hotel|guest_house|hostel|motel|resort|apartment)$/.test(t.tourism)) return "hotel";
  if (t.amenity === "hospital") return "hospital";
  if (t.amenity === "police") return "police";
  if (t.railway === "station" || t.railway === "halt") return "train";
  if (t.amenity === "bus_station" || t.highway === "bus_stop") return NOT_PUBLIC_BUS.test(`${t["name:en"] ?? t.name ?? ""} ${t.operator ?? ""}`) ? null : t.highway ? "busstop" : "bus";
  if (t.aeroway === "aerodrome" && t.iata) return "airport"; // without a flight code it is an airstrip or a flying club
  if (t.amenity === "ferry_terminal") return "ferry";
  return null;
}

function toPoi(e: OsmElement, where: Poi["where"]): Poi | null {
  const t = e.tags ?? {};
  const kind = kindOf(t);
  const lat = e.lat ?? e.center?.lat, lng = e.lon ?? e.center?.lon;
  if (!kind || lat === undefined || lng === undefined) return null;
  const fuels = ["petrol", "diesel", "cng", "lpg"].filter((f) => Object.keys(t).some((k) => k.startsWith("fuel:") && t[k] === "yes" && k.includes(f === "petrol" ? "octane" : f)));
  const sockets = Object.keys(t).filter((k) => /^socket:[a-z0-9_]+$/.test(k)).map((k) => k.slice(7).replace(/_/g, " "));
  const plugs = Object.keys(t).filter((k) => /^socket:[a-z0-9_]+$/.test(k) && t[k] !== "no").map((k) => {
    const kw = parseFloat(t[`${k}:output`] ?? ""), watts = /\d\s*w$/i.test(t[`${k}:output`] ?? "");
    return { plug: plugOf(k.slice(7)), ...(kw > 0 ? { kw: watts ? kw / 1000 : kw } : {}) };
  });
  const code = t.railway && /^[A-Z]{1,5}$/.test(t.ref ?? "") ? `station code ${t.ref}` : t.iata ? `airport code ${t.iata}` : "";
  const rail = !t.railway ? "" : isMetro(t) ? "Metro" : t.railway === "halt" ? "Small halt" : "";
  const detail = [
    rail, code,
    t.brand ?? t.operator, fuels.join("/"), sockets.join(", "), t.cuisine?.replace(/[_;]/g, " "),
    t.stars ? `${t.stars} star` : "", t.opening_hours, t.phone ?? t["contact:phone"],
  ].filter(Boolean).join(" · ");
  const fallback = { fuel: "Fuel station", ev: "EV charger", food: "Eatery", toilet: "Public toilet", hotel: "Stay", hospital: "Hospital", police: "Police station", train: "Railway station", bus: "Bus stand", busstop: "Bus stop", airport: "Airport", ferry: "Ferry or boat point", sight: "Sight" }[kind];
  return { id: `${e.type}${e.id}`, kind, name: t["name:en"] ?? t.name ?? t.brand ?? fallback, lat, lng, detail, where, ...(kind === "ev" && { plugs }) };
}

const SIGHT_KM = 10, TOWN_KM = 20;
const sightPoi = (e: OsmElement, where: Poi["where"]): Poi => ({
  id: `sight${e.type}${e.id}`, kind: "sight", name: e.tags!["name:en"] ?? e.tags!.name, lat: e.lat!, lng: e.lon!, where,
  detail: `${sightKind(e.tags!)}${fame(e) ? " · well known" : ""}`,
});
const isSight = (t: Record<string, string>) => !!sightKind(t);
const sameSight = (a: Poi, b: Poi) => { const km = haversineKm([a.lat, a.lng], [b.lat, b.lng]); return km < 0.1 || (km < 2 && a.name.toLowerCase() === b.name.toLowerCase()); };
const once = (list: Poi[]) => list.filter((p, i) => !list.slice(0, i).some((q) => sameSight(p, q)));

/** Sights within 10 km of the road, without those of the two towns. The well-known ones are kept when there are too many. */
function sightsOnTheWay(line: LatLng[], routeKm: number): Poi[] {
  const ends = [line[0], line[line.length - 1]];
  const ours: Poi[] = DESTINATIONS.flatMap((d) => (d.places ?? []).map((p) => ({
    id: `sight-${d.name}-${p.name}`, kind: "sight" as const, name: p.name, lat: p.lat, lng: p.lng, where: "route" as const, detail: `${p.kind} · well known`,
  })));
  const found = ownPlaces(line, SIGHT_KM, isSight).sort((a, b) => fame(b) - fame(a)).map((e) => sightPoi(e, "route"));
  const placed = [...ours, ...found].flatMap((p) => {
    if (ends.some((q) => haversineKm(q, [p.lat, p.lng]) <= TOWN_KM)) return [];
    let at = 0, offKm = Infinity;
    line.forEach((q, i) => { const km = haversineKm(q, [p.lat, p.lng]); if (km < offKm) { offKm = km; at = i; } });
    return offKm <= SIGHT_KM ? [{ ...p, atKm: (at / (line.length - 1)) * routeKm, offKm }] : [];
  });
  return once(placed).slice(0, 200);
}

const STOP_KM = { train: 15, bus: 15, busstop: 3, ferry: 15 } as const;
/** Public transport at one end of the trip. When a hill town has no station or airport, the nearest ones are given. */
function stopsNear(at: LatLng, where: Poi["where"]): Poi[] {
  const near = (kind: keyof typeof STOP_KM) => ownPlaces([at], STOP_KM[kind], (t) => kindOf(t) === kind);
  const rail = near("train"), trains = rail.filter((e) => !isMetro(e.tags!));
  if (!trains.some((e) => e.tags!.railway === "station")) trains.push(...nearest("train", at, 300, 3, (t) => t.railway === "station" && !isMetro(t)));
  return onePerStop([
    ...trains, ...rail.filter((e) => isMetro(e.tags!)).slice(0, 30), ...nearest("airport", at, 300, 2),
    ...near("bus"), ...near("ferry"), ...near("busstop"),
  ].flatMap((e) => toPoi(e, where) ?? [])).filter((p, i, all) => all.slice(0, i).filter((q) => q.kind === p.kind).length < 80);
}
/** A stop is often on the map twice: once for each side of the road, or as a point and a building. */
const onePerStop = (list: Poi[]) => list.filter((p, i) => !list.slice(0, i).some((q) => q.kind === p.kind && q.name.toLowerCase() === p.name.toLowerCase() && haversineKm([p.lat, p.lng], [q.lat, q.lng]) < (p.kind === "busstop" ? 0.2 : 1)));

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
  // Open Charge Map runs beside the others. Without its key, or if it fails, the map's own chargers are used.
  const gap = Math.max(20, routeKm / 9);
  const better = Promise.all([
    ...(!part || part === "destination" ? [chargers([dest], 12, "destination")] : []),
    ...(!part || part === "route" ? [chargers(spaced, gap / 2 + 5, "route").then((l) => l.filter(onRoute))] : []),
  ]).then((l) => l.flat()).catch((e) => { console.error(`Open Charge Map: ${e}`); return [] as Poi[]; });
  if (hasOwnPlaces()) {
    const add = (list: OsmElement[], most: number, w: Poi["where"]) => {
      // A very long road has more fuel stations than a page can show, so they are thinned evenly.
      const step = Math.max(1, list.length / most);
      for (let i = 0; i < list.length; i += step) {
        const p = toPoi(list[Math.floor(i)], w);
        if (p && !pois.has(p.id)) pois.set(p.id, p);
      }
    };
    const of = (...kinds: PoiKind[]) => (t: Record<string, string>) => { const k = kindOf(t); return !!k && kinds.includes(k); };
    if (!part || part === "destination") {
      for (const [kind, km] of [["hotel", 6], ["food", 4], ["hospital", 12], ["police", 12], ["fuel", 12], ["ev", 12]] as const) add(ownPlaces([dest], km, of(kind)).slice(0, 150), 150, "destination");
      for (const p of stopsNear(dest, "destination")) pois.set(p.id, p);
      for (const p of once(ownPlaces([dest], TOWN_KM, isSight).sort((a, b) => fame(b) - fame(a)).map((e) => sightPoi(e, "destination"))).slice(0, 100)) pois.set(p.id, p);
    }
    if (!part || part === "route") {
      for (const p of foodStops) for (const kind of ["food", "toilet"] as const) add(ownPlaces([p], 4, of(kind)).slice(0, 40), 40, "route");
      const spots = (km: number, ...kinds: PoiKind[]) => ownPlaces(line, km, of(...kinds)).map((e) => {
        let best = 0, far = Infinity;
        line.forEach((q, i) => { const d = Math.abs(q[0] - e.lat!) + Math.abs(q[1] - e.lon!); if (d < far) { far = d; best = i; } });
        return { e, best };
      });
      const along = spots(2.5, "fuel", "ev").sort((a, b) => a.best - b.best).map((x) => x.e);
      // One hospital, eatery and toilet for about every 5 km, the one closest to the road, so the live map always knows the next one.
      for (const kind of ["hospital", "food", "toilet"] as const) {
        const taken = new Set<number>();
        add(spots(3, kind).flatMap(({ e, best }) => {
          if (kind === "hospital" && NOT_EMERGENCY.test(e.tags!["name:en"] ?? e.tags!.name ?? "")) return [];
          const part = Math.floor(((best / line.length) * routeKm) / 5);
          return taken.has(part) ? [] : (taken.add(part), [e]);
        }), 400, "route");
      }
      add(along, 1500, "route");
      for (const p of stopsNear(coords[0], "start")) pois.set(p.id, p);
      for (const p of sightsOnTheWay(line, routeKm)) pois.set(p.id, p);
      const stops = onePerStop(ownPlaces(line, 2.5, of("train", "bus", "ferry")).flatMap((e) => toPoi(e, "route") ?? [])
        .filter((p) => haversineKm(dest, [p.lat, p.lng]) > 15 && !pois.has(p.id)));
      const step = Math.max(1, stops.length / 300);
      for (let i = 0; i < stops.length; i += step) pois.set(stops[Math.floor(i)].id, stops[Math.floor(i)]);
    }
    queries.length = 0;
  }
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
  const ev = await better;
  const list = [...[...pois.values()].filter((p) => !isCopy(p, ev)), ...ev].sort((a, b) => haversineKm(coords[0], [a.lat, a.lng]) - haversineKm(coords[0], [b.lat, b.lng]));
  return Response.json({ pois: list, failed, limited });
}
