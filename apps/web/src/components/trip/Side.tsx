import type { PoiState, TripData } from "@vahro/core/api";
import { adventuresFor } from "@vahro/core/data/adventures";
import { MODE_NAMES } from "@vahro/core/data/tripForm";
import { pathOf, PLANE, RATING, rupees, shortDay, ALERT_COLOURS, alertTitle, warningLines, weekday } from "@vahro/core/data/tripView";
import type { Plan } from "@vahro/core/engine/types";
import { Icon } from "../login/marks";
import type { Section } from "./Sections";
import styles from "./trip.module.css";


const CLOUD = "M7 18a4 4 0 0 1 0-8 5.500 5.500 0 0 1 10.500 1.500A3.300 3.300 0 0 1 17 18z";
const SUN = "M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M12 3v2 M12 19v2 M3 12h2 M19 12h2 M5.600 5.600l1.500 1.500 M16.900 16.900l1.500 1.500 M5.600 18.400l1.500-1.500 M16.900 7.100l1.500-1.500";
/** Picture for a day's chance of rain. */
const Sky = ({ rain, size }: { rain: number; size: number }) =>
  rain >= 50 ? <span style={{ color: "#2f7fd6" }}><Icon path={`${CLOUD} M9 20l-1 2 M13 20l-1 2`} size={size} /></span>
    : rain >= 25 ? <span style={{ color: "#6b8fb5" }}><Icon path={CLOUD} size={size} /></span>
      : <span style={{ color: "#f59e0b" }}><Icon path={SUN} size={size} /></span>;

export default function Side({ data, plan, onBudget, onSafety }: { data: TripData; plan: Plan; onBudget: () => void; onSafety: () => void }) {
  const last = plan.schedule[plan.schedule.length - 1].date;
  const days = data.weather.filter((w) => w.date <= last);
  const [label, tone] = RATING[data.season.rating] ?? RATING.C;
  const { men, women, children, seniors, mode, fuel } = data.input;
  const adults = men + women + seniors;
  const drives = ["car", "bike", "ev", "rental"].includes(mode);
  const rows: [string, string, string][] = [
    ["M5 21L9 3 M19 21L15 3 M12 5v2 M12 11v2 M12 17v2", data.flight ? "By Road" : "Total Distance", `${plan.totalKm} km`],
    ...(data.flight ? [[PLANE, "By Air (both ways)", `${Math.round(data.flight.airKm * 2)} km`] as [string, string, string]] : []),
    ["M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z M12 7v5l3 2", data.flight ? "Time Travelling" : "Time on the Road", `~ ${Math.floor(plan.driveHours)} h ${Math.round((plan.driveHours % 1) * 60)} m`],
    ["M3 19V6 M3 15h18v4 M21 15v-3a3 3 0 0 0-3-3h-7v6", "Total Nights", `${plan.nights}`],
    ["M9 11a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7z M3 20c0-4 3-6 6-6s6 2 6 6 M16 11a3 3 0 0 0 0-6 M17 14c2.500.500 4 2.500 4 6", "Travellers", `${adults + children} (${adults}A${children ? ` + ${children}C` : ""})`],
    [data.flight ? PLANE : "M4 17v-5l2-5h12l2 5v5z M4 12h16 M7 20v-3 M17 20v-3", "Transport", drives && mode !== "ev" ? `${MODE_NAMES[mode]} (${fuel === "cng" ? "CNG" : fuel[0].toUpperCase() + fuel.slice(1)})` : MODE_NAMES[mode]],
  ];

  return (
    <aside className={styles.side}>
      <section className={styles.weather}>
        <div className={styles.now}>
          <Sky rain={days.length ? Math.max(...days.map((w) => w.rain)) : 0} size={52} />
          <div>
            <b>{data.to.name} Weather</b> <small>({shortDay(plan.schedule[0].date)} – {shortDay(last)})</small>
            {days.length > 0 && <strong>{Math.round(Math.min(...days.map((w) => w.min)))} – {Math.round(Math.max(...days.map((w) => w.max)))}°C</strong>}
            <em className={styles[tone]}>{label}</em>
          </div>
        </div>
        {days.length ? (
          <ul>
            {days.slice(0, 5).map((w) => (
              <li key={w.date} title={`${w.rain}% chance of rain`}>
                <Sky rain={w.rain} size={26} /><b>{weekday(w.date)}</b><span>{Math.round(w.min)}°/{Math.round(w.max)}°</span><small>{w.rain}% rain</small>
              </li>
            ))}
          </ul>
        ) : <p className="muted">A live forecast is available only for dates within about 16 days. The rating is seasonal.</p>}
        {data.air && <p className="muted">Air now: <b>{data.air.aqi} {data.air.label}</b> ({data.air.scale}). <a href={data.air.url} target="_blank" rel="noreferrer">{data.air.source}</a></p>}
        {!!data.alerts?.length && (
          <ul className={styles.alerts}>{data.alerts.slice(0, 3).map((a, i) => <li key={i} style={{ color: ALERT_COLOURS[a.colour] }}>{alertTitle(a)}</li>)}</ul>
        )}
        {!!data.alerts?.length && <button type="button" className={styles.alertLink} onClick={onSafety}>See all alerts</button>}
        {!!data.warnings?.days.length && <p className="muted"><b>IMD warning.</b> {warningLines(data.warnings).join("; ")}</p>}
      </section>

      <section className={styles.summary}>
        <h2><Icon path="M4 7h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h11 M16 13.500h.010" size={24} /> Trip Summary</h2>
        <dl>{rows.map(([path, name, value]) => <div key={name}><Icon path={path} size={18} /><dt>{name}</dt><dd>{value}</dd></div>)}</dl>
        <h3>Estimated Budget <b>{rupees(plan.total)}</b></h3>
        <dl>{plan.costs.map((c) => <div key={c.label}><dt>{c.label}</dt><dd>{rupees(c.amount)}</dd></div>)}</dl>
        <button type="button" onClick={onBudget}>View Detailed Budget →</button>
      </section>
    </aside>
  );
}

