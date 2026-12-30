"use client";
import { KINDS, mapPoints, mapsLink, PLANE, BOAT, type MapKind as Kind } from "@vahro/core/data/tripView";
import type { PoiState, TripData } from "@vahro/core/api";
import type { LatLng, Plan } from "@vahro/core/engine/types";
import type * as MapLibre from "maplibre-gl";
import { useEffect, useMemo, useRef, useState } from "react";
import { Icon } from "../login/marks";
import FlightCard from "./FlightCard";
import RoutePicker, { hours, routeName } from "./RoutePicker";
import BoatCard from "./BoatCard";
import { addAir, addBoats, addOthers, addRoute, loadMap, noBorders, setLines, STREETS, toBounds } from "./mapBase";
import type { useRoutes } from "@/lib/useRoutes";
import routeStyles from "./routes.module.css";
import styles from "./trip.module.css";

const TERRAIN_STYLE: MapLibre.StyleSpecification = {
  version: 8,
  sources: {
    terrain: {
      type: "raster",
      tiles: [
        "https://a.tile.opentopomap.org/{z}/{x}/{y}.png",
        "https://b.tile.opentopomap.org/{z}/{x}/{y}.png",
        "https://c.tile.opentopomap.org/{z}/{x}/{y}.png",
      ],
      tileSize: 256,
      maxzoom: 17,
      attribution: "© OpenStreetMap contributors, SRTM | © OpenTopoMap (CC-BY-SA)",
    },
  },
  layers: [{ id: "terrain", type: "raster", source: "terrain" }],
};

const STYLES: Record<"Standard" | "Terrain", string | MapLibre.StyleSpecification> = {
  Standard: STREETS,
  Terrain: TERRAIN_STYLE,
};

/** The terrain pictures have foreign-drawn borders in them and are for light use only, so the public site leaves them out. */
const TERRAIN = process.env.NODE_ENV !== "production";
const MIN_GAP = 30; // pixels between marker centres
const SAME_KIND_GAP = 105; // on "All", so one kind cannot fill the whole route

