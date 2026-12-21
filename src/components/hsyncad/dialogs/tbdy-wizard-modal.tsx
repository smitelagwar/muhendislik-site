"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import type { AnalysisSettingsV2 } from "../../../lib/hsyncad/document-v2";
import {
  TBDY_NODE_BY_NAME,
  createTbdyWizardState,
  evaluateCellDisplayText,
  evaluateCellEnabled,
  evaluateSelectionEnabled,
  extractTbdyWizardSelection,
  getVisibleWizardPages,
  goNextPage,
  goPrevPage,
  gotoWizardPage,
  selectWizardOption,
  setMapParameters,
  setStoryHeightHN,
  type TbdyWizardMode,
  type TbdyWizardNodeName,
  type TbdyWizardSelectionV2,
  type TbdyWizardState,
} from "../../../lib/hsyncad/tbdy-wizard";
import styles from "./dialog-engine.module.css";

export interface TbdyWizardModalProps {
  mode?: TbdyWizardMode;
  initialAnalysisSettings?: AnalysisSettingsV2;
  initialBuildingHeightHnM?: number;
  theme?: "light" | "dark";
  onOpenStorySettings?: () => void;
  onApply: (selection: TbdyWizardSelectionV2) => void;
  onCancel: () => void;
}

export function TbdyWizardModal({
  mode = "full",
  initialAnalysisSettings,
  initialBuildingHeightHnM,
  theme,
  onOpenStorySettings,
  onApply,
  onCancel,
}: TbdyWizardModalProps): React.ReactElement {
  const [wizardState, setWizardState] = useState<TbdyWizardState>(() =>
    createTbdyWizardState({
      mode,
      initialAnalysisSettings,
      initialBuildingHeightHnM,
    }),
  );

  const [latInput, setLatInput] = useState<string>(() => {
    const val = wizardState.selections.harita?.params?.latitude ?? wizardState.keptCoordinates?.latitude;
    return val !== undefined ? String(val) : "39.6602";
  });
  const [lonInput, setLonInput] = useState<string>(() => {
    const val = wizardState.selections.harita?.params?.longitude ?? wizardState.keptCoordinates?.longitude;
    return val !== undefined ? String(val) : "35.8842";
  });
  const [ssInput, setSsInput] = useState<string>(() => {
    const val = wizardState.selections.harita?.params?.ss;
    return val !== undefined ? String(val) : "0.720";
  });
  const [s1Input, setS1Input] = useState<string>(() => {
    const val = wizardState.selections.harita?.params?.s1;
    return val !== undefined ? String(val) : "0.210";
  });
  const [hnInput, setHnInput] = useState<string>(() => {
    const val = wizardState.selections.HN?.params?.HN ?? initialBuildingHeightHnM;
    return val !== undefined ? String(val) : "15.0";
  });
  const [actionError, setActionError] = useState<string | null>(null);

  const visiblePages = useMemo(() => getVisibleWizardPages(wizardState), [wizardState]);
  const currentNode = TBDY_NODE_BY_NAME[wizardState.currentPageName];
  const currentVisibleIdx = visiblePages.findIndex((p) => p.name === wizardState.currentPageName);
  const extracted = useMemo(() => extractTbdyWizardSelection(wizardState), [wizardState]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === "Escape") {
        event.preventDefault();
        onCancel();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onCancel]);

  const handleSelectOption = useCallback((pageName: TbdyWizardNodeName, value: string) => {
    setActionError(null);
    setWizardState((prev) => {
      try {
        return selectWizardOption(prev, pageName, value);
      } catch (err) {
        setActionError(err instanceof Error ? err.message : "Seçim uygulanamadı.");
        return prev;
      }
    });
  }, []);

  const handleApplyMap = useCallback(() => {
    const latitude = Number(latInput.replace(",", "."));
    const longitude = Number(lonInput.replace(",", "."));
    const ss = Number(ssInput.replace(",", "."));
    const s1 = Number(s1Input.replace(",", "."));
    if (
      !Number.isFinite(latitude) ||
      !Number.isFinite(longitude) ||
      !Number.isFinite(ss) ||
      !Number.isFinite(s1) ||
      ss < 0 ||
      s1 < 0
    ) {
      setActionError("Koordinat ve Ss / S1 değerleri geçerli pozitif sayılar olmalıdır.");
      return;
    }
    setActionError(null);
    setWizardState((prev) => setMapParameters(prev, { latitude, longitude, ss, s1 }));
  }, [latInput, lonInput, ssInput, s1Input]);

  const handleApplyHn = useCallback(() => {
    const hn = Number(hnInput.replace(",", "."));
    if (!Number.isFinite(hn) || hn <= 0) {
      setActionError("Bina toplam yüksekliği (HN) pozitif bir sayı olmalıdır.");
      return;
    }
    setActionError(null);
    setWizardState((prev) => setStoryHeightHN(prev, hn));
  }, [hnInput]);

  const isSummaryStep = currentNode.type === "summary";
  const hasCurrentSelection =
    isSummaryStep ||
    currentNode.infoScreen === true ||
    wizardState.selections[currentNode.name] !== undefined;

  return (
    <div
      className={styles.backdrop}
      data-theme={theme}
      role="dialog"
      aria-modal="true"
      aria-label="TBDY 2018 Parametre Sihirbazı"
    >
      <div className={`${styles.dialog} ${styles.sizeXl}`}>
        <header className={styles.header}>
          <div className={styles.titleGroup}>
            <h2 className={styles.title}>
              TBDY 2018 Deprem Parametreleri Sihirbazı
            </h2>
            <p className={styles.subtitle}>
              {mode === "spectrum"
                ? "Tasarım Spektrumu Modu (4 Adım)"
                : `Tam Sihirbaz Modu (${visiblePages.length} Görünür Adım · 32-Düğüm Durum Makinesi)`}
            </p>
          </div>
          <div className={styles.headerMeta}>
            <button
              type="button"
              className={styles.closeBtn}
              aria-label="Sihirbazı kapat"
              onClick={onCancel}
            >
              ×
            </button>
          </div>
        </header>

        <div className={styles.bodySplit}>
          <nav className={styles.tabSidebar} aria-label="TBDY 2018 Sihirbaz Adımları">
            {visiblePages.map((page, idx) => {
              const isActive = page.name === currentNode.name;
              const sel = wizardState.selections[page.name];
              return (
                <button
                  key={page.name}
                  type="button"
                  className={`${styles.wizardStepItem} ${isActive ? styles.wizardStepActive : ""} ${sel ? styles.wizardStepDone : ""}`}
                  onClick={() => setWizardState((prev) => gotoWizardPage(prev, page.name))}
                >
                  <span className={styles.wizardStepTitle}>
                    <span className={styles.tabIndex}>
                      {page.type === "summary" ? "✓" : String(idx + 1).padStart(2, "0")}
                    </span>{" "}
                    {page.title}
                  </span>
                  {sel?.expression ? (
                    <span className={styles.wizardExpr} title={sel.expression}>
                      {sel.expression}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </nav>

          <section className={styles.tabContent}>
            <div className={styles.fieldCard}>
              <h3 className={styles.title}>{currentNode.title}</h3>
              <p className={styles.subtitle}>{currentNode.aim}</p>
            </div>

            {actionError ? (
              <div className={`${styles.infoBanner} ${styles.bannerWarning}`} role="alert">
                {actionError}
              </div>
            ) : null}

            <div style={{ marginTop: 12 }}>
              {currentNode.type === "list" || currentNode.type === "selection" ? (
                <div className={styles.optionCards}>
                  {(currentNode.options ?? []).map((opt) => {
                    const enabled = evaluateSelectionEnabled(wizardState, currentNode.name, opt.value);
                    const selected = wizardState.selections[currentNode.name]?.id === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        disabled={!enabled}
                        className={`${styles.optionCard} ${selected ? styles.optionCardSelected : ""} ${!enabled ? styles.optionCardDisabled : ""}`}
                        onClick={() => handleSelectOption(currentNode.name, opt.value)}
                      >
                        <strong>{opt.title}</strong>
                        {opt.description ? (
                          <span className={styles.fieldHint}>{opt.description}</span>
                        ) : null}
                        <span className={styles.wizardExpr}>{opt.expression}</span>
                      </button>
                    );
                  })}
                </div>
              ) : null}

              {currentNode.type === "map" ? (
                <div className={styles.fieldGrid}>
                  <div className={styles.fieldCard}>
                    <label htmlFor="tbdy-lat" className={styles.fieldLabel}>Enlem (°)</label>
                    <input
                      id="tbdy-lat"
                      type="text"
                      className={`${styles.textInput} ${styles.monoInput}`}
                      value={latInput}
                      onChange={(e) => setLatInput(e.target.value)}
                    />
                  </div>
                  <div className={styles.fieldCard}>
                    <label htmlFor="tbdy-lon" className={styles.fieldLabel}>Boylam (°)</label>
                    <input
                      id="tbdy-lon"
                      type="text"
                      className={`${styles.textInput} ${styles.monoInput}`}
                      value={lonInput}
                      onChange={(e) => setLonInput(e.target.value)}
                    />
                  </div>
                  <div className={styles.fieldCard}>
                    <label htmlFor="tbdy-ss" className={styles.fieldLabel}>Ss (Kısa Periyot Harita İvmesi)</label>
                    <input
                      id="tbdy-ss"
                      type="text"
                      className={`${styles.textInput} ${styles.monoInput}`}
                      value={ssInput}
                      onChange={(e) => setSsInput(e.target.value)}
                    />
                  </div>
                  <div className={styles.fieldCard}>
                    <label htmlFor="tbdy-s1" className={styles.fieldLabel}>S1 (1.0 sn Periyot Harita İvmesi)</label>
                    <input
                      id="tbdy-s1"
                      type="text"
                      className={`${styles.textInput} ${styles.monoInput}`}
                      value={s1Input}
                      onChange={(e) => setS1Input(e.target.value)}
                    />
                  </div>
                  <div className={`${styles.fieldCard} ${styles.fieldFull}`}>
                    <button type="button" className={styles.secondaryBtn} onClick={handleApplyMap}>
                      Çevrimdışı Hesapla ve Uygula (Fs, F1, SDS, SD1)
                    </button>
                  </div>
                  {extracted.sds !== null && extracted.sd1 !== null ? (
                    <div className={`${styles.infoBanner} ${styles.bannerAccent} ${styles.fieldFull}`}>
                      <strong>Hesaplanan Tasarım Spektrumu:</strong>{" "}
                      Fs = {extracted.fs?.toFixed(3)} · F1 = {extracted.f1?.toFixed(3)} ·{" "}
                      SDS = {extracted.sds.toFixed(3)} · SD1 = {extracted.sd1.toFixed(3)}
                    </div>
                  ) : null}
                </div>
              ) : null}

              {currentNode.type === "dialog" ? (
                <div className={styles.fieldGrid}>
                  <div className={styles.fieldCard}>
                    <label htmlFor="tbdy-hn" className={styles.fieldLabel}>
                      Bina Toplam Yüksekliği (HN) [m]
                    </label>
                    <div className={styles.inputWrap}>
                      <input
                        id="tbdy-hn"
                        type="text"
                        className={`${styles.textInput} ${styles.monoInput}`}
                        value={hnInput}
                        onChange={(e) => setHnInput(e.target.value)}
                      />
                      <span className={styles.unitTag}>m</span>
                    </div>
                  </div>
                  <div className={styles.fieldCard} style={{ justifyContent: "flex-end" }}>
                    <div className={styles.inputWrap}>
                      <button type="button" className={styles.secondaryBtn} onClick={handleApplyHn}>
                        HN Yüksekliğini Uygula
                      </button>
                      {onOpenStorySettings ? (
                        <button
                          type="button"
                          className={styles.secondaryBtn}
                          onClick={onOpenStorySettings}
                        >
                          Kat Genel Ayarları (kg)...
                        </button>
                      ) : null}
                    </div>
                  </div>
                </div>
              ) : null}

              {currentNode.type === "table" ? (
                <div className={styles.dataTableWrap}>
                  <table className={styles.dataTable}>
                    <thead>
                      <tr>
                        <th>Seçenek</th>
                        <th>Açıklama / Detay</th>
                        <th>Değer / Sınır</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(currentNode.options ?? []).map((opt, rowIdx) => {
                        const rowEnabled = currentNode.autoSelect
                          ? true
                          : evaluateCellEnabled(wizardState, currentNode.name, 1, rowIdx);
                        const isSelected =
                          wizardState.selections[currentNode.name]?.id === opt.value ||
                          (currentNode.name === "DTS" &&
                            wizardState.selections.DTS?.id?.startsWith(opt.value));
                        const rawTail =
                          opt.columns && opt.columns.length > 0
                            ? opt.columns[opt.columns.length - 1]!
                            : opt.expression;
                        const displayTail = evaluateCellDisplayText(
                          wizardState,
                          currentNode.name,
                          rowIdx,
                          rawTail,
                        );
                        return (
                          <tr
                            key={opt.value}
                            className={`${rowEnabled && !currentNode.autoSelect ? styles.rowSelectable : ""} ${isSelected ? styles.rowSelected : ""} ${!rowEnabled ? styles.rowDisabled : ""}`}
                            onClick={() => {
                              if (!currentNode.autoSelect && rowEnabled) {
                                handleSelectOption(currentNode.name, opt.value);
                              }
                            }}
                          >
                            <td><strong>{opt.expression}</strong></td>
                            <td>{opt.title}</td>
                            <td>{displayTail}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ) : null}

              {currentNode.type === "summary" ? (
                <div className={styles.summaryList}>
                  <div className={styles.summaryItem}>
                    <span className={styles.summaryKey}>Deprem Düzeyi</span>
                    <span className={styles.summaryVal}>{extracted.dyhd ?? "—"}</span>
                  </div>
                  <div className={styles.summaryItem}>
                    <span className={styles.summaryKey}>Yerel Zemin Sınıfı</span>
                    <span className={styles.summaryVal}>{extracted.soilClass ?? "—"}</span>
                  </div>
                  <div className={styles.summaryItem}>
                    <span className={styles.summaryKey}>SDS / SD1</span>
                    <span className={styles.summaryVal}>
                      {extracted.sds !== null && extracted.sd1 !== null
                        ? `${extracted.sds.toFixed(3)} / ${extracted.sd1.toFixed(3)}`
                        : "—"}
                    </span>
                  </div>
                  {mode === "full" ? (
                    <>
                      <div className={styles.summaryItem}>
                        <span className={styles.summaryKey}>BKS / I</span>
                        <span className={styles.summaryVal}>
                          {extracted.bks !== null
                            ? `BKS=${extracted.bks} (I=${extracted.importanceI})`
                            : "—"}
                        </span>
                      </div>
                      <div className={styles.summaryItem}>
                        <span className={styles.summaryKey}>DTS / BYS</span>
                        <span className={styles.summaryVal}>
                          {extracted.dts ?? "—"} / {extracted.bys ?? "—"}
                        </span>
                      </div>
                      <div className={styles.summaryItem}>
                        <span className={styles.summaryKey}>X Yönü (R / D)</span>
                        <span className={styles.summaryVal}>
                          {extracted.rCoefficientX !== null
                            ? `R=${extracted.rCoefficientX}, D=${extracted.dCoefficientX}`
                            : "—"}
                        </span>
                      </div>
                      <div className={styles.summaryItem}>
                        <span className={styles.summaryKey}>Y Yönü (R / D)</span>
                        <span className={styles.summaryVal}>
                          {extracted.rCoefficientY !== null
                            ? `R=${extracted.rCoefficientY}, D=${extracted.dCoefficientY}`
                            : "—"}
                        </span>
                      </div>
                      <div className={styles.summaryItem}>
                        <span className={styles.summaryKey}>Diyafram</span>
                        <span className={styles.summaryVal}>
                          {extracted.diaphragmMode === "semiRigid"
                            ? "Yarı Rijit"
                            : extracted.diaphragmMode === "rigid"
                              ? "Tam Rijit"
                              : "—"}
                        </span>
                      </div>
                    </>
                  ) : null}
                </div>
              ) : null}
            </div>
          </section>
        </div>

        <footer className={styles.footer}>
          <div className={styles.footerLeft}>
            <button
              type="button"
              className={styles.secondaryBtn}
              disabled={currentVisibleIdx <= 0}
              onClick={() => setWizardState((prev) => goPrevPage(prev))}
            >
              ← Geri
            </button>
          </div>
          <div className={styles.footerRight}>
            <button type="button" className={styles.secondaryBtn} onClick={onCancel}>
              İptal
            </button>
            {isSummaryStep ? (
              <button
                type="button"
                className={styles.primaryBtn}
                disabled={!extracted.completed}
                onClick={() => onApply(extracted)}
              >
                Kaydet ve Uygula
              </button>
            ) : (
              <button
                type="button"
                className={styles.primaryBtn}
                disabled={!hasCurrentSelection}
                onClick={() => setWizardState((prev) => goNextPage(prev))}
              >
                İleri →
              </button>
            )}
          </div>
        </footer>
      </div>
    </div>
  );
}
