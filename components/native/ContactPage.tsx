import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { StackSection, RichBody } from "@/components/site/blocks";
import { uiStringsFor } from "@/lib/ui-strings";
import ContactForm from "@/components/site/ContactForm";
import type { NativeRouteProps } from "./registry";

// The contact page: the working message form visible at once beside a short
// column on what to write, what to include, and what the site cannot help
// with. Phone: the form comes first and full-width, the guidance follows.
export default function ContactPage({ content, config }: NativeRouteProps) {
  const t = uiStringsFor(config.language ?? "en");
  const cta = content.ctas.find((c) => c.primary) ?? content.ctas[0];

  return (
    <>
      <SiteHeader config={config} />
      <main id="main" className="sr-doc">
        <header className="sr-doc-head">
          <h1 className="sr-doc-h1">{content.h1}</h1>
          {content.heroText ? (
            <div className="sr-doc-lede">
              <RichBody body={content.heroText} />
            </div>
          ) : null}
        </header>
        <div className="sr-contact-grid">
          <div className="sr-contact-form-panel">
            <h2>{t.contactFormTitle}</h2>
            <ContactForm t={t} id="contact-form" />
          </div>
          <div className="sr-contact-aside">
            {content.sections.map((section) => (
              <StackSection key={section.id} section={section} t={t} />
            ))}
          </div>
        </div>
        {cta ? (
          <p className="sr-doc-ctas">
            <a className="ss-primary" href={cta.href}>
              {cta.label}
            </a>
          </p>
        ) : null}
      </main>
      <SiteFooter config={config} />
    </>
  );
}
