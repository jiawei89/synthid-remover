// Small code-drawn figures used beside the bilingual (zh-CN) guide sections
// on the home and Gemini pages. Every visible string comes from the page
// content (content/zh-figures.json, an approved-copy file), so the "en"
// site's code admission sees no hard-coded foreign-language UI text. They
// reuse the site's own tokens (surface, amber accent, ok/bad) and the
// "signal slot report row" motif: dark panels, no hairlines, no purple.
import figureCopy from "@/content/zh-figures.json";

type Row = { label: string; value: string; tone?: string };

const FIGURES = figureCopy.figures;

function FigureShell({ caption, children }: { caption: string; children: React.ReactNode }) {
  return (
    <figure className="sr-fig">
      {children}
      <figcaption>{caption}</figcaption>
    </figure>
  );
}

function SlotRow({ row }: { row: Row }) {
  const toneClass =
    row.tone === "bad"
      ? " sr-fig-val--bad"
      : row.tone === "ok"
        ? " sr-fig-val--ok"
        : row.tone === "accent"
          ? " sr-fig-val--accent"
          : "";
  return (
    <div className="sr-fig-row">
      <span className="sr-fig-label">{row.label}</span>
      <span className={`sr-fig-val${toneClass}`}>{row.value}</span>
    </div>
  );
}

function FigHead({ text }: { text: string }) {
  return <div className="sr-fig-head">{text}</div>;
}

/** Three-step flow — beside the "answer first" section on the home page. */
export function ThreeStepsFigure({ caption }: { caption?: string }) {
  const data = FIGURES.threeSteps;
  return (
    <FigureShell caption={caption ?? data.caption}>
      <div className="sr-fig-panel">
        {data.steps.map((value, i) => (
          <div key={value} className="sr-fig-row">
            <span className="sr-fig-num">{String(i + 1).padStart(2, "0")}</span>
            <span className="sr-fig-val sr-fig-val--accent">{value}</span>
            <span className="sr-fig-label">{data.notes[i]}</span>
          </div>
        ))}
      </div>
    </FigureShell>
  );
}

/** Before/after scan-report comparison — the real report fields the tool shows. */
export function BeforeAfterFigure({ caption }: { caption?: string }) {
  const data = FIGURES.beforeAfter;
  return (
    <FigureShell caption={caption ?? data.caption}>
      <div className="sr-fig-panel">
        <FigHead text={data.beforeLabel} />
        {data.before.map((r) => (
          <SlotRow key={r.label} row={r} />
        ))}
      </div>
      <div className="sr-fig-arrow" aria-hidden="true">
        {data.action}
      </div>
      <div className="sr-fig-panel">
        <FigHead text={data.afterLabel} />
        {data.after.map((r) => (
          <SlotRow key={r.label} row={r} />
        ))}
      </div>
    </FigureShell>
  );
}

/** Post-clean self-check list — beside the verification sections. */
export function VerifyFigure({ caption }: { caption?: string }) {
  const data = FIGURES.verify;
  return (
    <FigureShell caption={caption ?? data.caption}>
      <div className="sr-fig-panel">
        {data.checks.map((r) => (
          <div key={r.value} className="sr-fig-row">
            <span className="sr-fig-num">{r.label}</span>
            <span className="sr-fig-val">{r.value}</span>
          </div>
        ))}
      </div>
    </FigureShell>
  );
}

/** The two Gemini marks — beside the badge-vs-SynthID section. */
export function GeminiMarksFigure({ caption }: { caption?: string }) {
  const data = FIGURES.geminiMarks;
  return (
    <FigureShell caption={caption ?? data.caption}>
      <div className="sr-fig-panel">
        <FigHead text={data.marksLabel} />
        {data.marks.map((r) => (
          <SlotRow key={r.label} row={r} />
        ))}
      </div>
      <div className="sr-fig-panel">
        <FigHead text={data.doneLabel} />
        {data.done.map((r) => (
          <SlotRow key={r.label} row={r} />
        ))}
      </div>
    </FigureShell>
  );
}
