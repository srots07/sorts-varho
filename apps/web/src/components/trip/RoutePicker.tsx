import type { RouteChoice } from "@vahro/core/api";
import { rupees } from "@vahro/core/data/tripView";
import type { RouteList } from "@/lib/useRoutes";
import styles from "./routes.module.css";

export const hours = (min: number) => { const m = Math.round(min / 5) * 5; return `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ""}`; };
export const routeName = (r: RouteChoice) => (r.boats?.length ? (r.boats.length > 1 ? `${r.boats.length} boats, changing at ${r.boats[0].to}` : `Boat from ${r.boats[0].from}`) : r.name ? `Via ${r.name}` : r.roads.length ? `By ${r.roads.slice(0, 2).join(" and ")}` : "Usual road");

/** Cards to compare the roads. `final` is the one the plan uses, `shown` the one being looked at. */
export default function RoutePicker({ routes, final, shown, onShow, onUse, onRetry, busy }: {
  routes: RouteList; final: string; shown: string; onShow: (via: string) => void; onUse: (via: string) => void; onRetry: () => void; busy: boolean;
}) {
  const { list, loading, failed } = routes;
  if (loading) return <p className={styles.line} role="status">Looking for other routes…</p>;
  if (failed) return <p className={styles.line} role="status">The other routes did not load. <button type="button" onClick={onRetry}>Retry</button></p>;
  if (!list.length) return null;
  const chosen = list.find((r) => r.via === final), look = list.find((r) => r.via === shown) ?? chosen;
  if (list.length === 1) return <p className={styles.line}>We found only one sensible road for this trip{list[0].roads.length > 0 && `: ${list[0].roads.join(" → ")}`}.</p>;
  return (
    <section className={styles.routes} aria-label="Routes">
      <h2>{list.length} routes <small>Press a route to see it on the map</small></h2>
      <div className={styles.cards}>
        {list.map((r) => (
          <button type="button" key={r.via || "usual"} aria-pressed={r === look} onClick={() => onShow(r.via)}>
            <b>{routeName(r)}</b>
            <span className={styles.tags}>
              {r === chosen && <em className={styles.final}>✓ Final route</em>}{r.fastest && <em>Fastest</em>}{r.shortest && <em>Shortest</em>}
            </span>
            <strong>{hours(r.minutes)} <small>{Math.round(r.distanceKm)} km</small></strong>
            <small>{r.roads.join(" → ")}</small>
          </button>
        ))}
      </div>
      {look && (
        <div className={styles.look}>
          <p role="status">
            <b>{look === chosen ? "Your final route" : "Looking at"}: {routeName(look)}.</b> About {hours(look.minutes)} of {look.boats?.length ? "road and boat" : "driving"} one way, without stops. {look.boats?.length ? "Fuel, tolls and boat tickets" : "Fuel and tolls"} both ways about {rupees(look.cost)}.
            {look.rules.length > 0 && ` Rules on this road: ${look.rules.join("; ")}.`}
          </p>
          {look !== chosen && <button type="button" className={styles.use} disabled={busy} onClick={() => onUse(look.via)}>Make this my final route</button>}
        </div>
      )}
    </section>
  );
}
