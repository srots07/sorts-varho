import type { MetadataRoute } from "next";
import { GUIDES } from "@vahro/core/data/explore";
import { POPULAR_ROUTES } from "@vahro/core/data/popularRoutes";
import { bigPhotoFile } from "@vahro/core/data/photoCredits";
import { guideHref } from "@/lib/guide";
import { SITE_URL } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    ...["/", "/trip", "/explore", "/explore/trending", "/privacy", "/terms"].map((path) => ({ url: SITE_URL + path })),
    ...GUIDES.map((g) => ({ url: SITE_URL + guideHref(g.name), images: [`${SITE_URL}/${bigPhotoFile(g.name)}`] })),
    ...POPULAR_ROUTES.map((r) => ({ url: `${SITE_URL}/route/${r.slug}` })),
  ];
}
