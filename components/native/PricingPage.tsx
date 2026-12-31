import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { StackSection, DataTable, Faq, RichBody } from "@/components/site/blocks";
import { uiStringsFor } from "@/lib/ui-strings";
import PricingCards from "./PricingCards";
import type { NativeRouteProps } from "./registry";

// The pricing page: one short lead, then the billing toggle with the saving
// beside it, the four plan cards with every price visible at once, the plan
// record table under them, the grouped comparison table, the quiet trust note
// and the collapsed billing questions. Sections render in the content array's
// order; the plan cards come from the plans section's own items.
export default function PricingPage({ content, config }: NativeRouteProps) {
  const t = uiStringsFor(config.language ?? "en");
  const byId = new Map(content.sections.map((s) => [s.id, s]));
  const intro = byId.get("intro");
  const plans = byId.get("plans");
  const comparison = byId.get("comparison");
  const trust = byId.get("trust");
  const cta = content.ctas?.find((c) => c.primary) ?? content.ctas?.[0];
  return (
    <>
      <SiteHeader config={config} />
      <main id="main" className="sr-doc sr-pricing">
        <header className="sr-doc-head">
          <h1 className="sr-doc-h1">{content.h1}</h1>
          {content.heroText ? (
            <div className="sr-doc-lede">
              <RichBody body={content.heroText} />
            </div>
          ) : null}
          {cta ? (
            <p className="sr-doc-ctas">
              <a className="sr-secondary" href={cta.href}>
                {cta.label}
              </a>
            </p>
          ) : null}
        </header>
        {intro ? <StackSection section={intro} t={t} /> : null}
        {plans ? (
          <section className="sr-section" id="plans">
            <h2>{plans.title}</h2>
            {plans.body ? (
              <div className="sr-prose">
                <RichBody body={plans.body} />
              </div>
            ) : null}
            <PricingCards t={t} items={plans.items ?? []} />
            <p className="sr-payment-marks">{t.paymentMarks}</p>
            {plans.table ? <DataTable table={plans.table} t={t} /> : null}
          </section>
        ) : null}
        {comparison ? <StackSection section={comparison} t={t} /> : null}
        {trust ? <StackSection section={trust} t={t} /> : null}
        {content.faq?.length ? <Faq items={content.faq} t={t} /> : null}
      </main>
      <SiteFooter config={config} />
    </>
  );
}
