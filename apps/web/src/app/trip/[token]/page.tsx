import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { buildBookingLinks } from "@vahro/core/engine/bookingLinks";
import type { TripInput } from "@vahro/core/engine/types";
import { SITE_URL } from "@/lib/site";

export const revalidate = 3600;

interface SharedTripRow {
  id: string;
  input: TripInput;
  created_at: string;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function fetchSharedTrip(token: string): Promise<SharedTripRow | null> {
  if (!UUID.test(token)) return null;
  const api = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000").replace(/\/$/, "");
  try {
    const res = await fetch(`${api}/api/trips/shared/${token}`, { next: { revalidate: 3600 } });
    if (!res.ok) return null;
    return (await res.json()) as SharedTripRow;
  } catch {
    return null;
  }
}

export async function generateMetadata({ params }: { params: Promise<{ token: string }> }): Promise<Metadata> {
  const { token } = await params;
  const trip = await fetchSharedTrip(token);
  if (!trip) {
    return { title: "Shared Trip Not Found | SORTS VAHRO" };
  }
  const { from, to, startDate } = trip.input;
  const title = `${from} to ${to} • Shared Trip | SORTS VAHRO`;
  const description = `View the ${from} → ${to} India trip plan${startDate ? ` starting ${startDate}` : ""} on SORTS VAHRO.`;
  return {
    title,
    description,
    openGraph: {
      title,
      description,
      url: `${SITE_URL}/trip/${token}`,
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  };
}

export default async function SharedTripPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const trip = await fetchSharedTrip(token);
  if (!trip) notFound();

  const { from, to, startDate, mode, men, women, children, seniors } = trip.input;
  const travellers = men + women + children + seniors;
  const book = buildBookingLinks({ from, to, startDate });

  return (
    <main style={{ maxWidth: 720, margin: "2rem auto", padding: "0 1rem", fontFamily: "system-ui, sans-serif" }}>
      <p style={{ fontSize: "0.85rem", opacity: 0.7 }}>Shared Trip (Read-Only)</p>
      <h1 style={{ marginTop: "0.25rem" }}>{from} → {to}</h1>
      <p>
        {startDate ? `Start date: ${startDate} • ` : ""}
        Mode: {mode} • {travellers} {travellers === 1 ? "traveller" : "travellers"}
      </p>

      <div style={{ display: "flex", flexWrap: "wrap", gap: "0.75rem", margin: "1.25rem 0" }}>
        <a href={book.trains} target="_blank" rel="noopener noreferrer">Book Trains</a>
        <a href={book.flights} target="_blank" rel="noopener noreferrer">Book Flights</a>
        <a href={book.buses} target="_blank" rel="noopener noreferrer">Book Buses</a>
        <a href={book.stays} target="_blank" rel="noopener noreferrer">Book Stays</a>
      </div>

      <Link
        href={`/?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`}
        style={{ display: "inline-block", marginTop: "1rem", padding: "0.6rem 1rem", background: "#0f766e", color: "#fff", borderRadius: 6, textDecoration: "none" }}
      >
        Plan your own trip
      </Link>
    </main>
  );
}
