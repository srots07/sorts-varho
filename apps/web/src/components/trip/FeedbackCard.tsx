"use client";
import { useState } from "react";
import { post } from "@/lib/api";

export default function FeedbackCard({ routeSummary }: { routeSummary: string }) {
  const [rating, setRating] = useState(0);
  const [note, setNote] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rating || busy) return;
    setBusy(true);
    setError("");
    try {
      const res = await post("/api/feedback/plan", { rating, note, route_summary: routeSummary });
      if (!res.ok) {
        const b = (await res.json().catch(() => null)) as { error?: string } | null;
        setError(b?.error ?? "Could not send feedback.");
        return;
      }
      setSent(true);
    } catch {
      setError("Could not send feedback.");
    } finally {
      setBusy(false);
    }
  };

  if (sent) {
    return <p className="note ok">Thanks for your feedback!</p>;
  }

  return (
    <form onSubmit={submit} style={{ marginTop: "1rem", padding: "0.75rem", border: "1px solid var(--line)", borderRadius: 12 }}>
      <p style={{ margin: "0 0 0.4rem", fontWeight: 600 }}>Was this plan helpful?</p>
      <div style={{ display: "flex", gap: "0.35rem", marginBottom: "0.5rem" }} role="group" aria-label="Rate this plan">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            aria-pressed={rating === n}
            onClick={() => setRating(n)}
            style={{ padding: "0.3rem 0.55rem", background: rating >= n ? "var(--brand)" : undefined, color: rating >= n ? "#fff" : undefined }}
          >
            ★ {n}
          </button>
        ))}
      </div>
      <input
        type="text"
        maxLength={500}
        placeholder="Optional note (what worked or what was off?)"
        value={note}
        onChange={(e) => setNote(e.target.value)}
        style={{ marginBottom: "0.5rem" }}
      />
      {error && <p className="note bad">{error}</p>}
      <button type="submit" disabled={!rating || busy}>
        {busy ? "Sending..." : "Submit feedback"}
      </button>
    </form>
  );
}
