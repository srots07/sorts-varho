/**
 * Official disaster alerts from SACHET, the public feed of the National Disaster Management Authority. It needs no key and
 * carries the warnings of IMD, the states and the avalanche centre. Every alert has its exact area, so a route can be checked too.
 */
import type { OfficialAlert } from "@vahro/core/api";
import { sampleLine } from "@vahro/core/engine/geo";
import type { LatLng, Point } from "@vahro/core/engine/types";
import { HOUR } from "./http";

const BASE = "https://sachet.ndma.gov.in/cap_public_website/";
const RELOAD = 9 * 60_000, TOO_OLD = HOUR;
interface Raw { identifier: number; effective_start_time: string; effective_end_time: string; disaster_type: string; area_description: string; warning_message: string; severity_color: string; alert_source: string }
interface Area { box: [number, number, number, number]; ring: LatLng[] }
interface Alert { from: number; to: number; colour: OfficialAlert["colour"]; type: string; text: string; area: string; by: string; areas: Area[] }

let alerts: Alert[] = [];
let loadedAt = 0, asked = 0;
/** Some alert has no known area, so "no alert here" cannot be promised. */
let incomplete = false;
let loading: Promise<void> | null = null;
let shapes = new Map<number, Area[]>();

const get = async (path: string) => {
  const res = await fetch(BASE + path, { headers: { "User-Agent": "sorts-vahro-dev/0.1" }, signal: AbortSignal.timeout(20_000) });
  if (!res.ok) throw new Error(`SACHET returned ${res.status}`);
  return res;
};

const MONTHS = "JanFebMarAprMayJunJulAugSepOctNovDec";
/** "Sun Dec 27 00:00:00 IST 2026" */
export function indianTime(text: string) {
  const m = /^\w{3} (\w{3}) (\d\d) (\d\d:\d\d:\d\d) IST (\d{4})$/.exec(text);
  return m ? Date.parse(`${m[4]}-${String(MONTHS.indexOf(m[1]) / 3 + 1).padStart(2, "0")}-${m[2]}T${m[3]}+05:30`) : NaN;
}

function readAreas(xml: string): Area[] {
  return [...xml.matchAll(/<polygon>([^<]+)<\/polygon>/g)].flatMap(([, text]) => {
    const all = text.trim().split(/\s+/).map((p) => p.split(",").map(Number) as LatLng).filter((p) => p.length === 2 && p.every(Number.isFinite));
    const step = Math.ceil(all.length / 500), ring = all.filter((_, i) => i % step === 0); // district outlines are far finer than needed
    if (ring.length < 3) return [];
    const lat = ring.map((p) => p[0]), lng = ring.map((p) => p[1]);
    return [{ box: [Math.min(...lat), Math.min(...lng), Math.max(...lat), Math.max(...lng)], ring }];
  });
}
const inside = (p: LatLng, { box, ring }: Area) => {
  if (p[0] < box[0] || p[0] > box[2] || p[1] < box[1] || p[1] > box[3]) return false;
  let hit = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [a, b] = ring[i], [c, d] = ring[j];
    if (b > p[1] !== d > p[1] && p[0] < ((c - a) * (p[1] - b)) / (d - b) + a) hit = !hit;
  }
  return hit;
};

/** Runs in the background, so nobody waits for the feed. */
export function loadAlerts(): Promise<void> {
  if (loading || Date.now() - asked < RELOAD) return loading ?? Promise.resolve();
  asked = Date.now();
  loading = (async () => {
    const raw = (await (await get("FetchAllAlertDetails")).json()) as Raw[];
    const next = new Map<number, Area[]>(), queue = [...raw];
    await Promise.all([0, 1, 2].map(async () => {
      for (let r = queue.shift(); r; r = queue.shift()) {
        try { next.set(r.identifier, shapes.get(r.identifier) ?? readAreas(await (await get(`FetchPolygonXMLFile?identifier=${r.identifier}`)).text())); } catch (e) { console.error(`Alert area: ${e}`); }
      }
    }));
    incomplete = raw.some((r) => !next.get(r.identifier)?.length);
    shapes = next;
    alerts = raw.map((r) => ({
      from: indianTime(r.effective_start_time), to: indianTime(r.effective_end_time), areas: next.get(r.identifier) ?? [],
      colour: r.severity_color === "red" || r.severity_color === "orange" ? r.severity_color : "yellow",
      type: r.disaster_type === "Pre Fire" ? "Forest fire risk" : r.disaster_type, text: r.warning_message.trim(), area: r.area_description, by: r.alert_source,
    }));
    loadedAt = Date.now();
  })().catch((e) => { asked = Date.now() - RELOAD + 60_000; throw e; }).finally(() => { loading = null; });
  return loading;
}

const ORDER = { red: 0, orange: 1, yellow: 2 };
/** Alerts for the travel dates at the destination or on the road. null: the feed is not available, which is not the same as "no alert". */
export function alertsFor(to: Point, road: LatLng[], start: string, end: string): OfficialAlert[] | null {
  loadAlerts().catch((e) => console.error(`SACHET: ${e}`));
  if (Date.now() - loadedAt > TOO_OLD) return null;
  const first = Date.parse(`${start}T00:00:00+05:30`), last = Date.parse(`${end}T23:59:59+05:30`);
  const line = sampleLine(road, 5, 700), here: LatLng = [to.lat, to.lng];
  const found = alerts.filter((a) => a.from <= last && a.to >= Math.max(first, Date.now())).flatMap((a): OfficialAlert[] => {
    const where = a.areas.some((s) => inside(here, s)) ? "destination" : a.areas.some((s) => line.some((p) => inside(p, s))) ? "route" : null;
    return where ? [{ where, colour: a.colour, type: a.type, text: a.text, area: a.area, by: a.by, from: new Date(a.from).toISOString(), to: new Date(a.to).toISOString() }] : [];
  }).sort((a, b) => ORDER[a.colour] - ORDER[b.colour]).slice(0, 12);
  return found.length || !incomplete ? found : null;
}
