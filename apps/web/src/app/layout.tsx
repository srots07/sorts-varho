import type { Metadata, Viewport } from "next";
import "maplibre-gl/dist/maplibre-gl.css";
import { SITE_URL } from "@/lib/site";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "SORTS VAHRO – Explore Everywhere. Travel Smarter.",
  description: "Plan a complete trip anywhere in India: route, budget, stays, food, fuel, sights and safety.",
  // From Google Search Console, to prove that the site is yours.
  verification: { google: process.env.GOOGLE_SITE_VERIFICATION || undefined },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#0b4a3c" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN">
      <head>
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Montserrat:ital,wght@0,400;0,500;0,600;0,700;0,800;1,800&display=swap" />
      </head>
      <body>{children}</body>
    </html>
  );
}
