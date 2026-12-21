import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import moduleApi from "node:module";
import test from "node:test";

import {
  computeDocumentHashes,
  createEmptyDocumentV2,
  isHsyncadDocumentV2Payload,
  migrateCadModelV1ToDocumentV2,
  parseHsyncadDocumentV2Json,
  recomputeDocumentHashesV2,
  serializeHsyncadDocumentV2Json,
  validateHsyncadDocumentV2,
  type HsyncadDocumentV2,
} from "../../../lib/hsyncad/document-v2";
import {
  createTbdyWizardState,
  extractTbdyWizardSelection,
  selectWizardOption,
  setMapParameters,
} from "../../../lib/hsyncad/tbdy-wizard";
import { createDemoModel } from "../../../lib/hsyncad/model";
import {
  compileDocumentToIde10,
  compileDocumentToIde11,
  DEFAULT_WEB_CLI_EXPORT_TIMESTAMP,
  exportDocumentBundleForDownload,
  verifyCompiledIdeBytes,
} from "../../../lib/hsyncad/authoring";
import { runFast3DPreAnalysis } from "../../../lib/hsyncad/pre-analysis";
import {
  computeRealTakeoff,
  runGeometryCheck15,
  runQaV2Audit,
} from "../../../lib/hsyncad/qa-and-takeoff";
import { GENERAL_SETTINGS_TREE_147 } from "../dialogs/specs/general-settings-tree";
import {
  RC_PARAMS_CORE_15_KEYS,
  RC_PARAMS_EXTRA_2_KEYS,
} from "../dialogs/specs/rc-params-15";
import { projectCtrlQTableRows } from "../dialogs/specs/ctrlq-tables-8";
import { HsyncadV2Store } from "./hsyncad-v2-store";

interface NodeLoadHookResult {
  readonly format: string;
  readonly shortCircuit?: boolean;
  readonly source: string;
}

interface NodeModuleWithRegisterHooks {
  registerHooks?: (hooks: {
    load: (
      url: string,
      context: Readonly<Record<string, unknown>>,
      nextLoad: (url: string, context: Readonly<Record<string, unknown>>) => NodeLoadHookResult,
    ) => NodeLoadHookResult;
  }) => void;
}

// Node `tsx --test` ortamında React `.module.css` importlarını güvenli boş harita olarak sarmala
const registerHooksFn = (moduleApi as unknown as NodeModuleWithRegisterHooks).registerHooks;
if (typeof registerHooksFn === "function") {
  registerHooksFn({
    load(url, context, nextLoad) {
      if (url.endsWith(".css")) {
        return {
          format: "module",
          shortCircuit: true,
          source: "export default {};",
        };
      }
      return nextLoad(url, context);
    },
  });
}

type IntegratedModule = typeof import("./hsyncad-v2-integrated");
let cachedIntegratedModule: IntegratedModule | null = null;

async function loadIntegrated(): Promise<IntegratedModule> {
  if (!cachedIntegratedModule) {
    cachedIntegratedModule = await import("./hsyncad-v2-integrated");
  }
  return cachedIntegratedModule;
}

function nodeSha256(bytes: Uint8Array): string {
  return crypto.createHash("sha256").update(bytes).digest("hex");
}

test("resolveV2ModalSpec: tüm 23 DialogSpec (15+2 RC param dahil) + tbdy-wizard + general-settings + ctrlq sıfır eksikle çözülür", async () => {
  const { ALL_V2_MODAL_KEYS, resolveV2ModalSpec } = await loadIntegrated();

  const requiredCoreKeys = [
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
    "ANALYSIS_SETTINGS_11",
    "MATERIALS",
    "tbdy-wizard",
    "tbdy-spectrum",
    "general-settings",
    "ctrlq",
  ] as const;

  for (const key of requiredCoreKeys) {
    const resolved = resolveV2ModalSpec(key);
    assert.ok(resolved !== null, `Modal anahtarı çözülemedi: ${key}`);
  }

  // ALL_V2_MODAL_KEYS kataloğundaki her anahtar çözülmelidir
  assert.ok(ALL_V2_MODAL_KEYS.length >= 40);
  for (const key of ALL_V2_MODAL_KEYS) {
    const resolved = resolveV2ModalSpec(key);
    assert.ok(resolved !== null, `ALL_V2_MODAL_KEYS içinde çözülemeyen anahtar: ${key}`);
  }

  // 15 çekirdek + 2 ek RC parametresi (toplam 17) birebir DialogEngine spec'ine çözülmelidir
  for (const rcKey of [...RC_PARAMS_CORE_15_KEYS, ...RC_PARAMS_EXTRA_2_KEYS]) {
    const resolved = resolveV2ModalSpec(`rc-param-${rcKey}`);
    assert.ok(resolved !== null, `RC param çözülemedi: rc-param-${rcKey}`);
    assert.equal(resolved.kind, "dialog-engine");
    assert.equal(resolved.spec.id, `rc-param-${rcKey}`);
  }

  // 147 düğümlü #1885 Genel Ayarlar ağacındaki tüm linkedDialogId değerleri 0 eksikle çözülmelidir
  const linkedIds = new Set(
    GENERAL_SETTINGS_TREE_147.map((n) => n.linkedDialogId).filter(
      (id): id is string => typeof id === "string" && id.length > 0,
    ),
  );
  assert.ok(linkedIds.size >= 15);
  for (const linkedId of linkedIds) {
    const resolved = resolveV2ModalSpec(linkedId);
    assert.ok(resolved !== null, `Genel Ayarlar #1885 linkedDialogId çözülemedi: ${linkedId}`);
  }

  // Özel modallar doğru modal türüne yönlenmelidir
  assert.equal(resolveV2ModalSpec("tbdy-wizard")?.kind, "tbdy-wizard");
  assert.equal(resolveV2ModalSpec("tbdy-spectrum")?.kind, "tbdy-wizard");
  assert.equal(resolveV2ModalSpec("general-settings")?.kind, "general-settings");
  assert.equal(resolveV2ModalSpec("ctrlq")?.kind, "ctrlq");

  // Negatif sınır: bilinmeyen anahtar null dönmelidir
  assert.equal(resolveV2ModalSpec("bilinmeyen-modal-anahtari"), null);
});

test("resolveActiveModalToTarget ve buildDialogRecordsForTarget: seçili eleman türlerine göre gerçek DialogSpec ve kayıt üretir", async () => {
  const {
    buildDialogRecordsForTarget,
    createSampleParityBuildingDoc,
    resolveActiveModalToTarget,
  } = await loadIntegrated();

  const doc = createSampleParityBuildingDoc();

  const colTarget = resolveActiveModalToTarget(
    { kind: "element-dialog", dialogId: "selected-properties", entityIds: [doc.graph.columns[0]!.id] },
    doc,
  );
  assert.ok(colTarget && colTarget.kind === "dialog-engine");
  assert.equal(colTarget.spec.id, "column-settings");
  const colRecords = buildDialogRecordsForTarget(colTarget, doc, [doc.graph.columns[0]!.id]);
  assert.equal(colRecords.length, 1);
  assert.equal(colRecords[0]!.name, doc.graph.columns[0]!.name);

  const beamTarget = resolveActiveModalToTarget(
    { kind: "element-dialog", dialogId: "selected-properties", entityIds: [doc.graph.beams[0]!.id] },
    doc,
  );
  assert.ok(beamTarget && beamTarget.kind === "dialog-engine");
  assert.equal(beamTarget.spec.id, "beam-11");

  const slabTarget = resolveActiveModalToTarget(
    { kind: "element-dialog", dialogId: "selected-properties", entityIds: [doc.graph.slabs[0]!.id] },
    doc,
  );
  assert.ok(slabTarget && slabTarget.kind === "dialog-engine");
  assert.equal(slabTarget.spec.id, "slab-settings");

  const storyTarget = resolveActiveModalToTarget({ kind: "story-settings" }, doc);
  assert.ok(storyTarget && storyTarget.kind === "dialog-engine");
  assert.equal(storyTarget.spec.id, "story-kg");

  const analysisTarget = resolveActiveModalToTarget({ kind: "analysis-settings" }, doc);
  assert.ok(analysisTarget && analysisTarget.kind === "dialog-engine");
  assert.equal(analysisTarget.spec.id, "analysis-settings-11");

  const ctrlQTarget = resolveActiveModalToTarget({ kind: "ctrl-q-rebar" }, doc);
  assert.ok(ctrlQTarget && ctrlQTarget.kind === "ctrlq");
});

test("Tam Entegrasyon Zinciri: HsyncadV2Store + PreAnalysis + GK15 + QA v2.0 + RealTakeoff + Ctrl+Q + Undo/Redo", async () => {
  const {
    createSampleParityBuildingDoc,
    mapPreAnalysisReportToShellAdapters,
  } = await loadIntegrated();

  const doc = createSampleParityBuildingDoc();
  const store = new HsyncadV2Store(doc, "dark");

  const initialHashes = computeDocumentHashes(store.getDocument());

  // 1. UI etkileşimleri belge hash'ini değiştirmez
  store.setActiveRibbonTab(8);
  store.setViewportMode("dual-2d-3d");
  store.setTheme("light");
  store.setSelection([doc.graph.columns[0]!.id]);
  assert.deepEqual(store.getHashes(), initialHashes);

  // 2. Canlı mühendislik denetimleri ve metraj
  const gk = runGeometryCheck15(store.getDocument());
  const qa = runQaV2Audit(store.getDocument());
  const takeoff = computeRealTakeoff(store.getDocument());

  assert.equal(gk.checkedRules, 15);
  assert.equal(gk.errorCount, 0);
  assert.equal(qa.gates.length, 6);
  assert.ok(takeoff.buildingTotal.concreteM3 > 0);
  assert.ok(takeoff.buildingTotal.formworkM2 > 0);
  assert.ok(takeoff.buildingTotal.rebarKg > 0);

  // 3. Hızlı 3B Ön Analiz -> ADR-055 haritası + PreAnalysisSummary + Ctrl+Q aktarımı
  const preReport = runFast3DPreAnalysis(store.getDocument());
  assert.equal(preReport.solveBlocked, false);
  assert.ok(preReport.elements.length > 0);

  const adapters = mapPreAnalysisReportToShellAdapters(preReport);
  assert.equal(adapters.preAnalysisSummary.status, "completed");
  assert.ok((adapters.preAnalysisSummary.fundamentalPeriodSec ?? 0) > 0);
  assert.equal(
    Object.keys(adapters.deficienciesByEntityId).length,
    preReport.elements.length,
  );
  assert.equal(
    Object.keys(adapters.ctrlQPreAnalysis.membersByEntityId).length,
    preReport.elements.length,
  );

  // Ctrl+Q kolon tablosu ön-analiz oranlarını doğrudan almalıdır
  const ctrlQCols = projectCtrlQTableRows(
    store.getDocument(),
    "column",
    adapters.ctrlQPreAnalysis,
  );
  assert.equal(ctrlQCols.length, doc.graph.columns.length);
  for (const row of ctrlQCols) {
    assert.ok(Number.isFinite(row.capacityRatio) && row.capacityRatio >= 0);
  }

  // 4. Belge komutu (DS kilidi) + Undo/Redo döngüsü
  const firstColId = doc.graph.columns[0]!.id;
  store.dispatchDocumentCommand({
    type: "UpdateRebarDS",
    targetKind: "column",
    entityId: firstColId,
    action: "manualEdit",
  });
  assert.equal(store.getDocument().graph.columns[0]!.rebarLockDS.mode, "locked");
  store.undo();
  assert.equal(store.getDocument().graph.columns[0]!.rebarLockDS.mode, "auto");
  store.redo();
  assert.equal(store.getDocument().graph.columns[0]!.rebarLockDS.mode, "locked");
});

