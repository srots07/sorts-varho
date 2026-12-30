export interface BookingLinksInput {
  from: string;
  to: string;
  startDate?: string | null;
  endDate?: string | null;
}

export interface BookingLinks {
  flights: string;
  trains: string;
  buses: string;
  stays: string;
}

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

function validDate(d?: string | null): string | null {
  if (!d || !ISO_DATE.test(d)) return null;
  const parsed = Date.parse(`${d}T00:00:00Z`);
  return Number.isNaN(parsed) ? null : d;
}

/** Format YYYY-MM-DD -> DDMMYYYY for Ixigo/RedBus style params. */
function toDdmmyyyy(iso: string): string {
  const [y, m, d] = iso.split("-");
  return `${d}${m}${y}`;
}

/**
 * Pure URL-builder for pre-filled booking deep-links (zero-inventory integration).
 * Safely encodes all query parameters and handles missing/invalid dates gracefully.
 */
export function buildBookingLinks(input: BookingLinksInput): BookingLinks {
  const from = (input.from ?? "").trim() || "India";
  const to = (input.to ?? "").trim() || "India";
  const start = validDate(input.startDate);
  const end = validDate(input.endDate);

  const encFrom = encodeURIComponent(from);
  const encTo = encodeURIComponent(to);

  // Google Flights (search query works reliably with city/place names)
  const flightQuery = start
    ? `Flights from ${from} to ${to} on ${start}`
    : `Flights from ${from} to ${to}`;
  const flights = `https://www.google.com/travel/flights?q=${encodeURIComponent(flightQuery)}`;

  // Ixigo Trains
  const trainParams = new URLSearchParams({ from, to });
  if (start) trainParams.set("date", toDdmmyyyy(start));
  const trains = `https://www.ixigo.com/trains?${trainParams.toString()}`;

  // RedBus
  const busParams = new URLSearchParams({ fromCityName: from, toCityName: to });
  if (start) busParams.set("onward", start);
  const buses = `https://www.redbus.in/bus-tickets/${encFrom.toLowerCase()}-to-${encTo.toLowerCase()}?${busParams.toString()}`;

  // Booking.com Stays
  const stayParams = new URLSearchParams({ ss: to });
  if (start) stayParams.set("checkin", start);
  if (end) stayParams.set("checkout", end);
  const stays = `https://www.booking.com/searchresults.html?${stayParams.toString()}`;

  return { flights, trains, buses, stays };
}
