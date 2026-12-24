import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const REMEMBER = "vahro.remember";

export const supabaseConfig = url && key ? { url, key } : null;

/** "Remember me": keep the session after the browser closes (localStorage) or only until then. */
export function setRemember(on: boolean) {
  localStorage.setItem(REMEMBER, on ? "1" : "0");
}

const storage = {
  getItem: (k: string) => (typeof window === "undefined" ? null : localStorage.getItem(k) ?? sessionStorage.getItem(k)),
  setItem: (k: string, v: string) => {
    const keep = localStorage.getItem(REMEMBER) !== "0";
    (keep ? sessionStorage : localStorage).removeItem(k);
    (keep ? localStorage : sessionStorage).setItem(k, v);
  },
  removeItem: (k: string) => {
    localStorage.removeItem(k);
    sessionStorage.removeItem(k);
  },
};

/** null until the Supabase keys are set; the planner still works without an account. */
export const supabase = supabaseConfig ? createClient(supabaseConfig.url, supabaseConfig.key, { auth: { storage } }) : null;
