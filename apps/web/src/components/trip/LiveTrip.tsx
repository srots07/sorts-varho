"use client";
import { post } from "@/lib/api";
import type { Directions, PoiKind, PoiState, TripData } from "@vahro/core/api";
import { ALERT_COLOURS, alertTitle, KINDS, mapsLink, time12 } from "@vahro/core/data/tripView";
import { haversineKm } from "@vahro/core/engine/geo";
import { locate, makeRoad, nextStops, progress, roadHeading, stopsOnRoad, travelled, type Spot } from "@vahro/core/engine/travel";
import { viaOf } from "@vahro/core/engine/routes";
import type { Turn } from "@vahro/core/engine/turns";
import type { LatLng, Plan } from "@vahro/core/engine/types";
import type * as MapLibre from "maplibre-gl";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Icon } from "../login/marks";
import styles from "./live.module.css";
import { addBoats, addRoute, setLines, loadMap, noBorders, STREETS, toBounds } from "./mapBase";

interface Fix { at: LatLng; accuracy: number; speed: number | null; heading: number | null; time: number }

const long = (minutes: number) => (minutes < 60 ? `${Math.max(1, Math.round(minutes))} min` : `${Math.floor(minutes / 60)} h ${Math.round(minutes % 60)} min`.replace(/ 60 min$/, " 59 min"));
const far = (km: number) => (km < 1 ? `${Math.max(50, Math.round((km * 1000) / 50) * 50)} m` : `${km < 10 ? km.toFixed(1) : Math.round(km)} km`);
const now = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };

const Arrow = ({ turn, size }: { turn: Turn; size: number }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {turn.round ? <path d="M12 21v-5 M12 16a4.500 4.500 0 1 1 4.500-4.500 M16.500 11.500l-3-1.500 M16.500 11.500l2.500-2.500" />
      : <path transform={`rotate(${turn.angle} 12 12)`} d="M12 20V5 M6 11l6-6 6 6" />}
  </svg>
);

/** The chosen road, for the directions; left out once the traveller has passed the point that sets it apart. */
function through(data: TripData, back: boolean, at?: LatLng) {
  const via = viaOf(data.input.via);
  if (!via) return {};
  const road = makeRoad(data.route.coords, data.route.distanceKm, back), spot = locate(road, via);
  if (at && locate(road, at).km > spot.km - 1) return {};
  return { via: data.input.via, heading: roadHeading(road, spot) };
}

/**
 * Full-screen road map that follows the traveller. The position stays in this browser, unless the traveller
 * asks for directions from where they are; then it goes to our server for that and is not kept.
 */
