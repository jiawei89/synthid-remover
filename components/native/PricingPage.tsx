import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { RichBody, DataTable } from "@/components/site/blocks";
import WaitlistForm from "@/components/site/WaitlistForm";
import { uiStringsFor, formatMessage, type UiStrings } from "@/lib/ui-strings";
import type { NativeRouteProps } from "./registry";
import type { PageSection } from "@/lib/content";
import { pageDateModified } from "@/lib/content";

// The pricing page, free-first: the tool is live today and the paid ladder
// stands at its final prices, marked coming soon until checkout opens. The
// Monthly/Yearly pair is a CSS-only radio toggle that opens on monthly;
// both card sets stay in the page's HTML.
//
// Card figures follow the pricing contract's display rules: the intro $1 as
// the big figure with the regular $7 struck through beside it, the annual
// cards showing the monthly equivalent with the billed-yearly note, and the
// Batch Pass outside the toggle.

type PlanSpec = {
  title: string;
  body: string;
  figure: string;
  per?: string;
  was?: string;
  note?: string;
  saveLabel?: string;
  flag?: "recommended" | "one-time";
  tier: string;
  cta: string;
  offer?: string;
};

function planName(title: string): string {
  return title.split(" — ")[0];
}

function PlanCard({ spec, t }: { spec: PlanSpec; t: UiStrings }) {
  return (
    <article className={spec.flag === "recommended" ? "sr-plan sr-plan-featured" : "sr-plan"}>
      {spec.flag === "recommended" ? <span className="sr-plan-flag">{t.planRecommended}</span> : null}
      {spec.flag === "one-time" ? <span className="sr-plan-flag">{t.planOneTime}</span> : null}
      <h3 className="sr-plan-name">{planName(spec.title)}</h3>
      <p className="sr-plan-price">
        {spec.figure}
        {spec.per ? <span className="sr-plan-per">{spec.per}</span> : null}
        {spec.was ? <s className="sr-plan-was">{spec.was}</s> : null}
      </p>
      {spec.note ? <p className="sr-plan-price-note">{spec.note}</p> : null}
      {spec.saveLabel ? <span className="sr-plan-save">{spec.saveLabel}</span> : null}
      <div className="sr-plan-body">
        <RichBody body={spec.body} />
      </div>
      <a
        className="sr-primary sr-plan-cta"
        href={`/api/pay/checkout?plan=${spec.tier}`}
        data-shipsite-checkout
        data-product={spec.tier}
        data-shipsite-cta
        data-shipsite-moment="page"
        {...(spec.offer ? { "data-shipsite-offer": spec.offer } : {})}
        rel="nofollow"
      >
        {spec.cta}
      </a>
    </article>
  );
}

