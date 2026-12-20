// The clean-image engine: parse, detect, rebuild.
//
// Byte-level metadata strip keeps every pixel and every compression artifact
// exactly as they were — the file is rebuilt from its own bytes with the
// metadata chunks/segments left out. The visible corner watermark is the only
// case that touches pixels (canvas repair), and it re-encodes only then.
//
// Nothing here uploads anything: every function runs on bytes or a bitmap the
// caller already holds in the browser.

export type ImageFormat = "png" | "jpeg" | "webp";

export type SignalVerdict = { state: "found" | "notfound"; detail: string };

export type CornerHit = { corner: "top-left" | "top-right" | "bottom-left" | "bottom-right"; x: number; y: number; w: number; h: number };

export type ScanReport = {
  format: ImageFormat;
  width: number;
  height: number;
  synthid: SignalVerdict;
  c2pa: SignalVerdict;
  exif: SignalVerdict;
  corner: CornerHit | null;
  metaBytes: number;
};

export type MetaBlock = { kind: string; bytes: Uint8Array; text?: string };

type PngChunk = { type: string; start: number; end: number; data: Uint8Array };
type JpegSegment = { marker: number; start: number; end: number; payload: Uint8Array };
type RiffChunk = { type: string; start: number; end: number; data: Uint8Array };

export type ParsedImage =
  | { format: "png"; width: number; height: number; chunks: PngChunk[]; metaBlocks: MetaBlock[] }
  | { format: "jpeg"; width: number; height: number; segments: JpegSegment[]; metaBlocks: MetaBlock[] }
  | { format: "webp"; width: number; height: number; chunks: RiffChunk[]; metaBlocks: MetaBlock[] };

export const MAX_FILE_BYTES = 200 * 1024 * 1024;

const SYNTHID_RE = /synth[_]?id|deepmind|made with google/i;
const C2PA_RE = /c2pa|jumb|content\s?credentials/i;

export function detectFormat(bytes: Uint8Array): ImageFormat | null {
  if (bytes.length < 12) return null;
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return "png";
  if (bytes[0] === 0xff && bytes[1] === 0xd8) return "jpeg";
  const riff = String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3]);
  const webp = String.fromCharCode(bytes[8], bytes[9], bytes[10], bytes[11]);
  if (riff === "RIFF" && webp === "WEBP") return "webp";
  return null;
}

export function mimeOf(format: ImageFormat): string {
  return format === "png" ? "image/png" : format === "jpeg" ? "image/jpeg" : "image/webp";
}

export function extOf(format: ImageFormat): string {
  return format === "png" ? "png" : format === "jpeg" ? "jpg" : "webp";
}

function textOf(bytes: Uint8Array, cap = 400000): string {
  const n = Math.min(bytes.length, cap);
  let out = "";
  const STEP = 8192;
  for (let i = 0; i < n; i += STEP) {
    const end = Math.min(i + STEP, n);
    let chunk = "";
    for (let j = i; j < end; j++) chunk += String.fromCharCode(bytes[j]);
    out += chunk;
  }
  return out;
}

function utf8Text(bytes: Uint8Array, cap = 200000): string {
  try {
    return new TextDecoder("utf-8", { fatal: false }).decode(bytes.subarray(0, cap));
  } catch {
    return textOf(bytes, cap);
  }
}

// ---------------------------------------------------------------- parsers

const PNG_META = new Set(["tEXt", "zTXt", "iTXt", "eXIf", "caBX"]);
const PNG_DROP = new Set(["tEXt", "zTXt", "iTXt", "eXIf", "caBX"]);

export function parsePng(bytes: Uint8Array): ParsedImage | null {
  if (bytes.length < 8) return null;
  if (!(bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47)) return null;
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const chunks: PngChunk[] = [];
  const metaBlocks: MetaBlock[] = [];
  let width = 0;
  let height = 0;
  let sawIHDR = false;
  let off = 8;
  while (off + 12 <= bytes.length) {
    const len = dv.getUint32(off);
    const type = textOf(bytes.subarray(off + 4, off + 8));
    const dataStart = off + 8;
    const dataEnd = dataStart + len;
    if (dataEnd + 4 > bytes.length) return null;
    const data = bytes.subarray(dataStart, dataEnd);
    if (type === "IHDR") {
      if (len < 13) return null;
      width = dv.getUint32(dataStart);
      height = dv.getUint32(dataStart + 4);
      sawIHDR = true;
    }
    if (PNG_META.has(type)) {
      metaBlocks.push({ kind: type, bytes: data, text: type === "zTXt" || type === "eXIf" ? undefined : utf8Text(data) });
    }
    chunks.push({ type, start: off, end: dataEnd + 4, data });
    if (type === "IEND") break;
    off = dataEnd + 4;
  }
  if (!sawIHDR) return null;
  return { format: "png", width, height, chunks, metaBlocks };
}

