"use client";

// The clean-image tool: one report deck — drop zone on the left, one row per
// signal on the right, the conclusion and the download under them. The whole
// job runs in the browser: nothing uploads, no account is needed.

import { useCallback, useEffect, useRef, useState, type DragEvent } from "react";
import { formatMessage, type UiStrings } from "@/lib/ui-strings";
import ProExampleCard from "@/components/native/ProExampleCard";
import MomentUpgradeCard from "@/components/native/MomentUpgradeCard";
import LimitUpgradeCard from "@/components/native/LimitUpgradeCard";
import {
  cleanImage,
  detectCornerBadge,
  extOf,
  readScan,
  type CornerHit,
  type ImageFormat,
  type ScanReport,
} from "@/lib/clean-engine";

type Phase = "unscanned" | "ready" | "working" | "success" | "error";
type ErrorKind = "unsupported" | "toolarge" | "topixels" | "runtime";

// Free-plan limits, from the pricing contract's free tier: one image per
// job, 50 MB per file, 40 MP per image. Paid plans raise these; the limit
// notes point at /pricing/.
const FREE_MAX_BYTES = 50 * 1024 * 1024;
const FREE_MAX_PIXELS = 40_000_000;

type ResultState = {
  url: string;
  name: string;
  size: number;
  format: ImageFormat;
  repairSkipped: boolean;
};

function prettyBytes(n: number): string {
  if (n >= 1024 * 1024) return `${(n / (1024 * 1024)).toFixed(1)} MB`;
  if (n >= 1024) return `${Math.round(n / 1024)} KB`;
  return `${n} B`;
}

