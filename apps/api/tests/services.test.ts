import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { app } from "../src/app";
import { airQuality, loadStations } from "../src/providers/airQuality";
import { chargers, isCopy } from "../src/providers/chargers";
import { districtWarnings } from "../src/providers/imd";

const KEYS = ["OPENCHARGEMAP_API_KEY", "GOOGLE_MAPS_API_KEY", "FOURSQUARE_API_KEY", "MAPPLS_API_KEY", "DATA_GOV_IN_API_KEY", "IMD_API_KEY", "IMD_API_HEADER", "PAID_CALLS_PER_DAY"];
beforeEach(() => { KEYS.forEach((k) => vi.stubEnv(k, "")); vi.spyOn(console, "error").mockImplementation(() => {}); });
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

/** Answers by host and records the calls. Coordinates differ in every test, so the cache never mixes them. */
function net(answers: Record<string, unknown>) {
  const calls: { url: string; headers: Record<string, string> }[] = [];
  vi.stubGlobal("fetch", async (url: string, init?: RequestInit) => {
    calls.push({ url, headers: init?.headers as Record<string, string> });
    const a = answers[new URL(url).host];
    return a === undefined ? new Response("no", { status: 500 }) : Response.json(a);
  });
  return calls;
}
const more = (body: unknown) => app.request("/api/more-places", { method: "POST", body: JSON.stringify(body) });

describe("air quality", () => {
  const row = (station: string, latitude: string, pollutant_id: string, avg_value: string) => ({ station, latitude, longitude: "77.0", pollutant_id, avg_value, last_update: new Date(Date.now() + 5.5 * 3_600_000).toISOString().replace(/^(\d{4})-(\d\d)-(\d\d)T(.{8}).*/, "$3-$2-$1 $4") });
  it("prefers a full government station close by", async () => {
    vi.stubEnv("DATA_GOV_IN_API_KEY", "a");
    net({ "api.data.gov.in": { records: [row("Near", "20.01", "PM2.5", "NA"), row("Mid", "20.05", "PM2.5", "120"), row("Mid", "20.05", "NO2", "30"), row("Mid", "20.05", "CO", "40"), row("Far", "25", "PM2.5", "400")] } });
    await loadStations();
    expect(await airQuality({ name: "x", lat: 20, lng: 77 })).toMatchObject({ aqi: 120, scale: "India AQI", label: "Moderate" });
  });
  it("falls back to the free estimate and names its scale", async () => {
    vi.stubEnv("GOOGLE_MAPS_API_KEY", "g");
    net({ "air-quality-api.open-meteo.com": { current: { us_aqi: 117 } } });
    expect(await airQuality({ name: "x", lat: 21, lng: 77 })).toMatchObject({ aqi: 117, scale: "US AQI", label: "Unhealthy for sensitive people" });
  });
  it("does not fail a trip when nothing answers", async () => {
    net({});
    expect(await airQuality({ name: "x", lat: 22, lng: 77 })).toBeNull();
  });
});

describe("IMD warnings", () => {
  const today = new Date(Date.now() + 5.5 * 3_600_000).toISOString().slice(0, 10);
  const later = (n: number) => new Date(Date.parse(today) + n * 86_400_000).toISOString().slice(0, 10);
  const nilgiris = { District: "NILGIRIS", Date: today, Day_1: "1", Day_2: "2,4", Day_3: "16", Day_4: "1", Day_5: "1", Day1_Color: "4", Day2_Color: "3", Day3_Color: "2", Day4_Color: "4", Day5_Color: "4" };
  const ask = (lat: number, rows: unknown) => { net({ "nominatim.openstreetmap.org": { address: { state_district: "The Nilgiris" } }, "api.imd.gov.in": rows }); return districtWarnings({ name: "x", lat, lng: 76 }, today, later(2)); };

  it("is left out without a key", async () => { expect(await ask(11, [nilgiris])).toBeNull(); });
  it("gives the right day, words and colour, and refuses an uncertain district", async () => {
    vi.useFakeTimers({ now: Date.now() + 3 * 3_600_000, toFake: ["Date"] });
    vi.stubEnv("IMD_API_KEY", "i");
    try {
      const day = new Date(Date.now() + 5.5 * 3_600_000).toISOString().slice(0, 10), next = (n: number) => new Date(Date.parse(day) + n * 86_400_000).toISOString().slice(0, 10);
      net({ "nominatim.openstreetmap.org": { address: { state_district: "The Nilgiris" } }, "api.imd.gov.in": [{ ...nilgiris, Date: day }, { ...nilgiris, District: "Erode" }] });
      expect(await districtWarnings({ name: "x", lat: 12, lng: 76 }, day, next(2))).toEqual({ district: "The Nilgiris", days: [
        { date: next(1), colour: "yellow", text: "Heavy rain, Thunderstorm, lightning or squall" }, { date: next(2), colour: "orange", text: "Very heavy rain" }] });
      vi.setSystemTime(Date.now() + 3_600_000);
      net({ "nominatim.openstreetmap.org": { address: { state_district: "The Nilgiris" } }, "api.imd.gov.in": [nilgiris, nilgiris] });
      expect(await districtWarnings({ name: "x", lat: 13, lng: 76 }, day, next(2))).toBeNull();
    } finally { vi.useRealTimers(); }
  });
});

