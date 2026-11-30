/**
 * A small PDF writer for text-only documents: the invoice and the licence
 * certificate on the order page (studio issues #576, #787). No dependency:
 * A4 pages, the two standard Helvetica fonts (every PDF reader has them, so
 * nothing is embedded), text, and thin lines. Text is written in
 * WinAnsiEncoding; a character it has no code for prints as "?".
 *
 * Runs in the browser and in Node; answers the file's bytes.
 */

/** A4 in PDF points (1/72 inch). */
export const PAGE = { width: 595.28, height: 841.89 } as const;

export interface PdfText {
  x: number;
  y: number;
  text: string;
  size?: number;
  bold?: boolean;
  /** 0 is black, 1 is white. */
  gray?: number;
}

export interface PdfLine {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export interface PdfPage {
  texts: PdfText[];
  lines: PdfLine[];
}

/** WinAnsi codes for the characters outside Latin-1 that it has. */
const WIN_ANSI: Record<number, number> = {
  0x20ac: 0x80, // €
  0x201a: 0x82,
  0x0192: 0x83,
  0x201e: 0x84,
  0x2026: 0x85, // …
  0x2020: 0x86,
  0x2021: 0x87,
  0x02c6: 0x88,
  0x2030: 0x89,
  0x0160: 0x8a,
  0x2039: 0x8b,
  0x0152: 0x8c,
  0x017d: 0x8e,
  0x2018: 0x91, // ‘
  0x2019: 0x92, // ’
  0x201c: 0x93, // “
  0x201d: 0x94, // ”
  0x2022: 0x95, // •
  0x2013: 0x96, // –
  0x2014: 0x97, // —
  0x02dc: 0x98,
  0x2122: 0x99, // ™
  0x0161: 0x9a,
  0x203a: 0x9b,
  0x0153: 0x9c,
  0x017e: 0x9e,
  0x0178: 0x9f,
  0x2212: 0x2d, // − as a hyphen
  0x202f: 0x20, // narrow no-break space
  0x2009: 0x20, // thin space
};

/** The WinAnsi code of one character, or null when it has none. */
function winAnsiCode(char: string): number | null {
  const code = char.codePointAt(0)!;
  if (code === 0x0a || code === 0x09) return 0x20;
  if (code >= 0x20 && code < 0x7f) return code;
  if (code >= 0xa0 && code <= 0xff) return code;
  return WIN_ANSI[code] ?? null;
}

/** Whether every character of `text` can be written as it is. */
export function canEncode(text: string): boolean {
  return Array.from(text).every((c) => winAnsiCode(c) !== null);
}

/** `text` as WinAnsi bytes in a string of char codes 0-255. */
function encode(text: string): string {
  return Array.from(text)
    .map((c) => String.fromCharCode(winAnsiCode(c) ?? 0x3f))
    .join('');
}

/** A PDF literal string: `(` `)` and `\` escaped. */
function literal(text: string): string {
  return `(${encode(text).replace(/[\\()]/g, (c) => `\\${c}`)})`;
}

/** Helvetica's advance widths for ASCII 32-126, per 1000 units. */
const HELVETICA = [
  278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278,
  278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 278, 278, 584, 584,
  584, 556, 1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556,
  833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 278,
  278, 278, 469, 556, 333, 556, 556, 500, 556, 556, 278, 556, 556, 222, 222,
  500, 222, 833, 556, 556, 556, 556, 333, 500, 278, 556, 500, 722, 500, 500,
  500, 334, 260, 334, 584,
];

/** About how wide `text` prints, in points (bold is a little wider). */
export function textWidth(text: string, size: number, bold = false): number {
  let units = 0;
  for (const char of encode(text)) {
    const code = char.charCodeAt(0);
    units += code >= 32 && code <= 126 ? HELVETICA[code - 32] : 556;
  }
  return (units * size * (bold ? 1.05 : 1)) / 1000;
}

/** Breaks a word wider than `width` into pieces that fit. */
function splitLongWord(
  word: string,
  width: number,
  size: number,
  bold: boolean
): string[] {
  if (textWidth(word, size, bold) <= width) return [word];
  const pieces: string[] = [];
  let piece = '';
  for (const char of Array.from(word)) {
    if (piece && textWidth(piece + char, size, bold) > width) {
      pieces.push(piece);
      piece = char;
    } else {
      piece += char;
    }
  }
  if (piece) pieces.push(piece);
  return pieces;
}

/** Splits `text` into lines no wider than `width` points. */
export function wrap(
  text: string,
  width: number,
  size: number,
  bold = false
): string[] {
  const out: string[] = [];
  for (const paragraph of text.split('\n')) {
    let line = '';
    for (const word of paragraph
      .split(/\s+/)
      .filter(Boolean)
      .flatMap((w) => splitLongWord(w, width, size, bold))) {
      const next = line ? `${line} ${word}` : word;
      if (line && textWidth(next, size, bold) > width) {
        out.push(line);
        line = word;
      } else {
        line = next;
      }
    }
    out.push(line);
  }
  return out;
}

function num(n: number): string {
  return Number(n.toFixed(2)).toString();
}

function contentStream(page: PdfPage): string {
  const ops: string[] = [];
  if (page.lines.length) {
    ops.push('0.75 G 0.5 w');
    for (const l of page.lines) {
      ops.push(`${num(l.x1)} ${num(l.y1)} m ${num(l.x2)} ${num(l.y2)} l S`);
    }
  }
  for (const t of page.texts) {
    ops.push(
      `BT ${num(t.gray ?? 0)} g /${t.bold ? 'F2' : 'F1'} ${num(t.size ?? 10)} Tf ${num(t.x)} ${num(t.y)} Td ${literal(t.text)} Tj ET`
    );
  }
  return ops.join('\n');
}

/** The PDF file for `pages`, with `title` in its document info. */
export function buildPdf(pages: PdfPage[], title: string): Uint8Array {
  // Objects: 1 catalog, 2 page tree, 3 Helvetica, 4 Helvetica-Bold,
  // 5 info, then a page and its content stream for each page.
  const objects: string[] = [];
  const pageIds = pages.map((_, i) => 6 + i * 2);
  objects[1] = '<< /Type /Catalog /Pages 2 0 R >>';
  objects[2] = `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pages.length} >>`;
  objects[3] =
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>';
  objects[4] =
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>';
  objects[5] = `<< /Title ${literal(title)} /Producer (RenderWeld) >>`;
  pages.forEach((page, i) => {
    const id = pageIds[i];
    const stream = contentStream(page);
    objects[id] =
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE.width} ${PAGE.height}] ` +
      `/Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${id + 1} 0 R >>`;
    objects[id + 1] =
      `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`;
  });

  let file = '%PDF-1.4\n%\xe2\xe3\xcf\xd3\n';
  const offsets: number[] = [];
  for (let id = 1; id < objects.length; id++) {
    offsets[id] = file.length;
    file += `${id} 0 obj\n${objects[id]}\nendobj\n`;
  }
  const xref = file.length;
  file += `xref\n0 ${objects.length}\n0000000000 65535 f \n`;
  for (let id = 1; id < objects.length; id++) {
    file += `${String(offsets[id]).padStart(10, '0')} 00000 n \n`;
  }
  file += `trailer\n<< /Size ${objects.length} /Root 1 0 R /Info 5 0 R >>\nstartxref\n${xref}\n%%EOF\n`;

  const bytes = new Uint8Array(file.length);
  for (let i = 0; i < file.length; i++) bytes[i] = file.charCodeAt(i);
  return bytes;
}

/**
 * Lays text out top to bottom on A4 pages with 56 pt margins, starting a
 * new page when one is full. `build()` answers the PDF's bytes.
 */
export class PdfDocument {
  static readonly margin = 56;
  readonly width = PAGE.width - PdfDocument.margin * 2;
  private pages: PdfPage[] = [];
  private y = 0;

  constructor(private readonly title: string) {
    this.newPage();
  }

  private get page(): PdfPage {
    return this.pages[this.pages.length - 1];
  }

  private newPage() {
    this.pages.push({ texts: [], lines: [] });
    this.y = PAGE.height - PdfDocument.margin;
  }

  /** Room for `height` more points, or a new page. */
  private room(height: number) {
    if (this.y - height < PdfDocument.margin) this.newPage();
  }

  gap(points = 8) {
    this.y -= points;
  }

  /** Wrapped text at `x` (from the left margin), `width` wide. */
  text(
    text: string,
    {
      size = 10,
      bold = false,
      gray = 0,
      x = 0,
      width = this.width - x,
    }: {
      size?: number;
      bold?: boolean;
      gray?: number;
      x?: number;
      width?: number;
    } = {}
  ) {
    for (const line of wrap(text, width, size, bold)) {
      this.room(size * 1.4);
      this.y -= size * 1.4;
      this.page.texts.push({
        x: PdfDocument.margin + x,
        y: this.y,
        text: line,
        size,
        bold,
        gray,
      });
    }
  }

  /**
   * One row: `left` wrapped in the space `right` leaves, and `right` set
   * flush with the right margin on the row's first line.
   */
  row(
    left: string,
    right: string,
    { size = 10, bold = false }: { size?: number; bold?: boolean } = {}
  ) {
    const rightWidth = textWidth(right, size, bold);
    const lines = wrap(left, this.width - rightWidth - 16, size, bold);
    lines.forEach((line, i) => {
      this.room(size * 1.4);
      this.y -= size * 1.4;
      this.page.texts.push({
        x: PdfDocument.margin,
        y: this.y,
        text: line,
        size,
        bold,
      });
      if (i === 0) {
        this.page.texts.push({
          x: PdfDocument.margin + this.width - rightWidth,
          y: this.y,
          text: right,
          size,
          bold,
        });
      }
    });
  }

  /** A label and its value side by side, the value wrapped. */
  field(label: string, value: string, labelWidth = 130) {
    const lines = wrap(value, this.width - labelWidth, 10);
    lines.forEach((line, i) => {
      this.room(14);
      this.y -= 14;
      if (i === 0) {
        this.page.texts.push({
          x: PdfDocument.margin,
          y: this.y,
          text: label,
          size: 10,
          gray: 0.4,
        });
      }
      this.page.texts.push({
        x: PdfDocument.margin + labelWidth,
        y: this.y,
        text: line,
        size: 10,
      });
    });
  }

  /** A thin line across the page. */
  rule() {
    this.room(12);
    this.y -= 6;
    this.page.lines.push({
      x1: PdfDocument.margin,
      y1: this.y,
      x2: PdfDocument.margin + this.width,
      y2: this.y,
    });
    this.y -= 6;
  }

  build(): Uint8Array {
    return buildPdf(this.pages, this.title);
  }
}

/** Hands the PDF to the browser as a download named `filename`. */
export function downloadPdf(bytes: Uint8Array, filename: string) {
  const blob = new Blob([bytes as BlobPart], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
