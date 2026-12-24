import type { TripInput } from "./engine/types";

const MODES = ["car", "bike", "ev", "rental", "govt_bus", "private_bus", "train"] as const;
const FUELS = ["petrol", "diesel", "cng", "ev"] as const;

export function parseInput(body: unknown): TripInput {
  const b = (body ?? {}) as Record<string, unknown>;
  const text = (k: string) => {
    const v = String(b[k] ?? "").trim();
    if (!v || v.length > 80) throw new Error(`Please fill in "${k}".`);
    return v;
  };
  const num = (k: string, min: number, max: number) => {
    const v = Number(b[k]);
    if (!Number.isFinite(v) || v < min || v > max) throw new Error(`"${k}" must be between ${min} and ${max}.`);
    return v;
  };
  const pick = <T extends string>(k: string, list: readonly T[]) => {
    const v = b[k] as T;
    if (!list.includes(v)) throw new Error(`Unknown ${k}.`);
    return v;
  };
  const startDate = text("startDate");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(startDate) || Number.isNaN(Date.parse(startDate))) throw new Error("Choose a travel date.");
  const startTime = text("startTime");
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(startTime)) throw new Error("Choose a start time.");

  const input: TripInput = {
    from: text("from"), to: text("to"), startDate, startTime,
    days: Math.round(num("days", 1, 15)),
    men: Math.round(num("men", 0, 30)), women: Math.round(num("women", 0, 30)),
    children: Math.round(num("children", 0, 30)), seniors: Math.round(num("seniors", 0, 30)),
    mode: pick("mode", MODES), fuel: pick("fuel", FUELS),
    mileage: num("mileage", 2, 150), tank: num("tank", 3, 200),
    fuelPrice: num("fuelPrice", 1, 300), budget: num("budget", 0, 10_000_000),
  };
  if (input.men + input.women + input.seniors < 1) throw new Error("At least one adult must travel.");
  return input;
}
