import { ImageResponse } from "next/og";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function OgImage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  let title = "SORTS VAHRO — India Trip Planner";
  let subtitle = "Route, budget, weather & safety alerts";

  if (UUID.test(token)) {
    const api = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000").replace(/\/$/, "");
    try {
      const res = await fetch(`${api}/api/trips/shared/${token}`, { next: { revalidate: 3600 } });
      if (res.ok) {
        const row = (await res.json()) as { input?: { from?: string; to?: string; days?: number; budget?: number } };
        if (row.input?.from && row.input?.to) {
          title = `${row.input.from} → ${row.input.to}`;
          const days = row.input.days ? `${row.input.days} Days` : "India Trip";
          const budget = row.input.budget ? ` • Est. ₹${row.input.budget.toLocaleString("en-IN")}` : "";
          subtitle = `${days}${budget}`;
        }
      }
    } catch {
      /* fallback to default card */
    }
  }

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px",
          background: "linear-gradient(135deg, #0b4a3c 0%, #101a30 100%)",
          color: "#ffffff",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ fontSize: 28, fontWeight: 700, color: "#ff8a1f" }}>SORTS VAHRO</div>
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div style={{ fontSize: 64, fontWeight: 800, lineHeight: 1.1 }}>{title}</div>
          <div style={{ fontSize: 32, opacity: 0.9 }}>{subtitle}</div>
        </div>
        <div style={{ fontSize: 22, opacity: 0.75 }}>Multi-modal routes • Weather &amp; SACHET alerts • Budget split</div>
      </div>
    ),
    size,
  );
}
