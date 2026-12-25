/** Turn-by-turn directions in plain words, from the route server's steps. */
import type { LatLng } from "./types";

export interface Turn {
  /** road km from the start of the route */
  km: number;
  point: LatLng;
  text: string;
  /** how far the arrow is turned: 0 straight on, 90 right, -90 left */
  angle: number;
  round?: boolean;
}
export interface Step {
  mode?: string; duration?: number; geometry?: { coordinates: [number, number][] };
  distance: number; name?: string; ref?: string; destinations?: string;
  maneuver: { type: string; modifier?: string; exit?: number; location: [number, number] };
}

const ANGLE: Record<string, number> = { straight: 0, "slight right": 45, right: 90, "sharp right": 135, uturn: 180, "sharp left": -135, left: -90, "slight left": -45 };

function wording({ type, modifier = "straight", exit }: Step["maneuver"], onto: string): string | null {
  const side = modifier.includes("left") ? "left" : modifier.includes("right") ? "right" : "";
  if (type === "depart") return onto ? `Start${onto}` : "Start driving";
  if (type === "arrive") return "You have arrived";
  if (/^(roundabout|rotary)$/.test(type)) return exit ? `At the roundabout, take exit ${exit}${onto}` : `Go through the roundabout${onto}`;
  // A new road name, leaving a roundabout and going straight on need nothing from the driver.
  if (/^(new name|notification|exit roundabout|exit rotary)$/.test(type)) return null;
  if (modifier === "uturn") return `Make a U-turn${onto}`;
  if (!side) return null;
  if (type === "fork") return `Keep ${side} at the fork${onto}`;
  if (type === "merge") return `Merge ${side}${onto}`;
  if (type === "on ramp") return `Take the ramp on the ${side}${onto}`;
  if (type === "off ramp") return `Take the exit on the ${side}${onto}`;
  if (modifier.startsWith("slight")) return `Keep ${side}${onto}`;
  if (type === "end of road") return `At the end of the road, turn ${side}${onto}`;
  return `Turn ${modifier}${onto}`;
}

/** The road numbers (or names) that make up most of the way, in the order they come. */
export function mainRoads(steps: Step[], most = 4): string[] {
  const km = new Map<string, number>();
  let all = 0;
  for (const s of steps) {
    if (s.mode === "ferry") continue;
    const ref = s.ref?.split(";").map((r) => r.trim()).find((r) => /^[A-Z]/.test(r)); // some roads carry only a bare number
    const road = ref?.replace(/^([A-Z]+)\s*(\d)/, "$1 $2") || s.name;
    all += s.distance;
    if (road && !/^\d+$/.test(road)) km.set(road, (km.get(road) ?? 0) + s.distance);
  }
  const big = [...km].filter(([, d]) => d >= all * 0.08).sort((a, b) => b[1] - a[1]).slice(0, most).map(([r]) => r);
  return [...km.keys()].filter((r) => big.includes(r));
}

export function turnsOf(steps: Step[]): Turn[] {
  let metres = 0;
  return steps.flatMap((s, i) => {
    const km = metres / 1000, { type, modifier = "straight", location } = s.maneuver;
    metres += s.distance;
    const round = /^(roundabout|rotary)$/.test(type);
    const road = round ? steps[i + 1] ?? s : s; // the road after the roundabout is on the next step
    const name = road.name || road.ref?.split(";")[0] || "", to = s.destinations?.split(":").pop()?.split(",")[0].trim();
    const text = s.mode === "ferry" && steps[i - 1]?.mode !== "ferry" ? `Take the boat${s.name ? `: ${s.name}` : ""}` : wording(s.maneuver, `${name ? ` ${type === "depart" ? "on" : "onto"} ${name}` : ""}${to ? ` towards ${to}` : ""}`);
    return text ? [{ km, point: [location[1], location[0]] as LatLng, text, angle: ANGLE[modifier] ?? 0, ...(round && { round }) }] : [];
  });
}
