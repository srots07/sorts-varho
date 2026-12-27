import type { Metadata } from "next";

const NAME = "SORTS VAHRO";

/** Title, description, own address and link preview of one page. `path` starts with "/". */
export function seo(title: string, description: string, path: string, image = "/brand-full.png"): Metadata {
  const full = title.includes(NAME) ? title : `${title} | ${NAME}`;
  return {
    title: full, description,
    alternates: { canonical: path },
    openGraph: { siteName: NAME, type: "website", locale: "en_IN", title: full, description, url: path, images: [image] },
    twitter: { card: "summary_large_image", title: full, description, images: [image] },
  };
}

/** Facts about a page in the form search engines read. "<" is escaped so that no text can end the script. */
export const jsonLd = (data: object) => ({ __html: JSON.stringify({ "@context": "https://schema.org", ...data }).replace(/</g, "\\u003c") });
