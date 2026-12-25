/** Our own list of India's towns, made by scripts/build-towns.py from GeoNames. It works when the free name services do not. */
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { haversineKm } from "@vahro/core/engine/geo";
import { nearLine } from "@vahro/core/engine/routes";
import type { LatLng, Point } from "@vahro/core/engine/types";

/** name, state, position, people, other spellings; the biggest town first */
type Row = [string, string, number, number, number, string[]];
let rows: Row[] | undefined;

/** Well-known island places that GeoNames leaves out. */
const EXTRA: Row[] = [["Gangasagar", "West Bengal", 21.6376, 88.0766, 20_000, ["ganga sagar", "sagar island"]],
  ["St Mary's Island", "Karnataka", 13.3797, 74.6725, 20_000, ["st marys island", "st. mary's island", "st mary's islands", "st. mary's islands", "st. marys island", "malpe island"]]];
function load(): Row[] {
  if (rows) return rows;
  try { rows = JSON.parse(gunzipSync(readFileSync(new URL("../../data/towns.gz", import.meta.url))).toString("utf8")) as Row[]; rows.push(...EXTRA); } catch (e) {
    console.error(`No own towns file, so only the free name services are used: ${e}`);
    rows = [];
  }
  return rows;
}

const BIG = 20_000;
const clean = (s: string) => s.trim().toLowerCase().replace(/\s+/g, " ");

/**
 * A town by name, such as "Trichy" or "Aurangabad, Bihar". `sure` is false for a small town without its state:
 * something better known, such as a waterfall or a temple, may have the same name.
 */
export function findTown(query: string): { point: Point; sure: boolean } | null {
  const [name, ...rest] = clean(query).split(",").map((s) => s.trim()).filter((s) => s && s !== "india");
  if (!name || rest.length > 1) return null;
  const state = rest[0]?.replace("&", "and");
  // With anything but a state after the comma it is a part of a town, which this list does not have.
  const list = load().filter((r) => !state || r[1].toLowerCase() === state);
  const row = list.find((r) => r[0].toLowerCase() === name && r[4] >= BIG) ?? list.find((r) => r[0].toLowerCase() === name || r[5].includes(name));
  return row ? { point: { name: row[0], lat: row[2], lng: row[3], state: row[1] || undefined }, sure: !!state || row[4] >= BIG } : null;
}

/** The biggest town that this road passes and the others do not, away from both ends. */
export function townOnlyOn(line: LatLng[], others: LatLng[][], endKm: number): string | null {
  const near = nearLine(line, 4), elsewhere = others.map((o) => nearLine(o, 7)), ends = [line[0], line[line.length - 1]];
  const row = load().find((r) => {
    const p: LatLng = [r[2], r[3]];
    return near(p) && ends.every((e) => haversineKm(e, p) > endKm) && !elsewhere.some((test) => test(p));
  });
  return row?.[0] ?? null;
}

/** The town people would name for a position: the biggest one close by, otherwise the nearest within `km`. */
export function townNear(p: LatLng, km = 25): string | null {
  const near = load().map((r) => ({ r, d: Math.abs(r[2] - p[0]) > 0.5 || Math.abs(r[3] - p[1]) > 0.5 ? Infinity : haversineKm(p, [r[2], r[3]]) })).filter((x) => x.d <= km);
  const close = near.find((x) => x.d <= 8); // the list starts with the biggest
  return (close ?? near.sort((a, b) => a.d - b.d)[0])?.r[0] ?? null;
}
