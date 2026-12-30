const reply = (body: unknown, status = 200) => Response.json(body, { status });

async function insertRow(table: string, row: Record<string, unknown>) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/, "");
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return reply({ error: "Feedback is not set up on the server yet." }, 503);

  const res = await fetch(`${url}/rest/v1/${table}`, {
    method: "POST",
    headers: { apikey: key, "Content-Type": "application/json", Prefer: "return=minimal" },
    body: JSON.stringify(row),
  });
  if (!res.ok) {
    console.error(`Supabase ${table}:`, res.status, await res.text());
    return reply({ error: "Could not save feedback right now." }, 502);
  }
  return reply({ ok: true }, 201);
}

export async function submitPlanFeedback(req: Request) {
  const body = (await req.json().catch(() => null)) as {
    rating?: unknown;
    note?: unknown;
    route_summary?: unknown;
  } | null;

  const rating = body?.rating;
  if (typeof rating !== "number" || !Number.isInteger(rating) || rating < 1 || rating > 5) {
    return reply({ error: "Rating must be an integer between 1 and 5." }, 400);
  }
  const note = typeof body?.note === "string" ? body.note.trim() : "";
  if (note.length > 500) {
    return reply({ error: "Note must be 500 characters or fewer." }, 400);
  }
  const route_summary = typeof body?.route_summary === "string" ? body.route_summary.trim().slice(0, 200) : "";

  return insertRow("plan_feedback", { rating, note: note || null, route_summary });
}

export async function submitPlaceReport(req: Request) {
  const body = (await req.json().catch(() => null)) as {
    place_name?: unknown;
    destination?: unknown;
    reason?: unknown;
    note?: unknown;
  } | null;

  const place_name = typeof body?.place_name === "string" ? body.place_name.trim() : "";
  if (!place_name) return reply({ error: "place_name is required." }, 400);

  const reason = typeof body?.reason === "string" ? body.reason.trim() : "";
  if (!reason) return reply({ error: "reason is required." }, 400);

  const note = typeof body?.note === "string" ? body.note.trim() : "";
  if (note.length > 500) return reply({ error: "Note must be 500 characters or fewer." }, 400);

  const destination = typeof body?.destination === "string" ? body.destination.trim().slice(0, 120) : "";

  return insertRow("place_reports", { place_name, destination, reason, note: note || null });
}
