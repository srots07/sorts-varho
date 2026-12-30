"use client";
import { useEffect, useState } from "react";

interface CheckItem {
  id: string;
  label: string;
  done: boolean;
}

export default function TripChecklist({
  storageKey,
  mode,
  hasWeatherRisk,
}: {
  storageKey: string;
  mode: string;
  hasWeatherRisk: boolean;
}) {
  const defaults = (): CheckItem[] => [
    { id: "id", label: "ID proof & bookings", done: false },
    { id: "offline", label: "Offline map saved / Print PDF", done: false },
    ...(mode === "ev" ? [{ id: "ev", label: "EV charger stops & charging cable", done: false }] : []),
    ...(hasWeatherRisk ? [{ id: "rain", label: "Rain gear & emergency kit", done: false }] : []),
  ];

  const [items, setItems] = useState<CheckItem[]>(defaults);
  const [notes, setNotes] = useState("");
  const [draft, setDraft] = useState("");

  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as { items?: CheckItem[]; notes?: string };
        if (Array.isArray(parsed.items) && parsed.items.length) setItems(parsed.items);
        if (typeof parsed.notes === "string") setNotes(parsed.notes);
      }
    } catch {
      /* ignore SSR / storage errors */
    }
  }, [storageKey]);

  const persist = (nextItems: CheckItem[], nextNotes: string) => {
    try {
      localStorage.setItem(storageKey, JSON.stringify({ items: nextItems, notes: nextNotes }));
    } catch {
      /* ignore quota / SSR */
    }
  };

  const toggle = (id: string) => {
    const next = items.map((it) => (it.id === id ? { ...it, done: !it.done } : it));
    setItems(next);
    persist(next, notes);
  };

  const addItem = (e: React.FormEvent) => {
    e.preventDefault();
    const label = draft.trim();
    if (!label) return;
    const next = [...items, { id: String(Date.now()), label, done: false }];
    setItems(next);
    setDraft("");
    persist(next, notes);
  };

  const updateNotes = (val: string) => {
    setNotes(val);
    persist(items, val);
  };

  return (
    <details style={{ marginTop: "0.75rem", padding: "0.65rem", border: "1px solid var(--line)", borderRadius: 12 }}>
      <summary style={{ cursor: "pointer", fontWeight: 600 }}>
        Pre-Trip Checklist &amp; Personal Notes ({items.filter((i) => i.done).length}/{items.length})
      </summary>
      <ul style={{ listStyle: "none", padding: 0, margin: "0.6rem 0", display: "grid", gap: "0.35rem" }}>
        {items.map((it) => (
          <li key={it.id}>
            <label style={{ display: "flex", alignItems: "center", gap: "0.45rem", fontWeight: 400, color: "var(--ink)" }}>
              <input type="checkbox" checked={it.done} onChange={() => toggle(it.id)} style={{ width: "auto" }} />
              <span style={{ textDecoration: it.done ? "line-through" : undefined }}>{it.label}</span>
            </label>
          </li>
        ))}
      </ul>
      <form onSubmit={addItem} style={{ display: "flex", gap: "0.4rem", marginBottom: "0.6rem" }}>
        <input type="text" placeholder="Add checklist item..." value={draft} onChange={(e) => setDraft(e.target.value)} />
        <button type="submit">Add</button>
      </form>
      <label style={{ display: "grid", gap: "0.25rem" }}>
        Personal Notes
        <textarea
          rows={2}
          placeholder="Add hotel confirmation, train PNR, or reminders..."
          value={notes}
          onChange={(e) => updateNotes(e.target.value)}
          style={{ font: "inherit", padding: "0.5rem", borderRadius: 10, border: "1.5px solid var(--line)" }}
        />
      </label>
    </details>
  );
}
