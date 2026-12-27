import { seo } from "@/lib/seo";

export const metadata = seo("Explore India: Destinations by State, Season and Theme",
  "Find where to go in India: hill stations, beaches, heritage, wildlife and pilgrimage places by state, season and budget, with a guide for each.", "/explore");

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
