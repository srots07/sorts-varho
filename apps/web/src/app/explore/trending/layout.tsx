import { seo } from "@/lib/seo";

export const metadata = seo("Best Places to Visit in India by Month and Budget",
  "Compare places to visit in India by month, state, budget, days and travel style, with today's weather and a cost estimate for each.", "/explore/trending");

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
