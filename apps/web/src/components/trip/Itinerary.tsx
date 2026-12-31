"use client";
import { useEffect, useState } from "react";
import { DICT, useLang } from "@/lib/i18n";
import type { Poi, PoiState, TripData } from "@vahro/core/api";
import { LOOK, MONTHS, mapsLink, nearestPlace, rupees, shortDay, time12 } from "@vahro/core/data/tripView";
import { buildBookingLinks } from "@vahro/core/engine/bookingLinks";
import { assessDepartureWindow } from "@vahro/core/engine/departureWindow";
import { calculateRouteScore } from "@vahro/core/engine/routeScore";
import { estimateEvRange } from "@vahro/core/engine/evRange";
import { addDays } from "@vahro/core/engine/plan";
import type { Item, Plan, Tier } from "@vahro/core/engine/types";
import { photoOf } from "../home/Cards";
import { Icon } from "../login/marks";
import FeedbackCard from "./FeedbackCard";
import ExpenseTracker from "./ExpenseTracker";
import LiveWatch from "./LiveWatch";
import ReportPlaceButton from "./ReportPlaceButton";
import TripChecklist from "./TripChecklist";
import styles from "./trip.module.css";

/** The two road parts of a trip by air. */
export type AirLeg = "toAirport" | "toPlace";
export type LeftTab = "Itinerary" | "Budget" | "Details";

function Nearest({ item, pois }: { item: Item; pois: Poi[] }) {
  const near = nearestPlace(item, pois);
  return near && <a href={mapsLink(near.place.lat, near.place.lng)} target="_blank" rel="noreferrer">{near.place.name} ({near.km.toFixed(1)} km off)</a>;
}

