"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import Header from "@/components/home/Header";
import home from "@/components/home/home.module.css";
import { navItems } from "@/components/home/nav";
import SearchCard from "@/components/home/SearchCard";
import { Footer } from "@/components/SiteShell";
import Itinerary, { type LeftTab } from "@/components/trip/Itinerary";
import LiveTrip from "@/components/trip/LiveTrip";
import PlanMap from "@/components/trip/PlanMap";
import Sections, { isSection, type Section } from "@/components/trip/Sections";
import Start from "@/components/trip/Start";
import Side, { BottomCards } from "@/components/trip/Side";
import styles from "@/components/trip/trip.module.css";
import { post } from "@/lib/api";
import { supabase } from "@/lib/supabase";
import { tripFromQuery, tripUrl } from "@/lib/trip";
import { DEFAULTS, nextWeek } from "@vahro/core/data/tripForm";
import { placeName } from "@vahro/core/data/myPlace";
import type { Tab } from "@vahro/core/data/tripView";
import { useTrips } from "@/lib/useTrips";
import { loadPlaces } from "@vahro/core/engine/places";
import type { Poi, PoiState, TripData } from "@vahro/core/api";
import type { Tier, TripInput } from "@vahro/core/engine/types";

function Trip() {
  const router = useRouter();
  const query = useSearchParams().toString();
  const trip = useMemo(() => tripFromQuery(query), [query]);
  const { user, save, notice } = useTrips();
  const [form, setForm] = useState<TripInput>(DEFAULTS);
  const [data, setData] = useState<TripData | null>(null);
  const [poi, setPoi] = useState<PoiState>({ loading: false, pois: [], failed: 0 });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(false);
  const [tier, setTier] = useState<Tier>("balanced");
  const [left, setLeft] = useState<LeftTab>("Itinerary");
  const [section, setSection] = useState<Section>("Sights");
  const [formTab, setFormTab] = useState<Tab>("Day plan");
  const [live, setLive] = useState(false);
  const endLive = useCallback(() => setLive(false), []);
  const [find, setFind] = useState("");
  const [attempt, setAttempt] = useState(0);
  const request = useRef(0);
  const toRef = useRef<HTMLInputElement>(null);

  // A retry keeps the places already shown until better ones arrive.
  const loadPois = useCallback((plan: TripData, id: number, before?: Poi[]) => loadPlaces(plan, async (body) => {
    const res = await post("/api/places", body);
    if (!res.ok) throw new Error();
    return res.json();
  }, (state) => { if (id === request.current) setPoi(state); }, before), []);

  const show = useCallback((tab: Tab, only = "") => {
    setFind(only);
    if (isSection(tab)) {
      setSection(tab);
      requestAnimationFrame(() => document.getElementById("sections")?.scrollIntoView({ behavior: "smooth", block: "start" }));
    } else {
      setLeft(tab === "Budget" ? "Budget" : "Itinerary");
      requestAnimationFrame(() => (tab === "Map" && window.innerWidth < 1000 ? document.getElementById("map")?.scrollIntoView({ behavior: "smooth" }) : window.scrollTo({ top: 0, behavior: "smooth" })));
    }
  }, []);

  // The address holds the trip: whenever it changes, plan that trip.
  useEffect(() => {
    const id = ++request.current;
    setData(null);
    setLive(false);
    setError("");
    setEditing(!trip);
    setForm(trip ?? { ...DEFAULTS, startDate: nextWeek() });
    if (!trip) return;
    setBusy(true);
    (async () => {
      try {
        const res = await post("/api/plan", trip);
        const body = await res.json();
        if (id !== request.current) return;
        if (!res.ok) { setError(body.error); setEditing(true); return; }
        setData(body);
        loadPois(body, id);
      } catch {
        if (id === request.current) { setError("Could not reach the server. Check your connection and try again."); setEditing(true); }
      } finally {
        if (id === request.current) setBusy(false);
      }
    })();
  }, [trip, attempt, loadPois]);

  // Open the part named in the address once the plan is on the page.
  useEffect(() => {
    const q = new URLSearchParams(location.search);
    const tab = q.get("tab") as Tab | null;
    if (data && tab) show(tab, q.get("find") ?? "");
  }, [data, show]);

  const edit = () => {
    setEditing(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
    setTimeout(() => { toRef.current?.focus({ preventScroll: true }); toRef.current?.select(); }, 50);
  };
  const submit = (tab = formTab, only = "") => {
    const url = tripUrl(form, tab, only);
    // The same trip again would not change the address, so just close the form (or try again after an error).
    if (url.split("?")[1] !== query) router.push(url);
    else if (data) setEditing(false);
    else setAttempt((n) => n + 1);
  };
  // Before there is a plan, asking for a part of it makes the plan first.
  const open = (tab: Tab, only = "") => {
    if (data) return show(tab, only);
    if (tab === "Day plan" || !form.from.trim() || !form.to.trim() || !form.startDate) return edit();
    submit(tab, only);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const plan = data?.plans.find((p) => p.tier === tier);

  return (
    <div className={`site ${home.home} ${styles.page}`}>
      <Header nav={navItems(open)} current="Trip Planner" name={user?.email?.split("@")[0]} onSignOut={() => supabase?.auth.signOut()}
        alerts={data?.season.rating === "A"} onSearch={edit} onAlerts={() => open("Safety")} />
      <main className={styles.main}>
        {editing && (
          <div className={styles.edit}>
            <SearchCard value={form} onChange={setForm} onSubmit={() => submit()} busy={busy} error={error} tab={formTab} onTab={setFormTab} toRef={toRef} />
          </div>
        )}
        {busy && <p className={styles.busy} role="status"><i /> Planning your trip{trip && ` from ${placeName(trip.from)} to ${placeName(trip.to)}`}…</p>}
        {!data && !busy && <Start to={form.to} open={open} />}
        {data && plan && (
          <>
            <div className={styles.board}>
              <Itinerary data={data} poi={poi} plan={plan} onTier={setTier} tab={left} onTab={setLeft} notice={notice} onSave={() => save(data.input)} onEdit={edit} onLive={() => setLive(true)} />
              <div id="map" className={styles.center}><PlanMap data={data} poi={poi} onRetry={() => loadPois(data, request.current, poi.pois)} /></div>
              <Side data={data} plan={plan} onBudget={() => show("Budget")} onSafety={() => show("Safety")} />
              <BottomCards data={data} poi={poi} onOpen={show} />
            </div>
            <Sections data={data} poi={poi} tab={section} onTab={(t) => { setSection(t); setFind(""); }} find={find} onFind={setFind} />
            {live && <LiveTrip data={data} poi={poi} plan={plan} onClose={endLive} />}
          </>
        )}
      </main>
      <Footer />
    </div>
  );
}

export default function TripPage() {
  return <Suspense><Trip /></Suspense>;
}
