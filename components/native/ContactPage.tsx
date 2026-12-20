import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { StackSection, RichBody } from "@/components/site/blocks";
import { uiStringsFor } from "@/lib/ui-strings";
import ContactForm from "@/components/site/ContactForm";
import type { NativeRouteProps } from "./registry";

// The contact page: the working form is the first thing on the screen —
// what to write about and what the site cannot help with sit beside it, in
// the content's order.
export default function ContactPage({ content, config }: NativeRouteProps) {
  const t = uiStringsFor(config.language ?? "en");
  return (
    <>
      <SiteHeader config={config} />
      <main id="main" className="sr-doc">
        <header className="sr-doc-head">
          <h1 className="sr-doc-h1">{content.h1}</h1>
          {content.heroText ? <div className="sr-doc-lede"><RichBody body={content.heroText} /></div> : null}
        </header>
        <div className="sr-contact-grid">
          <div className="sr-contact-form-panel">
            <h2>{t.contactFormTitle}</h2>
            <ContactForm t={t} id="contact-form" />
          </div>
          <div className="sr-contact-aside">
            {content.sections.map((s) => (
              <StackSection key={s.id} section={s} t={t} />
            ))}
          </div>
        </div>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
