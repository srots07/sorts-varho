import type { Turn } from "./turns";
export type LatLng = [number, number];

export type Mode = "car" | "bike" | "ev" | "rental" | "govt_bus" | "private_bus" | "train";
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
  | "sight" | "checkin" | "halt" | "arrive" | "wait" | "rest";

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

export interface CostLine { label: string; amount: number; note?: string }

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
