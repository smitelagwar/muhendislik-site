import { arrayAsString, decodePDFRawStream, PDFArray, PDFName, PDFRawStream, type PDFDocument, type PDFFont } from "pdf-lib";
import { normalizePdfFieldValue, type PdfFieldProfile } from "./belgeler-pdf-profiles";

// TS.01.01.00: MCID is the first tagged paragraph AFTER each writable area.
// Reserve at least 62 pt below page 1 and 140 pt below the signature labels.
const blocks = [
  { key: "muteahhit_adres", marker: 11, rows: 1, maxRows: 2 },
  { key: "sef_adres", marker: 18, rows: 1, maxRows: 2 },
  { key: "ozel_durumlar", marker: 11, rows: 3, maxRows: 16 },
];
const leading = 12.6;

function wrap(text: string, font: PDFFont, width: number, size: number) {
  const rows: string[] = [];
  const fits = (run: string) => font.widthOfTextAtSize(run, size) <= width;
  for (const paragraph of text.split("\n")) {
    let line = "";
    for (const word of paragraph.match(/\s*\S+/gu) ?? []) {
      if (fits(line + word)) {
        line += word;
        continue;
      }
      if (line) rows.push(line);
      line = word.trimStart();
      // Split only a word that cannot fit even on an empty row.
      if (!fits(line)) {
        const widths = new Map<string, number>();
        let used = 0;
        const token = line;
        line = "";
        for (const char of token) {
          const advance = widths.get(char) ?? font.widthOfTextAtSize(char, size);
          widths.set(char, advance);
          if (line && used + advance > width) {
            rows.push(line);
            line = "";
            used = 0;
          }
          line += char;
          used += advance;
        }
      }
    }
    rows.push(line);
  }
  return rows;
}

function fit(text: string, font: PDFFont, spec: PdfFieldProfile, maxRows: number) {
  const width = spec.rect.width - 3;
  const layout = (size: number) => {
    const lines = wrap(text, font, width, size);
    const step = leading * size / spec.size;
    return { lines, size, step, lift: (leading - step) * 0.75 };
  };
  const nominal = layout(spec.size);
  if (nominal.lines.length <= maxRows) return nominal;
  let low = 0;
  let high = spec.size;
  for (let n = 0; n < 14; n++) {
    const candidate = layout((low + high) / 2);
    if (candidate.lines.length * candidate.step <= maxRows * leading) low = candidate.size;
    else high = candidate.size;
  }
  return layout(low || spec.size / nominal.lines.length);
}

// Translate the original vector text once, without rasterising or duplicating
// legal clauses. The other content streams contain the template's q/Q pair.
function moveFollowingText(doc: PDFDocument, pageNumber: number, marker: number, distance: number) {
  const streams = doc.getPage(pageNumber - 1).node.lookup(PDFName.of("Contents"), PDFArray);
  const source = streams.lookup(1, PDFRawStream);
  const content = arrayAsString(decodePDFRawStream(source).decode());
  const start = "/P <</MCID " + marker + ">> BDC";
  if (content.split(start).length !== 2) throw new Error("İMO şablonunun paragraf düzeni değişti.");
  const shifted = content.replace(start, "1 0 0 1 0 -" + distance + " cm\n" + start);
  streams.set(1, doc.context.register(doc.context.flateStream(shifted)));
}

export function layoutImoParagraphs(
  doc: PDFDocument, data: Record<string, unknown>, font: PDFFont,
  specs: Record<string, PdfFieldProfile>, onlyField?: string,
) {
  const paragraphs = new Map<string, ReturnType<typeof fit>>();
  for (const { key, marker, rows, maxRows } of blocks) {
    const text = normalizePdfFieldValue(data[key], true);
    if (!text.trim()) continue;
    const spec = specs[key];
    const paragraph = fit(text, font, spec, maxRows);
    paragraphs.set(key, paragraph);
    const extra = Math.min(maxRows, paragraph.lines.length) - rows;
    if (extra <= 0) continue;
    const shift = extra * leading;
    if (!onlyField) moveFollowingText(doc, spec.page, marker, shift);
    for (const [name, item] of Object.entries(specs)) {
      if (item.page !== spec.page || item.baseline > spec.baseline) continue;
      const rect = { ...item.rect, y: item.rect.y - shift };
      if (name === key) rect.height += shift;
      specs[name] = { ...item, rect, baseline: name === key ? item.baseline : item.baseline - shift };
    }
  }
  return paragraphs;
}
