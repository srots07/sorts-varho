/** The planning form: starting values, choices and what follows from them. Shared by the website and the app. */
import type { Fuel, Mode, TripInput } from "../engine/types";
import { VEHICLE } from "./vehicles";

export const DEFAULTS: TripInput = {
  from: "Bengaluru", to: "Ooty", startDate: "", startTime: "05:00", days: 3,
  men: 1, women: 1, children: 1, seniors: 0, mode: "car", fuel: "petrol",
  mileage: VEHICLE.petrol.mileage, tank: VEHICLE.petrol.tank, fuelPrice: VEHICLE.petrol.fuelPrice, budget: 20000,
};
export const MODE_NAMES: Record<Mode, string> = {
  car: "Own car", bike: "Own bike", ev: "Electric car", rental: "Rental car",
  govt_bus: "Government bus", private_bus: "Private bus", train: "Train", flight: "Flight",
};
export const MODES = Object.entries(MODE_NAMES) as [Mode, string][];
export const FUELS: [Fuel, string][] = [["petrol", "Petrol"], ["diesel", "Diesel"], ["cng", "CNG"]];
export const PEOPLE: ["men" | "women" | "children" | "seniors", string][] = [["men", "Men"], ["women", "Women"], ["children", "Children"], ["seniors", "Senior citizens"]];

/** The date, in the visitor's own time zone, as YYYY-MM-DD. */
export const localDate = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const nextWeek = () => {
  const d = new Date();
  d.setDate(d.getDate() + 7);
  return localDate(d);
};

/** What changes with the fuel: usual mileage, tank and price. */
export const withFuel = (fuel: Fuel): Partial<TripInput> => {
  const { mileage, tank, fuelPrice } = VEHICLE[fuel];
  return { fuel, mileage, tank, fuelPrice };
};
export const withMode = (mode: Mode, now: Fuel): Partial<TripInput> => {
  const fuel: Fuel = mode === "ev" ? "ev" : now === "ev" || mode === "bike" ? "petrol" : now;
  return { mode, ...withFuel(fuel), ...(mode === "bike" && { mileage: 40, tank: 13 }) };
};

const some = (n: number, one: string, many: string) => (n ? `${n} ${n === 1 ? one : many}` : "");
/** "2 adults, 1 child" */
export const peopleText = (i: TripInput) =>
  [some(i.men + i.women, "adult", "adults"), some(i.children, "child", "children"), some(i.seniors, "senior", "seniors")].filter(Boolean).join(", ");
export const headCount = (i: TripInput) => i.men + i.women + i.children + i.seniors;
