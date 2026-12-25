/** "npm run check:apis": makes one real call to every outside service and says which ones work. */
import "./certificates";
import type { Point } from "@vahro/core/engine/types";
import { googleAir, loadStations, openMeteoAir, stationAir } from "./providers/airQuality";
import { getJson } from "./providers/http";
import { key, type KeyName } from "./providers/keys";
import { loadAlerts } from "./providers/sachet";
import { ownPlaces } from "./providers/ownPlaces";

const delhi: Point = { name: "New Delhi", lat: 28.6139, lng: 77.209 };
const k = (name: KeyName) => key(name)!;
const some = (list: unknown[] | undefined) => { if (!list?.length) throw new Error("answered, but with nothing in it"); return `${list.length} found`; };
const air = (a: { aqi: number; scale: string } | null) => { if (!a) throw new Error("answered, but with no usable reading"); return `Delhi ${a.aqi} (${a.scale})`; };

const tests: [string, KeyName | null, () => Promise<string>][] = [
  ["Open-Meteo weather", null, async () => { await getJson("https://api.open-meteo.com/v1/forecast?latitude=28.6&longitude=77.2&daily=temperature_2m_max"); return "forecast"; }],
  ["Open-Meteo air quality", null, async () => air(await openMeteoAir(delhi))],
  ["OSRM routes", null, async () => { await getJson("https://router.project-osrm.org/route/v1/driving/77.2,28.6;77.3,28.6?overview=false"); return "route"; }],
  ["OSRM routes (backup)", null, async () => { await getJson("https://routing.openstreetmap.de/routed-car/route/v1/driving/77.2,28.6;77.3,28.6?overview=false"); return "route"; }],
  ["Own India places", null, async () => some(ownPlaces([[28.61, 77.2]], 5, (t) => t.amenity === "hospital"))],
  ["Official alerts (NDMA)", null, async () => { await loadAlerts(); return "alerts and their areas"; }],
  ["Photon places", null, async () => some((await getJson<{ features: unknown[] }>("https://photon.komoot.io/api?q=Ooty&limit=1")).features)],
  ["Nominatim places", null, async () => some(await getJson<unknown[]>("https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&q=Ooty"))],
  ["OpenFreeMap map", null, async () => { await getJson("https://tiles.openfreemap.org/styles/liberty"); return "map style"; }],
  ["Open Charge Map", "OPENCHARGEMAP_API_KEY", async () => some(await getJson<unknown[]>("https://api.openchargemap.io/v3/poi?countrycode=IN&latitude=28.61&longitude=77.2&distance=20&distanceunit=KM&maxresults=5", { headers: { "X-API-Key": k("OPENCHARGEMAP_API_KEY") } }))],
  ["data.gov.in (CPCB air)", "DATA_GOV_IN_API_KEY", async () => { await loadStations(); return air(await stationAir(delhi)); }],
  ["IMD warnings", "IMD_API_KEY", async () => {
    const header = process.env.IMD_API_HEADER?.trim() || "X-API-KEY";
    const reply = await getJson<unknown[] | { data?: unknown[] }>("https://api.imd.gov.in/api/v1/districtwarning", { headers: { [header]: header.toLowerCase() === "authorization" ? `Bearer ${k("IMD_API_KEY")}` : k("IMD_API_KEY") } });
    return some(Array.isArray(reply) ? reply : reply.data);
  }],
  ["Google Air Quality", "GOOGLE_MAPS_API_KEY", async () => air(await googleAir(delhi))],
  ["Google Places", "GOOGLE_MAPS_API_KEY", async () => some((await getJson<{ places?: unknown[] }>("https://places.googleapis.com/v1/places:searchNearby", {
    method: "POST", headers: { "Content-Type": "application/json", "X-Goog-Api-Key": k("GOOGLE_MAPS_API_KEY"), "X-Goog-FieldMask": "places.id" },
    body: JSON.stringify({ includedTypes: ["lodging"], maxResultCount: 1, locationRestriction: { circle: { center: { latitude: 28.61, longitude: 77.2 }, radius: 3000 } } }),
  }, 0)).places)],
  ["Foursquare", "FOURSQUARE_API_KEY", async () => some((await getJson<{ results: unknown[] }>("https://places-api.foursquare.com/places/search?query=hotel&ll=28.61,77.2&limit=1&fields=fsq_place_id", { headers: { Authorization: `Bearer ${k("FOURSQUARE_API_KEY")}`, "X-Places-Api-Version": "2025-06-17" } }, 0)).results)],
  ["Mappls", "MAPPLS_API_KEY", async () => some((await getJson<{ suggestedLocations?: unknown[] }>(`https://search.mappls.com/search/places/nearby/json?keywords=hotel&refLocation=28.61,77.2&access_token=${encodeURIComponent(k("MAPPLS_API_KEY"))}`, undefined, 0)).suggestedLocations)],
];

const lines = await Promise.all(tests.map(async ([name, needs, test]) => {
  if (needs && !key(needs)) return `-  ${name.padEnd(24)} not set up: add ${needs} to .env.local`;
  try { return `OK ${name.padEnd(24)} ${await test()}`; } catch (e) { return `X  ${name.padEnd(24)} ${e instanceof Error ? e.message : e}`; }
}));
console.log(lines.join("\n"));
process.exitCode = lines.some((l) => l.startsWith("X")) ? 1 : 0;
