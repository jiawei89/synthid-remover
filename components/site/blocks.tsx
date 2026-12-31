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

/** The scannable points list: each item is a card — the bold lead on top,
 *  then each sentence of the body on its own short muted line, so a long
 *  item is still scanned line by line instead of read as one wall. */
export function PointsList({ items }: { items: { title: string; body: string }[] }) {
  return (
    <ul className="sr-points">
      {items.map((item) => (
        <li key={item.title}>
          <strong>{item.title}</strong>
          {pointLines(item.body).map((line, index) => (
            <span key={index}><RichBody body={line} /></span>
          ))}
        </li>
      ))}
    </ul>
  );
}

/** Splits a body at sentence boundaries (a capital, quote or link opener
 *  after .!?), one short line per sentence. This site's copy never puts
 *  ". " inside a link text, so a split cannot break a link token. */
function pointLines(body: string): string[] {
  return body.split(/(?<=[.!?])\s+(?=[A-Z"'\[])/);
}

/** A full-width prose band: heading, body, optional numbered steps. `id`
 *  gives the band its jump anchor when the section's own id is not the one
 *  links point at (the home's how-it-works band). `figure` puts a drawn
 *  figure in a right column beside the prose, on the layout kit's sr-cols
 *  grid — used where a long prose stretch needs something for the eye. */
export function Band({ section, t, id, figure }: { section: PageSection; t: UiStrings; id?: string; figure?: ReactNode }) {
  const inner = (
    <>
        <h2>{section.title}</h2>
        {section.body ? <div className="sr-prose"><RichBody body={section.body} /></div> : null}
        {section.items?.length ? <PointsList items={section.items} /> : null}
        {section.table ? <DataTable table={section.table} t={t} /> : null}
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
        {section.closing ? <div className="sr-prose"><RichBody body={section.closing} /></div> : null}
    </>
  );
  return (
    <section className="sr-section" id={id}>
      <div className="sr-band">
        {figure ? (
          <div className="sr-cols sr-band-cols">
            <div className="sr-band-main">{inner}</div>
            <div className="sr-band-aside">{figure}</div>
          </div>
        ) : inner}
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
      {section.items?.length ? <PointsList items={section.items} /> : null}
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

/** The page's FAQ: question rows that open in place. `heading` overrides the
 *  default heading when a section carries the FAQ's own approved title. */
export function Faq({ items, t, heading }: { items: { question: string; answer: string }[]; t: UiStrings; heading?: string }) {
  if (!items.length) return null;
  return (
    <section className="sr-section">
      <h2 className="sr-faq-heading">{heading ?? t.faqHeading}</h2>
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
            <stop offset="0" stopColor="#2C425A" stopOpacity="1" />
            <stop offset="1" stopColor="#2C425A" stopOpacity="0.15" />
          </linearGradient>
        </defs>
        <g>
          <rect x="40" y="64" width="420" height="52" rx="10" fill="url(#band-fade)" />
          <rect x="40" y="64" width="14" height="52" rx="7" fill="#E5A73B" />
          <circle cx="86" cy="90" r="7" fill="#E5A73B" />
          <rect x="104" y="82" width="150" height="4" rx="2" fill="#3D5470" />
          <rect x="104" y="94" width="92" height="4" rx="2" fill="#3D5470" />

          <rect x="40" y="150" width="360" height="52" rx="10" fill="url(#band-fade)" />
          <rect x="40" y="150" width="14" height="52" rx="7" fill="#3FB374" />
          <circle cx="86" cy="176" r="7" fill="#3FB374" />
          <rect x="104" y="168" width="110" height="4" rx="2" fill="#3D5470" />

          <rect x="40" y="236" width="300" height="52" rx="10" fill="url(#band-fade)" />
          <rect x="40" y="236" width="14" height="52" rx="7" fill="#3D5470" />
          <circle cx="86" cy="262" r="7" fill="#3D5470" />
          <rect x="104" y="254" width="70" height="4" rx="2" fill="#3D5470" />
        </g>
        <g fill="none" strokeLinecap="square">
          <path d="M420 330 h96 M516 330 v96" stroke="#E5A73B" strokeWidth="7" />
          <path d="M468 330 v26 M516 376 h-26" stroke="#182B3D" strokeWidth="10" />
        </g>
      </svg>
      <figcaption>{caption}</figcaption>
    </figure>
  );
}

/** The rights figure, drawn in code: the fair-use gate the acceptable-use
 *  rules set — one's own images pass, someone else's work stops. Shown
 *  beside the Gemini page's limits band so the eye lands on the rule. */
export function FairUseFigure({ caption }: { caption: string }) {
  const font = `"Figtree", system-ui, sans-serif`;
  return (
    <figure className="sr-figure sr-figure-inset">
      <svg viewBox="0 0 560 300" role="img" aria-label="The fair-use gate: images you made or have the rights to pass, someone else's work stops">
        <text x="32" y="46" fontFamily={font} fontSize="12" fontWeight="700" letterSpacing="2.5" fill="#E5A73B">RIGHTS CHECK</text>
        <text x="528" y="46" fontFamily={font} fontSize="12" fill="#A9BCCB" textAnchor="end">before you clean</text>
        <rect x="32" y="64" width="496" height="84" rx="9" fill="#22374D" />
        <rect x="32" y="64" width="4" height="84" rx="2" fill="#3FB374" />
        <text x="56" y="100" fontFamily={font} fontSize="15" fontWeight="700" fill="#E9F0F6">An image you made,</text>
        <text x="56" y="122" fontFamily={font} fontSize="15" fontWeight="700" fill="#E9F0F6">or have the rights to</text>
        <circle cx="466" cy="106" r="16" fill="none" stroke="#3FB374" strokeWidth="3" />
        <path d="M458 106 l6 7 l11 -14" fill="none" stroke="#3FB374" strokeWidth="3" strokeLinecap="square" />
        <rect x="32" y="168" width="496" height="84" rx="9" fill="#22374D" />
        <rect x="32" y="168" width="4" height="84" rx="2" fill="#E5A73B" />
        <text x="56" y="204" fontFamily={font} fontSize="15" fontWeight="700" fill="#E9F0F6">Someone else&apos;s work,</text>
        <text x="56" y="226" fontFamily={font} fontSize="15" fontWeight="700" fill="#E9F0F6">or a picture you may not clean</text>
        <circle cx="466" cy="210" r="16" fill="none" stroke="#E5A73B" strokeWidth="3" />
        <path d="M455 199 l22 22" stroke="#E5A73B" strokeWidth="3" strokeLinecap="square" />
      </svg>
      <figcaption>{caption}</figcaption>
    </figure>
  );
}

/** The report figure, drawn in code: the tool's own scan report — one slot
 *  row per signal, found marks in the accent colour — then the clean file.
 *  Shown beside the home's how-it-works band so the eye lands on what the
 *  four steps produce. */
export function ScanReportFigure({ caption }: { caption: string }) {
  const font = `"Figtree", system-ui, sans-serif`;
  const rows: Array<{ label: string; state: string; found: boolean }> = [
    { label: "SynthID watermark", state: "FOUND", found: true },
    { label: "C2PA content credentials", state: "ATTACHED", found: true },
    { label: "EXIF / XMP metadata", state: "ATTACHED", found: true },
    { label: "Visible corner watermark", state: "VISIBLE", found: true },
  ];
  return (
    <figure className="sr-figure sr-figure-inset">
      <svg viewBox="0 0 560 436" role="img" aria-label="The tool's scan report: SynthID watermark, C2PA credentials, EXIF metadata and a visible corner watermark found, then the clean file ready">
        <text x="32" y="46" fontFamily={font} fontSize="12" fontWeight="700" letterSpacing="2.5" fill="#E5A73B">SCAN REPORT</text>
        <text x="528" y="46" fontFamily={font} fontSize="12" fill="#A9BCCB" textAnchor="end">sample-photo.png</text>
        {rows.map((row, i) => {
          const y = 64 + i * 64;
          return (
            <g key={row.label}>
              <rect x="32" y={y} width="496" height="52" rx="9" fill="#22374D" />
              <rect x="32" y={y} width="4" height="52" rx="2" fill="#E5A73B" />
              <circle cx="56" cy={y + 26} r="5" fill="#E5A73B" />
              <text x="72" y={y + 31} fontFamily={font} fontSize="15" fill="#E9F0F6">{row.label}</text>
              <text x="512" y={y + 30} fontFamily={font} fontSize="11" fontWeight="700" letterSpacing="1.5" fill="#E5A73B" textAnchor="end">{row.state}</text>
            </g>
          );
        })}
        <text x="32" y="348" fontFamily={font} fontSize="12" fontWeight="700" letterSpacing="2.5" fill="#3FB374">AFTER CLEAN</text>
        <g>
          <rect x="32" y="360" width="496" height="52" rx="9" fill="#22374D" />
          <rect x="32" y="360" width="4" height="52" rx="2" fill="#3FB374" />
          <circle cx="56" cy="386" r="5" fill="#3FB374" />
          <text x="72" y="391" fontFamily={font} fontSize="15" fill="#E9F0F6">Clean file · corner repaired</text>
          <text x="512" y="390" fontFamily={font} fontSize="11" fontWeight="700" letterSpacing="1.5" fill="#3FB374" textAnchor="end">READY</text>
        </g>
      </svg>
      <figcaption>{caption}</figcaption>
    </figure>
  );
}

/** The worked-examples figure, drawn in code: twin before/after panels of
 *  the same file — the corner badge and the metadata tags present before,
 *  gone after. Shown with the worked examples so the eye sees the shape of
 *  the job the examples walk through. */
export function TwinPanelsFigure({ caption }: { caption: string }) {
  const font = `"Figtree", system-ui, sans-serif`;
  return (
    <figure className="sr-figure sr-figure-inset">
      <svg viewBox="0 0 560 300" role="img" aria-label="Twin panels of the same image: before, the corner badge and metadata tags are present; after, they are gone and the corner is repaired">
        <g>
          <rect x="24" y="56" width="248" height="180" rx="12" fill="#22374D" />
          <text x="24" y="42" fontFamily={font} fontSize="12" fontWeight="700" letterSpacing="2.5" fill="#E5A73B">BEFORE</text>
          <circle cx="196" cy="112" r="18" fill="#3D5470" />
          <path d="M24 202 L96 136 L148 180 L200 152 L272 202 Z" fill="#2C425A" />
          <g fill="none" strokeLinecap="square">
            <path d="M234 206 h30 M264 206 v30" stroke="#E5A73B" strokeWidth="6" />
          </g>
          <circle cx="239" cy="212" r="4" fill="#E5A73B" />
          <rect x="40" y="214" width="80" height="20" rx="10" fill="#354A62" />
          <text x="50" y="228" fontFamily={font} fontSize="10" fontWeight="700" fill="#E9F0F6">C2PA</text>
          <rect x="128" y="214" width="68" height="20" rx="10" fill="#354A62" />
          <text x="140" y="228" fontFamily={font} fontSize="10" fontWeight="700" fill="#E9F0F6">XMP</text>
        </g>
        <g>
          <rect x="288" y="56" width="248" height="180" rx="12" fill="#22374D" />
          <text x="288" y="42" fontFamily={font} fontSize="12" fontWeight="700" letterSpacing="2.5" fill="#3FB374">AFTER</text>
          <circle cx="460" cy="112" r="18" fill="#3D5470" />
          <path d="M288 202 L360 136 L412 180 L464 152 L536 202 Z" fill="#2C425A" />
          <g fill="none" strokeLinecap="square">
            <path d="M498 206 h30 M528 206 v30" stroke="#3FB374" strokeWidth="6" />
          </g>
          <rect x="304" y="214" width="86" height="20" rx="10" fill="#1B2E41" />
          <text x="314" y="228" fontFamily={font} fontSize="10" fontWeight="700" fill="#A9BCCB">no tags</text>
          <rect x="398" y="214" width="76" height="20" rx="10" fill="#1B2E41" />
          <text x="410" y="228" fontFamily={font} fontSize="10" fontWeight="700" fill="#A9BCCB">clean</text>
        </g>
      </svg>
      <figcaption>{caption}</figcaption>
    </figure>
  );
}

/** The reverse-check figure, drawn in code: the three layers a
 *  SynthID-carrying file can still hold — the metadata block, the visible
 *  corner mark, the invisible pixel pattern — stacked in check order. Shown
 *  beside the reverse page's signals column. */
export function ThreeSignalFigure({ caption }: { caption: string }) {
  const font = `"Figtree", system-ui, sans-serif`;
  const layers: Array<{ label: string; hint: string; colour: string }> = [
    { label: "Metadata block", hint: "EXIF · XMP · C2PA", colour: "#E5A73B" },
    { label: "Visible corner mark", hint: "the badge itself", colour: "#E5A73B" },
    { label: "Invisible pixel pattern", hint: "the SynthID signal", colour: "#3FB374" },
  ];
  return (
    <figure className="sr-figure">
      <svg viewBox="0 0 480 300" role="img" aria-label="Three stacked layers of a SynthID-carrying file: the metadata block, the visible corner mark, and the invisible pixel pattern">
        <text x="24" y="36" fontFamily={font} fontSize="12" fontWeight="700" letterSpacing="2.5" fill="#E5A73B">THREE SIGNALS</text>
        <text x="456" y="36" fontFamily={font} fontSize="12" fill="#A9BCCB" textAnchor="end">what a scan reads</text>
        {layers.map((layer, i) => {
          const y = 56 + i * 76;
          return (
            <g key={layer.label}>
              <rect x="24" y={y} width="432" height="60" rx="10" fill="#22374D" />
              <rect x="24" y={y} width="4" height="60" rx="2" fill={layer.colour} />
              <circle cx="50" cy={y + 30} r="5" fill={layer.colour} />
              <text x="66" y={y + 26} fontFamily={font} fontSize="15" fontWeight="700" fill="#E9F0F6">{layer.label}</text>
              <text x="66" y={y + 46} fontFamily={font} fontSize="12" fill="#A9BCCB">{layer.hint}</text>
            </g>
          );
        })}
      </svg>
      <figcaption>{caption}</figcaption>
    </figure>
  );
}
