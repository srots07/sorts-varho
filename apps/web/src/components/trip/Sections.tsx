"use client";
import type { Poi, PoiKind, PoiState, TripData } from "@vahro/core/api";
import { adventuresFor } from "@vahro/core/data/adventures";
import { matchesSight } from "@vahro/core/data/start";
import { clock } from "@vahro/core/engine/plan";
import { ALERT_COLOURS, ALERT_SITE, alertTime, alertTitle, ALERTS_DOWN, CHECKLIST, EMERGENCY, EV_YATRA, IMD_SITE, mapsLink, moreSights, NO_ALERTS, searchLink, SIGHTS_NOTE, stayLinks, STOPS, STOPS_NOTE, stopsOf, warningLines, wayText, type Tab } from "@vahro/core/data/tripView";
import Chargers from "./Chargers";
import MorePlaces from "./MorePlaces";

export const SECTIONS = ["Sights", "Stay & food", "Fuel & EV", "Transport", "Safety", "Adventure"] as const;
export type Section = (typeof SECTIONS)[number];
export const isSection = (tab: Tab): tab is Section => (SECTIONS as readonly Tab[]).includes(tab);

function PoiList({ pois, empty }: { pois: Poi[]; empty: string }) {
  if (!pois.length) return <p className="muted">{empty}</p>;
  return (
    <div className="list">
      {pois.map((p) => (
        <div className="item" key={p.id}>
          <b>{p.name}</b>
          <div className="muted">{p.detail || "No further details listed"}</div>
          <a href={mapsLink(p.lat, p.lng)} target="_blank" rel="noreferrer">Directions</a>
          {p.url && <> · <a href={p.url} target="_blank" rel="noreferrer">Details and comments</a></>}
        </div>
      ))}
    </div>
  );
}