export function parseJpeg(bytes: Uint8Array): ParsedImage | null {
  if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) return null;
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const segments: JpegSegment[] = [];
  const metaBlocks: MetaBlock[] = [];
  let width = 0;
  let height = 0;
  let sawSOF = false;
  let off = 2;
  while (off + 4 <= bytes.length) {
    if (bytes[off] !== 0xff) {
      off += 1;
      continue;
    }
    const marker = bytes[off + 1];
    if (marker === 0xff) {
      off += 1;
      continue;
    }
    if (marker === 0xd9) {
      segments.push({ marker, start: off, end: off + 2, payload: bytes.subarray(off, off + 2) });
      off += 2;
      break;
    }
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      off += 2;
      continue;
    }
    if (off + 4 > bytes.length) break;
    const len = dv.getUint16(off + 2);
    const end = off + 2 + len;
    if (end > bytes.length) return null;
    const payload = bytes.subarray(off + 4, end);
    if (marker === 0xda) {
      // Start of scan: everything up to the final EOI is picture data.
      let eoi = bytes.length;
      for (let i = bytes.length - 2; i > off; i--) {
        if (bytes[i] === 0xff && bytes[i + 1] === 0xd9) {
          eoi = i + 2;
          break;
        }
      }
      segments.push({ marker, start: off, end: eoi, payload: bytes.subarray(off + 4, Math.min(off + 4 + len, eoi)) });
      off = eoi;
      break;
    }
    if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc && len >= 7) {
      height = dv.getUint16(off + 5);
      width = dv.getUint16(off + 7);
      sawSOF = true;
    }
    if (marker === 0xe1) {
      const head = textOf(payload.subarray(0, 30));
      metaBlocks.push({ kind: head.startsWith("Exif") ? "APP1-Exif" : "APP1-XMP", bytes: payload, text: utf8Text(payload, 120000) });
    } else if (marker === 0xeb) {
      metaBlocks.push({ kind: "APP11-C2PA", bytes: payload, text: utf8Text(payload, 120000) });
    } else if (marker === 0xed || marker === 0xfe || (marker >= 0xe3 && marker <= 0xec) || marker === 0xee || marker === 0xef) {
      metaBlocks.push({ kind: marker === 0xfe ? "COM" : `APP${marker - 0xe0}`, bytes: payload, text: utf8Text(payload, 60000) });
    }
    segments.push({ marker, start: off, end, payload });
    off = end;
  }
  if (!sawSOF) return null;
  return { format: "jpeg", width, height, segments, metaBlocks };
}

export function parseWebp(bytes: Uint8Array): ParsedImage | null {
  if (bytes.length < 30) return null;
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (textOf(bytes.subarray(0, 4)) !== "RIFF" || textOf(bytes.subarray(8, 12)) !== "WEBP") return null;
  const chunks: RiffChunk[] = [];
  const metaBlocks: MetaBlock[] = [];
  let width = 0;
  let height = 0;
  let off = 12;
  while (off + 8 <= bytes.length) {
    const type = textOf(bytes.subarray(off, off + 4));
    const len = dv.getUint32(off + 4);
    const dataStart = off + 8;
    const dataEnd = dataStart + len;
    if (dataEnd > bytes.length) return null;
    const data = bytes.subarray(dataStart, dataEnd);
    if (type === "VP8X" && len >= 10) {
      width = 1 + (data[4] | (data[5] << 8) | (data[6] << 16));
      height = 1 + (data[7] | (data[8] << 8) | (data[9] << 16));
    }
    if (type === "EXIF") metaBlocks.push({ kind: "EXIF", bytes: data });
    if (type === "XMP ") metaBlocks.push({ kind: "XMP", bytes: data, text: utf8Text(data, 200000) });
    chunks.push({ type, start: off, end: dataEnd + (len & 1), data });
    off = dataEnd + (len & 1);
  }
  if (!width || !height) return null;
  return { format: "webp", width, height, chunks, metaBlocks };
}

