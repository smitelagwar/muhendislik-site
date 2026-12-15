// Kaynak: https://kayit.imo.org.tr/tipsozlesme/santiye-sefligi (10.12.2026)
// Yeni yayımda kaynak ve profil koordinatları birlikte gözden geçirilmeli.
import { readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { PDFDocument, PDFHexString, PDFName } from "pdf-lib";
import { getDocumentPdfProfiles } from "../src/lib/belgeler-pdf-profiles";
import { DOCUMENT_FIELD_POLICIES } from "../src/lib/belgeler-field-guidance";
import { IMO_ID } from "../src/lib/pdf-engine";

async function main() {
  const bytes = readFileSync("public/belgeler/imo-ts-01-01-00.pdf");
  if (createHash("sha256").update(bytes).digest("hex") !==
    "6495cce4325be50fb1fc8d7821833d90b5958e081ce03363b54dd8b1ec15f1d4") {
    throw new Error("İMO TS.01.01.00 kaynağı değişti.");
  }
  const pdf = await PDFDocument.load(bytes, { updateMetadata: false });
  const form = pdf.getForm();
  const profiles = getDocumentPdfProfiles(IMO_ID);
  for (const [key, policy] of Object.entries(DOCUMENT_FIELD_POLICIES[IMO_ID])) {
    const spec = profiles[key];
    const field = form.createTextField(key);
    field.acroField.dict.set(PDFName.of("TU"), PDFHexString.fromText(policy.label));
    if (spec.multiline) field.enableMultiline();
    field.setAlignment(spec.q);
    field.addToPage(pdf.getPage(spec.page - 1), {
      ...spec.rect, borderWidth: 0, backgroundColor: undefined, borderColor: undefined,
    });
    field.setFontSize(spec.size);
  }
  writeFileSync(`public/belgeler/${IMO_ID}.pdf`, await pdf.save());
}

main().catch(error => { console.error(error); process.exitCode = 1; });
