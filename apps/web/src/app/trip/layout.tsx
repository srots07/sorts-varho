import { seo } from "@/lib/seo";

export const metadata = seo("Trip Planner: Routes, Day Plan and Budget",
  "Enter where you start and where you want to go in India. Get routes, a day-by-day plan, fuel or ticket costs, stays, food stops and safety rules.", "/trip");

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
