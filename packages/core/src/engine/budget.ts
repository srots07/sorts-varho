import { isSelfDrive } from "./drive";
import { VEHICLE } from "../data/vehicles";
import type { CostLine, Tier, TripInput } from "./types";

/** Planning assumptions, not quotes. Edit here (or later from the admin page). */
export const RATES = {
  room: { budget: 1200, balanced: 2800, premium: 5500 },
  foodPerAdultDay: { budget: 400, balanced: 700, premium: 1200 },
  localTravelDay: { budget: 600, balanced: 1400, premium: 2800 },
  activityPerPerson: { budget: 0, balanced: 500, premium: 1500 },
  unknownEntryFee: 50,
  tollPerKm: 1.2,
  parkingPerDay: 150,
  rentalPerDay: { budget: 2200, balanced: 3000, premium: 4500 },
  farePerKm: { govt_bus: 1.4, private_bus: 2.2, train: 1.2 },
};

const many = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;

export function travellers(i: TripInput) {
  const adults = i.men + i.women + i.seniors;
  return { adults, children: i.children, total: adults + i.children };
}

export function estimateCost(args: {
  input: TripInput; tier: Tier; days: number; nights: number;
  oneWayKm: number; sightFees: number; localKm: number;
}): CostLine[] {
  const { input, tier, days, nights, oneWayKm, sightFees, localKm } = args;
  const { adults, children, total } = travellers(input);
  const rooms = Math.max(1, Math.ceil((adults + children / 2) / 2));
  const lines: CostLine[] = [];
  const add = (label: string, amount: number, note?: string) => {
    if (amount > 0) lines.push({ label, amount: Math.round(amount), note });
  };

  if (isSelfDrive(input.mode)) {
    const vehicles = input.mode === "bike" ? Math.ceil(total / 2) : Math.ceil(total / 7) || 1;
    const km = oneWayKm * 2 + localKm;
    const { unit } = VEHICLE[input.fuel];
    add(input.mode === "ev" ? "Charging" : "Fuel", (km / input.mileage) * input.fuelPrice * vehicles,
      `${Math.round(km)} km at ${input.mileage} km per ${unit}, ₹${input.fuelPrice} a ${unit}${vehicles > 1 ? `, ${vehicles} vehicles` : ""}`);
    if (input.mode !== "bike") add("Tolls (estimate)", oneWayKm * 2 * RATES.tollPerKm * vehicles);
    add("Parking", RATES.parkingPerDay * days * vehicles * (input.mode === "bike" ? 0.3 : 1));
    if (input.mode === "rental") add("Vehicle rent", RATES.rentalPerDay[tier] * days * vehicles);
  } else {
    const rate = RATES.farePerKm[input.mode as keyof typeof RATES.farePerKm];
    add("Return tickets (estimate)", oneWayKm * 2 * rate * (adults + children * 0.5), "Check the real fare on the booking site");
    add("Local taxi and bus", RATES.localTravelDay[tier] * days);
  }
  add("Hotel", RATES.room[tier] * rooms * nights, `${many(rooms, "room")} × ${many(nights, "night")} at ₹${RATES.room[tier].toLocaleString("en-IN")}`);
  add("Food", RATES.foodPerAdultDay[tier] * (adults + children * 0.6) * days);
  add("Entry tickets (approx.)", sightFees * (adults + children * 0.5));
  add("Activities", RATES.activityPerPerson[tier] * total);
  const sum = lines.reduce((s, l) => s + l.amount, 0);
  add("Emergency reserve (10%)", sum * 0.1);
  return lines;
}
