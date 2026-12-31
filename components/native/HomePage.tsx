import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { Band, ColsRow, StackSection, Faq, Closing, SignalBandsFigure, ScanReportFigure, RichBody } from "@/components/site/blocks";
import { uiStringsFor, formatMessage } from "@/lib/ui-strings";
import CleanImageTool from "./CleanImageTool";
import type { NativeRouteProps } from "./registry";
import type { PageSection } from "@/lib/content";
import { pageDateModified } from "@/lib/content";

// The home page, from the approved comp: one compact headline, the tool,
// then the sections in the content's order — tool band, the 7/5 row with the
// figure, FAQ, and the closing action back at the tool.
export default function HomePage({ content, config }: NativeRouteProps) {
  const t = uiStringsFor(config.language ?? "en");
  const modified = pageDateModified(content.schema);
  const byId = new Map<string, PageSection>(content.sections.map((s) => [s.id, s]));
  const tool = byId.get("tool");
  const stackIds = ["what-it-removes", "how-it-works", "limits"];
  const stack = stackIds.map((id) => byId.get(id)).filter((s): s is PageSection => Boolean(s));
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

        {tool ? (
          <Band
            section={tool}
            t={t}
            id="how-it-works"
            figure={
              <ScanReportFigure caption="What the tool reports before it changes anything: one row per signal, then the clean file after the strip." />
            }
          />
        ) : null}

        <ColsRow
          left={stack.map((section) => <StackSection key={section.id} section={section} t={t} />)}
          figure={<SignalBandsFigure caption="Each scan band is one signal the tool checks; the broken corner is the visible watermark it repairs." />}
        />

        <Faq items={faq} t={t} />

        {start && cta ? <Closing section={start} cta={{ label: cta.label }} href={cta.href} /> : null}
      </main>
      <SiteFooter config={config} />
    </>
  );
}
