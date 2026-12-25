"use client";
import type { User } from "@supabase/supabase-js";
import { useEffect, useState } from "react";
import { supabase } from "./supabase";

/** `ready` is false until the browser has looked for an earlier login. */
export function useLogin() {
  const [state, setState] = useState<{ user: User | null; ready: boolean }>({ user: null, ready: !supabase });
  useEffect(() => {
    if (!supabase) return;
    const { data } = supabase.auth.onAuthStateChange((_event, session) => setState({ user: session?.user ?? null, ready: true }));
    return () => data.subscription.unsubscribe();
  }, []);
  return state;
}
export const useUser = () => useLogin().user;

/** What to call the visitor: the first name, or the part of the email before the @. */
export const firstName = (user: User | null): string | undefined =>
  (typeof user?.user_metadata?.name === "string" && user.user_metadata.name.trim().split(/\s+/)[0]) || user?.email?.split("@")[0];