test("Web↔CLI O10 Bit-Özdeşlik Kanıtı: .ide10 ve .ide11 tarayıcı köprüsü ile CLI derleyicisi birebir aynı SHA-256 ve verifyCompiledIdeBytes ok:true üretir", async () => {
  const {
    createSampleParityBuildingDoc,
    executeV2ExportFormat,
  } = await loadIntegrated();

  const doc: HsyncadDocumentV2 = createSampleParityBuildingDoc();
  const FIXED_TS = DEFAULT_WEB_CLI_EXPORT_TIMESTAMP;

  // A) Tarayıcı entegrasyon adaptörü (executeV2ExportFormat)
  const webIde10 = executeV2ExportFormat(doc, "ide10", {
    fixedTimestamp: FIXED_TS,
    strictLossless: true,
    triggerDownload: false,
  });
  const webIde11 = executeV2ExportFormat(doc, "ide11", {
    fixedTimestamp: FIXED_TS,
    strictLossless: true,
    triggerDownload: false,
  });
  const webHsyncad = executeV2ExportFormat(doc, "hsyncad", {
    fixedTimestamp: FIXED_TS,
    strictLossless: true,
    triggerDownload: false,
  });

  assert.equal(webIde10.result.ok, true, webIde10.result.messageTr);
  assert.equal(webIde11.result.ok, true, webIde11.result.messageTr);
  assert.equal(webHsyncad.result.ok, true, webHsyncad.result.messageTr);
  assert.ok(webIde10.primaryArtifact !== null);
  assert.ok(webIde11.primaryArtifact !== null);
  assert.ok(webHsyncad.primaryArtifact !== null);

  // B) Doğrudan CLI derleyicileri (`compileDocumentToIde10` / `compileDocumentToIde11`)
  const cliIde10 = compileDocumentToIde10(doc, {
    strictLossless: true,
    fixedTimestamp: FIXED_TS,
  });
  const cliIde11 = compileDocumentToIde11(doc, {
    strictLossless: true,
    fixedTimestamp: FIXED_TS,
  });

  assert.equal(cliIde10.ok, true);
  assert.equal(cliIde11.ok, true);
  assert.ok(cliIde10.bytes !== null);
  assert.ok(cliIde11.bytes !== null);

  // C) Bayt-birebir + SHA-256 özdeşlik (O10)
  const webSha10 = nodeSha256(webIde10.primaryArtifact.bytes);
  const cliSha10 = nodeSha256(cliIde10.bytes);
  assert.equal(webSha10, cliSha10);
  assert.equal(webIde10.primaryArtifact.sha256, cliSha10);
  assert.deepEqual(webIde10.primaryArtifact.bytes, cliIde10.bytes);

  const webSha11 = nodeSha256(webIde11.primaryArtifact.bytes);
  const cliSha11 = nodeSha256(cliIde11.bytes);
  assert.equal(webSha11, cliSha11);
  assert.equal(webIde11.primaryArtifact.sha256, cliSha11);
  assert.deepEqual(webIde11.primaryArtifact.bytes, cliIde11.bytes);

  // D) Bağımsız sınır doğrulayıcı (`verifyCompiledIdeBytes`) ok: true
  const verify10 = verifyCompiledIdeBytes(webIde10.primaryArtifact.bytes, {
    expectedFormat: "ide10",
  });
  const verify11 = verifyCompiledIdeBytes(webIde11.primaryArtifact.bytes, {
    expectedFormat: "ide11",
  });
  assert.equal(verify10.ok, true, JSON.stringify(verify10.issues));
  assert.equal(verify11.ok, true, JSON.stringify(verify11.issues));

  // E) Çift hedef (`both`) + O4 çapraz sürüm eşitliği ve deterministik manifest SHA-256
  const bundleBoth1 = exportDocumentBundleForDownload(doc, {
    target: "both",
    strictLossless: true,
    fixedTimestamp: FIXED_TS,
  });
  const bundleBoth2 = exportDocumentBundleForDownload(doc, {
    target: "both",
    strictLossless: true,
    fixedTimestamp: FIXED_TS,
  });
  assert.equal(bundleBoth1.ok, true);
  assert.equal(bundleBoth1.disclosure.crossVersionO4Summary.checked, true);
  assert.equal(bundleBoth1.disclosure.crossVersionO4Summary.ok, true);
  assert.equal(
    bundleBoth1.disclosure.o10DeterminismStamp.bundleManifestSha256,
    bundleBoth2.disclosure.o10DeterminismStamp.bundleManifestSha256,
  );
});

test("V1→V2 Strangler-Fig Göç Köprüsü: createDemoModel migrateCadModelV1ToDocumentV2 ile kayıpsız V2 kabuğuna taşınır", () => {
  const v1Model = createDemoModel();
  const migrated = migrateCadModelV1ToDocumentV2(v1Model);

  assert.equal(migrated.document.provenance.createdFrom, "v1_migration");
  assert.ok(migrated.document.graph.floors.length >= 1);
  assert.ok(migrated.document.graph.columns.length > 0);
  assert.ok(migrated.document.graph.beams.length > 0);

  const store = new HsyncadV2Store(migrated.document, "light");
  const takeoff = computeRealTakeoff(store.getDocument());
  assert.ok(takeoff.buildingTotal.concreteM3 > 0);

  // Boş C25/30 belge de hatasız açılabilmelidir
  const emptyDoc = createEmptyDocumentV2({ concreteGrade: "C25/30" });
  const emptyStore = new HsyncadV2Store(emptyDoc, "dark");
  assert.equal(emptyStore.getDocument().graph.floors.length, 1);
});

// ============================================================================
// F7-C1: Tüm Ayar/Diyalog Yollarının Tam CommandBus + Undo/Redo Kalıcılığı
// ============================================================================

test("F7-C1 (rcParam): 15+2 Betonarme Parametreleri CommandBus üzerinden kalıcı yazılır ve bit-özdeş Undo/Redo çalışır", async () => {
  const {
    buildDialogRecordsForTarget,
    commitIntegratedDialogPatch,
    createSampleParityBuildingDoc,
    resolveV2ModalSpec,
  } = await loadIntegrated();

  const store = new HsyncadV2Store(createSampleParityBuildingDoc(), "dark");
  const beforeJson = JSON.stringify(store.getDocument());
  const beforeHashes = store.getHashes();
  const rev0 = store.getDocument().revision;

  // 1. Kolon RC Parametreleri: paspayı 4 cm -> 5 cm, min pursantaj %1.0 -> %1.2
  const colRcTarget = resolveV2ModalSpec("rc-param-column");
  assert.ok(colRcTarget && colRcTarget.kind === "dialog-engine");

  const colCommit = commitIntegratedDialogPatch(store, colRcTarget, {
    coverM: 0.05,
    minRatioPct: 1.2,
    maxRatioPct: 3.5,
  });
  assert.equal(colCommit.ok, true);
  assert.equal(colCommit.committed, true);
  assert.equal(store.getDocument().revision, rev0 + 1);
  assert.equal(store.getUndoCount(), 1);
  assert.equal(store.getDocument().graph.rcParameters.dialogs.column.coverM.value, 0.05);
  assert.equal(store.getDocument().graph.rcParameters.dialogs.column.minRebarRatio.value, 0.012);
  assert.equal(store.getDocument().graph.rcParameters.dialogs.column.maxRebarRatio.value, 0.035);

  const hashesAfterCol = store.getHashes();
  assert.equal(hashesAfterCol.physicsHash, beforeHashes.physicsHash);
  assert.equal(hashesAfterCol.solveHash, beforeHashes.solveHash);
  assert.notEqual(hashesAfterCol.designHash, beforeHashes.designHash);
  assert.notEqual(hashesAfterCol.documentHash, beforeHashes.documentHash);

  // Diyalog yeniden açıldığında yeni değerler belgeden geri okunmalıdır
  const reloadedColRec = buildDialogRecordsForTarget(colRcTarget, store.getDocument())[0]!;
  assert.equal(reloadedColRec.coverM, 0.05);
  assert.equal(reloadedColRec.minRatioPct, 1.2);
  assert.equal(reloadedColRec.maxRatioPct, 3.5);

  const afterColJson = JSON.stringify(store.getDocument());

  // Undo -> bit-özdeş önceki belge
  store.undo();
  assert.equal(JSON.stringify(store.getDocument()), beforeJson);
  assert.deepEqual(store.getHashes(), beforeHashes);
  assert.equal(store.getDocument().revision, rev0);

  // Redo -> bit-özdeş yeni belge
  store.redo();
  assert.equal(JSON.stringify(store.getDocument()), afterColJson);
  assert.deepEqual(store.getHashes(), hashesAfterCol);
  assert.equal(store.getDocument().revision, rev0 + 1);

  // 2. Genel Betonarme (ek alanlar: maxBarLengthM, minBarClearSpacingM) + Kuyu Temel (+2 ek katalog)
  const genRcTarget = resolveV2ModalSpec("rc-param-general");
  assert.ok(genRcTarget && genRcTarget.kind === "dialog-engine");
  const beforeGenJson = JSON.stringify(store.getDocument());
  const hashesBeforeGen = store.getHashes();

  const genCommit = commitIntegratedDialogPatch(store, genRcTarget, {
    maxBarLengthM: 10.5,
    minBarClearSpacingM: 0.03,
  });
  assert.equal(genCommit.ok, true);
  assert.equal(genCommit.committed, true);
  assert.notEqual(store.getHashes().designHash, hashesBeforeGen.designHash);

  const reloadedGenRec = buildDialogRecordsForTarget(genRcTarget, store.getDocument())[0]!;
  assert.equal(reloadedGenRec.maxBarLengthM, 10.5);
  assert.equal(reloadedGenRec.minBarClearSpacingM, 0.03);

  const afterGenJson = JSON.stringify(store.getDocument());
  store.undo();
  assert.equal(JSON.stringify(store.getDocument()), beforeGenJson);
  store.redo();
  assert.equal(JSON.stringify(store.getDocument()), afterGenJson);

  const caissonTarget = resolveV2ModalSpec("rc-param-caissonFoundation");
  assert.ok(caissonTarget && caissonTarget.kind === "dialog-engine");
  const beforeCaissonJson = JSON.stringify(store.getDocument());
  const caissonCommit = commitIntegratedDialogPatch(store, caissonTarget, {
    coverM: 0.075,
    minCompressionRatioPct: 0.2,
  });
  assert.equal(caissonCommit.ok, true);
  assert.equal(caissonCommit.committed, true);
  const reloadedCaisson = buildDialogRecordsForTarget(caissonTarget, store.getDocument())[0]!;
  assert.equal(reloadedCaisson.coverM, 0.075);
  assert.equal(reloadedCaisson.minCompressionRatioPct, 0.2);
  store.undo();
  assert.equal(JSON.stringify(store.getDocument()), beforeCaissonJson);
});

