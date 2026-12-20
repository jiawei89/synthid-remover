"use client";

// The site's chrome: the top bar (brand, the nav row with aria-current on the
// current path, the phone menu) and the footer (the config's link groups on a
// ground one step darker, then the note and the year line). This site launches
// free first (owner-accounts.md): no sign-in control anywhere, so the account
// area stays out until the owner connects sign-in.

import type { SiteConfig } from "@/lib/content";
import { uiStringsFor } from "@/lib/ui-strings";
import { SiteEvents } from "@/components/SiteEvents";
import HeaderNav from "./HeaderNav";
import { usePathname } from "next/navigation";

function normalizePath(p: string): string {
  return p.length > 1 ? p.replace(/\/+$/, "") || "/" : p;
}

/** The site's top bar: brand, the nav row (config.nav) carrying aria-current on
 *  the current path, the phone menu button and drawer. A caller that already
 *  knows the path may pass currentPath; usePathname is the default, so
 *  aria-current never depends on each page passing it. */
export function SiteHeader({ config, currentPath }: { config: SiteConfig; currentPath?: string }) {
  const t = uiStringsFor(config.language ?? "en");
  const pathname = usePathname() ?? "/";
  const here = normalizePath(currentPath ?? pathname);
  const nav = config.nav.map((item) => ({
    href: item.href,
    label: item.label,
    current: normalizePath(item.href) === here,
  }));
  return (
    <>
      <a className="sr-skip" href="#main">{t.skipToContent}</a>
      <header className="sr-header">
        <div className="sr-header-row">
          <a className="sr-brand" href="/" aria-label={config.brandName}>
            <img src={config.brandLogo || "/brand/logo.svg"} alt="" width={28} height={28} />
            <span>{config.brandName}</span>
          </a>
          <nav className="sr-header-links" aria-label="Main">
            {nav.map((l) => (
              <a key={l.href} href={l.href} aria-current={l.current ? "page" : undefined}>
                {l.label}
              </a>
            ))}
          </nav>
          <HeaderNav links={nav} menuLabel={t.menu} closeLabel={t.closeMenu} />
        </div>
      </header>
      <SiteEvents />
    </>
  );
}

/** The site's footer: the config's link groups on a ground one step darker
 *  than the page, then the footer note and the year line. */
export function SiteFooter({ config }: { config: SiteConfig }) {
  return (
    <footer className="sr-footer">
      <div className="sr-footer-row">
        {(config.footerGroups ?? []).map((group) => (
          <nav key={group.title} className="sr-footer-col" aria-label={group.title}>
            <strong>{group.title}</strong>
            {group.links.map((link) => (
              <a key={link.href} href={link.href}>{link.label}</a>
            ))}
          </nav>
        ))}
      </div>
      <div className="sr-footer-note">
        <p>{config.footerNote}</p>
        <p className="sr-footer-copy">© {new Date().getFullYear()} {config.brandName}</p>
      </div>
    </footer>
  );
}
