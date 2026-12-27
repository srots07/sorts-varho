import { seo } from "@/lib/seo";
import SiteShell from "@/components/SiteShell";
import { CONTACT } from "@/lib/site";

export const metadata = seo("Privacy Policy", "What SORTS VAHRO stores about you, why, for how long and how to have it removed. Covers accounts, saved trip plans and your location.", "/privacy");

export default function Privacy() {
  return (
    <SiteShell title="Privacy">
      <section className="card">
        <p>This page says what SORTS VAHRO does with your information.</p>
        <h2>What you type</h2>
        <p>To plan a trip we send your start, destination, dates and travel choices to our server. Without an account it does not keep a list of your trips. Trips you save without an account stay in your own browser; clear your browser data to remove them. The costs you change and the spending and friends’ names you write down in the Budget part also stay in your browser only and are never sent to us. If you press “Send the split to friends”, you choose who gets that message.</p>
        <h2>If you sign in</h2>
        <p>To make an account we ask for your name, phone number, email address and a password. They are kept in our database at Supabase; the password only in a scrambled form that we cannot read. Each trip you plan while logged in is kept there too: the start, destination, dates, travellers, vehicle and budget you typed. If you started from your own location, only the name of the area is kept. Other visitors cannot read any of this.</p>
        <p>A trip plan is deleted by itself 6 months after you last planned it, and you can remove it earlier under “My Trips”. Your account stays until you ask us to delete it.</p>
        <h2>Other services</h2>
        <p>Our server sends place names and map positions, never your name, to the services that give us routes, places, weather, air quality and chargers: OSRM, OpenStreetMap (Nominatim, or Photon when it is down), Open-Meteo and Open Charge Map. Official alerts come from SACHET (National Disaster Management Authority), which is told nothing about your trip. If we switch them on, Google, Foursquare, Mappls, IMD and data.gov.in are asked in the same way.</p>
        <p>Your browser loads the map from OpenFreeMap, weather from Open-Meteo and fonts from Google. Like any website, they can see your internet address.</p>
        <h2>Your location</h2>
        <p>We use your location only when you press a button for it and allow it in your browser. On the live map (“Start Trip”) the position stays on your device, and it stops when you close the map. If you choose “Directions from my location”, your position is sent through our server to the route service (OSRM), then again whenever you leave the road, until you close the live map. If you choose “Use my location” as the start, it is sent through our server to OpenStreetMap (Nominatim, or Photon when it is down) to find the name of your area. Our server does not save these positions. The start you chose, to about 100 metres, stays in the address of the trip page and in trips you save, so anyone you share that link with can see it. The map pictures for the area around you come from OpenFreeMap, so it can tell roughly which area you are looking at.</p>
        <h2>What we do not do</h2>
        <p>We do not show adverts, sell your information or use tracking cookies. We use your internet address for a short time only, to stop misuse of the server. Our hosting companies may keep technical logs.</p>
        <h2>Questions and deletion</h2>
        <p>{CONTACT ? <>Write to <a href={`mailto:${CONTACT}`}>{CONTACT}</a> to ask a question or to have your account and data deleted.</> : "A contact address will be shown here before accounts are opened."}</p>
        <p className="muted">Last changed: 25 December 2026</p>
      </section>
    </SiteShell>
  );
}
