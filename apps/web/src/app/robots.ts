import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

/** Planned trips have endless addresses and each one costs a plan, so only the planner itself is read. Login pages say "noindex" themselves. */
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/", disallow: ["/trip?"] }, sitemap: `${SITE_URL}/sitemap.xml` };
}
