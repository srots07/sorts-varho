/** EV chargers from Open Charge Map: connector types, power and whether they are reported working. */
import type { Poi } from "@vahro/core/api";
import { plugOf } from "@vahro/core/data/ev";
import { haversineKm } from "@vahro/core/engine/geo";
import type { LatLng } from "@vahro/core/engine/types";
import { getJson, HOUR } from "./http";
import { key } from "./keys";

interface Site {
  ID: number; AddressInfo: { Title: string; Latitude: number; Longitude: number };
  OperatorInfo?: { Title?: string } | null; StatusType?: { IsOperational?: boolean | null } | null; UsageCost?: string | null;
  DataProvider?: { Title?: string } | null;
  Connections?: { ConnectionType?: { Title?: string } | null; PowerKW?: number | null; Quantity?: number | null }[] | null;
}

const toPoi = (s: Site, where: Poi["where"]): Poi => ({
  id: `ocm${s.ID}`, kind: "ev", name: s.AddressInfo.Title, lat: s.AddressInfo.Latitude, lng: s.AddressInfo.Longitude, where,
  plugs: (s.Connections ?? []).map((c) => ({ plug: plugOf(c.ConnectionType?.Title ?? ""), ...(c.PowerKW ? { kw: c.PowerKW } : {}) })),
  url: `https://openchargemap.org/site/poi/details/${s.ID}`,
  detail: [
    s.StatusType?.IsOperational === false ? "Reported not working" : "",
    s.OperatorInfo?.Title?.startsWith("(") ? "" : s.OperatorInfo?.Title,
    [...new Set((s.Connections ?? []).map((c) => [c.ConnectionType?.Title, c.PowerKW ? `${c.PowerKW} kW` : "", (c.Quantity ?? 0) > 1 ? `×${c.Quantity}` : ""].filter(Boolean).join(" ")))].join(", "),
    // Typed in by contributors, so it may be old.
    s.UsageCost ? `Listed price ${s.UsageCost}` : "",
    // The data comes from many suppliers with their own licences, so each one is credited.
    s.DataProvider?.Title && !s.DataProvider.Title.startsWith("Open Charge Map") ? `Data: ${s.DataProvider.Title} via Open Charge Map` : "Data: Open Charge Map",
  ].filter(Boolean).join(" · ").replace(/\s+/g, " "),
});

/**
 * `compact` is not asked for: it replaces the names of connectors and operators with numbers.
 * Chargers within `km` of any of the points. Empty without a key.
 */
export async function chargers(points: LatLng[], km: number, where: Poi["where"]): Promise<Poi[]> {
  const k = key("OPENCHARGEMAP_API_KEY");
  if (!k) return [];
  const found = new Map<string, Poi>();
  const queue = [...points];
  let last: unknown, ok = 0;
  await Promise.all([0, 1, 2].map(async () => {
    for (let p = queue.shift(); p; p = queue.shift()) {
      const q = new URLSearchParams({ countrycode: "IN", latitude: p[0].toFixed(3), longitude: p[1].toFixed(3), distance: String(Math.ceil(km)), distanceunit: "KM", maxresults: "200" });
      try {
        for (const s of await getJson<Site[]>(`https://api.openchargemap.io/v3/poi?${q}`, { headers: { "X-API-Key": k } }, 6 * HOUR, 8_000)) {
          const poi = toPoi(s, where);
          found.set(poi.id, poi);
        }
        ok++;
      } catch (e) { last = e; }
    }
  }));
  if (!ok && points.length) throw last;
  return [...found.values()];
}

/** The same charger is often on both maps; the Open Charge Map entry says more, so it is kept. */
export const isCopy = (p: Poi, better: Poi[]) => p.kind === "ev" && better.some((b) => haversineKm([p.lat, p.lng], [b.lat, b.lng]) < 0.1);
