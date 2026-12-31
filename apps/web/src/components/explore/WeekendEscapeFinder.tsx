"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { DESTINATIONS } from "@vahro/core/data/destinations";

const ORIGINS: Array<{ name: string; lat: number; lng: number }> = [
  { name: "Hyderabad", lat: 17.385, lng: 78.4867 },
  { name: "Bengaluru", lat: 12.9716, lng: 77.5946 },
  { name: "Chennai", lat: 13.0827, lng: 80.2707 },
  { name: "Mumbai", lat: 19.076, lng: 72.8777 },
  { name: "Pune", lat: 18.5204, lng: 73.8567 },
  { name: "Delhi", lat: 28.6139, lng: 77.209 },
  { name: "Kolkata", lat: 22.5726, lng: 88.3639 },
  { name: "Ahmedabad", lat: 23.0225, lng: 72.5714 },
];

function approxKm(lat1: number, lng1: number, lat2: number, lng2: number) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)) * 1.25);
}

export default function WeekendEscapeFinder() {
  const [origin, setOrigin] = useState(ORIGINS[0].name);
  const [maxHours, setMaxHours] = useState(8);

  const matches = useMemo(() => {
    const o = ORIGINS.find((c) => c.name === origin) ?? ORIGINS[0];
    return DESTINATIONS
      .map((d) => {
        const km = approxKm(o.lat, o.lng, d.lat, d.lng);
        const hours = Math.max(1, Math.round((km / 50) * 10) / 10);
        return { name: d.name, state: d.state, km, hours };
      })
      .filter((d) => d.hours <= maxHours && d.km > 20)
      .sort((a, b) => a.km - b.km)
      .slice(0, 6);
  }, [origin, maxHours]);

  return (
    <section style={{ margin: "1.5rem 0", padding: "1rem", border: "1px solid var(--line)", borderRadius: 16, background: "#fff" }}>
      <h2 style={{ marginTop: 0 }}>Weekend Escape Finder</h2>
      <div style={{ display: "flex", flexWrap: "wrap", gap: "0.75rem", marginBottom: "1rem" }}>
        <label>
          From city
          <select value={origin} onChange={(e) => setOrigin(e.target.value)}>
            {ORIGINS.map((c) => <option key={c.name} value={c.name}>{c.name}</option>)}
          </select>
        </label>
        <label>
          Max drive time
          <select value={maxHours} onChange={(e) => setMaxHours(Number(e.target.value))}>
            <option value={4}>Up to 4 hrs</option>
            <option value={8}>Up to 8 hrs</option>
            <option value={12}>Up to 12 hrs</option>
          </select>
        </label>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: "0.75rem" }}>
        {matches.map((m) => (
          <div key={m.name} style={{ border: "1px solid var(--line)", borderRadius: 12, padding: "0.75rem" }}>
            <b>{m.name}</b> <small className="muted">({m.state})</small>
            <p className="muted" style={{ margin: "0.25rem 0 0.5rem" }}>~{m.km} km • ~{m.hours} hrs</p>
            <Link href={`/?from=${encodeURIComponent(origin)}&to=${encodeURIComponent(m.name)}`}>Plan this trip →</Link>
          </div>
        ))}
      </div>
    </section>
  );
}
