import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { Band, Faq, Closing, RichBody } from "@/components/site/blocks";
import { uiStringsFor, formatMessage } from "@/lib/ui-strings";
import type { NativeRouteProps } from "./registry";

// The worldwide-availability guide: content only, no tool. Same chrome, hero
// and band family as /reverse-synthid/; the copy renders verbatim, the
// closing band is the content's own run-your-clean section, and the
// related-pages paragraph links back to the removal guide and the
// acceptable-use rule.
export default function SynthidRemoverWorldwidePage({ content, config, route }: NativeRouteProps) {
  const t = uiStringsFor(config.language ?? "en");
  const modified = route.lastModified;
  const closing = content.sections.find((s) => s.id === "run-your-clean");
  const flow = content.sections.filter((s) => s.id !== "run-your-clean");
  const faq = content.faq ?? [];
  const cta = content.ctas.find((c) => c.primary) ?? content.ctas[0];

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

        {flow.map((section) => (
          <Band key={section.id} section={section} t={t} id={section.id} />
        ))}

        <section className="sr-section" aria-label="Related pages">
          <div className="sr-band">
            <div className="sr-prose">
              <p>
                Availability settled, the next stop is the work itself: the{" "}
                <a href="/how-to-remove-synthid/">removal guide</a> walks the whole job step by step,
                and the rule at <a href="/acceptable-use/">acceptable use</a> applies in every country
                equally while you run it.
              </p>
            </div>
          </div>
        </section>

        <Faq items={faq} t={t} />

        {closing && cta ? (
          <Closing section={closing} cta={{ label: cta.label }} href={cta.href} />
        ) : null}
      </main>
      <SiteFooter config={config} />
    </>
  );
}