test("F7-C1 (tbdy-wizard): TBDY 2018 Sihirbazı onApply CommandBus kalıcılığı, N5 stale ve bit-özdeş Undo/Redo", async () => {
  const {
    commitTbdyWizardSelectionToStore,
    createSampleParityBuildingDoc,
  } = await loadIntegrated();

  const store = new HsyncadV2Store(createSampleParityBuildingDoc(), "dark");
  // Önce geçerli analiz önbelleği kaydet (N5 stale geçişini doğrulamak için)
  store.dispatchDocumentCommand({
    type: "RecordAnalysisResult",
    modalFrequenciesHz: [2.1, 2.45],
    source: "hsyncad_preanalysis",
  });
  assert.equal(store.getDocument().graph.analysisCache.status, "valid");

  const beforeJson = JSON.stringify(store.getDocument());
  const beforeHashes = store.getHashes();
  const revBefore = store.getDocument().revision;

  let wiz = createTbdyWizardState({
    mode: "spectrum",
    initialAnalysisSettings: store.getDocument().graph.analysisSettings,
  });
  wiz = selectWizardOption(wiz, "DYHD", "1");
  wiz = selectWizardOption(wiz, "YZSS", "4");
  wiz = setMapParameters(wiz, {
    latitude: 41.0082,
    longitude: 28.9784,
    ss: 1.15,
    s1: 0.34,
  });
  const selection = extractTbdyWizardSelection(wiz);
  assert.equal(selection.completed, true);

  const res = commitTbdyWizardSelectionToStore(store, selection);
  assert.equal(res.ok, true);
  assert.equal(res.committed, true);
  assert.equal(store.getDocument().revision, revBefore + 1);
  assert.equal(store.getDocument().graph.analysisSettings.tabs.tbdySeismic.soilClass.value, "ZD");
  assert.equal(store.getDocument().graph.analysisSettings.tabs.foundationSoil.soilClass.value, "ZD");
  assert.equal(store.getDocument().graph.analysisSettings.tabs.tbdySeismic.ss.value, 1.15);
  assert.equal(store.getDocument().graph.analysisCache.status, "stale");

  const afterHashes = store.getHashes();
  assert.notEqual(afterHashes.physicsHash, beforeHashes.physicsHash);
  assert.notEqual(afterHashes.solveHash, beforeHashes.solveHash);
  assert.notEqual(afterHashes.designHash, beforeHashes.designHash);
  assert.notEqual(afterHashes.documentHash, beforeHashes.documentHash);

  const afterJson = JSON.stringify(store.getDocument());

  // Undo -> bit-özdeş önceki belge (analysisCache.status === "valid" geri gelir)
  store.undo();
  assert.equal(JSON.stringify(store.getDocument()), beforeJson);
  assert.deepEqual(store.getHashes(), beforeHashes);
  assert.equal(store.getDocument().graph.analysisCache.status, "valid");

  // Redo -> bit-özdeş yeni belge (analysisCache.status === "stale" geri gelir)
  store.redo();
  assert.equal(JSON.stringify(store.getDocument()), afterJson);
  assert.deepEqual(store.getHashes(), afterHashes);
  assert.equal(store.getDocument().graph.analysisCache.status, "stale");
});

test("F7-C1 (rebarPool ADR-057): 16 sekmeli donatı havuzu resetStore yerine CommandBus ile kalıcı yazılır ve Undo/Redo korunur", async () => {
  const {
    commitIntegratedDialogPatch,
    createSampleParityBuildingDoc,
    resolveV2ModalSpec,
  } = await loadIntegrated();

  const store = new HsyncadV2Store(createSampleParityBuildingDoc(), "dark");
  const beforeJson = JSON.stringify(store.getDocument());
  const beforeHashes = store.getHashes();
  const revBefore = store.getDocument().revision;

  const rebarTarget = resolveV2ModalSpec("REBAR_POOL_16");
  assert.ok(rebarTarget && rebarTarget.kind === "dialog-engine");

  const res = commitIntegratedDialogPatch(store, rebarTarget, {
    applyAdr057Preset: true,
    kolon__preferredStirrupDiaMm: "10",
  });
  assert.equal(res.ok, true);
  assert.equal(res.committed, true);
  assert.equal(store.getDocument().revision, revBefore + 1);
  // resetStoreWithDocument kullanılsaydı undoCount 0 olurdu!
  assert.equal(store.getUndoCount(), 1);
  assert.deepEqual(store.getDocument().graph.rebarPool.tabs.column.allowedDiametersMm.value, [8, 10, 14]);
  assert.equal(store.getDocument().graph.rebarPool.tabs.column.preferredStirrupDiaMm.value, 10);
  assert.deepEqual(store.getDocument().graph.rebarPool.tabs.beam.allowedDiametersMm.value, [8, 10, 14]);

  const afterHashes = store.getHashes();
  assert.equal(afterHashes.physicsHash, beforeHashes.physicsHash);
  assert.equal(afterHashes.solveHash, beforeHashes.solveHash);
  assert.notEqual(afterHashes.designHash, beforeHashes.designHash);
  assert.notEqual(afterHashes.documentHash, beforeHashes.documentHash);

  const afterJson = JSON.stringify(store.getDocument());

  store.undo();
  assert.equal(JSON.stringify(store.getDocument()), beforeJson);
  assert.deepEqual(store.getHashes(), beforeHashes);
  assert.deepEqual(store.getDocument().graph.rebarPool.tabs.column.allowedDiametersMm.value, [14, 16, 18, 20]);

  store.redo();
  assert.equal(JSON.stringify(store.getDocument()), afterJson);
  assert.deepEqual(store.getHashes(), afterHashes);
  assert.deepEqual(store.getDocument().graph.rebarPool.tabs.column.allowedDiametersMm.value, [8, 10, 14]);
});

test("F7-C1 (materials): C25/30->C30/37 + B500C + XC3 atomik CommandBus, N5 stale, bozuk şablon reddi ve bit-özdeş Undo/Redo", async () => {
  const {
    commitIntegratedDialogPatch,
    createSampleParityBuildingDoc,
    resolveV2ModalSpec,
  } = await loadIntegrated();

  const store = new HsyncadV2Store(createSampleParityBuildingDoc(), "dark");
  store.dispatchDocumentCommand({
    type: "RecordAnalysisResult",
    modalFrequenciesHz: [2.0, 2.3],
    source: "hsyncad_preanalysis",
  });
  assert.equal(store.getDocument().graph.analysisCache.status, "valid");

  const matTarget = resolveV2ModalSpec("MATERIALS");
  assert.ok(matTarget && matTarget.kind === "dialog-engine");

  const beforeJson = JSON.stringify(store.getDocument());
  const beforeHashes = store.getHashes();
  const revBefore = store.getDocument().revision;

  // Negatif sınır 1: Bozuk "C25 B420C TEST" şablonu reddedilir, belge 0 değişim
  const badTemplate = commitIntegratedDialogPatch(store, matTarget, {
    materialName: "C25 B420C TEST",
    unitWeightTfM3: 2.7,
  });
  assert.equal(badTemplate.ok, false);
  assert.equal(badTemplate.committed, false);
  assert.equal(store.getDocument().revision, revBefore);
  assert.equal(JSON.stringify(store.getDocument()), beforeJson);

  // Geçerli atomik güncelleme: C25/30 -> C30/37 + B500C + XC3
  const okRes = commitIntegratedDialogPatch(store, matTarget, {
    concreteGrade: "C30/37",
    rebarGrade: "B500C",
    exposureClass: "XC3",
  });
  assert.equal(okRes.ok, true);
  assert.equal(okRes.committed, true);
  assert.equal(store.getDocument().revision, revBefore + 1);

  const concreteMats = store.getDocument().graph.materials.filter((m) => m.kind === "concrete");
  const steelMats = store.getDocument().graph.materials.filter((m) => m.kind === "steel");
  assert.equal(concreteMats.length, 1);
  assert.equal(concreteMats[0]!.concreteGrade, "C30/37");
  assert.equal(steelMats[0]!.rebarGrade, "B500C");
  assert.equal(store.getDocument().graph.rcParameters.dialogs.coverExposure.exposureClass.value, "XC3");
  assert.equal(store.getDocument().graph.analysisCache.status, "stale");

  const afterHashes = store.getHashes();
  assert.notEqual(afterHashes.physicsHash, beforeHashes.physicsHash);
  assert.notEqual(afterHashes.designHash, beforeHashes.designHash);
  assert.notEqual(afterHashes.documentHash, beforeHashes.documentHash);

  const afterJson = JSON.stringify(store.getDocument());

  // Tek atomik Undo tüm üç değişikliği bit-özdeş geri alır
  store.undo();
  assert.equal(JSON.stringify(store.getDocument()), beforeJson);
  assert.deepEqual(store.getHashes(), beforeHashes);
  assert.equal(store.getDocument().graph.analysisCache.status, "valid");

  // Tek atomik Redo bit-özdeş geri getirir
  store.redo();
  assert.equal(JSON.stringify(store.getDocument()), afterJson);
  assert.deepEqual(store.getHashes(), afterHashes);
  assert.equal(store.getDocument().graph.analysisCache.status, "stale");
});

