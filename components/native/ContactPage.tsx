import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { StackSection, RichBody } from "@/components/site/blocks";
import { uiStringsFor, formatMessage } from "@/lib/ui-strings";
import { pageDateModified } from "@/lib/content";
import ContactForm from "@/components/site/ContactForm";
import type { NativeRouteProps } from "./registry";

// The contact page: the working form is the first thing on the screen —
// what to write about sits beside it; what the site cannot help with sits
// below the grid, so the form is never left beside a screen of empty column.
export default function ContactPage({ content, config }: NativeRouteProps) {
  const t = uiStringsFor(config.language ?? "en");
  const modified = pageDateModified(content.schema);
  const [first, ...rest] = content.sections;
  return (
    <>
      <SiteHeader config={config} />
      <main id="main" className="sr-doc">
        <header className="sr-doc-head">
          <h1 className="sr-doc-h1">{content.h1}</h1>
          {content.heroText ? <div className="sr-doc-lede"><RichBody body={content.heroText} /></div> : null}
          {modified ? (
            <p className="sr-doc-date">
              <time dateTime={modified}>{formatMessage(t.docUpdated, { date: modified })}</time>
            </p>
          ) : null}
        </header>
        <div className="sr-contact-grid">
          <div className="sr-contact-form-panel">
            <h2>{t.contactFormTitle}</h2>
            <ContactForm t={t} id="contact-form" />
          </div>
          <div className="sr-contact-aside">
            {first ? <StackSection section={first} t={t} /> : null}
          </div>
        </div>
        {rest.map((s) => (
          <StackSection key={s.id} section={s} t={t} />
        ))}
      </main>
      <SiteFooter config={config} />
    </>
  );
}
