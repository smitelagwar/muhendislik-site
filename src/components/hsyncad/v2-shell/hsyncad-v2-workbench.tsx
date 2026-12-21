"use client";

import React, { useCallback, useEffect, useMemo, useRef, useSyncExternalStore } from "react";
import {
  createEmptyDocumentV2,
  knownFact,
  type DocumentCommandV2,
  type HsyncadDocumentV2,
} from "../../../lib/hsyncad/document-v2";
import {
  buildDeterministicSolveRequest,
  computeRealTakeoff,
  runGeometryCheck15,
  runQaV2Audit,
} from "../../../lib/hsyncad/qa-and-takeoff";
import type { TbdyWizardSelectionV2 } from "../../../lib/hsyncad/tbdy-wizard";
import { TbdyWizardModal } from "../dialogs/tbdy-wizard-modal";
import { DualViewport2D3D } from "./dual-viewport-2d-3d";
import {
  HsyncadV2Store,
  type ActiveModalV2,
  type ElementDeficiencyInfo,
  type PreDownloadDisclosure,
  type SaveAsFormatV2,
  type StructureTreeNodeV2,
  type ThemeModeV2,
} from "./hsyncad-v2-store";
import { QaTakeoffDrawer, type PreAnalysisSummaryAdapter } from "./qa-takeoff-drawer";
import { Ribbon10Tabs } from "./ribbon-10-tabs";
import { SaveAsIdeModal, type SaveAsExportResult } from "./save-as-ide-modal";
import { StatusBarV2 } from "./status-bar-v2";
import { StructureTreePanel } from "./structure-tree-panel";
import styles from "./hsyncad-v2-shell.module.css";

export interface WorkbenchModalSlotContext {
  readonly modal: Exclude<ActiveModalV2, null>;
  readonly document: HsyncadDocumentV2;
  readonly theme: ThemeModeV2;
  readonly selectedEntityIds: readonly string[];
  readonly dispatchCommand: (command: DocumentCommandV2) => void;
  readonly closeModal: () => void;
}

export interface HsyncadV2WorkbenchProps {
  initialDocument?: HsyncadDocumentV2;
  store?: HsyncadV2Store;
  initialTheme?: ThemeModeV2;
  deficienciesByEntityId?: Readonly<Record<string, ElementDeficiencyInfo>>;
  preAnalysisSummary?: PreAnalysisSummaryAdapter | null;
  onRunPreAnalysis?: (document: HsyncadDocumentV2) => void;
  onExportFormat?: (
    format: SaveAsFormatV2,
    disclosure: PreDownloadDisclosure,
    document: HsyncadDocumentV2,
  ) => Promise<SaveAsExportResult> | SaveAsExportResult;
  onDocumentChange?: (document: HsyncadDocumentV2) => void;
  renderModalSlot?: (context: WorkbenchModalSlotContext) => React.ReactNode;
}

