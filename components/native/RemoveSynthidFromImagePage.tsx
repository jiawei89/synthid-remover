import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { Band, Faq, Closing, RichBody } from "@/components/site/blocks";
import { uiStringsFor, formatMessage } from "@/lib/ui-strings";
import CleanImageTool from "./CleanImageTool";
import type { NativeRouteProps } from "./registry";
import type { PageSection } from "@/lib/content";
import { pageDateModified } from "@/lib/content";

// The image-variant tool page: same engine, the visitor's question in the
// headline ("Remove SynthID from an image"), then the content's own sections
// in order, the FAQ and the closing action back at the tool on this page.
export default function RemoveSynthidFromImagePage({ content, config }: NativeRouteProps) {
  const t = uiStringsFor(config.language ?? "en");
  const modified = pageDateModified(content.schema);
  const byId = new Map<string, PageSection>(content.sections.map((s) => [s.id, s]));
  const tool = byId.get("tool");
  // Every content section renders below the tool band, in the content's own
  // order; "start" is rendered by <Closing> at the end.
  const flow = content.sections.filter((s) => s.id !== "tool" && s.id !== "start");
  const faq = content.faq ?? [];
  const start = byId.get("start");
  const cta = content.ctas.find((c) => c.primary) ?? content.ctas[0];

  return (
    <>
      <SiteHeader config={config} />
      <main id="main">
        <section className="sr-hero">
          <h1 className="sr-hero-head">{content.h1}</h1>
          <CleanImageTool t={t} id="tool" />
          {content.heroText ? <div className="sr-hero-intro"><RichBody body={content.heroText} /></div> : null}
          {modified ? (
            <p className="sr-doc-date">
              <time dateTime={modified}>{formatMessage(t.docUpdated, { date: modified })}</time>
            </p>
          ) : null}
        </section>

        {tool ? <Band section={tool} t={t} id={tool.id} /> : null}

        {flow.map((section) => (
          <Band key={section.id} section={section} t={t} id={section.id} />
        ))}

        <section className="sr-section" aria-label="Related pages">
          <div className="sr-band">
            <div className="sr-prose">
              <p>
                Coming from Google Gemini? The same cleaner is preset for Gemini files on the{" "}
                <a href="/gemini-watermark-remover/">Gemini Watermark Remover</a> page.
              </p>
            </div>
          </div>
        </section>

        <Faq items={faq} t={t} />

        {start && cta ? <Closing section={start} cta={{ label: cta.label }} href={cta.href} /> : null}
      </main>
      <SiteFooter config={config} />
    </>
  );
}
