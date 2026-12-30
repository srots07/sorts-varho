"use client";
import { useState } from "react";
import { post } from "@/lib/api";

const REASONS = ["Closed", "Wrong timings", "Wrong fee", "Other"] as const;

export default function ReportPlaceButton({ placeName, destination }: { placeName: string; destination: string }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<string>(REASONS[0]);
  const [note, setNote] = useState("");
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  if (done) return <span className="muted" style={{ fontSize: "0.8rem" }}>Thanks for reporting</span>;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    try {
      const res = await post("/api/feedback/place", { place_name: placeName, destination, reason, note });
      if (res.ok) setDone(true);
    } finally {
      setBusy(false);
    }
  };

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} style={{ fontSize: "0.78rem", padding: "0.2rem 0.45rem" }}>
        Report wrong info
      </button>
    );
  }

  return (
    <form onSubmit={submit} style={{ marginTop: "0.4rem", display: "grid", gap: "0.35rem" }}>
      <select value={reason} onChange={(e) => setReason(e.target.value)} aria-label="Reason">
        {REASONS.map((r) => <option key={r} value={r}>{r}</option>)}
      </select>
      <input type="text" maxLength={500} placeholder="Optional details" value={note} onChange={(e) => setNote(e.target.value)} />
      <div style={{ display: "flex", gap: "0.35rem" }}>
        <button type="submit" disabled={busy}>{busy ? "Sending..." : "Send"}</button>
        <button type="button" onClick={() => setOpen(false)}>Cancel</button>
      </div>
    </form>
  );
}
