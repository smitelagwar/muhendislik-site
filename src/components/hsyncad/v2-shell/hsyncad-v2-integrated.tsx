"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  CONCRETE_GRADE_CATALOG,
  EXACT_TF_TO_KN,
  canonicalJson,
  createEmptyDocumentV2,
  createStandardConcreteMaterialV2,
  createStandardSteelMaterialV2,
  isHsyncadDocumentV2Payload,
  knownFact,
  migrateCadModelV1ToDocumentV2,
  validateHsyncadDocumentV2,
  type AnalysisSettingsV2,
  type AnyGraphEntityV2,
  type AxisEntityV2,
  type BeamEntityV2,
  type ColumnEntityV2,
  type ConcreteGradeV2,
  type ContinuousFoundationV2,
  type DesignAxisEntityV2,
  type DocumentCommandV2,
  type HorizontalOpeningEntityV2,
  type HsyncadDocumentV2,
  type IsolatedFoundationV2,
  type OpeningEntityV2,
  type RaftFoundationV2,
  type RcParameterDialogKey,
  type RcParameterDialogV2,
  type RebarLockModeV2,
  type RebarTargetKindV2,
  type ShearWallOpeningEntityV2,
  type SlabEntityV2,
  type TieBeamFoundationV2,
} from "../../../lib/hsyncad/document-v2";
import { validateModel, type CadModel } from "../../../lib/hsyncad/model";
import { parseIde10, type IdeProject } from "../../../lib/hsyncad/ide-import";
import { importIdeWorkspace } from "../../../lib/hsyncad/ide-workspace";
import {
  DEFAULT_WEB_CLI_EXPORT_TIMESTAMP,
  exportDocumentBundleForDownload,
  type ExportBundleResult,
  type ExportedFileArtifact,
} from "../../../lib/hsyncad/authoring";
import {
  runFast3DPreAnalysis,
  type ElementPreAnalysisStatus,
  type Fast3DPreAnalysisReport,
} from "../../../lib/hsyncad/pre-analysis";
import {
  buildAnalysisSettingsPatchFromWizard,
  computeSiteCoefficients,
  type TbdyWizardSelectionV2,
} from "../../../lib/hsyncad/tbdy-wizard";
import {
  buildDraftDocumentFromDxf,
  mergeArchitecturalRevision,
  type BuildDraftFromDxfOptions,
  type DwgImportSnapshot,
  type DwgIngestWarning,
  type DxfUnitResolution,
  type MergeArchitecturalRevisionOptions,
  type ThreeWayMergeConflict,
} from "../../../lib/hsyncad/dwg-ingest";
import { DialogEngine } from "../dialogs/dialog-engine";
import type {
  CompiledDialogPatchResult,
  DialogRecordValues,
  DialogSpec,
} from "../dialogs/dialog-spec";
import { CtrlQTableModal } from "../dialogs/ctrlq-table-modal";
import { GeneralSettingsTreeModal } from "../dialogs/general-settings-tree-modal";
import { TbdyWizardModal } from "../dialogs/tbdy-wizard-modal";
import {
  ANALYSIS_SETTINGS_11_DIALOG_SPEC,
  analysisSettingsToDialogRecord,
} from "../dialogs/specs/analysis-settings-11";
import { AXIS_DIALOG_SPEC, axisEntityToDialogRecord } from "../dialogs/specs/axis-settings";
import {
  BAND_BEAM_DIALOG_SPEC,
  bandBeamEntityToDialogRecord,
} from "../dialogs/specs/band-beam-settings";
import { BEAM_11_DIALOG_SPEC, beamEntityToDialogRecord } from "../dialogs/specs/beam-11";
import { COLUMN_DIALOG_SPEC, columnEntityToDialogRecord } from "../dialogs/specs/column-settings";
import {
  CONTINUOUS_FOOTING_DIALOG_SPEC,
  continuousFootingEntityToDialogRecord,
} from "../dialogs/specs/continuous-footing-settings";
import {
  CTRLQ_TABLE_KINDS,
  type CtrlQPreAnalysisMemberResult,
  type CtrlQPreAnalysisSnapshot,
  type CtrlQTableKind,
  type CtrlQTableRow,
} from "../dialogs/specs/ctrlq-tables-8";
import {
  LOAD_DEFINITION_DIALOG_SPEC,
  loadEntityToDialogRecord,
} from "../dialogs/specs/load-definition-settings";
import {
  MATERIALS_DIALOG_SPEC,
  materialsToDialogRecord,
  validateConcreteMaterialCandidate,
} from "../dialogs/specs/materials-settings";
import {
  PAD_FOOTING_DIALOG_SPEC,
  padFootingEntityToDialogRecord,
} from "../dialogs/specs/pad-footing-settings";
import { RAFT_DIALOG_SPEC, raftEntityToDialogRecord } from "../dialogs/specs/raft-settings";
import {
  RC_PARAMS_15_CATALOG,
  RC_PARAMS_CORE_15_KEYS,
  RC_PARAMS_EXTRA_2_KEYS,
  getRcParamDefaultRecord,
  type RcParamCatalogKey,
} from "../dialogs/specs/rc-params-15";
import {
  REBAR_POOL_16_DIALOG_SPEC,
  applyRebarPoolDialogPatch,
  rebarPoolToDialogRecord,
} from "../dialogs/specs/rebar-pool-16";
import {
  SLAB_CALC_AXIS_DIALOG_SPEC,
  designAxisEntityToDialogRecord,
} from "../dialogs/specs/slab-calc-axis-settings";
import {
  SLAB_OPENING_DIALOG_SPEC,
  slabOpeningToDialogRecord,
} from "../dialogs/specs/slab-opening-settings";
import { SLAB_DIALOG_SPEC, slabEntityToDialogRecord } from "../dialogs/specs/slab-settings";
import {
  STAIR_CALC_AXIS_CHILD_SPEC,
  STAIR_DIALOG_SPEC,
  stairEntityToDialogRecord,
} from "../dialogs/specs/stair-settings";
import {
  STAIR_SUPPORT_MODELESS_SPEC,
  createStairSupportModelessRecord,
} from "../dialogs/specs/stair-support-modeless";
import {
  STORY_KG_DIALOG_SPEC,
  createStoryKgDialogRecord,
} from "../dialogs/specs/story-kg";
import {
  TIE_BEAM_DIALOG_SPEC,
  tieBeamEntityToDialogRecord,
} from "../dialogs/specs/tie-beam-settings";
import {
  WALL_OPENING_6TAB_DIALOG_SPEC,
  shearWallOpeningToDialogRecord,
} from "../dialogs/specs/wall-opening-6tab";
import {
  WALL_PANEL_DIALOG_SPEC,
  shearWallEntityToDialogRecord,
} from "../dialogs/specs/wall-panel-settings";
import {
  HsyncadV2Store,
  type ActiveModalV2,
  type ElementDeficiencyInfo,
  type ElementDeficiencyStatus,
  type SaveAsFormatV2,
  type ThemeModeV2,
} from "./hsyncad-v2-store";
import {
  HsyncadV2Workbench,
  type WorkbenchModalSlotContext,
} from "./hsyncad-v2-workbench";
import type { PreAnalysisSummaryAdapter } from "./qa-takeoff-drawer";
import type { SaveAsExportResult } from "./save-as-ide-modal";
import styles from "./hsyncad-v2-shell.module.css";

// ============================================================================
// 1. Tüm 23 DialogSpec + 3 Özel Modal Çözümleyici (`resolveV2ModalSpec`)
// ============================================================================

export type DialogEntityBindingKind =
  | "axis"
  | "column"
  | "beam"
  | "shearWall"
  | "wallOpening"
  | "slab"
  | "slabOpening"
  | "band"
  | "designAxis"
  | "load"
  | "raft"
  | "continuousFoundation"
  | "isolatedFoundation"
  | "tieBeam"
  | "stair"
  | "stairSupport"
  | "storyKg"
  | "rebarPool"
  | "rcParam"
  | "analysisSettings"
  | "materials";

export type ResolvedV2ModalTarget =
  | {
      readonly kind: "dialog-engine";
      readonly canonicalId: string;
      readonly spec: DialogSpec;
      readonly bindingKind: DialogEntityBindingKind;
      readonly rcParamKey?: RcParamCatalogKey;
    }
  | {
      readonly kind: "tbdy-wizard";
      readonly canonicalId: "tbdy-wizard";
      readonly mode: "full" | "spectrum";
    }
  | {
      readonly kind: "general-settings";
      readonly canonicalId: "general-settings";
      readonly initialNodeId?: string;
    }
  | {
      readonly kind: "ctrlq";
      readonly canonicalId: "ctrlq";
      readonly initialKind: CtrlQTableKind;
    };

const ALL_RC_PARAM_KEYS: readonly RcParamCatalogKey[] = [
  ...RC_PARAMS_CORE_15_KEYS,
  ...RC_PARAMS_EXTRA_2_KEYS,
];

function buildModalRegistry(): ReadonlyMap<string, ResolvedV2ModalTarget> {
  const map = new Map<string, ResolvedV2ModalTarget>();

  const register = (aliases: readonly string[], target: ResolvedV2ModalTarget): void => {
    for (const alias of aliases) {
      map.set(alias.trim().toLowerCase(), target);
    }
  };

  register(["AXIS", "axis-settings", "axis"], {
    kind: "dialog-engine",
    canonicalId: AXIS_DIALOG_SPEC.id,
    spec: AXIS_DIALOG_SPEC,
    bindingKind: "axis",
  });
  register(["COLUMN", "column-settings", "column"], {
    kind: "dialog-engine",
    canonicalId: COLUMN_DIALOG_SPEC.id,
    spec: COLUMN_DIALOG_SPEC,
    bindingKind: "column",
  });
  register(["BEAM_11", "beam-11", "beam-settings", "beam"], {
    kind: "dialog-engine",
    canonicalId: BEAM_11_DIALOG_SPEC.id,
    spec: BEAM_11_DIALOG_SPEC,
    bindingKind: "beam",
  });
  register(["WALL_PANEL", "wall-panel-settings", "shearwall", "shear-wall", "wall"], {
    kind: "dialog-engine",
    canonicalId: WALL_PANEL_DIALOG_SPEC.id,
    spec: WALL_PANEL_DIALOG_SPEC,
    bindingKind: "shearWall",
  });
  register(["WALL_OPENING_6TAB", "wall-opening-6tab", "wall-opening"], {
    kind: "dialog-engine",
    canonicalId: WALL_OPENING_6TAB_DIALOG_SPEC.id,
    spec: WALL_OPENING_6TAB_DIALOG_SPEC,
    bindingKind: "wallOpening",
  });
  register(["SLAB", "slab-settings", "slab"], {
    kind: "dialog-engine",
    canonicalId: SLAB_DIALOG_SPEC.id,
    spec: SLAB_DIALOG_SPEC,
    bindingKind: "slab",
  });
  register(["SLAB_OPENING", "slab-opening-settings", "slab-opening"], {
    kind: "dialog-engine",
    canonicalId: SLAB_OPENING_DIALOG_SPEC.id,
    spec: SLAB_OPENING_DIALOG_SPEC,
    bindingKind: "slabOpening",
  });
  register(["BAND_BEAM", "band-beam-settings", "band", "band-beam"], {
    kind: "dialog-engine",
    canonicalId: BAND_BEAM_DIALOG_SPEC.id,
    spec: BAND_BEAM_DIALOG_SPEC,
    bindingKind: "band",
  });
  register(["SLAB_CALC_AXIS", "slab-calc-axis-settings", "design-axis", "designaxis"], {
    kind: "dialog-engine",
    canonicalId: SLAB_CALC_AXIS_DIALOG_SPEC.id,
    spec: SLAB_CALC_AXIS_DIALOG_SPEC,
    bindingKind: "designAxis",
  });
  register(["LOAD_DEFINITION", "load-definition-settings", "load"], {
    kind: "dialog-engine",
    canonicalId: LOAD_DEFINITION_DIALOG_SPEC.id,
    spec: LOAD_DEFINITION_DIALOG_SPEC,
    bindingKind: "load",
  });
  register(["RAFT", "raft-settings", "raft"], {
    kind: "dialog-engine",
    canonicalId: RAFT_DIALOG_SPEC.id,
    spec: RAFT_DIALOG_SPEC,
    bindingKind: "raft",
  });
  register(["CONTINUOUS_FOOTING", "continuous-footing-settings", "continuous-foundation", "continuous"], {
    kind: "dialog-engine",
    canonicalId: CONTINUOUS_FOOTING_DIALOG_SPEC.id,
    spec: CONTINUOUS_FOOTING_DIALOG_SPEC,
    bindingKind: "continuousFoundation",
  });
  register(["PAD_FOOTING", "pad-footing-settings", "isolated-foundation", "isolated"], {
    kind: "dialog-engine",
    canonicalId: PAD_FOOTING_DIALOG_SPEC.id,
    spec: PAD_FOOTING_DIALOG_SPEC,
    bindingKind: "isolatedFoundation",
  });
  register(["TIE_BEAM", "tie-beam-settings", "tiebeam", "tie-beam"], {
    kind: "dialog-engine",
    canonicalId: TIE_BEAM_DIALOG_SPEC.id,
    spec: TIE_BEAM_DIALOG_SPEC,
    bindingKind: "tieBeam",
  });
  register(["STAIR", "stair-settings", "stair"], {
    kind: "dialog-engine",
    canonicalId: STAIR_DIALOG_SPEC.id,
    spec: STAIR_DIALOG_SPEC,
    bindingKind: "stair",
  });
  register(["STAIR_CALC_AXIS", "stair-calc-axis-params"], {
    kind: "dialog-engine",
    canonicalId: STAIR_CALC_AXIS_CHILD_SPEC.id,
    spec: STAIR_CALC_AXIS_CHILD_SPEC,
    bindingKind: "stair",
  });
  register(["STAIR_SUPPORT_MODELESS", "stair-support-modeless", "stair-support"], {
    kind: "dialog-engine",
    canonicalId: STAIR_SUPPORT_MODELESS_SPEC.id,
    spec: STAIR_SUPPORT_MODELESS_SPEC,
    bindingKind: "stairSupport",
  });
  register(["STORY_KG", "story-kg", "story-settings"], {
    kind: "dialog-engine",
    canonicalId: STORY_KG_DIALOG_SPEC.id,
    spec: STORY_KG_DIALOG_SPEC,
    bindingKind: "storyKg",
  });
  register(["REBAR_POOL_16", "rebar-pool-16"], {
    kind: "dialog-engine",
    canonicalId: REBAR_POOL_16_DIALOG_SPEC.id,
    spec: REBAR_POOL_16_DIALOG_SPEC,
    bindingKind: "rebarPool",
  });
  register(["ANALYSIS_SETTINGS_11", "analysis-settings-11", "analysis-settings"], {
    kind: "dialog-engine",
    canonicalId: ANALYSIS_SETTINGS_11_DIALOG_SPEC.id,
    spec: ANALYSIS_SETTINGS_11_DIALOG_SPEC,
    bindingKind: "analysisSettings",
  });
  register(["MATERIALS", "materials-settings", "materials", "office-profile"], {
    kind: "dialog-engine",
    canonicalId: MATERIALS_DIALOG_SPEC.id,
    spec: MATERIALS_DIALOG_SPEC,
    bindingKind: "materials",
  });

  // RC_PARAMS_15 çekirdek (15) + ek (2) = 17 betonarme parametre diyaloğu
  register(["RC_PARAMS_15", "rc-parameters-15", "rc-params-15"], {
    kind: "dialog-engine",
    canonicalId: RC_PARAMS_15_CATALOG.general.id,
    spec: RC_PARAMS_15_CATALOG.general,
    bindingKind: "rcParam",
    rcParamKey: "general",
  });
  for (const rcKey of ALL_RC_PARAM_KEYS) {
    const spec = RC_PARAMS_15_CATALOG[rcKey];
    register([`rc-param-${rcKey}`, `rc_param_${rcKey}`], {
      kind: "dialog-engine",
      canonicalId: spec.id,
      spec,
      bindingKind: "rcParam",
      rcParamKey: rcKey,
    });
  }

  // Özel modallar: TBDY Sihirbazı (15 + 4), Genel Ayarlar (#1885 147 düğüm), Ctrl+Q (8 tablo)
  register(["tbdy-wizard", "tbdy-full"], {
    kind: "tbdy-wizard",
    canonicalId: "tbdy-wizard",
    mode: "full",
  });
  register(["tbdy-spectrum", "tbdy-wizard-spectrum"], {
    kind: "tbdy-wizard",
    canonicalId: "tbdy-wizard",
    mode: "spectrum",
  });
  register(["general-settings", "general-settings-tree", "genel-ayarlar"], {
    kind: "general-settings",
    canonicalId: "general-settings",
  });
  register(["ctrlq", "ctrl-q-rebar", "ctrlq-tables-8"], {
    kind: "ctrlq",
    canonicalId: "ctrlq",
    initialKind: "column",
  });

  return map;
}

