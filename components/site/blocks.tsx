import type { ReactNode } from "react";
import type { PageSection, PageTable, PageImage } from "@/lib/content";
import { formatMessage, type UiStrings } from "@/lib/ui-strings";

/** Renders a body string: paragraphs split on blank lines, [text](href)
 *  links kept live (external links open in a new tab). Approved copy is
 *  rendered verbatim — no rewriting here. */
export function RichBody({ body }: { body: string }) {
  const paragraphs = body.split(/\n\n+/);
  return (
    <>
      {paragraphs.map((paragraph, index) => (
        <p key={index}>{inlineLinks(paragraph, index)}</p>
      ))}
    </>
  );
}

function inlineLinks(body: string, keyBase: number): ReactNode[] {
  const parts: ReactNode[] = [];
  // **bold** spans and [text](href) links, in one pass so the two nest
  // neither way.
  const token = /\*\*([^*]+)\*\*|\[([^\]]+)\]\(([^)\s]+)\)/g;
  let last = 0;
  let match: RegExpExecArray | null;
  let k = 0;
  while ((match = token.exec(body))) {
    if (match.index > last) parts.push(body.slice(last, match.index));
    if (match[1] !== undefined) {
      parts.push(<strong key={`${keyBase}-b-${k++}`}>{match[1]}</strong>);
    } else {
      const href = match[3];
      const external = /^https?:\/\//i.test(href);
      parts.push(
        <a key={`${keyBase}-${k++}`} href={href} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
          {match[2]}
        </a>,
      );
    }
    last = match.index + match[0].length;
  }
  if (last < body.length) parts.push(body.slice(last));
  return parts;
}

/** A full-width prose band: heading, body, optional numbered steps. `id`
 *  gives the band its jump anchor when the section's own id is not the one
 *  links point at (the home's how-it-works band). */
export function Band({ section, t, id }: { section: PageSection; t: UiStrings; id?: string }) {
  return (
    <section className="sr-section" id={id}>
      <div className="sr-band">
        <h2>{section.title}</h2>
        {section.body ? <div className="sr-prose"><RichBody body={section.body} /></div> : null}
        {section.items?.length && section.table && section.items.length >= 2 ? (
          <>
            <ul className="sr-points">
              {section.items.slice(0, Math.ceil(section.items.length / 2)).map((item) => (
                <li key={item.title}>
                  <strong>{item.title}</strong>
                  <span><RichBody body={item.body} /></span>
                </li>
              ))}
            </ul>
            <DataTable table={section.table} t={t} />
            <ul className="sr-points">
              {section.items.slice(Math.ceil(section.items.length / 2)).map((item) => (
                <li key={item.title}>
                  <strong>{item.title}</strong>
                  <span><RichBody body={item.body} /></span>
                </li>
              ))}
            </ul>
          </>
        ) : null}
        {section.items?.length && !(section.table && section.items.length >= 2) ? (
          <ul className="sr-points">
            {section.items.map((item) => (
              <li key={item.title}>
                <strong>{item.title}</strong>
                <span><RichBody body={item.body} /></span>
              </li>
            ))}
          </ul>
        ) : null}
        {section.steps?.length ? (
          <ol className="sr-steps">
            {section.steps.map((step) => (
              <li key={step.title}>
                <strong>{step.title}</strong>
                <span><RichBody body={step.body} /></span>
              </li>
            ))}
          </ol>
        ) : null}
        {section.table && !(section.items?.length && section.items.length >= 2) ? (
          <DataTable table={section.table} t={t} />
        ) : null}
        {section.closing ? <div className="sr-prose"><RichBody body={section.closing} /></div> : null}
      </div>
    </section>
  );
}

/** The 7/5 row: the section stack on the left, one figure on the right. */
export function ColsRow({ left, figure }: { left: ReactNode; figure?: ReactNode }) {
  return (
    <section className="sr-section">
      <div className="sr-cols">
        <div className="sr-stack">{left}</div>
        <div className="sr-aside">{figure}</div>
      </div>
    </section>
  );
}

