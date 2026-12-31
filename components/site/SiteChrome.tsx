"use client";

// The site's chrome: the top bar (brand, the nav row with aria-current on the
// current path, the account area at the right end, the phone menu) and the
// footer (the config's link groups on a ground one step darker, then the note
// and the year line). Google sign-in is connected, so the account area renders
// the Sign in control (data-shipsite-google-login) signed out and the account
// menu signed in; the phone drawer carries it as a list row under the links.

import type { SiteConfig } from "@/lib/content";
import { uiStringsFor } from "@/lib/ui-strings";
import { AccountArea } from "@/components/AccountArea";
import { SiteEvents } from "@/components/SiteEvents";
import HeaderNav from "./HeaderNav";
import { usePathname } from "next/navigation";

function normalizePath(p: string): string {
  return p.length > 1 ? p.replace(/\/+$/, "") || "/" : p;
}

/** The site's top bar: brand, the nav row (config.nav) carrying aria-current on
 *  the current path, the account area at the right end and the phone menu
 *  button and drawer. A caller that already knows the path may pass
 *  currentPath; usePathname is the default, so aria-current never depends on
 *  each page passing it. */

const PLAN_NAMES: Record<string, string> = {
  free: "Free",
  "pro-monthly": "Pro",
  "pro-annual": "Pro",
  "studio-monthly": "Studio",
  "studio-annual": "Studio",
  "batch-pass": "Batch Pass",
};

export function SiteHeader({ config, currentPath }: { config: SiteConfig; currentPath?: string }) {
  const t = uiStringsFor(config.language ?? "en");
  const pathname = usePathname() ?? "/";
  const here = normalizePath(currentPath ?? pathname);
  const nav = config.nav.map((item) => ({
    href: item.href,
    label: item.label,
    current: normalizePath(item.href) === here,
  }));
  const planNameFor = (planId: string) => PLAN_NAMES[planId] ?? (planId === "free" ? "Free" : planId);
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
          <AccountArea planName={planNameFor} pricingHref="/pricing/" />
          <HeaderNav links={nav} menuLabel={t.menu} closeLabel={t.closeMenu} account={<AccountArea layout="list" planName={planNameFor} pricingHref="/pricing/" />} />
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
