"use client";
import { KINDS, mapsLink, type MapKind as Kind } from "@vahro/core/data/tripView";
import type { PoiState, TripData } from "@vahro/core/api";
import type * as Leaflet from "leaflet";
import { useEffect, useMemo, useRef, useState } from "react";
import { Icon } from "../login/marks";
import styles from "./trip.module.css";

const TILES = {
  Standard: { url: "https://tile.openstreetmap.org/{z}/{x}/{y}.png", credit: "© OpenStreetMap contributors", max: 18 },
  Terrain: { url: "https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png", credit: "© OpenStreetMap contributors, SRTM | © OpenTopoMap (CC-BY-SA)", max: 17 },
};
const MIN_GAP = 30; // pixels between marker centres
const SAME_KIND_GAP = 105; // on "All", so one kind cannot fill the whole route

export default function PlanMap({ data, poi, onRetry }: { data: TripData; poi: PoiState; onRetry: () => void }) {
  const wrap = useRef<HTMLDivElement>(null);
  const el = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<{ L: typeof Leaflet; map: Leaflet.Map } | null>(null);
  const [show, setShow] = useState<Kind | "all">("all");
  const [base, setBase] = useState<keyof typeof TILES>("Standard");

  const points = useMemo(() => [
    ...data.places.map((p) => ({ kind: "sight" as Kind, lat: p.lat, lng: p.lng, name: p.name })),
    ...poi.pois.map((p) => ({ kind: p.kind as Kind, lat: p.lat, lng: p.lng, name: p.name })),
  ], [data.places, poi.pois]);

  const count = (kind: Kind) => points.filter((p) => p.kind === kind).length;
  const chosen = KINDS.find(([kind]) => kind === show);

  // Choosing a type moves the map to where those places are, so close-together ones can be seen.
  const pick = (kind: Kind | "all") => {
    setShow(kind);
    if (!map) return;
    const places = points.filter((p) => p.kind === kind).map((p): [number, number] => [p.lat, p.lng]);
    map.map.fitBounds(places.length ? places : data.route.coords, { padding: [46, 46], maxZoom: 14 });
  };

  // The map, the route line and the two end pins.
  useEffect(() => {
    let live: Leaflet.Map | undefined;
    let stop = false;
    const box = el.current!;
    const resize = new ResizeObserver(() => live?.invalidateSize());
    (async () => {
      const L = (await import("leaflet")).default;
      if (stop) return;
      live = L.map(box, { scrollWheelZoom: false });
      L.control.scale({ imperial: false }).addTo(live);
      const line = data.route.coords;
      L.polyline(line, { color: "#fff", weight: 9, opacity: 0.9 }).addTo(live);
      const route = L.polyline(line, { color: "#1a63f0", weight: 5 }).addTo(live);
      for (const [at, name, colour] of [[line[0], data.from.name, "#0b6b4f"], [line[line.length - 1], data.to.name, "#dc2626"]] as const) {
        const label = document.createElement("b");
        label.textContent = name;
        L.marker(at, {
          zIndexOffset: 1000, keyboard: false,
          icon: L.divIcon({ className: styles.pin, iconSize: [34, 42], iconAnchor: [17, 41],
            html: `<svg viewBox="0 0 34 42" width="34" height="42"><path d="M17 41S3 27 3 16a14 14 0 0 1 28 0c0 11-14 25-14 25z" fill="${colour}" stroke="#fff" stroke-width="2.500"/><circle cx="17" cy="16" r="5" fill="#fff"/></svg>` }),
        }).bindTooltip(label, { permanent: true, direction: "right", offset: [16, -24], className: styles.town }).addTo(live);
      }
      live.fitBounds(route.getBounds(), { padding: [46, 46] });
      resize.observe(box);
      setMap({ L, map: live });
    })();
    return () => { stop = true; resize.disconnect(); setMap(null); live?.remove(); };
  }, [data]);

  useEffect(() => {
    if (!map) return;
    const { url, credit, max } = TILES[base];
    const layer = map.L.tileLayer(url, { attribution: credit, maxZoom: max }).addTo(map.map);
    return () => { layer.remove(); };
  }, [map, base]);

  // Markers, thinned so they never pile up; zooming in brings back the hidden ones.
  useEffect(() => {
    if (!map) return;
    const group = map.L.layerGroup().addTo(map.map);
    const draw = () => {
      group.clearLayers();
      const placed: { at: Leaflet.Point; kind: Kind }[] = [];
      const view = map.map.getBounds().pad(0.1);
      for (const [kind, label, colour, path] of KINDS) {
        if (show !== "all" && show !== kind) continue;
        for (const p of points) {
          if (p.kind !== kind || !view.contains([p.lat, p.lng])) continue;
          const at = map.map.latLngToContainerPoint([p.lat, p.lng]);
          const crowded = placed.some((q) => q.at.distanceTo(at) < (show === "all" && q.kind === kind && kind !== "sight" ? SAME_KIND_GAP : MIN_GAP));
          if (crowded) continue;
          placed.push({ at, kind });
          const popup = document.createElement("div");
          const name = document.createElement("b");
          name.textContent = p.name; // names come from public map data
          const link = document.createElement("a");
          link.href = mapsLink(p.lat, p.lng);
          link.target = "_blank";
          link.rel = "noreferrer";
          link.textContent = "Directions";
          popup.append(name, document.createElement("br"), `${label} · `, link);
          map.L.marker([p.lat, p.lng], {
            title: `${label}: ${p.name}`,
            icon: map.L.divIcon({ className: `${styles.dot} pin-${kind}`, iconSize: [30, 30],
              html: `<span style="background:${colour}"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.400" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg></span>` }),
          }).bindPopup(popup).addTo(group);
        }
      }
    };
    draw();
    map.map.on("moveend", draw);
    return () => { map.map.off("moveend", draw); group.remove(); };
  }, [map, points, show]);

  const fullscreen = () => (document.fullscreenElement ? document.exitFullscreen() : wrap.current?.requestFullscreen());

  return (
    <div className={styles.mapArea} ref={wrap}>
      <div className={styles.chips}>
        <button type="button" aria-pressed={show === "all"} onClick={() => pick("all")}><Icon path="M4 4h6v6H4z M14 4h6v6h-6z M4 14h6v6H4z M14 14h6v6h-6z" size={16} /> All</button>
        {KINDS.map(([kind, label, colour, path]) => (
          <button type="button" key={kind} aria-pressed={show === kind} onClick={() => pick(kind)}>
            <i style={{ background: colour }}><Icon path={path} size={13} /></i> {label}{count(kind) > 0 && <> <small>{count(kind)}</small></>}
          </button>
        ))}
      </div>
      <div className={styles.mapBox}>
        <div ref={el} className={styles.map} role="application" aria-label={`Map of the route from ${data.from.name} to ${data.to.name}`} />
        <div className={styles.mapTools}>
          <button type="button" title={base === "Standard" ? "Show terrain" : "Show standard map"} aria-label={base === "Standard" ? "Show terrain" : "Show standard map"} onClick={() => setBase(base === "Standard" ? "Terrain" : "Standard")}><Icon path="M12 3l9 5-9 5-9-5z M3 12l9 5 9-5 M3 16l9 5 9-5" /></button>
          <button type="button" title="Full screen" aria-label="Full screen" onClick={fullscreen}><Icon path="M4 9V4h5 M20 9V4h-5 M4 15v5h5 M20 15v5h-5" /></button>
        </div>
        {poi.loading && <p className={styles.mapNote}>Loading fuel, food, stays and emergency points…</p>}
        {!poi.loading && (chosen && !count(chosen[0])
          ? <p className={styles.mapNote}>{poi.failed ? `${chosen[1]} did not load.` : `No ${chosen[1].toLowerCase().replace("ev", "EV")} found on the map for this trip.`} {(poi.failed > 0 || poi.limited) && <button type="button" onClick={onRetry}>Retry</button>}</p>
          : (poi.failed > 0 || poi.limited) && <p className={styles.mapNote}>{poi.failed ? "Some places did not load." : "Map service is busy, so this list is shorter."} <button type="button" onClick={onRetry}>Retry</button></p>)}
      </div>
    </div>
  );
}