export function BottomCards({ data, poi, onOpen }: { data: TripData; poi: PoiState; onOpen: (s: Section) => void }) {
  const count = (...kinds: string[]) => poi.pois.filter((p) => kinds.includes(p.kind)).length;
  const found = (n: number, where: string) => (poi.loading ? "Loading…" : n ? `${n} ${where}` : "None loaded yet");
  const cards: [string, string, string, string, Section][] = [
    ["card-hotel.jpg", `Hotels in ${data.to.name}`, "Est. ₹1,200 – ₹5,500 / night", found(count("hotel"), "on the map"), "Stay & food"],
    ["card-food.jpg", "Food & Restaurants", data.destination.food.slice(0, 2).join(", ") || "Local food and cafés", found(count("food"), "on the map"), "Stay & food"],
    ["", "Fuel & EV Stations", "Fuel pumps and EV chargers", found(count("fuel", "ev"), "on this trip"), "Fuel & EV"],
    ["card-adventure.jpg", "Adventure Activities", `Suited to ${data.destination.terrain.slice(0, 2).join(" and ") || "this area"}`, `${adventuresFor(data.destination.terrain).length} ideas`, "Adventure"],
  ];
  return (
    <div className={styles.bottom}>
      {cards.map(([file, title, text, total, section]) => (
        <button type="button" key={title} onClick={() => onOpen(section)}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {file ? <img src={`/${file}`} alt="" /> : <i><Icon path={pathOf("fuel")} size={38} /></i>}
          <span><b>{title}</b><span>{text}</span><span>{total}</span></span>
          <Icon path="M9 5l7 7-7 7" size={20} />
        </button>
      ))}
    </div>
  );
}
