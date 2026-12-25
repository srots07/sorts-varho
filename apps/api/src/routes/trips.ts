/**
 * Saved trips. The user's own login token is passed on to Supabase, so row level
 * security decides what they can see. No service role key is used here.
 */
import { KEEP_MONTHS } from "@vahro/core/auth";
import { placeName } from "@vahro/core/data/myPlace";
import { parseInput } from "@vahro/core/validate";

const reply = (body: unknown, status = 200) => Response.json(body, { status });

async function signedIn(req: Request) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/, "");
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return { error: reply({ error: "Accounts are not set up on the server yet." }, 503) };
  const token = req.headers.get("authorization");
  if (!token?.startsWith("Bearer ")) return { error: reply({ error: "Please sign in." }, 401) };
  const headers = { apikey: key, Authorization: token, "Content-Type": "application/json" };
  const res = await fetch(`${url}/auth/v1/user`, { headers });
  if (!res.ok) return { error: reply({ error: "Your session has ended. Sign in again." }, 401) };
  const user = (await res.json()) as { id: string };
  return { user, headers, table: `${url}/rest/v1/trips` };
}

const failed = async (res: Response) => {
  console.error("Supabase:", res.status, await res.text());
  return reply({ error: "Could not reach your saved trips." }, 502);
};

export async function listTrips(req: Request) {
  const s = await signedIn(req);
  if (s.error) return s.error;
  // Old plans are deleted at night; this hides one that is due today.
  const oldest = new Date();
  oldest.setMonth(oldest.getMonth() - KEEP_MONTHS);
  const res = await fetch(`${s.table}?select=id,input,created_at&created_at=gte.${oldest.toISOString()}&order=created_at.desc&limit=50`, { headers: s.headers });
  return res.ok ? reply(await res.json()) : failed(res);
}

export async function saveTrip(req: Request) {
  const s = await signedIn(req);
  if (s.error) return s.error;
  let input;
  try {
    input = parseInput(await req.json().catch(() => null));
  } catch (e) {
    return reply({ error: e instanceof Error ? e.message : "Bad request" }, 400);
  }
  // The name of an area is kept, never the position of the visitor.
  input = { ...input, from: placeName(input.from), to: placeName(input.to) };
  // The same trip planned again takes the place of the earlier one.
  const res = await fetch(`${s.table}?on_conflict=user_id,from_place,to_place,travel_date`, {
    method: "POST", headers: { ...s.headers, Prefer: "resolution=merge-duplicates,return=minimal" }, body: JSON.stringify({ user_id: s.user.id, input }),
  });
  return res.ok ? reply({ ok: true }, 201) : failed(res);
}

export async function deleteTrip(req: Request, id: string) {
  const s = await signedIn(req);
  if (s.error) return s.error;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return reply({ error: "Unknown trip." }, 400);
  const res = await fetch(`${s.table}?id=eq.${id}`, { method: "DELETE", headers: s.headers });
  return res.ok ? reply({ ok: true }) : failed(res);
}