test("F7-C1 (analysisSettings): 11 sekmeli Analiz Ayarları tam alan yaması, N5 stale ve bit-özdeş Undo/Redo", async () => {
  const {
    commitIntegratedDialogPatch,
    createSampleParityBuildingDoc,
    resolveV2ModalSpec,
  } = await loadIntegrated();

  const store = new HsyncadV2Store(createSampleParityBuildingDoc(), "dark");
  store.dispatchDocumentCommand({
    type: "RecordAnalysisResult",
    modalFrequenciesHz: [1.9, 2.2],
    source: "hsyncad_preanalysis",
  });

  const analysisTarget = resolveV2ModalSpec("ANALYSIS_SETTINGS_11");
  assert.ok(analysisTarget && analysisTarget.kind === "dialog-engine");

  const beforeJson = JSON.stringify(store.getDocument());
  const beforeHashes = store.getHashes();
  const revBefore = store.getDocument().revision;

  const res = commitIntegratedDialogPatch(store, analysisTarget, {
    diaphragmMode: "rigid",
    soilBehavior: "cohesive",
    bearingCriterion: "average",
    soilIncludeEarthquake: false,
    ts498LiveLoadReduction: false,
    accidentalEccentricityRatio: 0.08,
    slabMeshSizeM: 0.25,
    modalModeCount: 24,
  });
  assert.equal(res.ok, true);
  assert.equal(res.committed, true);
  assert.equal(store.getDocument().revision, revBefore + 1);

  const tabs = store.getDocument().graph.analysisSettings.tabs;
  assert.equal(tabs.diaphragm.mode.value, "rigid");
  assert.equal(tabs.general.solverMode.value, "rigid3D");
  assert.equal(tabs.foundationSoil.soilBehavior.value, "cohesive");
  assert.equal(tabs.foundationSoil.bearingCriterion.value, "average");
  assert.equal(tabs.foundationSoil.includeEarthquake.value, false);
  assert.equal(tabs.loadSafety.ts498LiveLoadReduction.value, false);
  assert.equal(tabs.loadSafety.accidentalEccentricityRatio.value, 0.08);
  assert.equal(tabs.finiteElementMesh.slabMeshSizeM.value, 0.25);
  assert.equal(tabs.modalRitz.modeCount.value, 24);
  assert.equal(store.getDocument().graph.analysisCache.status, "stale");

  const afterHashes = store.getHashes();
  assert.notEqual(afterHashes.physicsHash, beforeHashes.physicsHash);
  assert.notEqual(afterHashes.solveHash, beforeHashes.solveHash);
  assert.notEqual(afterHashes.documentHash, beforeHashes.documentHash);

  const afterJson = JSON.stringify(store.getDocument());

  store.undo();
  assert.equal(JSON.stringify(store.getDocument()), beforeJson);
  assert.deepEqual(store.getHashes(), beforeHashes);
  assert.equal(store.getDocument().graph.analysisCache.status, "valid");

  store.redo();
  assert.equal(JSON.stringify(store.getDocument()), afterJson);
  assert.deepEqual(store.getHashes(), afterHashes);
  assert.equal(store.getDocument().graph.analysisCache.status, "stale");
});

test("F7-C1 (ctrlq DS kilidi): Ctrl+Q DS kilidi auto->locked->review->locked->auto tam döngü ve bit-özdeş Undo/Redo", async () => {
  const {
    commitCtrlQToggleLockDS,
    createSampleParityBuildingDoc,
  } = await loadIntegrated();

  const store = new HsyncadV2Store(createSampleParityBuildingDoc(), "dark");
  const initialRows = projectCtrlQTableRows(store.getDocument(), "column");
  assert.ok(initialRows.length > 0);
  const targetRow0 = initialRows[0]!;
  assert.equal(targetRow0.dsMode, "auto");

  const beforeJson = JSON.stringify(store.getDocument());
  const beforeHashes = store.getHashes();
  const rev0 = store.getDocument().revision;

  // 1. auto -> locked
  const lockRes = commitCtrlQToggleLockDS(store, targetRow0);
  assert.equal(lockRes.ok, true);
  assert.equal(lockRes.nextMode, "locked");
  assert.equal(store.getDocument().revision, rev0 + 1);
  assert.equal(store.getHashes().physicsHash, beforeHashes.physicsHash);
  assert.notEqual(store.getHashes().designHash, beforeHashes.designHash);
  assert.notEqual(store.getHashes().documentHash, beforeHashes.documentHash);

  const lockedJson = JSON.stringify(store.getDocument());

  // Undo -> auto (bit-özdeş)
  store.undo();
  assert.equal(JSON.stringify(store.getDocument()), beforeJson);
  assert.deepEqual(store.getHashes(), beforeHashes);

  // Redo -> locked (bit-özdeş)
  store.redo();
  assert.equal(JSON.stringify(store.getDocument()), lockedJson);

  // 2. Geometri değişimi -> locked -> review; ardından Ctrl+Q onayı review -> locked -> auto
  store.dispatchDocumentCommand({
    type: "ResizeWithLockedFace",
    targetKind: "column",
    entityId: targetRow0.entityId,
    nextBM: 0.5,
    nextHM: 0.5,
  });
  const reviewRow = projectCtrlQTableRows(store.getDocument(), "column").find(
    (r) => r.entityId === targetRow0.entityId,
  )!;
  assert.equal(reviewRow.dsMode, "review");

  const reviewedJsonBefore = JSON.stringify(store.getDocument());
  const confirmReview = commitCtrlQToggleLockDS(store, reviewRow);
  assert.equal(confirmReview.nextMode, "locked");
  const reviewedJsonAfter = JSON.stringify(store.getDocument());

  store.undo();
  assert.equal(JSON.stringify(store.getDocument()), reviewedJsonBefore);
  store.redo();
  assert.equal(JSON.stringify(store.getDocument()), reviewedJsonAfter);

  const lockedRow2 = projectCtrlQTableRows(store.getDocument(), "column").find(
    (r) => r.entityId === targetRow0.entityId,
  )!;
  const unlockRes = commitCtrlQToggleLockDS(store, lockedRow2);
  assert.equal(unlockRes.nextMode, "auto");
});

test("DWG/DXF İçe Aktarım Adaptör Yuvası: şerit/komut satırı tetikleyici UI-izole çalışır ve onImportDxf adaptörüne aktarır", async () => {
  const {
    createSampleParityBuildingDoc,
    dispatchDxfImportSelection,
  } = await loadIntegrated();

  const store = new HsyncadV2Store(createSampleParityBuildingDoc(), "dark");
  const hashesBefore = store.getHashes();
  const revBefore = store.getDocument().revision;

  assert.equal(store.getUiState().dxfImportRequestSeq, 0);
  store.runAction("action:dwg-ingest");
  assert.equal(store.getUiState().dxfImportRequestSeq, 1);

  const cmdEntry = store.executeCommandLine("dxf");
  assert.equal(cmdEntry.status, "ok");
  assert.equal(cmdEntry.resolvedAction, "action:dwg-ingest");
  assert.equal(store.getUiState().dxfImportRequestSeq, 2);

  // UI tetiklemesi belgeye ve hash'lere ASLA dokunmaz
  assert.deepEqual(store.getHashes(), hashesBefore);
  assert.equal(store.getDocument().revision, revBefore);

  // Adaptör bağlantısı: geçerli DXF içeriği onImportDxf'e birebir iletilir
  const received: Array<{ dxfText: string; fileName: string }> = [];
  const sampleDxf = "0\nSECTION\n2\nENTITIES\n0\nENDSEC\n0\nEOF\n";
  const ok = dispatchDxfImportSelection(
    sampleDxf,
    "kat-plani.dxf",
    (dxfText, fileName) => {
      received.push({ dxfText, fileName });
    },
    store,
  );
  assert.equal(ok.ok, true);
  assert.equal(received.length, 1);
  assert.equal(received[0]!.fileName, "kat-plani.dxf");
  assert.equal(received[0]!.dxfText, sampleDxf);

  // Negatif sınır: boş DXF içeriği reddedilir
  const emptyRes = dispatchDxfImportSelection("   ", "bos.dxf", () => {
    throw new Error("Boş DXF için callback çağrılmamalıydı.");
  }, store);
  assert.equal(emptyRes.ok, false);

  // Adaptör bağlı değilken güvenli Türkçe bilgi döner
  const unboundRes = dispatchDxfImportSelection(sampleDxf, "kat-plani.dxf", undefined, store);
  assert.equal(unboundRes.ok, false);
  assert.match(unboundRes.messageTr, /adaptör|bağlı değil/i);
});

// ============================================================================
// T-F7.2A: DWG/DXF Motoru -> HsyncadV2IntegratedWorkbench E2E 3-Yollu Birleştirme & N3
// ============================================================================

interface E2eSyntheticDxfOptions {
  readonly insunits?: number | null;
  readonly unitMultiplier?: number;
  readonly axisCX?: number;
  readonly colB2SizeM?: { readonly b: number; readonly h: number };
  readonly splitAndReverseBottomLeftBeam?: boolean;
  readonly extraColumnAt?: {
    readonly x: number;
    readonly y: number;
    readonly b: number;
    readonly h: number;
    readonly handle: string;
  };
}

