"use client";
import { useEffect, useState } from "react";

export type Lang = "en" | "hi";

export const DICT: Record<Lang, Record<string, string>> = {
  en: {
    routeReadiness: "Route Readiness",
    checklist: "Pre-Trip Checklist & Personal Notes",
    planB: "Plan B: Rain / Alert Backup",
    budgetEstimates: "Estimates only — no hidden booking fees. Verify prices before booking.",
  },
  hi: {
    routeReadiness: "रूट तैयारी स्कोर",
    checklist: "यात्रा चेकलिस्ट और नोट्स",
    planB: "प्लान B: बारिश / अलर्ट बैकअप",
    budgetEstimates: "केवल अनुमान — कोई छिपा हुआ शुल्क नहीं। बुकिंग से पहले कीमतें जांचें।",
  },
};

export function useLang(): [Lang, (l: Lang) => void] {
  const [lang, setLang] = useState<Lang>("en");
  useEffect(() => {
    try {
      const saved = localStorage.getItem("vahro:lang");
      if (saved === "hi" || saved === "en") setLang(saved);
    } catch { /* ignore */ }
  }, []);
  const update = (next: Lang) => {
    setLang(next);
    try { localStorage.setItem("vahro:lang", next); } catch { /* ignore */ }
  };
  return [lang, update];
}
