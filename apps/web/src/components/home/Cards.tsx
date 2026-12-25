"use client";
import { placeName } from "@vahro/core/data/myPlace";
import { noticesFor, TRENDING, type Notice, type Now } from "@vahro/core/data/home";
import { findDestination } from "@vahro/core/data/destinations";
import { photoFile } from "@vahro/core/data/photoCredits";
import type { TripInput } from "@vahro/core/engine/types";
import { useState } from "react";
import { Icon } from "../login/marks";
import { fullDate, type Tab } from "@vahro/core/data/tripView";

/** [label, result tab it opens, colour, icon] */
export const TILES: [string, Tab, string, string][] = [
  ["Route Planner", "Map", "#0f8a5f", "M5 21L9 3 M19 21L15 3 M12 5v2 M12 11v2 M12 17v2"],
  ["Trip Budget", "Budget", "#d97706", "M4 7h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h11 M16 13.500h.010"],
  ["Hotels & Stays", "Stay & food", "#7c3aed", "M3 19V6 M3 15h18v4 M21 15v-3a3 3 0 0 0-3-3h-7v6 M7 12.500a1.800 1.800 0 1 0 0-3.600 1.800 1.800 0 0 0 0 3.600z"],
  ["Fuel & EV Stations", "Fuel & EV", "#16a34a", "M5 21V5a2 2 0 0 1 2-2h5a2 2 0 0 1 2 2v16 M3 21h13 M7 8h5 M14 11h2a2 2 0 0 1 2 2v3a1.500 1.500 0 0 0 3 0V9l-3-3"],
  ["Food & Restaurants", "Stay & food", "#ea580c", "M7 3v18 M4 3v5a3 3 0 0 0 6 0V3 M17 21V3c-2.500 1-3.500 4-3.500 8H17"],
  ["Tourist Attractions", "Sights", "#2563eb", "M2 20l7-12 4 7 3-4 6 9z M16 7a1.600 1.600 0 1 0 0-3.200 1.600 1.600 0 0 0 0 3.200z"],
  ["Adventure Activities", "Adventure", "#e11d48", "M6 19a3 3 0 1 0 0-6 3 3 0 0 0 0 6z M18 19a3 3 0 1 0 0-6 3 3 0 0 0 0 6z M6 16l4-6h5l3 6 M10 10l3 6H6 M14 7h3"],
  ["Govt. Transport", "Transport", "#1d4ed8", "M5 17V6a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v11z M5 11h14 M8 20v-3 M16 20v-3 M8.500 14h.010 M15.500 14h.010"],
  ["Vehicle Rentals", "Transport", "#6d28d9", "M4 17v-5l2-5h12l2 5v5z M4 12h16 M7 20v-3 M17 20v-3"],
  ["Travel Safety", "Safety", "#059669", "M12 3l8 3v5c0 5-3.500 8.500-8 10-4.500-1.500-8-5-8-10V6z M8.500 12l2.500 2.500 4.500-5"],
];

const TAG: Record<Notice["level"], string> = { Suitable: "ok", Caution: "warn", Alert: "bad" };
export const photoOf = (to: string) => {
  const file = photoFile(findDestination(to)?.name ?? "");
  return file && `/${file}`;
};

/* eslint-disable @next/next/no-img-element */
function Head({ icon, title, action, onAction }: { icon: string; title: string; action?: string; onAction?: () => void }) {
  return (
    <div className="head">
      <Icon path={icon} size={26} />
      <h2>{title}</h2>
      {action && <button type="button" onClick={onAction}>{action} →</button>}
    </div>
  );
}

export function PlaceCard({ name, state, note, onPick }: { name: string; state: string; note?: string; onPick: (to: string) => void }) {
  const photo = photoOf(name);
  return (
    <button type="button" onClick={() => onPick(name)}>
      {photo ? <img src={photo} alt="" loading="lazy" /> : <i className="nophoto"><Icon path="M2 20l7-12 4 7 3-4 6 9z" size={34} /></i>}
      <b>{name}</b>
      <span>{state}</span>
      {note !== undefined && <span>{note || " "}</span>}
    </button>
  );
}

export function Trending({ weather, onPick, onAll }: { weather: Record<string, Now>; onPick: (to: string) => void; onAll: () => void }) {
  return (
    <section className="panel" id="trending">
      <Head icon="M2 20l7-12 4 7 3-4 6 9z" title="Trending Destinations" action="See All" onAction={onAll} />
      <div className="places">
        {TRENDING.map((name) => {
          const w = weather[name];
          return <PlaceCard key={name} name={name} state={findDestination(name)!.state} note={w ? `${w.min} – ${w.max}°C` : ""} onPick={onPick} />;
        })}
      </div>
    </section>
  );
}

export function MyTrips({ trips, signedIn, onOpen, onRemove }: {
  trips: { key: string; input: TripInput }[]; signedIn: boolean; onOpen: (t: TripInput) => void; onRemove: (key: string) => void;
}) {
  const [all, setAll] = useState(false);
  return (
    <section className="panel" id="trips">
      <Head icon="M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z M4 10h16 M8 3v4 M16 3v4"
        title="My Trips" action={trips.length > 1 ? (all ? "Show less" : "See All") : undefined} onAction={() => setAll(!all)} />
      {(all ? trips : trips.slice(0, 1)).map(({ key, input: t }) => {
        const photo = photoOf(t.to);
        return (
          <article className="trip" key={key}>
            {photo && <img src={photo} alt="" />}
            <div>
              <b>{placeName(t.from)} → {placeName(t.to)}</b>
              <span>{fullDate(t.startDate)} · {t.days} days</span>
              <span>{t.men + t.women + t.children + t.seniors} travellers</span>
              <div className="row">
                <button type="button" className="outline" onClick={() => onOpen(t)}>View Itinerary →</button>
                <button type="button" className="quiet" aria-label={`Remove trip to ${t.to}`} onClick={() => onRemove(key)}>Remove</button>
              </div>
            </div>
          </article>
        );
      })}
      {!trips.length && <p className="muted">{signedIn ? "No plans yet. Every trip you plan is kept here." : "No saved trips yet. Plan a trip, then choose “Save Trip”."}</p>}
      {trips.length > 0 && <p className="muted">{signedIn ? "Kept in your account for 6 months after planning, then deleted." : "Saved in this browser only. Login to keep them on every device."}</p>}
    </section>
  );
}

export function Alerts({ to, date, now, onAll }: { to: string; date: string; now?: Now; onAll: () => void }) {
  const notices = noticesFor(to, date, now);
  return (
    <section className="panel" id="alerts">
      <Head icon="M12 3l8 3v5c0 5-3.500 8.500-8 10-4.500-1.500-8-5-8-10V6z M8.500 12l2.500 2.500 4.500-5" title="Travel Alerts & Weather" action="View All" onAction={onAll} />
      <ul className="notices">
        {notices.slice(0, 3).map((n) => (
          <li key={n.title}>
            <span><b>{n.title}</b><small>{n.text}</small></span>
            <em className={TAG[n.level]}>{n.level}</em>
          </li>
        ))}
      </ul>
      {!notices.length && <p className="muted">Plan a trip to see the season rating and travel rules for your destination.</p>}
    </section>
  );
}