const MODAL_REGISTRY = buildModalRegistry();

export const ALL_V2_MODAL_KEYS: readonly string[] = [
  "AXIS",
  "COLUMN",
  "BEAM_11",
  "WALL_PANEL",
  "WALL_OPENING_6TAB",
  "SLAB",
  "SLAB_OPENING",
  "BAND_BEAM",
  "SLAB_CALC_AXIS",
  "LOAD_DEFINITION",
  "RAFT",
  "CONTINUOUS_FOOTING",
  "PAD_FOOTING",
  "TIE_BEAM",
  "STAIR",
  "STAIR_CALC_AXIS",
  "STAIR_SUPPORT_MODELESS",
  "STORY_KG",
  "REBAR_POOL_16",
  "RC_PARAMS_15",
  ...ALL_RC_PARAM_KEYS.map((k) => `rc-param-${k}`),
  "ANALYSIS_SETTINGS_11",
  "MATERIALS",
  "tbdy-wizard",
  "tbdy-spectrum",
  "general-settings",
  "ctrlq",
];

/**
 * Verilen modal anahtarını 23 DialogSpec + 3 özel modal (`tbdy-wizard`, `general-settings`, `ctrlq`)
 * kümesinden deterministik olarak çözer.
 */
export function resolveV2ModalSpec(modalKey: string): ResolvedV2ModalTarget | null {
  const normalized = modalKey.trim().toLowerCase();
  if (!normalized) return null;
  return MODAL_REGISTRY.get(normalized) ?? null;
}

function isShearWallOpening(o: OpeningEntityV2): o is ShearWallOpeningEntityV2 {
  return o.ownerKind === "shearWall";
}

function isHorizontalOpening(o: OpeningEntityV2): o is HorizontalOpeningEntityV2 {
  return o.ownerKind !== "shearWall";
}

function resolveEntityDialogIdByEntityId(doc: HsyncadDocumentV2, entityId: string): string | null {
  const g = doc.graph;
  if (g.axes.some((e) => e.id === entityId)) return "axis-settings";
  if (g.columns.some((e) => e.id === entityId)) return "column-settings";
  if (g.beams.some((e) => e.id === entityId)) return "beam-11";
  if (g.bandBeams.some((e) => e.id === entityId)) return "band-beam-settings";
  if (g.shearWalls.some((e) => e.id === entityId)) return "wall-panel-settings";
  if (g.slabs.some((e) => e.id === entityId)) return "slab-settings";
  if (g.stairs.some((e) => e.id === entityId)) return "stair-settings";
  if (g.designAxes.some((e) => e.id === entityId)) return "slab-calc-axis-settings";
  if (g.loads.some((e) => e.id === entityId)) return "load-definition-settings";

  const opening = g.openings.find((e) => e.id === entityId);
  if (opening) {
    return isShearWallOpening(opening) ? "wall-opening-6tab" : "slab-opening-settings";
  }

  const foundation = g.foundations.find((e) => e.id === entityId);
  if (foundation) {
    if (foundation.foundationKind === "continuous") return "continuous-footing-settings";
    if (foundation.foundationKind === "isolated") return "pad-footing-settings";
    if (foundation.foundationKind === "tieBeam") return "tie-beam-settings";
    return "raft-settings";
  }

  return null;
}

function isCtrlQTableKind(value: string | undefined): value is CtrlQTableKind {
  return value !== undefined && (CTRLQ_TABLE_KINDS as readonly string[]).includes(value);
}

/**
 * `HsyncadV2Store` üzerindeki `ActiveModalV2` durumunu gerçek modal hedefine dönüştürür.
 */
export function resolveActiveModalToTarget(
  modal: Exclude<ActiveModalV2, null>,
  doc: HsyncadDocumentV2,
): ResolvedV2ModalTarget | null {
  switch (modal.kind) {
    case "tbdy-wizard":
      return {
        kind: "tbdy-wizard",
        canonicalId: "tbdy-wizard",
        mode: modal.mode,
      };
    case "story-settings":
      return resolveV2ModalSpec("STORY_KG");
    case "analysis-settings":
      return resolveV2ModalSpec("ANALYSIS_SETTINGS_11");
    case "rebar-pool-16":
      return resolveV2ModalSpec("REBAR_POOL_16");
    case "rc-parameters-15":
      return resolveV2ModalSpec("RC_PARAMS_15");
    case "office-profile":
      return resolveV2ModalSpec("MATERIALS");
    case "ctrl-q-rebar":
      return {
        kind: "ctrlq",
        canonicalId: "ctrlq",
        initialKind: isCtrlQTableKind(modal.targetKind) ? modal.targetKind : "column",
      };
    case "element-dialog": {
      if (modal.dialogId === "selected-properties" && modal.entityIds.length > 0) {
        const inferred = resolveEntityDialogIdByEntityId(doc, modal.entityIds[0]!);
        if (inferred) {
          return resolveV2ModalSpec(inferred);
        }
      }
      return resolveV2ModalSpec(modal.dialogId);
    }
    case "save-as-ide":
    default:
      return null;
  }
}

/**
 * Hedef `DialogEngine` oturumu için mevcut belgeden başlangıç kayıtlarını (`DialogRecordValues[]`) üretir.
 */
export function buildDialogRecordsForTarget(
  target: Extract<ResolvedV2ModalTarget, { kind: "dialog-engine" }>,
  doc: HsyncadDocumentV2,
  selectedEntityIds: readonly string[] = [],
): readonly DialogRecordValues[] {
  const g = doc.graph;
  const pickByIds = <T extends { id: string }>(items: readonly T[]): readonly T[] => {
    if (selectedEntityIds.length > 0) {
      const idSet = new Set(selectedEntityIds);
      const matched = items.filter((item) => idSet.has(item.id));
      if (matched.length > 0) return matched;
    }
    return items.length > 0 ? [items[0]!] : [];
  };

  switch (target.bindingKind) {
    case "axis": {
      const list = pickByIds(g.axes);
      return list.length > 0 ? list.map(axisEntityToDialogRecord) : [{}];
    }
    case "column": {
      const list = pickByIds(g.columns);
      return list.length > 0 ? list.map(columnEntityToDialogRecord) : [{}];
    }
    case "beam": {
      const list = pickByIds(g.beams);
      return list.length > 0 ? list.map(beamEntityToDialogRecord) : [{}];
    }
    case "shearWall": {
      const list = pickByIds(g.shearWalls);
      return list.length > 0 ? list.map(shearWallEntityToDialogRecord) : [{}];
    }
    case "wallOpening": {
      const wallOps = g.openings.filter(isShearWallOpening);
      const list = pickByIds(wallOps);
      return list.length > 0 ? list.map(shearWallOpeningToDialogRecord) : [{}];
    }
    case "slab": {
      const list = pickByIds(g.slabs);
      return list.length > 0 ? list.map(slabEntityToDialogRecord) : [{}];
    }
    case "slabOpening": {
      const slabOps = g.openings.filter(isHorizontalOpening);
      const list = pickByIds(slabOps);
      return list.length > 0 ? list.map(slabOpeningToDialogRecord) : [{}];
    }
    case "band": {
      const list = pickByIds(g.bandBeams);
      return list.length > 0 ? list.map(bandBeamEntityToDialogRecord) : [{}];
    }
    case "designAxis": {
      const list = pickByIds(g.designAxes);
      return list.length > 0 ? list.map(designAxisEntityToDialogRecord) : [{}];
    }
    case "load": {
      const list = pickByIds(g.loads);
      return list.length > 0 ? list.map(loadEntityToDialogRecord) : [{}];
    }
    case "raft": {
      const rafts = g.foundations.filter(
        (f): f is RaftFoundationV2 => f.foundationKind === "raft",
      );
      const list = pickByIds(rafts);
      return list.length > 0 ? list.map(raftEntityToDialogRecord) : [{}];
    }
    case "continuousFoundation": {
      const conts = g.foundations.filter(
        (f): f is ContinuousFoundationV2 => f.foundationKind === "continuous",
      );
      const list = pickByIds(conts);
      return list.length > 0 ? list.map(continuousFootingEntityToDialogRecord) : [{}];
    }
    case "isolatedFoundation": {
      const pads = g.foundations.filter(
        (f): f is IsolatedFoundationV2 => f.foundationKind === "isolated",
      );
      const list = pickByIds(pads);
      return list.length > 0 ? list.map(padFootingEntityToDialogRecord) : [{}];
    }
    case "tieBeam": {
      const ties = g.foundations.filter(
        (f): f is TieBeamFoundationV2 => f.foundationKind === "tieBeam",
      );
      const list = pickByIds(ties);
      return list.length > 0 ? list.map(tieBeamEntityToDialogRecord) : [{}];
    }
    case "stair": {
      const list = pickByIds(g.stairs);
      return list.length > 0 ? list.map(stairEntityToDialogRecord) : [{}];
    }
    case "stairSupport": {
      const stair = pickByIds(g.stairs)[0];
      const mode =
        stair?.analysisMode === "independent"
          ? "independent"
          : stair
            ? "withStructure"
            : "passive";
      return [createStairSupportModelessRecord(mode, 0)];
    }
    case "storyKg":
      return [createStoryKgDialogRecord(doc.name, g.floors)];
    case "rebarPool":
      return [rebarPoolToDialogRecord(g.rebarPool)];
    case "rcParam":
      return [readRcParamDialogRecordFromDocument(doc, target.rcParamKey ?? "general")];
    case "analysisSettings":
      return [analysisSettingsToDialogRecord(g.analysisSettings)];
    case "materials":
      return [materialsToDialogRecord(doc)];
  }
}

// ============================================================================
// 2. Hızlı 3B Ön Analiz -> Kabuk / ADR-055 / Ctrl+Q Adaptörleri
// ============================================================================

export interface ShellPreAnalysisAdapters {
  readonly deficienciesByEntityId: Readonly<Record<string, ElementDeficiencyInfo>>;
  readonly preAnalysisSummary: PreAnalysisSummaryAdapter;
  readonly ctrlQPreAnalysis: CtrlQPreAnalysisSnapshot;
  readonly modalFrequenciesHz: readonly number[];
}

function mapPreStatusToAdr055(status: ElementPreAnalysisStatus): ElementDeficiencyStatus {
  switch (status) {
    case "YETERLI":
      return "sufficient";
    case "UYARI":
      return "warning";
    case "YETERSIZ":
    default:
      return "insufficient";
  }
}

/**
 * `runFast3DPreAnalysis(doc)` raporunu kabuğun 3B ADR-055 haritasına,
 * ön-analiz özet kartına ve `Ctrl+Q` tablolarına dönüştürür.
 */
