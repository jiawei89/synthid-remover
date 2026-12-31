import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { Band, Faq, RichBody, PointsList, DataTable, TwinPanelsFigure } from "@/components/site/blocks";
import { uiStringsFor } from "@/lib/ui-strings";
import CleanImageTool from "./CleanImageTool";
import type { NativeRouteProps } from "./registry";
import type { PageSection } from "@/lib/content";

// The worldwide landing variant: the same promise as the home and the same
// working tool, proved by use on this page rather than linked away. The row
// pairs free-versus-paid with the worked examples; limits and the FAQ
// follow, and the closing action hands the reader back to the tool above.
export default function SynthidRemoverWorldwidePage({ content, config }: NativeRouteProps) {
  const t = uiStringsFor(config.language ?? "en");
  const byId = new Map<string, PageSection>(content.sections.map((s) => [s.id, s]));
  const tool = byId.get("tool");
  const freeVsPaid = byId.get("free-vs-paid");
  const examples = byId.get("worked-examples");
  const limits = byId.get("limitations");
  const faq = content.faq ?? [];
  const cta = content.ctas.find((c) => c.primary) ?? content.ctas[0];
  const secondary = content.ctas.find((c) => !c.primary);

  return (
    <>
      <SiteHeader config={config} />
      <main id="main">
        <section className="sr-hero">
          <h1 className="sr-hero-head">{content.h1}</h1>
          <CleanImageTool t={t} id="tool" />
          {content.heroText ? <div className="sr-hero-intro"><RichBody body={content.heroText} /></div> : null}
        </section>

        {tool ? <Band section={tool} t={t} /> : null}

        {freeVsPaid && examples ? (
          <section className="sr-section">
            <div className="sr-cols sr-cols-half">
              <article className="sr-block" id="free-vs-paid">
                <h2>{freeVsPaid.title}</h2>
                <div className="sr-prose"><RichBody body={freeVsPaid.body} /></div>
                {freeVsPaid.items?.length ? <PointsList items={freeVsPaid.items} /> : null}
                {freeVsPaid.table ? <DataTable table={freeVsPaid.table} t={t} /> : null}
                {secondary ? (
                  <p className="sr-cta-inline">
                    <a className="sr-secondary" href={secondary.href}>{secondary.label}</a>
                  </p>
                ) : null}
              </article>
              <article className="sr-block" id="worked-examples">
                <h2>{examples.title}</h2>
                <div className="sr-prose"><RichBody body={examples.body} /></div>
                <TwinPanelsFigure caption="The twin panels: the same file before and after a clean — the corner badge and the metadata tags are what change." />
                {examples.items?.length ? <PointsList items={examples.items} /> : null}
                {examples.steps?.length ? (
                  <ol className="sr-steps-list">
                    {examples.steps.map((step) => (
                      <li key={step.title}>
                        <strong>{step.title}</strong>
                        <span><RichBody body={step.body} /></span>
                      </li>
                    ))}
                  </ol>
                ) : null}
              </article>
            </div>
          </section>
        ) : null}

        {limits ? <Band section={limits} t={t} /> : null}

        <Faq items={faq} t={t} />

        <section className="sr-closing" aria-label={cta.label}>
          <a className="sr-primary" href="#tool">{cta.label}</a>
        </section>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
