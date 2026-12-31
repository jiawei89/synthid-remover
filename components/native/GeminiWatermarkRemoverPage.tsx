import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { Band, Faq, RichBody, FairUseFigure } from "@/components/site/blocks";
import { uiStringsFor, formatMessage, type UiStrings } from "@/lib/ui-strings";
import CleanImageTool from "./CleanImageTool";
import type { NativeRouteProps } from "./registry";
import type { PageSection } from "@/lib/content";

// The Gemini tool_variant: the same in-browser cleaner as the generic image
// page, with the dropzone strings speaking to Gemini files, then the
// Gemini-specific explanation stack, the FAQ and the closing action back at
// this page's tool. Approved copy renders verbatim.
function geminiStrings(t: UiStrings): UiStrings {
  return {
    ...t,
    dropTitle: "Drop your Gemini image here or",
    dropzoneLabel: "Drop your Gemini image here, or choose one from your device",
  };
}

export default function GeminiWatermarkRemoverPage({ content, config, route }: NativeRouteProps) {
  const t = geminiStrings(uiStringsFor(config.language ?? "en"));
  const byId = new Map<string, PageSection>(content.sections.map((s) => [s.id, s]));
  const tool = byId.get("tool");
  // Every content section renders below the tool band, in the content's own
  // order; the closing action hands the reader back to the tool above.
  const flow = content.sections.filter((s) => s.id !== "tool");
  const faq = content.faq ?? [];
  const cta = content.ctas.find((c) => c.primary) ?? content.ctas[0];
  const secondary = content.ctas.find((c) => !c.primary);

  return (
    <>
      <SiteHeader config={config} />
      <main id="main">
        <section className="sr-hero">
          <h1 className="sr-hero-head">{content.h1}</h1>
          {route.lastModified ? (
            <p className="sr-doc-date">
              <time dateTime={route.lastModified}>{formatMessage(t.docUpdated, { date: route.lastModified })}</time>
            </p>
          ) : null}
          <CleanImageTool t={t} id="tool" />
          {content.heroText ? <div className="sr-hero-intro"><RichBody body={content.heroText} /></div> : null}
        </section>

        {tool ? <Band section={tool} t={t} /> : null}

        {flow.map((section) => (
          <Band
            key={section.id}
            section={section}
            t={t}
            id={section.id}
            figure={section.id === "acceptable-use" ? (
              <FairUseFigure caption="The fair-use gate: clean only images you made or have the rights to; the acceptable use page sets the full rules." />
            ) : undefined}
          />
        ))}

        <section className="sr-section" aria-label="Related pages">
          <div className="sr-band">
            <div className="sr-prose">
              <p>
                The corner badge is one layer of the job. The full sequence — check first, clean, download,
                and what to do when the mark will not come off — is the{" "}
                <a href="/how-to-remove-synthid/">removal guide</a>, and the{" "}
                <a href="/reverse-synthid/">reverse-checking guide</a> covers verifying a cleaned file.
              </p>
            </div>
          </div>
        </section>

        <Faq items={faq} t={t} />

        {cta ? (
          <section className="sr-closing" aria-label={cta.label}>
            <a className="sr-primary" href="#tool">{cta.label}</a>
            {secondary ? <a className="sr-secondary" href={secondary.href}>{secondary.label}</a> : null}
          </section>
        ) : null}
      </main>
      <SiteFooter config={config} />
    </>
  );
}
