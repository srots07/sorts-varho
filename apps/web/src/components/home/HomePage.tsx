"use client";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Alerts, MyTrips, PlaceCard, TILES, Trending } from "@/components/home/Cards";
import Header from "@/components/home/Header";
import styles from "@/components/home/home.module.css";
import { navItems } from "@/components/home/nav";
import SearchCard from "@/components/home/SearchCard";
import { Icon } from "@/components/login/marks";
import { Accent, Footer } from "@/components/SiteShell";
import { supabase } from "@/lib/supabase";
import { tripUrl } from "@/lib/trip";
import { DEFAULTS, nextWeek } from "@vahro/core/data/tripForm";
import type { Tab } from "@vahro/core/data/tripView";
import { useTrips } from "@/lib/useTrips";
import { firstName } from "@/lib/useUser";
import { DESTINATIONS, findDestination, ZONE_MONTHS } from "@vahro/core/data/destinations";
import { noticesFor, STATS, todayWeather, TRENDING, type Now } from "@vahro/core/data/home";
import { STATES } from "@vahro/core/data/states";
import type { TripInput } from "@vahro/core/engine/types";

export default function Home() {
  const router = useRouter();
  const { user, trips, remove } = useTrips();
  const [input, setInput] = useState<TripInput>(DEFAULTS);
  const [state, setState] = useState("");
  const [month, setMonth] = useState(1);
  const [tab, setTab] = useState<Tab>("Day plan");
  const [weather, setWeather] = useState<Record<string, Now>>({});
  const toRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    // Trips shared before they had their own page.
    if (new URLSearchParams(location.search).get("to")) return router.replace(`/trip${location.search}`);
    // "Plan Trip" on the Explore pages: fill in the destination and let the traveller choose the rest.
    const chosen = new URLSearchParams(location.search).get("for");
    if (chosen) {
      setInput((v) => ({ ...v, to: chosen }));
      requestAnimationFrame(() => document.getElementById("search")?.scrollIntoView({ block: "center" }));
    }
    const startDate = nextWeek();
    setMonth(Number(startDate.slice(5, 7)));
    setInput((v) => ({ ...v, startDate }));
  }, [router]);

  const destination = findDestination(input.to)?.name ?? "";
  useEffect(() => {
    todayWeather([...new Set([...TRENDING, destination])]).then(setWeather);
  }, [destination]);

  const scrollTo = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  const openTab = (next: Tab) => router.push(tripUrl(input, next));
  const pick = (to: string) => { setInput((v) => ({ ...v, to })); window.scrollTo({ top: 0, behavior: "smooth" }); };
  const ideas = DESTINATIONS.filter((d) => (state ? d.state === state : ZONE_MONTHS[d.zone][month - 1] === "G"));

  return (
    <div className={`site ${styles.home}`}>
      <Header nav={navItems(openTab)} current="Home" name={firstName(user)} onSignOut={() => supabase?.auth.signOut()}
        alerts={noticesFor(input.to, input.startDate).some((n) => n.level === "Alert")}
        onSearch={() => { scrollTo("search"); toRef.current?.focus({ preventScroll: true }); toRef.current?.select(); }}
        onAlerts={() => scrollTo("alerts")} />

      <section className={styles.banner}>
        <div className={styles.shot} aria-hidden="true" />
        <div>
          <h1>Plan Your Next Trip<br />Across <Accent>India</Accent></h1>
          <p>Routes • Budget • Hotels • Food • Attractions • Adventure • Safe Travel</p>
        </div>
        <dl>
          {STATS.map(([value, label]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
        </dl>
      </section>

      <main className={styles.main}>
        <div id="search" className={styles.anchor}>
          <SearchCard value={input} onChange={setInput} onSubmit={() => openTab(tab)} busy={false} error="" tab={tab} onTab={setTab} toRef={toRef} />
        </div>

        <nav className={styles.tiles} aria-label="Trip services">
          {TILES.map(([label, target, colour, path]) => (
            <button type="button" key={label} style={{ "--c": colour } as React.CSSProperties} onClick={() => openTab(target)}>
              <Icon path={path} size={34} />
              <span>{label}</span>
            </button>
          ))}
        </nav>

        <div className={styles.cards}>
          <Trending weather={weather} onPick={pick} onAll={() => router.push("/explore/trending")} />
          <MyTrips trips={trips} signedIn={!!user} onOpen={(t) => router.push(tripUrl(t))} onRemove={remove} />
          <Alerts to={input.to} date={input.startDate} now={weather[destination]} onAll={() => openTab("Safety")} />
        </div>

        <section className={`card ${styles.anchor}`} id="explore">
          <h2>Where to go</h2>
          <div className="row">
            <label>Travel month
              <select value={month} disabled={!!state} onChange={(e) => setMonth(Number(e.target.value))}>
                {Array.from({ length: 12 }, (_, i) => <option key={i} value={i + 1}>{new Date(2027, i).toLocaleString("en-IN", { month: "long" })}</option>)}
              </select>
            </label>
            <label>Or explore a state / UT
              <select value={state} onChange={(e) => setState(e.target.value)}>
                <option value="">Best for the month</option>
                {STATES.map((s) => <option key={s.name}>{s.name}</option>)}
              </select>
            </label>
          </div>
          <div className={`places ${styles.gallery}`}>
            {ideas.map((d) => <PlaceCard key={d.name} name={d.name} state={d.state} onPick={pick} />)}
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
