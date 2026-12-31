"use client";
import { useEffect, useState } from "react";

interface WatchItem {
  id: string;
  ref: string;
  kind: "PNR" | "Flight" | "Other";
  status: "Confirmed" | "Waitlisted" | "Delayed" | "Cancelled — Refund Pending";
}

const STATUSES: WatchItem["status"][] = [
  "Confirmed",
  "Waitlisted",
  "Delayed",
  "Cancelled — Refund Pending",
];

export default function LiveWatch({ storageKey, routeScore }: { storageKey: string; routeScore: number }) {
  const [items, setItems] = useState<WatchItem[]>([]);
  const [input, setInput] = useState("");
  const [notifyOn, setNotifyOn] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as WatchItem[];
        if (Array.isArray(parsed)) setItems(parsed);
      }
    } catch { /* ignore */ }
  }, [storageKey]);

  const persist = (next: WatchItem[]) => {
    setItems(next);
    try { localStorage.setItem(storageKey, JSON.stringify(next)); } catch { /* ignore */ }
  };

  const add = (e: React.FormEvent) => {
    e.preventDefault();
    const raw = input.trim();
    if (!raw) return;
    const isPnr = /^\d{10}$/.test(raw);
    const isFlight = /^[A-Z0-9]{2}\s?\d{3,4}$/i.test(raw);
    const kind: WatchItem["kind"] = isPnr ? "PNR" : isFlight ? "Flight" : "Other";
    persist([...items, { id: String(Date.now()), ref: raw.toUpperCase(), kind, status: "Confirmed" }]);
    setInput("");
  };

  const updateStatus = (id: string, status: WatchItem["status"]) => {
    persist(items.map((it) => (it.id === id ? { ...it, status } : it)));
  };

  const toggleAlerts = async () => {
    if (typeof Notification === "undefined") return;
    if (!notifyOn) {
      const perm = await Notification.requestPermission();
      if (perm === "granted") {
        setNotifyOn(true);
        if (routeScore < 60) {
          new Notification("SORTS VAHRO Route Alert", {
            body: `Route Readiness is ${routeScore}/100. Check weather & SACHET alerts before departing.`,
          });
        }
      }
    } else {
      setNotifyOn(false);
    }
  };

  const statusUrl = (it: WatchItem) =>
    it.kind === "PNR"
      ? "https://www.indianrail.gov.in/enquiry/PNR/PnrEnquiry.html"
      : it.kind === "Flight"
      ? `https://www.google.com/search?q=${encodeURIComponent(`${it.ref} flight status`)}`
      : "https://www.irctc.co.in/";

  return (
    <details style={{ marginTop: "0.75rem", padding: "0.65rem", border: "1px solid var(--line)", borderRadius: 12 }}>
      <summary style={{ cursor: "pointer", fontWeight: 600 }}>
        Live Trip Watch ({items.length})
      </summary>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", margin: "0.5rem 0" }}>
        <small className="muted">Track PNR, flight, or hotel IDs &amp; refund status</small>
        <button type="button" onClick={toggleAlerts} style={{ fontSize: "0.78rem", padding: "0.2rem 0.5rem" }}>
          {notifyOn ? "Alerts: On" : "Enable Alerts"}
        </button>
      </div>
      <form onSubmit={add} style={{ display: "flex", gap: "0.4rem", marginBottom: "0.5rem" }}>
        <input type="text" placeholder="10-digit PNR or flight (e.g. 6E 204)" value={input} onChange={(e) => setInput(e.target.value)} />
        <button type="submit">Watch</button>
      </form>
      {items.length > 0 && (
        <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "grid", gap: "0.4rem" }}>
          {items.map((it) => (
            <li key={it.id} style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: "0.35rem", fontSize: "0.85rem" }}>
              <span>
                <b>{it.ref}</b> ({it.kind}) ·{" "}
                <a href={statusUrl(it)} target="_blank" rel="noopener noreferrer">Check Live Status</a>
              </span>
              <select value={it.status} onChange={(e) => updateStatus(it.id, e.target.value as WatchItem["status"])} aria-label={`Status for ${it.ref}`}>
                {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </li>
          ))}
        </ul>
      )}
    </details>
  );
}
