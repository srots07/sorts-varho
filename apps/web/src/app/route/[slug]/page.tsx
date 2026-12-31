import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { POPULAR_ROUTES } from "@vahro/core/data/popularRoutes";
import { buildBookingLinks } from "@vahro/core/engine/bookingLinks";
import { SITE_URL } from "@/lib/site";

export const revalidate = 86400;

export function generateStaticParams() {
  return POPULAR_ROUTES.map((r) => ({ slug: r.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const route = POPULAR_ROUTES.find((r) => r.slug === slug);
  if (!route) return { title: "Route Not Found | SORTS VAHRO" };
  const title = `${route.from} to ${route.to} Road Trip & Itinerary (${route.days} Days) | SORTS VAHRO`;
  const description = `Plan ${route.from} to ${route.to} (~${route.km} km, ${route.hours} hrs). Suggested ${route.days}-day itinerary, ₹${route.approxBudget.toLocaleString("en-IN")} estimate, and booking links.`;
  return {
    title,
    description,
    openGraph: { title, description, url: `${SITE_URL}/route/${route.slug}`, type: "article" },
  };
}

export default async function RouteSeoPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const route = POPULAR_ROUTES.find((r) => r.slug === slug);
  if (!route) notFound();

  const book = buildBookingLinks({ from: route.from, to: route.to });
  const tripHref = `/?from=${encodeURIComponent(route.from)}&to=${encodeURIComponent(route.to)}`;

  const faqLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: [
      {
        "@type": "Question",
        name: `How far is ${route.to} from ${route.from}?`,
        acceptedAnswer: { "@type": "Answer", text: `Approximately ${route.km} km by road (about ${route.hours} hours).` },
      },
      {
        "@type": "Question",
        name: `How many days are ideal for ${route.from} to ${route.to}?`,
        acceptedAnswer: { "@type": "Answer", text: `${route.days} days is ideal, with an estimated budget around ₹${route.approxBudget.toLocaleString("en-IN")}.` },
      },
    ],
  };

  return (
    <main style={{ maxWidth: 760, margin: "2rem auto", padding: "0 1rem", fontFamily: "system-ui, sans-serif" }}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }} />
      <h1>{route.from} to {route.to} Trip Guide</h1>
      <p>
        Distance: <b>~{route.km} km</b> • Drive time: <b>~{route.hours} hrs</b> • Suggested duration: <b>{route.days} days</b> • Rough estimate: <b>₹{route.approxBudget.toLocaleString("en-IN")}</b>
      </p>

      <div style={{ display: "flex", flexWrap: "wrap", gap: "0.75rem", margin: "1.25rem 0" }}>
        <a href={book.trains} target="_blank" rel="noopener noreferrer">Book Trains</a>
        <a href={book.flights} target="_blank" rel="noopener noreferrer">Book Flights</a>
        <a href={book.buses} target="_blank" rel="noopener noreferrer">Book Buses</a>
        <a href={book.stays} target="_blank" rel="noopener noreferrer">Book Stays</a>
      </div>

      <h2>Frequently Asked Questions</h2>
      <p><b>How far is {route.to} from {route.from}?</b><br />Approximately {route.km} km by road (about {route.hours} hours).</p>
      <p><b>How many days are ideal?</b><br />{route.days} days, with an estimated budget around ₹{route.approxBudget.toLocaleString("en-IN")}.</p>

      <Link
        href={tripHref}
        style={{ display: "inline-block", marginTop: "1rem", padding: "0.65rem 1.1rem", background: "#0b4a3c", color: "#fff", borderRadius: 8, textDecoration: "none", fontWeight: 600 }}
      >
        Customize this trip
      </Link>
    </main>
  );
}
