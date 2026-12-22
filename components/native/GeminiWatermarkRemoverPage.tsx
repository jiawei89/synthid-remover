import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { Band, ColsRow, StackSection, Faq, Closing, RichBody } from "@/components/site/blocks";
import { GeminiMarksFigure, BeforeAfterFigure, VerifyFigure } from "@/components/site/zh-figures";
import { uiStringsFor, type UiStrings } from "@/lib/ui-strings";
import CleanImageTool from "./CleanImageTool";
import type { NativeRouteProps } from "./registry";
import type { PageSection } from "@/lib/content";

// The Gemini tool_variant: the same in-browser cleaner as the generic image
// page, with the dropzone strings speaking to Gemini files. After the tool
// band the page answers in the growth record's order: the badge-vs-SynthID
// difference, a worked example on the in-page tool, verification — then the
// FAQ and the closing action back at this page's tool. Approved copy renders
// verbatim.
function geminiStrings(t: UiStrings): UiStrings {
  return {
    ...t,
    dropTitle: "Drop your Gemini image here or",
    dropzoneLabel: "Drop your Gemini image here, or choose one from your device",
  };
}

const ZH_IDS = new Set(["two-different-marks", "gemini-worked-example-zh", "gemini-verify-zh"]);

export default function GeminiWatermarkRemoverPage({ content, config }: NativeRouteProps) {
  const t = geminiStrings(uiStringsFor(config.language ?? "en"));
  const byId = new Map<string, PageSection>(content.sections.map((s) => [s.id, s]));
  const pick = (ids: string[]) => ids.map((id) => byId.get(id)).filter((s): s is PageSection => Boolean(s));
  const tool = byId.get("tool");
  const rowA = pick(["two-different-marks", "what-is-the-gemini-watermark"]);
  const rowB = pick(["gemini-worked-example-zh", "what-stays-intact", "acceptable-use"]);
  const rowC = pick(["gemini-verify-zh"]);
  const render = (sections: PageSection[]) =>
    sections.map((section) =>
      ZH_IDS.has(section.id) ? (
        <div key={section.id} lang="zh-CN">
          <StackSection section={section} t={t} />
        </div>
      ) : (
        <StackSection key={section.id} section={section} t={t} />
      ),
    );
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
        </section>

        {tool ? <Band section={tool} t={t} /> : null}

        <ColsRow left={render(rowA)} figure={<GeminiMarksFigure />} />

        <ColsRow left={render(rowB)} figure={<BeforeAfterFigure />} />

        {rowC.length ? <ColsRow left={render(rowC)} figure={<VerifyFigure />} /> : null}

        <Faq items={faq} t={t} heading={content.faqHeading} />

        {start && cta ? <Closing section={start} cta={{ label: cta.label }} href="#tool" /> : null}
      </main>
      <SiteFooter config={config} />
    </>
  );
}