export default function Itinerary({ data, poi, plan, onTier, tab, onTab, budget, notice, onSave, onEdit, onLive }: {
  data: TripData; poi: PoiState; plan: Plan; onTier: (t: Tier) => void; tab: LeftTab; onTab: (t: LeftTab) => void;
  budget: React.ReactNode; notice: string; onSave: () => void; onEdit: () => void; onLive: (leg?: AirLeg) => void;
}) {
  const [planB, setPlanB] = useState(false);
  const [copiedWa, setCopiedWa] = useState(false);
  const [offlinePackSaved, setOfflinePackSaved] = useState(false);
  const [lang] = useLang();
  const t = DICT[lang];
  const editStorageKey = `vahro:itinerary:${data.from.name}:${data.to.name}:${data.input.startDate}:${plan.tier}`;
  const [dayEdits, setDayEdits] = useState<Record<number, { order?: number[]; removed?: number[]; added?: string[] }>>({});
  const [customStop, setCustomStop] = useState<Record<number, string>>({});

  useEffect(() => {
    try {
      const raw = localStorage.getItem(editStorageKey);
      setDayEdits(raw ? JSON.parse(raw) : {});
    } catch { setDayEdits({}); }
  }, [editStorageKey]);

  const saveDayEdits = (next: Record<number, { order?: number[]; removed?: number[]; added?: string[] }>) => {
    setDayEdits(next);
    try { localStorage.setItem(editStorageKey, JSON.stringify(next)); } catch { /* ignore */ }
  };
  const { men, women, children, seniors } = data.input;
  const people = men + women + children + seniors;
  const season = data.season;
  const book = buildBookingLinks({
    from: data.from.name,
    to: data.to.name,
    startDate: data.input.startDate,
    endDate: addDays(data.input.startDate, Math.max(1, plan.nights)),
  });
  const departure = assessDepartureWindow({
    startDate: data.input.startDate,
    weather: data.weather,
    warnings: data.warnings,
    alerts: data.alerts,
  });
  const hasWeatherRisk =
    departure.status === "caution" ||
    (data.weather ?? []).some((w) => w.rain >= 20);
  const readiness = calculateRouteScore({
    weather: data.weather,
    warnings: data.warnings,
    alerts: data.alerts,
    air: data.air,
  });
  const evEst = data.input.mode === "ev" ? estimateEvRange({ distanceKm: data.route.distanceKm }) : null;

  const share = async () => {
    const title = `${data.from.name} to ${data.to.name} trip`;
    if (navigator.share) return navigator.share({ title, url: location.href }).catch(() => { /* closed by the visitor */ });
    window.open(`https://wa.me/?text=${encodeURIComponent(`${title} on SORTS VAHRO: ${location.href}`)}`, "_blank", "noopener");
  };
  /** Closed days do not print, so open them all first; the browser's print window can save a PDF. */
  const exportPdf = () => {
    onTab("Itinerary");
    setTimeout(() => {
      document.querySelectorAll<HTMLDetailsElement>(`.${styles.day}`).forEach((d) => { d.open = true; });
      window.print();
    }, 60);
  };

  return (
    <section className={styles.left}>
      <div className={styles.cover} style={{ backgroundImage: `linear-gradient(100deg, rgba(4,30,32,.82), rgba(4,30,32,.3)), url("${photoOf(data.to.name) ?? "/login-bg.webp"}")` }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo.webp" alt="" />
        <div>
          <h1>{data.from.name} → {data.to.name}</h1>
          <p>{plan.days} {plan.days === 1 ? "Day" : "Days"} / {plan.nights} {plan.nights === 1 ? "Night" : "Nights"} • {people} {people === 1 ? "Traveller" : "Travellers"}</p>
        </div>
        <button type="button" onClick={onEdit}>Edit</button>
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", margin: "0.35rem 0" }}>
        <span className="chip">{t.routeReadiness}: {readiness.score}/100 ({readiness.label})</span>
      </div>

      {evEst && (
        <div className="note ok" style={{ margin: "0.35rem 0" }}>
          <b>EV Range &amp; Charging:</b> {evEst.advice}
        </div>
      )}

      <div className={styles.tiers} role="group" aria-label="Choose a plan">
        {data.plans.map((p) => (
          <button type="button" key={p.tier} aria-pressed={p.tier === plan.tier} onClick={() => onTier(p.tier)}>
            <small>{p.name}</small><b>{rupees(p.total)}</b><small>{p.days} {p.days === 1 ? "day" : "days"}</small>
          </button>
        ))}
      </div>

      <div style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem", padding: "0.25rem 0" }} aria-label="Book trip">
        <a href={book.trains} target="_blank" rel="noopener noreferrer">Book Trains</a>
        <a href={book.flights} target="_blank" rel="noopener noreferrer">Book Flights</a>
        <a href={book.buses} target="_blank" rel="noopener noreferrer">Book Buses</a>
        <a href={book.stays} target="_blank" rel="noopener noreferrer">Book Stays</a>
      </div>

      {departure.status === "caution" && (
        <div className={departure.severity === "red" ? "note bad" : "note"} role="status">
          <b>Best Departure Window:</b> {departure.severity?.toUpperCase()} alert on {data.input.startDate} ({departure.reason})
          {departure.suggestedDate ? ` — next clear day: ${departure.suggestedDate}` : ""}
        </div>
      )}

      {hasWeatherRisk && (
        <div style={{ margin: "0.35rem 0" }}>
          <button type="button" aria-pressed={planB} onClick={() => setPlanB(!planB)}>
            {planB ? "Hide Plan B: Rain / Alert Backup" : "Plan B: Rain / Alert Backup"}
          </button>
          {planB && (
            <div className="note" style={{ marginTop: "0.4rem" }}>
              <b>Backup tips:</b> Prioritize indoor sights, museums, and local cafes; keep extra highway buffer time; and check the alternate transport links above if roads are affected.
            </div>
          )}
        </div>
      )}

      {data.flight ? (["toAirport", "toPlace"] as const).map((leg) => (
        <button type="button" key={leg} className={styles.startTrip} onClick={() => onLive(leg)}><Icon path="M3 11l18-8-8 18-2-8z" size={19} /> {leg === "toAirport" ? `${data.from.name} → ${data.flight!.from.code} airport` : `${data.flight!.to.code} airport → ${data.to.name}`} <small>live road map</small></button>
      )) : <button type="button" className={styles.startTrip} onClick={() => onLive()}><Icon path="M3 11l18-8-8 18-2-8z" size={19} /> Start Trip <small>live road map</small></button>}

      <div className={styles.leftTabs}>
        {([["Itinerary", "M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z M4 10h16 M8 3v4 M16 3v4"], ["Budget", "M4 7h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h11"], ["Details", "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z M12 11v5 M12 8h.010"]] as [LeftTab, string][]).map(([label, path]) => (
          <button type="button" key={label} aria-pressed={tab === label} onClick={() => onTab(label)}><Icon path={path} size={18} /> {label}</button>
        ))}
      </div>

      <div className={styles.scroll}>
        {tab === "Itinerary" && Object.keys(dayEdits).length > 0 && (
          <div style={{ textAlign: "right", marginBottom: "0.35rem" }}>
            <button type="button" onClick={() => saveDayEdits({})} style={{ fontSize: "0.8rem", padding: "0.2rem 0.5rem" }}>
              Reset itinerary
            </button>
          </div>
        )}
        {tab === "Itinerary" && plan.schedule.map((d, i) => {
          const ed = dayEdits[d.n] ?? {};
          const removed = new Set(ed.removed ?? []);
          const baseOrder = ed.order ?? d.items.map((_, idx) => idx);
          const visibleIdx = baseOrder.filter((idx) => !removed.has(idx) && d.items[idx]);
          const move = (pos: number, dir: -1 | 1) => {
            const target = pos + dir;
            if (target < 0 || target >= visibleIdx.length) return;
            const nextOrder = [...visibleIdx];
            [nextOrder[pos], nextOrder[target]] = [nextOrder[target], nextOrder[pos]];
            saveDayEdits({ ...dayEdits, [d.n]: { ...ed, order: nextOrder } });
          };
          const removeStop = (origIdx: number) => {
            saveDayEdits({ ...dayEdits, [d.n]: { ...ed, removed: [...(ed.removed ?? []), origIdx] } });
          };
          const addCustom = (e: React.FormEvent) => {
            e.preventDefault();
            const txt = (customStop[d.n] ?? "").trim();
            if (!txt) return;
            saveDayEdits({ ...dayEdits, [d.n]: { ...ed, added: [...(ed.added ?? []), txt] } });
            setCustomStop({ ...customStop, [d.n]: "" });
          };

          return (
          <details className={styles.day} key={`${plan.tier}-${d.n}`} open={i === 0}>
            <summary>
              <b>Day {d.n}</b><time>{shortDay(d.date)}</time>
              <span>{d.title}</span>
              <Icon path="M7 10l5 5 5-5" size={16} />
            </summary>
            <ol>
              {visibleIdx.map((origIdx, pos) => {
                const item = d.items[origIdx];
                const [path, colour] = LOOK[item.type];
                return (
                  <li key={`${origIdx}-${pos}`}>
                    <i style={{ color: colour }}><Icon path={path} size={19} /></i>
                    <time>{time12(item.start)}</time>
                    <div>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.35rem" }}>
                        <span>{item.title}{!!item.km && <small> · km {item.km}</small>}</span>
                        <span style={{ display: "inline-flex", gap: "0.2rem" }}>
                          <button type="button" aria-label="Move up" onClick={() => move(pos, -1)} disabled={pos === 0} style={{ padding: "0 0.3rem", fontSize: "0.75rem" }}>↑</button>
                          <button type="button" aria-label="Move down" onClick={() => move(pos, 1)} disabled={pos === visibleIdx.length - 1} style={{ padding: "0 0.3rem", fontSize: "0.75rem" }}>↓</button>
                          <button type="button" aria-label="Remove stop" onClick={() => removeStop(origIdx)} style={{ padding: "0 0.3rem", fontSize: "0.75rem" }}>×</button>
                        </span>
                      </div>
                      {item.note && <p>{item.note}</p>}
                      <Nearest item={item} pois={poi.pois} />
                      {item.type === "sight" && <ReportPlaceButton placeName={item.title} destination={data.to.name} />}
                    </div>
                  </li>
                );
              })}
              {(ed.added ?? []).map((label, idx) => (
                <li key={`custom-${idx}`}>
                  <i style={{ color: "var(--brand)" }}><Icon path="M12 5v14 M5 12h14" size={17} /></i>
                  <time>Custom</time>
                  <div>{label}</div>
                </li>
              ))}
            </ol>
            <form onSubmit={addCustom} style={{ display: "flex", gap: "0.35rem", marginTop: "0.4rem" }}>
              <input
                type="text"
                placeholder="+ Add custom stop..."
                value={customStop[d.n] ?? ""}
                onChange={(e) => setCustomStop({ ...customStop, [d.n]: e.target.value })}
              />
              <button type="submit">Add</button>
            </form>
          </details>
          );
        })}

        {tab === "Budget" && budget}

        {tab === "Details" && (
          <>
            <div className={`note ${season.rating === "G" ? "ok" : season.rating === "A" ? "bad" : ""}`}>
              <b>{season.rating === "G" ? "Good time to travel." : season.rating === "A" ? "Consider other dates." : "Travel with caution."}</b>{" "}
              {season.note} Best months: {season.bestMonths.map((m) => MONTHS[m - 1]).join(", ")}.
              {season.typical && " This is a general rating for the plains, not specific to this place."}
              {season.alternatives.length > 0 && ` Better this month: ${season.alternatives.map((a) => a.name).join(", ")}.`}
            </div>
            {[...plan.warnings, ...data.notes].map((n) => <div className="note" key={n}>{n}</div>)}
            {data.rules.map((r) => <div className="note" key={r.id}><b>{r.title}</b><br />{r.detail}</div>)}
            <p className="muted">Times are planning slots. Traffic, weather and gate rules can change them.</p>
          </>
        )}
      </div>

      {notice && <p className={styles.saved} role="status">{notice}</p>}
      <div className={styles.actions}>
        <button type="button" onClick={onSave}><Icon path="M12 20S4 15 4 9a4 4 0 0 1 8-1.500A4 4 0 0 1 20 9c0 6-8 11-8 11z" size={17} /> Save Trip</button>
        <button type="button" onClick={share}><Icon path="M18 8a3 3 0 1 0 0-6 3 3 0 0 0 0 6z M6 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z M18 22a3 3 0 1 0 0-6 3 3 0 0 0 0 6z M8.600 13.500l6.800 4 M15.400 6.500l-6.800 4" size={17} /> Share</button>
        <button type="button" onClick={exportPdf}><Icon path="M12 15V3 M8 7l4-4 4 4 M5 12v8h14v-8" size={17} /> Export PDF</button>
        <button
          type="button"
          onClick={() => {
            const summary = `${data.from.name} to ${data.to.name} (${plan.days}D/${plan.nights}N, ${data.input.startDate})\nRoute Readiness: ${readiness.score}/100 (${readiness.label})\nEst. per person: ${rupees(plan.perPerson)}\n${typeof location !== "undefined" ? location.href : ""}`;
            navigator.clipboard?.writeText(summary).then(() => {
              setCopiedWa(true);
              setTimeout(() => setCopiedWa(false), 2000);
            }).catch(() => {});
          }}
        >
          {copiedWa ? "Copied!" : "Copy for WhatsApp"}
        </button>
        <button
          type="button"
          onClick={() => {
            try {
              localStorage.setItem(
                `vahro:offline-pack:${data.from.name}:${data.to.name}:${data.input.startDate}`,
                JSON.stringify({ savedAt: new Date().toISOString(), data }),
              );
              setOfflinePackSaved(true);
            } catch { /* ignore */ }
          }}
        >
          {offlinePackSaved ? "Offline Ready (112 / 108 / 1033)" : "Save Offline Highway Pack"}
        </button>
      </div>
      <FeedbackCard routeSummary={`${data.from.name} to ${data.to.name}`} />
      <LiveWatch storageKey={`vahro:watch:${data.from.name}:${data.to.name}:${data.input.startDate}`} routeScore={readiness.score} />
      <ExpenseTracker storageKey={`vahro:expenses:${data.from.name}:${data.to.name}:${data.input.startDate}`} />
      <TripChecklist
        storageKey={`vahro:checklist:${data.from.name}:${data.to.name}:${data.input.startDate}`}
        mode={data.input.mode}
        hasWeatherRisk={hasWeatherRisk}
      />
    </section>
  );
}
