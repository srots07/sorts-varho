import { MODE_NAMES } from "../data/tripForm";
import { rupees } from "../data/tripView";
import { estimateCost, RATES, RESERVE, travellers } from "./budget";
import { isSelfDrive } from "./drive";
import { MOST_FRIENDS, type Payment } from "./split";
import type { CostId, CostLine, Mode, Plan, Tier, TripInput } from "./types";

/** The traveller's own prices. For lines with a rate it is the price of one (a room a night), otherwise the whole amount. */
export type Edits = Partial<Record<CostId, number>>;
export interface Spend {
  id: string; date: string; kind: CostId; note: string; amount: number;
  /** the friend who paid, and everyone it was for */
  by?: string; for?: string[];
}
/** What one traveller changed and spent on one trip. */
export interface MyBudget {
  /** a new total budget, used while the search form still says `was` */
  limit?: { was: number; now: number };
  edits: Record<string, Edits>;
  spent: Spend[];
  /** everyone who shares the costs, the traveller too */
  friends: string[];
  /** what friends already gave each other */
  paid: Payment[];
}

export const EMPTY: MyBudget = { edits: {}, spent: [], friends: [], paid: [] };
export const MOST = 10_000_000;

/** What money can be spent on, in the order of the cost list. */
export const KINDS: [CostId, string][] = [
  ["travel", "Fuel, charging or tickets"], ["toll", "Tolls"], ["parking", "Parking"], ["rent", "Vehicle rent"], ["transfer", "Airport taxi"], ["ferry", "Boat tickets"], ["local", "Local taxi and bus"],
  ["stay", "Hotel"], ["food", "Food"], ["entry", "Entry tickets"], ["fun", "Activities"], ["other", "Shopping and other"],
];

/** An amount typed by the traveller, or null when it is not usable. */
export function amountOf(text: string): number | null {
  const clean = text.replace(/[₹,\s]/g, "");
  if (!/^\d+(\.\d+)?$/.test(clean)) return null;
  const n = Math.round(Number(clean) * 100) / 100;
  return n <= MOST ? n : null;
}

/** Spending belongs to the trip, so it stays when the vehicle or the number of people changes. */
export const tripKey = (i: TripInput) => [i.from, i.to].map((s) => s.trim().toLowerCase()).concat(i.startDate).join("|");
/** Changed prices belong to one plan of one kind of trip. */
export const editKey = (i: TripInput, tier: Tier) => [tier, i.days, i.men, i.women, i.children, i.seniors, i.mode, i.fuel].join("|");
export const limitOf = (i: TripInput, mine: MyBudget) => (mine.limit?.was === i.budget ? mine.limit.now : i.budget);

const sum = (lines: { amount: number }[]) => lines.reduce((s, l) => s + l.amount, 0);

function price(plan: Plan, input: TripInput, edits: Edits, limit: number): Plan {
  const costs: CostLine[] = plan.costs.filter((c) => c.id !== "reserve").map((c) => {
    const mine = edits[c.id];
    if (mine === undefined) return c;
    return c.rate
      ? { ...c, amount: Math.round(mine * c.rate.times), rate: { ...c.rate, each: mine }, note: `Your price: ${rupees(mine)} ${c.rate.unit}` }
      : { ...c, amount: Math.round(mine), note: "Your amount" };
  });
  if (edits.other) costs.push({ id: "other", label: "Shopping and other", amount: Math.round(edits.other), note: "Your amount" });
  const reserve = edits.reserve ?? sum(costs) * RESERVE;
  costs.push({ id: "reserve", label: edits.reserve === undefined ? "Emergency reserve (10%)" : "Emergency reserve", amount: Math.round(reserve), note: edits.reserve === undefined ? undefined : "Your amount" });
  const total = sum(costs);
  return { ...plan, costs, total, perPerson: Math.round(total / Math.max(1, travellers(input).total)), overBudgetBy: limit > 0 ? Math.max(0, total - limit) : 0 };
}

/** The plan with the traveller's own prices and budget in it. */
export const withEdits = (plan: Plan, input: TripInput, mine: MyBudget): Plan =>
  price(plan, input, mine.edits[editKey(input, plan.tier)] ?? {}, limitOf(input, mine));

export interface Way { text: string; note: string; save: number; does: { edit: Edits } | { tier: Tier } | { mode: Mode } }