export function parseImage(bytes: Uint8Array): ParsedImage | null {
  const fmt = detectFormat(bytes);
  if (fmt === "png") return parsePng(bytes);
  if (fmt === "jpeg") return parseJpeg(bytes);
  if (fmt === "webp") return parseWebp(bytes);
  return null;
}

// ---------------------------------------------------------------- detection

const SYNTHID_MARKERS: Array<[RegExp, string]> = [
  [/synth[_]?id/i, "SynthID"],
  [/deepmind/i, "DeepMind"],
  [/made with google/i, "Made with Google"],
];

export function reportOf(parsed: ParsedImage, bitmapWidth: number, bitmapHeight: number): ScanReport {
  const texts = parsed.metaBlocks.map((b) => b.text ?? "").join("\n");
  const markers = SYNTHID_MARKERS.filter(([re]) => re.test(texts)).map(([, name]) => name);

  let c2paStructural = "";
  if (parsed.format === "png" && parsed.chunks.some((c) => c.type === "caBX")) c2paStructural = "PNG caBX chunk";
  if (parsed.format === "jpeg" && parsed.segments.some((s) => s.marker === 0xeb)) c2paStructural = "JPEG APP11 segment";
  if (parsed.format === "webp" && parsed.chunks.some((c) => c.type === "XMP ") && C2PA_RE.test(texts)) c2paStructural = "WebP XMP store";

  const exifBlocks = parsed.metaBlocks.filter((b) => /^(APP1-Exif|APP13|COM|eXIf|tEXt|zTXt|iTXt|EXIF|XMP|APP3|APP4|APP5|APP6|APP7|APP8|APP9|APP10|APP12|APP14)$/.test(b.kind));
  const metaBytes = parsed.metaBlocks.reduce((sum, b) => sum + b.bytes.length, 0) + (c2paStructural ? 0 : 0);

  const synthidFound = markers.length > 0;
  const c2paFound = Boolean(c2paStructural) || C2PA_RE.test(texts);

  return {
    format: parsed.format,
    width: bitmapWidth || parsed.width,
    height: bitmapHeight || parsed.height,
    synthid: {
      state: synthidFound ? "found" : "notfound",
      detail: synthidFound ? `markers in metadata: ${markers.join(", ")}` : "no watermark markers in the file's metadata",
    },
    c2pa: {
      state: c2paFound ? "found" : "notfound",
      detail: c2paFound ? c2paStructural || "content-credentials record inside the metadata" : "no content-credentials record",
    },
    exif: {
      state: exifBlocks.length > 0 ? "found" : "notfound",
      detail: exifBlocks.length > 0 ? `${exifBlocks.length} metadata block${exifBlocks.length === 1 ? "" : "s"} attached` : "no metadata blocks",
    },
    corner: null,
    metaBytes,
  };
}

// ------------------------------------------------------- corner watermark

const CANVAS_MAX_SIDE = 16384;

export function canvasCanHold(bitmap: ImageBitmap): boolean {
  return bitmap.width <= CANVAS_MAX_SIDE && bitmap.height <= CANVAS_MAX_SIDE;
}

/** Look for a small bright/dark overlay cluster (a drawn-on badge) in one of
 * the four corners. Big regions of the same tone (sky, walls, shadows) are
 * rejected by the area bounds, so ordinary photos do not trigger it. */
