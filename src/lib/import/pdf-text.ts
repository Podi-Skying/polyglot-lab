import { BASE_PATH } from "@/lib/basePath";

/** Minimal shape of a pdf.js text item, so line rebuilding can be unit-tested without pdf.js. */
export interface PdfTextItem {
  str: string;
  hasEOL?: boolean;
  /** pdf.js transform matrix: [0] ≈ font size, [4] = x, [5] = y (baseline). */
  transform?: number[];
  width?: number;
}

/**
 * Rebuild plain text lines from pdf.js text items. A new line starts at an
 * explicit end-of-line or when the baseline moves. Within a line, items are
 * joined as-is (pdf.js emits spaces as their own items); a space is only
 * added when there is a visible horizontal gap and none was emitted.
 */
export function itemsToText(items: PdfTextItem[]): string {
  let out = "";
  let lastY: number | undefined;
  let lastEnd: number | undefined;
  for (const item of items) {
    const [size = 10, , , , x, y] = item.transform ?? [];
    if (lastY !== undefined && y !== undefined && Math.abs(y - lastY) > size / 2 && !out.endsWith("\n")) {
      out += "\n";
      lastEnd = undefined;
    }
    if (item.str) {
      const gap = lastEnd !== undefined && x !== undefined ? x - lastEnd : 0;
      if (gap > size * 0.25 && !/\s$/.test(out) && !/^\s/.test(item.str)) out += " ";
      out += item.str;
      if (x !== undefined && item.width !== undefined) lastEnd = x + item.width;
    }
    if (item.hasEOL && !out.endsWith("\n")) {
      out += "\n";
      lastEnd = undefined;
    }
    if (y !== undefined) lastY = y;
  }
  return out;
}

/** Extract the text of a PDF in the browser. pdf.js is loaded only when needed. */
export async function pdfToText(file: File): Promise<string> {
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = `${BASE_PATH}/pdf.worker.min.mjs`;
  const doc = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
  try {
    const pages: string[] = [];
    for (let i = 1; i <= doc.numPages; i++) {
      const content = await (await doc.getPage(i)).getTextContent();
      pages.push(itemsToText(content.items.flatMap((it) => ("str" in it ? [it] : []))));
    }
    return pages.join("\n");
  } finally {
    await doc.destroy();
  }
}
