"use client";
import { useEffect, useState } from "react";

const KEY = "vahro.places";

/** Destinations marked with the heart, kept in this browser. */
export function useSaved() {
  const [saved, setSaved] = useState<string[]>([]);
  useEffect(() => {
    try {
      const list = JSON.parse(localStorage.getItem(KEY) ?? "[]");
      if (Array.isArray(list)) setSaved(list.filter((n) => typeof n === "string"));
    } catch { /* ignore bad data */ }
  }, []);
  const toggle = (name: string) => {
    const next = saved.includes(name) ? saved.filter((n) => n !== name) : [...saved, name];
    setSaved(next);
    try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* storage is blocked */ }
  };
  return { saved, toggle };
}
