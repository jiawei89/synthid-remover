import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { StackSection } from "@/components/site/blocks";
import { uiStringsFor, formatMessage } from "@/lib/ui-strings";
import { pageDateModified } from "@/lib/content";
import type { NativeRouteProps } from "./registry";
import type { PageSection } from "@/lib/content";

// Acceptable use: the one rule up front, then what you may and may not do
// side by side in two equal columns, then what happens when the rule is
// broken. The schema's dateModified marks the page as last updated.
export default function AcceptableUsePage({ content, config }: NativeRouteProps) {
  const t = uiStringsFor(config.language ?? "en");
  const modified = pageDateModified(content.schema);
  const byId = new Map<string, PageSection>(content.sections.map((s) => [s.id, s]));
  const intro = byId.get("what-this-is");
  const allowed = byId.get("allowed");
  const notAllowed = byId.get("not-allowed");
  const enforcement = byId.get("enforcement");
  return (
    <>
      <SiteHeader config={config} />
      <main id="main" className="sr-doc">
        <header className="sr-doc-head">
          <h1 className="sr-doc-h1">{content.h1}</h1>
          {modified ? (
            <p className="sr-doc-date">
              <time dateTime={modified}>{formatMessage(t.docUpdated, { date: modified })}</time>
            </p>
          ) : null}
        </header>
        {intro ? <StackSection section={intro} t={t} /> : null}
        <div className="sr-duo">
          {allowed ? <StackSection section={allowed} t={t} /> : null}
          {notAllowed ? <StackSection section={notAllowed} t={t} /> : null}
        </div>
        {enforcement ? <StackSection section={enforcement} t={t} /> : null}
        <section className="sr-section" aria-label="Related pages">
          <div className="sr-band">
            <div className="sr-prose">
              <p>
                The rule above applies wherever you run the tool. The{" "}
                <a href="/synthid-remover-worldwide/">availability worldwide</a> page covers where it
                is used and how it runs from any country, and the{" "}
                <a href="/how-to-remove-synthid/">removal guide</a> is the step-by-step walkthrough.
              </p>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
