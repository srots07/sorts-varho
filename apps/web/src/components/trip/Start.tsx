"use client";
import { findDestination } from "@vahro/core/data/destinations";
import { ACTIVITY_CARDS, SIGHT_CARDS, suits } from "@vahro/core/data/start";
import Link from "next/link";
import type { Tab } from "@vahro/core/data/tripView";
import { ICONS } from "@vahro/core/data/icons";
import { TRANSPORT, TRANSPORT_CARDS } from "@vahro/core/data/tripView";
import { Icon } from "../login/marks";
import styles from "./start.module.css";

const CAMERA = "M4 8h3l2-3h6l2 3h3v11H4z M12 16a3.200 3.200 0 1 0 0-6.400 3.200 3.200 0 0 0 0 6.400z";
/* eslint-disable @next/next/no-img-element */
/** What the planner shows under the search card until a trip is planned. `open` plans the trip and shows that part. */
export default function Start({ to, open }: { to: string; open: (tab: Tab, find?: string) => void }) {
  const place = findDestination(to)?.name ?? (to.trim() || "the destination");
  const facts: [string, string, (() => void) | string][] = [
    [ICONS.adventure, "Top Adventure Activities", () => open("Adventure")],
    [CAMERA, "Popular Sights", () => open("Sights")],
    [ICONS.shield, "Safety Guidelines", () => open("Safety")],
    [ICONS.calendar, "Best Time to Visit", "/explore#season"],
    ["M4 7h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h11 M16 13.500h.010", "Estimated Cost", () => open("Budget")],
  ];
  return (
    <>
      <section className={styles.block} id="transport">
        <div className={styles.head}>
          <Icon path={TRANSPORT[0].icon} size={32} /><h2>Travel & Transport Options</h2>
          <button type="button" onClick={() => open("Transport")}>Explore All Transport →</button>
        </div>
        <div className={styles.ways}>
          {TRANSPORT_CARDS.map(([title, photo, text, action]) => {
            const { icon, colour, href, tab } = TRANSPORT.find((t) => t.label === title)!;
            return (
              <article key={title}>
                <div className={styles.pic}><img src={`/${photo}`} alt="" loading="lazy" /><i style={{ color: colour }}><Icon path={icon} size={36} /></i></div>
                <div className={styles.text}>
                  <h3>{title}</h3>
                  <p>{text}</p>
                  {href ? <a href={href} target="_blank" rel="noreferrer">{action} →</a> : <button type="button" onClick={() => open(tab!)}>{action} →</button>}
                </div>
              </article>
            );
          })}
        </div>
      </section>

      <div className={styles.pair}>
        <section className={styles.panel} id="activities">
          <div className={styles.head}>
            <Icon path={ICONS.hills} size={34} /><h2>Adventure Activities at {place}</h2>
            <button type="button" onClick={() => open("Adventure")}>View All Activities →</button>
          </div>
          <div className={styles.tiles}>
            {ACTIVITY_CARDS.map(([label, name, photo]) => suits(name, to)
              ? <button type="button" key={label} onClick={() => open("Adventure", name)}><img src={`/${photo}`} alt="" loading="lazy" /><span>{label}</span></button>
              : <Link key={label} href={`/explore/trending?q=${encodeURIComponent(name)}`}><img src={`/${photo}`} alt="" loading="lazy" /><span>{label}<small>Not usual here. See where →</small></span></Link>)}
          </div>
        </section>
        <section className={styles.panel} id="sights">
          <div className={styles.head}>
            <Icon path={CAMERA} size={32} /><h2>Sights to See</h2>
            <button type="button" onClick={() => open("Sights")}>View All Sights →</button>
          </div>
          <div className={styles.tiles}>
            {Object.entries(SIGHT_CARDS).map(([label, [, photo]]) => (
              <button type="button" key={label} onClick={() => open("Sights", label)}><img src={`/${photo}`} alt="" loading="lazy" /><span>{label}</span></button>
            ))}
          </div>
        </section>
      </div>

      <section className={styles.banner}>
        <svg viewBox="0 0 1600 150" preserveAspectRatio="xMinYMax slice" aria-hidden="true">
          <path d="M0 95L90 50l80 40 90-55 110 70 130-30 140 45 200-20 250 25 210-60 130 40 170-75v125H0z" fill="#d3efdc" />
          <path d="M0 120l70-25 80 20 60-15 90 25 160-12 200 22h500l130-30 120 15 190-45v75H0z" fill="#a9dfbd" />
          <path d="M55 150c10-32 40-36 62-40 30-4 60 2 78 18l45 22z" fill="#15684a" />
          <g transform="translate(18 25) scale(.8)"><g fill="none" stroke="#0b4a3c" strokeLinecap="round" strokeLinejoin="round">
            <path d="M140 42l-6 34" strokeWidth="13" /><path d="M125 42l-5 24" strokeWidth="12" /><path d="M135 78l14 14-3 19 M133 78l-9 17-15 14" strokeWidth="7.500" /><path d="M143 48l12 13 12-3" strokeWidth="5.500" /><path d="M167 50l5 62" strokeWidth="2.500" />
          </g>
          <circle cx="145" cy="25" r="9" fill="#0b4a3c" /><path d="M133 21c2-13 22-12 23-1l5 3z" fill="#0b4a3c" /></g>
        </svg>
        <div><h2>Plan Your Adventure Trip</h2><p>Discover activities and must-see sights at your destination.</p></div>
        <ul>
          {facts.map(([icon, label, go]) => (
            <li key={label}>{typeof go === "string" ? <Link href={go}><Icon path={icon} size={28} />{label}</Link> : <button type="button" onClick={go}><Icon path={icon} size={28} />{label}</button>}</li>
          ))}
        </ul>
        <Link className={styles.go} href="/explore/trending?theme=adventure">Explore Adventure →</Link>
      </section>
    </>
  );
}
