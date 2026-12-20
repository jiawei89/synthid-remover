import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { Band, ColsRow, StackSection, Faq, Closing, RichBody } from "@/components/site/blocks";
import { uiStringsFor, type UiStrings } from "@/lib/ui-strings";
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

export default function GeminiWatermarkRemoverPage({ content, config }: NativeRouteProps) {
  const t = geminiStrings(uiStringsFor(config.language ?? "en"));
  const byId = new Map<string, PageSection>(content.sections.map((s) => [s.id, s]));
  const tool = byId.get("tool");
  const stackIds = [
    "what-is-the-gemini-watermark",
    "two-different-marks",
    "how-it-works",
    "what-cleaning-does",
    "what-stays-intact",
    "acceptable-use",
  ];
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
        </section>

        {tool ? <Band section={tool} t={t} /> : null}

        <ColsRow left={stack.map((section) => <StackSection key={section.id} section={section} t={t} />)} />

        <Faq items={faq} t={t} />

        {start && cta ? <Closing section={start} cta={{ label: cta.label }} href="#tool" /> : null}
      </main>
      <SiteFooter config={config} />
    </>
  );
}
