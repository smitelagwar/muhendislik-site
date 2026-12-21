"use client";

import React from "react";
import type {
  DeterministicSolveRequestV1,
  GeometryCheckReport,
  QaV2AuditReport,
  RealTakeoffReport,
} from "../../../lib/hsyncad/qa-and-takeoff";
import type { QaDrawerTabV2 } from "./hsyncad-v2-store";
import styles from "./hsyncad-v2-shell.module.css";

export interface PreAnalysisSummaryAdapter {
  readonly status: "idle" | "completed" | "blocked";
  readonly fundamentalPeriodSec?: number;
  readonly maxDriftRatio?: number;
  readonly sufficientCount: number;
  readonly warningCount: number;
  readonly insufficientCount: number;
  readonly noteTr?: string;
}

export interface QaTakeoffDrawerProps {
  activeTab: QaDrawerTabV2;
  qaReport: QaV2AuditReport;
  gkReport: GeometryCheckReport;
  takeoffReport: RealTakeoffReport;
  solveRequest: DeterministicSolveRequestV1;
  preAnalysisSummary?: PreAnalysisSummaryAdapter | null;
  onSelectTab: (tab: QaDrawerTabV2) => void;
  onFocusElement: (entityId: string) => void;
  onRunPreAnalysis?: () => void;
  onShowAllDeficiencies: () => void;
  onClose: () => void;
}

