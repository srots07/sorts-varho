import type { Tab } from "@vahro/core/data/tripView";
import { ICONS } from "@vahro/core/data/icons";
import { TRANSPORT } from "@vahro/core/data/tripView";
import type { MenuItem, NavItem } from "./Header";

const GREEN = "#0a6b45", BLUE = "#1565c0", RED = "#a3123a", ORANGE = "#c2560a";
/** The same top menu on every page. `open` shows one part of the trip plan. */
export const navItems = (open: (tab: Tab) => void): NavItem[] => [
  { label: "Home", icon: "M3 11l9-8 9 8v10h-6v-6H9v6H3z", href: "/" },
  { label: "Trip Planner", icon: "M6 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4z M18 9a2 2 0 1 0 0-4 2 2 0 0 0 0 4z M8 17h8a3 3 0 0 0 0-6H8a3 3 0 0 1 0-6h8", run: () => open("Day plan") },
  { label: "Explore India", icon: "M2 20l7-12 4 7 3-4 6 9z", items: [
    { label: "Explore India", href: "/explore", icon: ICONS.compass, colour: GREEN },
    { label: "Trending destinations", href: "/explore/trending", icon: ICONS.trend, colour: ORANGE },
    { label: "States and union territories", href: "/explore#states", icon: ICONS.heritage, colour: RED },
    { label: "India on the map", href: "/explore#map", icon: ICONS.pin, colour: BLUE },
    { label: "Best places by month or state", href: "/#explore", icon: ICONS.calendar, colour: GREEN },
  ] },
  { label: "Transport", icon: "M5 17V6a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v11z M5 11h14 M8 20v-3 M16 20v-3", items: [
    ...TRANSPORT.map(({ tab, ...item }): MenuItem => (tab ? { ...item, run: () => open(tab) } : item)),
  ] },
  { label: "Adventure", icon: "M6 19a3 3 0 1 0 0-6 3 3 0 0 0 0 6z M18 19a3 3 0 1 0 0-6 3 3 0 0 0 0 6z M6 16l4-6h5l3 6", items: [
    { label: "Activities at the destination", run: () => open("Adventure"), icon: ICONS.adventure },
    { label: "Sights to see", run: () => open("Sights"), icon: "M4 8h3l2-3h6l2 3h3v11H4z M12 16a3.200 3.200 0 1 0 0-6.400 3.200 3.200 0 0 0 0 6.400z" },
  ] },
  { label: "Services", icon: "M4 4h6v6H4z M14 4h6v6h-6z M4 14h6v6H4z M14 14h6v6h-6z", items: [
    { label: "Trip budget", note: "Fuel, tolls, hotel, food and tickets for your trip", run: () => open("Budget"), icon: ICONS.rupee, colour: ORANGE },
    { label: "Hotels and food", note: "Stays, restaurants and food stops on the way", run: () => open("Stay & food"), icon: "M3 19V6 M3 15h18v4 M21 15v-3a3 3 0 0 0-3-3h-7v6", colour: BLUE },
    { label: "Travel safety", note: "Rules, hospitals and police on your route", run: () => open("Safety"), icon: ICONS.shield, colour: GREEN },
    { label: "Emergency: call 112", note: "Police, fire and ambulance, all over India", href: "tel:112", icon: "M6 3h3l2 5-2.500 1.500a11 11 0 0 0 6 6L16 13l5 2v3a3 3 0 0 1-3 3A15 15 0 0 1 3 6a3 3 0 0 1 3-3z", colour: RED },
  ] },
];
