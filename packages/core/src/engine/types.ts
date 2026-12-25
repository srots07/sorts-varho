import type { Turn } from "./turns";
export type LatLng = [number, number];

export type Mode = "car" | "bike" | "ev" | "rental" | "govt_bus" | "private_bus" | "train" | "flight";
export type Fuel = "petrol" | "diesel" | "cng" | "ev";
export type Tier = "budget" | "balanced" | "premium";
export type Zone = "plains" | "coast" | "hills" | "himalaya" | "highdesert" | "desert" | "island" | "northeast";

export interface Point { name: string; lat: number; lng: number; state?: string }

export interface TripInput {
  from: string;
  to: string;
  startDate: string; // YYYY-MM-DD
  days: number;
  men: number;
  women: number;
  children: number;
  seniors: number;
  mode: Mode;
  fuel: Fuel;
  /** km per litre / kg; for EV, km per kWh */
  mileage: number;
  /** litres / kg; for EV, battery kWh */
  tank: number;
  /** rupees per litre / kg / kWh */
  fuelPrice: number;
  budget: number;
  startTime: string; // HH:MM
  /** a point on the road the traveller chose, "lat,lng"; without it the usual road is used */
  via?: string;
  /** the airports the traveller chose, "BLR-CJB"; without it the best ones are used */
  air?: string;
}

export interface Airport { code: string; city: string; name: string; lat: number; lng: number; /** 3 metro city, 2 large, 1 medium, 0 small */ size: number }
/** The way between a town and its airport, in the direction of the outward journey. `parts`: only the road, when there is a boat on the way. */
export interface Ground { km: number; minutes: number; coords: LatLng[]; parts?: LatLng[][]; boats?: Boat[] }
/** A stretch over water. `from` and `to` are the jetties. */
export interface Boat {
  name: string; from: string; to: string;
  km: number;
  minutes: number;
  /** km from the start of the whole way */
  atKm: number;
  coords: LatLng[];
  /** from our own list of boat lines, not from the route server */
  own?: boolean;
  /** no line on the map: drawn straight */
  rough?: boolean;
}
export interface Flight {
  from: Airport;
  to: Airport;
  airKm: number;
  airMin: number;
  /** probably no direct flight */
  change: boolean;
  toAirport: Ground;
  toPlace: Ground;
  /** other airports near both towns; km in a straight line */
  fromChoices: (Airport & { km: number })[];
  toChoices: (Airport & { km: number })[];
}

export interface Route {
  distanceKm: number;
  durationMin: number;
  coords: LatLng[];
  /** share of the road that winds, 0 to 1; hill roads are slower than the router thinks */
  winding?: number;
  /** nearly every point of the road, for the live map */
  fine?: LatLng[];
  turns?: Turn[];
  /** the main road numbers or names, in the order they come */
  roads?: string[];
  /** the parts over water; `durationMin` is then only for the road */
  boats?: Boat[];
  /** only the road, in pieces, when there are boats */
  parts?: LatLng[][];
}

export interface Place {
  name: string;
  lat: number;
  lng: number;
  kind: string;
  /** opening window in minutes from midnight */
  open?: number;
  close?: number;
  minutes: number;
  /** approximate adult entry fee; undefined means unknown, not free */
  fee?: number;
}

export interface Rule {
  id: string;
  title: string;
  detail: string;
  url?: string;
  checked: string;
  /** area on the map; rules without one apply by state */
  area?: { lat: number; lng: number; radiusKm: number };
  states?: string[];
  months?: number[];
  /** road closed between these minutes of the day */
  closed?: { from: number; to: number };
}

export type ItemType =
  | "depart" | "drive" | "breakfast" | "lunch" | "dinner" | "tea" | "fuel" | "charge"
  | "fly" | "land" | "boat" | "jetty" | "sight" | "checkin" | "halt" | "arrive" | "wait" | "rest";

export interface Item {
  start: number; // minutes from midnight of the day
  type: ItemType;
  title: string;
  note?: string;
  /** km from the start of that leg */
  km?: number;
  point?: LatLng;
}

export interface Day {
  n: number;
  date: string;
  title: string;
  items: Item[];
}

export type CostId = "travel" | "toll" | "parking" | "rent" | "transfer" | "ferry" | "local" | "stay" | "food" | "entry" | "fun" | "other" | "reserve";
export interface CostLine {
  id: CostId;
  label: string;
  amount: number;
  note?: string;
  /** set when the amount is a price times a count, for example a room price times the nights */
  rate?: { each: number; times: number; unit: string };
}

export interface Plan {
  tier: Tier;
  name: string;
  days: number;
  nights: number;
  totalKm: number;
  driveHours: number;
  sightCount: number;
  schedule: Day[];
  costs: CostLine[];
  total: number;
  perPerson: number;
  overBudgetBy: number;
  warnings: string[];
}