export function QaTakeoffDrawer({
  activeTab,
  qaReport,
  gkReport,
  takeoffReport,
  solveRequest,
  preAnalysisSummary,
  onSelectTab,
  onFocusElement,
  onRunPreAnalysis,
  onShowAllDeficiencies,
  onClose,
}: QaTakeoffDrawerProps): React.ReactElement {
  return (
    <aside className={styles.qaDrawer} aria-label="QA v2.0, GK, Metraj ve Hızlı Ön Analiz Çekmecesi">
      <div className={styles.panelHeader}>
        <h2 className={styles.panelTitle}>Mühendislik Denetim & Metraj</h2>
        <button type="button" className={styles.paneIconBtn} aria-label="Çekmeceyi kapat" onClick={onClose}>
          ×
        </button>
      </div>

      <div className={styles.drawerTabRow} role="tablist" aria-label="Denetim Çekmecesi Sekmeleri">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "qa"}
          className={`${styles.drawerTabBtn} ${activeTab === "qa" ? styles.drawerTabBtnActive : ""}`}
          onClick={() => onSelectTab("qa")}
        >
          QA v2.0
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "gk"}
          className={`${styles.drawerTabBtn} ${activeTab === "gk" ? styles.drawerTabBtnActive : ""}`}
          onClick={() => onSelectTab("gk")}
        >
          GK (15)
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "takeoff"}
          className={`${styles.drawerTabBtn} ${activeTab === "takeoff" ? styles.drawerTabBtnActive : ""}`}
          onClick={() => onSelectTab("takeoff")}
        >
          Metraj
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "pre-analysis"}
          className={`${styles.drawerTabBtn} ${activeTab === "pre-analysis" ? styles.drawerTabBtnActive : ""}`}
          onClick={() => onSelectTab("pre-analysis")}
        >
          Ön Analiz
        </button>
      </div>

      <div className={styles.drawerContent}>
        {activeTab === "qa" ? (
          <>
            <div className={styles.kpiGrid}>
              <div className={styles.kpiCard}>
                <span className={styles.kpiLabel}>Genel Karar</span>
                <span className={styles.kpiValue}>
                  {qaReport.overallVerdict === "READY"
                    ? "HAZIR"
                    : qaReport.overallVerdict === "NEEDS_REVIEW"
                      ? "İNCELEME"
                      : "BLOKLU"}
                </span>
              </div>
              <div className={styles.kpiCard}>
                <span className={styles.kpiLabel}>Hata / Uyarı</span>
                <span className={`${styles.kpiValue} ${styles.mono}`}>
                  {qaReport.totalErrors} / {qaReport.totalWarnings}
                </span>
              </div>
            </div>

            {qaReport.gates.map((gate) => (
              <div key={gate.gateId} className={styles.cardBox}>
                <div className={styles.cardHeaderRow}>
                  <strong>
                    {gate.gateId} · {gate.titleTr}
                  </strong>
                  <span
                    className={`${styles.statusPill} ${
                      gate.status === "PASS"
                        ? styles.pillPass
                        : gate.status === "WARN"
                          ? styles.pillWarn
                          : styles.pillFail
                    }`}
                  >
                    {gate.status === "PASS" ? "GEÇTİ" : gate.status === "WARN" ? "UYARI" : "HATA"}
                  </span>
                </div>
                {gate.findings.length === 0 ? (
                  <span className={styles.treeSubLabel}>Bulgu yok.</span>
                ) : (
                  gate.findings.slice(0, 6).map((f, idx) => (
                    <button
                      key={`${gate.gateId}-${f.code}-${idx}`}
                      type="button"
                      className={styles.findingItemBtn}
                      onClick={() => {
                        if (f.elementIds[0]) onFocusElement(f.elementIds[0]);
                      }}
                    >
                      <span style={{ fontWeight: 650 }}>
                        {f.severity === "error" ? "⛔" : "⚠"} {f.code}
                      </span>
                      <span className={styles.treeSubLabel} style={{ whiteSpace: "normal" }}>
                        {f.message}
                      </span>
                    </button>
                  ))
                )}
              </div>
            ))}
          </>
        ) : null}

        {activeTab === "gk" ? (
          <>
            <div className={styles.kpiGrid}>
              <div className={styles.kpiCard}>
                <span className={styles.kpiLabel}>Denetlenen Kural</span>
                <span className={`${styles.kpiValue} ${styles.mono}`}>{gkReport.checkedRules} / 15</span>
              </div>
              <div className={styles.kpiCard}>
                <span className={styles.kpiLabel}>Hata / Uyarı</span>
                <span className={`${styles.kpiValue} ${styles.mono}`}>
                  {gkReport.errorCount} / {gkReport.warningCount}
                </span>
              </div>
            </div>

            {gkReport.items.length === 0 ? (
              <div className={styles.cardBox}>
                <span className={`${styles.statusPill} ${styles.pillPass}`}>
                  15 maddeli Geometri Kontrolü hatasız geçti.
                </span>
              </div>
            ) : (
              gkReport.items.map((item, idx) => (
                <button
                  key={`gk-${item.checkIndex}-${idx}`}
                  type="button"
                  className={styles.findingItemBtn}
                  onClick={() => {
                    if (item.elementIds[0]) onFocusElement(item.elementIds[0]);
                  }}
                >
                  <div className={styles.cardHeaderRow}>
                    <strong>
                      #{item.checkIndex} · {item.idecadLabel}
                    </strong>
                    <span className={`${styles.statusPill} ${item.severity === "error" ? styles.pillFail : styles.pillWarn}`}>
                      {item.severity === "error" ? "HATA" : "UYARI"}
                    </span>
                  </div>
                  <span className={styles.treeSubLabel} style={{ whiteSpace: "normal" }}>
                    {item.message}
                  </span>
                </button>
              ))
            )}
          </>
        ) : null}

        {activeTab === "takeoff" ? (
          <>
            <div className={styles.kpiGrid}>
              <div className={styles.kpiCard}>
                <span className={styles.kpiLabel}>Net Beton</span>
                <span className={`${styles.kpiValue} ${styles.mono}`}>
                  {takeoffReport.buildingTotal.concreteM3.toFixed(2)} m³
                </span>
              </div>
              <div className={styles.kpiCard}>
                <span className={styles.kpiLabel}>Kalıp Alanı</span>
                <span className={`${styles.kpiValue} ${styles.mono}`}>
                  {takeoffReport.buildingTotal.formworkM2.toFixed(2)} m²
                </span>
              </div>
              <div className={styles.kpiCard}>
                <span className={styles.kpiLabel}>Donatı Ağırlığı</span>
                <span className={`${styles.kpiValue} ${styles.mono}`}>
                  {takeoffReport.buildingTotal.rebarKg.toFixed(0)} kg
                </span>
              </div>
              <div className={styles.kpiCard}>
                <span className={styles.kpiLabel}>Donatı Oranı</span>
                <span className={`${styles.kpiValue} ${styles.mono}`}>
                  {takeoffReport.buildingTotal.rebarRatioKgPerM3.toFixed(1)} kg/m³
                </span>
              </div>
            </div>

            <div className={styles.cardBox}>
              <div className={styles.cardHeaderRow}>
                <strong>Donatı Kaynağı</strong>
                <span
                  className={`${styles.statusPill} ${
                    takeoffReport.rebarSource === "f9-dogrulanmis" ? styles.pillPass : styles.pillWarn
                  }`}
                >
                  {takeoffReport.rebarSourceLabelTr}
                </span>
              </div>
              <span className={styles.treeSubLabel} style={{ whiteSpace: "normal" }}>
                Boşluk düşümü: {takeoffReport.buildingTotal.deductedOpeningVolumeM3.toFixed(3)} m³ · Düğüm bindirme düşümü:{" "}
                {takeoffReport.buildingTotal.deductedNodeOverlapVolumeM3.toFixed(3)} m³
              </span>
            </div>

            <div className={styles.cardBox}>
              <strong>Kategori Bazlı Özet</strong>
              <table className={styles.compactTable}>
                <thead>
                  <tr>
                    <th>Eleman</th>
                    <th>Beton (m³)</th>
                    <th>Kalıp (m²)</th>
                    <th>Demir (kg)</th>
                  </tr>
                </thead>
                <tbody>
                  {takeoffReport.byCategory.map((row) => (
                    <tr key={row.key}>
                      <td>{row.labelTr}</td>
                      <td className={styles.mono}>{row.concreteM3.toFixed(2)}</td>
                      <td className={styles.mono}>{row.formworkM2.toFixed(1)}</td>
                      <td className={styles.mono}>{row.rebarKg.toFixed(0)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        ) : null}

        {activeTab === "pre-analysis" ? (
          <>
            <div className={styles.disclaimerBanner} role="note">
              <strong>Ön Analiz (Resmi Yeterlilik Değildir):</strong> Hızlı 3B ön analiz mühendislik ön kontrolüdür; resmi statik yeterlilik ve ruhsat raporu dışa aktarılan <code>.ide10/.ide11</code> dosyasında ideCAD <strong>F9</strong> ile doğrulanır (A3).
            </div>

            <div className={styles.kpiGrid}>
              <div className={styles.kpiCard}>
                <span className={styles.kpiLabel}>Düğüm / Çubuk</span>
                <span className={`${styles.kpiValue} ${styles.mono}`}>
                  {solveRequest.nodes.length} / {solveRequest.frameMembers.length}
                </span>
              </div>
              <div className={styles.kpiCard}>
                <span className={styles.kpiLabel}>Kabuk / BAND (Δ=0)</span>
                <span className={`${styles.kpiValue} ${styles.mono}`}>
                  {solveRequest.shellRegions.length} / {solveRequest.nonStructuralBandIds.length}
                </span>
              </div>
            </div>

            {preAnalysisSummary ? (
              <div className={styles.cardBox}>
                <div className={styles.cardHeaderRow}>
                  <strong>ADR-055 Yetersizlik Özeti</strong>
                  <span
                    className={`${styles.statusPill} ${
                      preAnalysisSummary.insufficientCount > 0
                        ? styles.pillFail
                        : preAnalysisSummary.warningCount > 0
                          ? styles.pillWarn
                          : styles.pillPass
                    }`}
                  >
                    {preAnalysisSummary.sufficientCount} Yeterli · {preAnalysisSummary.warningCount} Uyarı ·{" "}
                    {preAnalysisSummary.insufficientCount} Yetersiz
                  </span>
                </div>
                {preAnalysisSummary.fundamentalPeriodSec !== undefined ? (
                  <span className={`${styles.treeSubLabel} ${styles.mono}`}>
                    Yaklaşık T₁ = {preAnalysisSummary.fundamentalPeriodSec.toFixed(3)} s
                    {preAnalysisSummary.maxDriftRatio !== undefined
                      ? ` · Maks Göreli Öteleme = ${(preAnalysisSummary.maxDriftRatio * 100).toFixed(2)}%`
                      : ""}
                  </span>
                ) : null}
                {preAnalysisSummary.noteTr ? (
                  <span className={styles.treeSubLabel} style={{ whiteSpace: "normal" }}>
                    {preAnalysisSummary.noteTr}
                  </span>
                ) : null}
              </div>
            ) : null}

            <div style={{ display: "flex", gap: 8 }}>
              {onRunPreAnalysis ? (
                <button
                  type="button"
                  className={`${styles.quickBtn} ${styles.quickBtnAccent}`}
                  onClick={onRunPreAnalysis}
                >
                  Hızlı 3B Ön Analizi Çalıştır (F9)
                </button>
              ) : null}
              <button type="button" className={styles.quickBtn} onClick={onShowAllDeficiencies}>
                3B Tüm Yetersizlikler
              </button>
            </div>
          </>
        ) : null}
      </div>
    </aside>
  );
}
