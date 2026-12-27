"use client";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { tripUrl } from "@/lib/trip";
import { DEFAULTS, nextWeek } from "@vahro/core/data/tripForm";
import { firstName, useUser } from "@/lib/useUser";
import Header from "../home/Header";
import home from "../home/home.module.css";
import { navItems } from "../home/nav";
import { Footer } from "../SiteShell";
import styles from "./explore.module.css";

/** Menu, page and footer shared by the Explore pages. */
export default function Shell({ dark, onSearch, children }: { dark?: boolean; /** without it the search opens the list of places */ onSearch?: () => void; children: React.ReactNode }) {
  const router = useRouter();
  const user = useUser();
  const openTrip = (tab: Parameters<typeof tripUrl>[1]) => router.push(tripUrl({ ...DEFAULTS, startDate: nextWeek() }, tab));
  return (
    <div className={`site ${home.home} ${styles.page} ${dark ? styles.dark : ""}`}>
      <Header nav={navItems(openTrip)} current="Explore India" name={firstName(user)} onSignOut={() => supabase?.auth.signOut()}
        alerts={false} onSearch={onSearch ?? (() => router.push("/explore/trending"))} onAlerts={() => router.push("/#alerts")} />
      {children}
      <Footer />
    </div>
  );
}
