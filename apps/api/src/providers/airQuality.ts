/**
 * Air quality now. The nearest government station is best, then Google, then the free
 * Open-Meteo estimate, which needs no key. India and US numbers are different scales, so the scale is always named.
 */
import type { AirQuality } from "@vahro/core/api";
import { haversineKm } from "@vahro/core/engine/geo";
import type { Point } from "@vahro/core/engine/types";
import { getJson, HOUR } from "./http";
import { key, spend } from "./keys";

const level = (aqi: number, limits: number[], words: string[]) => words[limits.findIndex((l) => aqi <= l)] ?? words[words.length - 1];
const india = (aqi: number) => level(aqi, [50, 100, 200, 300, 400], ["Good", "Satisfactory", "Moderate", "Poor", "Very poor", "Severe"]);
const us = (aqi: number) => level(aqi, [50, 100, 150, 200, 300], ["Good", "Moderate", "Unhealthy for sensitive people", "Unhealthy", "Very unhealthy", "Hazardous"]);

const STATION_KM = 10; // further away can be another town, or the plains below a hill station
type Row = Record<string, string>;
/**
 * Central Pollution Control Board stations, published on data.gov.in every hour. One row for each pollutant.
 * The server needs up to a minute for the list, so it is fetched in the background and nobody waits for it.
 */
const RELOAD = HOUR / 2, TOO_OLD = 4 * HOUR;
let rows: Row[] = [];
let asked = 0;
let loading: Promise<void> | null = null;

export function loadStations(): Promise<void> {
  const k = key("DATA_GOV_IN_API_KEY");
  if (!k || Date.now() - asked < RELOAD) return loading ?? Promise.resolve();
  asked = Date.now();
  loading = getJson<{ records: Row[] }>(`https://api.data.gov.in/resource/3b01bcb8-0b14-4abf-b6f2-c1bfd384ba69?api-key=${encodeURIComponent(k)}&format=json&limit=5000`, undefined, 0, 120_000)
    .then((d) => { rows = d.records; })
    .catch((e) => { asked = Date.now() - RELOAD + 5 * 60_000; throw e; }) // try again in five minutes
    .finally(() => { loading = null; });
  return loading;
}

/** "25-12-2026 11:00:00", Indian time */
const readAt = (text = "") => {
  const m = /^(\d\d)-(\d\d)-(\d{4}) (\d\d):(\d\d)/.exec(text);
  return m ? Date.parse(`${m[3]}-${m[2]}-${m[1]}T${m[4]}:${m[5]}:00+05:30`) : NaN;
};

export async function stationAir(at: Point): Promise<AirQuality | null> {
  if (!key("DATA_GOV_IN_API_KEY")) return null;
  loadStations().catch((e) => console.error(`Air stations: ${e}`));
  const stations = new Map<string, { km: number; at: string; parts: Map<string, number> }>();
  for (const r of rows) {
    if (!(Date.now() - readAt(r.last_update) < TOO_OLD)) continue;
    const km = haversineKm([at.lat, at.lng], [Number(r.latitude), Number(r.longitude)]);
    const value = Number(r.avg_value ?? r.pollutant_avg);
    if (!(km <= STATION_KM) || !(value > 0)) continue;
    const s = stations.get(r.station) ?? { km, at: r.last_update, parts: new Map() };
    s.parts.set(r.pollutant_id.toUpperCase(), value);
    stations.set(r.station, s);
  }
  // The board's own rule: at least three pollutants, one of them dust. The highest one is the index.
  const best = [...stations].filter(([, s]) => s.parts.size >= 3 && (s.parts.has("PM2.5") || s.parts.has("PM10"))).sort((a, b) => a[1].km - b[1].km)[0];
  if (!best) return null;
  const aqi = Math.max(...best[1].parts.values());
  return { aqi, scale: "India AQI", label: india(aqi), source: `CPCB station ${best[0]}, ${Math.round(best[1].km)} km away, ${best[1].at.slice(11, 16)}`, url: "https://airquality.cpcb.gov.in/AQI_India/" };
}

export async function googleAir(at: Point): Promise<AirQuality | null> {
  const k = key("GOOGLE_MAPS_API_KEY");
  if (!k) return null;
  spend("Google Air Quality");
  // Google does not allow its answers to be stored, so nothing is cached here.
  const { indexes } = await getJson<{ indexes?: { code: string; aqi?: number; category: string }[] }>("https://airquality.googleapis.com/v1/currentConditions:lookup", {
    method: "POST", headers: { "Content-Type": "application/json", "X-Goog-Api-Key": k },
    body: JSON.stringify({ location: { latitude: at.lat, longitude: at.lng }, extraComputations: ["LOCAL_AQI"], languageCode: "en" }),
  }, 0, 7_000);
  const local = indexes?.find((i) => i.code === "ind_cpcb" && i.aqi !== undefined);
  return local ? { aqi: local.aqi!, scale: "India AQI", label: india(local.aqi!), source: "Google Maps", url: "https://www.google.com/maps" } : null;
}

export async function openMeteoAir(at: Point): Promise<AirQuality | null> {
  const { current } = await getJson<{ current: { us_aqi: number | null } }>(`https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${at.lat}&longitude=${at.lng}&current=us_aqi&timezone=Asia%2FKolkata`, undefined, HOUR, 7_000);
  const aqi = current.us_aqi;
  return aqi === null ? null : { aqi: Math.round(aqi), scale: "US AQI", label: us(aqi), source: "Open-Meteo estimate (CAMS)", url: "https://open-meteo.com/en/docs/air-quality-api" };
}

export async function airQuality(at: Point): Promise<AirQuality | null> {
  for (const ask of [stationAir, googleAir, openMeteoAir]) {
    try {
      const air = await ask(at);
      if (air) return air;
    } catch (e) {
      console.error(`Air quality: ${e}`);
    }
  }
  return null;
}
