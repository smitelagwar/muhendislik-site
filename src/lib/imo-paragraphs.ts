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
function editPage(doc: PDFDocument, pageNumber: number, edit: (content: string) => string) {
  const streams = doc.getPage(pageNumber - 1).node.lookup(PDFName.of("Contents"), PDFArray);
  const source = streams.lookup(1, PDFRawStream);
  const content = arrayAsString(decodePDFRawStream(source).decode());
  streams.set(1, doc.context.register(doc.context.flateStream(edit(content))));
}

function moveFollowingText(doc: PDFDocument, pageNumber: number, marker: number, distance: number) {
  editPage(doc, pageNumber, content => {
    const start = "/P <</MCID " + marker + ">> BDC";
    if (content.split(start).length !== 2) throw new Error("İMO şablonunun paragraf düzeni değişti.");
    return content.replace(start, "1 0 0 1 0 -" + distance + " cm\n" + start);
  });
}

type Profiles = Record<string, PdfFieldProfile>;

// TS.01.01.00 Madde 2: move “ve ilgili idareden alınan” to the start of the
// next line. Only the spacing operands before pafta/ada/parsel change in TJ.
// Their original F4 glyphs, order and 11.04 pt size stay intact.
function layoutLandRegistry(doc: PDFDocument, data: Record<string, unknown>, font: PDFFont, specs: Profiles, draft: boolean) {
  const columns = [
    { key: "pafta", limit: 48, label: "<00530044>9<0049>" },
    { key: "ada", limit: 24, label: "<004400470044>" },
    { key: "parsel", limit: 24, label: "<00530044>9<0055>" },
  ];
  let offset = 0;
  const gaps = columns.map(({ key, limit, label }) => {
    const spec = specs[key];
    const text = normalizePdfFieldValue(data[key], false);
    const needed = Math.ceil(font.widthOfTextAtSize(text, spec.size) + 2 - spec.rect.width);
    const extra = Math.min(limit, Math.max(0, needed));
    specs[key] = { ...spec, rect: { ...spec.rect, x: spec.rect.x + offset, width: spec.rect.width + extra } };
    offset += extra;
    return { label, extra };
  });
  if (!offset || draft) return;
  editPage(doc, 1, content => {
    const start = content.indexOf("70.824 482.59 Tm");
    const end = content.indexOf("70.824 469.87 Tm", start);
    let row = content.slice(start, end);
    if (start < 0 || end <= start || !row.includes("417.79 482.59 Tm")) {
      throw new Error("İMO tapu satırının konumu değişti.");
    }
    for (const { label, extra } of gaps) {
      if (!extra) continue;
      if (row.split("-75" + label).length !== 2) throw new Error("İMO tapu satırı değişti.");
      row = row.replace("-75" + label, (-75 - extra * 1000 / 11.04).toFixed(4) + label);
    }
    row = row.replace("414.19 482.59 Tm", (414.19 + offset).toFixed(2) + " 482.59 Tm")
      .replace("417.79 482.59 Tm", "70.824 469.87 Tm");
    return content.slice(0, start) + row + content.slice(end).replace("70.824 469.87 Tm", "181 469.87 Tm");
  });
}

export function layoutImoParagraphs(
  doc: PDFDocument, data: Record<string, unknown>, font: PDFFont, bold: PDFFont,
  specs: Profiles, onlyField?: string,
) {
  const paragraphs = new Map<string, ReturnType<typeof fit>>();
  layoutLandRegistry(doc, data, font, specs, Boolean(onlyField));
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
  // Both signature labels share one baseline. Move them together even if
  // only one name wraps. Leave over 110 pt for the handwritten signatures.
  let signatureShift = 0;
  for (const key of ["muteahhit_imza_unvan", "santiye_sefi_imza_adi"]) {
    const text = normalizePdfFieldValue(data[key], false);
    const spec = specs[key];
    if (bold.widthOfTextAtSize(text, spec.size) <= spec.rect.width - 2) continue;
    const paragraph = fit(text, bold, spec, 3);
    const extra = (Math.min(3, paragraph.lines.length) - 1) * leading;
    signatureShift = Math.max(signatureShift, extra);
    const rect = { ...spec.rect, y: spec.rect.y - extra, height: spec.rect.height + extra };
    specs[key] = { ...spec, rect };
    paragraphs.set(key, paragraph);
  }
  if (signatureShift && !onlyField) {
    editPage(doc, 3, content => {
      // Translate before the outer clipping rectangle of the first signature
      // cell. Inside MCID 21 the clip is already set and the change is local.
      const label = content.indexOf("/P <</MCID 21>> BDC");
      const cell = content.lastIndexOf("q", label);
      if (label < 0 || cell < 0 || !content.slice(cell, label).includes("90.624 302.93")) {
        throw new Error("İMO imza satırı değişti.");
      }
      return content.slice(0, cell) + "1 0 0 1 0 -" + signatureShift + " cm\n" + content.slice(cell);
    });
  }
  return paragraphs;
}
