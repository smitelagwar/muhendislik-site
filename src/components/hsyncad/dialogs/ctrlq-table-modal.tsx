"use client";

import React, { useEffect, useMemo, useState } from "react";
import type {
  CommandBus,
  HsyncadDocumentV2,
  RebarLockModeV2,
} from "../../../lib/hsyncad/document-v2";
import {
  CTRLQ_TABLES_8_SPEC,
  CTRLQ_TABLE_KINDS,
  filterCtrlQRowsByStatus,
  projectCtrlQTableRows,
  toggleRebarLockDS,
  type CtrlQPreAnalysisSnapshot,
  type CtrlQStatusFilter,
  type CtrlQTableKind,
  type CtrlQTableRow,
} from "./specs/ctrlq-tables-8";
import styles from "./dialog-engine.module.css";

export interface CtrlQTableModalProps {
  document: HsyncadDocumentV2;
  commandBus?: CommandBus;
  initialKind?: CtrlQTableKind;
  preAnalysis?: CtrlQPreAnalysisSnapshot;
  theme?: "light" | "dark";
  onToggleRebarLockDS?: (row: CtrlQTableRow) => void;
  onSelectEntity?: (entityId: string, kind: CtrlQTableKind) => void;
  onClose: () => void;
}

function getDsButtonTitle(mode: RebarLockModeV2, reviewReason: string | null): string {
  if (mode === "locked") {
    return "Donatı kilitli (DS). Otomatik tasarıma (auto) dönmek için tıklayın.";
  }
  if (mode === "review") {
    return reviewReason ?? "Geometri değişti — kilitli donatı inceleme bekliyor. Onaylamak için tıklayın.";
  }
  return "Otomatik tasarım (auto). Donatıyı kilitlemek (DS) için tıklayın.";
}

/**
 * 8 Gerçek ideCAD `Ctrl+Q` Betonarme Tasarım Tablosu & `DS` Donatı Kilidi Modalı.
 * Mevcut `dialog-engine.module.css` Açık/Koyu tema tokenlarını kullanır.
 */