/** One prose section inside the stack. */
export function StackSection({ section, t }: { section: PageSection; t: UiStrings }) {
  return (
    <article className="sr-block" id={section.id}>
      <h2>{section.title}</h2>
      <div className="sr-prose"><RichBody body={section.body} /></div>
      {section.steps?.length ? (
        <ol className="sr-steps-list">
          {section.steps.map((step) => (
            <li key={step.title}>
              <strong>{step.title}</strong>
              <span><RichBody body={step.body} /></span>
            </li>
          ))}
        </ol>
      ) : null}
      {section.items?.length ? (
        <ul className="sr-points">
          {section.items.map((item) => (
            <li key={item.title}>
              <strong>{item.title}</strong>
              <span><RichBody body={item.body} /></span>
            </li>
          ))}
        </ul>
      ) : null}
      {section.table ? <DataTable table={section.table} t={t} /> : null}
    </article>
  );
}

export function DataTable({ table, t }: { table: PageTable; t: UiStrings }) {
  return (
    <figure className="sr-table-fig">
      <table className="sr-table">
        {table.caption ? <caption>{table.caption}</caption> : null}
        <thead>
          <tr>{table.columns.map((column) => <th scope="col" key={column}>{column}</th>)}</tr>
        </thead>
        <tbody>
          {table.rows.map((row, i) => (
            <tr key={i}>
              {row.cells.map((cell, j) => <td key={j}>{cell}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
      {table.lastCheckedAt ? (
        <figcaption className="sr-table-checked">
          <time dateTime={table.lastCheckedAt}>{formatMessage(t.tableChecked, { date: table.lastCheckedAt })}</time>
        </figcaption>
      ) : null}
    </figure>
  );
}

/** The page's FAQ: question rows that open in place. */
export function Faq({ items, t }: { items: { question: string; answer: string }[]; t: UiStrings }) {
  if (!items.length) return null;
  return (
    <section className="sr-section">
      <h2 className="sr-faq-heading">{t.faqHeading}</h2>
      <div className="sr-faq">
        {items.map((item) => (
          <details key={item.question}>
            <summary>{item.question}</summary>
            <div className="sr-prose"><RichBody body={item.answer} /></div>
          </details>
        ))}
      </div>
    </section>
  );
}

/** The closing action: the page's last block, one button doing the tool's own
 *  verb, pointing at this page's tool. */
export function Closing({ section, cta, href }: { section: PageSection; cta: { label: string }; href: string }) {
  return (
    <section className="sr-closing" id={section.id}>
      <h2>{section.title}</h2>
      <div className="sr-prose sr-closing-prose"><RichBody body={section.body} /></div>
      <a className="sr-primary" href={href}>{cta.label}</a>
    </section>
  );
}

/** The home's aside figure, drawn in code: scan bands fading out beside the
 *  broken corner bracket. Proves "one band per signal, the corner repaired". */
export function SignalBandsFigure({ caption }: { caption: string }) {
  return (
    <figure className="sr-figure">
      <svg viewBox="0 0 560 400" role="img" aria-label="Horizontal scan bands fading out beside a broken corner bracket">
        <defs>
          <linearGradient id="band-fade" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#1E3F4B" stopOpacity="1" />
            <stop offset="1" stopColor="#1E3F4B" stopOpacity="0.15" />
          </linearGradient>
        </defs>
        <g>
          <rect x="40" y="64" width="420" height="52" rx="10" fill="url(#band-fade)" />
          <rect x="40" y="64" width="14" height="52" rx="7" fill="#F2A33C" />
          <circle cx="86" cy="90" r="7" fill="#F2A33C" />
          <rect x="104" y="82" width="150" height="4" rx="2" fill="#2C4B57" />
          <rect x="104" y="94" width="92" height="4" rx="2" fill="#2C4B57" />

          <rect x="40" y="150" width="360" height="52" rx="10" fill="url(#band-fade)" />
          <rect x="40" y="150" width="14" height="52" rx="7" fill="#7ADFC8" />
          <circle cx="86" cy="176" r="7" fill="#7ADFC8" />
          <rect x="104" y="168" width="110" height="4" rx="2" fill="#2C4B57" />

          <rect x="40" y="236" width="300" height="52" rx="10" fill="url(#band-fade)" />
          <rect x="40" y="236" width="14" height="52" rx="7" fill="#2C4B57" />
          <circle cx="86" cy="262" r="7" fill="#2C4B57" />
          <rect x="104" y="254" width="70" height="4" rx="2" fill="#2C4B57" />
        </g>
        <g fill="none" strokeLinecap="square">
          <path d="M420 330 h96 M516 330 v96" stroke="#F2A33C" strokeWidth="7" />
          <path d="M468 330 v26 M516 376 h-26" stroke="#0F222B" strokeWidth="10" />
        </g>
      </svg>
      <figcaption>{caption}</figcaption>
    </figure>
  );
}
