"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import styles from "@/components/explore/explore.module.css";
import { iconFor, ICONS } from "@vahro/core/data/icons";
import PlaceSheet from "@/components/explore/PlaceSheet";
import { guideHref, planHref } from "@/lib/guide";
import Shell from "@/components/explore/Shell";
import { photoOf } from "@/components/home/Cards";
import { Icon } from "@/components/login/marks";
import { useSaved } from "@/lib/useSaved";
import { CIRCUITS, COST_NOTE, explore, FILTER_CHOICES, GROUPS, GUIDES, LIST_TABS, ratingIn, RATING_NOW, SORTS, stay, type Filters, type Guide } from "@vahro/core/data/explore";
import { todayWeather, type Now } from "@vahro/core/data/home";
import { rupees } from "@vahro/core/data/tripView";

const KEYS = ["q", "theme", "state", "month", "season", "budget", "days", "style", "circuit", "sort"] as const;

/* eslint-disable @next/next/no-img-element */
function Card({ g, now, month, saved, onSave, onOpen }: { g: Guide; now?: Now; month: number; saved: boolean; onSave: () => void; onOpen: () => void }) {
  const rating = month ? ratingIn(g, month) : null;
  return (
    <article className={styles.place}>
      <div className={styles.photo}>
        <img src={photoOf(g.name) ?? ""} alt={`${g.name}, ${g.state}`} loading="lazy" />
        <span className={styles.rank}><Icon path={ICONS.trend} size={14} /> #{g.rank} Our pick</span>
        <button type="button" className={styles.heart} aria-pressed={saved} aria-label={`Save ${g.name}`} onClick={onSave}><Icon path={ICONS.heart} size={20} /></button>
        <div className={styles.caption}>
          <h2><Icon path={ICONS.pin} size={19} /> <Link href={guideHref(g.name)}>{g.name}</Link></h2>
          <span>{g.state}</span>
          <div>
            <span className={styles.temp}>{now ? <><Icon path={now.rain >= 50 ? ICONS.rain : ICONS.sun} size={16} /> <b>{now.min} to {now.max}°C</b> today</> : " "}</span>
            <span className={styles.price}>From <b>{rupees(g.cost)}</b> / person</span>
          </div>
        </div>
      </div>
      <p>{g.about}</p>
      <p className={styles.meta}>{rating && <em data-rating={rating}>{RATING_NOW[rating]}</em>}<span>{stay(g.days)}</span></p>
      <div className={styles.actions}>
        <button type="button" onClick={onOpen}>Explore →</button>
        <Link href={planHref(g.name)} className={styles.solid}>Plan Trip <Icon path={ICONS.bag} size={16} /></Link>
      </div>
    </article>
  );
}

