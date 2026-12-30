"use client";
import { FIELD_ICONS } from "@vahro/core/data/loginContent";
import { PROMISES } from "@vahro/core/data/home";
import { DESTINATIONS, findDestination } from "@vahro/core/data/destinations";
import { FUELS, headCount, localDate, MODES, PEOPLE, peopleText, withFuel, withMode } from "@vahro/core/data/tripForm";
import { fullDate, type Tab } from "@vahro/core/data/tripView";
import { placeName } from "@vahro/core/data/myPlace";
import { VEHICLE } from "@vahro/core/data/vehicles";
import type { Fuel, Mode, TripInput } from "@vahro/core/engine/types";
import { useEffect, useRef, useState } from "react";
import { post } from "@/lib/api";
import { Icon } from "../login/marks";

export const MODE_TABS: [string, Tab, string][] = [
  ["Plan Complete Trip", "Day plan", "M6 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4z M18 9a2 2 0 1 0 0-4 2 2 0 0 0 0 4z M8 17h8a3 3 0 0 0 0-6H8a3 3 0 0 1 0-6h8"],
  ["Route Only", "Map", "M5 21L9 3 M19 21L15 3 M12 5v2 M12 11v2 M12 17v2"],
  ["Hotels & Stays", "Stay & food", "M3 19V6 M3 15h18v4 M21 15v-3a3 3 0 0 0-3-3h-7v6"],
  ["Transport", "Transport", "M5 17V6a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v11z M5 11h14 M8 20v-3 M16 20v-3"],
  ["Adventure", "Adventure", "M2 20l7-12 4 7 3-4 6 9z"],
];
const PIN = "M12 21s-6-5.5-6-11a6 6 0 0 1 12 0c0 5.500-6 11-6 11z M12 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4z";

const DAY = 86_400_000;
/** YYYY-MM-DD plus whole days, computed in UTC so the time zone cannot shift the date. */
export const addDays = (date: string, days: number) => (date ? new Date(Date.parse(date) + days * DAY).toISOString().slice(0, 10) : "");

const stateOf = (place: string) => (/^(bengaluru|bangalore)$/i.test(place.trim()) ? "Karnataka" : findDestination(place)?.state);
const placeLabel = (label: string, place: string) => { const state = stateOf(place); return state ? `${label} · ${state}` : label; };

/** Shows "31 Dec 2026"; the real date input lies invisibly on top and opens the calendar. */
const DateField = ({ label, ...props }: React.InputHTMLAttributes<HTMLInputElement> & { label: string }) => (
  <span className="date">
    <b>{fullDate(String(props.value ?? "")) || "Choose date"}</b>
    <input type="date" required aria-label={label} onClick={(e) => { try { e.currentTarget.showPicker(); } catch { /* older browsers open it themselves */ } }} {...props} />
  </span>
);

