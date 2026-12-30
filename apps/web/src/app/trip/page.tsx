"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import Header from "@/components/home/Header";
import home from "@/components/home/home.module.css";
import { navItems } from "@/components/home/nav";
import SearchCard from "@/components/home/SearchCard";
import { Footer } from "@/components/SiteShell";
import Budget from "@/components/trip/Budget";
import Itinerary, { type AirLeg, type LeftTab } from "@/components/trip/Itinerary";
import { airLeg } from "@/lib/airLeg";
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
import { useBudget } from "@/lib/useBudget";
import { useRoutes } from "@/lib/useRoutes";
import { useTrips } from "@/lib/useTrips";
import { firstName } from "@/lib/useUser";
import { limitOf, withEdits } from "@vahro/core/engine/myBudget";
import { loadPlaces } from "@vahro/core/engine/places";
import type { Poi, PoiState, TripData } from "@vahro/core/api";
import type { Tier, TripInput } from "@vahro/core/engine/types";

function Trip() {
  const router = useRouter();
  const query = useSearchParams().toString();
  const trip = useMemo(() => tripFromQuery(query), [query]);
  const { user, ready, save, notice } = useTrips();
  // Planning needs an account as soon as accounts are switched on.
  const allowed = !supabase || !!user;
  const [form, setForm] = useState<TripInput>(DEFAULTS);
  const [planned, setData] = useState<TripData | null>(null);
  const budget = useBudget(planned?.input);
  const routes = useRoutes(planned);
  const planOf = useRef(""); // the trip on the page, whatever road it takes
  // Every part of the page shows the costs with the traveller's own changes in them.
  const data = useMemo(() => planned && { ...planned, plans: planned.plans.map((p) => withEdits(p, planned.input, budget.mine)) }, [planned, budget.mine]);
  const [poi, setPoi] = useState<PoiState>({ loading: false, pois: [], failed: 0 });
  const [error, setError] = useState("");
  const [offlineAt, setOfflineAt] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(false);
  const [tier, setTier] = useState<Tier>("balanced");
  const [left, setLeft] = useState<LeftTab>("Itinerary");
  const [section, setSection] = useState<Section>("Sights");
  const [formTab, setFormTab] = useState<Tab>("Day plan");
  const [live, setLive] = useState<AirLeg | boolean>(false);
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
    // Only another road or airport was chosen: keep the page where it is until the new plan is ready.
    const same = JSON.stringify({ ...trip, via: undefined, air: undefined });
    if (planOf.current !== same) setData(null);
    planOf.current = "";
    setLive(false);
    setError("");
    setOfflineAt(null);
    setEditing(!trip);
    setForm(trip ?? { ...DEFAULTS, startDate: nextWeek() });
    if (!trip || !allowed) return;
    setBusy(true);
    const cacheKey = `vahro:last-trip:${query}`;
    (async () => {
      try {
        const res = await post("/api/plan", trip);
        const body = await res.json();
        if (id !== request.current) return;
        if (!res.ok) { setError(body.error); setEditing(true); return; }
        setData(body);
        planOf.current = same;
        try { localStorage.setItem(cacheKey, JSON.stringify({ savedAt: new Date().toISOString(), data: body })); } catch { /* quota or SSR */ }
        loadPois(body, id);
      } catch {
        if (id !== request.current) return;
        try {
          const raw = localStorage.getItem(cacheKey);
          if (raw) {
            const cached = JSON.parse(raw) as { savedAt?: string; data?: TripData };
            if (cached?.data) {
              setData(cached.data);
              setOfflineAt(cached.savedAt ?? new Date().toISOString());
              planOf.current = same;
              return;
            }
          }
        } catch { /* ignore storage errors */ }
        setError("Could not reach the server. Check your connection and try again.");
        setEditing(true);
      } finally {
        if (id === request.current) setBusy(false);
      }
    })();
  }, [trip, attempt, allowed, loadPois]);

  // Not logged in yet: make an account first, then come back to this same trip.
  useEffect(() => {
    if (ready && !allowed && trip) router.replace(`/login?new=1&next=${encodeURIComponent(`/trip${location.search}`)}`);
  }, [ready, allowed, trip, router]);

  // Every plan is kept in the account by itself, once.
  const kept = useRef("");
  useEffect(() => {
    if (!planned || !user) return;
    const plan = `${user.id} ${JSON.stringify(planned.input)}`;
    if (kept.current === plan) return;
    kept.current = plan;
    save(planned.input);
  }, [planned, user, save]);

  // Open the part named in the address once the plan is on the page.
  useEffect(() => {
    const q = new URLSearchParams(location.search);
    const tab = q.get("tab") as Tab | null;
    if (planned && tab) show(tab, q.get("find") ?? "");
  }, [planned, show]);

  const edit = () => {
    setEditing(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
    setTimeout(() => { toRef.current?.focus({ preventScroll: true }); toRef.current?.select(); }, 50);
  };
  const submit = (tab = formTab, only = "") => {
    // A chosen road or airport belongs to its two towns.
    const { via, air, ...rest } = form;
    const url = tripUrl(trip && trip.from === form.from && trip.to === form.to ? form : rest, tab, only);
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
      <Header nav={navItems(open)} current="Trip Planner" name={firstName(user)} onSignOut={() => supabase?.auth.signOut()}
        alerts={data?.season.rating === "A"} onSearch={edit} onAlerts={() => open("Safety")} />
      <main className={styles.main}>
        {trip && !allowed && <p className={styles.busy} role="status"><i /> Opening the login…</p>}
        {editing && (allowed || !trip) && (
          <div className={styles.edit}>
            <SearchCard value={form} onChange={setForm} onSubmit={() => submit()} busy={busy} error={error} tab={formTab} onTab={setFormTab} toRef={toRef} />
          </div>
        )}
        {busy && <p className={styles.busy} role="status"><i /> Planning your trip{trip && ` from ${placeName(trip.from)} to ${placeName(trip.to)}`}…</p>}
        {!data && <h1 className={styles.heading}>Trip planner for India</h1>}
        {!data && !busy && (allowed || !trip) && <Start to={form.to} open={open} />}
        {data && plan && (
          <>
            <div className={styles.board}>
              <Itinerary data={data} poi={poi} plan={plan} onTier={setTier} tab={left} onTab={setLeft} notice={notice}
                budget={<Budget data={data} plan={plan} limit={limitOf(data.input, budget.mine)} budget={budget} onTier={setTier} onMode={(mode) => router.push(tripUrl({ ...data.input, mode }, "Budget"))} />}
                onSave={() => save(data.input)} onEdit={edit} onLive={(leg) => setLive(leg ?? true)} />
              <div id="map" className={styles.center}><PlanMap data={planned ?? data} plan={plan} poi={poi} routes={routes} busy={busy} onUse={(via) => { const { via: _, ...rest } = data.input; router.push(tripUrl(via ? { ...rest, via } : rest), { scroll: false }); }} onAir={(air) => router.push(tripUrl({ ...data.input, air }), { scroll: false })} onRetry={() => loadPois(data, request.current, poi.pois)} /></div>
              <Side data={data} plan={plan} onBudget={() => show("Budget")} onSafety={() => show("Safety")} />
              <BottomCards data={data} poi={poi} onOpen={show} />
            </div>
            <Sections data={data} poi={poi} tab={section} onTab={(t) => { setSection(t); setFind(""); }} find={find} onFind={setFind} />
            {live && <LiveTrip {...(live === true ? { data, plan } : airLeg(data, plan, live))} poi={poi} onClose={endLive} />}
          </>
        )}
      </main>
      <Footer />
    </div>
  );
}

export default function TripPage() {
  // Until the form is ready, and for readers that run no scripts.
  return (
    <Suspense fallback={<main className="site"><h1>Trip planner for India</h1><p>Enter where you start and where you want to go. You get the route, a day-by-day plan, the budget, stays, food stops and safety rules.</p><p><Link href="/explore">Choose a destination first</Link></p></main>}>
      <Trip />
    </Suspense>
  );
}