function buildE2eArchitecturalDxf(opts: E2eSyntheticDxfOptions = {}): string {
  const insunits = opts.insunits === undefined ? 5 : opts.insunits;
  const k = opts.unitMultiplier ?? (insunits === 4 ? 1000 : insunits === 6 ? 1 : 100);
  const sc = (meters: number): number => Number((meters * k).toFixed(6));

  const xA = 0;
  const xB = 5.0;
  const xC = opts.axisCX ?? 10.0;
  const y1 = 0;
  const y2 = 4.0;
  const y3 = 8.0;
  const colB2 = opts.colB2SizeM ?? { b: 0.4, h: 0.4 };

  const lines: string[] = [];
  const push = (code: number, value: string | number): void => {
    lines.push(String(code), String(value));
  };

  let handleSeq = 200;
  const nextHandle = (custom?: string): string => {
    if (custom) return custom;
    handleSeq += 1;
    return `E${handleSeq.toString(16).toUpperCase()}`;
  };

  const addLine = (
    layer: string,
    x1m: number,
    y1m: number,
    x2m: number,
    y2m: number,
    handle?: string,
  ): void => {
    push(0, "LINE");
    push(5, nextHandle(handle));
    push(8, layer);
    push(10, sc(x1m));
    push(20, sc(y1m));
    push(11, sc(x2m));
    push(21, sc(y2m));
  };

  const addRect = (
    layer: string,
    cx: number,
    cy: number,
    w: number,
    h: number,
    handle?: string,
  ): void => {
    const hw = w / 2;
    const hh = h / 2;
    const pts = [
      { x: cx - hw, y: cy - hh },
      { x: cx + hw, y: cy - hh },
      { x: cx + hw, y: cy + hh },
      { x: cx - hw, y: cy + hh },
    ];
    push(0, "LWPOLYLINE");
    push(5, nextHandle(handle));
    push(8, layer);
    push(90, pts.length);
    push(70, 1);
    for (const pt of pts) {
      push(10, sc(pt.x));
      push(20, sc(pt.y));
    }
  };

  const addText = (layer: string, xm: number, ym: number, text: string): void => {
    push(0, "TEXT");
    push(5, nextHandle());
    push(8, layer);
    push(10, sc(xm));
    push(20, sc(ym));
    push(40, sc(0.25));
    push(1, text);
  };

  // HEADER
  push(0, "SECTION");
  push(2, "HEADER");
  push(9, "$ACADVER");
  push(1, "AC1027");
  push(9, "$MEASUREMENT");
  push(70, 1);
  if (insunits !== null) {
    push(9, "$INSUNITS");
    push(70, insunits);
  }
  push(0, "ENDSEC");

  // TABLES -> LAYER
  push(0, "SECTION");
  push(2, "TABLES");
  push(0, "TABLE");
  push(2, "LAYER");
  for (const layerName of ["AKS", "KOLON", "PERDE", "KIRIS", "DIS_DUVAR", "SAFT"]) {
    push(0, "LAYER");
    push(2, layerName);
    push(70, 0);
    push(62, 7);
  }
  push(0, "ENDTAB");
  push(0, "ENDSEC");

  // ENTITIES
  push(0, "SECTION");
  push(2, "ENTITIES");

  for (const ax of [
    { label: "A", x: xA },
    { label: "B", x: xB },
    { label: "C", x: xC },
  ]) {
    addLine("AKS", ax.x, -1.0, ax.x, y3 + 1.0);
    addText("AKS", ax.x, y3 + 1.4, ax.label);
  }
  for (const ax of [
    { label: "1", y: y1 },
    { label: "2", y: y2 },
    { label: "3", y: y3 },
  ]) {
    addLine("AKS", -1.0, ax.y, xC + 1.0, ax.y);
    addText("AKS", -1.4, ax.y, ax.label);
  }

  // Kolonlar (A1..C3)
  addRect("KOLON", xA + 0.05, y1 + 0.05, 0.4, 0.4, "COL_A1");
  addRect("KOLON", xB, y1, 0.4, 0.5, "COL_B1");
  addRect("KOLON", xC, y1, 0.4, 0.4, "COL_C1");
  addRect("KOLON", xA, y2, 0.4, 0.4, "COL_A2");
  addRect("KOLON", xB, y2, colB2.b, colB2.h, "COL_B2");
  addRect("KOLON", xC, y2, 0.4, 0.4, "COL_C2");
  addRect("KOLON", xA, y3, 0.4, 0.4, "COL_A3");
  addRect("KOLON", xB, y3, 0.4, 0.4, "COL_B3");
  addRect("KOLON", xC, y3, 0.4, 0.4, "COL_C3");

  if (opts.extraColumnAt) {
    addRect(
      "KOLON",
      opts.extraColumnAt.x,
      opts.extraColumnAt.y,
      opts.extraColumnAt.b,
      opts.extraColumnAt.h,
      opts.extraColumnAt.handle,
    );
  }

  // Perde: B3-C3
  addRect("PERDE", (xB + xC) / 2, y3, xC - xB, 0.25, "WALL_B3_C3");

  // Kirişler: A1-B1 (revB'de N3 bölünmüş + ters) + saplama kirişi
  if (opts.splitAndReverseBottomLeftBeam) {
    addLine("KIRIS", xA, y1, 2.5, y1, "BM_A1_MID");
    addLine("KIRIS", xB, y1, 2.5, y1, "BM_B1_MID_REV");
  } else {
    addLine("KIRIS", xA, y1, xB, y1, "BM_A1_B1");
  }
  addLine("KIRIS", 2.5, y1, 2.5, y2, "BM_SEC_1");

  // Dış duvar 10580 çizgileri
  addLine("DIS_DUVAR", xA, y1, xC, y1);
  addLine("DIS_DUVAR", xA, y1, xA, y3);
  addLine("DIS_DUVAR", xC, y1, xC, y3);
  addLine("DIS_DUVAR", xA, y3, xB, y3);

  // Tip-13 şaft boşluğu
  addRect("SAFT", xB + 2.5, y1 + 2.0, 1.0, 1.0, "SHAFT_1");

  push(0, "ENDSEC");
  push(0, "EOF");
  return `${lines.join("\n")}\n`;
}

const E2E_SITE_DATA_LAYER3 = {
  ss: 0.712,
  s1: 0.198,
  soilClass: "ZC" as const,
  qtKnM2: 245.16625,
  koKnM3: 19613.3,
  exposureClass: "XC2",
};

test("T-F7.2A (Test A — E2E 3-Yollu Birleştirme + Web↔CLI .ide11/.ide10): DXF ilk import -> mühendis kiriş kesiti/DS kilidi -> B_dwg 3-yollu birleştirme -> Web↔CLI export", async () => {
  const {
    applyDxfImportToStore,
    commitCtrlQToggleLockDS,
    executeV2ExportFormat,
  } = await loadIntegrated();

  const initialStore = new HsyncadV2Store(createEmptyDocumentV2(), "dark");
  const dxfA = buildE2eArchitecturalDxf({
    insunits: 5,
    axisCX: 10.0,
    colB2SizeM: { b: 0.4, h: 0.4 },
    splitAndReverseBottomLeftBeam: false,
  });

  // 1) İlk DXF importu (`buildDraftDocumentFromDxf`) -> DwgImportSnapshot kaydı
  const importA = applyDxfImportToStore(initialStore, null, dxfA, "mimari-revA.dxf", {
    documentId: "doc-tf72a-e2e",
    projectName: "TF72A Mimari E2E",
    revisionTag: "rev-A",
    siteData: E2E_SITE_DATA_LAYER3,
  });

  assert.equal(importA.ok, true, importA.messageTr);
  assert.equal(importA.mode, "initial-draft");
  assert.ok(importA.nextSnapshot !== null);
  assert.ok(importA.summary !== null);
  assert.ok(importA.added > 0);
  assert.equal(importA.updated, 0);
  assert.equal(importA.conflicts.length, 0);
  assert.equal(importA.layer3MissingFields.length, 0);

  const workStore = importA.store;

  // 2) Mühendis düzenlemeleri:
  //    a) A1-B1 kirişini 25x50 -> 30x60 cm büyüt + Ctrl+Q üzerinden DS kilidi koy
  //    b) B2 kolonunu 40x40 -> 50x60 cm büyüt (rev-B'de mimar 45x45 yapacağı için açık çelişki!)
  const a1b1Beam = workStore
    .getDocument()
    .graph.beams.find(
      (b) =>
        Math.abs(Math.min(b.start.x, b.end.x) - 0) < 0.1 &&
        Math.abs(Math.max(b.start.x, b.end.x) - 5.0) < 0.1 &&
        Math.abs(b.start.y - 0) < 0.1 &&
        Math.abs(b.end.y - 0) < 0.1,
    );
  assert.ok(a1b1Beam, "A1-B1 kirişi ilk DXF importunda oluşturulmalıdır.");

  const b2Col = workStore
    .getDocument()
    .graph.columns.find((c) => Math.abs(c.position.x - 5.0) < 0.1 && Math.abs(c.position.y - 4.0) < 0.1);
  assert.ok(b2Col, "B2 kolonu ilk DXF importunda oluşturulmalıdır.");

  workStore.dispatchDocumentCommand({
    type: "ApplyMixedPatch",
    targetKind: "beam",
    targetIds: [a1b1Beam.id],
    patch: { bM: 0.3, hM: 0.6 },
  });
  const beamCtrlQRow = projectCtrlQTableRows(workStore.getDocument(), "beam").find(
    (r) => r.entityId === a1b1Beam.id,
  );
  assert.ok(beamCtrlQRow, "A1-B1 kirişi Ctrl+Q tablosunda görünmelidir.");
  const dsRes = commitCtrlQToggleLockDS(workStore, beamCtrlQRow);
  assert.equal(dsRes.ok, true);
  assert.equal(dsRes.nextMode, "locked");

  workStore.dispatchDocumentCommand({
    type: "ApplyMixedPatch",
    targetKind: "column",
    targetIds: [b2Col.id],
    patch: { bM: 0.5, hM: 0.6 },
  });

  const beforeMergeJson = JSON.stringify(workStore.getDocument());

  // 3) Revizyon B_dwg 3-yollu birleştirme:
  //    - C aksı 10.0 -> 10.50 m (temiz güncelleme)
  //    - Yeni kolon (2.5, 6.0) (temiz ekleme)
  //    - A1-B1 kirişi bölünmüş + ters (mühendisin 30x60 + DS kilidi korunur, bölünmez)
  //    - B2 kolonu mimar 45x45 (mühendis 50x60 korunur + açık kept-engineer çelişki!)
  const dxfB = buildE2eArchitecturalDxf({
    insunits: 5,
    axisCX: 10.5,
    colB2SizeM: { b: 0.45, h: 0.45 },
    splitAndReverseBottomLeftBeam: true,
    extraColumnAt: { x: 2.5, y: 6.0, b: 0.35, h: 0.35, handle: "COL_NEW_B" },
  });

  const mergeB = applyDxfImportToStore(
    workStore,
    importA.nextSnapshot,
    dxfB,
    "mimari-revB.dxf",
    { revisionTag: "rev-B" },
  );

  assert.equal(mergeB.ok, true, mergeB.messageTr);
  assert.equal(mergeB.mode, "three-way-merge");
  assert.equal(mergeB.store, workStore, "3-yollu birleştirme mevcut store üzerinde çalışmalıdır.");
  assert.equal(mergeB.idempotentNoOp, false);
  assert.ok(mergeB.added > 0, "Revizyon B yeni kolonu eklemiş olmalıdır.");
  assert.ok(mergeB.updated > 0, "Revizyon B kaydırılan C aksını güncellemiş olmalıdır.");
  assert.ok(mergeB.summary !== null);
  assert.equal(mergeB.summary.added, mergeB.added);
  assert.equal(mergeB.summary.updated, mergeB.updated);
  assert.equal(mergeB.summary.conflicts.length, mergeB.conflicts.length);

  // Mühendis kiriş kesiti (30x60) ve DS kilidi (locked) %100 korunur
  const beamAfter = workStore.getDocument().graph.beams.find((b) => b.id === a1b1Beam.id);
  assert.ok(beamAfter);
  assert.equal(beamAfter.bM, 0.3);
  assert.equal(beamAfter.hM, 0.6);
  assert.equal(beamAfter.rebarLockDS.mode, "locked");

  // B2 kolonu mühendis ölçüsü (50x60) korunur + açık ThreeWayMergeConflict[] listesi bildirilir
  const b2After = workStore.getDocument().graph.columns.find((c) => c.id === b2Col.id);
  assert.ok(b2After);
  assert.equal(b2After.bM, 0.5);
  assert.equal(b2After.hM, 0.6);
  assert.ok(
    mergeB.conflicts.some(
      (c) =>
        c.entityId === b2Col.id &&
        c.resolution === "kept-engineer" &&
        (c.field === "bM" || c.field === "hM"),
    ),
    "B2 kolonu için açık kept-engineer çelişkisi üretilmelidir.",
  );

  // C aksı 10.50 m'ye güncellenmiş olmalı
  const axisC = workStore.getDocument().graph.axes.find((a) => a.name === "C");
  assert.ok(axisC && Math.abs(axisC.start.x - 10.5) < 1e-3);

  // 3-yollu birleştirme CommandBus Undo/Redo ile geri alınıp yinelenebilir
  const afterMergeJson = JSON.stringify(workStore.getDocument());
  workStore.undo();
  assert.equal(JSON.stringify(workStore.getDocument()), beforeMergeJson);
  workStore.redo();
  assert.equal(JSON.stringify(workStore.getDocument()), afterMergeJson);

  // 4) Dürüst kapı (KARAR-D03) + Web↔CLI .ide11 & .ide10 O10 bit-özdeş dışa aktarım doğrulaması:
  //    a) DS kilidi aktifken kayıpsız .hsyncad geçer, strictLossless .ide11 dürüst kapıyla durur
  const FIXED_TS = DEFAULT_WEB_CLI_EXPORT_TIMESTAMP;
  const webHsyncad = executeV2ExportFormat(workStore.getDocument(), "hsyncad", {
    fixedTimestamp: FIXED_TS,
    strictLossless: true,
    triggerDownload: false,
  });
  assert.equal(webHsyncad.result.ok, true, webHsyncad.result.messageTr);
  const blockedStrictWithDs = executeV2ExportFormat(workStore.getDocument(), "ide11", {
    fixedTimestamp: FIXED_TS,
    strictLossless: true,
    triggerDownload: false,
  });
  assert.equal(blockedStrictWithDs.result.ok, false);
  assert.match(blockedStrictWithDs.result.messageTr, /UNVERIFIED_DS_MANUAL_REBAR_WRITER/);

  //    b) Ctrl+Q üzerinden DS kilidi serbest bırakılıp (`locked -> auto`) strictLossless Web↔CLI .ide11/.ide10 ihracatı
  const lockedBeamRow = projectCtrlQTableRows(workStore.getDocument(), "beam").find(
    (r) => r.entityId === a1b1Beam.id,
  );
  assert.ok(lockedBeamRow && lockedBeamRow.dsMode === "locked");
  const unlockDsRes = commitCtrlQToggleLockDS(workStore, lockedBeamRow);
  assert.equal(unlockDsRes.ok, true);
  assert.equal(unlockDsRes.nextMode, "auto");

  const mergedDoc = workStore.getDocument();
  const webIde11 = executeV2ExportFormat(mergedDoc, "ide11", {
    fixedTimestamp: FIXED_TS,
    strictLossless: true,
    triggerDownload: false,
  });
  const webIde10 = executeV2ExportFormat(mergedDoc, "ide10", {
    fixedTimestamp: FIXED_TS,
    strictLossless: true,
    triggerDownload: false,
  });

  assert.equal(webIde11.result.ok, true, webIde11.result.messageTr);
  assert.equal(webIde10.result.ok, true, webIde10.result.messageTr);
  assert.ok(webIde11.primaryArtifact !== null);
  assert.ok(webIde10.primaryArtifact !== null);

  const cliIde11 = compileDocumentToIde11(mergedDoc, {
    strictLossless: true,
    fixedTimestamp: FIXED_TS,
  });
  const cliIde10 = compileDocumentToIde10(mergedDoc, {
    strictLossless: true,
    fixedTimestamp: FIXED_TS,
  });
  assert.equal(cliIde11.ok, true);
  assert.equal(cliIde10.ok, true);
  assert.ok(cliIde11.bytes !== null);
  assert.ok(cliIde10.bytes !== null);

  assert.equal(nodeSha256(webIde11.primaryArtifact.bytes), nodeSha256(cliIde11.bytes));
  assert.equal(nodeSha256(webIde10.primaryArtifact.bytes), nodeSha256(cliIde10.bytes));
  assert.deepEqual(webIde11.primaryArtifact.bytes, cliIde11.bytes);
  assert.deepEqual(webIde10.primaryArtifact.bytes, cliIde10.bytes);

  const verify11 = verifyCompiledIdeBytes(webIde11.primaryArtifact.bytes, {
    expectedFormat: "ide11",
  });
  const verify10 = verifyCompiledIdeBytes(webIde10.primaryArtifact.bytes, {
    expectedFormat: "ide10",
  });
  assert.equal(verify11.ok, true, JSON.stringify(verify11.issues));
  assert.equal(verify10.ok, true, JSON.stringify(verify10.issues));
});

