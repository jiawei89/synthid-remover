import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { Band, ColsRow, StackSection, Faq, Closing, SignalBandsFigure, RichBody } from "@/components/site/blocks";
import { ThreeStepsFigure, BeforeAfterFigure, VerifyFigure } from "@/components/site/zh-figures";
import { uiStringsFor, formatMessage } from "@/lib/ui-strings";
import CleanImageTool from "./CleanImageTool";
import type { NativeRouteProps } from "./registry";
import type { PageSection } from "@/lib/content";
import { pageDateModified } from "@/lib/content";

// The home page, from the approved comp: one compact headline, the tool,
// then the sections in the content's order — tool band, the bilingual
// "remove synthid" guide rows (each with its own figure so no column sits
// empty), the original 7/5 row with the signal figure, FAQ, and the closing
// action back at the tool. The growth-record sections render below the tool,
// so the input stays visible at 320×568 and on desktop.
const zhGuideRows: string[][] = [
  ["answer-first-zh", "where-synthid-hides-zh"],
  ["method-browser-zh", "method-comfyui-zh"],
  ["compare-tools-zh", "verify-after-clean-zh"],
];

export default function HomePage({ content, config }: NativeRouteProps) {
  const t = uiStringsFor(config.language ?? "en");
  const modified = pageDateModified(content.schema);
  const byId = new Map<string, PageSection>(content.sections.map((s) => [s.id, s]));
  const pick = (ids: string[]) => ids.map((id) => byId.get(id)).filter((s): s is PageSection => Boolean(s));
  const tool = byId.get("tool");
  const stack = pick(["what-it-removes", "how-it-works", "limits"]);
  const guideRows = zhGuideRows.map(pick);
  const zh = (sections: PageSection[]) =>
    sections.map((section) => (
      <div key={section.id} lang="zh-CN">
        <StackSection section={section} t={t} />
      </div>
    ));
  const faq = content.faq ?? [];
  const start = byId.get("start");
  const cta = content.ctas.find((c) => c.primary) ?? content.ctas[0];

  return (
    <>
      <SiteHeader config={config} />
      <main id="main">
        <section className="sr-hero">
          <h1 className="sr-hero-head">{content.h1}</h1>
          {content.toolHint ? (
            <p className="sr-hero-hint" lang="zh-CN">
              {content.toolHint}
            </p>
          ) : null}
          <CleanImageTool t={t} id="tool" />
          {content.heroText ? <div className="sr-hero-intro"><RichBody body={content.heroText} /></div> : null}
          {modified ? (
            <p className="sr-doc-date">
              <time dateTime={modified}>{formatMessage(t.docUpdated, { date: modified })}</time>
            </p>
          ) : null}
        </section>

        {tool ? <Band section={tool} t={t} id="how-it-works" /> : null}

        {guideRows[0].length ? <ColsRow left={zh(guideRows[0])} figure={<ThreeStepsFigure />} /> : null}
        {guideRows[1].length ? <ColsRow left={zh(guideRows[1])} figure={<BeforeAfterFigure />} /> : null}
        {guideRows[2].length ? <ColsRow left={zh(guideRows[2])} figure={<VerifyFigure />} /> : null}

        <ColsRow
          left={stack.map((section) => <StackSection key={section.id} section={section} t={t} />)}
          figure={<SignalBandsFigure caption="Each scan band is one signal the tool checks; the broken corner is the visible watermark it repairs." />}
        />

        <Faq items={faq} t={t} heading={content.faqHeading} />

        {start && cta ? <Closing section={start} cta={{ label: cta.label }} href={cta.href} /> : null}
      </main>
      <SiteFooter config={config} />
    </>
  );
}
