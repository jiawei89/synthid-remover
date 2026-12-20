import type { SiteConfig } from "@/lib/content";
import { uiStringsFor } from "@/lib/ui-strings";
import { AccountArea } from "@/components/AccountArea";
import { SiteEvents } from "@/components/SiteEvents";
import HeaderNav from "./HeaderNav";

/** The site's top bar: brand, the nav row (config.nav), the account area.
 *  No hairline: the page ground carries the header, spacing does the rest. */
export function SiteHeader({ config }: { config: SiteConfig }) {
  const t = uiStringsFor(config.language ?? "en");
  return (
    <>
      <a className="sr-skip" href="#main">{t.skipToContent}</a>
      <header className="sr-header">
        <div className="sr-header-row">
          <a className="sr-brand" href="/" aria-label={config.brandName}>
            <img src={config.brandLogo || "/brand/logo.svg"} alt="" width={28} height={28} />
            <span>{config.brandName}</span>
          </a>
          <HeaderNav
            links={config.nav.map((item) => ({ label: item.label, href: item.href }))}
            menuLabel={t.menu}
            closeLabel={t.closeMenu}
            skipLabel={t.skipToContent}
          >
            <AccountArea layout="list" />
          </HeaderNav>
          <div className="sr-header-account">
            <AccountArea />
          </div>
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
