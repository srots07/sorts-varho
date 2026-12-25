/** Request and response shapes of the backend. Web and mobile both import these. */
import type { Plug } from "./data/ev";
import type { Terrain } from "./data/destinations";
import type { StateInfo } from "./data/states";
import type { Turn } from "./engine/turns";
import type { Boat, Flight, LatLng, Place, Plan, Rule, TripInput } from "./engine/types";

export type PoiKind = "sight" | "fuel" | "ev" | "food" | "toilet" | "hotel" | "hospital" | "police" | "train" | "bus" | "busstop" | "airport" | "ferry";
export interface Poi { id: string; kind: PoiKind; name: string; lat: number; lng: number; detail: string; where: "route" | "destination" | "start"; /** page about this place, when its source has one */ url?: string; /** sights on the way only: road distance from the start and distance off the road */ atKm?: number; offKm?: number; /** EV chargers only: what the map says about each connector */ plugs?: { plug: Plug | null; kw?: number }[] }

/** Air quality now. India and US numbers are different scales, so `scale` must always be shown. */
export interface AirQuality { aqi: number; scale: "India AQI" | "US AQI"; label: string; source: string; url: string }
/** IMD warnings on the travel dates. No days means IMD has none for this district. */
export interface DistrictWarnings { district: string; days: { date: string; colour: "red" | "orange" | "yellow"; text: string }[] }

/** A government alert whose area covers the destination or a part of the road on the travel dates. Times are ISO. */
export interface OfficialAlert { where: "destination" | "route"; colour: "red" | "orange" | "yellow"; type: string; text: string; area: string; by: string; from: string; to: string }

export interface TripData {
  input: TripInput;
  from: { name: string };
  to: { name: string; lat: number; lng: number; state?: string };
  plans: Plan[];
  rules: Rule[];
  notes: string[];
  /** for a flight only the roads to and from the airports */
  route: { distanceKm: number; coords: LatLng[]; /** only the road, when there are boats */ parts?: LatLng[][]; boats?: Boat[] };
  flight?: Flight;
  places: Place[];
  weather: { date: string; max: number; min: number; rain: number }[];
  air: AirQuality | null;
  /** null when IMD is not connected or does not cover these dates */
  warnings: DistrictWarnings | null;
  /** null when the alert feed could not be read, which does not mean there is no alert */
  alerts: OfficialAlert[] | null;
  season: { rating: string; typical: boolean; note: string; bestMonths: number[]; alternatives: { name: string; state: string }[] };
  destination: { curated: boolean; terrain: Terrain[]; food: string[]; nearby: string[] };
  bus: StateInfo[];
}

/** `failed`: searches that gave nothing. `limited`: a smaller backup list was used for some of them. */
export interface PoiState { loading: boolean; pois: Poi[]; failed: number; limited?: boolean }

/** The road between two points with every turn, for the live map. */
export interface Directions { distanceKm: number; coords: LatLng[]; turns: Turn[]; parts?: LatLng[][]; boats?: Boat[] }

/** One of the roads a traveller can choose. `via` is what to put in the trip to use it; empty for the usual road. */
export interface RouteChoice {
  via: string;
  /** a town that only this road passes; may be empty */
  name: string;
  middle: LatLng;
  coords: LatLng[];
  parts?: LatLng[][];
  boats?: Boat[];
  roads: string[];
  distanceKm: number;
  /** one way, with Indian traffic and hill roads allowed for, without stops */
  minutes: number;
  /** estimate for fuel or charging and tolls, both ways */
  cost: number;
  fastest: boolean;
  shortest: boolean;
  rules: string[];
}

/** Places from another service, shown apart from ours with its name. */
export interface MorePlace { id: string; name: string; detail: string; url: string }
export interface PlaceGroup { source: string; places: MorePlace[] }

/** A trip saved to the signed-in user's account. */
export interface SavedTrip { id: string; input: TripInput; created_at: string }
