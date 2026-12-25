import { isSelfDrive } from "./drive";
import { VEHICLE } from "../data/vehicles";
import { boatFare, boatKm } from "./boat";
import type { Boat, CostId, CostLine, Flight, Tier, TripInput } from "./types";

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
  /** one economy ticket one way, booked some weeks ahead */
  flight: { fixed: 2200, perKm: 2.8 },
  airportTaxi: { perKm: 20, least: 300 },
};

/** Share of the other costs kept for surprises. */
export const RESERVE = 0.1;

const many = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;

export function travellers(i: TripInput) {
  const adults = i.men + i.women + i.seniors;
  return { adults, children: i.children, total: adults + i.children };
}

export function estimateCost(args: {
  input: TripInput; tier: Tier; days: number; nights: number;
  oneWayKm: number; sightFees: number; localKm: number; flight?: Flight; boats?: Boat[];
}): CostLine[] {
  const { input, tier, days, nights, sightFees, localKm, flight, boats = [] } = args;
  const oneWayKm = args.oneWayKm - (flight ? 0 : boatKm(boats));
  const { adults, children, total } = travellers(input);
  const rooms = Math.max(1, Math.ceil((adults + children / 2) / 2));
  const lines: CostLine[] = [];
  const add = (id: CostId, label: string, amount: number, note?: string) => {
    if (amount > 0) lines.push({ id, label, amount: Math.round(amount), note });
  };
  const addRate = (id: CostId, label: string, each: number, times: number, unit: string, note?: string) => {
    if (each * times > 0) lines.push({ id, label, amount: Math.round(each * times), note, rate: { each, times, unit } });
  };

  if (flight) {
    const seat = Math.round((RATES.flight.fixed + flight.airKm * RATES.flight.perKm) / 50) * 50, cars = Math.ceil(total / 4);
    addRate("travel", "Flight tickets (estimate)", seat, total * 2, "a seat one way", "Fares change every day. Check the real fare before you book.");
    const ride = [flight.toAirport, flight.toPlace].reduce((s, l) => s + Math.max(RATES.airportTaxi.least, (l.km - boatKm(l.boats)) * RATES.airportTaxi.perKm) * cars, 0);
    add("transfer", "To and from the airports", ride * 2, `Taxi both ways${cars > 1 ? `, ${cars} cars` : ""}. An airport bus costs less.`);
    addRate("local", "Local taxi and bus", RATES.localTravelDay[tier], days, "a day");
  } else if (isSelfDrive(input.mode)) {
    const vehicles = input.mode === "bike" ? Math.ceil(total / 2) : Math.ceil(total / 7) || 1;
    const km = oneWayKm * 2 + localKm;
    const { unit } = VEHICLE[input.fuel];
    add("travel", input.mode === "ev" ? "Charging" : "Fuel", (km / input.mileage) * input.fuelPrice * vehicles,
      `${Math.round(km)} km at ${input.mileage} km per ${unit}, ₹${input.fuelPrice} a ${unit}${vehicles > 1 ? `, ${vehicles} vehicles` : ""}`);
    if (input.mode !== "bike") add("toll", "Tolls (estimate)", oneWayKm * 2 * RATES.tollPerKm * vehicles);
    add("parking", "Parking", RATES.parkingPerDay * days * vehicles * (input.mode === "bike" ? 0.3 : 1));
    if (input.mode === "rental") addRate("rent", "Vehicle rent", RATES.rentalPerDay[tier], days * vehicles, "a day for each vehicle");
  } else {
    const rate = RATES.farePerKm[input.mode as keyof typeof RATES.farePerKm];
    add("travel", "Return tickets (estimate)", oneWayKm * 2 * rate * (adults + children * 0.5), "Check the real fare on the booking site");
    addRate("local", "Local taxi and bus", RATES.localTravelDay[tier], days, "a day");
  }
  add("ferry", "Boat tickets (estimate)", boats.reduce((s, b) => s + boatFare(b.km), 0) * total * 2, "Both ways, for people only. A vehicle costs extra. Check the real fare at the jetty.");
  addRate("stay", "Hotel", RATES.room[tier], rooms * nights, "a room a night", `${many(rooms, "room")} × ${many(nights, "night")} at ₹${RATES.room[tier].toLocaleString("en-IN")}`);
  addRate("food", "Food", RATES.foodPerAdultDay[tier], (adults + children * 0.6) * days, "an adult a day");
  add("entry", "Entry tickets (approx.)", sightFees * (adults + children * 0.5));
  addRate("fun", "Activities", RATES.activityPerPerson[tier], total, "for each traveller");
  const sum = lines.reduce((s, l) => s + l.amount, 0);
  add("reserve", "Emergency reserve (10%)", sum * RESERVE);
  return lines;
}
