/** The only place the website talks to the backend. */
import type { SavedTrip } from "@vahro/core/api";
import type { TripInput } from "@vahro/core/engine/types";
import { supabase } from "./supabase";

// Without a setting, the backend is on the same computer as the website, whatever address that was opened with.
const BASE = process.env.NEXT_PUBLIC_API_URL || (typeof location === "undefined" ? "http://localhost:4000" : `http://${location.hostname}:4000`);

/** Planning calls only read data, so they are safe to repeat when the backend is just restarting. */
export async function post(path: string, body: unknown) {
  for (let wait = 700; ; wait *= 2) {
    try {
      return await fetch(BASE + path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    } catch (e) {
      if (wait > 3000) throw e;
      await new Promise((next) => setTimeout(next, wait));
    }
  }
}

async function withLogin(path: string, init: RequestInit = {}) {
  const token = (await supabase?.auth.getSession())?.data.session?.access_token;
  const res = await fetch(BASE + path, { ...init, headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` } });
  const body = await res.json();
  if (!res.ok) throw new Error(body.error);
  return body;
}

export const listTrips = (): Promise<SavedTrip[]> => withLogin("/api/trips");
export const saveTrip = (input: TripInput) => withLogin("/api/trips", { method: "POST", body: JSON.stringify(input) });
export const deleteTrip = (id: string) => withLogin(`/api/trips/${id}`, { method: "DELETE" });