/** Ways to make this plan cheaper, the biggest saving first. `plans` already hold the traveller's own prices. */
export function waysToSave(plan: Plan, plans: Plan[], input: TripInput, edits: Edits, oneWayKm: number): Way[] {
  const ways: Way[] = [];
  const cheaper = (id: CostId, each: number, text: string, note: string) => {
    const line = plan.costs.find((c) => c.id === id);
    if (!line?.rate || line.rate.each <= each) return;
    ways.push({ text, note, save: plan.total - price(plan, input, { ...edits, [id]: each }, 0).total, does: { edit: { [id]: each } } });
  };
  cheaper("stay", RATES.room.budget, `Take rooms at about ${rupees(RATES.room.budget)} a night`, "Check that such a room is free on your dates.");
  cheaper("rent", RATES.rentalPerDay.budget, `Rent a smaller vehicle, about ${rupees(RATES.rentalPerDay.budget)} a day`, "Ask the rental company for its price.");
  cheaper("food", RATES.foodPerAdultDay.budget, `Eat at simple local places, about ${rupees(RATES.foodPerAdultDay.budget)} an adult a day`, "Thali meals and local messes.");
  cheaper("local", RATES.localTravelDay.budget, `Use buses and shared autos, about ${rupees(RATES.localTravelDay.budget)} a day`, "Instead of private taxis.");
  cheaper("fun", 0, "Skip the paid activities", "Views, walks and most temples are free.");
  for (const p of plans) {
    if (p.tier !== plan.tier && p.total < plan.total) ways.push({ text: `Choose the plan “${p.name}”`, note: `${p.days} ${p.days === 1 ? "day" : "days"} instead of ${plan.days}, ${rupees(p.total)} in all.`, save: plan.total - p.total, does: { tier: p.tier } });
  }
  if (isSelfDrive(input.mode)) {
    const bus = estimateCost({ input: { ...input, mode: "govt_bus" }, tier: plan.tier, days: plan.days, nights: plan.nights, oneWayKm, sightFees: 0, localKm: 0 })
      .filter((c) => c.id === "travel" || c.id === "local");
    const rest = plan.costs.filter((c) => !["travel", "toll", "parking", "rent", "reserve"].includes(c.id));
    const cost = sum(bus) + sum(rest);
    ways.push({ text: `Go by ${MODE_NAMES.govt_bus.toLowerCase()}`, note: "Makes a new plan. Check that a bus runs on this road.", save: Math.round(plan.total - cost - (edits.reserve ?? cost * RESERVE)), does: { mode: "govt_bus" } });
  }
  return ways.filter((w) => w.save >= 100).sort((a, b) => b.save - a.save);
}

export interface Spending {
  spent: number;
  /** left of the budget, or of the planned total when there is no budget; below zero when overspent */
  left: number;
  percent: number;
  kinds: { id: CostId; label: string; planned: number; spent: number }[];
  /** during the trip: what can be spent on each day from today on */
  perDay?: number;
}

export function spending(plan: Plan, limit: number, spent: Spend[], today: string): Spending {
  const total = sum(spent), whole = limit > 0 ? limit : plan.total, left = whole - total;
  const days = plan.schedule.filter((d) => d.date >= today).length;
  const started = plan.schedule[0].date <= today;
  return {
    spent: total, left, percent: whole > 0 ? Math.min(100, Math.round((total / whole) * 100)) : total ? 100 : 0,
    kinds: KINDS.map(([id, label]) => ({
      id, label, planned: plan.costs.find((c) => c.id === id)?.amount ?? 0, spent: sum(spent.filter((s) => s.kind === id)),
    })).filter((k) => k.spent > 0),
    perDay: started && days > 0 && left > 0 ? Math.floor(left / days) : undefined,
  };
}

/** Reads what the browser stored, leaving out anything damaged. */
export function readMine(raw: unknown): MyBudget {
  if (!raw || typeof raw !== "object") return EMPTY;
  const r = raw as Record<string, unknown>;
  const ok = (n: unknown): n is number => typeof n === "number" && Number.isFinite(n) && n >= 0 && n <= MOST;
  const known = new Set<string>([...KINDS.map(([id]) => id), "reserve"]);
  const edits: MyBudget["edits"] = {};
  for (const [key, e] of Object.entries((r.edits && typeof r.edits === "object" ? r.edits : {}) as Record<string, unknown>)) {
    if (e && typeof e === "object") edits[key] = Object.fromEntries(Object.entries(e).filter(([id, n]) => known.has(id) && ok(n)));
  }
  const friends = [...new Set((Array.isArray(r.friends) ? r.friends : []).filter((f): f is string => typeof f === "string" && !!f && f.length <= 30))].slice(0, MOST_FRIENDS);
  const spent = (Array.isArray(r.spent) ? r.spent : []).filter((s): s is Spend =>
    !!s && typeof s.id === "string" && typeof s.date === "string" && typeof s.note === "string" && known.has(s.kind) && ok(s.amount))
    .map(({ by, for: whom, ...s }) => {
      const list = [...new Set(Array.isArray(whom) ? whom.filter((f) => friends.includes(f)) : [])];
      return by && friends.includes(by) && list.length ? { ...s, by, for: list } : s;
    });
  const paid = (Array.isArray(r.paid) ? r.paid : []).filter((p): p is Payment => !!p && typeof p.id === "string" && friends.includes(p.from) && friends.includes(p.to) && p.from !== p.to && ok(p.amount));
  const l = r.limit as MyBudget["limit"];
  return { edits, spent, friends, paid, ...(l && ok(l.was) && ok(l.now) && { limit: { was: l.was, now: l.now } }) };
}
