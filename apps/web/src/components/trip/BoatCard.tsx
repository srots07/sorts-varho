import { BOAT, mapsLink } from "@vahro/core/data/tripView";
import { boardingTime, boatFare } from "@vahro/core/engine/boat";
import type { Boat } from "@vahro/core/engine/types";
import { Icon } from "../login/marks";
import { hours } from "./RoutePicker";
import styles from "./routes.module.css";

const water = (km: number) => (km < 10 ? km.toFixed(1) : Math.round(km));

/** The parts over water: where to board, how long, where to get down. */
export default function BoatCard({ boats }: { boats: Boat[] }) {
  if (!boats.length) return null;
  return (
    <section className={styles.routes} aria-label="Boat route">
      <h2>Your boat route <small>{boats.length === 1 ? "one boat" : `${boats.length} boats`} each way; come back the same way</small></h2>
      <ol className={styles.steps}>
        {boats.flatMap((b, i) => [
          <li key={`${i}a`}><i style={{ color: "#00796b" }}><Icon path={BOAT} size={17} /></i><time>Boat {boats.length > 1 ? i + 1 : ""}</time>
            <div><b>Board here: {b.from}</b><p>Be here about {boardingTime(b.km)} minutes early. <a href={mapsLink(...b.coords[0])} target="_blank" rel="noreferrer">Directions</a></p></div></li>,
          <li key={`${i}b`}><i style={{ color: "#00796b" }}><Icon path="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z M12 7v5l3 2" size={17} /></i><time>{b.minutes < 60 ? `${b.minutes} min` : hours(b.minutes)}</time>
            <div><b>{water(b.km)} km by water</b><p>About ₹{boatFare(b.km).toLocaleString("en-IN")} a person one way (estimate).{b.rough ? " The exact boat line is not on our map, so it is drawn straight." : ""}</p></div></li>,
          <li key={`${i}c`}><i style={{ color: "#00796b" }}><Icon path="M12 21s-6-5.5-6-11a6 6 0 0 1 12 0c0 5.500-6 11-6 11z M12 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4z" size={17} /></i><time />
            <div><b>Get down here: {b.to}</b><p><a href={mapsLink(...b.coords[b.coords.length - 1])} target="_blank" rel="noreferrer">See this place on the map</a></p></div></li>,
        ])}
      </ol>
      <p className={styles.hint}>Boat lines are from OpenStreetMap. Times and fares are estimates, not a timetable. Boats stop in bad weather, so check at the jetty or with the operator before you go.</p>
    </section>
  );
}