export function mapPreAnalysisReportToShellAdapters(
  report: Fast3DPreAnalysisReport,
): ShellPreAnalysisAdapters {
  const deficiencies: Record<string, ElementDeficiencyInfo> = {};
  const ctrlQMembers: Record<string, CtrlQPreAnalysisMemberResult> = {};

  for (const el of report.elements) {
    deficiencies[el.elementId] = {
      entityId: el.elementId,
      status: mapPreStatusToAdr055(el.status),
      utilizationRatio: el.utilizationRatio,
      labelTr: `${el.name} · ${el.governingCheckTr} (${el.utilizationRatio.toFixed(2)})`,
      reasonTr: el.reasonTr,
    };
    ctrlQMembers[el.elementId] = {
      capacityRatio: el.utilizationRatio,
      adequate: el.status !== "YETERSIZ",
      summaryNote: el.reasonTr,
    };
  }

  let maxDriftRatio = 0;
  for (const fl of report.floors) {
    maxDriftRatio = Math.max(maxDriftRatio, fl.driftRatioX, fl.driftRatioY);
  }

  const fundamentalPeriodSec = Math.max(
    report.seismic.periodTxSec,
    report.seismic.periodTySec,
  );

  const preAnalysisSummary: PreAnalysisSummaryAdapter = {
    status: report.solveBlocked ? "blocked" : "completed",
    fundamentalPeriodSec: Number.isFinite(fundamentalPeriodSec) ? fundamentalPeriodSec : undefined,
    maxDriftRatio: Number.isFinite(maxDriftRatio) ? maxDriftRatio : undefined,
    sufficientCount: report.summaryCounts.yeterli,
    warningCount: report.summaryCounts.uyari,
    insufficientCount: report.summaryCounts.yetersiz,
    noteTr: report.solveBlocked
      ? `Ön analiz bloklandı: ${report.solveBlockingReasons.join(" · ")}`
      : `${report.disclaimerTr} (${report.elapsedMs.toFixed(1)} ms)`,
  };

  const f1 = report.seismic.periodTxSec > 1e-4 ? Number((1 / report.seismic.periodTxSec).toFixed(4)) : 1.0;
  const f2 = report.seismic.periodTySec > 1e-4 ? Number((1 / report.seismic.periodTySec).toFixed(4)) : 1.0;

  return {
    deficienciesByEntityId: deficiencies,
    preAnalysisSummary,
    ctrlQPreAnalysis: { membersByEntityId: ctrlQMembers },
    modalFrequenciesHz: [f1, f2],
  };
}

// ============================================================================
// 3. İzomorfik Web ↔ CLI `O10` Dışa Aktarım Adaptörü & Tarayıcı İndiricisi
// ============================================================================

export interface V2ExportExecutionOptions {
  readonly strictLossless?: boolean;
  readonly fixedTimestamp?: number;
  readonly triggerDownload?: boolean;
}

export interface V2ExportExecutionOutput {
  readonly result: SaveAsExportResult;
  readonly bundle: ExportBundleResult;
  readonly primaryArtifact: ExportedFileArtifact | null;
}

