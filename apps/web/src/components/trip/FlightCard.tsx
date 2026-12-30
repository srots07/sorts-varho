"use client";
import type { TripData } from "@vahro/core/api";
import { AIRPORTS_CHECKED } from "@vahro/core/data/airports";
import { flightLink, LOOK, mapsLink, shortDay, time12 } from "@vahro/core/data/tripView";
import { doorToDoor, roadAsFast } from "@vahro/core/engine/flight";
import type { Airport, Flight, Plan } from "@vahro/core/engine/types";
import { useMemo, useState } from "react";
import { Icon } from "../login/marks";
import { hours } from "./RoutePicker";
import styles from "./routes.module.css";

const DO: Record<string, string> = { depart: "Start", wait: "Board here", fly: "Fly", boat: "By boat", jetty: "Get down here", land: "Get down here", drive: "Go by road", lunch: "Eat", arrive: "Reach" };

/** The whole way by air, step by step: where to start, which airport to board at, where to get down and how to go on. */
export default function FlightCard({ data, flight, plan, busy, onAir }: { data: TripData; flight: Flight; plan: Plan; busy: boolean; onAir: (codes: string) => void }) {
  const [back, setBack] = useState(false);
  const steps = useMemo(() => {
    const all = plan.schedule.flatMap((d) => d.items.map((item) => ({ ...item, date: d.date })));
    const start = back ? all.map((i) => i.type).lastIndexOf("depart") : all.findIndex((i) => i.type === "depart");
    return all.slice(start, all.findIndex((i, n) => n > start && i.type === "arrive") + 1);
  }, [plan, back]);
  const [a, b] = back ? [flight.to, flight.from] : [flight.from, flight.to];
  const day = steps.find((s) => s.type === "fly")?.date ?? data.input.startDate;

  const airport = (label: string, now: Airport, choices: Flight["fromChoices"], other: Airport, codes: (code: string) => string) => (
    <label>{label}
      <select value={now.code} disabled={busy} onChange={(e) => onAir(codes(e.target.value))}>
        {choices.filter((c) => c.code !== other.code).map((c) => <option key={c.code} value={c.code}>{c.city} ({c.code}), {Math.round(c.km)} km away</option>)}
      </select>
    </label>
  );

  return (
    <section className={styles.routes} aria-label="Flight route">
      <h2>Your flight route <small>about {hours(doorToDoor(flight))} from door to door, one way</small></h2>
      <div className={styles.pick}>
        {airport("Start airport", flight.from, flight.fromChoices, flight.to, (c) => `${c}-${flight.to.code}`)}
        {airport("Get down airport", flight.to, flight.toChoices, flight.from, (c) => `${flight.from.code}-${c}`)}
      </div>
      <div className={styles.ways} role="group" aria-label="Direction">
        <button type="button" aria-pressed={!back} onClick={() => setBack(false)}>Going</button>
        <button type="button" aria-pressed={back} onClick={() => setBack(true)}>Coming back</button>
      </div>
      <ol className={styles.steps}>
        {steps.map((s, n) => {
          const [path, colour] = LOOK[s.type];
          return (
            <li key={n}>
              <i style={{ color: colour }}><Icon path={path} size={17} /></i>
              <time>{time12(s.start)}{(n === 0 || s.date !== steps[n - 1].date) && <small>{shortDay(s.date)}</small>}</time>
              <div>
                <b>{DO[s.type] && `${s.type === "wait" && !s.title.endsWith(")") ? "Board the boat here" : DO[s.type]}: `}{s.title.replace(/^(Start from|Reach|Get down at|Fly|Boat from) /, "")}</b>
                {s.note && <p>{s.note}</p>}
                {s.point && (s.type === "wait" || s.type === "jetty" || s.type === "arrive") && <a href={mapsLink(...s.point)} target="_blank" rel="noreferrer">Directions</a>}
              </div>
            </li>
          );
        })}
      </ol>
      <a className={styles.search} href={flightLink(a.code, b.code, day)} target="_blank" rel="noopener noreferrer">See real flights {a.code} → {b.code} on {shortDay(day)}</a>
      {roadAsFast(flight) && <p className="note">Going by road may take about the same time as this flight, or less, and costs less.</p>}
      <p className={styles.hint}>Flight times and fares here are estimates. We do not have airline timetables, so check that a flight runs on your day before you book anything else. Airport list: OurAirports, {AIRPORTS_CHECKED}.</p>
    </section>
  );
}
