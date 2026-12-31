"use client";
import { COPY, FIELD_ICONS } from "@vahro/core/data/loginContent";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useLang } from "@/lib/i18n";
import { Icon } from "../login/marks";

export interface MenuItem { label: string; note?: string; icon?: string; colour?: string; run?: () => void; href?: string }
export interface NavItem { label: string; icon: string; items?: MenuItem[]; run?: () => void; href?: string }

const DOWN = "M7 10l5 5 5-5";

function Menu({ items, close }: { items: MenuItem[]; close: () => void }) {
  const face = (m: MenuItem) => (
    <>
      {m.icon && <i style={{ color: m.colour }}><Icon path={m.icon} size={m.note ? 30 : 22} /></i>}
      <span>{m.label}{m.note && <small>{m.note}</small>}</span>
      <Icon path="M9 5l7 7-7 7" size={16} />
    </>
  );
  return (
    <ul className={items.some((m) => m.note) ? "rich" : undefined}>
      {items.map((m) => (
        <li key={m.label}>
          {m.href
            ? <a href={m.href} target={m.href.startsWith("http") ? "_blank" : undefined} rel="noreferrer" onClick={close}>{face(m)}</a>
            : <button type="button" onClick={() => { close(); m.run?.(); }}>{face(m)}</button>}
        </li>
      ))}
    </ul>
  );
}

/* eslint-disable @next/next/no-img-element */
export default function Header({ nav, current, name, alerts, onSearch, onAlerts, onSignOut }: {
  nav: NavItem[]; current: string; name?: string; alerts: boolean; onSearch: () => void; onAlerts: () => void; onSignOut: () => void;
}) {
  const [open, setOpen] = useState("");
  const [lang, setLang] = useLang();
  const toggle = (label: string) => setOpen((o) => (o === label ? "" : label));
  const close = () => setOpen("");
  const bar = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!open) return;
    const outside = (e: PointerEvent) => { if (!bar.current?.contains(e.target as Node)) setOpen(""); };
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [open]);

  return (
    <header className="topnav" onKeyDown={(e) => e.key === "Escape" && close()} ref={bar}
      // Only a mouse leaves the menu; a finger is lifted after every tap, before the tap counts.
      onPointerLeave={(e) => e.pointerType === "mouse" && close()}>
      <Link href="/" className="brand">
        <img src="/logo.webp" alt="" />
        <span>
          <img src="/wordmark.webp" alt="SORTS VAHRO" />
          <small>{COPY.tagline}</small>
        </span>
      </Link>
      <nav aria-label="Main">
        {nav.map((n) => (
          <div key={n.label} className="menu">
            {n.href ? <Link href={n.href} className={n.label === current ? "current" : ""}><Icon path={n.icon} /> {n.label}</Link> : <button type="button" className={n.label === current ? "current" : ""} aria-expanded={n.items ? open === n.label : undefined}
              onClick={() => (n.items ? toggle(n.label) : (close(), n.run?.()))}>
              <Icon path={n.icon} /> {n.label} {n.items && <Icon path={DOWN} size={14} />}
            </button>}
            {n.items && open === n.label && <Menu items={n.items} close={close} />}
          </div>
        ))}
      </nav>
      <div className="tools">
        <button
          type="button"
          className="tool"
          aria-label="Toggle language"
          onClick={() => setLang(lang === "en" ? "hi" : "en")}
          style={{ fontSize: "0.78rem", fontWeight: 700, padding: "0.25rem 0.5rem" }}
        >
          {lang === "en" ? "EN | हि" : "हि | EN"}
        </button>
        <button type="button" className="tool" aria-label="Search a destination" onClick={onSearch}><Icon path="M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14z M20 20l-4-4" /></button>
        <button type="button" className="tool" aria-label="Travel alerts" onClick={onAlerts}>
          <Icon path="M6 17V11a6 6 0 0 1 12 0v6l1.5 2h-15z M10 21h4" />{alerts && <i />}
        </button>
        {name ? (
          <div className="menu">
            <button type="button" aria-expanded={open === "me"} onClick={() => toggle("me")}>
              <b className="avatar">{name[0].toUpperCase()}</b> <span className="who">Hi, {name}</span> <Icon path={DOWN} size={14} />
            </button>
            {open === "me" && <Menu items={[{ label: "Sign out", run: onSignOut }]} close={close} />}
          </div>
        ) : (
          <Link className="login" href="/login"><Icon path={FIELD_ICONS.lock} size={16} /> Login</Link>
        )}
      </div>
    </header>
  );
}
