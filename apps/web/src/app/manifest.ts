import type { MetadataRoute } from "next";

/** Lets Edge and Chrome install the website as an app with its own window on Windows, Mac and Android. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "SORTS VAHRO",
    short_name: "SORTS VAHRO",
    description: "Plan a complete trip anywhere in India: route, budget, stays, food, fuel, sights and safety.",
    start_url: "/",
    display: "standalone",
    background_color: "#f3f6f7",
    theme_color: "#0b4a3c",
    lang: "en-IN",
    categories: ["travel"],
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/logo.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-maskable.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Plan a trip", url: "/trip" },
      { name: "Explore India", url: "/explore" },
      { name: "Trending destinations", url: "/explore/trending" },
    ],
  };
}
