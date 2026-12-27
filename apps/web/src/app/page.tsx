import HomePage from "@/components/home/HomePage";
import { jsonLd, seo } from "@/lib/seo";
import { SITE_URL } from "@/lib/site";

export const metadata = seo("India Trip Planner: Route, Budget and Stays | SORTS VAHRO",
  "Plan a trip anywhere in India: road, train, bus, flight and boat routes, day-by-day plan, budget, stays, food, fuel, sights and safety.", "/");

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd({ "@type": "WebSite", name: "SORTS VAHRO", alternateName: "Sorts Vahro", url: `${SITE_URL}/`, inLanguage: "en-IN", publisher: { "@type": "Organization", name: "SORTS VAHRO", url: `${SITE_URL}/`, logo: `${SITE_URL}/logo.png` } })} />
      <HomePage />
    </>
  );
}
