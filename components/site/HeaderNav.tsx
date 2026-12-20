"use client";

// The header's interactive half: the desktop link row, the phone menu button
// and its drawer. The server wrapper (SiteChrome.tsx) passes links and words
// in; nothing here imports site config.

import { useEffect, useRef, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";

export type NavLink = { href: string; label: string };

function normalize(p: string): string {
  return p.length > 1 ? p.replace(/\/+$/, "") || "/" : p;
}

export default function HeaderNav({
  links,
  menuLabel,
  closeLabel,
  skipLabel,
  children,
}: {
  links: NavLink[];
  menuLabel: string;
  closeLabel: string;
  skipLabel: string;
  children?: ReactNode;
}) {
  const pathname = usePathname() ?? "/";
  const [open, setOpen] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const here = normalize(pathname);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  const current = (href: string) => (normalize(href) === here ? "page" : undefined);

  return (
    <>
      <nav className="sr-header-links" aria-label="Main">
        {links.map((l) => (
          <a key={l.href} href={l.href} aria-current={current(l.href) ?? undefined}>
            {l.label}
          </a>
        ))}
      </nav>
      <div className="sr-header-end">
        {children}
        <button
          ref={btnRef}
          className="sr-menu-btn"
          type="button"
          aria-label={menuLabel}
          aria-expanded={open}
          aria-haspopup="true"
          onClick={() => setOpen(true)}
        >
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <path d="M4 7h16M4 12h16M4 17h16" />
          </svg>
        </button>
      </div>
      {open ? (
        <div className="sr-drawer-backdrop" onClick={() => setOpen(false)}>
          <div
            className="sr-drawer"
            role="dialog"
            aria-modal="true"
            aria-label={menuLabel}
            ref={panelRef}
            onClick={(e) => e.stopPropagation()}
          >
            <button className="sr-drawer-close" type="button" onClick={() => setOpen(false)}>
              {closeLabel}
            </button>
            <nav className="sr-drawer-links" aria-label="Main">
              {links.map((l) => (
                <a key={l.href} href={l.href} aria-current={current(l.href) ?? undefined} onClick={() => setOpen(false)}>
                  {l.label}
                </a>
              ))}
            </nav>
            <div className="sr-drawer-account">
              {children}
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
