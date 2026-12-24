// Loads states, destinations and places into Supabase. Safe to run again.
// Usage: npm run seed            (needs .env.local)
//        npm run seed -- --dry   (counts only, sends nothing)
import { DESTINATIONS, ZONE_MONTHS } from "../packages/core/src/data/destinations.ts";
import { STATES } from "../packages/core/src/data/states.ts";

const point = (p) => `SRID=4326;POINT(${p.lng} ${p.lat})`;
const time = (m) => (m === undefined ? null : `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`);

const states = STATES.map((s) => ({ name: s.name, is_ut: !!s.ut, bus_company: s.bus, bus_url: s.url ?? null }));
const destinations = DESTINATIONS.map((d) => ({
  name: d.name, state: d.state, location: point(d), zone: d.zone,
  month_ratings: ZONE_MONTHS[d.zone], famous_food: d.food,
}));
const placeCount = DESTINATIONS.reduce((n, d) => n + (d.places?.length ?? 0), 0);

if (process.argv.includes("--dry")) {
  console.log({ states: states.length, destinations: destinations.length, places: placeCount });
  process.exit(0);
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/, "");
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) throw new Error("Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local");

async function call(path, method, body, prefer) {
  const res = await fetch(`${url}/rest/v1/${path}`, {
    method,
    headers: {
      apikey: key,
      // Older service_role keys are JWTs and also go in Authorization.
      ...(key.startsWith("eyJ") ? { Authorization: `Bearer ${key}` } : {}),
      "Content-Type": "application/json",
      ...(prefer ? { Prefer: prefer } : {}),
    },
    body: body && JSON.stringify(body),
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`${method} ${path}: ${res.status} ${text}`);
  return text ? JSON.parse(text) : null;
}

await call("states?on_conflict=name", "POST", states, "resolution=merge-duplicates");
const rows = await call("destinations?on_conflict=name,state", "POST", destinations, "resolution=merge-duplicates,return=representation");
const ids = new Map(rows.map((r) => [`${r.name}|${r.state}`, r.id]));

const SOURCE = "hand-entered, not checked";
const places = DESTINATIONS.flatMap((d) => (d.places ?? []).map((p) => ({
  destination_id: ids.get(`${d.name}|${d.state}`), name: p.name, kind: p.kind, location: point(p),
  opens: time(p.open), closes: time(p.close), minutes: p.minutes, fee: p.fee ?? null, source: SOURCE,
})));
// Replace only the rows this script created, never ones added or checked by hand.
await call(`places?source=eq.${encodeURIComponent(SOURCE)}`, "DELETE");
await call("places", "POST", places);
console.log(`Loaded ${states.length} states, ${rows.length} destinations, ${places.length} places.`);
