/** Starting values for a new trip form. Users change them to match their vehicle. */
import type { Fuel } from "../engine/types";

export const VEHICLE: Record<Fuel, { mileage: number; tank: number; fuelPrice: number; unit: string }> = {
  petrol: { mileage: 15, tank: 40, fuelPrice: 103, unit: "litre" },
  diesel: { mileage: 18, tank: 45, fuelPrice: 91, unit: "litre" },
  cng: { mileage: 22, tank: 9, fuelPrice: 88, unit: "kg" },
  ev: { mileage: 7, tank: 40, fuelPrice: 22, unit: "kWh" },
};
