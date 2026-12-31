import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { ColsRow, StackSection, PointsList, SignalBandsFigure, RichBody } from "@/components/site/blocks";
import { uiStringsFor } from "@/lib/ui-strings";
import CleanImageTool from "./CleanImageTool";
import { Faq } from "@/components/site/blocks";
import type { NativeRouteProps } from "./registry";

// The home page from the approved comp: one compact headline, the report-card
// tool as the first screen, a one-line answer under it, the worked examples as
// cards, the 7/5 row with how-it-works beside the honest limits, the FAQ note,
// and one action with the tool's own verb that returns to the tool. Sections
// render in the content array's order.
export default function HomePage({ content, config }: NativeRouteProps) {
  const t = uiStringsFor(config.language ?? "en");
  const sections = content.sections;
  const cta = content.ctas.find((c) => c.primary) ?? content.ctas[0];

  const exampleItems = sections.find((s) => s.id === "worked-examples")?.items ?? [];
  const exampleSteps = sections.find((s) => s.id === "worked-examples")?.steps ?? [];

  return (
    <>
      <SiteHeader config={config} />
      <main id="main">
        <section className="sr-hero">
          <h1 className="sr-hero-head">{content.h1}</h1>
          <CleanImageTool t={t} id="tool" />
          {content.heroText ? (
            <div className="sr-hero-intro">
              <RichBody body={content.heroText} />
            </div>
          ) : null}
        </section>

        {sections.map((section, i) => {
          if (section.id === "tool") {
            return (
              <section key={section.id} className="sr-section sr-tool-note">
                <h2 className="sr-note-head">{section.title}</h2>
                <div className="sr-prose">
                  <RichBody body={section.body} />
                </div>
              </section>
            );
          }
          if (section.id === "worked-examples") {
            return (
              <section key={section.id} className="sr-band" id="worked-examples">
                <h2>{section.title}</h2>
                <div className="sr-prose">
                  <RichBody body={section.body} />
                </div>
                {exampleItems.length ? (
                  <div className="sr-cards">
                    {exampleItems.map((item) => (
                      <article key={item.title} className="sr-card">
                        <h3>{item.title}</h3>
                        <RichBody body={item.body} />
                      </article>
                    ))}
                  </div>
                ) : null}
                {exampleSteps.length ? (
                  <div className="sr-walkthrough">
                    <PointsList items={exampleSteps} />
                  </div>
                ) : null}
              </section>
            );
          }
          if (section.id === "how-it-works") {
            const next = sections[i + 1];
            if (next && next.id === "limitations") {
              return (
                <ColsRow
                  key={section.id}
                  left={<StackSection section={section} t={t} />}
                  figure={
                    <>
                      <SignalBandsFigure caption="Each scan band is one signal the tool checks; the broken corner is the visible watermark it repairs." />
                      <div className="sr-aside-limits">
                        <StackSection section={next} t={t} />
                      </div>
                    </>
                  }
                />
              );
            }
            return <StackSection key={section.id} section={section} t={t} />;
          }
          if (section.id === "limitations") {
            // Rendered inside the row above when it follows how-it-works.
            const prev = sections[i - 1];
            if (prev && prev.id === "how-it-works") return null;
            return <StackSection key={section.id} section={section} t={t} />;
          }
          if (section.id === "faq") {
            // The FAQ section: question rows that open in place, under the
            // section's own approved heading.
            return (
              <Faq
                key={section.id}
                items={(section.items ?? []) as unknown as { question: string; answer: string }[]}
                heading={section.title}
                t={t}
              />
            );
          }
          return <StackSection key={section.id} section={section} t={t} />;
        })}

        {cta ? (
          <section className="sr-section sr-closing">
            <a className="sr-primary" href="#tool">
              {cta.label}
            </a>
            {content.ctas
              .filter((c) => !c.primary)
              .map((c) => (
                <a key={c.href} className="sr-secondary" href={c.href}>
                  {c.label}
                </a>
              ))}
          </section>
        ) : null}
      </main>
      <SiteFooter config={config} />
    </>
  );
}
