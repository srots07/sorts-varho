"use client";
import type { Poi } from "@vahro/core/api";
import { type EvFilter, filterChargers, NO_FILTER, PLUGS, SPEEDS, unknownText } from "@vahro/core/data/ev";
import { type ReactNode, useState } from "react";

/** EV chargers with connector and speed filters. `children` draws the list. */
export default function Chargers({ all, children }: { all: Poi[]; children: (list: Poi[]) => ReactNode }) {
  const [f, setF] = useState<EvFilter>(NO_FILTER);
  const { list, unknown } = filterChargers(all, f);
  const chip = (label: string, on: boolean, next: EvFilter, title?: string) => (
    <button type="button" className={on ? "chip on" : "chip"} key={label} title={title} aria-pressed={on} onClick={() => setF(next)}>{label} ({filterChargers(all, on ? f : next).list.length})</button>
  );
  return (
    <>
      <h3>EV chargers ({list.length})</h3>
      {all.length > 0 && (
        <>
          <div className="row" style={{ marginBottom: 10 }} role="group" aria-label="Connector">{chip("All connectors", !f.plug, { ...f, plug: null })}{PLUGS.map((p) => chip(p, f.plug === p, { ...f, plug: p }))}</div>
          <div className="row" style={{ marginBottom: 10 }} role="group" aria-label="Charging speed">{chip("Any speed", !f.speed, { ...f, speed: null })}{SPEEDS.map(([s, , text]) => chip(s, f.speed === s, { ...f, speed: s }, text))}</div>
        </>
      )}
      {children(list)}
      {unknown > 0 && <p className="muted" role="status">{unknownText(unknown)}</p>}
    </>
  );
}