test("T-F7.2A (Test B — N3 E2E & Uyarı Sınırları): aynı DXF 2. kez aktarıldığında added=0, updated=0, conflicts=0 ve birebir özdeş physicsHash/documentHash + $INSUNITS/Katman-3 uyarıları", async () => {
  const { applyDxfImportToStore } = await loadIntegrated();

  const initialStore = new HsyncadV2Store(createEmptyDocumentV2(), "dark");

  // $INSUNITS=0 (birimsiz mm ölçeği) ve siteData verilmeden (Katman-3 eksik) ilk import
  const dxfUnitless = buildE2eArchitecturalDxf({
    insunits: 0,
    unitMultiplier: 1000,
  });

  const first = applyDxfImportToStore(initialStore, null, dxfUnitless, "birimsiz-plan.dxf", {
    documentId: "doc-tf72a-n3",
    revisionTag: "rev-A",
  });

  assert.equal(first.ok, true, first.messageTr);
  assert.equal(first.mode, "initial-draft");
  assert.ok(first.nextSnapshot !== null);
  assert.ok(first.summary !== null);
  assert.ok(first.summary.insunitsWarning !== null, "$INSUNITS=0 uyarısı özet içine yansımalıdır.");
  assert.ok(
    first.summary.layer3MissingFields.length > 0 && first.summary.layer3Warning !== null,
    "Katman-3 saha verisi eksik uyarısı özet içine yansımalıdır.",
  );

  const hashesFirst = first.store.getHashes();
  const docHashesFirst = computeDocumentHashes(first.document);
  const revFirst = first.document.revision;
  const colCountFirst = first.document.graph.columns.length;
  const beamCountFirst = first.document.graph.beams.length;
  const slabCountFirst = first.document.graph.slabs.length;

  // N3 E2E: Aynı DXF'in 2. kez applyDxfImportToStore ile aktarılması
  const second = applyDxfImportToStore(
    first.store,
    first.nextSnapshot,
    dxfUnitless,
    "birimsiz-plan.dxf",
    { revisionTag: "rev-A" },
  );

  assert.equal(second.ok, true, second.messageTr);
  assert.equal(second.mode, "three-way-merge");
  assert.equal(second.store, first.store);
  assert.equal(second.added, 0, "N3: 2. importta added === 0 olmalıdır.");
  assert.equal(second.updated, 0, "N3: 2. importta updated === 0 olmalıdır.");
  assert.equal(second.conflicts.length, 0, "N3: 2. importta conflicts === 0 olmalıdır.");
  assert.equal(second.idempotentNoOp, true);
  assert.ok(second.summary !== null);
  assert.equal(second.summary.added, 0);
  assert.equal(second.summary.updated, 0);
  assert.equal(second.summary.conflicts.length, 0);
  assert.ok(second.summary.insunitsWarning !== null);
  assert.ok(second.summary.layer3Warning !== null);

  // 0 eleman çoğalması ve birebir özdeş physicsHash & documentHash & revision
  assert.equal(second.document.graph.columns.length, colCountFirst);
  assert.equal(second.document.graph.beams.length, beamCountFirst);
  assert.equal(second.document.graph.slabs.length, slabCountFirst);
  assert.equal(second.document.revision, revFirst);

  const hashesSecond = second.store.getHashes();
  const docHashesSecond = computeDocumentHashes(second.document);
  assert.equal(hashesSecond.physicsHash, hashesFirst.physicsHash);
  assert.equal(hashesSecond.documentHash, hashesFirst.documentHash);
  assert.equal(docHashesSecond.physicsHash, docHashesFirst.physicsHash);
  assert.equal(docHashesSecond.documentHash, docHashesFirst.documentHash);

  // Negatif sınır: boş DXF metni reddedilir ve belge hash'ine dokunmaz
  const emptyAttempt = applyDxfImportToStore(
    second.store,
    second.nextSnapshot,
    "   \n  ",
    "bos.dxf",
  );
  assert.equal(emptyAttempt.ok, false);
  assert.equal(second.store.getHashes().documentHash, hashesSecond.documentHash);
  assert.equal(second.store.getDocument().revision, revFirst);
});

// ============================================================================
// WP-2: V2 .hsyncad.json Serileştirme/Doğrulama, Dosya Açma ve V2↔V1 Veri Koruma
// ============================================================================