export function HsyncadV2Workbench({
  initialDocument,
  store: externalStore,
  initialTheme = "dark",
  deficienciesByEntityId,
  preAnalysisSummary,
  onRunPreAnalysis,
  onExportFormat,
  onDocumentChange,
  renderModalSlot,
}: HsyncadV2WorkbenchProps): React.ReactElement {
  const internalStoreRef = useRef<HsyncadV2Store | null>(null);
  if (!externalStore && !internalStoreRef.current) {
    internalStoreRef.current = new HsyncadV2Store(
      initialDocument ?? createEmptyDocumentV2(),
      initialTheme,
    );
  }
  const activeStore = externalStore ?? internalStoreRef.current!;

  const snapshot = useSyncExternalStore(
    useCallback((cb) => activeStore.subscribe(cb), [activeStore]),
    () => activeStore.getSnapshot(),
    () => activeStore.getSnapshot(),
  );

  const { document, ui, undoCount, redoCount } = snapshot;

  // Canlı mühendislik denetimleri & metraj (yalnız belge değiştiğinde yeniden hesaplanır; UI değişimlerinde sabit kalır)
  const gkReport = useMemo(() => runGeometryCheck15(document), [document]);
  const qaReport = useMemo(() => runQaV2Audit(document), [document]);
  const takeoffReport = useMemo(() => computeRealTakeoff(document), [document]);
  const solveRequest = useMemo(() => buildDeterministicSolveRequest(document), [document]);

  const dispatchCommand = useCallback(
    (cmd: DocumentCommandV2) => {
      const next = activeStore.dispatchDocumentCommand(cmd);
      onDocumentChange?.(next);
    },
    [activeStore, onDocumentChange],
  );

  const handleAction = useCallback(
    (actionId: string) => {
      if (actionId === "action:pre-analysis") {
        activeStore.runAction(actionId);
        onRunPreAnalysis?.(activeStore.getDocument());
        return;
      }
      activeStore.runAction(actionId);
    },
    [activeStore, onRunPreAnalysis],
  );

  const handleTreeOpenProperties = useCallback(
    (node: StructureTreeNodeV2) => {
      if (node.dialogId === "tbdy-wizard") {
        activeStore.openModal({ kind: "tbdy-wizard", mode: "full" });
        return;
      }
      if (node.dialogId === "story-kg") {
        activeStore.openModal({ kind: "story-settings" });
        return;
      }
      if (node.dialogId === "analysis-settings") {
        activeStore.openModal({ kind: "analysis-settings" });
        return;
      }
      if (node.dialogId === "office-profile") {
        activeStore.openModal({ kind: "office-profile" });
        return;
      }
      if (node.entityId) {
        activeStore.openModal({
          kind: "element-dialog",
          dialogId: node.dialogId ?? "selected-properties",
          entityIds: [node.entityId],
        });
      }
    },
    [activeStore],
  );

  const handleApplyTbdyWizard = useCallback(
    (selection: TbdyWizardSelectionV2) => {
      const prevTbdy = document.graph.analysisSettings.tabs.tbdySeismic;
      const prevDiaph = document.graph.analysisSettings.tabs.diaphragm;
      dispatchCommand({
        type: "UpdateAnalysisSettings",
        patch: {
          tbdySeismic: {
            ...prevTbdy,
            ...(selection.ss !== null ? { ss: knownFact(selection.ss, "user", "accepted") } : {}),
            ...(selection.s1 !== null ? { s1: knownFact(selection.s1, "user", "accepted") } : {}),
            ...(selection.sds !== null ? { sds: knownFact(selection.sds, "user", "accepted") } : {}),
            ...(selection.sd1 !== null ? { sd1: knownFact(selection.sd1, "user", "accepted") } : {}),
            ...(selection.soilClass !== null
              ? { soilClass: knownFact(selection.soilClass, "user", "accepted") }
              : {}),
            ...(selection.bks !== null ? { bks: knownFact(selection.bks, "user", "accepted") } : {}),
            ...(selection.importanceI !== null
              ? { importanceI: knownFact(selection.importanceI, "user", "accepted") }
              : {}),
            ...(selection.rCoefficientX !== null
              ? { rCoefficientX: knownFact(selection.rCoefficientX, "user", "accepted") }
              : {}),
            ...(selection.rCoefficientY !== null
              ? { rCoefficientY: knownFact(selection.rCoefficientY, "user", "accepted") }
              : {}),
            ...(selection.dCoefficientX !== null
              ? { dCoefficientX: knownFact(selection.dCoefficientX, "user", "accepted") }
              : {}),
            ...(selection.dCoefficientY !== null
              ? { dCoefficientY: knownFact(selection.dCoefficientY, "user", "accepted") }
              : {}),
            ...(selection.dts !== null ? { dts: knownFact(selection.dts, "user", "accepted") } : {}),
            ...(selection.bys !== null ? { bys: knownFact(selection.bys, "user", "accepted") } : {}),
            ...(selection.latitude !== null
              ? { latitude: knownFact(selection.latitude, "user", "accepted") }
              : {}),
            ...(selection.longitude !== null
              ? { longitude: knownFact(selection.longitude, "user", "accepted") }
              : {}),
            wizardCompleted: knownFact(selection.completed, "user", "accepted"),
          },
          ...(selection.diaphragmMode !== null
            ? {
                diaphragm: {
                  ...prevDiaph,
                  mode: knownFact(selection.diaphragmMode, "user", "accepted"),
                },
              }
            : {}),
        },
      });
      activeStore.closeModal();
      activeStore.setStatusMessage("TBDY 2018 deprem parametreleri belgeye uygulandı.");
    },
    [document.graph.analysisSettings.tabs, dispatchCommand, activeStore],
  );

  // Küresel klavye kısayolları
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      const target = event.target as HTMLElement | null;
      const tag = target?.tagName.toLowerCase() ?? "";
      const isEditingText = tag === "input" || tag === "textarea" || tag === "select";

      if (event.key === "Escape") {
        if (ui.activeModal !== null) {
          activeStore.closeModal();
        } else {
          activeStore.setActiveTool("tool:select", "Seçim aracına dönüldü.");
          activeStore.clearSelection();
        }
        return;
      }

      if (event.key === "F9") {
        event.preventDefault();
        handleAction("action:pre-analysis");
        return;
      }

      if ((event.ctrlKey || event.metaKey) && !isEditingText) {
        const lower = event.key.toLowerCase();
        if (lower === "z") {
          event.preventDefault();
          const prev = activeStore.undo();
          onDocumentChange?.(prev);
        } else if (lower === "y") {
          event.preventDefault();
          const next = activeStore.redo();
          onDocumentChange?.(next);
        } else if (lower === "q") {
          event.preventDefault();
          activeStore.runAction("modal:ctrl-q-rebar");
        } else if (lower === "e") {
          event.preventDefault();
          activeStore.runAction("action:open-properties");
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeStore, ui.activeModal, handleAction, onDocumentChange]);

  const totalBuildingHeightHnM = useMemo(
    () => document.graph.floors.reduce((acc, fl) => acc + fl.heightM, 0),
    [document.graph.floors],
  );

  const renderActiveModal = (): React.ReactNode => {
    if (!ui.activeModal) return null;

    if (ui.activeModal.kind === "save-as-ide") {
      return (
        <SaveAsIdeModal
          document={document}
          onExportFormat={
            onExportFormat
              ? (format, disclosure) => onExportFormat(format, disclosure, document)
              : undefined
          }
          onClose={() => activeStore.closeModal()}
        />
      );
    }

    if (ui.activeModal.kind === "tbdy-wizard") {
      return (
        <TbdyWizardModal
          mode={ui.activeModal.mode}
          initialAnalysisSettings={document.graph.analysisSettings}
          initialBuildingHeightHnM={totalBuildingHeightHnM}
          theme={ui.theme}
          onOpenStorySettings={() => activeStore.openModal({ kind: "story-settings" })}
          onApply={handleApplyTbdyWizard}
          onCancel={() => activeStore.closeModal()}
        />
      );
    }

    if (renderModalSlot) {
      const custom = renderModalSlot({
        modal: ui.activeModal,
        document,
        theme: ui.theme,
        selectedEntityIds: ui.selectedEntityIds,
        dispatchCommand,
        closeModal: () => activeStore.closeModal(),
      });
      if (custom !== null && custom !== undefined) {
        return custom;
      }
    }

    // Dış slot henüz bağlanmadıysa şeffaf modal yer tutucu
    return (
      <div className={styles.modalBackdrop} role="dialog" aria-modal="true" aria-label="Diyalog Penceresi">
        <div className={styles.modalDialog} style={{ width: "min(520px, 94vw)" }}>
          <header className={styles.modalHeader}>
            <h2 className={styles.modalTitle}>Diyalog Bağlayıcısı: {ui.activeModal.kind}</h2>
            <button
              type="button"
              className={styles.paneIconBtn}
              aria-label="Kapat"
              onClick={() => activeStore.closeModal()}
            >
              ×
            </button>
          </header>
          <div className={styles.modalBody}>
            <p style={{ margin: 0 }}>
              Bu diyalog (<code>{ui.activeModal.kind}</code>) <code>renderModalSlot</code> adaptörü
              üzerinden ilgili <code>DialogEngine</code> paketine bağlanmaya hazırdır.
            </p>
          </div>
          <footer className={styles.modalFooter}>
            <span className={styles.treeSubLabel}>Seçili eleman: {ui.selectedEntityIds.length}</span>
            <button
              type="button"
              className={`${styles.quickBtn} ${styles.quickBtnAccent}`}
              onClick={() => activeStore.closeModal()}
            >
              Tamam
            </button>
          </footer>
        </div>
      </div>
    );
  };

  return (
    <div className={styles.shellRoot} data-theme={ui.theme}>
      <Ribbon10Tabs
        projectName={document.name}
        activeTabIndex={ui.activeRibbonTabIndex}
        activeToolId={ui.activeToolId}
        viewportMode={ui.viewportMode}
        adr055DisplayMode={ui.adr055DisplayMode}
        theme={ui.theme}
        canUndo={undoCount > 0}
        canRedo={redoCount > 0}
        onSelectTab={(index) => activeStore.setActiveRibbonTab(index)}
        onExecuteAction={handleAction}
        onToggleTheme={() => activeStore.toggleTheme()}
        onOpenSaveAs={() => activeStore.openModal({ kind: "save-as-ide" })}
        onUndo={() => {
          const prev = activeStore.undo();
          onDocumentChange?.(prev);
        }}
        onRedo={() => {
          const next = activeStore.redo();
          onDocumentChange?.(next);
        }}
      />

      <div className={styles.workspaceBody}>
        <StructureTreePanel
          document={document}
          activeFloorId={ui.activeFloorId}
          selectedEntityIds={ui.selectedEntityIds}
          searchQuery={ui.treeSearchQuery}
          expandedIds={ui.treeExpandedIds}
          gkReport={gkReport}
          qaReport={qaReport}
          onSearchChange={(q) => activeStore.setTreeSearchQuery(q)}
          onToggleExpand={(id) => activeStore.toggleTreeExpanded(id)}
          onSelectFloor={(fid) => activeStore.setActiveFloor(fid)}
          onSelectEntity={(eid, additive) => activeStore.toggleSelection(eid, additive)}
          onOpenProperties={handleTreeOpenProperties}
          onHoverEntity={(eid) => activeStore.setHoveredEntity(eid)}
        />

        <DualViewport2D3D
          document={document}
          activeFloorId={ui.activeFloorId}
          selectedEntityIds={ui.selectedEntityIds}
          hoveredEntityId={ui.hoveredEntityId}
          viewportMode={ui.viewportMode}
          adr055DisplayMode={ui.adr055DisplayMode}
          theme={ui.theme}
          camera2D={ui.camera2D}
          camera3D={ui.camera3D}
          deficienciesByEntityId={deficienciesByEntityId}
          onSetViewportMode={(mode) => activeStore.setViewportMode(mode)}
          onSetAdr055Mode={(mode) => activeStore.setAdr055DisplayMode(mode)}
          onSelectEntity={(eid, additive) => activeStore.toggleSelection(eid, additive)}
          onClearSelection={() => activeStore.clearSelection()}
          onHoverEntity={(eid) => activeStore.setHoveredEntity(eid)}
          onDoubleClickEntity={(eid) =>
            activeStore.openModal({
              kind: "element-dialog",
              dialogId: "selected-properties",
              entityIds: [eid],
            })
          }
          onUpdateCamera2D={(patch) => activeStore.setCamera2D(patch)}
          onUpdateCamera3D={(patch) => activeStore.setCamera3D(patch)}
          onPointerWorldMove={(xM, yM) => activeStore.updateCoordinateBox({ xM, yM })}
        />

        {ui.qaDrawerOpen ? (
          <QaTakeoffDrawer
            activeTab={ui.qaDrawerTab}
            qaReport={qaReport}
            gkReport={gkReport}
            takeoffReport={takeoffReport}
            solveRequest={solveRequest}
            preAnalysisSummary={preAnalysisSummary}
            onSelectTab={(tab) => activeStore.setQaDrawerOpen(true, tab)}
            onFocusElement={(eid) => activeStore.setSelection([eid])}
            onRunPreAnalysis={
              onRunPreAnalysis ? () => onRunPreAnalysis(activeStore.getDocument()) : undefined
            }
            onShowAllDeficiencies={() => activeStore.setAdr055DisplayMode("all-deficiencies")}
            onClose={() => activeStore.setQaDrawerOpen(false)}
          />
        ) : null}
      </div>

      <StatusBarV2
        floors={document.graph.floors}
        activeFloorId={ui.activeFloorId}
        units={document.graph.units}
        planScaleDenominator={ui.planScaleDenominator}
        statusMessageTr={ui.statusMessageTr}
        coordinateBox={ui.coordinateBox}
        gkErrorCount={gkReport.errorCount}
        qaVerdict={qaReport.overallVerdict}
        totalConcreteM3={takeoffReport.buildingTotal.concreteM3}
        preAnalysisReady={
          preAnalysisSummary?.status === "completed" || document.graph.analysisCache.status === "valid"
        }
        onExecuteCommand={(raw) => {
          const entry = activeStore.executeCommandLine(raw);
          if (entry.resolvedAction === "action:pre-analysis") {
            onRunPreAnalysis?.(activeStore.getDocument());
          }
        }}
        onSelectFloor={(fid) => activeStore.setActiveFloor(fid)}
        onChangeScale={(scale) => activeStore.setPlanScale(scale)}
        onToggleCoordLock={(axis) => {
          if (axis === "x") activeStore.updateCoordinateBox({ lockX: !ui.coordinateBox.lockX });
          if (axis === "y") activeStore.updateCoordinateBox({ lockY: !ui.coordinateBox.lockY });
          if (axis === "z") activeStore.updateCoordinateBox({ lockZ: !ui.coordinateBox.lockZ });
        }}
        onOpenDrawerTab={(tab) => activeStore.setQaDrawerOpen(true, tab)}
      />

      {renderActiveModal()}
    </div>
  );
}