export function detectCornerBadge(bitmap: ImageBitmap): CornerHit | null {
  const W = bitmap.width;
  const H = bitmap.height;
  if (W < 160 || H < 160) return null;
  const scale = Math.min(1, 1200 / Math.max(W, H));
  const sw = Math.max(1, Math.round(W * scale));
  const sh = Math.max(1, Math.round(H * scale));
  const canvas = document.createElement("canvas");
  canvas.width = sw;
  canvas.height = sh;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return null;
  ctx.drawImage(bitmap, 0, 0, sw, sh);

  const rw = Math.min(Math.round(sw * 0.26), 300);
  const rh = Math.min(Math.round(sh * 0.22), 170);
  if (rw < 40 || rh < 40) return null;

  const corners = [
    { name: "bottom-right" as const, x: sw - rw, y: sh - rh },
    { name: "bottom-left" as const, x: 0, y: sh - rh },
    { name: "top-right" as const, x: sw - rw, y: 0 },
    { name: "top-left" as const, x: 0, y: 0 },
  ];

  let best: { hit: CornerHit; area: number } | null = null;
  for (const c of corners) {
    const img = ctx.getImageData(c.x, c.y, rw, rh);
    const d = img.data;
    const mark = new Uint8Array(rw * rh);
    for (let i = 0; i < rw * rh; i++) {
      const r = d[i * 4];
      const g = d[i * 4 + 1];
      const b = d[i * 4 + 2];
      const mx = Math.max(r, g, b);
      const mn = Math.min(r, g, b);
      if ((mn >= 198 && mx - mn <= 30) || mx <= 40) mark[i] = 1;
    }
    const seen = new Uint8Array(rw * rh);
    const queue = new Int32Array(rw * rh);
    let bestComp: Int32Array | number[] | null = null;
    let bestLen = 0;
    for (let s = 0; s < rw * rh; s++) {
      if (!mark[s] || seen[s]) continue;
      let qh = 0;
      let qt = 0;
      queue[qt++] = s;
      seen[s] = 1;
      const comp: number[] = [];
      while (qh < qt) {
        const p = queue[qh++];
        comp.push(p);
        const px = p % rw;
        const py = (p - px) / rw;
        if (px > 0 && mark[p - 1] && !seen[p - 1]) {
          seen[p - 1] = 1;
          queue[qt++] = p - 1;
        }
        if (px < rw - 1 && mark[p + 1] && !seen[p + 1]) {
          seen[p + 1] = 1;
          queue[qt++] = p + 1;
        }
        if (py > 0 && mark[p - rw] && !seen[p - rw]) {
          seen[p - rw] = 1;
          queue[qt++] = p - rw;
        }
        if (py < rh - 1 && mark[p + rw] && !seen[p + rw]) {
          seen[p + rw] = 1;
          queue[qt++] = p + rw;
        }
      }
      if (comp.length > bestLen) {
        bestLen = comp.length;
        bestComp = comp;
      }
    }
    if (!bestComp || bestLen === 0) continue;
    const frac = bestLen / (rw * rh);
    if (frac < 0.004 || frac > 0.22) continue;
    let x0 = rw;
    let y0 = rh;
    let x1 = 0;
    let y1 = 0;
    for (const p of bestComp) {
      const px = p % rw;
      const py = (p - px) / rw;
      if (px < x0) x0 = px;
      if (px > x1) x1 = px;
      if (py < y0) y0 = py;
      if (py > y1) y1 = py;
    }
    const bw = x1 - x0 + 1;
    const bh = y1 - y0 + 1;
    if (bw < 12 || bh < 7) continue;
    const inv = 1 / scale;
    const fx = Math.max(0, Math.floor((c.x + x0) * inv) - 6);
    const fy = Math.max(0, Math.floor((c.y + y0) * inv) - 6);
    const fw = Math.min(W - fx, Math.ceil(bw * inv) + 12);
    const fh = Math.min(H - fy, Math.ceil(bh * inv) + 12);
    if (fw <= 0 || fh <= 0) continue;
    const area = bestLen;
    if (!best || area > best.area) best = { hit: { corner: c.name, x: fx, y: fy, w: fw, h: fh }, area };
  }
  return best ? best.hit : null;
}

/** Diffusion fill: replace the marked rect with pixels grown in from its
 * surroundings, then match the local grain so the patch does not read flat. */