export default function CleanImageTool({ t, id = "tool" }: { t: UiStrings; id?: string }) {
  const [phase, setPhase] = useState<Phase>("unscanned");
  const [fileName, setFileName] = useState("");
  const [report, setReport] = useState<ScanReport | null>(null);
  const [cleanedRows, setCleanedRows] = useState(false);
  const [stage, setStage] = useState("");
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState<ResultState | null>(null);
  const [errorKind, setErrorKind] = useState<ErrorKind | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [batchNote, setBatchNote] = useState(false);
  const [sourceUrl, setSourceUrl] = useState("");
  const [exported, setExported] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);
  const scanRef = useRef<{
    parsed: unknown;
    bytes: Uint8Array;
    bitmap: ImageBitmap;
    report: ScanReport;
  } | null>(null);
  const urlsRef = useRef<string[]>([]);

  const rememberUrl = useCallback((url: string) => {
    urlsRef.current.push(url);
    return url;
  }, []);

  useEffect(() => {
    const urls = urlsRef.current;
    return () => urls.forEach((u) => URL.revokeObjectURL(u));
  }, []);

  const dataState =
    phase === "unscanned"
      ? "empty"
      : phase === "ready"
        ? "ready"
        : phase === "working"
          ? "working"
          : phase === "success"
            ? "success"
            : "error";

  const dropScan = useCallback(() => {
    if (scanRef.current) {
      scanRef.current.bitmap.close();
      scanRef.current = null;
    }
  }, []);

  const reset = useCallback(() => {
    urlsRef.current.forEach((u) => URL.revokeObjectURL(u));
    urlsRef.current = [];
    dropScan();
    setPhase("unscanned");
    setReport(null);
    setCleanedRows(false);
    setResult(null);
    setErrorKind(null);
    setProgress(0);
    setStage("");
    setFileName("");
    setBatchNote(false);
    setSourceUrl("");
    setExported(false);
    if (inputRef.current) inputRef.current.value = "";
  }, [dropScan]);

  const fail = useCallback(
    (kind: ErrorKind) => {
      dropScan();
      setErrorKind(kind);
      setPhase("error");
      setStage("");
      setProgress(0);
    },
    [dropScan]
  );

  const handleFile = useCallback(
    async (file: File | undefined | null) => {
      if (!file) return;
      reset();
      setFileName(file.name);
      setPhase("working");
      setStage(t.stageRead);
      setProgress(12);
      if (file.size > FREE_MAX_BYTES) {
        fail("toolarge");
        return;
      }
      let scan: { parsed: unknown; bytes: Uint8Array; bitmap: ImageBitmap; report: ScanReport };
      try {
        const outcome = await readScan(file);
        if (!outcome.ok) {
          fail(outcome.reason === "toolarge" ? "toolarge" : "unsupported");
          return;
        }
        scan = { parsed: outcome.parsed, bytes: outcome.bytes, bitmap: outcome.bitmap, report: outcome.report };
      } catch {
        fail("runtime");
        return;
      }
      scanRef.current = scan;
      if (scan.bitmap.width * scan.bitmap.height > FREE_MAX_PIXELS) {
        dropScan();
        fail("topixels");
        return;
      }
      setSourceUrl(rememberUrl(URL.createObjectURL(file)));
      setStage(t.stagePixels);
      setProgress(55);
      await new Promise((r) => setTimeout(r, 0));
      let corner: CornerHit | null = null;
      try {
        corner = detectCornerBadge(scan.bitmap);
      } catch {
        corner = null;
      }
      scan.report.corner = corner;
      setReport({ ...scan.report });
      setCleanedRows(false);
      setStage("");
      setProgress(0);
      setPhase("ready");
    },
    [fail, rememberUrl, reset, t.stagePixels, t.stageRead]
  );

  const startClean = useCallback(async () => {
    const scan = scanRef.current;
    if (!scan || phase === "working") return;
    setErrorKind(null);
    setPhase("working");
    setStage(t.stageRebuild);
    setProgress(65);
    await new Promise((r) => setTimeout(r, 0));
    try {
      if (scan.report.corner) {
        setStage(t.stageRepair);
        setProgress(82);
        await new Promise((r) => setTimeout(r, 0));
      }
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const outcome = await cleanImage(scan as any);
      const ext = extOf(outcome.format);
      const base = fileName.replace(/\.[^.]+$/, "") || "image";
      const url = rememberUrl(URL.createObjectURL(outcome.blob));
      setResult({ url, name: `${base}-clean.${ext}`, size: outcome.blob.size, format: outcome.format, repairSkipped: outcome.repairSkipped });
      setCleanedRows(true);
      setStage("");
      setProgress(0);
      setPhase("success");
    } catch {
      fail("runtime");
    }
  }, [fail, fileName, phase, rememberUrl, t.stageRebuild, t.stageRepair]);

  const onDrop = useCallback(
    (e: DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      setDragOver(false);
      const files = e.dataTransfer.files;
      if (files && files.length > 1) setBatchNote(true);
      const file = files && files[0];
      handleFile(file);
    },
    [handleFile]
  );

  const errorMessage =
    errorKind === "unsupported"
      ? t.errUnsupported
      : errorKind === "toolarge"
        ? formatMessage(t.errTooLarge, { limit: "50 MB" })
        : errorKind === "topixels"
          ? formatMessage(t.errTooDetailed, { limit: "40 MP" })
          : errorKind === "runtime"
            ? t.errRuntime
            : "";

  const rows: Array<{ key: string; label: string; verdict: { state: "found" | "notfound"; detail: string } | null }> = [
    { key: "synthid", label: t.signalSynthid, verdict: report ? report.synthid : null },
    { key: "c2pa", label: t.signalC2pa, verdict: report ? report.c2pa : null },
    { key: "exif", label: t.signalExif, verdict: report ? report.exif : null },
  ];

  const rowState = (verdict: { state: "found" | "notfound" } | null): string => {
    if (!verdict) return "unscanned";
    if (verdict.state === "notfound") return "notfound";
    return cleanedRows ? "removed" : "found";
  };
  const rowText = (verdict: { state: "found" | "notfound" } | null): string => {
    if (!verdict) return t.stateUnscanned;
    if (verdict.state === "notfound") return t.stateNotFound;
    return cleanedRows ? t.stateRemoved : t.stateFound;
  };

  const anyFound = report
    ? report.synthid.state === "found" || report.c2pa.state === "found" || report.exif.state === "found"
    : false;
  const cornerName = (c: CornerHit["corner"]): string =>
    c === "top-left"
      ? t.cornerNameTopLeft
      : c === "top-right"
        ? t.cornerNameTopRight
        : c === "bottom-left"
          ? t.cornerNameBottomLeft
          : t.cornerNameBottomRight;

  const preview = result?.url ?? sourceUrl;

  return (
    <>
    <section
      id={id}
      className="sr-tool"
      data-capability="clean-image"
      data-operation="clean-image"
      data-state={dataState}
      data-task-reason={
        errorKind === "unsupported"
          ? "unsupported_file"
          : errorKind === "toolarge"
            ? "file_too_large"
            : errorKind === "topixels"
              ? "image_too_large"
              : errorKind === "runtime"
                ? "runtime_error"
                : undefined
      }
    >
      <div className="sr-tool-body">
        <div className="sr-tool-lede">
        <div
          className={`sr-drop${dragOver ? " drag-over" : ""}`}
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={onDrop}
        >
          {preview && phase !== "error" ? (
            <figure className="sr-preview">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={preview} alt={result ? t.previewLabel : fileName} />
              <figcaption>{result ? t.previewLabel : fileName}</figcaption>
            </figure>
          ) : (
            <label className="sr-drop-prompt" htmlFor="sr-file">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
                <path d="M12 16V4m0 0l-4 4m4-4l4 4M4 20h16" />
              </svg>
              <span>{t.dropTitle}</span>
              <span className="sr-choose">{t.chooseImage}</span>
              <span className="sr-formats">{t.formatsNote}</span>
            </label>
          )}
          <input
            ref={inputRef}
            id="sr-file"
            type="file"
            name="sr-file"
            data-tool-input="sr-file"
            aria-label={t.dropzoneLabel}
            accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp"
            className="sr-file-input"
            onChange={(e) => handleFile(e.target.files && e.target.files[0])}
          />
        </div>
        </div>

        <div className="sr-signal-rows" aria-live="polite">
          {rows.map((row) => (
            <div key={row.key} className="sr-slot" data-state={rowState(row.verdict)} data-signal={row.key}>
              <span className="sr-dot" aria-hidden="true" />
              <span className="sr-slot-label">{row.label}</span>
              <span className="sr-slot-state">{rowText(row.verdict)}</span>
            </div>
          ))}
          {report?.corner && !cleanedRows ? (
            <div className="sr-slot sr-slot-corner" data-state="found">
              <span className="sr-dot" aria-hidden="true" />
              <span className="sr-slot-label">{t.cornerFound}</span>
              <span className="sr-slot-state">{cornerName(report.corner.corner)}</span>
            </div>
          ) : null}
          {phase === "working" ? (
            <div className="sr-progress">
              <p className="sr-stage">{stage}</p>
              <div className="sr-bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress}>
                <div className="sr-bar-fill" style={{ width: `${progress}%` }} />
              </div>
            </div>
          ) : null}
          {errorMessage ? (
            <p className="sr-error" role="alert">
              {errorMessage}
            </p>
          ) : null}
          {errorKind === "toolarge" || errorKind === "topixels" ? (
            <p className="sr-fineprint">
              <a href="/pricing/">{t.planRaiseNote}</a>
            </p>
          ) : null}
          {batchNote && errorKind === null ? (
            <p className="sr-fineprint">
              {t.batchNoteLine} <a href="/pricing/">{t.planRaiseNote}</a>
            </p>
          ) : null}
          {errorKind === "toolarge" || errorKind === "topixels" || (batchNote && errorKind === null) ? (
            <LimitUpgradeCard t={t} title={errorKind ? errorMessage : t.batchNoteLine} />
          ) : null}
          {errorKind !== null ? (
            <div className="sr-retry-row">
              <button className="sr-secondary" type="button" onClick={() => (errorKind === "runtime" && scanRef.current ? startClean() : reset())}>
                {errorKind === "runtime" && scanRef.current ? t.startReady : t.cleanAnother}
              </button>
            </div>
          ) : null}
        </div>
      </div>

      {phase === "success" && result ? (
        <div className="sr-result" data-tool-output>
          <p className="sr-conclusion">
            {anyFound ? t.conclusionFound : t.conclusionClean}
            {report?.corner ? (
              <>
                {" · "}
                {t.cornerFound} ({cornerName(report.corner.corner)})
              </>
            ) : (
              <>
                {" · "}
                {t.cornerNotFound}
              </>
            )}
            {report && report.metaBytes > 0 ? (
              <>
                {" · "}
                {t.metaStripped}{" "}
                {prettyBytes(report.metaBytes)}
              </>
            ) : null}
          </p>
          <div className="sr-result-row">
            <a
              className="ss-primary"
              href={result.url}
              download={result.name}
              data-tool-download={extOf(result.format)}
              onClick={() => setExported(true)}
            >
              {t.downloadClean}
            </a>
            <span className="sr-size">
              {report?.width}×{report?.height} · {prettyBytes(result.size)}
            </span>
            <button className="sr-linklike" type="button" onClick={reset}>
              {t.cleanAnother}
            </button>
          </div>
          {result.repairSkipped ? <p className="sr-fineprint">{t.repairUnavailable}</p> : null}
          <p className="sr-fineprint">
            {t.feedbackInvite} <a href="/contact/">{t.feedbackLink}</a>
          </p>
          <p className="sr-fineprint">{t.synthidHint}</p>
          <MomentUpgradeCard t={t} moment="result" />
          {exported ? <MomentUpgradeCard t={t} moment="export" /> : null}
        </div>
      ) : (
        <div className="sr-tool-actions">
          <button
            className="ss-primary"
            type="button"
            data-tool-action="start"
            aria-disabled={phase === "ready" ? undefined : "true"}
            aria-busy={phase === "working" ? "true" : undefined}
            onClick={() => {
              if (phase === "ready") startClean();
              else inputRef.current?.click();
            }}
          >
            {phase === "working" ? (report ? t.startWorking : t.scanWorking) : phase === "ready" ? t.startReady : t.startNotReady}
          </button>
        </div>
      )}
      <p className="sr-fineprint">
        {t.freeLimitNote} <a href="/pricing/">{t.planRaiseNote}</a>
      </p>
    </section>
    <ProExampleCard t={t} />
    </>
  );
}
