import { SiteHeader, SiteFooter } from "./SiteChrome";
import { StackSection, Faq, RichBody } from "./blocks";
import { uiStringsFor, formatMessage } from "@/lib/ui-strings";
import type { NativeRouteProps } from "@/components/native/registry";

// The body every legal page is drawn with: a narrow reading column, the
// sections in the content's order, then the page's questions. Each page file
// under components/native is its own draft of this one layout; nothing here
// is shared with pages the design drew differently.
export default function LegalDoc({ content, config }: NativeRouteProps) {
  const t = uiStringsFor(config.language ?? "en");
  const schemaRecord = content.schema as unknown as Record<string, unknown> | undefined;
  const modified = typeof schemaRecord?.dateModified === "string" ? schemaRecord.dateModified : null;
  return (
    <>
      <SiteHeader config={config} />
      <main id="main" className="sr-doc">
        <header className="sr-doc-head">
          <h1 className="sr-doc-h1">{content.h1}</h1>
          {content.heroText ? <div className="sr-doc-lede"><RichBody body={content.heroText} /></div> : null}
          {modified ? (
            <p className="sr-doc-date">
              <time dateTime={modified}>{formatMessage(t.docUpdated, { date: modified })}</time>
            </p>
          ) : null}
        </header>
        {content.sections.map((s) => <StackSection key={s.id} section={s} t={t} />)}
        {content.faq?.length ? <Faq items={content.faq} t={t} /> : null}
      </main>
      <SiteFooter config={config} />
    </>
  );
}