export default function LiveTrip({ data, poi, plan, onClose }: { data: TripData; poi: PoiState; plan: Plan; onClose: () => void }) {
  const box = useRef<HTMLDivElement>(null), close = useRef<HTMLButtonElement>(null);
  const [back, setBack] = useState(false);
  const [fix, setFix] = useState<Fix | null>(null);
  const [problem, setProblem] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [openTurns, setOpenTurns] = useState(true);
  const [follow, setFollow] = useState(true);
  const [map, setMap] = useState<{ ml: typeof MapLibre; map: MapLibre.Map } | null>(null);
  const [way, setWay] = useState<(Directions & { gapKm?: number }) | null>(null);
  const [mine, setMine] = useState(false); // the traveller asked for directions from where they are
  const [asking, setAsking] = useState(false);
  const [trouble, setTrouble] = useState("");
  const [again, setAgain] = useState(0);
  const last = useRef<Spot | null>(null);
  const me = useRef<MapLibre.Marker | null>(null);

  const road = useMemo(() => { last.current = null; return way ? makeRoad(way.coords, way.distanceKm, false, way.gapKm) : makeRoad(data.route.coords, data.route.distanceKm, back); }, [data, back, way]);
  const turns = useMemo(() => (way?.turns ?? []).map((t) => ({ ...t, km: locate(road, t.point, t.km).km })), [road, way]);
  const stops = useMemo(() => stopsOnRoad(road, data, poi.pois), [road, data, poi.pois]);
  const [townA, townB] = back ? [data.to.name, data.from.name] : [data.from.name, data.to.name];
  const spot = useMemo(() => (fix ? (last.current = locate(road, fix.at, last.current?.km)) : null), [road, fix]);
  const minutesPerKm = (plan.driveHours * 60) / (2 * data.route.distanceKm); // the plan's hours are for both ways
  const p = fix && spot ? progress(road, spot, fix.at, fix.accuracy, minutesPerKm) : null;
  const electric = data.input.mode === "ev" || data.input.fuel === "ev";
  const kinds = useMemo<PoiKind[]>(() => [electric ? "ev" : "fuel", "food", "sight", "toilet", "hospital"], [electric]);
  const km = p && p.state !== "far" ? p.doneKm : 0;
  const next = useMemo(() => nextStops(stops, km, kinds), [stops, km, kinds]);
  const start = mine ? "Your location" : townA, end = townB;
  const ahead = p && (p.state === "on" || p.state === "arrived") ? turns.filter((t) => t.km > p.doneKm + 0.015) : turns;
  const [turn, then] = p?.state === "on" ? ahead : [];
  const nextIds = next.map((s) => s.id).join();
  const target = road.coords[road.coords.length - 1];

  // Every turn of the planned road. The way back is asked for separately, because turns and one-way roads differ.
  useEffect(() => {
    if (mine) return;
    let old = false;
    const a = data.route.coords[0], b = data.route.coords[data.route.coords.length - 1];
    setWay(null);
    setTrouble("");
    (async () => {
      try {
        const res = await post("/api/directions", { from: back ? b : a, to: back ? a : b, ...through(data, back) });
        const body = await res.json();
        if (old) return;
        if (res.ok) setWay(body); else setTrouble(body.error);
      } catch { if (!old) setTrouble("The turns did not load. The road is still shown."); }
    })();
    return () => { old = true; };
  }, [data, back, mine, again]);

  /** Directions from where the traveller is now. */
  const asked = useRef(0);
  const fromHere = useCallback(async () => {
    if (!fix || Date.now() - asked.current < 5000) return;
    asked.current = Date.now();
    const id = asked.current, goal = back ? data.route.coords[0] : data.route.coords[data.route.coords.length - 1];
    setAsking(true);
    setTrouble("");
    try {
      const res = await post("/api/directions", { from: fix.at, to: goal, ...through(data, back, fix.at) });
      const body = await res.json();
      if (id === asked.current) { if (res.ok) { setWay({ ...body, gapKm: haversineKm(fix.at, body.coords[0]) }); setMine(true); setFollow(true); } else setTrouble(body.error); }
    } catch { setTrouble("No connection, so there are no new directions yet."); }
    setAsking(false);
  }, [fix, back, data]);
  // After the traveller has asked once, a wrong turn gets new directions by itself, so nobody has to press a button while driving.
  const state = p?.state;
  useEffect(() => { if (mine && state === "off" && Date.now() - asked.current > 20_000) fromHere(); }, [mine, state, fromHere]);

  // Position from the phone or computer.
  useEffect(() => {
    if (!("geolocation" in navigator)) { setProblem("This browser cannot give your location."); return; }
    if (!window.isSecureContext) { setProblem("Live location works only on a secure (https) address."); return; }
    setProblem("");
    const id = navigator.geolocation.watchPosition(({ coords: c, timestamp }) => {
      setProblem("");
      setFix({ at: [c.latitude, c.longitude], accuracy: c.accuracy, speed: c.speed, heading: c.heading, time: timestamp });
    }, (e) => setProblem(e.code === e.PERMISSION_DENIED
      ? "Location is turned off for this site. Allow it in your browser's site settings, then try again."
      : "No location signal just now. The map moves again when the signal returns."), { enableHighAccuracy: true, maximumAge: 3000, timeout: 30_000 });
    return () => navigator.geolocation.clearWatch(id);
  }, [attempt]);

  // Keeps the screen on where the browser allows it. The browser drops this each time the page is hidden.
  useEffect(() => {
    let lock: WakeLockSentinel | undefined, over = false;
    const hold = async () => {
      if (document.visibilityState !== "visible") return;
      try { lock = await navigator.wakeLock?.request("screen"); if (over) lock?.release(); } catch { /* battery saver, or not supported */ }
    };
    hold();
    document.addEventListener("visibilitychange", hold);
    return () => { over = true; document.removeEventListener("visibilitychange", hold); lock?.release().catch(() => {}); };
  }, []);

  // The page behind must not scroll, Escape closes, and focus goes back to where it was.
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null, overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    close.current?.focus();
    const key = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", key);
    return () => { document.body.style.overflow = overflow; window.removeEventListener("keydown", key); before?.focus(); };
  }, [onClose]);

  useEffect(() => {
    let live: MapLibre.Map | undefined, stop = false;
    (async () => {
      const ml = await loadMap();
      if (stop) return;
      const m = live = new ml.Map({ container: box.current!, bounds: toBounds(ml, data.route.coords), fitBoundsOptions: { padding: 50 } });
      m.addControl(new ml.NavigationControl({ showCompass: false }), "bottom-left");
      m.on("dragstart", () => setFollow(false));
      m.on("style.load", () => {
        addRoute(m, data.route.parts ?? [data.route.coords]); addBoats(m, (data.route.boats ?? []).map((b) => b.coords));
        m.addSource("done", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
        m.addLayer({ id: "done", type: "line", source: "done", layout: { "line-join": "round", "line-cap": "round" }, paint: { "line-color": "#8a97a8", "line-width": 5 } });
        setMap({ ml, map: m });
      });
      m.setStyle(STREETS, { transformStyle: noBorders });
    })();
    return () => { stop = true; me.current = null; setMap(null); live?.remove(); };
  }, [data]);

  // The blue line follows the road that is in use now.
  useEffect(() => {
    if (!map) return;
    setLines(map.map, "route", (way ?? data.route).parts ?? [road.coords]);
    setLines(map.map, "boats", ((way ?? data.route).boats ?? []).map((b) => b.coords));
  }, [map, road]);

  // The moving arrow, the travelled part in grey, and the map following along.
  useEffect(() => {
    if (!map || !fix || !spot) return;
    const at: [number, number] = [fix.at[1], fix.at[0]];
    if (!me.current) {
      const el = document.createElement("div");
      el.className = styles.me;
      el.innerHTML = '<svg viewBox="0 0 24 24" width="24" height="24"><path fill="#fff" d="M12 3l7 17-7-4-7 4z"/></svg>';
      me.current = new map.ml.Marker({ element: el, rotationAlignment: "map" }).setLngLat(at).addTo(map.map);
    }
    me.current.setLngLat(at);
    if (fix.heading !== null && !Number.isNaN(fix.heading)) me.current.setRotation(fix.heading);
    else if (spot.offKm < 1) me.current.setRotation(roadHeading(road, spot));
    const done = spot.offKm > 20 ? [] : travelled(road, spot).map(([lat, lng]) => [lng, lat]);
    (map.map.getSource("done") as MapLibre.GeoJSONSource | undefined)?.setData({ type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: done } });
    if (follow) map.map.easeTo({ center: at, zoom: Math.max(map.map.getZoom(), 14), duration: 800 });
  }, [map, fix, spot, road, follow]);

  // Pins: the end of this way and the next stops.
  useEffect(() => {
    if (!map) return;
    const pin = (kind: PoiKind | null, name: string, lat: number, lng: number) => {
      const look = KINDS.find((k) => k[0] === kind);
      const el = document.createElement("div");
      el.className = styles.stop;
      el.style.background = look?.[2] ?? "#dc2626";
      el.title = name;
      el.innerHTML = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="${look?.[3] ?? "M6 21V4 M6 5h12l-3 4 3 4H6"}"/></svg>`;
      return new map.ml.Marker({ element: el }).setLngLat([lng, lat]).addTo(map.map);
    };
    const pins = [pin(null, end, target[0], target[1]), ...next.map((s) => pin(s.kind, s.name, s.lat, s.lng))];
    return () => pins.forEach((m) => m.remove());
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `next` is a new list at every move; its ids say when it really changed
  }, [map, nextIds, end, target]);

  const alert = data.alerts?.[0];
  const kmh = fix?.speed != null && fix.speed >= 0 ? Math.round(fix.speed * 3.6) : null;
  const status = !p ? "" : p.state === "arrived" ? `You have reached ${end}. Enjoy your stay!`
    : p.state === "far" ? `You are about ${far(p.offKm)} from this road. Tracking starts when you reach it.`
      : p.state === "off" ? `You are off the planned road, about ${far(p.offKm)} away from it.` : "";

  return (
    <div className={styles.live} role="dialog" aria-modal="true" aria-label="Live trip map">
      <header>
        <button type="button" ref={close} onClick={onClose} aria-label="End live map"><Icon path="M6 6l12 12 M18 6L6 18" size={20} /></button>
        <div><b>{start} → {end}</b><small>{fix && !problem ? <><i /> Live{fix.accuracy > 200 && ` · position is rough, within ${far(fix.accuracy / 1000)}`}</> : "Waiting for your location"}</small></div>
        <button type="button" onClick={() => { setWay(null); setMine(false); setBack(!back); }} aria-label={`Change direction: ${townB} to ${townA}`}><Icon path="M4 8h14l-3-3 M20 16H6l3 3" size={18} /> <span>Change direction</span></button>
      </header>

      <div className={styles.view}>
        <div ref={box} className={styles.map} role="application" aria-label={`Road map from ${start} to ${end}`} />
        <div className={styles.notes} role="status">
          {turn && (
            <div className={styles.turn}>
              <Arrow turn={turn} size={44} />
              <div><strong>{far(turn.km - p!.doneKm)}</strong><b>{turn.text}</b>{then && <small>Then: {then.text}</small>}</div>
            </div>
          )}
          {problem && <p className={styles.bad}>{problem} <button type="button" onClick={() => setAttempt(attempt + 1)}>Try again</button></p>}
          {!problem && !fix && <p>Finding your location… Choose “Allow” if your browser asks.</p>}
          {status && <p className={p!.state === "off" ? styles.bad : ""}>{status} {(p!.state === "off" || p!.state === "far") && <button type="button" disabled={asking} onClick={fromHere}>{asking ? "Finding the road…" : "Directions from my location"}</button>}</p>}
          {trouble && <p className={styles.bad}>{trouble} <button type="button" onClick={() => (mine || p?.state === "off" || p?.state === "far" ? fromHere() : setAgain(again + 1))}>Try again</button></p>}
          {alert && <p style={{ borderLeft: `5px solid ${ALERT_COLOURS[alert.colour]}` }}>{alertTitle(alert)}</p>}
        </div>
        {fix && !follow && <button type="button" className={styles.centre} onClick={() => setFollow(true)}><Icon path="M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z M12 2v3 M12 19v3 M2 12h3 M19 12h3" size={18} /> Centre on me</button>}
      </div>

      <section className={styles.panel}>
        <div className={styles.bar} role="progressbar" aria-label="Trip done" aria-valuemin={0} aria-valuemax={100} aria-valuenow={p && p.state !== "far" ? p.percent : 0}><i style={{ width: `${p && p.state !== "far" ? p.percent : 0}%` }} /></div>
        <dl>
          <div><dt>Distance left</dt><dd>{p && p.state !== "far" ? far(p.leftKm) : `${Math.round(road.km)} km`}</dd></div>
          <div><dt>Driving left</dt><dd>{long(p && p.state !== "far" ? p.leftMin : road.km * minutesPerKm)}</dd></div>
          <div><dt>Reach about</dt><dd>{p && p.state !== "far" ? time12(now() + p.leftMin) : "–"}</dd></div>
          <div><dt>Speed</dt><dd>{kmh === null ? "–" : `${kmh} km/h`}</dd></div>
        </dl>
        <ul>
          {next.map((s) => {
            const [, label, colour, path] = KINDS.find((k) => k[0] === s.kind)!;
            return (
              <li key={s.id}>
                <i style={{ background: colour }}><Icon path={path} size={15} /></i>
                <div><small>{label} · in {far(s.km - km)}{s.offKm >= 1 && `, ${far(s.offKm)} off the road`}</small><b>{s.name}</b></div>
                <a href={mapsLink(s.lat, s.lng)} target="_blank" rel="noreferrer" aria-label={`Directions to ${s.name}`}>Go</a>
              </li>
            );
          })}
          {!next.length && <li><div><small>{poi.loading ? "Loading the next stops…" : "No more listed stops on this road."}</small></div></li>}
        </ul>
        {ahead.length > 0 && (
          <details className={styles.turns} open={openTurns} onToggle={(e) => setOpenTurns(e.currentTarget.open)}>
            <summary>All turns ({ahead.length})</summary>
            <ol>
              {ahead.map((t) => <li key={`${t.km}${t.text}`}><Arrow turn={t} size={20} /><span>{t.text}</span><small>{far(Math.max(0.05, t.km - km))}</small></li>)}
            </ol>
          </details>
        )}
        <a className={styles.voice} href={`${mapsLink(target[0], target[1])}&travelmode=driving&dir_action=navigate`} target="_blank" rel="noreferrer"><Icon path="M3 11l18-8-8 18-2-8z" size={18} /> Voice directions in Google Maps</a>
        <p>Times are estimates without traffic or breaks. Stops come from map data, so there may be others. In an emergency call <a href="tel:112">112</a>. Ask a passenger to use this screen, or stop first.</p>
      </section>
    </div>
  );
}
