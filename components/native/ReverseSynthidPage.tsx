import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { StackSection, Faq, RichBody, ThreeSignalFigure } from "@/components/site/blocks";
import { uiStringsFor } from "@/lib/ui-strings";
import type { NativeRouteProps } from "./registry";
import type { PageSection } from "@/lib/content";

// The reverse-check page: the visitor wants to verify, not clean. Row one
// puts the three signals and the step-by-step check beside the drawn
// three-layer figure; row two pairs the honest limits with when to re-check.
// The closing action hands the reader to the cleaner at the end.
export default function ReverseSynthidPage({ content, config }: NativeRouteProps) {
  const t = uiStringsFor(config.language ?? "en");
  const byId = new Map<string, PageSection>(content.sections.map((s) => [s.id, s]));
  const signals = byId.get("three-signals");
  const check = byId.get("how-to-check");
  const limits = byId.get("limits");
  const when = byId.get("when");
  const faq = content.faq ?? [];
  const cta = content.ctas.find((c) => c.primary) ?? content.ctas[0];

  return (
    <>
      <SiteHeader config={config} />
      <main id="main">
        <section className="sr-hero">
          <h1 className="sr-hero-head">{content.h1}</h1>
          {content.heroText ? <div className="sr-hero-intro"><RichBody body={content.heroText} /></div> : null}
        </section>

        <section className="sr-section">
          <div className="sr-cols">
            <div className="sr-stack">
              {signals ? <StackSection section={signals} t={t} /> : null}
              {check ? <StackSection section={check} t={t} /> : null}
            </div>
            <div className="sr-aside">
              <ThreeSignalFigure caption="A scan reads all three layers at once: the file's metadata block, the visible corner mark, and the invisible pixel pattern SynthID leaves behind." />
            </div>
          </div>
        </section>

        <section className="sr-section">
          <div className="sr-cols">
            <div className="sr-stack">
              {limits ? <StackSection section={limits} t={t} /> : null}
            </div>
            <div className="sr-aside">
              {when ? <StackSection section={when} t={t} /> : null}
            </div>
          </div>
        </section>

        <section className="sr-section" aria-label="Related pages">
          <div className="sr-band">
            <div className="sr-prose">
              <p>
                Checking is half of the loop. The other half — cleaning the file — is the{" "}
                <a href="/remove-synthid-from-image/">removal walkthrough</a>, and the rights reminder at{" "}
                <a href="/acceptable-use/">acceptable use</a> is the one rule to keep while you do either.
                Where you run from matters too: the{" "}
                <a href="/synthid-remover-worldwide/">SynthID removal availability worldwide</a> page
                answers whether the cleaner works in your country.
              </p>
            </div>
          </div>
        </section>

        <Faq items={faq} t={t} />

        <section className="sr-closing" aria-label={cta.label}>
          <a className="sr-primary" href={cta.href}>{cta.label}</a>
        </section>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