describe("EV chargers", () => {
  it("shows connector, power and status, and drops the map's copy", async () => {
    vi.stubEnv("OPENCHARGEMAP_API_KEY", "o");
    const calls = net({ "api.openchargemap.io": [{ ID: 7, AddressInfo: { Title: "Mall", Latitude: 11.4, Longitude: 76.7 }, OperatorInfo: { Title: "Tata Power" }, StatusType: { IsOperational: false }, DataProvider: { Title: "Example Networks" }, Connections: [{ ConnectionType: { Title: "CCS (Type 2)" }, PowerKW: 50, Quantity: 2 }] }] });
    const [p] = await chargers([[11.41, 76.71]], 12, "destination");
    expect(p).toMatchObject({ id: "ocm7", kind: "ev", detail: "Reported not working · Tata Power · CCS (Type 2) 50 kW ×2 · Data: Example Networks via Open Charge Map", url: "https://openchargemap.org/site/poi/details/7", plugs: [{ plug: "CCS2", kw: 50 }] });
    expect(calls[0].headers["X-API-Key"]).toBe("o");
    expect(isCopy({ ...p, id: "node1", lat: 11.4003 }, [p])).toBe(true);
    expect(isCopy({ ...p, id: "node1", lat: 11.41 }, [p])).toBe(false);
  });
});

describe("more places", () => {
  it("gives nothing, and calls nobody, without keys", async () => {
    const calls = net({});
    expect(await (await more({ lat: 11.4, lng: 76.7, kind: "hotel" })).json()).toEqual({ groups: [] });
    expect(calls).toHaveLength(0);
  });
  it("names each source, survives a broken one and stops at the daily limit", async () => {
    vi.stubEnv("GOOGLE_MAPS_API_KEY", "g"); vi.stubEnv("FOURSQUARE_API_KEY", "f"); vi.stubEnv("MAPPLS_API_KEY", "m"); vi.stubEnv("PAID_CALLS_PER_DAY", "1");
    const calls = net({
      "places.googleapis.com": { places: [{ id: "1", displayName: { text: "Lake Hotel" }, googleMapsUri: "https://maps.google.com/?cid=1", shortFormattedAddress: "Ooty" }] },
      "search.mappls.com": { suggestedLocations: [{ eLoc: "ABC123", placeName: "Hill Inn", placeAddress: "Ooty" }] },
    });
    const { groups } = await (await more({ lat: 11.4, lng: 76.7, kind: "hotel" })).json();
    expect(groups.map((g: { source: string }) => g.source)).toEqual(["Google Maps", "Mappls"]);
    const before = calls.length;
    expect(await (await more({ lat: 11.4, lng: 76.7, kind: "hotel" })).json()).toEqual({ groups: [] });
    expect(calls.length).toBe(before);
  });
  it("refuses places outside India and unknown kinds", async () => {
    expect((await more({ lat: 51.5, lng: 0, kind: "hotel" })).status).toBe(400);
    expect((await more({ lat: 11.4, lng: 76.7, kind: "x" })).status).toBe(400);
  });
});