test("WP-2 (serialization): web-cli-export-bridge .hsyncad.json çıktısı parseHsyncadDocumentV2Json ile kayıpsız geri okunur ve tüm hash'ler eşleşir", async () => {
  const { createSampleParityBuildingDoc } = await loadIntegrated();

  const doc = createSampleParityBuildingDoc();
  const originalHashes = computeDocumentHashes(doc);

  const bundle = exportDocumentBundleForDownload(doc, {
    target: "hsyncad",
    strictLossless: true,
    fixedTimestamp: DEFAULT_WEB_CLI_EXPORT_TIMESTAMP,
  });
  assert.equal(bundle.ok, true);
  assert.ok(bundle.hsyncadBackup !== null);

  const jsonText = new TextDecoder().decode(bundle.hsyncadBackup.bytes);
  const parsedRaw = JSON.parse(jsonText) as unknown;
  assert.equal(isHsyncadDocumentV2Payload(parsedRaw), true);

  const restored = parseHsyncadDocumentV2Json(jsonText);
  const restoredHashes = recomputeDocumentHashesV2(restored);
  assert.deepEqual(restoredHashes, originalHashes);
  assert.equal(restored.schemaVersion, 2);
  assert.equal(restored.documentId, doc.documentId);
  assert.equal(restored.graph.floors.length, doc.graph.floors.length);
  assert.equal(restored.graph.columns.length, doc.graph.columns.length);
  assert.equal(restored.graph.beams.length, doc.graph.beams.length);
  assert.equal(restored.graph.slabs.length, doc.graph.slabs.length);

  // Zarf (envelope) biçimi ve bütünlük hash doğrulaması
  const wrapped = {
    format: "hsyncad-v2",
    document: JSON.parse(serializeHsyncadDocumentV2Json(doc)) as unknown,
    hashes: originalHashes,
  };
  assert.equal(isHsyncadDocumentV2Payload(wrapped), true);
  const unwrapped = validateHsyncadDocumentV2(wrapped);
  assert.deepEqual(recomputeDocumentHashesV2(unwrapped), originalHashes);

  // Denetim kanıtındaki gerçek .hsyncad.json dosyası varsa doğrula
  const sampleDiskPath =
    "D:\\HsyncadIdeCadParite\\04-kanit-ve-durum\\2026-12-21-kod-denetimi\\web-hsyncad-v2-ornek-2-katli-betonarme-bina-c25-30.hsyncad.json";
  if (fs.existsSync(sampleDiskPath)) {
    const diskText = fs.readFileSync(sampleDiskPath, "utf8");
    const diskDoc = parseHsyncadDocumentV2Json(diskText);
    assert.equal(diskDoc.schemaVersion, 2);
    assert.deepEqual(recomputeDocumentHashesV2(diskDoc), computeDocumentHashes(diskDoc));
  }
});

test("WP-2 (serialization negatif sınırlar): bozuk veya eksik schemaVersion:2 JSON anlaşılır Türkçe hatayla reddedilir", async () => {
  const { createSampleParityBuildingDoc } = await loadIntegrated();
  const validDoc = createSampleParityBuildingDoc();
  const validHashes = computeDocumentHashes(validDoc);

  assert.equal(isHsyncadDocumentV2Payload(null), false);
  assert.equal(isHsyncadDocumentV2Payload([]), false);
  assert.equal(isHsyncadDocumentV2Payload({ schemaVersion: 1 }), false);
  assert.equal(isHsyncadDocumentV2Payload({ schemaVersion: 2 }), false);

  assert.throws(
    () => parseHsyncadDocumentV2Json("   "),
    /boş/i,
  );
  assert.throws(
    () => parseHsyncadDocumentV2Json("{bozuk-json"),
    /geçerli JSON değil/i,
  );
  assert.throws(
    () => parseHsyncadDocumentV2Json(JSON.stringify({ schemaVersion: 3, graph: {} })),
    /schemaVersion/i,
  );
  assert.throws(
    () => {
      const broken = structuredClone(validDoc) as unknown as Record<string, unknown>;
      const g = broken.graph as Record<string, unknown>;
      g.floors = [];
      validateHsyncadDocumentV2(broken);
    },
    /graph\.floors/i,
  );
  assert.throws(
    () => {
      const broken = structuredClone(validDoc) as unknown as Record<string, unknown>;
      const g = broken.graph as Record<string, unknown>;
      delete g.beams;
      validateHsyncadDocumentV2(broken);
    },
    /graph\.beams/i,
  );
  assert.throws(
    () => {
      const broken = structuredClone(validDoc) as unknown as Record<string, unknown>;
      broken.revision = -1;
      validateHsyncadDocumentV2(broken);
    },
    /revision/i,
  );
  assert.throws(
    () => {
      const broken = structuredClone(validDoc) as unknown as Record<string, unknown>;
      const g = broken.graph as Record<string, unknown>;
      delete g.rcParameters;
      validateHsyncadDocumentV2(broken);
    },
    /graph\.rcParameters/i,
  );
  assert.throws(
    () => {
      validateHsyncadDocumentV2({
        document: validDoc,
        hashes: { ...validHashes, physicsHash: "0".repeat(64) },
      });
    },
    /physicsHash uyuşmuyor/i,
  );
});

test("WP-2 (openV2ProjectFromFileData + kabuk kontratı): V2 .hsyncad.json, V1 .hsyncad ve .ide11/.ide10 doğrudan açılır; ideProject ve V2↔V1 koruma bağlıdır", async () => {
  const {
    createSampleParityBuildingDoc,
    openV2ProjectFromFileData,
  } = await loadIntegrated();

  const sampleDoc = createSampleParityBuildingDoc();
  const sampleHashes = computeDocumentHashes(sampleDoc);

  // 1) V2 .hsyncad.json
  const v2Json = serializeHsyncadDocumentV2Json(sampleDoc);
  const openedV2 = openV2ProjectFromFileData("proje.hsyncad.json", { text: v2Json });
  assert.equal(openedV2.sourceKind, "hsyncad-v2");
  assert.deepEqual(computeDocumentHashes(openedV2.document), sampleHashes);

  // 2) V1 .hsyncad -> V2 göç
  const v1Model = createDemoModel();
  const openedV1 = openV2ProjectFromFileData("eski.hsyncad", {
    text: JSON.stringify(v1Model),
  });
  assert.equal(openedV1.sourceKind, "hsyncad-v1");
  assert.ok(openedV1.document.graph.columns.length > 0);
  assert.ok(openedV1.document.graph.beams.length > 0);

  // 3) .ide11 / .ide10 ikili dosya -> parseIde10 + importIdeWorkspace + migrateCadModelV1ToDocumentV2(ideProject)
  const compiled11 = compileDocumentToIde11(sampleDoc, {
    strictLossless: true,
    fixedTimestamp: DEFAULT_WEB_CLI_EXPORT_TIMESTAMP,
  });
  assert.equal(compiled11.ok, true);
  assert.ok(compiled11.bytes !== null);
  const openedIde = openV2ProjectFromFileData("ornek.ide11", { bytes: compiled11.bytes });
  assert.equal(openedIde.sourceKind, "ide-native");
  assert.ok(openedIde.ideProject !== null);
  assert.equal(openedIde.document.graph.floors.length, sampleDoc.graph.floors.length);

  // 4) Desteklenmeyen sürüm reddi
  assert.throws(
    () => openV2ProjectFromFileData("bilinmeyen.hsyncad.json", { text: JSON.stringify({ schemaVersion: 99 }) }),
    /Desteklenmeyen belge sürümü/i,
  );

  // 5) Statik kabuk sözleşme kontrolleri (workbench.tsx & hsyncad-v2-integrated.tsx)
  const workbenchSrc = fs.readFileSync(
    new URL("../workbench.tsx", import.meta.url),
    "utf8",
  );
  assert.match(workbenchSrc, /\\\.hsyncad\(\?:\\\.json\)\?\$/i);
  assert.match(workbenchSrc, /isHsyncadDocumentV2Payload\(data\)/);
  assert.match(workbenchSrc, /validateHsyncadDocumentV2\(data\)/);
  assert.match(workbenchSrc, /v2SourceModelRef\.current === model/);
  assert.match(workbenchSrc, /ideProject=\{resolveActiveModelIdeProject\(model, ideSourceSession\?\.project\) \?\? null\}/);
  assert.match(workbenchSrc, /onDocumentChange=\{setV2MigratedDoc\}/);
  assert.match(workbenchSrc, /onExitToClassicV1=\{handleExitToClassicV1\}/);

  const integratedSrc = fs.readFileSync(
    new URL("./hsyncad-v2-integrated.tsx", import.meta.url),
    "utf8",
  );
  assert.match(integratedSrc, /data-testid="v2-file-input"/);
  assert.match(integratedSrc, /data-testid="v2-open-file-btn"/);
  assert.match(integratedSrc, /initialDocumentV2\?: HsyncadDocumentV2/);
  assert.match(integratedSrc, /ideProject\?: IdeProject \| null/);
  assert.match(integratedSrc, /onExitToClassicV1\(latestDoc\)/);
});

test("WP-2R (BULGU-1): handleMigrateFromV1 çapraz proje kirlenmesini engeller (activeIdeProjectRef okumaz, V1 kaynağını ve null sıfırlamayı uygular)", async () => {
  const {
    createSampleParityBuildingDoc,
    openV2ProjectFromFileData,
    resolveV1MigrationIdeProject,
  } = await loadIntegrated();

  // Proje B (.ide11) yükle — kendi ideProject verisine sahiptir
  const sampleDoc = createSampleParityBuildingDoc();
  const compiledB = compileDocumentToIde11(sampleDoc, {
    strictLossless: true,
    fixedTimestamp: DEFAULT_WEB_CLI_EXPORT_TIMESTAMP,
  });
  assert.equal(compiledB.ok, true);
  assert.ok(compiledB.bytes !== null);
  const projectB = openV2ProjectFromFileData("projeB.ide11", { bytes: compiledB.bytes }).ideProject;
  assert.ok(projectB !== null);

  // Proje A (ideImport taşımayan saf V1 model)
  const v1ModelA = createDemoModel();
  assert.equal(resolveV1MigrationIdeProject(null, v1ModelA), undefined);
  assert.equal(resolveV1MigrationIdeProject(undefined, v1ModelA), undefined);

  // Proje A'nın kendi ideProject kaynağı varsa o önceliklidir
  assert.equal(resolveV1MigrationIdeProject(projectB, v1ModelA), projectB);
  const v1ModelWithIdeA = {
    ...v1ModelA,
    ideImport: {
      source: { ...projectB, filename: "projeA.ide11" },
      mappedIds: [],
      references: [],
    },
  };
  assert.equal(
    resolveV1MigrationIdeProject(null, v1ModelWithIdeA)?.filename,
    "projeA.ide11",
  );

  // Statik sözleşme: handleMigrateFromV1 activeIdeProjectRef.current OKUMAZ, yalnızca göç sonrası yazar
  const integratedSrc = fs.readFileSync(
    new URL("./hsyncad-v2-integrated.tsx", import.meta.url),
    "utf8",
  );
  const migrateMatch = integratedSrc.match(
    /const handleMigrateFromV1 = useCallback\([\s\S]*?\}, \[[^\]]*\]\);/,
  );
  assert.ok(migrateMatch !== null, "handleMigrateFromV1 bloğu bulunamadı");
  const migrateBody = migrateMatch[0];
  assert.match(migrateBody, /resolveV1MigrationIdeProject\(\s*ideProject,\s*v1SourceModel,\s*\)/);
  assert.doesNotMatch(migrateBody, /activeIdeProjectRef\.current\s*\?\?/);
  assert.match(migrateBody, /activeIdeProjectRef\.current\s*=\s*resolvedIdeProject\s*\?\?\s*null;/);
  assert.match(migrateBody, /onMigratedFromV1Ref\.current\?\.\(migrated\.document\);/);
  assert.match(migrateBody, /\[v1SourceModel,\s*ideProject,\s*resetStoreWithDocument\]/);
});