export default function PricingPage({ content, config }: NativeRouteProps) {
  const t = uiStringsFor(config.language ?? "en");
  const modified = pageDateModified(content.schema);
  const cta = content.ctas.find((c) => c.primary) ?? content.ctas[0];
  const byId = new Map<string, PageSection>(content.sections.map((s) => [s.id, s]));
  const plans = byId.get("plans");
  const comparison = byId.get("comparison");
  const faq = byId.get("faq");
  const items = plans?.items ?? [];
  const proM = items[0];
  const proY = items[1];
  const stuM = items[2];
  const stuY = items[3];
  const batch = items[4];

  const monthly: PlanSpec[] = [];
  if (proM && stuM) {
    monthly.push(
      { title: proM.title, body: proM.body, figure: "$1", was: "$7", note: t.priceNoteProMonthly, flag: "recommended", tier: "pro-monthly", cta: t.planCtaPro, offer: "pro-first-month" },
      { title: stuM.title, body: stuM.body, figure: "$15", per: "/mo", note: t.priceNoteStudioMonthly, tier: "studio-monthly", cta: t.planCtaStudio },
    );
  }
  const yearly: PlanSpec[] = [];
  if (proY && stuY) {
    yearly.push(
      { title: proY.title, body: proY.body, figure: "$5.83", per: "/mo", note: t.priceNoteProYearly, saveLabel: t.planSaveProYearly, tier: "pro-annual", cta: t.planCtaProYearly },
      { title: stuY.title, body: stuY.body, figure: "$12.50", per: "/mo", note: t.priceNoteStudioYearly, saveLabel: t.planSaveStudioYearly, tier: "studio-annual", cta: t.planCtaStudioYearly },
    );
  }

  return (
    <>
      <SiteHeader config={config} />
      <main id="main" className="sr-doc">
        <header className="sr-doc-head">
          <h1 className="sr-doc-h1">{content.h1}</h1>
          <div className="sr-doc-lede"><RichBody body={content.heroText} /></div>
          {modified ? (
            <p className="sr-doc-date">
              <time dateTime={modified}>{formatMessage(t.docUpdated, { date: modified })}</time>
            </p>
          ) : null}
          {cta ? <a className="sr-primary" href={cta.href}>{cta.label}</a> : null}
        </header>

        {plans ? (
          <section className="sr-section" id="plans">
            <h2>{plans.title}</h2>
            <div className="sr-prose"><RichBody body={plans.body} /></div>
            <div className="sr-cycle-wrap">
              <fieldset className="sr-cycle">
                <legend className="sr-cycle-legend">{t.cycleLegend}</legend>
                <input className="sr-radio" type="radio" name="cycle" id="cycle-month" value="monthly" defaultChecked />
                <label className="sr-cycle-label" htmlFor="cycle-month">{t.cycleMonthly}</label>
                <input className="sr-radio" type="radio" name="cycle" id="cycle-year" value="yearly" />
                <label className="sr-cycle-label" htmlFor="cycle-year">
                  {t.cycleYearly} <span className="sr-cycle-save">— {t.cycleSave}</span>
                </label>
              </fieldset>
              <article className="sr-plan sr-plan-free">
                <span className="sr-plan-flag">{t.planLive}</span>
                <h3 className="sr-plan-name">{t.planFreeName}</h3>
                <p className="sr-plan-price">{t.planFreePrice}</p>
                <p className="sr-plan-price-note">{t.planFreeScope}</p>
                <div className="sr-plan-body">
                  <p>{t.planFreeIncludes}</p>
                  <p>{t.planFreePrivate}</p>
                </div>
                <a className="sr-primary sr-plan-cta" href="/#tool">{t.plansCleanCta}</a>
              </article>
              <div className="sr-plan-set sr-plan-set-month">
                {monthly.map((spec) => <PlanCard key={spec.title} spec={spec} t={t} />)}
              </div>
              <div className="sr-plan-set sr-plan-set-year">
                {yearly.map((spec) => <PlanCard key={spec.title} spec={spec} t={t} />)}
              </div>
              {batch ? (
                <article className="sr-plan">
                  <span className="sr-plan-flag">{t.planOneTime}</span>
                  <h3 className="sr-plan-name">{planName(batch.title)}</h3>
                  <p className="sr-plan-price">$9</p>
                  <p className="sr-plan-price-note">{t.priceNoteBatch}</p>
                  <div className="sr-plan-body"><RichBody body={batch.body} /></div>
                  <a
                    className="sr-primary sr-plan-cta"
                    href="/api/pay/checkout?plan=batch-pass"
                    data-shipsite-checkout
                    data-product="batch-pass"
                    data-shipsite-cta
                    data-shipsite-moment="page"
                    rel="nofollow"
                  >
                    {t.planCtaBatch}
                  </a>
                </article>
              ) : null}
            </div>
            <p className="sr-manage">
              Already on a paid plan?{" "}
              <a href="/api/pay/portal" data-shipsite-billing-portal>Manage or cancel your subscription in the billing portal</a> — you sign in first if the portal asks.
            </p>
          </section>
        ) : null}

        {comparison?.table ? (
          <section className="sr-section" id="comparison">
            <h2>{comparison.title}</h2>
            <div className="sr-prose"><RichBody body={comparison.body} /></div>
            <DataTable table={comparison.table} t={t} />
          </section>
        ) : null}

        {faq ? (
          <section className="sr-section" id="faq">
            <h2 className="sr-faq-heading">{faq.title}</h2>
            <div className="sr-prose"><RichBody body={faq.body} /></div>
            {faq.table ? <DataTable table={faq.table} t={t} /> : null}
            <div className="sr-faq">
              {(content.faq ?? []).map((item) => (
                <details key={item.question}>
                  <summary>{item.question}</summary>
                  <div className="sr-prose"><RichBody body={item.answer} /></div>
                </details>
              ))}
            </div>
          </section>
        ) : null}

        <section className="sr-section" id="waitlist">
          <div className="sr-waitlist">
            <h2>{t.waitlistTitle}</h2>
            <WaitlistForm t={t} id="waitlist-form" />
          </div>
        </section>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
