"use client";

import React, { useMemo, useState } from "react";
import type { HsyncadDocumentV2 } from "../../../lib/hsyncad/document-v2";
import {
  buildPreDownloadDisclosure,
  type PreDownloadDisclosure,
  type SaveAsFormatV2,
} from "./hsyncad-v2-store";
import styles from "./hsyncad-v2-shell.module.css";

export interface SaveAsExportResult {
  readonly ok: boolean;
  readonly filename?: string;
  readonly byteLength?: number;
  readonly messageTr: string;
}

export interface SaveAsIdeModalProps {
  document: HsyncadDocumentV2;
  onExportFormat?: (
    format: SaveAsFormatV2,
    disclosure: PreDownloadDisclosure,
  ) => Promise<SaveAsExportResult> | SaveAsExportResult;
  onClose: () => void;
}

const FORMAT_OPTIONS: ReadonlyArray<{
  readonly id: SaveAsFormatV2;
  readonly title: string;
  readonly tag: string;
  readonly desc: string;
}> = [
  {
    id: "ide11",
    title: "ideCAD 11 (.ide11)",
    tag: "211220 · Donörsüz",
    desc: "Sanitize gömülü v11 omurgası, Blowfish f64 ve temiz F9 yuvaları.",
  },
  {
    id: "ide10",
    title: "ideCAD 10 (.ide10)",
    tag: "201091 · Donörsüz",
    desc: "Sanitize gömülü v10 omurgası, zlib çerçeve ve CRC32 mühür.",
  },
  {
    id: "hsyncad",
    title: "Hsyncad V2 (.hsyncad)",
    tag: "Kanonik %100 Kayıpsız",
    desc: "Tüm 4-katman birimler, DS kilitleri, DWG izleri ve opak kayıtlar.",
  },
];

