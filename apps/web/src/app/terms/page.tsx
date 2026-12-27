import { seo } from "@/lib/seo";
import SiteShell from "@/components/SiteShell";
import { CONTACT } from "@/lib/site";

export const metadata = seo("Terms of Use", "How to use SORTS VAHRO: plans are estimates, what to check before you go, bookings and map data.", "/terms");

export default function Terms() {
  return (
    <SiteShell title="Terms of use">
      <section className="card">
        <h2>A planning aid</h2>
        <p>SORTS VAHRO helps you plan a trip. Costs, travel times, opening hours, fees and month ratings are estimates. Fuel stations, chargers, hotels, hospitals and other places come from public maps and may be missing, closed or wrong.</p>
        <h2>Check before you go</h2>
        <p>Confirm permits, road closures, forest gate times, weather warnings and prices with the official source before you travel. Follow traffic law and local signs, whatever the plan says. In an emergency call 112.</p>
        <h2>Bookings</h2>
        <p>We do not sell tickets or rooms. Links to IRCTC, redBus, Booking.com and others open their own websites, and their terms apply there. A link does not mean they are our partners.</p>
        <h2>Fair use</h2>
        <p>Do not overload the service, copy it automatically or use it to break the law. We may change or stop parts of it.</p>
        <h2>Map data</h2>
        <p>Maps use data © OpenStreetMap contributors. Maps are for travel planning and are not an authority on any boundary.</p>
        {CONTACT && <p>Contact: <a href={`mailto:${CONTACT}`}>{CONTACT}</a></p>}
        <p className="muted">Last changed: 25 December 2026</p>
      </section>
    </SiteShell>
  );
}