function Trending() {
  const router = useRouter();
  const params = useSearchParams();
  const { saved, toggle } = useSaved();
  const [weather, setWeather] = useState<Record<string, Now>>({});
  const [month, setMonth] = useState(0); // set in the browser, so the page and the server agree at first
  const [onlySaved, setOnlySaved] = useState(false);
  const [open, setOpen] = useState<Guide | null>(null);
  const search = useRef<HTMLInputElement>(null);

  useEffect(() => { setMonth(new Date().getMonth() + 1); todayWeather(GUIDES.map((g) => g.name)).then(setWeather); }, []);

  // The address holds the filters, so a list can be shared and the back button works.
  const f: Filters = Object.fromEntries(KEYS.map((k) => [k, params.get(k) ?? ""]));
  const set = (patch: Filters) => {
    const next = new URLSearchParams(Object.entries({ ...f, ...patch }).filter(([, v]) => v) as [string, string][]);
    router.push(`/explore/trending${next.size ? `?${next}` : ""}`, { scroll: false });
  };
  const clear = () => { setOnlySaved(false); router.push("/explore/trending", { scroll: false }); };
  const min = Object.fromEntries(Object.entries(weather).map(([k, w]) => [k, w.min]));
  const places = explore(f, { month: month || 1, min }).filter((g) => !onlySaved || saved.includes(g.name));
  const extra = f.theme && GROUPS[f.theme] && !LIST_TABS.includes(f.theme) ? [f.theme] : [];
  const circuit = CIRCUITS.find((c) => c.id === f.circuit);
  const filtered = onlySaved || KEYS.some((k) => k !== "sort" && f[k]);

  return (
    <Shell dark onSearch={() => { window.scrollTo({ top: 0, behavior: "smooth" }); search.current?.focus({ preventScroll: true }); }}>
      <section className={`${styles.banner} ${styles.peaks}`}>
        <div className={styles.words}>
          <nav className={styles.crumbs} aria-label="Breadcrumb"><Link href="/explore">Explore India</Link> › <span aria-current="page">Trending Destinations</span></nav>
          <h1>Trending <em>Destinations</em> <Icon path={ICONS.trend} size={46} /></h1>
          <p>Our picks of India’s well-loved places, with today’s weather and the right season.</p>
          <ul className={styles.promises}>
            <li><Icon path={ICONS.pin} size={26} /><span>{GUIDES.length} guided<br />destinations</span></li>
            <li><Icon path={ICONS.sun} size={26} /><span>Today’s<br />weather</span></li>
            <li><Icon path={ICONS.shield} size={26} /><span>Season and<br />cost guidance</span></li>
          </ul>
        </div>
        <form className={styles.search} role="search" onSubmit={(e) => { e.preventDefault(); set({ q: search.current!.value.trim() }); }}>
          <Icon path={ICONS.search} />
          <input key={f.q} ref={search} defaultValue={f.q} aria-label="Search" placeholder="Search destinations, states, or experiences…" maxLength={60} />
          <button type="submit" aria-label="Search"><Icon path={ICONS.search} /></button>
        </form>
      </section>

      <main className={styles.main}>
        <nav className={styles.tabs} aria-label="Kinds of places">
          <button type="button" aria-pressed={!f.theme} onClick={() => set({ theme: "" })}><Icon path={ICONS.all} /> All Destinations</button>
          {[...extra, ...LIST_TABS].map((t) => <button type="button" key={t} aria-pressed={f.theme === t} onClick={() => set({ theme: t })}><Icon path={iconFor(t)} /> {GROUPS[t].label}</button>)}
        </nav>

        <div className={styles.filters}>
          {FILTER_CHOICES.map(([key, any, icon, list]) => (
            <label key={key} data-on={!!f[key] || undefined}>
              <Icon path={ICONS[icon]} size={18} />
              <select aria-label={any.replace("Any ", "").replace("All India", "State or territory")} value={f[key]} onChange={(e) => set({ [key]: e.target.value })}>
                <option value="">{any}</option>
                {list.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
            </label>
          ))}
          <button type="button" aria-pressed={onlySaved} onClick={() => setOnlySaved(!onlySaved)}><Icon path={ICONS.heart} size={17} /> Saved ({saved.length})</button>
          <label className={styles.sort}>Sort by:
            <select aria-label="Sort by" value={f.sort || "picks"} onChange={(e) => set({ sort: e.target.value === "picks" ? "" : e.target.value })}>
              {Object.entries(SORTS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </label>
        </div>

        <p className={styles.count} role="status">
          <b>{places.length} {places.length === 1 ? "place" : "places"}</b>
          {f.q && <> for “{f.q}”</>}{circuit && <> on the {circuit.label} circuit: {circuit.stops.join(" → ")}</>}
          {filtered && <button type="button" onClick={clear}>Clear filters</button>}
        </p>
        {f.season === "monsoon" && <p className="note">Monsoon hills are green, but ghat roads can be slippery or blocked. Check the forecast and road status before you go.</p>}

        <div className={styles.list}>
          {places.map((g) => <Card key={g.name} g={g} now={weather[g.name]} month={month} saved={saved.includes(g.name)} onSave={() => toggle(g.name)} onOpen={() => setOpen(g)} />)}
        </div>
        {!places.length && (
          <div className={styles.none}>
            <p>{onlySaved && !saved.length ? "Nothing saved yet. Tap the heart on a place to keep it here." : "No guided place matches this."}</p>
            {f.q && <p>You can still plan a trip there: <Link href={planHref(f.q)}>Plan a trip to {f.q}</Link></p>}
          </div>
        )}
        <p className="muted">{COST_NOTE}</p>
      </main>
      {open && <PlaceSheet place={open} now={weather[open.name]} saved={saved.includes(open.name)} onSave={() => toggle(open.name)} onClose={() => setOpen(null)} />}
    </Shell>
  );
}

export default function TrendingPage() {
  return (
    <Suspense fallback={<main className="site"><h1>Best places to visit in India</h1><ul>{GUIDES.map((g) => <li key={g.name}><Link href={guideHref(g.name)}>{g.name}, {g.state}</Link>: {g.about}</li>)}</ul></main>}>
      <Trending />
    </Suspense>
  );
}