export function triggerBrowserBlobDownload(artifact: ExportedFileArtifact): boolean {
  if (
    typeof window === "undefined" ||
    typeof document === "undefined" ||
    typeof Blob === "undefined" ||
    typeof URL === "undefined" ||
    typeof URL.createObjectURL !== "function"
  ) {
    return false;
  }
  const safeCopy = new Uint8Array(artifact.bytes.byteLength);
  safeCopy.set(artifact.bytes);
  const blob = new Blob([safeCopy], { type: artifact.mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = artifact.fileName;
  anchor.click();
  URL.revokeObjectURL(url);
  return true;
}

/**
 * `exportDocumentBundleForDownload` köprüsünü çalıştırır; tarayıcıda `<a download>`
 * ile ikili dosyayı indirir ve `SaveAsIdeModal` geri bildirimini döndürür.
 * Node CLI testlerinde `triggerDownload: false` ile bayt-birebir `O10` doğrulaması yapılır.
 */
export function executeV2ExportFormat(
  doc: HsyncadDocumentV2,
  format: SaveAsFormatV2,
  options: V2ExportExecutionOptions = {},
): V2ExportExecutionOutput {
  const strictLossless = options.strictLossless ?? true;
  const fixedTimestamp = options.fixedTimestamp ?? DEFAULT_WEB_CLI_EXPORT_TIMESTAMP;

  const bundle = exportDocumentBundleForDownload(doc, {
    target: format,
    strictLossless,
    fixedTimestamp,
    includeLosslessHsyncadBackup: format === "hsyncad",
  });

  const primaryArtifact = bundle.files.find((f) => f.format === format) ?? null;

  if (!bundle.ok || !primaryArtifact) {
    const reasons =
      bundle.disclosure.blockedOrRestrictedItemsTr.length > 0
        ? bundle.disclosure.blockedOrRestrictedItemsTr.slice(0, 3).join(" | ")
        : bundle.disclosure.summaryTr;
    return {
      result: {
        ok: false,
        messageTr: `Dışa aktarım durduruldu: ${reasons}`,
      },
      bundle,
      primaryArtifact,
    };
  }

  if (options.triggerDownload) {
    triggerBrowserBlobDownload(primaryArtifact);
  }

  const verifyBadge =
    primaryArtifact.verifierReport !== null
      ? primaryArtifact.verifierReport.ok
        ? "Bağımsız doğrulayıcı: GEÇTİ"
        : "Bağımsız doğrulayıcı: UYARI"
      : "Kayıpsız V2 kanonik JSON";

  return {
    result: {
      ok: true,
      filename: primaryArtifact.fileName,
      byteLength: primaryArtifact.byteLength,
      messageTr: `${primaryArtifact.fileName} (${primaryArtifact.byteLength} bayt) hazır · SHA-256: ${primaryArtifact.sha256.slice(0, 16)}… · ${verifyBadge}`,
    },
    bundle,
    primaryArtifact,
  };
}

// ============================================================================
// 4. Hazır C25/30 Parite Örnek Binası Başlatıcı (`createSampleParityBuildingDoc`)
// ============================================================================

/**
 * 2 katlı, C25/30 + B420C + XC2, TBDY 2018 Katman-3 parametreleri eksiksiz doldurulmuş,
 * GK15 = 0 hata, Hızlı 3B Ön Analiz geçerli ve `.ide10` / `.ide11` `O4 + O10` uyumlu örnek proje.
 */
export function createSampleParityBuildingDoc(): HsyncadDocumentV2 {
  const doc = createEmptyDocumentV2({
    documentId: "hsyncad-v2-parity-sample-01",
    name: "Hsyncad V2 Örnek 2 Katlı Betonarme Bina (C25/30)",
    floorHeightM: 3.0,
    concreteGrade: "C25/30",
  });

  doc.graph.materials = [
    createStandardConcreteMaterialV2("C25/30", "mat-c25", "user"),
    createStandardSteelMaterialV2("B420C", "mat-b420c", "user"),
  ];

  // 1. Kat ekle
  doc.graph.floors.push({
    id: "floor-1",
    nativeId: null,
    name: "1. Kat",
    index: 1,
    elevationM: 3.0,
    heightM: 3.0,
    architecturalOffsetM: 0,
    isRigidX: false,
    isRigidY: false,
    isBasement: false,
    isElevatorMachineRoom: false,
    liveLoadParticipationN: knownFact(0.3, "user", "accepted"),
  });

  // Katman-3 TBDY 2018 + Zemin parametreleri
  const site = computeSiteCoefficients("ZC", 0.92, 0.24);
  const tbdy = doc.graph.analysisSettings.tabs.tbdySeismic;
  tbdy.ss = knownFact(0.92, "user", "accepted");
  tbdy.s1 = knownFact(0.24, "user", "accepted");
  tbdy.soilClass = knownFact("ZC", "user", "accepted");
  tbdy.sds = knownFact(site.sds, "user", "accepted");
  tbdy.sd1 = knownFact(site.sd1, "user", "accepted");
  tbdy.bks = knownFact(3, "user", "accepted");
  tbdy.importanceI = knownFact(1.0, "user", "accepted");
  tbdy.liveLoadParticipationN = knownFact(0.3, "user", "accepted");
  tbdy.rCoefficientX = knownFact(7, "user", "accepted");
  tbdy.rCoefficientY = knownFact(6, "user", "accepted");
  tbdy.dCoefficientX = knownFact(2.5, "user", "accepted");
  tbdy.dCoefficientY = knownFact(2.5, "user", "accepted");
  tbdy.spectrumId = knownFact("DSF1", "user", "accepted");
  tbdy.latitude = knownFact(39.6601, "user", "accepted");
  tbdy.longitude = knownFact(35.8832, "user", "accepted");
  tbdy.wizardCompleted = knownFact(true, "user", "accepted");

  const soil = doc.graph.analysisSettings.tabs.foundationSoil;
  soil.koKnM3 = knownFact(3200 * EXACT_TF_TO_KN, "user", "accepted");
  soil.qtKnM2 = knownFact(28 * EXACT_TF_TO_KN, "user", "accepted");
  soil.soilClass = knownFact("ZC", "user", "accepted");
  doc.graph.rcParameters.dialogs.coverExposure.exposureClass = knownFact("XC2", "user", "accepted");

  // Akslar (A, B, 1, 2)
  const axes: AxisEntityV2[] = [
    {
      id: "ax-A",
      nativeId: null,
      kind: "axis",
      name: "A",
      floorId: "floor-0",
      layer: "Aks",
      geometryKind: "line",
      start: { x: 0, y: 0 },
      end: { x: 0, y: 4.0 },
      orientation: "vertical",
      labelSide: "both",
      extensionStartM: 1.0,
      extensionEndM: 1.0,
      isMinor: false,
      dwgProvenance: null,
    },
    {
      id: "ax-B",
      nativeId: null,
      kind: "axis",
      name: "B",
      floorId: "floor-0",
      layer: "Aks",
      geometryKind: "line",
      start: { x: 4.5, y: 0 },
      end: { x: 4.5, y: 4.0 },
      orientation: "vertical",
      labelSide: "both",
      extensionStartM: 1.0,
      extensionEndM: 1.0,
      isMinor: false,
      dwgProvenance: null,
    },
    {
      id: "ax-1",
      nativeId: null,
      kind: "axis",
      name: "1",
      floorId: "floor-0",
      layer: "Aks",
      geometryKind: "line",
      start: { x: 0, y: 0 },
      end: { x: 4.5, y: 0 },
      orientation: "horizontal",
      labelSide: "both",
      extensionStartM: 1.0,
      extensionEndM: 1.0,
      isMinor: false,
      dwgProvenance: null,
    },
    {
      id: "ax-2",
      nativeId: null,
      kind: "axis",
      name: "2",
      floorId: "floor-0",
      layer: "Aks",
      geometryKind: "line",
      start: { x: 0, y: 4.0 },
      end: { x: 4.5, y: 4.0 },
      orientation: "horizontal",
      labelSide: "both",
      extensionStartM: 1.0,
      extensionEndM: 1.0,
      isMinor: false,
      dwgProvenance: null,
    },
  ];
  doc.graph.axes.push(...axes);

  // Her iki kat için 4 kolon, 4 kiriş ve 1 döşeme
  const gridCoords = [
    { code: "01", x: 0, y: 0 },
    { code: "02", x: 4.5, y: 0 },
    { code: "03", x: 0, y: 4.0 },
    { code: "04", x: 4.5, y: 4.0 },
  ] as const;

  for (const floor of doc.graph.floors) {
    const prefix = floor.index === 0 ? "SZ" : `S${floor.index}`;
    const kPrefix = floor.index === 0 ? "KZ" : `K${floor.index}`;
    const dPrefix = floor.index === 0 ? "DZ" : `D${floor.index}`;

    const floorCols: ColumnEntityV2[] = gridCoords.map((pt) => ({
      id: `col-${floor.id}-${pt.code}`,
      nativeId: null,
      kind: "column",
      name: `${prefix}${pt.code}`,
      floorId: floor.id,
      materialId: "mat-c25",
      layer: "Kolon",
      sectionKind: "rect",
      position: { x: pt.x, y: pt.y },
      bM: 0.4,
      hM: 0.4,
      rotationRad: 0,
      anchorMode: "center",
      eccentricityXM: 0,
      eccentricityYM: 0,
      worldLockedFaces: null,
      baseOffsetM: 0,
      topOffsetM: 0,
      heightOverrideM: null,
      leanXM: 0,
      leanYM: 0,
      support: {
        restrained: floor.index === 0
          ? [true, true, true, true, true, true]
          : [false, false, false, false, false, false],
        stiffness: null,
      },
      rebarLockDS: { mode: "auto" },
      dwgProvenance: null,
    }));
    doc.graph.columns.push(...floorCols);

    const mkBeam = (
      code: string,
      sx: number,
      sy: number,
      ex: number,
      ey: number,
      sc: string,
      ec: string,
    ): BeamEntityV2 => ({
      id: `beam-${floor.id}-${code}`,
      nativeId: null,
      kind: "beam",
      role: "primary",
      name: `${kPrefix}${code}`,
      floorId: floor.id,
      materialId: "mat-c25",
      layer: "Kiriş",
      start: { x: sx, y: sy },
      end: { x: ex, y: ey },
      bM: 0.25,
      hM: 0.5,
      align: "center",
      eccentricityM: 0,
      worldLockedFace: null,
      topOffsetM: 0,
      endTopOffsetM: 0,
      curveSagittaM: 0,
      isInverted: false,
      connections: {
        start: { kind: "column", entityId: sc },
        end: { kind: "column", entityId: ec },
      },
      wallLoadSpec: null,
      rebarLockDS: { mode: "auto" },
      dwgProvenance: null,
    });

    const b1 = mkBeam("01", 0, 0, 4.5, 0, floorCols[0]!.id, floorCols[1]!.id);
    const b2 = mkBeam("02", 0, 4.0, 4.5, 4.0, floorCols[2]!.id, floorCols[3]!.id);
    const b3 = mkBeam("03", 0, 0, 0, 4.0, floorCols[0]!.id, floorCols[2]!.id);
    const b4 = mkBeam("04", 4.5, 0, 4.5, 4.0, floorCols[1]!.id, floorCols[3]!.id);
    doc.graph.beams.push(b1, b2, b3, b4);

    const slabId = `slab-${floor.id}-01`;
    const axisXId = `dax-${floor.id}-x1`;
    const axisYId = `dax-${floor.id}-y1`;

    const designAxes: DesignAxisEntityV2[] = [
      {
        id: axisXId,
        nativeId: null,
        kind: "designAxis",
        ownerKind: "slab",
        hostId: slabId,
        floorId: floor.id,
        name: `${dPrefix}-HA1`,
        direction: "x",
        axisIndex: 1,
        pointsM: [
          { x: 0.2, y: 2.0 },
          { x: 4.3, y: 2.0 },
        ],
        rebarMode: "topAndBottom",
        dwgProvenance: null,
      },
      {
        id: axisYId,
        nativeId: null,
        kind: "designAxis",
        ownerKind: "slab",
        hostId: slabId,
        floorId: floor.id,
        name: `${dPrefix}-HA2`,
        direction: "y",
        axisIndex: 2,
        pointsM: [
          { x: 2.25, y: 0.2 },
          { x: 2.25, y: 3.8 },
        ],
        rebarMode: "topAndBottom",
        dwgProvenance: null,
      },
    ];
    doc.graph.designAxes.push(...designAxes);

    const slab: SlabEntityV2 = {
      id: slabId,
      nativeId: null,
      kind: "slab",
      slabSystem: "plate",
      name: `${dPrefix}01`,
      floorId: floor.id,
      materialId: "mat-c25",
      layer: "Döşeme",
      contour: [
        { x: 0, y: 0 },
        { x: 4.5, y: 0 },
        { x: 4.5, y: 4.0 },
        { x: 0, y: 4.0 },
      ],
      boundaryElementIds: [b1.id, b4.id, b2.id, b3.id],
      thicknessM: 0.15,
      topOffsetM: 0,
      cantileverEdges: [],
      deadFinishLoadKnM2: knownFact(0.15 * EXACT_TF_TO_KN, "user", "accepted"),
      liveLoadKnM2: knownFact(0.2 * EXACT_TF_TO_KN, "user", "accepted"),
      designAxisIds: [axisXId, axisYId],
      openingIds: [],
      rebarLockDS: { mode: "auto" },
      dwgProvenance: null,
    };
    doc.graph.slabs.push(slab);
  }

  return doc;
}

// ============================================================================
// 5. DialogEngine Onay Yama Dönüştürücüsü (CommandBus Tek Yazma Sahibi)
// ============================================================================

const RC_PARAM_KEY_TO_DOCUMENT_DIALOG_KEY: Readonly<
  Record<RcParamCatalogKey, RcParameterDialogKey>
> = {
  general: "general",
  column: "column",
  beam: "beam",
  shearWall: "shearWall",
  slab: "slab",
  ribbedWaffle: "ribbedWaffle",
  isolatedFoundation: "isolatedFoundation",
  continuousFoundation: "continuousFoundation",
  raft: "raft",
  stair: "stair",
  tieBeam: "tieBeam",
  retainingWall: "shearWall",
  pile: "isolatedFoundation",
  weldedMeshSlab: "slab",
  coverExposure: "coverExposure",
  domeVault: "general",
  caissonFoundation: "isolatedFoundation",
};

const DIRECT_RC_PARAM_DOCUMENT_KEYS = new Set<RcParamCatalogKey>([
  "general",
  "column",
  "beam",
  "shearWall",
  "slab",
  "ribbedWaffle",
  "isolatedFoundation",
  "continuousFoundation",
  "raft",
  "stair",
  "tieBeam",
  "coverExposure",
]);

function encodeRcParamEvidenceRef(
  rcKey: RcParamCatalogKey,
  fieldId: string,
  value: unknown,
): string {
  return `rcParam:${rcKey}:${fieldId}=${JSON.stringify(value)}`;
}

function parseRcParamEvidenceRefs(
  refs: readonly string[],
  rcKey: RcParamCatalogKey,
): DialogRecordValues {
  const prefix = `rcParam:${rcKey}:`;
  const parsed: DialogRecordValues = {};
  for (const ref of refs) {
    if (!ref.startsWith(prefix)) continue;
    const eqIndex = ref.indexOf("=", prefix.length);
    if (eqIndex <= prefix.length) continue;
    const fieldId = ref.slice(prefix.length, eqIndex);
    const rawJson = ref.slice(eqIndex + 1);
    try {
      parsed[fieldId] = JSON.parse(rawJson);
    } catch {
      // Geçersiz JSON kaydını sessizce atla
    }
  }
  return parsed;
}

export function readRcParamDialogRecordFromDocument(
  doc: HsyncadDocumentV2,
  rcKey: RcParamCatalogKey,
): DialogRecordValues {
  const record: DialogRecordValues = { ...getRcParamDefaultRecord(rcKey) };
  const docKey = RC_PARAM_KEY_TO_DOCUMENT_DIALOG_KEY[rcKey];
  const stored = doc.graph.rcParameters.dialogs[docKey];
  if (!stored) {
    return record;
  }

  if (DIRECT_RC_PARAM_DOCUMENT_KEYS.has(rcKey)) {
    if (stored.coverM.state === "known") {
      record.coverM = stored.coverM.value;
    }
    if (stored.minRebarRatio.state === "known") {
      record.minRatioPct = Number((stored.minRebarRatio.value * 100).toFixed(4));
    }
    if (stored.maxRebarRatio.state === "known") {
      record.maxRatioPct = Number((stored.maxRebarRatio.value * 100).toFixed(4));
    }
    if (stored.exposureClass.state === "known") {
      record.exposureClass = stored.exposureClass.value;
    }
  }

  const extraValues = parseRcParamEvidenceRefs(stored.coverM.evidenceRefs, rcKey);
  return { ...record, ...extraValues };
}

export function buildRcParamCommitCommand(
  doc: HsyncadDocumentV2,
  rcKey: RcParamCatalogKey,
  patch: DialogRecordValues,
): Extract<DocumentCommandV2, { type: "UpdateRcParameters" }> | null {
  const entries = Object.entries(patch).filter(([, val]) => val !== undefined);
  if (entries.length === 0) {
    return null;
  }

  const docKey = RC_PARAM_KEY_TO_DOCUMENT_DIALOG_KEY[rcKey];
  const existing = doc.graph.rcParameters.dialogs[docKey];
  const isDirect = DIRECT_RC_PARAM_DOCUMENT_KEYS.has(rcKey);
  const src = "user" as const;

  const dialogPatch: Partial<RcParameterDialogV2> = {};
  const nextRefs = new Map<string, string>();
  for (const ref of existing.coverM.evidenceRefs) {
    const eqIndex = ref.indexOf("=");
    const refKey = eqIndex > 0 ? ref.slice(0, eqIndex) : ref;
    nextRefs.set(refKey, ref);
  }

  let nextCoverValue: number | null = existing.coverM.value;
  let coverTouched = false;
  let refsTouched = false;

  for (const [fieldId, val] of entries) {
    if (isDirect && fieldId === "coverM" && typeof val === "number" && Number.isFinite(val)) {
      nextCoverValue = val;
      coverTouched = true;
      continue;
    }
    if (isDirect && fieldId === "minRatioPct" && typeof val === "number" && Number.isFinite(val)) {
      dialogPatch.minRebarRatio = knownFact(Number((val / 100).toFixed(6)), src, "accepted", [
        `dialog:rc-param-${rcKey}`,
      ]);
      continue;
    }
    if (isDirect && fieldId === "maxRatioPct" && typeof val === "number" && Number.isFinite(val)) {
      dialogPatch.maxRebarRatio = knownFact(Number((val / 100).toFixed(6)), src, "accepted", [
        `dialog:rc-param-${rcKey}`,
      ]);
      continue;
    }
    if (isDirect && fieldId === "exposureClass" && typeof val === "string" && val.trim().length > 0) {
      dialogPatch.exposureClass = knownFact(val, src, "accepted", [`dialog:rc-param-${rcKey}`]);
      continue;
    }

    const encoded = encodeRcParamEvidenceRef(rcKey, fieldId, val);
    nextRefs.set(`rcParam:${rcKey}:${fieldId}`, encoded);
    refsTouched = true;
  }

  if (coverTouched || refsTouched) {
    const sortedRefs = [...nextRefs.values()].sort();
    const resolvedCover =
      nextCoverValue !== null ? nextCoverValue : getRcParamDefaultRecord(rcKey).coverM;
    const numericCover = typeof resolvedCover === "number" ? resolvedCover : 0.03;
    dialogPatch.coverM = knownFact(
      numericCover,
      coverTouched || existing.coverM.source === "user" ? "user" : existing.coverM.source === "unknown" ? "user" : existing.coverM.source,
      "accepted",
      sortedRefs,
    );
  }

  if (Object.keys(dialogPatch).length === 0) {
    return null;
  }

  return {
    type: "UpdateRcParameters",
    dialogKey: docKey,
    patch: dialogPatch,
  };
}

function mapBindingToMixedTargetKind(binding: DialogEntityBindingKind): RebarTargetKindV2 | null {
  switch (binding) {
    case "column":
      return "column";
    case "beam":
      return "beam";
    case "shearWall":
      return "shearWall";
    case "slab":
      return "slab";
    case "band":
      return "band";
    case "raft":
    case "continuousFoundation":
    case "isolatedFoundation":
    case "tieBeam":
      return "foundation";
    case "stair":
      return "stair";
    default:
      return null;
  }
}

export function buildAnalysisSettingsPatchFromDialog(
  current: AnalysisSettingsV2,
  patch: DialogRecordValues,
): Partial<AnalysisSettingsV2["tabs"]> {
  const nextTabs = structuredClone(current.tabs);
  const src = "user" as const;

  if (patch.diaphragmMode === "rigid" || patch.diaphragmMode === "semiRigid") {
    nextTabs.diaphragm.mode = knownFact(patch.diaphragmMode, src, "accepted");
    nextTabs.general.solverMode = knownFact(
      patch.diaphragmMode === "semiRigid" ? "semiRigid3D" : "rigid3D",
      src,
      "accepted",
    );
  }
  if (typeof patch.includeInPlaneDeformation === "boolean") {
    nextTabs.diaphragm.includeInPlaneDeformation = knownFact(
      patch.includeInPlaneDeformation,
      src,
      "accepted",
    );
  }
  if (typeof patch.pDeltaEnabled === "boolean") {
    nextTabs.general.pDeltaEnabled = knownFact(patch.pDeltaEnabled, src, "accepted");
  }
  if (typeof patch.crackedSectionStiffness === "boolean") {
    nextTabs.general.crackedSectionStiffness = knownFact(
      patch.crackedSectionStiffness,
      src,
      "accepted",
    );
  }
  if (patch.bks === "1" || patch.bks === "2" || patch.bks === "3") {
    const bksNum = Number(patch.bks) as 1 | 2 | 3;
    nextTabs.tbdySeismic.bks = knownFact(bksNum, src, "accepted");
    nextTabs.tbdySeismic.importanceI = knownFact(
      bksNum === 1 ? 1.5 : bksNum === 2 ? 1.2 : 1.0,
      src,
      "accepted",
    );
  }
  if (typeof patch.rCoefficientX === "number") {
    nextTabs.tbdySeismic.rCoefficientX = knownFact(patch.rCoefficientX, src, "accepted");
  }
  if (typeof patch.rCoefficientY === "number") {
    nextTabs.tbdySeismic.rCoefficientY = knownFact(patch.rCoefficientY, src, "accepted");
  }
  if (typeof patch.dCoefficientX === "number") {
    nextTabs.tbdySeismic.dCoefficientX = knownFact(patch.dCoefficientX, src, "accepted");
  }
  if (typeof patch.dCoefficientY === "number") {
    nextTabs.tbdySeismic.dCoefficientY = knownFact(patch.dCoefficientY, src, "accepted");
  }
  if (typeof patch.ss === "number") {
    nextTabs.tbdySeismic.ss = knownFact(patch.ss, src, "accepted");
  }
  if (typeof patch.s1 === "number") {
    nextTabs.tbdySeismic.s1 = knownFact(patch.s1, src, "accepted");
  }
  if (typeof patch.sds === "number") {
    nextTabs.tbdySeismic.sds = knownFact(patch.sds, src, "accepted");
  }
  if (typeof patch.sd1 === "number") {
    nextTabs.tbdySeismic.sd1 = knownFact(patch.sd1, src, "accepted");
  }
  if (typeof patch.spectrumId === "string" && patch.spectrumId.trim().length > 0) {
    nextTabs.tbdySeismic.spectrumId = knownFact(patch.spectrumId.trim(), src, "accepted");
  }
  if (typeof patch.latitude === "number") {
    nextTabs.tbdySeismic.latitude = knownFact(patch.latitude, src, "accepted");
  }
  if (typeof patch.longitude === "number") {
    nextTabs.tbdySeismic.longitude = knownFact(patch.longitude, src, "accepted");
  }
  if (
    patch.soilClass === "ZA" ||
    patch.soilClass === "ZB" ||
    patch.soilClass === "ZC" ||
    patch.soilClass === "ZD" ||
    patch.soilClass === "ZE" ||
    patch.soilClass === "ZF"
  ) {
    nextTabs.tbdySeismic.soilClass = knownFact(patch.soilClass, src, "accepted");
    nextTabs.foundationSoil.soilClass = knownFact(patch.soilClass, src, "accepted");
  }
  if (typeof patch.qtKnM2 === "number") {
    nextTabs.foundationSoil.qtKnM2 = knownFact(patch.qtKnM2, src, "accepted");
  }
  if (typeof patch.koKnM3 === "number") {
    nextTabs.foundationSoil.koKnM3 = knownFact(patch.koKnM3, src, "accepted");
  }
  if (patch.soilBehavior === "cohesive" || patch.soilBehavior === "cohesionless") {
    nextTabs.foundationSoil.soilBehavior = knownFact(patch.soilBehavior, src, "accepted");
  }
  if (patch.bearingCriterion === "average" || patch.bearingCriterion === "maximum") {
    nextTabs.foundationSoil.bearingCriterion = knownFact(patch.bearingCriterion, src, "accepted");
  }
  if (typeof patch.dryUnitWeightKnM3 === "number") {
    nextTabs.foundationSoil.dryUnitWeightKnM3 = knownFact(patch.dryUnitWeightKnM3, src, "accepted");
  }
  if (typeof patch.saturatedUnitWeightKnM3 === "number") {
    nextTabs.foundationSoil.saturatedUnitWeightKnM3 = knownFact(
      patch.saturatedUnitWeightKnM3,
      src,
      "accepted",
    );
  }
  if (typeof patch.soilIncludeEarthquake === "boolean") {
    nextTabs.foundationSoil.includeEarthquake = knownFact(
      patch.soilIncludeEarthquake,
      src,
      "accepted",
    );
  }
  if (typeof patch.checkNegativeContact === "boolean") {
    nextTabs.foundationSoil.checkNegativeContact = knownFact(
      patch.checkNegativeContact,
      src,
      "accepted",
    );
  }
  if (typeof patch.soilStructureInteraction === "boolean") {
    nextTabs.foundationSoil.soilStructureInteraction = knownFact(
      patch.soilStructureInteraction,
      src,
      "accepted",
    );
  }
  if (typeof patch.accidentalEccentricityRatio === "number") {
    nextTabs.loadSafety.accidentalEccentricityRatio = knownFact(
      patch.accidentalEccentricityRatio,
      src,
      "accepted",
    );
  }
  if (typeof patch.ts498LiveLoadReduction === "boolean") {
    nextTabs.loadSafety.ts498LiveLoadReduction = knownFact(
      patch.ts498LiveLoadReduction,
      src,
      "accepted",
    );
  }
  if (typeof patch.useTbdy1611EarthCombinations === "boolean") {
    nextTabs.loadSafety.useTbdy1611EarthCombinations = knownFact(
      patch.useTbdy1611EarthCombinations,
      src,
      "accepted",
    );
  }
  if (patch.modalMethod === "ritz" || patch.modalMethod === "eigen") {
    nextTabs.modalRitz.method = knownFact(patch.modalMethod, src, "accepted");
  }
  if (typeof patch.modalModeCount === "number") {
    nextTabs.modalRitz.modeCount = knownFact(patch.modalModeCount, src, "accepted");
  }
  if (typeof patch.slabMeshSizeM === "number") {
    nextTabs.finiteElementMesh.slabMeshSizeM = knownFact(patch.slabMeshSizeM, src, "accepted");
  }
  if (typeof patch.wallMeshSizeM === "number") {
    nextTabs.finiteElementMesh.wallMeshSizeM = knownFact(patch.wallMeshSizeM, src, "accepted");
  }
  if (typeof patch.raftMeshSizeM === "number") {
    nextTabs.finiteElementMesh.raftMeshSizeM = knownFact(patch.raftMeshSizeM, src, "accepted");
  }

  return nextTabs;
}

export interface IntegratedCommitResult {
  readonly ok: boolean;
  readonly committed: boolean;
  readonly messageTr: string;
}

/**
 * Tüm `DialogEngine` onaylarını (`materials`, `analysisSettings`, `rebarPool`, `rcParam` ve taşıyıcı elemanlar)
 * tek yazma sahibi olan `HsyncadV2Store` / `CommandBus` üzerinden atomik ve Undo/Redo uyumlu yazar (`F7-C1`).
 */
export function commitIntegratedDialogPatch(
  store: HsyncadV2Store,
  target: Extract<ResolvedV2ModalTarget, { kind: "dialog-engine" }>,
  patch: DialogRecordValues,
  selectedEntityIds: readonly string[] = [],
): IntegratedCommitResult {
  if (Object.keys(patch).length === 0) {
    return {
      ok: true,
      committed: false,
      messageTr: `${target.spec.title} değişiklik olmadan kapatıldı.`,
    };
  }

  const doc = store.getDocument();

  if (target.bindingKind === "materials") {
    const validation = validateConcreteMaterialCandidate({
      materialName: typeof patch.materialName === "string" ? patch.materialName : undefined,
      concreteGrade: typeof patch.concreteGrade === "string" ? patch.concreteGrade : undefined,
      unitWeightTfM3:
        patch.unitWeightTfM3 !== undefined ? Number(patch.unitWeightTfM3) : undefined,
    });
    if (!validation.valid) {
      store.setStatusMessage(validation.message);
      return {
        ok: false,
        committed: false,
        messageTr: validation.message,
      };
    }

    const commands: DocumentCommandV2[] = [];
    if (
      typeof patch.concreteGrade === "string" &&
      patch.concreteGrade in CONCRETE_GRADE_CATALOG
    ) {
      commands.push({
        type: "SwitchBuildingConcreteGrade",
        targetGrade: patch.concreteGrade as ConcreteGradeV2,
      });
    }
    if (patch.rebarGrade === "B420C" || patch.rebarGrade === "B500C") {
      commands.push({
        type: "UpsertMaterial",
        material: createStandardSteelMaterialV2(patch.rebarGrade, "mat-b420c", "user"),
      });
    }
    if (typeof patch.exposureClass === "string" && patch.exposureClass.trim().length > 0) {
      commands.push({
        type: "UpdateRcParameters",
        dialogKey: "coverExposure",
        patch: {
          exposureClass: knownFact(patch.exposureClass.trim(), "user", "accepted", [
            "dialog:materials-settings",
          ]),
        },
      });
    }

    if (commands.length === 1) {
      store.dispatchDocumentCommand(commands[0]!);
    } else if (commands.length > 1) {
      store.dispatchDocumentCommand({
        type: "BatchCommands",
        label: "Malzeme Güncelleme",
        commands,
      });
    }

    const messageTr = "Malzeme özellikleri tek beton sınıfı kuralıyla güncellendi.";
    store.setStatusMessage(messageTr);
    return {
      ok: true,
      committed: commands.length > 0,
      messageTr,
    };
  }

  if (target.bindingKind === "analysisSettings") {
    const nextTabs = buildAnalysisSettingsPatchFromDialog(doc.graph.analysisSettings, patch);
    store.dispatchDocumentCommand({ type: "UpdateAnalysisSettings", patch: nextTabs });
    const messageTr = "11 sekmeli Analiz Ayarları belgeye uygulandı.";
    store.setStatusMessage(messageTr);
    return { ok: true, committed: true, messageTr };
  }

  if (target.bindingKind === "rebarPool") {
    const nextPool = applyRebarPoolDialogPatch(doc.graph.rebarPool, patch);
    store.dispatchDocumentCommand({ type: "UpdateRebarPool", patch: nextPool.tabs });
    const messageTr = "16 sekmeli donatı çap havuzu CommandBus üzerinden güncellendi.";
    store.setStatusMessage(messageTr);
    return { ok: true, committed: true, messageTr };
  }

  if (target.bindingKind === "rcParam") {
    const rcKey = target.rcParamKey ?? "general";
    const cmd = buildRcParamCommitCommand(doc, rcKey, patch);
    if (!cmd) {
      const msg = `${target.spec.title} için kalıcı değişiklik algılanmadı.`;
      store.setStatusMessage(msg);
      return { ok: true, committed: false, messageTr: msg };
    }
    store.dispatchDocumentCommand(cmd);
    const messageTr = `${target.spec.title} CommandBus üzerinden kaydedildi.`;
    store.setStatusMessage(messageTr);
    return { ok: true, committed: true, messageTr };
  }

  const mixedKind = mapBindingToMixedTargetKind(target.bindingKind);
  if (mixedKind && selectedEntityIds.length > 0) {
    store.dispatchDocumentCommand({
      type: "ApplyMixedPatch",
      targetKind: mixedKind,
      targetIds: [...selectedEntityIds],
      patch: { ...patch },
    });
    const messageTr = `${target.spec.title} (${selectedEntityIds.length} eleman) güncellendi.`;
    store.setStatusMessage(messageTr);
    return { ok: true, committed: true, messageTr };
  }

  const messageTr = `${target.spec.title} onaylandı.`;
  store.setStatusMessage(messageTr);
  return { ok: true, committed: false, messageTr };
}

/**
 * TBDY 2018 Sihirbazı onayını `CommandBus` (`UpdateAnalysisSettings`) üzerinden belgeye kalıcı yazar (`F7-C1`).
 */
export function commitTbdyWizardSelectionToStore(
  store: HsyncadV2Store,
  selection: TbdyWizardSelectionV2,
): IntegratedCommitResult {
  const patch = buildAnalysisSettingsPatchFromWizard(
    selection,
    store.getDocument().graph.analysisSettings,
    "user",
  );
  store.dispatchDocumentCommand({
    type: "UpdateAnalysisSettings",
    patch,
  });
  const messageTr = "TBDY 2018 deprem parametreleri CommandBus üzerinden belgeye uygulandı.";
  store.setStatusMessage(messageTr);
  return {
    ok: true,
    committed: true,
    messageTr,
  };
}

export interface CtrlQToggleResult {
  readonly ok: boolean;
  readonly nextMode: RebarLockModeV2;
  readonly messageTr: string;
}

/**
 * `Ctrl+Q` tablosundaki `DS` donatı kilidi geçişini `CommandBus` (`UpdateRebarDS`) üzerinden kalıcı yazar (`F7-C1`).
 */
export function commitCtrlQToggleLockDS(
  store: HsyncadV2Store,
  row: CtrlQTableRow,
): CtrlQToggleResult {
  const action =
    row.dsMode === "review"
      ? "markReviewed"
      : row.dsMode === "locked"
        ? "unlockAuto"
        : "manualEdit";
  const nextMode: RebarLockModeV2 = action === "unlockAuto" ? "auto" : "locked";
  store.dispatchDocumentCommand({
    type: "UpdateRebarDS",
    targetKind: row.rebarTargetKind,
    entityId: row.entityId,
    action,
  });
  const messageTr = `${row.name} için DS kilidi güncellendi (${nextMode}).`;
  store.setStatusMessage(messageTr);
  return {
    ok: true,
    nextMode,
    messageTr,
  };
}

export interface DxfImportDispatchResult {
  readonly ok: boolean;
  readonly messageTr: string;
}

/**
 * DWG/DXF içe aktarım adaptör yuvası: seçilen DXF metnini doğrular ve `onImportDxf` adaptörüne iletir.
 */
export function dispatchDxfImportSelection(
  dxfText: string,
  fileName: string,
  onImportDxf: ((dxfText: string, fileName: string) => void) | undefined,
  store: HsyncadV2Store | null,
): DxfImportDispatchResult {
  const safeName = fileName.trim() || "mimari.dxf";
  if (!dxfText.trim()) {
    const messageTr = `DXF içe aktarım reddedildi: "${safeName}" dosyası boş.`;
    store?.setStatusMessage(messageTr);
    return { ok: false, messageTr };
  }
  if (!onImportDxf) {
    const messageTr = `"${safeName}" okundu (${dxfText.length} karakter); DWG/DXF içe aktarım adaptörü bağlı değil.`;
    store?.setStatusMessage(messageTr);
    return { ok: false, messageTr };
  }
  onImportDxf(dxfText, safeName);
  const messageTr = `Mimari DXF aktarıldı: ${safeName} (${dxfText.length} karakter).`;
  store?.setStatusMessage(messageTr);
  return { ok: true, messageTr };
}

// ============================================================================
// 5.1 DWG/DXF İçe Aktarım & 3-Yollu Mimari Revizyon Birleştirme Köprüsü (T-F7.2A)
// ============================================================================

export interface DxfImportSummary {
  readonly fileName: string;
  readonly mode: "initial-draft" | "three-way-merge";
  readonly revisionTag: string;
  readonly added: number;
  readonly updated: number;
  readonly unchanged: number;
  readonly preservedEngineerEdits: number;
  readonly removedByArchitectSkipped: number;
  readonly conflicts: readonly ThreeWayMergeConflict[];
  readonly unitResolution: DxfUnitResolution;
  readonly insunitsWarning: string | null;
  readonly layer3MissingFields: readonly string[];
  readonly layer3Warning: string | null;
  readonly warnings: readonly DwgIngestWarning[];
  readonly idempotentNoOp: boolean;
}

export interface ApplyDxfImportOptions
  extends BuildDraftFromDxfOptions,
    MergeArchitecturalRevisionOptions {}

export interface ApplyDxfImportResult {
  readonly ok: boolean;
  readonly mode: "initial-draft" | "three-way-merge";
  readonly store: HsyncadV2Store;
  readonly document: HsyncadDocumentV2;
  readonly nextSnapshot: DwgImportSnapshot | null;
  readonly summary: DxfImportSummary | null;
  readonly added: number;
  readonly updated: number;
  readonly unchanged: number;
  readonly preservedEngineerEdits: number;
  readonly removedByArchitectSkipped: number;
  readonly conflicts: readonly ThreeWayMergeConflict[];
  readonly warnings: readonly DwgIngestWarning[];
  readonly layer3MissingFields: readonly string[];
  readonly idempotentNoOp: boolean;
  readonly messageTr: string;
}

function collectLayer3MissingFields(doc: HsyncadDocumentV2): readonly string[] {
  const missing: string[] = [];
  const tbdy = doc.graph.analysisSettings.tabs.tbdySeismic;
  const soil = doc.graph.analysisSettings.tabs.foundationSoil;
  const cover = doc.graph.rcParameters.dialogs.coverExposure;

  if (tbdy.ss.state !== "known") missing.push("tbdySeismic.ss");
  if (tbdy.s1.state !== "known") missing.push("tbdySeismic.s1");
  if (tbdy.soilClass.state !== "known") missing.push("tbdySeismic.soilClass");
  if (soil.qtKnM2.state !== "known") missing.push("foundationSoil.qtKnM2");
  if (soil.koKnM3.state !== "known") missing.push("foundationSoil.koKnM3");
  if (cover.exposureClass.state !== "known") {
    missing.push("rcParameters.coverExposure.exposureClass");
  }
  return missing;
}

function collectMergeUpsertCommands(
  currentDoc: HsyncadDocumentV2,
  mergedDoc: HsyncadDocumentV2,
): DocumentCommandV2[] {
  const commands: DocumentCommandV2[] = [];

  const diffCollection = <T extends AnyGraphEntityV2>(
    beforeList: readonly T[],
    afterList: readonly T[],
  ): void => {
    const beforeSigById = new Map<string, string>();
    for (const item of beforeList) {
      beforeSigById.set(item.id, canonicalJson(item));
    }
    for (const nextItem of afterList) {
      const prevSig = beforeSigById.get(nextItem.id);
      if (prevSig === undefined || prevSig !== canonicalJson(nextItem)) {
        commands.push({ type: "UpsertEntity", entity: nextItem });
      }
    }
  };

  // Sahip taşıyıcılar (perde/döşeme/radye) boşluklardan önce işlenmelidir
  diffCollection(currentDoc.graph.axes, mergedDoc.graph.axes);
  diffCollection(currentDoc.graph.columns, mergedDoc.graph.columns);
  diffCollection(currentDoc.graph.shearWalls, mergedDoc.graph.shearWalls);
  diffCollection(currentDoc.graph.beams, mergedDoc.graph.beams);
  diffCollection(currentDoc.graph.bandBeams, mergedDoc.graph.bandBeams);
  diffCollection(currentDoc.graph.slabs, mergedDoc.graph.slabs);
  diffCollection(currentDoc.graph.designAxes, mergedDoc.graph.designAxes);
  diffCollection(currentDoc.graph.foundations, mergedDoc.graph.foundations);
  diffCollection(currentDoc.graph.openings, mergedDoc.graph.openings);
  diffCollection(currentDoc.graph.stairs, mergedDoc.graph.stairs);
  diffCollection(currentDoc.graph.loads, mergedDoc.graph.loads);

  return commands;
}

/**
 * Saf TypeScript DXF İçe Aktarım & 3-Yollu Birleştirme yardımcısı (`T-F7.2A`).
 *
 * - `prevSnapshot === null` ise `buildDraftDocumentFromDxf` ile yeni taslak belge + `DwgImportSnapshot` üretir.
 * - `prevSnapshot !== null` ise `mergeArchitecturalRevision` ile 3-yollu birleştirme uygular;
 *   mühendis düzenlemelerini korur, çelişkileri açık `ThreeWayMergeConflict[]` listesiyle bildirir ve
 *   `idempotentNoOp === true` (`N3`) durumunda mağazaya tek komut bile göndermeden birebir hash eşitliğini korur.
 */
export function applyDxfImportToStore(
  store: HsyncadV2Store,
  prevSnapshot: DwgImportSnapshot | null,
  dxfText: string,
  fileName: string,
  options: ApplyDxfImportOptions = {},
): ApplyDxfImportResult {
  const safeName = fileName.trim() || "mimari.dxf";
  const mode: "initial-draft" | "three-way-merge" =
    prevSnapshot === null ? "initial-draft" : "three-way-merge";

  if (!dxfText.trim()) {
    const messageTr = `DXF içe aktarım reddedildi: "${safeName}" dosyası boş.`;
    store.setStatusMessage(messageTr);
    return {
      ok: false,
      mode,
      store,
      document: store.getDocument(),
      nextSnapshot: prevSnapshot,
      summary: null,
      added: 0,
      updated: 0,
      unchanged: 0,
      preservedEngineerEdits: 0,
      removedByArchitectSkipped: 0,
      conflicts: [],
      warnings: [],
      layer3MissingFields: [],
      idempotentNoOp: true,
      messageTr,
    };
  }

  try {
    if (prevSnapshot === null) {
      const derivedProjectName = safeName.replace(/\.dxf$/i, "") || "DWG Mimari Taslak";
      const built = buildDraftDocumentFromDxf(dxfText, {
        ...options,
        projectName: options.projectName ?? derivedProjectName,
        revisionTag: options.revisionTag ?? "rev-A",
      });

      const addedCount = Object.keys(built.snapshot.entityProvenanceIndex).length;
      const insunitsWarning = built.candidates.unitResolution.unitWarning;
      const layer3Warning =
        built.warnings.find((w) => w.code === "Layer3Missing")?.message ?? null;

      const summary: DxfImportSummary = {
        fileName: safeName,
        mode: "initial-draft",
        revisionTag: built.snapshot.revisionTag,
        added: addedCount,
        updated: 0,
        unchanged: 0,
        preservedEngineerEdits: 0,
        removedByArchitectSkipped: 0,
        conflicts: [],
        unitResolution: built.candidates.unitResolution,
        insunitsWarning,
        layer3MissingFields: built.layer3MissingFields,
        layer3Warning,
        warnings: built.warnings,
        idempotentNoOp: false,
      };

      const suffixParts: string[] = [];
      if (insunitsWarning) {
        suffixParts.push("$INSUNITS uyarısı");
      }
      if (built.layer3MissingFields.length > 0) {
        suffixParts.push(`Katman-3 eksik (${built.layer3MissingFields.length} alan)`);
      }
      const suffix = suffixParts.length > 0 ? ` · ${suffixParts.join(" · ")}` : "";
      const messageTr = `DXF ilk taslak aktarıldı (${safeName}): +${addedCount} eleman · birim ${built.candidates.unitResolution.resolvedUnit}${suffix}.`;

      const nextStore = new HsyncadV2Store(built.document, store.getUiState().theme);
      nextStore.setStatusMessage(messageTr);

      return {
        ok: true,
        mode: "initial-draft",
        store: nextStore,
        document: nextStore.getDocument(),
        nextSnapshot: built.snapshot,
        summary,
        added: addedCount,
        updated: 0,
        unchanged: 0,
        preservedEngineerEdits: 0,
        removedByArchitectSkipped: 0,
        conflicts: [],
        warnings: built.warnings,
        layer3MissingFields: built.layer3MissingFields,
        idempotentNoOp: false,
        messageTr,
      };
    }

    const currentDoc = store.getDocument();
    const merged = mergeArchitecturalRevision(currentDoc, prevSnapshot, dxfText, {
      ...(options.revisionTag !== undefined ? { revisionTag: options.revisionTag } : {}),
      ...(options.overrideUnit !== undefined ? { overrideUnit: options.overrideUnit } : {}),
      ...(options.axisClusterToleranceM !== undefined
        ? { axisClusterToleranceM: options.axisClusterToleranceM }
        : {}),
      ...(options.columnGridSnapToleranceM !== undefined
        ? { columnGridSnapToleranceM: options.columnGridSnapToleranceM }
        : {}),
    });

    // N3 Idempotency: idempotentNoOp === true iken CommandBus'a tek bayt bile yazılmaz!
    if (!merged.idempotentNoOp) {
      const upsertCommands = collectMergeUpsertCommands(currentDoc, merged.document);
      if (upsertCommands.length > 0) {
        store.dispatchDocumentCommand({
          type: "BatchCommands",
          label: `Mimari DXF 3-yollu birleştirme (${merged.nextSnapshot.revisionTag})`,
          commands: upsertCommands,
        });
      }
    }

    const activeDoc = store.getDocument();
    const layer3MissingFields = collectLayer3MissingFields(activeDoc);
    const insunitsWarning = merged.nextSnapshot.unitResolution.unitWarning;
    const layer3Warning =
      layer3MissingFields.length > 0
        ? `Katman-3 saha ve deprem verileri eksik (${layer3MissingFields.length} alan): resmi analiz ve ihracat öncesi kullanıcı onayı gereklidir.`
        : null;

    const summary: DxfImportSummary = {
      fileName: safeName,
      mode: "three-way-merge",
      revisionTag: merged.nextSnapshot.revisionTag,
      added: merged.added,
      updated: merged.updated,
      unchanged: merged.unchanged,
      preservedEngineerEdits: merged.preservedEngineerEdits,
      removedByArchitectSkipped: merged.removedByArchitectSkipped,
      conflicts: merged.conflicts,
      unitResolution: merged.nextSnapshot.unitResolution,
      insunitsWarning,
      layer3MissingFields,
      layer3Warning,
      warnings: merged.warnings,
      idempotentNoOp: merged.idempotentNoOp,
    };

    const suffixParts: string[] = [];
    if (insunitsWarning) {
      suffixParts.push("$INSUNITS uyarısı");
    }
    if (layer3MissingFields.length > 0) {
      suffixParts.push(`Katman-3 eksik (${layer3MissingFields.length} alan)`);
    }
    const suffix = suffixParts.length > 0 ? ` · ${suffixParts.join(" · ")}` : "";

    const messageTr =
      merged.idempotentNoOp && merged.conflicts.length === 0
        ? `DXF tekrar aktarım (N3 özdeş): ${safeName} · +0 eklenen, 0 güncellenen, 0 çelişki${suffix}.`
        : `DXF 3-yollu birleştirme (${safeName}): +${merged.added} eklenen, ${merged.updated} güncellenen, ${merged.conflicts.length} çelişki${merged.preservedEngineerEdits > 0 ? `, ${merged.preservedEngineerEdits} mühendis düzenlemesi korundu` : ""}${suffix}.`;

    store.setStatusMessage(messageTr);

    return {
      ok: true,
      mode: "three-way-merge",
      store,
      document: activeDoc,
      nextSnapshot: merged.nextSnapshot,
      summary,
      added: merged.added,
      updated: merged.updated,
      unchanged: merged.unchanged,
      preservedEngineerEdits: merged.preservedEngineerEdits,
      removedByArchitectSkipped: merged.removedByArchitectSkipped,
      conflicts: merged.conflicts,
      warnings: merged.warnings,
      layer3MissingFields,
      idempotentNoOp: merged.idempotentNoOp,
      messageTr,
    };
  } catch (err) {
    const detail = err instanceof Error ? err.message : "Bilinmeyen DXF çözümleme hatası.";
    const messageTr = `DXF içe aktarım hatası (${safeName}): ${detail}`;
    store.setStatusMessage(messageTr);
    return {
      ok: false,
      mode,
      store,
      document: store.getDocument(),
      nextSnapshot: prevSnapshot,
      summary: null,
      added: 0,
      updated: 0,
      unchanged: 0,
      preservedEngineerEdits: 0,
      removedByArchitectSkipped: 0,
      conflicts: [],
      warnings: [],
      layer3MissingFields: [],
      idempotentNoOp: true,
      messageTr,
    };
  }
}

// ============================================================================
// 6. HsyncadV2IntegratedWorkbench — Tam Entegre Faz 6 Kabuk Sarmalayıcı
// ============================================================================

export interface V2OpenedFileResult {
  readonly document: HsyncadDocumentV2;
  readonly ideProject: IdeProject | null;
  readonly sourceKind: "hsyncad-v2" | "hsyncad-v1" | "ide-native";
  readonly warningCount: number;
  readonly statusMessageTr: string;
}

/**
 * V2 kabuğundan doğrudan açılan `.hsyncad.json` (V2), `.hsyncad`/`.json` (V1→V2 göç)
 * veya `.ide10`/`.ide11`/`.ide11trial` dosyalarını doğrular ve `HsyncadDocumentV2` üretir.
 */
export function openV2ProjectFromFileData(
  fileName: string,
  payload: { readonly text?: string; readonly bytes?: ArrayBuffer | Uint8Array },
): V2OpenedFileResult {
  const safeName = fileName.trim() || "proje";

  if (/\.(ide\d*(?:trial)?|cde)$/i.test(safeName)) {
    if (!payload.bytes) {
      throw new Error(`"${safeName}" için ikili dosya içeriği okunamadı.`);
    }
    const arrayBuffer =
      payload.bytes instanceof Uint8Array
        ? payload.bytes.slice().buffer
        : payload.bytes;
    const ideProject = parseIde10(arrayBuffer, safeName);
    const v1Model = importIdeWorkspace(ideProject);
    const migrated = migrateCadModelV1ToDocumentV2(v1Model, { ideProject });
    const warnCount = migrated.report.warnings.length;
    const warnSuffix = warnCount > 0 ? ` (${warnCount} aktarım uyarısı)` : "";
    return {
      document: migrated.document,
      ideProject,
      sourceKind: "ide-native",
      warningCount: warnCount,
      statusMessageTr: `"${safeName}" V2 kabuğunda açıldı: ${migrated.report.migratedCounts.floors} kat, ${migrated.report.migratedCounts.columns} kolon, ${migrated.report.migratedCounts.beams} kiriş${warnSuffix}.`,
    };
  }

  const rawText = payload.text ?? "";
  if (!rawText.trim()) {
    throw new Error(`"${safeName}" dosyası boş.`);
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch (error) {
    const detail = error instanceof Error ? error.message : "söz dizimi hatası";
    throw new Error(`"${safeName}" geçerli JSON değil: ${detail}`);
  }

  if (isHsyncadDocumentV2Payload(parsed)) {
    const v2Doc = validateHsyncadDocumentV2(parsed);
    return {
      document: v2Doc,
      ideProject: null,
      sourceKind: "hsyncad-v2",
      warningCount: 0,
      statusMessageTr: `"${v2Doc.name}" V2 çalışma dosyası açıldı.`,
    };
  }

  if (
    typeof parsed === "object" &&
    parsed !== null &&
    "schemaVersion" in parsed &&
    (parsed as Record<string, unknown>).schemaVersion !== 1 &&
    (parsed as Record<string, unknown>).schemaVersion !== 2
  ) {
    throw new Error(
      `Desteklenmeyen belge sürümü: schemaVersion=${String((parsed as Record<string, unknown>).schemaVersion)}. Yalnızca V1 veya V2 (.hsyncad.json) desteklenir.`,
    );
  }

  const v1Model = validateModel(parsed);
  const v1IdeProject = v1Model.ideImport?.source ?? null;
  const migrated = migrateCadModelV1ToDocumentV2(v1Model, {
    ideProject: v1IdeProject ?? undefined,
  });
  const warnCount = migrated.report.warnings.length;
  const warnSuffix = warnCount > 0 ? ` (${warnCount} göç uyarısı)` : "";
  return {
    document: migrated.document,
    ideProject: v1IdeProject,
    sourceKind: "hsyncad-v1",
    warningCount: warnCount,
    statusMessageTr: `"${safeName}" V1 dosyasından V2'ye aktarıldı${warnSuffix}.`,
  };
}

export function resolveV1MigrationIdeProject(
  ideProject: IdeProject | null | undefined,
  v1SourceModel: CadModel,
): IdeProject | undefined {
  return ideProject ?? v1SourceModel.ideImport?.source ?? undefined;
}

export interface HsyncadV2IntegratedWorkbenchProps {
  readonly initialDocument?: HsyncadDocumentV2;
  readonly initialDocumentV2?: HsyncadDocumentV2;
  readonly initialTheme?: ThemeModeV2;
  readonly v1SourceModel?: CadModel | null;
  readonly ideProject?: IdeProject | null;
  readonly onExitToClassicV1?: (latestDoc: HsyncadDocumentV2) => void;
  readonly onDocumentChange?: (document: HsyncadDocumentV2) => void;
  readonly onExternalDocumentOpened?: (document: HsyncadDocumentV2) => void;
  readonly onMigratedFromV1?: (document: HsyncadDocumentV2) => void;
  readonly onImportDxf?: (dxfText: string, fileName: string) => void;
}

export function HsyncadV2IntegratedWorkbench({
  initialDocument,
  initialDocumentV2,
  initialTheme = "dark",
  v1SourceModel = null,
  ideProject = null,
  onExitToClassicV1,
  onDocumentChange,
  onExternalDocumentOpened,
  onMigratedFromV1,
  onImportDxf,
}: HsyncadV2IntegratedWorkbenchProps): React.ReactElement {
  const onDocumentChangeRef = useRef(onDocumentChange);
  onDocumentChangeRef.current = onDocumentChange;
  const onExternalDocumentOpenedRef = useRef(onExternalDocumentOpened);
  onExternalDocumentOpenedRef.current = onExternalDocumentOpened;
  const onMigratedFromV1Ref = useRef(onMigratedFromV1);
  onMigratedFromV1Ref.current = onMigratedFromV1;
  const notifyDocumentChange = useCallback((nextDoc: HsyncadDocumentV2) => {
    onDocumentChangeRef.current?.(nextDoc);
  }, []);

  const [storeEpoch, setStoreEpoch] = useState<number>(0);
  const storeRef = useRef<HsyncadV2Store | null>(null);
  const v2FileInputRef = useRef<HTMLInputElement | null>(null);
  const dxfInputRef = useRef<HTMLInputElement | null>(null);
  const dwgSnapshotRef = useRef<DwgImportSnapshot | null>(null);
  const activeIdeProjectRef = useRef<IdeProject | null>(
    ideProject ?? v1SourceModel?.ideImport?.source ?? null,
  );
  const lastDxfImportSeqRef = useRef<number>(0);
  const effectiveInitialDoc = initialDocument ?? initialDocumentV2;
  if (!storeRef.current) {
    storeRef.current = new HsyncadV2Store(
      effectiveInitialDoc ??
        (v1SourceModel
          ? migrateCadModelV1ToDocumentV2(v1SourceModel, {
              ideProject: activeIdeProjectRef.current ?? undefined,
            }).document
          : createSampleParityBuildingDoc()),
      initialTheme,
    );
  }

  const [deficienciesByEntityId, setDeficienciesByEntityId] = useState<
    Readonly<Record<string, ElementDeficiencyInfo>>
  >({});
  const [preAnalysisSummary, setPreAnalysisSummary] =
    useState<PreAnalysisSummaryAdapter | null>(null);
  const [ctrlQPreAnalysis, setCtrlQPreAnalysis] =
    useState<CtrlQPreAnalysisSnapshot | undefined>(undefined);
  const [selectedRcParamKey, setSelectedRcParamKey] = useState<RcParamCatalogKey>("general");
  const [generalSettingsOpen, setGeneralSettingsOpen] = useState<boolean>(false);
  const [bannerNote, setBannerNote] = useState<string | null>(null);
  const [lastDxfImportSummary, setLastDxfImportSummary] = useState<DxfImportSummary | null>(null);

  const resetStoreWithDocument = useCallback(
    (nextDoc: HsyncadDocumentV2, statusTr: string) => {
      const prevTheme = storeRef.current?.getUiState().theme ?? initialTheme;
      const freshStore = new HsyncadV2Store(nextDoc, prevTheme);
      freshStore.setStatusMessage(statusTr);
      storeRef.current = freshStore;
      dwgSnapshotRef.current = null;
      setLastDxfImportSummary(null);
      setDeficienciesByEntityId({});
      setPreAnalysisSummary(null);
      setCtrlQPreAnalysis(undefined);
      setBannerNote(statusTr);
      setStoreEpoch((e) => e + 1);
      onDocumentChangeRef.current?.(nextDoc);
    },
    [initialTheme],
  );

  const handleLoadSampleParityDoc = useCallback(() => {
    resetStoreWithDocument(
      createSampleParityBuildingDoc(),
      "Örnek 2 katlı C25/30 parite binası yüklendi.",
    );
  }, [resetStoreWithDocument]);

  const handleLoadEmptyC25Doc = useCallback(() => {
    resetStoreWithDocument(
      createEmptyDocumentV2({
        documentId: `hsyncad-v2-empty-${Date.now()}`,
        name: "Yeni Boş C25/30 Proje",
        concreteGrade: "C25/30",
        floorHeightM: 3.0,
      }),
      "Yeni boş C25/30 + B420C proje oluşturuldu.",
    );
  }, [resetStoreWithDocument]);

  useEffect(() => {
    if (ideProject) {
      activeIdeProjectRef.current = ideProject;
    } else if (v1SourceModel?.ideImport?.source) {
      activeIdeProjectRef.current = v1SourceModel.ideImport.source;
    }
  }, [ideProject, v1SourceModel]);

  useEffect(() => {
    const store = storeRef.current;
    if (!store) return;
    let prevDoc = store.getDocument();
    return store.subscribe(() => {
      const nextDoc = store.getDocument();
      if (nextDoc !== prevDoc) {
        prevDoc = nextDoc;
        onDocumentChangeRef.current?.(nextDoc);
      }
    });
  }, [storeEpoch]);

  const handleMigrateFromV1 = useCallback(() => {
    if (!v1SourceModel) return;
    const resolvedIdeProject = resolveV1MigrationIdeProject(
      ideProject,
      v1SourceModel,
    );
    const migrated = migrateCadModelV1ToDocumentV2(v1SourceModel, {
      ideProject: resolvedIdeProject,
    });
    activeIdeProjectRef.current = resolvedIdeProject ?? null;
    const warnSuffix =
      migrated.report.warnings.length > 0
        ? ` (${migrated.report.warnings.length} göç uyarısı)`
        : "";
    resetStoreWithDocument(
      migrated.document,
      `V1 proje kayıpsız aktarıldı: ${migrated.report.migratedCounts.floors} kat, ${migrated.report.migratedCounts.columns} kolon, ${migrated.report.migratedCounts.beams} kiriş${warnSuffix}.`,
    );
    onMigratedFromV1Ref.current?.(migrated.document);
  }, [v1SourceModel, ideProject, resetStoreWithDocument]);

  const handleRunPreAnalysis = useCallback(
    (doc: HsyncadDocumentV2) => {
      const report = runFast3DPreAnalysis(doc);
      const mapped = mapPreAnalysisReportToShellAdapters(report);
      setDeficienciesByEntityId(mapped.deficienciesByEntityId);
      setPreAnalysisSummary(mapped.preAnalysisSummary);
      setCtrlQPreAnalysis(mapped.ctrlQPreAnalysis);

      const store = storeRef.current;
      if (store && !report.solveBlocked) {
        const nextDoc = store.dispatchDocumentCommand({
          type: "RecordAnalysisResult",
          modalFrequenciesHz: [...mapped.modalFrequenciesHz],
          source: "hsyncad_preanalysis",
        });
        onDocumentChangeRef.current?.(nextDoc);
      }
      store?.setStatusMessage(
        report.solveBlocked
          ? `Ön analiz bloklandı (${report.solveBlockingReasons.length} neden).`
          : `Hızlı 3B Ön Analiz tamamlandı (${report.elapsedMs.toFixed(1)} ms): ${report.summaryCounts.yeterli} yeterli, ${report.summaryCounts.uyari} uyarı, ${report.summaryCounts.yetersiz} yetersiz.`,
      );
    },
    [],
  );

  const handleExportFormat = useCallback(
    (format: SaveAsFormatV2, _disclosure: unknown, doc: HsyncadDocumentV2): SaveAsExportResult => {
      const output = executeV2ExportFormat(doc, format, {
        strictLossless: true,
        fixedTimestamp: DEFAULT_WEB_CLI_EXPORT_TIMESTAMP,
        triggerDownload: true,
      });
      storeRef.current?.setStatusMessage(output.result.messageTr);
      return output.result;
    },
    [],
  );

  // Şerit menüsü ("Araçlar -> DWG/DXF Taslak") veya komut satırı ("dwg"/"dxf") tetikleyicisini dinle
  useEffect(() => {
    const store = storeRef.current;
    if (!store) return;
    lastDxfImportSeqRef.current = store.getUiState().dxfImportRequestSeq;
    return store.subscribe(() => {
      const seq = store.getUiState().dxfImportRequestSeq;
      if (seq > lastDxfImportSeqRef.current) {
        lastDxfImportSeqRef.current = seq;
        dxfInputRef.current?.click();
      }
    });
  }, [storeEpoch]);

  const handleDxfImport = useCallback(
    (dxfText: string, fileName: string) => {
      if (onImportDxf) {
        const res = dispatchDxfImportSelection(dxfText, fileName, onImportDxf, storeRef.current);
        setBannerNote(res.messageTr);
        return;
      }
      const currentStore = storeRef.current;
      if (!currentStore) return;

      const applied = applyDxfImportToStore(
        currentStore,
        dwgSnapshotRef.current,
        dxfText,
        fileName,
      );
      setBannerNote(applied.messageTr);
      if (!applied.ok) {
        return;
      }

      dwgSnapshotRef.current = applied.nextSnapshot;
      setLastDxfImportSummary(applied.summary);

      if (applied.mode === "initial-draft") {
        storeRef.current = applied.store;
        setDeficienciesByEntityId({});
        setPreAnalysisSummary(null);
        setCtrlQPreAnalysis(undefined);
        setStoreEpoch((e) => e + 1);
        onDocumentChangeRef.current?.(applied.document);
      } else if (!applied.idempotentNoOp) {
        onDocumentChangeRef.current?.(applied.document);
      }
    },
    [onImportDxf],
  );

  const handleDxfFileChange = useCallback(
    async (event: React.ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      event.target.value = "";
      if (!file) return;
      try {
        const text = await file.text();
        handleDxfImport(text, file.name);
      } catch (err) {
        const msg =
          err instanceof Error
            ? `DXF okuma hatası: ${err.message}`
            : "DXF dosyası okunamadı.";
        storeRef.current?.setStatusMessage(msg);
        setBannerNote(msg);
      }
    },
    [handleDxfImport],
  );

  const handleV2FileChange = useCallback(
    async (event: React.ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      event.target.value = "";
      if (!file) return;
      try {
        if (/\.dxf$/i.test(file.name)) {
          const text = await file.text();
          handleDxfImport(text, file.name);
          return;
        }
        const isBinaryIde = /\.(ide\d*(?:trial)?|cde)$/i.test(file.name);
        const opened = isBinaryIde
          ? openV2ProjectFromFileData(file.name, { bytes: await file.arrayBuffer() })
          : openV2ProjectFromFileData(file.name, { text: await file.text() });
        activeIdeProjectRef.current = opened.ideProject;
        resetStoreWithDocument(opened.document, opened.statusMessageTr);
        onExternalDocumentOpenedRef.current?.(opened.document);
      } catch (err) {
        const msg =
          err instanceof Error
            ? `Dosya açılamadı: ${err.message}`
            : "Dosya açılamadı: Geçersiz biçim.";
        storeRef.current?.setStatusMessage(msg);
        setBannerNote(msg);
      }
    },
    [handleDxfImport, resetStoreWithDocument],
  );

  const handleDialogCommit = useCallback(
    (
      target: Extract<ResolvedV2ModalTarget, { kind: "dialog-engine" }>,
      ctx: WorkbenchModalSlotContext,
      compiled: CompiledDialogPatchResult,
    ) => {
      const store = storeRef.current;
      if (!store) {
        ctx.closeModal();
        return;
      }
      const res = commitIntegratedDialogPatch(
        store,
        target,
        compiled.patch,
        ctx.selectedEntityIds,
      );
      if (!res.ok) {
        return;
      }
      if (res.committed) {
        onDocumentChangeRef.current?.(store.getDocument());
      }
      ctx.closeModal();
    },
    [],
  );

  const renderModalSlot = useCallback(
    (ctx: WorkbenchModalSlotContext): React.ReactNode => {
      const store = storeRef.current;

      // RC Parametreleri seçili alt anahtarını dinamik yansıt
      let resolved = resolveActiveModalToTarget(ctx.modal, ctx.document);
      if (ctx.modal.kind === "rc-parameters-15") {
        resolved = resolveV2ModalSpec(`rc-param-${selectedRcParamKey}`) ?? resolved;
      }

      if (!resolved) {
        return null;
      }

      if (resolved.kind === "ctrlq") {
        return (
          <CtrlQTableModal
            document={ctx.document}
            initialKind={resolved.initialKind}
            preAnalysis={ctrlQPreAnalysis}
            theme={ctx.theme}
            onToggleRebarLockDS={(row: CtrlQTableRow) => {
              if (!store) return;
              commitCtrlQToggleLockDS(store, row);
              onDocumentChangeRef.current?.(store.getDocument());
            }}
            onSelectEntity={(entityId) => {
              store?.setSelection([entityId]);
            }}
            onClose={ctx.closeModal}
          />
        );
      }

      if (resolved.kind === "general-settings") {
        return (
          <GeneralSettingsTreeModal
            initialNodeId={resolved.initialNodeId}
            theme={ctx.theme}
            onOpenLinkedDialog={(dialogId) => {
              if (dialogId.startsWith("rc-param-")) {
                const key = dialogId.slice("rc-param-".length) as RcParamCatalogKey;
                if (key in RC_PARAMS_15_CATALOG) {
                  setSelectedRcParamKey(key);
                  store?.openModal({ kind: "rc-parameters-15" });
                  return;
                }
              }
              if (dialogId === "rebar-pool-16") {
                store?.openModal({ kind: "rebar-pool-16" });
                return;
              }
              if (dialogId === "materials-settings") {
                store?.openModal({ kind: "office-profile" });
                return;
              }
              store?.openModal({
                kind: "element-dialog",
                dialogId,
                entityIds: ctx.selectedEntityIds,
              });
            }}
            onClose={ctx.closeModal}
          />
        );
      }

      if (resolved.kind === "tbdy-wizard") {
        const totalHn = ctx.document.graph.floors.reduce((acc, f) => acc + f.heightM, 0);
        return (
          <TbdyWizardModal
            mode={resolved.mode}
            initialAnalysisSettings={ctx.document.graph.analysisSettings}
            initialBuildingHeightHnM={totalHn}
            theme={ctx.theme}
            onOpenStorySettings={() => store?.openModal({ kind: "story-settings" })}
            onApply={(selection) => {
              if (store) {
                commitTbdyWizardSelectionToStore(store, selection);
                onDocumentChangeRef.current?.(store.getDocument());
              }
              ctx.closeModal();
            }}
            onCancel={ctx.closeModal}
          />
        );
      }

      const records = buildDialogRecordsForTarget(
        resolved,
        ctx.document,
        ctx.selectedEntityIds,
      );

      const footerExtra =
        ctx.modal.kind === "rc-parameters-15" ? (
          <label style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
            <span>Parametre Diyaloğu (15+2):</span>
            <select
              aria-label="Betonarme parametre diyaloğu seç"
              value={selectedRcParamKey}
              onChange={(e) => setSelectedRcParamKey(e.target.value as RcParamCatalogKey)}
            >
              {ALL_RC_PARAM_KEYS.map((key) => (
                <option key={key} value={key}>
                  {RC_PARAMS_15_CATALOG[key].title}
                </option>
              ))}
            </select>
          </label>
        ) : ctx.modal.kind === "office-profile" ? (
          <button
            type="button"
            className={styles.quickBtn}
            onClick={() => {
              ctx.closeModal();
              setGeneralSettingsOpen(true);
            }}
          >
            Genel Ayarlar Ağacı (#1885 · 147 Düğüm)
          </button>
        ) : undefined;

      return (
        <DialogEngine
          key={`${resolved.canonicalId}-${ctx.selectedEntityIds.join(",")}`}
          spec={resolved.spec}
          records={records}
          units={ctx.document.graph.units}
          theme={ctx.theme}
          footerExtra={footerExtra}
          onCommit={(compiled) => handleDialogCommit(resolved, ctx, compiled)}
          onCancel={ctx.closeModal}
        />
      );
    },
    [ctrlQPreAnalysis, selectedRcParamKey, handleDialogCommit],
  );

  const activeTheme = storeRef.current.getUiState().theme;

  const launcherStyle = useMemo<React.CSSProperties>(
    () => ({
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      flexWrap: "wrap",
      gap: 8,
      padding: "5px 10px",
      borderBottom: "1px solid var(--hs-border, #263547)",
      background: activeTheme === "dark" ? "#0f1722" : "#e2e8f0",
      color: activeTheme === "dark" ? "#e2e8f0" : "#0f172a",
      fontSize: 11.5,
    }),
    [activeTheme],
  );

  return (
    <div
      data-testid="hsyncad-v2-integrated-root"
      style={{ display: "flex", flexDirection: "column", width: "100%", height: "100vh" }}
    >
      <div style={launcherStyle} aria-label="Hsyncad V2 Parite Başlatıcı ve Geçiş Çubuğu">
        <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
          <strong>Hsyncad V2 · ideCAD Parite</strong>
          <button
            type="button"
            className={styles.quickBtn}
            data-testid="v2-open-file-btn"
            onClick={() => v2FileInputRef.current?.click()}
            title="V2 çalışma dosyası (.hsyncad.json), V1 (.hsyncad/.json), ideCAD (.ide10/.ide11/.ide11trial) veya mimari DXF (.dxf) aç"
          >
            Aç (.hsyncad / .ide)
          </button>
          <input
            ref={v2FileInputRef}
            type="file"
            accept=".hsyncad,.json,.ide10,.ide11,.ide11trial,.dxf,.DXF,application/json"
            data-testid="v2-file-input"
            aria-label="Hsyncad V2, V1, ideCAD veya DXF dosyası aç"
            style={{ display: "none" }}
            onChange={handleV2FileChange}
          />
          <button
            type="button"
            className={styles.quickBtn}
            data-testid="v2-load-sample-parity"
            onClick={handleLoadSampleParityDoc}
          >
            Örnek Proje (C25/30)
          </button>
          <button
            type="button"
            className={styles.quickBtn}
            data-testid="v2-load-empty-c25"
            onClick={handleLoadEmptyC25Doc}
          >
            Boş C25/30
          </button>
          {v1SourceModel ? (
            <button
              type="button"
              className={styles.quickBtn}
              data-testid="v2-remigrate-v1"
              onClick={handleMigrateFromV1}
            >
              V1 Projeyi Aktar (migrateV1ToV2)
            </button>
          ) : null}
          <button
            type="button"
            className={styles.quickBtn}
            data-testid="v2-import-dxf-button"
            onClick={() => dxfInputRef.current?.click()}
            title="Mimari DXF (.dxf) dosyası seç: ilk aktarımda taslak belge oluşturur, sonraki revizyonlarda 3-yollu birleştirme uygular"
          >
            {lastDxfImportSummary ? "DXF Revizyon Birleştir (.dxf)" : "DXF İçe Aktar (.dxf)"}
          </button>
          <input
            ref={dxfInputRef}
            type="file"
            accept=".dxf,.DXF"
            data-testid="v2-import-dxf-input"
            aria-label="Mimari DXF dosyası seç"
            style={{ display: "none" }}
            onChange={handleDxfFileChange}
          />
          <button
            type="button"
            className={styles.quickBtn}
            data-testid="v2-open-general-settings"
            onClick={() => setGeneralSettingsOpen(true)}
          >
            Genel Ayarlar (#1885)
          </button>
          <button
            type="button"
            className={styles.quickBtn}
            data-testid="v2-open-ctrlq"
            onClick={() => storeRef.current?.openModal({ kind: "ctrl-q-rebar" })}
          >
            Betonarme (Ctrl+Q)
          </button>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          {bannerNote ? <span style={{ opacity: 0.85 }}>{bannerNote}</span> : null}
          {onExitToClassicV1 ? (
            <button
              type="button"
              className={styles.quickBtn}
              data-testid="hsyncad-exit-v2-to-v1"
              onClick={() => {
                const latestDoc = storeRef.current?.getDocument();
                if (latestDoc) {
                  onExitToClassicV1(latestDoc);
                }
              }}
            >
              ← Klasik V1 Görünüme Dön
            </button>
          ) : null}
        </div>
      </div>

      {lastDxfImportSummary ? (
        <div
          data-testid="v2-dxf-import-summary"
          role="region"
          aria-label="Son DXF içe aktarım özeti"
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 4,
            padding: "6px 10px",
            borderBottom: "1px solid var(--hs-border, #263547)",
            background: activeTheme === "dark" ? "#111c2b" : "#f1f5f9",
            color: activeTheme === "dark" ? "#e2e8f0" : "#0f172a",
            fontSize: 11,
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              flexWrap: "wrap",
              gap: 8,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
              <strong>
                {lastDxfImportSummary.mode === "initial-draft"
                  ? "DXF İlk Taslak"
                  : lastDxfImportSummary.idempotentNoOp
                    ? "DXF N3 Özdeş"
                    : "DXF 3-Yollu Birleştirme"}
              </strong>
              <span>
                {lastDxfImportSummary.fileName} ({lastDxfImportSummary.revisionTag} ·{" "}
                {lastDxfImportSummary.unitResolution.resolvedUnit})
              </span>
              <span data-testid="v2-dxf-summary-counts">
                Eklenen: <strong>{lastDxfImportSummary.added}</strong> · Güncellenen:{" "}
                <strong>{lastDxfImportSummary.updated}</strong> · Çelişki:{" "}
                <strong
                  style={{
                    color:
                      lastDxfImportSummary.conflicts.length > 0
                        ? activeTheme === "dark"
                          ? "#fbbf24"
                          : "#b45309"
                        : undefined,
                  }}
                >
                  {lastDxfImportSummary.conflicts.length}
                </strong>
                {lastDxfImportSummary.preservedEngineerEdits > 0
                  ? ` · Korunan Mühendis Düzenlemesi: ${lastDxfImportSummary.preservedEngineerEdits}`
                  : ""}
              </span>
            </div>
            <button
              type="button"
              className={styles.quickBtn}
              aria-label="DXF özetini kapat"
              onClick={() => setLastDxfImportSummary(null)}
            >
              ×
            </button>
          </div>

          {lastDxfImportSummary.insunitsWarning ? (
            <div
              data-testid="v2-dxf-insunits-warning"
              style={{
                color: activeTheme === "dark" ? "#fde68a" : "#92400e",
              }}
            >
              <strong>$INSUNITS Uyarısı:</strong> {lastDxfImportSummary.insunitsWarning}
            </div>
          ) : null}

          {lastDxfImportSummary.layer3Warning ? (
            <div
              data-testid="v2-dxf-layer3-warning"
              style={{
                display: "flex",
                alignItems: "center",
                flexWrap: "wrap",
                gap: 8,
                color: activeTheme === "dark" ? "#fca5a5" : "#991b1b",
              }}
            >
              <span>
                <strong>Katman-3 Uyarısı:</strong> {lastDxfImportSummary.layer3Warning}
              </span>
              <button
                type="button"
                className={styles.quickBtn}
                onClick={() => storeRef.current?.openModal({ kind: "tbdy-wizard", mode: "full" })}
              >
                TBDY 2018 Sihirbazını Aç
              </button>
            </div>
          ) : null}

          {lastDxfImportSummary.conflicts.length > 0 ? (
            <div
              data-testid="v2-dxf-conflicts-list"
              style={{
                display: "flex",
                flexDirection: "column",
                gap: 2,
                color: activeTheme === "dark" ? "#fdba74" : "#9a3412",
              }}
            >
              <strong>
                3-Yollu Çelişki Listesi ({lastDxfImportSummary.conflicts.length} · mühendis değerleri korundu):
              </strong>
              {lastDxfImportSummary.conflicts.slice(0, 5).map((conflict) => (
                <span key={`${conflict.entityId}-${conflict.field}`}>
                  • {conflict.message}
                </span>
              ))}
              {lastDxfImportSummary.conflicts.length > 5 ? (
                <span>
                  … ve {lastDxfImportSummary.conflicts.length - 5} ek çelişki daha.
                </span>
              ) : null}
            </div>
          ) : null}
        </div>
      ) : null}

      <div style={{ flex: "1 1 auto", minHeight: 0 }}>
        <HsyncadV2Workbench
          key={storeEpoch}
          store={storeRef.current}
          deficienciesByEntityId={deficienciesByEntityId}
          preAnalysisSummary={preAnalysisSummary}
          onRunPreAnalysis={handleRunPreAnalysis}
          onExportFormat={handleExportFormat}
          onDocumentChange={notifyDocumentChange}
          renderModalSlot={renderModalSlot}
        />
      </div>

      {generalSettingsOpen ? (
        <GeneralSettingsTreeModal
          theme={activeTheme}
          onOpenLinkedDialog={(dialogId) => {
            setGeneralSettingsOpen(false);
            if (dialogId.startsWith("rc-param-")) {
              const key = dialogId.slice("rc-param-".length) as RcParamCatalogKey;
              if (key in RC_PARAMS_15_CATALOG) {
                setSelectedRcParamKey(key);
                storeRef.current?.openModal({ kind: "rc-parameters-15" });
                return;
              }
            }
            if (dialogId === "rebar-pool-16") {
              storeRef.current?.openModal({ kind: "rebar-pool-16" });
              return;
            }
            if (dialogId === "materials-settings") {
              storeRef.current?.openModal({ kind: "office-profile" });
              return;
            }
            storeRef.current?.openModal({
              kind: "element-dialog",
              dialogId,
              entityIds: storeRef.current?.getUiState().selectedEntityIds ?? [],
            });
          }}
          onClose={() => setGeneralSettingsOpen(false)}
        />
      ) : null}
    </div>
  );
}