export function SaveAsIdeModal({
  document,
  onExportFormat,
  onClose,
}: SaveAsIdeModalProps): React.ReactElement {
  const [selectedFormat, setSelectedFormat] = useState<SaveAsFormatV2>("ide11");
  const [warningAck, setWarningAck] = useState<boolean>(false);
  const [busy, setBusy] = useState<boolean>(false);
  const [feedback, setFeedback] = useState<SaveAsExportResult | null>(null);

  const disclosure = useMemo(
    () => buildPreDownloadDisclosure(document, selectedFormat),
    [document, selectedFormat],
  );

  const downloadAllowed =
    disclosure.canDownload && (!disclosure.requiresWarningAck || warningAck);

  const handleDownload = async (): Promise<void> => {
    if (!downloadAllowed || busy) return;
    setBusy(true);
    setFeedback(null);
    try {
      if (onExportFormat) {
        const result = await onExportFormat(selectedFormat, disclosure);
        setFeedback(result);
        return;
      }

      // Yerel varsayılan .hsyncad kanonik JSON indirimi veya adapter bekleniyor bildirimi
      if (selectedFormat === "hsyncad") {
        const json = JSON.stringify(document, null, 2);
        const blob = new Blob([json], { type: "application/json;charset=utf-8" });
        const url = URL.createObjectURL(blob);
        const a = window.document.createElement("a");
        const safeName = `${document.name.replace(/[^\w\-.ğüşöçıİĞÜŞÖÇ]+/g, "_") || "proje"}.hsyncad`;
        a.href = url;
        a.download = safeName;
        a.click();
        URL.revokeObjectURL(url);
        setFeedback({
          ok: true,
          filename: safeName,
          byteLength: blob.size,
          messageTr: `${safeName} kanonik V2 çalışma dosyası kayıpsız indirildi.`,
        });
      } else {
        setFeedback({
          ok: true,
          messageTr: `${disclosure.formatLabelTr} derleme paketi hazır (SHA-256: ${disclosure.sha256.documentHash.slice(0, 12)}…). Native ikili indirme için derleyici bağlayıcısı (onExportFormat) kullanılacaktır.`,
        });
      }
    } catch (err) {
      setFeedback({
        ok: false,
        messageTr: err instanceof Error ? err.message : "Dışa aktarım sırasında beklenmeyen hata oluştu.",
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className={styles.modalBackdrop}
      role="dialog"
      aria-modal="true"
      aria-label="Farklı Kaydet (.ide10 / .ide11 / .hsyncad)"
    >
      <div className={styles.modalDialog}>
        <header className={styles.modalHeader}>
          <div>
            <h2 className={styles.modalTitle}>Farklı Kaydet (.ide10 / .ide11 / .hsyncad)</h2>
            <p className={styles.treeSubLabel} style={{ margin: "2px 0 0" }}>
              Dış donör proje gerekmeden deterministik dışa aktarım (KARAR-D02 / D03 / O10)
            </p>
          </div>
          <button type="button" className={styles.paneIconBtn} aria-label="Kapat" onClick={onClose}>
            ×
          </button>
        </header>

        <div className={styles.modalBody}>
          <div className={styles.formatCards} role="radiogroup" aria-label="Hedef Dosya Biçimi">
            {FORMAT_OPTIONS.map((opt) => {
              const active = selectedFormat === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  className={`${styles.formatCard} ${active ? styles.formatCardActive : ""}`}
                  onClick={() => {
                    setSelectedFormat(opt.id);
                    setWarningAck(false);
                    setFeedback(null);
                  }}
                >
                  <strong>{opt.title}</strong>
                  <span className={`${styles.shortcutTag} ${styles.mono}`}>{opt.tag}</span>
                  <span className={styles.treeSubLabel} style={{ whiteSpace: "normal" }}>
                    {opt.desc}
                  </span>
                </button>
              );
            })}
          </div>

          <section className={styles.cardBox} aria-label="İndirme Öncesi Şeffaf Bildirim (PreDownloadDisclosure)">
            <div className={styles.cardHeaderRow}>
              <strong>İndirme Öncesi Doğrulama & Kayıp Bildirimi</strong>
              <span
                className={`${styles.statusPill} ${
                  disclosure.blockingIssues.length > 0
                    ? styles.pillFail
                    : disclosure.warnings.length > 0
                      ? styles.pillWarn
                      : styles.pillPass
                }`}
              >
                {disclosure.blockingIssues.length > 0
                  ? `${disclosure.blockingIssues.length} Engelleyici`
                  : disclosure.warnings.length > 0
                    ? `${disclosure.warnings.length} Uyarı`
                    : "Temiz"}
              </span>
            </div>

            {disclosure.blockingIssues.map((item, idx) => (
              <div
                key={`blk-${idx}`}
                className={styles.disclaimerBanner}
                style={{ borderColor: "var(--hs-fail)", background: "var(--hs-fail-soft)" }}
              >
                <strong>BLOKLU ({item.code}):</strong> {item.messageTr}
              </div>
            ))}

            {disclosure.warnings.map((item, idx) => (
              <div key={`wrn-${idx}`} className={styles.disclaimerBanner}>
                <strong>UYARI ({item.code}):</strong> {item.messageTr}
              </div>
            ))}

            {disclosure.infoNotes.map((item, idx) => (
              <div key={`inf-${idx}`} className={styles.treeSubLabel} style={{ whiteSpace: "normal" }}>
                • {item.messageTr}
              </div>
            ))}

            {disclosure.requiresWarningAck ? (
              <label style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 4, cursor: "pointer" }}>
                <input
                  type="checkbox"
                  checked={warningAck}
                  onChange={(e) => setWarningAck(e.target.checked)}
                />
                <span>Yukarıdaki uyarıları okudum; hedef biçimde indirmeyi onaylıyorum.</span>
              </label>
            ) : null}
          </section>

          <section className={styles.hashBlock} aria-label="O10 SHA-256 Bütünlük ve Determinizm Mühürleri">
            <div className={styles.cardHeaderRow}>
              <strong>O10 SHA-256 Determinizm Mühürleri</strong>
              <span className={`${styles.shortcutTag} ${styles.mono}`}>Rev {document.revision}</span>
            </div>
            <div className={styles.hashRow}>
              <span className={styles.hashLabel}>documentHash:</span>
              <code className={`${styles.mono} ${styles.hashCode}`}>{disclosure.sha256.documentHash}</code>
            </div>
            <div className={styles.hashRow}>
              <span className={styles.hashLabel}>physicsHash:</span>
              <code className={`${styles.mono} ${styles.hashCode}`}>{disclosure.sha256.physicsHash}</code>
            </div>
            <div className={styles.hashRow}>
              <span className={styles.hashLabel}>solveHash:</span>
              <code className={`${styles.mono} ${styles.hashCode}`}>{disclosure.sha256.solveHash}</code>
            </div>
          </section>

          {feedback ? (
            <div
              className={styles.disclaimerBanner}
              style={{
                borderColor: feedback.ok ? "var(--hs-pass)" : "var(--hs-fail)",
                background: feedback.ok ? "var(--hs-pass-soft)" : "var(--hs-fail-soft)",
              }}
              role="status"
            >
              {feedback.messageTr}
            </div>
          ) : null}
        </div>

        <footer className={styles.modalFooter}>
          <span className={styles.treeSubLabel}>
            Hedef başlık: <strong className={styles.mono}>{disclosure.targetHeaderTag}</strong> · Dış donör: Yok
          </span>
          <div style={{ display: "flex", gap: 8 }}>
            <button type="button" className={styles.quickBtn} onClick={onClose}>
              Kapat
            </button>
            <button
              type="button"
              className={`${styles.quickBtn} ${styles.quickBtnAccent}`}
              disabled={!downloadAllowed || busy}
              onClick={() => void handleDownload()}
            >
              {busy ? "Hazırlanıyor..." : `İndir (${selectedFormat === "hsyncad" ? ".hsyncad" : `.${selectedFormat}`})`}
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
}