/** The full lists behind the dashboard. */
export default function Sections({ data, poi, tab, onTab, find, onFind }: {
  data: TripData; poi: PoiState; tab: Section; onTab: (t: Section) => void; find: string; onFind: (text: string) => void;
}) {
  const by = (k: PoiKind, where?: Poi["where"]) => poi.pois.filter((p) => p.kind === k && (!where || p.where === where));
  // One kind of sight or one activity, chosen on the planner's start page.
  const activities = adventuresFor(data.destination.terrain);
  const sights = find && tab === "Sights" ? data.places.filter((p) => matchesSight(find, p)) : data.places;
  const chosen = find && tab === "Adventure" ? activities.filter((a) => a.name === find) : activities;
  const more = moreSights(data, poi.pois);
  const pick = (list: Poi[]) => (find && tab === "Sights" ? list.filter((p) => matchesSight(find, { name: p.name, kind: p.detail })) : list);
  const some = sights.length + pick(more.near).length + pick(more.way).length;
  const near = some ? pick(more.near) : more.near, way = some ? pick(more.way) : more.way;
  const found = tab === "Sights" ? some : chosen.length;
  const only = find && (tab === "Sights" || tab === "Adventure") && (
    <p className="row" role="status">
      <span>{found ? <>Showing <b>{find}</b> only.</> : <>We have no <b>{find.toLowerCase()}</b> listed for {data.to.name} yet, so here is everything.</>}</span>
      {found > 0 && <button type="button" className="chip" onClick={() => onFind("")}>Show all</button>}
    </p>
  );
  return (
    <div>
      <div className="tabs" role="tablist" id="sections">
        {SECTIONS.map((t) => <button key={t} role="tab" aria-selected={tab === t} className={tab === t ? "on" : ""} onClick={() => onTab(t)}>{t}</button>)}
      </div>
      <section className="card">
        {tab === "Sights" && (
          <>
            <h2>What to see in and around {data.to.name}</h2>
            {only}
            {data.destination.nearby.length > 0 && <p>Nearby for spare time: {data.destination.nearby.join(", ")}</p>}
            {!data.destination.curated && <p className="muted">These come straight from OpenStreetMap and have not been checked by our team.</p>}
            <div className="list">
              {(some ? sights : data.places).map((p) => (
                <div className="item" key={p.name + p.lat}>
                  <b>{p.name}</b>
                  <div className="muted">
                    {p.kind} · {p.minutes} min · {p.fee === undefined ? "fee unknown" : p.fee ? `about ₹${p.fee}` : "free"}
                    {p.open !== undefined && ` · ${clock(p.open)}–${clock(p.close!)} (confirm)`}
                  </div>
                  <a href={mapsLink(p.lat, p.lng)} target="_blank" rel="noreferrer">Directions</a>
                </div>
              ))}
            </div>
            {!data.places.length && <p className="muted">No places listed yet for this destination.</p>}
            <h3>On the way from {data.flight ? `${data.flight.to.city} airport` : data.from.name} to {data.to.name}{way.length > 0 && ` (${way.length})`}</h3>
            <PoiList pois={way.map((p) => ({ ...p, detail: wayText(p, data) }))} empty={poi.loading ? "Loading…" : "No sights found within 10 km of the road."} />
            <h3>More places near {data.to.name}{near.length > 0 && ` (${near.length})`}</h3>
            <PoiList pois={near} empty={poi.loading ? "Loading…" : "No more places found within 20 km."} />
            <p className="muted">{SIGHTS_NOTE}</p>
          </>
        )}

        {tab === "Stay & food" && (
          <>
            {data.destination.food.length > 0 && <><h2>Famous food</h2><div className="row">{data.destination.food.map((f) => <span className="chip" key={f}>{f}</span>)}</div></>}
            <h3>Stays near {data.to.name} ({by("hotel").length})</h3>
            <p className="muted">
              Room prices are not available from map data. Check them for your dates on{" "}
              {stayLinks(data).map((s, i) => <span key={s.name}>{i > 0 && ", "}<a href={s.url} target="_blank" rel="noreferrer">{s.name}</a></span>)}.
              The budget assumes about ₹1,200 (budget), ₹2,800 (standard) and ₹5,500 (premium) a room per night.
            </p>
            <PoiList pois={by("hotel")} empty="No stays loaded yet." />
            <MorePlaces lat={data.to.lat} lng={data.to.lng} kind="hotel" />
            <h3>Restaurants in {data.to.name}</h3>
            <PoiList pois={by("food", "destination")} empty="No restaurants loaded yet." />
            <MorePlaces lat={data.to.lat} lng={data.to.lng} kind="food" />
            <h3>Food and tea stops on the way</h3>
            <PoiList pois={by("food", "route")} empty="No route eateries loaded yet." />
            <h3>Toilets and rest points</h3>
            <PoiList pois={by("toilet")} empty="No public toilets mapped near the stops. Fuel stations and restaurants usually have them." />
          </>
        )}

        {tab === "Fuel & EV" && (
          <>
            <h2>Fuel stations on the route and at {data.to.name} ({by("fuel").length})</h2>
            <p className="muted">Listed on the map does not mean open or in stock. Listed in order of distance from {data.flight ? `${data.flight.to.city} airport` : data.from.name}.</p>
            <PoiList pois={by("fuel")} empty="No fuel stations loaded yet." />
            <Chargers all={by("ev")}>
              {(list) => <PoiList pois={list} empty={by("ev").length ? "No charger is listed with this choice." : "No chargers mapped here. Check your charging network's app before relying on this route."} />}
            </Chargers>
            <p className="muted">Official government list: <a href={EV_YATRA.url} target="_blank" rel="noreferrer">{EV_YATRA.name}</a></p>
          </>
        )}

        {tab === "Transport" && (
          <>
            <h2>Government transport</h2>
            {data.bus.filter((b, i, a) => a.findIndex((x) => x.name === b.name) === i).map((b) => (
              <p key={b.name}><b>{b.bus}</b> ({b.name}) {b.url ? <a href={b.url} target="_blank" rel="noreferrer">Timetable and booking</a> : <span className="muted">– ask at the bus stand</span>}</p>
            ))}
            {!data.bus.length && <p className="muted">State operator not identified.</p>}
            <p><a href="https://www.irctc.co.in" target="_blank" rel="noreferrer">Trains: IRCTC</a>{data.to.name === "Ooty" && " · The Nilgiri Mountain Railway runs from Mettupalayam via Coonoor. Book early."}</p>
            <p><a href="https://www.redbus.in" target="_blank" rel="noreferrer">Private buses: redBus</a></p>
            {STOPS.map(([kind, title, none]) => {
              const list = stopsOf(kind, poi.pois, data);
              return (
                <div key={kind}>
                  <h3>{title}{list.length > 0 && ` (${list.length})`}</h3>
                  <PoiList pois={list.map((p) => ({ ...p, detail: [p.near, p.detail].filter(Boolean).join(" · ") }))} empty={poi.loading ? "Loading…" : none} />
                </div>
              );
            })}
            <p className="muted">{STOPS_NOTE}</p>
            <h3>Rentals and taxis</h3>
            <p><a href={searchLink(`car and bike rental in ${data.to.name}`)} target="_blank" rel="noreferrer">Search rentals in {data.to.name}</a></p>
            <p className="muted">Ask about deposit, km limit, insurance and licence before paying. We do not show seats or timetables we cannot confirm.</p>
          </>
        )}

        {tab === "Safety" && (
          <>
            <h2>Emergency</h2>
            <div className="row">
              {EMERGENCY.map(([number, who]) => <a className="chip" key={number} href={`tel:${number}`}>Call {number} · {who}</a>)}
            </div>
            <p className="muted">112 is the all-India number for police, fire and ambulance. <a href="https://112.gov.in" target="_blank" rel="noreferrer">About 112</a></p>
            <h3>Official alerts</h3>
            {data.alerts?.map((a, i) => (
              <div className="note" key={i} style={{ borderLeft: `5px solid ${ALERT_COLOURS[a.colour]}` }}>
                <b style={{ color: ALERT_COLOURS[a.colour] }}>{alertTitle(a)}</b>
                <div>{a.text}</div>
                <div className="muted">{alertTime(a)}</div>
              </div>
            ))}
            <p className="muted">{!data.alerts ? ALERTS_DOWN : !data.alerts.length ? NO_ALERTS : ""} <a href={ALERT_SITE} target="_blank" rel="noreferrer">Source: SACHET, National Disaster Management Authority</a></p>
            <h3>Weather warnings</h3>
            {data.warnings
              ? <div className="note">{warningLines(data.warnings).map((l) => <div key={l}>{l}</div>)}<a href={IMD_SITE} target="_blank" rel="noreferrer">Source: IMD</a></div>
              : <p className="muted">Check <a href={IMD_SITE} target="_blank" rel="noreferrer">IMD district warnings</a> before you leave.</p>}
            <h3>Rules for this trip</h3>
            {data.rules.map((r) => (
              <div className="note" key={r.id}>
                <b>{r.title}</b><br />{r.detail} {r.url && <a href={r.url} target="_blank" rel="noreferrer">Official site</a>}
                <div>Last checked: {r.checked}</div>
              </div>
            ))}
            {!data.rules.length && <p className="muted">No special rules in our list. That does not mean there are none.</p>}
            <h3>Before you leave</h3>
            <ul>{CHECKLIST.map((c) => <li key={c}>{c}</li>)}</ul>
            <h3>Hospitals</h3><PoiList pois={by("hospital")} empty="No hospitals loaded yet." />
            <h3>Police stations</h3><PoiList pois={by("police")} empty="No police stations loaded yet." />
          </>
        )}

        {tab === "Adventure" && (
          <>
            <h2>Activities that suit the terrain at {data.to.name}</h2>
            {only}
            <div className="note">These fit the landscape. It does not mean someone offers them here. Book only with a licensed operator and check safety gear and insurance.</div>
            <div className="list">
              {(chosen.length ? chosen : activities).map((a) => (
                <div className="item" key={a.name}>
                  <b>{a.name}</b><div className="muted">{a.category}</div>
                  <a href={searchLink(`${a.name} operator near ${data.to.name}`)} target="_blank" rel="noreferrer">Find operators</a>
                </div>
              ))}
            </div>
          </>
        )}
      </section>
    </div>
  );
}