export default function PlanMap({ data, plan, poi, routes, busy, onUse, onAir, onRetry }: {
  data: TripData; plan: Plan; poi: PoiState; routes: ReturnType<typeof useRoutes>; busy: boolean; onUse: (via: string) => void; onAir: (codes: string) => void; onRetry: () => void;
}) {
  const wrap = useRef<HTMLDivElement>(null);
  const el = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<{ ml: typeof MapLibre; map: MapLibre.Map } | null>(null);
  const [show, setShow] = useState<Kind | "all">("all");
  const [base, setBase] = useState<keyof typeof STYLES>("Standard");
  const currentBase = useRef<keyof typeof STYLES>("Standard");

  const final = data.input.via ?? "";
  const [shown, setShown] = useState(final); // the road being looked at
  useEffect(() => setShown(final), [data, final]);
  const look = routes.list.find((r) => r.via === shown);
  const f = data.flight;
  const line = f ? [f.toAirport, f.toPlace].flatMap((g) => g.parts ?? [g.coords]) : look ? look.parts ?? [look.coords] : data.route.parts ?? [data.route.coords];
  const boats = (f ? [f.toAirport, f.toPlace].flatMap((g) => g.boats ?? []) : look ? look.boats : data.route.boats) ?? [];
  const lines = useRef({ line, boats, others: [] as LatLng[][] });
  lines.current = { line, boats, others: routes.list.filter((r) => r !== look && routes.list.length > 1).map((r) => r.coords) };

  const points = useMemo(() => mapPoints(data, poi.pois), [data, poi.pois]);

  const count = (kind: Kind) => points.filter((p) => p.kind === kind).length;
  const chosen = KINDS.find(([kind]) => kind === show);

  // Choosing a type moves the map to where those places are, so close-together ones can be seen.
  const pick = (kind: Kind | "all") => {
    setShow(kind);
    if (!map) return;
    const places = points.filter((p) => p.kind === kind).map((p): [number, number] => [p.lat, p.lng]);
    map.map.fitBounds(toBounds(map.ml, places.length ? places : data.route.coords), { padding: 46, maxZoom: 14, duration: 500, linear: true });
  };

  // The map, the route line and the two end pins.
  useEffect(() => {
    let live: MapLibre.Map | undefined;
    let stop = false;
    const box = el.current!;
    const resize = new ResizeObserver(() => live?.resize());
    (async () => {
      const ml = await loadMap();
      if (stop) return;
      const line = data.route.coords;
      const m = new ml.Map({
        container: box,
        bounds: toBounds(ml, line),
        fitBoundsOptions: { padding: 46 },
        scrollZoom: false,
      });
      live = m;
      m.addControl(new ml.NavigationControl({ showCompass: false }), "top-left");
      m.addControl(new ml.ScaleControl({ unit: "metric" }), "bottom-left");
      m.on("style.load", () => { 
        if (f) addAir(m, [[f.from.lat, f.from.lng], [f.to.lat, f.to.lng]]);
        addOthers(m, lines.current.others);
        addRoute(m, lines.current.line);
        addBoats(m, lines.current.boats.map((b) => b.coords));
      });

      live.setStyle(STYLES[currentBase.current], { transformStyle: noBorders });

      for (const [at, name, colour] of [[line[0], data.from.name, "#0b6b4f"], [line[line.length - 1], data.to.name, "#dc2626"]] as const) {
        const pin = document.createElement("div");
        pin.className = styles.pin;
        pin.style.display = "flex";
        pin.style.alignItems = "center";
        pin.style.gap = "6px";
        pin.innerHTML = `<svg viewBox="0 0 34 42" width="34" height="42"><path d="M17 41S3 27 3 16a14 14 0 0 1 28 0c0 11-14 25-14 25z" fill="${colour}" stroke="#fff" stroke-width="2.500"/><circle cx="17" cy="16" r="5" fill="#fff"/></svg>`;
        const label = document.createElement("b");
        label.className = styles.town;
        label.style.background = "#fff";
        label.textContent = name;
        pin.append(label);
        new ml.Marker({ element: pin, anchor: "left", offset: [-17, -21] })
          .setLngLat([at[1], at[0]])
          .addTo(m);
      }

      for (const a of data.flight ? [data.flight.from, data.flight.to] : []) {
        const pin = document.createElement("div");
        pin.className = routeStyles.airport;
        pin.title = a.name;
        pin.innerHTML = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${PLANE}"/></svg>`;
        pin.append(a.code);
        new ml.Marker({ element: pin }).setLngLat([a.lng, a.lat]).addTo(m);
      }

      resize.observe(box);
      setMap({ ml, map: m });
    })();
    return () => { stop = true; resize.disconnect(); setMap(null); live?.remove(); };
  }, [data]);

  // The other roads in grey, the one being looked at in blue, and a pressable time on each.
  useEffect(() => {
    if (!map || !routes.list.length) return;
    const { line, others, boats } = lines.current;
    setLines(map.map, "route", line);
    setLines(map.map, "boats", boats.map((b) => b.coords));
    setLines(map.map, "others", others);
    if (routes.list.length < 2) return;
    const labels = routes.list.map((r) => {
      const el = document.createElement("button");
      el.type = "button";
      el.className = routeStyles.time;
      el.textContent = hours(r.minutes);
      el.setAttribute("aria-label", `Show the route: ${routeName(r)}, ${hours(r.minutes)}`);
      el.setAttribute("aria-pressed", String(r.via === shown));
      el.style.zIndex = r.via === shown ? "3" : "2";
      el.onclick = () => setShown(r.via);
      return new map.ml.Marker({ element: el }).setLngLat([r.middle[1], r.middle[0]]).addTo(map.map);
    });
    return () => labels.forEach((l) => l.remove());
  }, [map, routes.list, shown]);

  // The two jetties of every boat.
  useEffect(() => {
    if (!map) return;
    const pins = lines.current.boats.flatMap((b) => [[b.coords[0], b.from], [b.coords[b.coords.length - 1], b.to]] as const).map(([at, name]) => {
      const pin = document.createElement("div");
      pin.className = `${routeStyles.airport} ${routeStyles.jetty}`;
      pin.innerHTML = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${BOAT}"/></svg>`;
      pin.append(name);
      return new map.ml.Marker({ element: pin }).setLngLat([at[1], at[0]]).addTo(map.map);
    });
    return () => pins.forEach((p) => p.remove());
  }, [map, shown, routes.list]);

  // Once the roads are known, make room for all of them.
  useEffect(() => {
    if (map && routes.list.length > 1) map.map.fitBounds(toBounds(map.ml, routes.list.flatMap((r) => r.coords)), { padding: 46, duration: 500, linear: true });
  }, [map, routes.list]);

  useEffect(() => {
    if (!map || currentBase.current === base) return;
    currentBase.current = base;
    map.map.setStyle(STYLES[base], { transformStyle: noBorders });
  }, [map, base]);

  // Markers, thinned so they never pile up; zooming in brings back the hidden ones.
  useEffect(() => {
    if (!map) return;
    const markers: MapLibre.Marker[] = [];
    const clear = () => { while (markers.length) markers.pop()!.remove(); };

    const draw = () => {
      clear();
      const placed: { x: number; y: number; kind: Kind }[] = [];
      const b = map.map.getBounds();
      const padLng = (b.getEast() - b.getWest()) * 0.1;
      const padLat = (b.getNorth() - b.getSouth()) * 0.1;
      const inView = (lat: number, lng: number) =>
        lat >= b.getSouth() - padLat && lat <= b.getNorth() + padLat &&
        lng >= b.getWest() - padLng && lng <= b.getEast() + padLng;

      for (const [kind, label, colour, path] of KINDS) {
        if (show !== "all" && show !== kind) continue;
        for (const p of points) {
          if (p.kind !== kind || !inView(p.lat, p.lng)) continue;
          const pt = map.map.project([p.lng, p.lat]);
          const limit = (qKind: Kind) => (show === "all" && qKind === kind && (kind !== "sight" || p.more) ? SAME_KIND_GAP : MIN_GAP);
          const crowded = placed.some((q) => Math.hypot(q.x - pt.x, q.y - pt.y) < limit(q.kind));
          if (crowded) continue;
          placed.push({ x: pt.x, y: pt.y, kind });

          const popupEl = document.createElement("div");
          const name = document.createElement("b");
          name.textContent = p.name; // names come from public map data
          const link = document.createElement("a");
          link.href = mapsLink(p.lat, p.lng);
          link.target = "_blank";
          link.rel = "noreferrer";
          link.textContent = "Directions";
          popupEl.append(name, document.createElement("br"), `${label} · `, link);

          const markerEl = document.createElement("div");
          markerEl.className = `${styles.dot} pin-${kind}`;
          markerEl.title = `${label}: ${p.name}`;
          markerEl.style.cursor = "pointer";
          markerEl.innerHTML = `<span style="background:${colour}"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.400" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg></span>`;

          const popup = new map.ml.Popup({ offset: 18 }).setDOMContent(popupEl);
          const m = new map.ml.Marker({ element: markerEl })
            .setLngLat([p.lng, p.lat])
            .setPopup(popup)
            .addTo(map.map);
          markers.push(m);
        }
      }
    };

    draw();
    map.map.on("moveend", draw);
    return () => { map.map.off("moveend", draw); clear(); };
  }, [map, points, show]);

  const fullscreen = () => (document.fullscreenElement ? document.exitFullscreen() : wrap.current?.requestFullscreen());
  const activeAlerts = (data.alerts ?? []).filter((a) => a.colour === "red" || a.colour === "orange");
  const activeWarnings = (data.warnings?.days ?? []).filter((d) => d.colour === "red" || d.colour === "orange");
  const alertCount = activeAlerts.length + activeWarnings.length;

  return (
    <div className={styles.mapArea} ref={wrap}>
      {alertCount > 0 && (
        <div className="note bad" role="status">
          <b>Route weather/disaster alert ({alertCount}):</b>{" "}
          {activeAlerts[0]?.type ?? activeWarnings[0]?.text}
        </div>
      )}
      <div className={styles.chips}>
        <button type="button" aria-pressed={show === "all"} onClick={() => pick("all")}><Icon path="M4 4h6v6H4z M14 4h6v6h-6z M4 14h6v6H4z M14 14h6v6h-6z" size={16} /> All</button>
        {KINDS.map(([kind, label, colour, path]) => (
          <button type="button" key={kind} aria-pressed={show === kind} onClick={() => pick(kind)}>
            <i style={{ background: colour }}><Icon path={path} size={13} /></i> {label}{count(kind) > 0 && <> <small>{count(kind)}</small></>}
          </button>
        ))}
      </div>
      {data.flight && <FlightCard data={data} flight={data.flight} plan={plan} busy={busy} onAir={onAir} />}
      <BoatCard boats={boats} />
      <RoutePicker routes={routes} final={final} shown={shown} onShow={setShown} onUse={onUse} onRetry={routes.retry} busy={busy} />
      <div className={styles.mapBox}>
        <div ref={el} className={styles.map} role="application" aria-label={`Map of the route from ${data.from.name} to ${data.to.name}`} />
        <div className={styles.mapTools}>
          {TERRAIN && <button type="button" title={base === "Standard" ? "Show terrain" : "Show standard map"} aria-label={base === "Standard" ? "Show terrain" : "Show standard map"} onClick={() => setBase(base === "Standard" ? "Terrain" : "Standard")}><Icon path="M12 3l9 5-9 5-9-5z M3 12l9 5 9-5 M3 16l9 5 9-5" /></button>}
          <button type="button" title="Full screen" aria-label="Full screen" onClick={fullscreen}><Icon path="M4 9V4h5 M20 9V4h-5 M4 15v5h5 M20 15v5h-5" /></button>
        </div>
        {poi.loading && <p className={styles.mapNote}>Loading sights, stations, fuel, food, stays and emergency points…</p>}
        {!poi.loading && (chosen && !count(chosen[0])
          ? <p className={styles.mapNote}>{poi.failed ? `${chosen[1]} did not load.` : `No ${chosen[1].toLowerCase().replace("ev", "EV")} found on the map for this trip.`} {(poi.failed > 0 || poi.limited) && <button type="button" onClick={onRetry}>Retry</button>}</p>
          : (poi.failed > 0 || poi.limited) && <p className={styles.mapNote}>{poi.failed ? "Some places did not load." : "Map service is busy, so this list is shorter."} <button type="button" onClick={onRetry}>Retry</button></p>)}
      </div>
    </div>
  );
}
