import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { Band, Faq, RichBody } from "@/components/site/blocks";
import { uiStringsFor, formatMessage } from "@/lib/ui-strings";
import type { NativeRouteProps } from "./registry";

// The Instagram-story guide: a content page in the /reverse-synthid/ family —
// the same header, footer, hero and section bands, no tool of its own.
// Approved copy renders verbatim; the page links back to the two tool pages
// the copy itself points at.
export default function RemoveAiInfoFromInstagramStoryPage({ content, config, route }: NativeRouteProps) {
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
                Metadata is the half of the AI trail this cleanup owns. For the invisible SynthID signal woven into
                the pixels, the <a href="/remove-synthid-from-image/">Remove SynthID from an image</a> guide is the
                job for that, and the <a href="/gemini-watermark-remover/">Gemini Watermark Remover</a> page presets
                the same cleaner for files straight out of Gemini.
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