export function CtrlQTableModal({
  document: doc,
  commandBus,
  initialKind = "column",
  preAnalysis,
  theme,
  onToggleRebarLockDS,
  onSelectEntity,
  onClose,
}: CtrlQTableModalProps): React.ReactElement {
  const [activeKind, setActiveKind] = useState<CtrlQTableKind>(initialKind);
  const [statusFilter, setStatusFilter] = useState<CtrlQStatusFilter>("all");
  const [floorFilter, setFloorFilter] = useState<string>("all");
  const [selectedEntityId, setSelectedEntityId] = useState<string | null>(null);
  const [localVersion, setLocalVersion] = useState<number>(0);

  const activeDoc = commandBus ? commandBus.getWorkingDraft() : doc;
  const activeSpec = CTRLQ_TABLES_8_SPEC[activeKind];

  const allRows = useMemo(
    () => {
      void localVersion;
      return projectCtrlQTableRows(activeDoc, activeKind, preAnalysis);
    },
    [activeDoc, activeKind, preAnalysis, localVersion],
  );

  const filteredRows = useMemo(() => {
    const byStatus = filterCtrlQRowsByStatus(allRows, statusFilter);
    if (floorFilter === "all") {
      return byStatus;
    }
    return byStatus.filter((r) => r.floorId === floorFilter);
  }, [allRows, statusFilter, floorFilter]);

  const counts = useMemo(() => {
    let adequate = 0;
    let inadequate = 0;
    let review = 0;
    for (const r of allRows) {
      if (r.status === "YETERLİ") adequate++;
      else inadequate++;
      if (r.dsMode === "review") review++;
    }
    return { total: allRows.length, adequate, inadequate, review };
  }, [allRows]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  const handleDsClick = (row: CtrlQTableRow): void => {
    if (onToggleRebarLockDS) {
      onToggleRebarLockDS(row);
      return;
    }
    if (commandBus) {
      toggleRebarLockDS(commandBus, row.rebarTargetKind, row.entityId);
      setLocalVersion((v) => v + 1);
    }
  };

  return (
    <div
      className={styles.backdrop}
      data-theme={theme}
      role="dialog"
      aria-modal="true"
      aria-label={`Ctrl+Q Betonarme Tasarım — ${activeSpec.title}`}
    >
      <div className={`${styles.dialog} ${styles.sizeXl}`}>
        <header className={styles.header}>
          <div className={styles.titleGroup}>
            <h2 className={styles.title}>Ctrl+Q · {activeSpec.title}</h2>
            <p className={styles.subtitle}>
              Toplam: {counts.total} · Yeterli: {counts.adequate} · Yetersiz: {counts.inadequate} ·
              DS İnceleme: {counts.review}
            </p>
          </div>
          <div className={styles.headerMeta}>
            <span className={styles.selectionBadge}>
              {CTRLQ_TABLE_KINDS.length} Betonarme Tablosu
            </span>
            <button
              type="button"
              className={styles.closeBtn}
              aria-label="Ctrl+Q penceresini kapat"
              onClick={onClose}
            >
              ×
            </button>
          </div>
        </header>

        <div className={styles.bodySplit}>
          <nav className={styles.tabSidebar} role="tablist" aria-label="Ctrl+Q Betonarme Tabloları">
            {CTRLQ_TABLE_KINDS.map((kind, idx) => {
              const spec = CTRLQ_TABLES_8_SPEC[kind];
              const isActive = kind === activeKind;
              return (
                <button
                  key={kind}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  className={`${styles.tabButton} ${isActive ? styles.tabButtonActive : ""}`}
                  onClick={() => {
                    setActiveKind(kind);
                    setSelectedEntityId(null);
                  }}
                >
                  <span>{spec.shortLabel}</span>
                  <span className={styles.tabIndex}>{String(idx + 1).padStart(2, "0")}</span>
                </button>
              );
            })}
          </nav>

          <section className={styles.tabContent} role="tabpanel" aria-label={activeSpec.title}>
            <div className={styles.fieldGrid} style={{ marginBottom: 12 }}>
              <div className={styles.fieldCard}>
                <label htmlFor="ctrlq-status-filter" className={styles.fieldLabel}>
                  Durum Filtresi (YETERLİ / YETERSİZ)
                </label>
                <select
                  id="ctrlq-status-filter"
                  className={styles.selectInput}
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value as CtrlQStatusFilter)}
                >
                  <option value="all">Tümü ({counts.total})</option>
                  <option value="adequate">Yalnız YETERLİ ({counts.adequate})</option>
                  <option value="inadequate">Yalnız YETERSİZ ({counts.inadequate})</option>
                  <option value="review">DS İnceleme Bekleyenler ({counts.review})</option>
                </select>
              </div>

              <div className={styles.fieldCard}>
                <label htmlFor="ctrlq-floor-filter" className={styles.fieldLabel}>
                  Kat Filtresi
                </label>
                <select
                  id="ctrlq-floor-filter"
                  className={styles.selectInput}
                  value={floorFilter}
                  onChange={(e) => setFloorFilter(e.target.value)}
                >
                  <option value="all">Tüm Katlar</option>
                  {activeDoc.graph.floors.map((floor) => (
                    <option key={floor.id} value={floor.id}>
                      {floor.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className={styles.dataTableWrap} style={{ maxHeight: 420 }}>
              <table className={styles.dataTable}>
                <thead>
                  <tr>
                    {activeSpec.columns.map((col) => (
                      <th key={col.key} style={{ textAlign: col.align ?? "left" }}>
                        {col.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filteredRows.length === 0 ? (
                    <tr>
                      <td colSpan={activeSpec.columns.length} className={styles.fieldHint}>
                        Seçili filtreye uyan {activeSpec.shortLabel.toLocaleLowerCase("tr-TR")} kaydı bulunamadı.
                      </td>
                    </tr>
                  ) : (
                    filteredRows.map((row) => {
                      const isSelected = row.entityId === selectedEntityId;
                      return (
                        <tr
                          key={row.entityId}
                          className={`${styles.rowSelectable} ${isSelected ? styles.rowSelected : ""}`}
                          onClick={() => {
                            setSelectedEntityId(row.entityId);
                            onSelectEntity?.(row.entityId, row.tableKind);
                          }}
                        >
                          {activeSpec.columns.map((col) => {
                            if (col.key === "ds") {
                              return (
                                <td key="ds" style={{ textAlign: "center" }}>
                                  <button
                                    type="button"
                                    className={
                                      row.dsMode === "locked"
                                        ? styles.primaryBtn
                                        : styles.secondaryBtn
                                    }
                                    style={{
                                      minHeight: 24,
                                      padding: "2px 8px",
                                      fontSize: 10.5,
                                      ...(row.dsMode === "review"
                                        ? {
                                            borderColor: "var(--dlg-warning-border)",
                                            background: "var(--dlg-warning-bg)",
                                          }
                                        : {}),
                                    }}
                                    title={getDsButtonTitle(row.dsMode, row.dsReviewReason)}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleDsClick(row);
                                    }}
                                  >
                                    {row.cells.ds}
                                  </button>
                                </td>
                              );
                            }

                            if (col.key === "status") {
                              const isInadequate = row.status === "YETERSİZ";
                              return (
                                <td
                                  key="status"
                                  style={{
                                    textAlign: "center",
                                    fontWeight: 650,
                                    color: isInadequate ? "var(--dlg-danger)" : "var(--dlg-accent)",
                                  }}
                                  title={row.reason ?? undefined}
                                >
                                  {row.status}
                                </td>
                              );
                            }

                            return (
                              <td
                                key={col.key}
                                style={{ textAlign: col.align ?? "left" }}
                              >
                                {row.cells[col.key] ?? "—"}
                              </td>
                            );
                          })}
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>

        <footer className={styles.footer}>
          <div className={styles.footerLeft}>
            <span className={styles.fieldHint}>
              DS: OTO (otomatik) → KİLİTLİ (sabit donatı) · Kesit değişiminde KİLİTLİ → İNCELE
            </span>
          </div>
          <div className={styles.footerRight}>
            <button type="button" className={styles.primaryBtn} onClick={onClose}>
              Kapat
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
}
