import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { Band, StackSection, Faq, RichBody, TwinPanelsFigure } from "@/components/site/blocks";
import { uiStringsFor, formatMessage } from "@/lib/ui-strings";
import CleanImageTool from "./CleanImageTool";
import type { NativeRouteProps } from "./registry";
import type { PageSection } from "@/lib/content";

// The single-image walkthrough: the working cleaner first, then the four
// steps beside the twin before/after panels, then the verification/limits
// row, the FAQ and a closing action back at this page's tool.
export default function RemoveSynthidFromImagePage({ content, config, route }: NativeRouteProps) {
  const t = uiStringsFor(config.language ?? "en");
  const byId = new Map<string, PageSection>(content.sections.map((s) => [s.id, s]));
  const tool = byId.get("tool");
  const examples = byId.get("worked-examples");
  const verification = byId.get("verification");
  const limits = byId.get("limitations");
  const faq = content.faq ?? [];
  const secondary = content.ctas.find((c) => !c.primary) ?? content.ctas[0];

  return (
    <>
      <SiteHeader config={config} />
      <main id="main">
        <section className="sr-hero">
          <h1 className="sr-hero-head">{content.h1}</h1>
          <CleanImageTool t={t} id="tool" />
          {content.heroText ? <div className="sr-hero-intro"><RichBody body={content.heroText} /></div> : null}
          {route.lastModified ? (
            <p className="sr-doc-date">
              <time dateTime={route.lastModified}>{formatMessage(t.docUpdated, { date: route.lastModified })}</time>
            </p>
          ) : null}
        </section>

        {tool ? <Band section={tool} t={t} /> : null}

        {examples ? (
          <Band
            section={examples}
            t={t}
            figure={
              <TwinPanelsFigure caption="The twin panels: same file, before and after — the corner badge and the metadata tags are what change." />
            }
          />
        ) : null}

        <section className="sr-section">
          <div className="sr-cols">
            <div className="sr-stack">
              {verification ? <StackSection section={verification} t={t} /> : null}
            </div>
            <div className="sr-aside">
              {limits ? <StackSection section={limits} t={t} /> : null}
            </div>
          </div>
        </section>

        <Faq items={faq} t={t} />

        <section className="sr-closing" aria-label={t.cleanAnother}>
          <a className="sr-primary" href="#tool">{t.cleanAnother}</a>
          {secondary ? <a className="sr-secondary" href={secondary.href}>{secondary.label}</a> : null}
        </section>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