test("WP-2R (BULGU-2): store re-subscribe ve callback yıkımı önlenir (stabil callback'ler ve ref izolasyonu)", () => {
  const workbenchSrc = fs.readFileSync(
    new URL("../workbench.tsx", import.meta.url),
    "utf8",
  );
  // Inline arrow prop'ları kaldırılmış olmalıdır
  assert.doesNotMatch(workbenchSrc, /onDocumentChange=\{\(/);
  assert.doesNotMatch(workbenchSrc, /onExitToClassicV1=\{\(/);
  assert.match(workbenchSrc, /onDocumentChange=\{setV2MigratedDoc\}/);
  assert.match(workbenchSrc, /onExternalDocumentOpened=\{handleV2ExternalDocumentOpened\}/);
  assert.match(workbenchSrc, /onMigratedFromV1=\{handleV2MigratedFromV1\}/);
  assert.match(workbenchSrc, /onExitToClassicV1=\{handleExitToClassicV1\}/);
  assert.match(workbenchSrc, /const handleV2ExternalDocumentOpened = useCallback\(/);
  assert.match(workbenchSrc, /const handleV2MigratedFromV1 = useCallback\(/);
  assert.match(workbenchSrc, /const handleExitToClassicV1 = useCallback\(/);

  const integratedSrc = fs.readFileSync(
    new URL("./hsyncad-v2-integrated.tsx", import.meta.url),
    "utf8",
  );
  assert.match(integratedSrc, /const onDocumentChangeRef = useRef\(onDocumentChange\);/);
  assert.match(integratedSrc, /const notifyDocumentChange = useCallback\(/);
  assert.match(integratedSrc, /onDocumentChangeRef\.current\?\.\(nextDoc\);/);
  assert.match(integratedSrc, /onDocumentChange=\{notifyDocumentChange\}/);

  // Store aboneliği yalnız [storeEpoch] bağımlılığına sahip olmalıdır
  const subscribeEffectMatch = integratedSrc.match(
    /store\.subscribe\(\(\) => \{[\s\S]*?\}\);\s*\}, \[[^\]]*\]\);/,
  );
  assert.ok(subscribeEffectMatch !== null, "store.subscribe useEffect bloğu bulunamadı");
  assert.match(subscribeEffectMatch[0], /\}, \[storeEpoch\]\);$/);

  // resetStoreWithDocument, handleRunPreAnalysis ve handleDialogCommit bağımlılık dizilerinde onDocumentChange olmamalıdır
  const resetMatch = integratedSrc.match(
    /const resetStoreWithDocument = useCallback\([\s\S]*?\n  \);/,
  );
  assert.ok(resetMatch !== null);
  assert.match(resetMatch[0], /\},\s*\[initialTheme\],\s*\);$/);

  const preAnalysisMatch = integratedSrc.match(
    /const handleRunPreAnalysis = useCallback\([\s\S]*?\n  \);/,
  );
  assert.ok(preAnalysisMatch !== null);
  assert.match(preAnalysisMatch[0], /\},\s*\[\],\s*\);$/);

  const dialogCommitMatch = integratedSrc.match(
    /const handleDialogCommit = useCallback\([\s\S]*?\n  \);/,
  );
  assert.ok(dialogCommitMatch !== null);
  assert.match(dialogCommitMatch[0], /\},\s*\[\],\s*\);$/);
});

test("WP-2R (BULGU-3): v2DirectDocLoadedRef openV2ParityMode içinde korunur ve harici V2 açılış/göç olayları senkronlanır", () => {
  const workbenchSrc = fs.readFileSync(
    new URL("../workbench.tsx", import.meta.url),
    "utf8",
  );
  const openFnMatch = workbenchSrc.match(
    /const openV2ParityMode = \(\) => \{[\s\S]*?\n  \};/,
  );
  assert.ok(openFnMatch !== null, "openV2ParityMode bloğu bulunamadı");
  const openBody = openFnMatch[0];

  const directGuardIdx = openBody.indexOf("if (v2DirectDocLoadedRef.current && v2MigratedDoc)");
  const modelMatchIdx = openBody.indexOf("if (v2MigratedDoc && v2SourceModelRef.current === model)");
  assert.ok(directGuardIdx >= 0, "v2DirectDocLoadedRef koruması eksik");
  assert.ok(modelMatchIdx >= 0, "v2SourceModelRef kontrolü eksik");
  assert.ok(
    directGuardIdx < modelMatchIdx,
    "v2DirectDocLoadedRef koruması v2SourceModelRef kontrolünden önce olmalıdır",
  );
  assert.match(
    openBody,
    /Açık V2 çalışma dosyası korundu; V1 modelini aktarmak için V2 içindeki 'V1 Projeyi V2'ye Aktar' butonunu kullanın\./,
  );

  // replaceModel hâlâ doğrudan V2 bayrağını sıfırlamalıdır
  const replaceMatch = workbenchSrc.match(
    /function replaceModel\([\s\S]*?\n  \}/,
  );
  assert.ok(replaceMatch !== null);
  assert.match(replaceMatch[0], /v2DirectDocLoadedRef\.current = false;/);

  // handleV2ExternalDocumentOpened ve handleV2MigratedFromV1 bayrakları doğru yönetmelidir
  const externalOpenMatch = workbenchSrc.match(
    /const handleV2ExternalDocumentOpened = useCallback\([\s\S]*?\}, \[\]\);/,
  );
  assert.ok(externalOpenMatch !== null);
  assert.match(externalOpenMatch[0], /v2DirectDocLoadedRef\.current = true;/);

  const migratedFromV1Match = workbenchSrc.match(
    /const handleV2MigratedFromV1 = useCallback\([\s\S]*?\n  \);/,
  );
  assert.ok(migratedFromV1Match !== null);
  assert.match(migratedFromV1Match[0], /v2DirectDocLoadedRef\.current = false;/);
  assert.match(migratedFromV1Match[0], /v2SourceModelRef\.current = model;/);

  // hsyncad-v2-integrated.tsx harici dosya açıldığında üst bileşene bildirmelidir
  const integratedSrc = fs.readFileSync(
    new URL("./hsyncad-v2-integrated.tsx", import.meta.url),
    "utf8",
  );
  const fileChangeMatch = integratedSrc.match(
    /const handleV2FileChange = useCallback\([\s\S]*?\n  \);/,
  );
  assert.ok(fileChangeMatch !== null);
  assert.match(fileChangeMatch[0], /onExternalDocumentOpenedRef\.current\?\.\(opened\.document\);/);
});

test("WP-5 (Kusur #1): bayat K5 ideSourceSession, ideImport içermeyen yeni modele sızmaz (resolveActiveModelIdeProject + replaceModel)", async () => {
  const { resolveActiveModelIdeProject } = await import("../workbench");
  const { openV2ProjectFromFileData } = await loadIntegrated();

  const k5Path = "D:\\HsyncadIdeCadParite\\04-kanit-ve-durum\\2026-12-21-kod-denetimi\\k5-v2-strict.ide11";
  assert.ok(fs.existsSync(k5Path), `K5 test dosyası bulunamadı: ${k5Path}`);
  const k5Bytes = new Uint8Array(fs.readFileSync(k5Path));
  const k5SessionProject = openV2ProjectFromFileData("k5-v2-strict.ide11", { bytes: k5Bytes }).ideProject;
  assert.ok(k5SessionProject !== null);

  // Negatif regresyon: K5 sessionProject bellekte dururken ideImport içermeyen 4x4m demo model açılır
  const demoModel = createDemoModel();
  assert.equal(demoModel.ideImport, undefined);

  const resolved = resolveActiveModelIdeProject(demoModel, k5SessionProject);
  assert.equal(resolved, undefined);

  const migrated = migrateCadModelV1ToDocumentV2(demoModel, { ideProject: resolved });
  assert.equal(migrated.document.graph.floors.length, 1);
  assert.equal(migrated.document.graph.foundations.length, 0);
  assert.equal(migrated.document.graph.stairs.length, 0);
  assert.equal(migrated.document.graph.analysisSettings.tabs.tbdySeismic.ss.value, null);
  assert.equal(migrated.document.nativeEnvelope, null);
  assert.equal(migrated.report.warnings.length, 0);

  // Pozitif durum: model.ideImport.source mevcutsa yalnız kendi kaynağı döner (bayat K5 yerine modelinki)
  const sampleDoc = createEmptyDocumentV2();
  const demoWithOwnSource = {
    ...demoModel,
    ideImport: {
      source: { ...k5SessionProject, filename: "kendi-kaynagi.ide11" },
      mappedIds: [],
      references: [],
    },
  };
  assert.equal(
    resolveActiveModelIdeProject(demoWithOwnSource, k5SessionProject)?.filename,
    "kendi-kaynagi.ide11",
  );
  assert.equal(
    resolveActiveModelIdeProject(demoWithOwnSource, demoWithOwnSource.ideImport.source),
    demoWithOwnSource.ideImport.source,
  );
  assert.equal(sampleDoc.schemaVersion, 2);

  // Statik sözleşme: replaceModel !next.ideImport olduğunda ideSourceSession & idePickedSource sıfırlar
  const workbenchSrc = fs.readFileSync(
    new URL("../workbench.tsx", import.meta.url),
    "utf8",
  );
  const replaceMatch = workbenchSrc.match(/function replaceModel\([\s\S]*?\n  \}/);
  assert.ok(replaceMatch !== null, "replaceModel bloğu bulunamadı");
  assert.match(replaceMatch[0], /if \(!next\.ideImport\)/);
  assert.match(replaceMatch[0], /setIdeSourceSession\(null\)/);
  assert.match(replaceMatch[0], /setIdePickedSource\(null\)/);
  assert.match(replaceMatch[0], /sourceRestoreId\.current\+\+/);
  assert.match(
    workbenchSrc,
    /const activeIdeProject = resolveActiveModelIdeProject\(model, ideSourceSession\?\.project\);/,
  );
  assert.match(
    workbenchSrc,
    /ideProject=\{resolveActiveModelIdeProject\(model, ideSourceSession\?\.project\) \?\? null\}/,
  );
});
