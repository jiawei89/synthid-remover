import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { StackSection, Faq, RichBody, PointsList } from "@/components/site/blocks";
import { uiStringsFor } from "@/lib/ui-strings";
import type { NativeRouteProps } from "./registry";

// The acceptable-use page: the lead states where permission ends, the may /
// may-not lists stand side by side, the enforcement note follows, then the
// page's questions and one quiet related band in the page body. The related
// band carries the in-body links the site's growth plan keeps on this page
// (worldwide availability and the step-by-step guide).
export default function AcceptableUsePage({ content, config }: NativeRouteProps) {
  const t = uiStringsFor(config.language ?? "en");
  const byId = new Map(content.sections.map((s) => [s.id, s]));
  const may = byId.get("what-you-may-do");
  const mayNot = byId.get("what-you-may-not-do");
  const enforcement = byId.get("enforcement");
  const cta = content.ctas?.find((c) => c.primary) ?? content.ctas?.[0];
  return (
    <>
      <SiteHeader config={config} />
      <main id="main" className="sr-doc">
        <header className="sr-doc-head">
          <h1 className="sr-doc-h1">{content.h1}</h1>
          {content.heroText ? (
            <div className="sr-doc-lede">
              <RichBody body={content.heroText} />
            </div>
          ) : null}
        </header>
        {cta ? (
          <p className="sr-doc-ctas">
            <a className="ss-primary" href={cta.href}>
              {cta.label}
            </a>
          </p>
        ) : null}
        {may && mayNot ? (
          <div className="sr-duo">
            <StackSection section={may} t={t} />
            <StackSection section={mayNot} t={t} />
          </div>
        ) : (
          content.sections.map((s) => <StackSection key={s.id} section={s} t={t} />)
        )}
        {enforcement ? <StackSection section={enforcement} t={t} /> : null}
        {content.faq?.length ? <Faq items={content.faq} t={t} /> : null}
        <section className="sr-section sr-band sr-related">
          <div className="sr-prose">
            <p>
              The rule above applies wherever you run the tool:{" "}
              <a href="/synthid-remover-worldwide/">SynthID Remover availability worldwide</a> covers where the
              watermark appears and how the tool runs from any country, and{" "}
              <a href="/how-to-remove-synthid/">the step-by-step removal guide</a> walks a full clean from scan to
              download.
            </p>
          </div>
        </section>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
