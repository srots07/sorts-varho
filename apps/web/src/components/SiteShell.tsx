import { COPY } from "@vahro/core/data/loginContent";
import { MAP_CREDIT } from "@vahro/core/data/mapCredit";
import { PHOTO_CREDITS } from "@vahro/core/data/photoCredits";
import Link from "next/link";
import { Skyline } from "./login/marks";

export const Footer = () => (
  <footer>
    <Skyline className="skyline" />
    <p>Map data © OpenStreetMap contributors (ODbL) · Towns: GeoNames (CC BY 4.0) · Routing: OSRM · Weather: Open-Meteo · Estimates only; confirm rules and prices before you travel.</p>
    <p><Link href="/explore">Explore India</Link> · <Link href="/explore#guides">Destination guides</Link> · <Link href="/trip">Trip planner</Link> · <Link href="/privacy">Privacy</Link> · <Link href="/terms">Terms of use</Link></p>
    <details>
      <summary>Photo credits</summary>
      <p>{[...PHOTO_CREDITS, MAP_CREDIT].map((c) => <a key={c.url} href={c.url} target="_blank" rel="noreferrer">{c.text}; </a>)}</p>
    </details>
  </footer>
);

/* eslint-disable @next/next/no-img-element */
/** Header and footer shared by every page except login, in the login page's style. */
export default function SiteShell({ actions, title, children }: { actions?: React.ReactNode; title: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="site">
      <header className="hero">
        <div className="shot" aria-hidden="true" />
        <div className="topbar">
          <Link href="/" className="brand">
            <img src="/logo.webp" alt="" />
            <span>
              <img src="/wordmark.webp" alt="SORTS VAHRO" />
              <small>{COPY.tagline}</small>
            </span>
          </Link>
          <div className="actions">{actions}</div>
        </div>
        <h1>{title}</h1>
      </header>
      <main>{children}</main>
      <Footer />
    </div>
  );
}

/** The orange underlined word from the login headline. */
export const Accent = ({ children }: { children: React.ReactNode }) => (
  <em>{children}
    <svg viewBox="0 0 200 24" preserveAspectRatio="none" aria-hidden="true"><path d="M4 18C55 6 130 3 196 9" /></svg>
  </em>
);
