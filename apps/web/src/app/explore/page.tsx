"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import styles from "@/components/explore/explore.module.css";
import { iconFor, ICONS } from "@vahro/core/data/icons";
import IndiaMap from "@/components/explore/IndiaMap";
import PlaceSheet from "@/components/explore/PlaceSheet";
import WeekendEscapeFinder from "@/components/explore/WeekendEscapeFinder";
import { guideHref } from "@/lib/guide";
import Shell from "@/components/explore/Shell";
import { photoOf } from "@/components/home/Cards";
import { Icon } from "@/components/login/marks";
import { useSaved } from "@/lib/useSaved";
import { ADVENTURES } from "@vahro/core/data/adventures";
import { explore, GROUP_TILES, GROUPS, GUIDES, SEASONS, STATE_CARDS, TOP_TABS, type Guide } from "@vahro/core/data/explore";
import { todayWeather, type Now } from "@vahro/core/data/home";

const list = (query: Record<string, string>) => `/explore/trending?${new URLSearchParams(query)}`;

/* eslint-disable @next/next/no-img-element */
export default function ExploreIndia() {
  const router = useRouter();
  const { saved, toggle } = useSaved();
  const [weather, setWeather] = useState<Record<string, Now>>({});
  const [top, setTop] = useState("");
  const [open, setOpen] = useState<Guide | null>(null);
  const [allStates, setAllStates] = useState(false);
  const [dots, setDots] = useState({ now: 0, count: 1 });
  const row = useRef<HTMLDivElement>(null);
  const search = useRef<HTMLInputElement>(null);

  useEffect(() => { todayWeather(GUIDES.map((g) => g.name)).then(setWeather); }, []);

  // One dot per screenful of state cards.
  useEffect(() => {
    const el = row.current;
    if (!el) return;
    const measure = () => el.clientWidth && setDots({ now: Math.round(el.scrollLeft / el.clientWidth), count: Math.max(1, Math.ceil(el.scrollWidth / el.clientWidth - 0.05)) });
    const size = new ResizeObserver(measure);
    size.observe(el);
    el.addEventListener("scroll", measure, { passive: true });
    return () => { size.disconnect(); el.removeEventListener("scroll", measure); };
  }, [allStates]);
  const slide = (page: number) => row.current?.scrollTo({ left: page * row.current.clientWidth, behavior: "smooth" });

  const places = explore({ theme: top }, { month: 1 }).slice(0, 6);

  return (
    <Shell onSearch={() => { window.scrollTo({ top: 0, behavior: "smooth" }); search.current?.focus({ preventScroll: true }); }}>
      <section className={`${styles.banner} ${styles.taj}`}>
        <div className={styles.words}>
          <span className={styles.badge}><Icon path={ICONS.compass} size={16} /> Travel India</span>
          <h1>Explore Incredible <em>India</em></h1>
          <p>Discover 28 states and 8 union territories, find your kind of place and plan your next journey.</p>
          <form className={styles.search} role="search" onSubmit={(e) => { e.preventDefault(); const q = search.current!.value.trim(); router.push(q ? list({ q }) : "/explore/trending"); }}>
            <Icon path={ICONS.search} />
            <input ref={search} aria-label="Search" placeholder="Search destinations, states, activities (e.g. Ooty, Goa, Trekking)" list="places" maxLength={60} />
            <datalist id="places">{[...GUIDES, ...STATE_CARDS].map((g, i) => <option key={i} value={g.name} />)}</datalist>
            <button type="submit">Search</button>
          </form>
        </div>
        <ul className={styles.stats}>
          <li><Icon path={ICONS.pilgrimage} size={34} /><b>28</b>States</li>
          <li><Icon path={ICONS.heritage} size={34} /><b>8</b>UTs</li>
          <li><Icon path={ICONS.pin} size={34} /><b>{GUIDES.length}</b>Guided destinations</li>
          <li><Icon path={ICONS.adventure} size={34} /><b>{ADVENTURES.length}</b>Adventure activities</li>
        </ul>
      </section>

      <main className={styles.main}>
        <nav className={styles.tiles} aria-label="Kinds of places">
          {GROUP_TILES.map(([id, colour]) => (
            <Link key={id} href={list({ theme: id })} style={{ "--c": colour } as React.CSSProperties}><Icon path={iconFor(id)} size={34} />{GROUPS[id].label}</Link>
          ))}
        </nav>

        <div className={styles.grid}>
          <section className={styles.panel} id="states">
            <div className={styles.head}>
              <Icon path={ICONS.compass} size={26} /><h2>Explore by States & Union Territories</h2>
              <button type="button" aria-expanded={allStates} onClick={() => setAllStates(!allStates)}>{allStates ? "Show less" : "View All"} →</button>
            </div>
            <div className={styles.slider}>
              <div ref={row} className={allStates ? styles.wall : styles.row}>
                {STATE_CARDS.map((s) => (
                  <Link key={s.name} href={list({ state: s.name })} className={styles.state}>
                    <img src={photoOf(s.photo) ?? ""} alt="" loading="lazy" />
                    <b>{s.name}{s.ut && <small> UT</small>}</b>
                    <span>{s.places.join(", ")}</span>
                  </Link>
                ))}
              </div>
              {!allStates && <>
                <button type="button" className={styles.prev} aria-label="Previous states" disabled={dots.now === 0} onClick={() => slide(dots.now - 1)}><Icon path={ICONS.left} size={18} /></button>
                <button type="button" className={styles.next} aria-label="Next states" disabled={dots.now >= dots.count - 1} onClick={() => slide(dots.now + 1)}><Icon path={ICONS.right} size={18} /></button>
              </>}
            </div>
            {!allStates && <div className={styles.dots}>{Array.from({ length: dots.count }, (_, i) => <button type="button" key={i} aria-label={`States, page ${i + 1}`} aria-current={dots.now === i || undefined} onClick={() => slide(i)} />)}</div>}
          </section>

          <section className={styles.panel} id="map">
            <div className={styles.head}><Icon path={ICONS.pin} size={24} /><h2>Explore India on Map</h2></div>
            <IndiaMap onState={(state) => router.push(list({ state }))} onPlace={setOpen} />
          </section>

          <section className={styles.panel}>
            <div className={styles.head}>
              <Icon path={ICONS.star} size={26} /><h2>Top Destinations in India</h2>
              <Link href={top ? list({ theme: top }) : "/explore/trending"}>View All →</Link>
            </div>
            <div className={styles.chips}>
              {TOP_TABS.map(([id, label]) => <button type="button" key={id} aria-pressed={top === id} onClick={() => setTop(id)}>{label}</button>)}
            </div>
            <div className={styles.top}>
              {places.map((g) => {
                const w = weather[g.name];
                return (
                  <article key={g.name}>
                    <button type="button" className={styles.card} onClick={() => setOpen(g)}>
                      <img src={photoOf(g.name) ?? ""} alt="" loading="lazy" />
                      <b>{g.name}</b><span>{g.state}</span>
                      <span className={styles.temp}>{w ? <><Icon path={w.rain >= 50 ? ICONS.rain : ICONS.sun} size={15} /> {w.min} to {w.max}°C today</> : " "}</span>
                    </button>
                    <button type="button" className={styles.heart} aria-pressed={saved.includes(g.name)} aria-label={`Save ${g.name}`} onClick={() => toggle(g.name)}><Icon path={ICONS.heart} size={19} /></button>
                  </article>
                );
              })}
            </div>
          </section>

          <section className={styles.panel} id="season">
            <div className={styles.head}><Icon path={ICONS.calendar} size={24} /><h2>Best Time to Travel in India<small>Plan by season and climate</small></h2></div>
            <div className={styles.seasons}>
              {SEASONS.map((s) => (
                <Link key={s.id} href={list({ season: s.id })} title={`Photo: ${s.photo}`}>
                  <img src={photoOf(s.photo) ?? ""} alt="" loading="lazy" /><b>{s.label}</b><span>{s.span}</span><small>{s.text}</small>
                </Link>
              ))}
            </div>
          </section>
        </div>

        <section className={styles.panel} id="guides">
          <div className={styles.head}><Icon path={ICONS.star} size={24} /><h2>All destination guides<small>Best time, places, food, cost and how to reach</small></h2></div>
          <p className={styles.links}>{[...GUIDES].sort((a, b) => a.name.localeCompare(b.name)).map((g) => <Link key={g.name} href={guideHref(g.name)}>{g.name}</Link>)}</p>
        </section>
      </main>
      {open && <PlaceSheet place={open} now={weather[open.name]} saved={saved.includes(open.name)} onSave={() => toggle(open.name)} onClose={() => setOpen(null)} />}
    </Shell>
  );
}
