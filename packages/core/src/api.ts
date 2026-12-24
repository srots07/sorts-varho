/** Request and response shapes of the backend. Web and mobile both import these. */
import type { Terrain } from "./data/destinations";
import type { StateInfo } from "./data/states";
import type { LatLng, Place, Plan, Rule, TripInput } from "./engine/types";

export type PoiKind = "fuel" | "ev" | "food" | "toilet" | "hotel" | "hospital" | "police";
export interface Poi { id: string; kind: PoiKind; name: string; lat: number; lng: number; detail: string; where: "route" | "destination" }

export interface TripData {
  input: TripInput;
  from: { name: string };
  to: { name: string; lat: number; lng: number; state?: string };
  plans: Plan[];
  rules: Rule[];
  notes: string[];
  route: { distanceKm: number; coords: LatLng[] };
  places: Place[];
  weather: { date: string; max: number; min: number; rain: number }[];
  season: { rating: string; typical: boolean; note: string; bestMonths: number[]; alternatives: { name: string; state: string }[] };
  destination: { curated: boolean; terrain: Terrain[]; food: string[]; nearby: string[] };
  bus: StateInfo[];
}

/** `failed`: searches that gave nothing. `limited`: a smaller backup list was used for some of them. */
export interface PoiState { loading: boolean; pois: Poi[]; failed: number; limited?: boolean }

/** A trip saved to the signed-in user's account. */
export interface SavedTrip { id: string; input: TripInput; created_at: string }