export default function SearchCard({ value, onChange, onSubmit, busy, error, tab, onTab, toRef }: {
  value: TripInput; onChange: (v: TripInput) => void; onSubmit: () => void; busy: boolean; error: string;
  tab: Tab; onTab: (t: Tab) => void; toRef: React.RefObject<HTMLInputElement | null>;
}) {
  const [more, setMore] = useState(false);
  const [finding, setFinding] = useState(false);
  const [lost, setLost] = useState("");
  const latest = useRef(value);
  useEffect(() => { latest.current = value; });
  /** Only on this button: asks the browser where the visitor is and fills in the area's name. */
  const useMyLocation = () => {
    setLost("");
    if (!navigator.geolocation || !window.isSecureContext) return setLost("Your location works only on a secure (https) address. Please type a starting place.");
    setFinding(true);
    navigator.geolocation.getCurrentPosition(async ({ coords: c }) => {
      try {
        const res = await post("/api/where", { at: [c.latitude, c.longitude] });
        const body = await res.json();
        if (res.ok) onChange({ ...latest.current, from: body.from }); else setLost(body.error);
      } catch { setLost("Could not find your location's name. Please type a starting place."); }
      setFinding(false);
    }, (e) => {
      setFinding(false);
      setLost(e.code === e.PERMISSION_DENIED ? "Location is turned off for this site. Allow it in your browser's site settings, or type a starting place." : "Your location could not be found. Please type a starting place.");
    }, { enableHighAccuracy: true, timeout: 15_000, maximumAge: 60_000 });
  };
  const [today, setToday] = useState<string>(); // set in the browser, so the page and the server agree at first
  useEffect(() => setToday(localDate(new Date())), []);
  const people = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const close = (e: Event) => {
      const el = people.current;
      if (el && (e instanceof KeyboardEvent ? e.key === "Escape" : !el.contains(e.target as Node))) el.open = false;
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", close);
    return () => { document.removeEventListener("pointerdown", close); document.removeEventListener("keydown", close); };
  }, []);
  const set = (patch: Partial<TripInput>) => onChange({ ...value, ...patch });
  const num = (text: string) => (text === "" ? ("" as unknown as number) : Number(text));
  const self = ["car", "bike", "ev", "rental"].includes(value.mode);
  const unit = VEHICLE[value.fuel].unit;
  const total = headCount(value);
  const end = addDays(value.startDate, (value.days || 1) - 1);
  const setEnd = (date: string) => {
    if (date && value.startDate) set({ days: Math.min(15, Math.max(1, Math.round((Date.parse(date) - Date.parse(value.startDate)) / DAY) + 1)) });
  };
  const step = (key: (typeof PEOPLE)[number][0], by: number) => set({ [key]: Math.min(30, Math.max(0, value[key] + by)) });
  const number = (label: string, key: "budget" | "mileage" | "tank" | "fuelPrice", extra: React.InputHTMLAttributes<HTMLInputElement>) => (
    <label>{label}<input type="number" required value={value[key]} {...extra} onChange={(e) => set({ [key]: num(e.target.value) })} /></label>
  );

  return (
    // A field inside the hidden "vehicle and budget" section could not show its own error, so open it.
    <form className="search" onSubmit={(e) => { e.preventDefault(); onSubmit(); }} onInvalidCapture={(e) => { if ((e.target as HTMLElement).closest(".extra")) setMore(true); }}>
      <div className="toprow">
      <div className="modes">
        {MODE_TABS.map(([label, target, path]) => (
          <button type="button" key={label} aria-pressed={tab === target} onClick={() => onTab(target)}><Icon path={path} /> {label}</button>
        ))}
      </div>
        <button type="button" className="options" aria-expanded={more} aria-controls="trip-options" onClick={() => setMore(!more)}>
          <Icon path="M4 7h9 M17 7h3 M15 9a2 2 0 1 0 0-4 2 2 0 0 0 0 4z M4 17h3 M11 17h9 M9 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4z" size={18} />
          Vehicle, budget &amp; time <Icon path={more ? "M7 14l5-5 5 5" : "M7 10l5 5 5-5"} size={14} />
        </button>
      </div>

      <div style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem", marginBottom: "0.65rem" }} role="group" aria-label="Quick trip presets">
        {[
          { label: "Weekend Road Trip", mode: "car" as Mode, patch: { days: 3, men: 2, women: 0, children: 0, seniors: 0 } },
          { label: "Family Train Trip", mode: "train" as Mode, patch: { days: 5, men: 2, women: 2, children: 1, seniors: 0 } },
          { label: "EV Highway Drive", mode: "ev" as Mode, patch: { days: 3, men: 2, women: 0, children: 0, seniors: 0 } },
          { label: "Solo Budget", mode: "bus" as Mode, patch: { days: 4, men: 1, women: 0, children: 0, seniors: 0, budget: 8000 } },
        ].map((p) => (
          <button
            key={p.label}
            type="button"
            className="chip"
            onClick={() => onChange({ ...value, ...withMode(p.mode, value.fuel), ...p.patch })}
          >
            {p.label}
          </button>
        ))}
      </div>

      <div className="fields">
        <div className="box from"><Icon path={PIN} />
          <label>{placeLabel("From", value.from)}<input required list="places" placeholder="City or full address" value={placeName(value.from)} onChange={(e) => set({ from: e.target.value })} /></label>
          <button type="button" className="mine" title="Use my location" aria-label="Use my location as the start" disabled={finding} onClick={useMyLocation}><Icon path="M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z M12 2v3 M12 19v3 M2 12h3 M19 12h3" size={19} /></button>
        </div>
        <button type="button" className="swap" aria-label="Swap from and to" onClick={() => set({ from: value.to, to: value.from })}>
          <Icon path="M5 9h13l-4-4 M19 15H6l4 4" />
        </button>
        <label className="box"><Icon path={PIN} />
          <span>{placeLabel("To", value.to)}<input ref={toRef} required list="places" placeholder="Any place in India" value={placeName(value.to)} onChange={(e) => set({ to: e.target.value })} /></span>
        </label>
        <div className="box dates"><Icon path="M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z M4 10h16 M8 3v4 M16 3v4" />
          <span>Travel dates · {value.days || 1} {value.days === 1 ? "day" : "days"}
            <span className="pair">
              <DateField label="Start date" min={today} value={value.startDate} onChange={(e) => set({ startDate: e.target.value })} />
              <i>–</i>
              <DateField label="Return date" min={value.startDate} max={addDays(value.startDate, 14)} value={end} onChange={(e) => setEnd(e.target.value)} />
            </span>
          </span>
        </div>
        <details className="box people" ref={people}>
          <summary><Icon path="M9 11a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7z M3 20c0-4 3-6 6-6s6 2 6 6 M16 11a3 3 0 0 0 0-6 M17 14c2.500.500 4 2.500 4 6" />
            <span>Travellers<b>{total} <small>({peopleText(value) || "add people"})</small></b></span>
          </summary>
          <div className="popover">
            {PEOPLE.map(([key, label]) => (
              <div key={key}>
                <span>{label}</span>
                <button type="button" aria-label={`Fewer ${label}`} onClick={() => step(key, -1)}>−</button>
                <b>{value[key]}</b>
                <button type="button" aria-label={`More ${label}`} onClick={() => step(key, 1)}>+</button>
              </div>
            ))}
          </div>
        </details>
        <button className="go" disabled={busy}>{busy ? "Planning…" : <>Plan My Trip <span aria-hidden="true">→</span></>}</button>
      </div>

        <div className="extra" id="trip-options" hidden={!more}>
          {number("Total budget (₹)", "budget", { min: 0, step: 500 })}
          <label>Start time<input type="time" required value={value.startTime} onChange={(e) => set({ startTime: e.target.value })} /></label>
          <label>Transport
            <select value={value.mode} onChange={(e) => set(withMode(e.target.value as Mode, value.fuel))}>
              {MODES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </label>
          {self && value.mode !== "ev" && value.mode !== "bike" && (
            <label>Fuel
              <select value={value.fuel} onChange={(e) => set(withFuel(e.target.value as Fuel))}>
                {FUELS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
            </label>
          )}
          {self && number(`Mileage (km per ${unit})`, "mileage", { min: 2, max: 150, step: "any" })}
          {self && number(value.fuel === "ev" ? "Battery (kWh)" : `Tank (${unit})`, "tank", { min: 3, max: 200, step: "any" })}
          {self && number(`Price (₹ per ${unit})`, "fuelPrice", { min: 1, max: 300, step: "any" })}
        </div>

      {finding && <div className="note ok" role="status">Finding your location… Choose “Allow” if your browser asks.</div>}
      {lost && <div className="note bad" role="alert">{lost}</div>}
      {error && <div className="note bad" role="alert">{error}</div>}
      <ul className="promises">
        {PROMISES.map((p) => <li key={p}><i><Icon path={FIELD_ICONS.check} size={11} /></i>{p}</li>)}
      </ul>
      <datalist id="places">{DESTINATIONS.map((d) => <option key={d.name} value={d.name}>{d.state}</option>)}<option value="Bengaluru" /></datalist>
    </form>
  );
}
