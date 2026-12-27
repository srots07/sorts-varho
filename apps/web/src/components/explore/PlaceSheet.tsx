"use client";
import { adventuresFor } from "@vahro/core/data/adventures";
import { MONTHS, rupees } from "@vahro/core/data/tripView";
import { SEASON_NOTE } from "@vahro/core/data/destinations";
import { COST_NOTE, ratingIn, RATING_WORDS, stay, type Guide } from "@vahro/core/data/explore";
import { guideHref, planHref } from "@/lib/guide";
import type { Now } from "@vahro/core/data/home";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { photoOf } from "../home/Cards";
import { Icon } from "../login/marks";
import styles from "./explore.module.css";
import { ICONS } from "@vahro/core/data/icons";

/* eslint-disable @next/next/no-img-element */
/** Everything we know about one destination, over the page. */
export default function PlaceSheet({ place: g, now, saved, onSave, onClose }: { place: Guide; now?: Now; saved: boolean; onSave: () => void; onClose: () => void }) {
  const box = useRef<HTMLDialogElement>(null);
  useEffect(() => { box.current?.showModal(); }, []);
  const activities = [...new Set(adventuresFor(g.terrain).map((a) => a.category))].filter((c) => c !== "Recreation");
  return (
    <dialog ref={box} className={styles.sheet} aria-label={g.name} onClose={onClose} onClick={(e) => e.target === box.current && box.current.close()}>
      <div className={styles.sheetTop}>
        <img src={photoOf(g.name) ?? ""} alt="" />
        <button type="button" className={styles.round} aria-label="Close" onClick={() => box.current?.close()}><Icon path={ICONS.close} size={18} /></button>
        <div><h2>{g.name}</h2><span>{g.state}</span></div>
      </div>
      <div className={styles.sheetBody}>
        <p>{g.about}</p>
        <ul className={styles.facts}>
          <li><Icon path={ICONS.clock} size={18} /><span>Usual stay<b>{stay(g.days)}</b></span></li>
          <li><Icon path={ICONS.rupee} size={18} /><span>From, per person<b>{rupees(g.cost)}</b></span></li>
          <li><Icon path={ICONS.sun} size={18} /><span>Today<b>{now ? `${now.min} to ${now.max}°C` : "Not available"}</b></span></li>
          <li><Icon path={ICONS.pin} size={18} /><span>Nearest big city<b>{g.city.name}{g.zone !== "island" && `, about ${g.city.km} km`}</b></span></li>
        </ul>
        <h3>Best months</h3>
        <ol className={styles.months}>
          {MONTHS.map((m, i) => { const r = ratingIn(g, i + 1); return <li key={m} data-rating={r} title={`${m}: ${RATING_WORDS[r]}`}>{m}<span className={styles.hide}>: {RATING_WORDS[r]}</span></li>; })}
        </ol>
        <p className={styles.key}><i data-rating="G" /> Good <i data-rating="C" /> With caution <i data-rating="A" /> Consider other dates</p>
        <p className="muted">{SEASON_NOTE[g.zone]}</p>
        {!!g.places?.length && <><h3>Sights</h3><p>{g.places.map((p) => p.name).join(" · ")}</p></>}
        <h3>Food to try</h3><p>{g.food.join(" · ")}</p>
        {!!activities.length && <><h3>Activities to look for</h3><p>{activities.join(" · ")}</p></>}
        {!!g.nearby?.length && <><h3>Nearby</h3><p>{g.nearby.join(" · ")}</p></>}
        <p className="muted">{COST_NOTE}</p>
        <div className={styles.actions}>
          <button type="button" aria-pressed={saved} onClick={onSave}><Icon path={ICONS.heart} size={16} /> {saved ? "Saved" : "Save"}</button>
          <Link href={guideHref(g.name)}>Full guide</Link>
          <Link href={planHref(g.name)} className={styles.solid}>Plan Trip <Icon path={ICONS.bag} size={16} /></Link>
        </div>
      </div>
    </dialog>
  );
}
