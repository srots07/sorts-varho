"use client";
import { CIRCUITS, GUIDES, guideFor, MAP_MODES, stateColour, type Guide, type MapMode } from "@vahro/core/data/explore";
import { MAP_SIZE, onMap, STATE_PATHS } from "@vahro/core/data/indiaMap";
import { STATES } from "@vahro/core/data/states";
import Link from "next/link";
import { useState } from "react";
import { Icon } from "../login/marks";
import styles from "./explore.module.css";
import { ICONS } from "@vahro/core/data/icons";

const UTS = new Set(STATES.slice(28).map((s) => s.name));

export default function IndiaMap({ onState, onPlace }: { onState: (name: string) => void; onPlace: (g: Guide) => void }) {
  const [mode, setMode] = useState<MapMode>("all");
  const [over, setOver] = useState("");
  const regions = mode === "all" || mode === "states" || mode === "uts";
  const circuits = CIRCUITS.filter((c) => c.kind === mode);
  const dots = mode === "all" ? GUIDES : mode === "adventure" ? GUIDES.filter((g) => g.themes.includes("adventure")) : [];
  const lit = (name: string) => mode === "all" || (mode === "states" && !UTS.has(name)) || (mode === "uts" && UTS.has(name));
  const hint = mode === "adventure" ? "Pick a dot to see the place." : regions ? "Pick a state or territory to see its places." : "Pick a circuit to see its places.";
  // Too small to see or press at this size, so they also get a ring.
  const rings = mode === "all" || mode === "uts" ? GUIDES.filter((g) => UTS.has(g.state) && !["Ladakh", "Jammu and Kashmir"].includes(g.state)) : [];

  const pressable = (label: string, run: () => void) => ({
    role: "button", tabIndex: 0, "aria-label": label, onClick: run,
    onKeyDown: (e: React.KeyboardEvent) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); run(); } },
    onPointerEnter: () => setOver(label), onPointerLeave: () => setOver(""), onFocus: () => setOver(label), onBlur: () => setOver(""),
  });

  /** The dots are only a few pixels wide, so a press close to one counts as a press on it. Fingers get more room than a mouse. */
  const nearDot = (e: React.MouseEvent<SVGSVGElement>) => {
    if ((e.target as Element).tagName === "circle" || !e.detail) return; // on a dot already, or pressed with the keyboard
    let best: Element | null = null, least = (e.nativeEvent as PointerEvent).pointerType === "touch" ? 14 : 8;
    for (const dot of e.currentTarget.querySelectorAll('circle[role="button"]')) {
      const r = dot.getBoundingClientRect(), d = Math.hypot(r.x + r.width / 2 - e.clientX, r.y + r.height / 2 - e.clientY);
      if (d <= least) { best = dot; least = d; }
    }
    if (!best) return;
    e.stopPropagation();
    best.dispatchEvent(new MouseEvent("click", { bubbles: true }));
  };

  return (
    <div className={styles.mapRow}>
      <div className={styles.india}>
        <svg viewBox={`0 0 ${MAP_SIZE.width} ${MAP_SIZE.height}`} aria-label="Map of India by state and union territory" role="group" onClickCapture={nearDot}>
          {STATES.map(({ name }, i) => (
            <path key={name} d={STATE_PATHS[name]} fill={lit(name) ? stateColour(i) : "#dfe7ea"} data-state={name}
              className={lit(name) ? styles.region : undefined} {...(lit(name) ? pressable(name, () => onState(name)) : {})} />
          ))}
          {rings.map((g) => {
            const [x, y] = onMap(g.lat, g.lng);
            return <circle key={g.name} cx={x} cy={y} r="13" className={styles.ring} {...pressable(g.state, () => onState(g.state))} tabIndex={-1} />;
          })}
          {circuits.map((c) => {
            const stops = c.stops.map((s) => guideFor(s)!).map((g) => onMap(g.lat, g.lng));
            return (
              <g key={c.id} style={{ color: c.colour }}>
                <polyline points={stops.map((p) => p.join(",")).join(" ")} className={styles.trail} />
                {stops.map(([x, y], i) => <circle key={c.stops[i]} cx={x} cy={y} r="8" className={styles.spot} {...pressable(c.stops[i], () => onPlace(guideFor(c.stops[i])!))} />)}
              </g>
            );
          })}
          {mode !== "uts" && dots.map((g) => {
            const [x, y] = onMap(g.lat, g.lng);
            return <circle key={g.name} cx={x} cy={y} r={mode === "all" ? 5 : 9} style={{ color: mode === "all" ? "#101a30" : "#c2410c" }} className={styles.spot} {...pressable(g.name, () => onPlace(g))} />;
          })}
        </svg>
        <p aria-live="polite">{over || hint}</p>
      </div>
      <div className={styles.modes}>
        {MAP_MODES.map(([id, label, icon]) => (
          <button type="button" key={id} aria-pressed={mode === id} onClick={() => setMode(id)}><Icon path={ICONS[icon]} size={17} /> {label}</button>
        ))}
        {circuits.map((c) => (
          <Link key={c.id} href={`/explore/trending?circuit=${c.id}`} title={c.stops.join(" → ")}><i style={{ background: c.colour }} /> {c.label}</Link>
        ))}
      </div>
    </div>
  );
}
