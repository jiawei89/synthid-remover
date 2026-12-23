"use client";

// The header's phone half: the menu button and its drawer. The desktop link row
// lives in SiteChrome (it owns aria-current against the current path); the
// links arrive here already annotated with `current`, so the drawer marks the
// page it is on too. Nothing here imports site config.

import { useEffect, useRef, useState } from "react";

export type NavLink = { href: string; label: string; current?: boolean };

export default function HeaderNav({
  links,
  menuLabel,
  closeLabel,
  account,
}: {
  links: NavLink[];
  menuLabel: string;
  closeLabel: string;
  /** The account area's list form, shown in the drawer under the links. */
  account?: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);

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

  return (
    <>
      <div className="sr-header-end">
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
                <a key={l.href} href={l.href} aria-current={l.current ? "page" : undefined} onClick={() => setOpen(false)}>
                  {l.label}
                </a>
              ))}
            </nav>
            {account ? <div className="sr-drawer-account">{account}</div> : null}
          </div>
        </div>
      ) : null}
    </>
  );
}
