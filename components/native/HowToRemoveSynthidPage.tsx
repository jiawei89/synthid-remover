import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { Band, Faq, RichBody } from "@/components/site/blocks";
import { uiStringsFor, formatMessage } from "@/lib/ui-strings";
import type { NativeRouteProps } from "./registry";

// The removal guide: content only, no tool — the /reverse-synthid/ family
// (same header, footer, hero and section bands). Approved copy renders
// verbatim; the related-pages paragraph sends the reader on to the Gemini
// page the copy names and back to the walkthrough page.
export default function HowToRemoveSynthidPage({ content, config, route }: NativeRouteProps) {
  const t = uiStringsFor(config.language ?? "en");
  const modified = route.lastModified;
  const faq = content.faq ?? [];
  const primary = content.ctas.find((c) => c.primary) ?? content.ctas[0];
  const secondary = content.ctas.find((c) => !c.primary);

  return (
    <>
      <SiteHeader config={config} />
      <main id="main">
        <section className="sr-hero">
          <h1 className="sr-hero-head">{content.h1}</h1>
          {content.heroText ? <div className="sr-hero-intro"><RichBody body={content.heroText} /></div> : null}
          {modified ? (
            <p className="sr-doc-date">
              <time dateTime={modified}>{formatMessage(t.docUpdated, { date: modified })}</time>
            </p>
          ) : null}
        </section>

        {content.sections.map((section) => (
          <Band key={section.id} section={section} t={t} id={section.id} />
        ))}

        <section className="sr-section" aria-label="Related pages">
          <div className="sr-band">
            <div className="sr-prose">
              <p>
                This guide covers the whole job. If your file came out of Gemini and the visible corner
                badge is the part you care about, the{" "}
                <a href="/gemini-watermark-remover/">Gemini Watermark Remover</a> page is preset for it —
                the <a href="/reverse-synthid/">reverse-checking guide</a> walks the verification side
                in more depth, and the <a href="/synthid-remover-worldwide/">availability worldwide</a>{" "}
                page answers whether the tool works from your country.
              </p>
            </div>
          </div>
        </section>

        <Faq items={faq} t={t} />

        <section className="sr-closing" aria-label={primary.label}>
          <a className="sr-primary" href={primary.href}>{primary.label}</a>
          {secondary ? <a className="sr-secondary" href={secondary.href}>{secondary.label}</a> : null}
        </section>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