export function repairCornerOnCanvas(canvas: HTMLCanvasElement, hit: CornerHit): void {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const pad = Math.max(10, Math.round(Math.max(hit.w, hit.h) * 0.15));
  const x = Math.max(0, hit.x - pad);
  const y = Math.max(0, hit.y - pad);
  const w = Math.min(canvas.width - x, hit.w + pad * 2);
  const h = Math.min(canvas.height - y, hit.h + pad * 2);
  if (w <= 0 || h <= 0) return;
  const img = ctx.getImageData(x, y, w, h);
  const d = img.data;
  const mask = new Uint8Array(w * h);
  const bx = hit.x - x;
  const by = hit.y - y;
  for (let j = by; j < Math.min(h, by + hit.h); j++) {
    for (let i = bx; i < Math.min(w, bx + hit.w); i++) mask[j * w + i] = 1;
  }
  const ch = [new Float32Array(w * h), new Float32Array(w * h), new Float32Array(w * h)];
  let sumR = 0;
  let sumG = 0;
  let sumB = 0;
  let n = 0;
  for (let p = 0; p < w * h; p++) {
    ch[0][p] = d[p * 4];
    ch[1][p] = d[p * 4 + 1];
    ch[2][p] = d[p * 4 + 2];
    if (!mask[p]) {
      sumR += ch[0][p];
      sumG += ch[1][p];
      sumB += ch[2][p];
      n++;
    }
  }
  if (n === 0) return;
  const avgR = sumR / n;
  const avgG = sumG / n;
  const avgB = sumB / n;
  for (let p = 0; p < w * h; p++) {
    if (mask[p]) {
      ch[0][p] = avgR;
      ch[1][p] = avgG;
      ch[2][p] = avgB;
    }
  }
  const iters = 90;
  for (let it = 0; it < iters; it++) {
    for (let j = 0; j < h; j++) {
      for (let i = 0; i < w; i++) {
        const p = j * w + i;
        if (!mask[p]) continue;
        let r = 0;
        let g = 0;
        let b = 0;
        let c = 0;
        if (i > 0) {
          r += ch[0][p - 1];
          g += ch[1][p - 1];
          b += ch[2][p - 1];
          c++;
        }
        if (i < w - 1) {
          r += ch[0][p + 1];
          g += ch[1][p + 1];
          b += ch[2][p + 1];
          c++;
        }
        if (j > 0) {
          r += ch[0][p - w];
          g += ch[1][p - w];
          b += ch[2][p - w];
          c++;
        }
        if (j < h - 1) {
          r += ch[0][p + w];
          g += ch[1][p + w];
          b += ch[2][p + w];
          c++;
        }
        if (c > 0) {
          ch[0][p] = r / c;
          ch[1][p] = g / c;
          ch[2][p] = b / c;
        }
      }
    }
  }
  // local grain: variance of the surviving pixels just outside the patch
  let varSum = 0;
  let varN = 0;
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      const p = j * w + i;
      if (mask[p]) continue;
      const lx = (ch[0][p - 1 >= 0 ? p - 1 : p] + ch[0][p + 1 < w * h ? p + 1 : p]) / 2 - ch[0][p];
      varSum += lx * lx;
      varN++;
    }
  }
  const sigma = varN > 0 ? Math.min(12, Math.sqrt(varSum / varN)) : 2;
  for (let p = 0; p < w * h; p++) {
    if (!mask[p]) continue;
    const noise = (Math.random() + Math.random() + Math.random() + Math.random() - 2) * sigma;
    d[p * 4] = Math.max(0, Math.min(255, Math.round(ch[0][p] + noise)));
    d[p * 4 + 1] = Math.max(0, Math.min(255, Math.round(ch[1][p] + noise)));
    d[p * 4 + 2] = Math.max(0, Math.min(255, Math.round(ch[2][p] + noise)));
    d[p * 4 + 3] = 255;
  }
  ctx.putImageData(img, x, y);
}

// ---------------------------------------------------------------- rebuild

function concat(parts: Uint8Array[]): Uint8Array {
  let total = 0;
  for (const p of parts) total += p.length;
  const out = new Uint8Array(total);
  let off = 0;
  for (const p of parts) {
    out.set(p, off);
    off += p.length;
  }
  return out;
}

export function rebuildClean(parsed: ParsedImage, bytes: Uint8Array): Uint8Array {
  if (parsed.format === "png") {
    const parts: Uint8Array[] = [bytes.subarray(0, 8)];
    for (const c of parsed.chunks) {
      if (!PNG_DROP.has(c.type)) parts.push(bytes.subarray(c.start, c.end));
    }
    return concat(parts);
  }
  if (parsed.format === "jpeg") {
    const parts: Uint8Array[] = [bytes.subarray(0, 2)];
    for (const s of parsed.segments) {
      if (s.marker === 0xd9) {
        parts.push(bytes.subarray(s.start, s.end));
        break;
      }
      const drop =
        s.marker === 0xe1 ||
        s.marker === 0xeb ||
        s.marker === 0xed ||
        s.marker === 0xee ||
        s.marker === 0xfe ||
        (s.marker >= 0xe3 && s.marker <= 0xea) ||
        (s.marker >= 0xec && s.marker <= 0xef && s.marker !== 0xec) ||
        (s.marker >= 0xe5 && s.marker <= 0xe7);
      if (!drop) parts.push(bytes.subarray(s.start, s.end));
    }
    return concat(parts);
  }
  // webp
  const parts: Uint8Array[] = [];
  const header = bytes.subarray(0, 12);
  const kept: Uint8Array[] = [];
  for (const c of parsed.chunks) {
    if (c.type === "EXIF" || c.type === "XMP ") continue;
    let range = bytes.subarray(c.start, c.end);
    if (c.type === "VP8X") {
      const copy = new Uint8Array(range);
      copy[8] &= ~0x0c; // clear the EXIF and XMP flag bits
      range = copy;
    }
    kept.push(range);
  }
  parts.push(header, ...kept);
  const out = concat(parts);
  const dv = new DataView(out.buffer);
  dv.setUint32(4, out.length - 8, true);
  return out;
}

// ---------------------------------------------------------------- flow

export type ScanOutcome =
  | { ok: true; parsed: ParsedImage; bytes: Uint8Array; bitmap: ImageBitmap; report: ScanReport }
  | { ok: false; reason: "unsupported" | "toolarge"; limitMb?: number };

export async function readScan(file: File): Promise<ScanOutcome> {
  if (file.size > MAX_FILE_BYTES) return { ok: false, reason: "toolarge", limitMb: 200 };
  const bytes = new Uint8Array(await file.arrayBuffer());
  const fmt = detectFormat(bytes);
  if (!fmt) return { ok: false, reason: "unsupported" };
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(new Blob([bytes.buffer as ArrayBuffer], { type: mimeOf(fmt) }));
  } catch {
    return { ok: false, reason: "unsupported" };
  }
  const parsed = parseImage(bytes);
  if (!parsed) return { ok: false, reason: "unsupported" };
  return { ok: true, parsed, bytes, bitmap, report: reportOf(parsed, bitmap.width, bitmap.height) };
}

export type CleanOutcome = {
  blob: Blob;
  format: ImageFormat;
  pixelRepaired: boolean;
  repairSkipped: boolean;
  metaBytesRemoved: number;
};

function blobStartsWith(blob: Blob, magic: string): Promise<boolean> {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => {
      const head = new Uint8Array(reader.result as ArrayBuffer, 0, Math.min(12, blob.size));
      resolve(textOf(head).startsWith(magic));
    };
    reader.onerror = () => resolve(false);
    reader.readAsArrayBuffer(blob.slice(0, 12));
  });
}

function canvasToBlob(canvas: HTMLCanvasElement, mime: string, quality?: number): Promise<Blob | null> {
  return new Promise((resolve) => {
    try {
      canvas.toBlob((b) => resolve(b), mime, quality);
    } catch {
      resolve(null);
    }
  });
}

/** Strip the metadata (always, byte-exact) and repair a detected visible
 * corner watermark (only when one was found and the browser can rebuild
 * pixels). The returned blob keeps the input's format. */
export async function cleanImage(scan: { parsed: ParsedImage; bytes: Uint8Array; bitmap: ImageBitmap; report: ScanReport }): Promise<CleanOutcome> {
  const cleanBytes = rebuildClean(scan.parsed, scan.bytes);
  const metaBytesRemoved = Math.max(0, scan.bytes.length - cleanBytes.length);
  const fmt = scan.parsed.format;
  const canRepair = Boolean(scan.report.corner) && canvasCanHold(scan.bitmap);
  if (!canRepair) {
    return { blob: new Blob([cleanBytes.buffer as ArrayBuffer], { type: mimeOf(fmt) }), format: fmt, pixelRepaired: false, repairSkipped: false, metaBytesRemoved };
  }
  const canvas = document.createElement("canvas");
  canvas.width = scan.bitmap.width;
  canvas.height = scan.bitmap.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    return { blob: new Blob([cleanBytes.buffer as ArrayBuffer], { type: mimeOf(fmt) }), format: fmt, pixelRepaired: false, repairSkipped: false, metaBytesRemoved };
  }
  ctx.drawImage(scan.bitmap, 0, 0);
  const hit = scan.report.corner!;
  repairCornerOnCanvas(canvas, hit);
  const quality = fmt === "png" ? undefined : 0.92;
  const blob = await canvasToBlob(canvas, mimeOf(fmt), quality);
  const magic = fmt === "png" ? "\u0089PNG" : fmt === "jpeg" ? "\u00FF\u00D8" : "RIFF";
  if (blob && blob.size > 0 && (await blobStartsWith(blob, magic))) {
    return { blob, format: fmt, pixelRepaired: true, repairSkipped: false, metaBytesRemoved };
  }
  // This browser would not re-encode the format honestly: keep the byte-level
  // clean file and say the corner was left in place.
  return { blob: new Blob([cleanBytes.buffer as ArrayBuffer], { type: mimeOf(fmt) }), format: fmt, pixelRepaired: false, repairSkipped: true, metaBytesRemoved };
}
