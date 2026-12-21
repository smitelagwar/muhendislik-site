import assert from "node:assert/strict";
import test from "node:test";

import {
  CommandBus,
  computeDocumentHashes,
  createDefaultFourLayerUnitsV2,
  createEmptyDocumentV2,
  createShearWallOpeningV2,
  knownFact,
  type AxisEntityV2,
  type BandBeamEntityV2,
  type BeamEntityV2,
  type ColumnEntityV2,
  type ContinuousFoundationV2,
  type DesignAxisEntityV2,
  type HorizontalOpeningEntityV2,
  type IsolatedFoundationV2,
  type LoadEntityV2,
  type RaftFoundationV2,
  type ShearWallEntityV2,
  type SlabEntityV2,
  type StairEntityV2,
  type TieBeamFoundationV2,
} from "../../../lib/hsyncad/document-v2";
import {
  cancelChildDialogSession,
  cancelDialogSession,
  commitChildDialogSession,
  compileDialogCommitPatch,
  createDialogSession,
  editDialogQuantityText,
  isFieldEnabledInSession,
  isFieldVisibleInSession,
  isTabVisibleInSession,
  openChildDialogSession,
  switchDialogUnits,
  updateDialogField,
} from "./dialog-spec";
import {
  AXIS_DIALOG_SPEC,
  axisEntityToDialogRecord,
  commitAxisDialogToCommandBus,
} from "./specs/axis-settings";
import {
  BAND_BEAM_DIALOG_SPEC,
  bandBeamEntityToDialogRecord,
  commitBandBeamDialogToCommandBus,
} from "./specs/band-beam-settings";
import {
  BEAM_11_DIALOG_SPEC,
  beamEntityToDialogRecord,
  commitBeamDialogToCommandBus,
} from "./specs/beam-11";
import {
  COLUMN_DIALOG_SPEC,
  columnEntityToDialogRecord,
  commitColumnDialogToCommandBus,
} from "./specs/column-settings";
import {
  CONTINUOUS_FOOTING_DIALOG_SPEC,
  commitContinuousFootingDialogToCommandBus,
  continuousFootingEntityToDialogRecord,
} from "./specs/continuous-footing-settings";
import {
  LOAD_DEFINITION_DIALOG_SPEC,
  commitLoadDefinitionDialogToCommandBus,
  loadEntityToDialogRecord,
} from "./specs/load-definition-settings";
import {
  PAD_FOOTING_DIALOG_SPEC,
  commitPadFootingDialogToCommandBus,
  padFootingEntityToDialogRecord,
} from "./specs/pad-footing-settings";
import {
  RAFT_DIALOG_SPEC,
  commitRaftDialogToCommandBus,
  raftEntityToDialogRecord,
} from "./specs/raft-settings";
import {
  SLAB_CALC_AXIS_DIALOG_SPEC,
  commitSlabCalcAxisDialogToCommandBus,
  designAxisEntityToDialogRecord,
} from "./specs/slab-calc-axis-settings";
import {
  SLAB_OPENING_DIALOG_SPEC,
  commitSlabOpeningDialogToCommandBus,
  slabOpeningToDialogRecord,
} from "./specs/slab-opening-settings";
import {
  SLAB_DIALOG_SPEC,
  commitSlabDialogToCommandBus,
  slabEntityToDialogRecord,
} from "./specs/slab-settings";
import {
  STAIR_DIALOG_SPEC,
  STAIR_STM_CATALOG_OPTIONS,
  commitStairDialogToCommandBus,
  stairEntityToDialogRecord,
} from "./specs/stair-settings";
import {
  STAIR_SUPPORT_MODELESS_SPEC,
  applyStairSupportModelessToCommandBus,
  createStairSupportModelessRecord,
} from "./specs/stair-support-modeless";
import {
  STORY_KG_DIALOG_SPEC,
  addStoryAbove,
  addStoryBelow,
  floorsToStoryRows,
  removeStoryById,
} from "./specs/story-kg";
import {
  TIE_BEAM_DIALOG_SPEC,
  commitTieBeamDialogToCommandBus,
  tieBeamEntityToDialogRecord,
} from "./specs/tie-beam-settings";
import {
  WALL_OPENING_6TAB_DIALOG_SPEC,
  commitWallOpeningDialogToCommandBus,
  shearWallOpeningToDialogRecord,
} from "./specs/wall-opening-6tab";
import {
  WALL_PANEL_DIALOG_SPEC,
  commitShearWallDialogToCommandBus,
  shearWallEntityToDialogRecord,
} from "./specs/wall-panel-settings";
import {
  REBAR_POOL_16_DIALOG_SPEC,
  SI_REBAR_DIAMETER_CATALOG,
  applyRebarPoolDialogPatch,
  buildAdr057RebarPoolPatch,
  parseDiameterListText,
  rebarPoolToDialogRecord,
} from "./specs/rebar-pool-16";
import {
  ADR_045_RC_PARAM_DEFAULTS,
  RC_PARAMS_15_CATALOG,
  RC_PARAMS_CORE_15_KEYS,
  RC_PARAMS_EXTRA_2_KEYS,
  getRcParamDefaultRecord,
} from "./specs/rc-params-15";
import {
  ANALYSIS_SETTINGS_11_DIALOG_SPEC,
  analysisSettingsToDialogRecord,
  commitAnalysisSettingsDialogToCommandBus,
  formatLayer3SourceBadge,
} from "./specs/analysis-settings-11";
import {
  MATERIALS_DIALOG_SPEC,
  commitMaterialsDialogToCommandBus,
  materialsToDialogRecord,
  validateConcreteMaterialCandidate,
} from "./specs/materials-settings";
import {
  GENERAL_SETTINGS_TREE_147,
  GENERAL_SETTINGS_TREE_CONTROL_ID,
  GENERAL_SETTINGS_TREE_HIERARCHY,
  filterGeneralSettingsTree,
  findGeneralSettingsTreeNodeById,
  type GeneralSettingsTreeBranch,
} from "./specs/general-settings-tree";
import {
  CTRLQ_TABLES_8_SPEC,
  CTRLQ_TABLE_KINDS,
  computeNextRebarLockDS,
  filterCtrlQRowsByStatus,
  projectCtrlQTableRows,
  toggleRebarLockDS,
} from "./specs/ctrlq-tables-8";

function makeBeam(id: string, name: string, bM: number, hM: number, align: BeamEntityV2["align"]): BeamEntityV2 {
  return {
    id,
    nativeId: null,
    kind: "beam",
    role: "primary",
    name,
    floorId: "floor-0",
    materialId: "mat-c25",
    layer: "Kiriş",
    start: { x: 0, y: 0 },
    end: { x: 5, y: 0 },
    bM,
    hM,
    align,
    eccentricityM: align === "center" ? 0 : -bM / 2,
    worldLockedFace:
      align === "center" ? null : { normalWorld: { x: 0, y: 1 }, offsetFromOriginM: 0 },
    topOffsetM: 0,
    endTopOffsetM: 0,
    curveSagittaM: 0,
    isInverted: false,
    connections: { start: null, end: null },
    wallLoadSpec: {
      causeId: `cause-${id}`,
      wallHeightM: 2.5,
      unitWeightKnM2: 3.138,
      lineLoadKnPerM: 7.845,
    },
    rebarLockDS: { mode: "auto" },
    dwgProvenance: null,
  };
}

test("Kiriş Ayarları şeması 06-kiris-ayarlari.json ile birebir 11 sekmeye sahiptir", () => {
  assert.equal(BEAM_11_DIALOG_SPEC.tabs.length, 11);
  assert.deepEqual(
    BEAM_11_DIALOG_SPEC.tabs.map((t) => t.label),
    [
      "Genel Ayarlar",
      "Yazılar",
      "Statik/Betonarme",
      "TBDY 2018",
      "Sıcaklık Parametreleri",
      "Rijitlik Azaltılması",
      "Performans Analizi",
      "Donatı Tasarımı",
      "Çatlamış Kesit / Sehim",
      "Serbestlikler",
      "Yapı Bileşenleri",
    ],
  );
});

test("QuantityInput: dirty === false iken birim/ondalık gösterimi ham canonicalSI değerini bit-özdeş korur", () => {
  const units = createDefaultFourLayerUnitsV2();
  const beam = makeBeam("b1", "K101", 0.25375, 0.5, "center"); // 25.375 cm
  const record = beamEntityToDialogRecord(beam);

  let session = createDialogSession(BEAM_11_DIALOG_SPEC, [record], units);
  const bFieldBefore = session.quantityFields.bM;
  assert.ok(bFieldBefore);
  assert.equal(bFieldBefore.dirty, false);
  assert.equal(bFieldBefore.canonicalSI, 0.25375);

  // Birimi cm -> mm -> m olarak değiştirsek bile dirty===false iken canonicalSI bit-özdeş kalmalı
  const nextUnits = createDefaultFourLayerUnitsV2();
  nextUnits.inputWork.section = "mm";
  session = switchDialogUnits(session, nextUnits);
  assert.equal(session.quantityFields.bM?.canonicalSI, 0.25375);
  assert.equal(session.quantityFields.bM?.dirty, false);

  // Yalnız hM'ye dokunup onaylayalım -> bM yamaya girmemeli!
  session = editDialogQuantityText(session, "hM", "600"); // 600 mm = 0.6 m
  const compiled = compileDialogCommitPatch(session);
  assert.equal(compiled.valid, true);
  assert.equal("bM" in compiled.patch, false);
  assert.equal(compiled.patch.hM, 0.6);
});

test("Çoklu seçimde farklı değerler 'mixed' açılır; yalnız dokunulan (dirty) alan yamaya girer", () => {
  const units = createDefaultFourLayerUnitsV2();
  const b1 = makeBeam("b1", "K101", 0.25, 0.5, "topOrLeftFace");
  const b2 = makeBeam("b2", "K102", 0.3, 0.5, "bottomOrRightFace");

  let session = createDialogSession(
    BEAM_11_DIALOG_SPEC,
    [beamEntityToDialogRecord(b1), beamEntityToDialogRecord(b2)],
    units,
  );

  assert.equal(session.fieldStates.bM?.state, "mixed");
  assert.equal(session.fieldStates.align?.state, "mixed");
  assert.equal(session.fieldStates.hM?.state, "uniform");

  // Sadece hM'yi 55 cm yapalım -> bM ve align mixed olduğundan yamaya girmemeli!
  session = editDialogQuantityText(session, "hM", "55");
  const compiled = compileDialogCommitPatch(session);
  assert.equal(compiled.valid, true);
  assert.deepEqual(Object.keys(compiled.patch), ["hM"]);
  assert.equal(compiled.patch.hM, 0.55);
});

test("Koşullu görünürlük (visibleWhen) kapandığında gizlenen alan taslağı temizlenir ve yamaya sızmaz", () => {
  const units = createDefaultFourLayerUnitsV2();
  const b1 = makeBeam("b1", "K101", 0.25, 0.5, "center");
  let session = createDialogSession(BEAM_11_DIALOG_SPEC, [beamEntityToDialogRecord(b1)], units);

  // Sıcaklık parametreleri başta gizli
  assert.equal(isFieldVisibleInSession(session, "deltaT1C"), false);

  // Koşulu aç ve T1=25 gir
  session = updateDialogField(session, "useCustomTemperature", true);
  assert.equal(isFieldVisibleInSession(session, "deltaT1C"), true);
  session = updateDialogField(session, "deltaT1C", 25);
  assert.equal(session.dirtyFieldIds.has("deltaT1C"), true);

  // Koşulu tekrar kapat -> gizli alan taslağı ANINDA temizlenmeli!
  session = updateDialogField(session, "useCustomTemperature", false);
  assert.equal(isFieldVisibleInSession(session, "deltaT1C"), false);
  assert.equal(session.dirtyFieldIds.has("deltaT1C"), false);

  const compiled = compileDialogCommitPatch(session);
  assert.equal(compiled.valid, true);
  assert.equal("deltaT1C" in compiled.patch, false);
});

test("Alt-diyalog onayı sonrası ana diyalogda atomik İptal (N2): belge ve revizyon 0 değişiklikle korunur", () => {
  const doc = createEmptyDocumentV2({ documentId: "doc-n2-dialog" });
  const bus = new CommandBus(doc);
  const b1 = makeBeam("b1", "K101", 0.25, 0.5, "topOrLeftFace");
  bus.applyCommand({ type: "UpsertEntity", entity: b1 });

  const hashesBefore = computeDocumentHashes(bus.getDocument());
  const revBefore = bus.getDocument().revision;

  bus.beginDialogTransaction("Kiriş Ayarları");
  const units = bus.getWorkingDraft().graph.units;
  let session = createDialogSession(
    BEAM_11_DIALOG_SPEC,
    [beamEntityToDialogRecord(b1)],
    units,
  );

  // Ana diyalogda kesiti değiştir + alt-diyalog açıp onayla
  session = editDialogQuantityText(session, "hM", "60");
  bus.beginChildDialog("Yapı Bileşeni Ekle");
  session = openChildDialogSession(session, "add-structural-component", [
    { componentName: "", componentType: "Betonarme", proportional: true, qualifier: "" },
  ]);
  session = updateDialogField(session, "componentName", "Mantolama");
  session = commitChildDialogSession(session);
  bus.commitChildDialog();

  assert.equal(session.pendingChildCommits.length, 1);

  // Şimdi ANA İPTAL!
  session = cancelDialogSession(session);
  bus.cancelDialogTransaction();

  assert.equal(session.cancelled, true);
  assert.equal(bus.hasActiveDialogTransaction(), false);
  assert.equal(bus.getDocument().revision, revBefore);
  assert.deepEqual(computeDocumentHashes(bus.getDocument()), hashesBefore);
  assert.equal(bus.getDocument().graph.beams[0]!.hM, 0.5);

  // Şimdi gerçekten onaylayalım ve CommandBus'a işlendiğini görelim
  bus.beginDialogTransaction("Kiriş Ayarları");
  let commitSession = createDialogSession(
    BEAM_11_DIALOG_SPEC,
    [beamEntityToDialogRecord(b1)],
    units,
  );
  commitSession = editDialogQuantityText(commitSession, "hM", "60");
  commitBeamDialogToCommandBus(bus, [b1], commitSession);
  bus.commitDialogTransaction();
  assert.equal(bus.getDocument().graph.beams[0]!.hM, 0.6);
  assert.equal(bus.getDocument().revision, revBefore + 1);
});

test("Kat Genel Ayarları (kg): kat yukarı/aşağı ekle, sil, kot hesabı, HYK, Rijit-X/Y ve Asansör/Makine Dairesi", () => {
  assert.equal(STORY_KG_DIALOG_SPEC.id, "story-kg");
  const doc = createEmptyDocumentV2({ floorHeightM: 3.0 });
  doc.graph.floors[0]!.liveLoadParticipationN = knownFact(0.3, "document");

  let rows = floorsToStoryRows(doc.graph.floors);
  assert.equal(rows.length, 1);
  assert.equal(rows[0]!.elevationM, 0);
  assert.equal(rows[0]!.topElevationM, 3.0);

  // Yukarı kat ekle (Varsayılan 3.20 m)
  rows = addStoryAbove(rows, "defaultHeight", 3.2);
  assert.equal(rows.length, 2);
  const topStory = rows.find((r) => r.index === 1);
  assert.ok(topStory);
  assert.equal(topStory.heightM, 3.2);
  assert.equal(topStory.elevationM, 3.0);
  assert.equal(topStory.topElevationM, 6.2);

  // Aşağı bodrum kat ekle (3.0 m) -> index = -1, Rijit-X/Y = true varsayılan bodrum
  rows = addStoryBelow(rows, "defaultHeight", 3.0);
  assert.equal(rows.length, 3);
  const basement = rows.find((r) => r.index === -1);
  assert.ok(basement);
  assert.equal(basement.isBasement, true);
  assert.equal(basement.isRigidX, true);
  assert.equal(basement.isRigidY, true);
  assert.equal(basement.elevationM, -3.0);
  assert.equal(basement.topElevationM, 0);

  // Bodrum katı sil -> 2 kat kalır
  rows = removeStoryById(rows, basement.id);
  assert.equal(rows.length, 2);

  // Son kalan tek kat silinemez (en az 1 kat değişmezi)
  const oneRow = removeStoryById(rows, topStory.id);
  assert.equal(oneRow.length, 1);
  assert.throws(() => removeStoryById(oneRow, oneRow[0]!.id));
});

test("Alt-diyalog İptal edildiğinde üst diyalog taslağı etkilenmez", () => {
  const units = createDefaultFourLayerUnitsV2();
  const b1 = makeBeam("b1", "K101", 0.25, 0.5, "center");
  let session = createDialogSession(BEAM_11_DIALOG_SPEC, [beamEntityToDialogRecord(b1)], units);
  session = editDialogQuantityText(session, "hM", "55");

  session = openChildDialogSession(session, "add-structural-component", [
    { componentName: "", componentType: "Betonarme", proportional: true, qualifier: "" },
  ]);
  session = updateDialogField(session, "componentName", "İptal Edilecek");
  session = cancelChildDialogSession(session);

  assert.equal(session.activeChild, null);
  assert.equal(session.pendingChildCommits.length, 0);
  assert.equal(session.quantityFields.hM?.canonicalSI, 0.55);
});

test("Aks Ayarları şeması 02-aks-ayarlari.json ile birebir 4 sekmeye ve koşullu alanlara sahiptir", () => {
  assert.equal(AXIS_DIALOG_SPEC.tabs.length, 4);
  assert.deepEqual(
    AXIS_DIALOG_SPEC.tabs.map((t) => t.label),
    ["Genel Ayarlar", "Etiket Ayarları", "Bilgi Yazısı", "Birimler"],
  );

  const units = createDefaultFourLayerUnitsV2();
  const axis: AxisEntityV2 = {
    id: "ax-1",
    nativeId: null,
    kind: "axis",
    name: "A",
    floorId: "floor-0",
    layer: "Aks",
    geometryKind: "line",
    start: { x: 0, y: 0 },
    end: { x: 10, y: 0 },
    orientation: "horizontal",
    labelSide: "both",
    extensionStartM: 1.0,
    extensionEndM: 1.0,
    isMinor: false,
    dwgProvenance: null,
  };

  let session = createDialogSession(AXIS_DIALOG_SPEC, [axisEntityToDialogRecord(axis)], units);
  assert.equal(isFieldVisibleInSession(session, "infoDistanceM"), false);
  assert.equal(isFieldVisibleInSession(session, "startBubbleOffsetXM"), true);

  // Sol/Alt balonu kapatınca offset alanları gizlenmeli; bilgi yazısını açınca görünmeli
  session = updateDialogField(session, "hasStartBubble", false);
  assert.equal(isFieldVisibleInSession(session, "startBubbleOffsetXM"), false);
  session = updateDialogField(session, "hasInfoText", true);
  assert.equal(isFieldVisibleInSession(session, "infoDistanceM"), true);

  // CommandBus üzerinden güncelleme
  const doc = createEmptyDocumentV2({ documentId: "doc-axis-dialog" });
  const bus = new CommandBus(doc);
  bus.applyCommand({ type: "UpsertEntity", entity: axis });
  bus.beginDialogTransaction("Aks Ayarları");
  session = editDialogQuantityText(session, "extensionStartM", "150"); // 150 cm = 1.5 m
  commitAxisDialogToCommandBus(bus, [axis], session);
  bus.commitDialogTransaction();
  assert.equal(bus.getDocument().graph.axes[0]!.extensionStartM, 1.5);
  assert.equal(bus.getDocument().graph.axes[0]!.labelSide, "end");
});

test("Kolon Ayarları şeması 11 sekmeye sahiptir ve Dikdörtgen/Daire (25 nokta)/Poligon koşullu alanlarını doğru yönetir", () => {
  assert.equal(COLUMN_DIALOG_SPEC.tabs.length, 11);
  assert.deepEqual(
    COLUMN_DIALOG_SPEC.tabs.map((t) => t.label),
    [
      "Genel Ayarlar",
      "Yazılar",
      "Statik/Betonarme",
      "TBDY 2018",
      "Sıcaklık Parametreleri",
      "Rijitlik Azaltılması",
      "Performans Analizi",
      "Mantolama",
      "Zımbalama-Döşeme",
      "Zımbalama-Temel",
      "Yapı Bileşenleri",
    ],
  );

  const units = createDefaultFourLayerUnitsV2();
  const col: ColumnEntityV2 = {
    id: "col-1",
    nativeId: null,
    kind: "column",
    name: "S01",
    floorId: "floor-0",
    materialId: "mat-c25",
    layer: "Kolon",
    sectionKind: "rect",
    position: { x: 0, y: 0 },
    bM: 0.3,
    hM: 0.7,
    rotationRad: 0,
    anchorMode: "center",
    eccentricityXM: 0.15,
    eccentricityYM: 0.35,
    worldLockedFaces: null,
    baseOffsetM: 0,
    topOffsetM: 0,
    heightOverrideM: null,
    leanXM: 0,
    leanYM: 0,
    support: { restrained: [true, true, true, true, true, true], stiffness: null },
    rebarLockDS: { mode: "auto" },
    dwgProvenance: null,
  };

  let session = createDialogSession(COLUMN_DIALOG_SPEC, [columnEntityToDialogRecord(col)], units);
  assert.equal(isFieldVisibleInSession(session, "bM"), true);
  assert.equal(isFieldVisibleInSession(session, "diameterM"), false);
  assert.equal(isFieldVisibleInSession(session, "circlePointCount"), false);

  // Daire kesite geçince diameterM ve circlePointCount görünür, bM/hM gizlenir
  session = updateDialogField(session, "sectionKind", "circle");
  assert.equal(isFieldVisibleInSession(session, "bM"), false);
  assert.equal(isFieldVisibleInSession(session, "diameterM"), true);
  assert.equal(isFieldVisibleInSession(session, "circlePointCount"), true);
  assert.equal(session.fieldStates.circlePointCount?.state, "uniform");
  if (session.fieldStates.circlePointCount?.state === "uniform") {
    assert.equal(session.fieldStates.circlePointCount.value, 25);
  }

  // CommandBus commit: dikdörtgen kolonda hM güncelleme
  const doc = createEmptyDocumentV2({ documentId: "doc-col-dialog" });
  const bus = new CommandBus(doc);
  bus.applyCommand({ type: "UpsertEntity", entity: col });
  bus.beginDialogTransaction("Kolon Ayarları");
  let rectSession = createDialogSession(COLUMN_DIALOG_SPEC, [columnEntityToDialogRecord(col)], units);
  rectSession = editDialogQuantityText(rectSession, "hM", "80"); // 80 cm = 0.8 m
  commitColumnDialogToCommandBus(bus, [col], rectSession);
  bus.commitDialogTransaction();
  assert.equal(bus.getDocument().graph.columns[0]!.hM, 0.8);
});

test("Perde Ayarları şeması 14 sekmeye (Atlas 13 + TBDY 2018) ve koşullu 4431 toprak/su yükü alanlarına sahiptir", () => {
  assert.equal(WALL_PANEL_DIALOG_SPEC.tabs.length, 14);
  assert.equal(WALL_PANEL_DIALOG_SPEC.tabs[0]?.label, "Genel Ayarlar");
  assert.ok(WALL_PANEL_DIALOG_SPEC.tabs.some((t) => t.label === "Statik/Betonarme"));
  assert.ok(WALL_PANEL_DIALOG_SPEC.tabs.some((t) => t.label === "TBDY 2018"));
  assert.ok(WALL_PANEL_DIALOG_SPEC.tabs.some((t) => t.label === "Donatı Tasarımı"));
  assert.ok(WALL_PANEL_DIALOG_SPEC.tabs.some((t) => t.label === "Zımbalama-Temel"));

  const units = createDefaultFourLayerUnitsV2();
  const wall: ShearWallEntityV2 = {
    id: "w-1",
    nativeId: null,
    kind: "shearWall",
    name: "P01",
    floorId: "floor-0",
    materialId: "mat-c25",
    layer: "Perde",
    start: { x: 0, y: 0 },
    end: { x: 2.5, y: 0 },
    thicknessM: 0.25,
    heightOverrideM: null,
    baseOffsetM: 0,
    topOffsetM: 0,
    align: "center",
    eccentricityM: 0,
    worldLockedFace: null,
    groupCoreId: "PG01",
    isShortHeadWall: false,
    isSubasman: false,
    isBasementPerimeter: false,
    soilWaterLoad4431: null,
    rebarLockDS: { mode: "auto" },
    dwgProvenance: null,
  };

  let session = createDialogSession(WALL_PANEL_DIALOG_SPEC, [shearWallEntityToDialogRecord(wall)], units);
  // 4431 alt alanları başta gizli
  assert.equal(isFieldVisibleInSession(session, "soilTopElevationM"), false);
  assert.equal(isFieldVisibleInSession(session, "waterTableElevationM"), false);

  // 4431 toprak yükü aç -> toprak kotu ve sürsarj görünür; su seviyesi hala gizli
  session = updateDialogField(session, "hasSoilWaterLoad4431", true);
  assert.equal(isFieldVisibleInSession(session, "soilTopElevationM"), true);
  assert.equal(isFieldVisibleInSession(session, "soilSurchargeKnM2"), true);
  assert.equal(isFieldVisibleInSession(session, "waterTableElevationM"), false);

  // Su yükü ekle (4437) aç -> su seviyesi (4433) görünür; kapatınca taslak temizlenir
  session = updateDialogField(session, "addWaterLoad4437", true);
  assert.equal(isFieldVisibleInSession(session, "waterTableElevationM"), true);
  session = editDialogQuantityText(session, "waterTableElevationM", "-1,5");
  session = updateDialogField(session, "addWaterLoad4437", false);
  assert.equal(isFieldVisibleInSession(session, "waterTableElevationM"), false);
  assert.equal(session.dirtyFieldIds.has("waterTableElevationM"), false);

  // CommandBus commit: subasman + kısa başlık + PG02 güncellemesi
  const doc = createEmptyDocumentV2({ documentId: "doc-wall-dialog" });
  const bus = new CommandBus(doc);
  bus.applyCommand({ type: "UpsertEntity", entity: wall });
  bus.beginDialogTransaction("Perde Ayarları");
  session = updateDialogField(session, "groupCoreId", "PG02");
  session = updateDialogField(session, "isSubasman", true);
  session = updateDialogField(session, "isShortHeadWall", true);
  commitShearWallDialogToCommandBus(bus, [wall], session);
  bus.commitDialogTransaction();
  const updated = bus.getDocument().graph.shearWalls[0]!;
  assert.equal(updated.groupCoreId, "PG02");
  assert.equal(updated.isSubasman, true);
  assert.equal(updated.isShortHeadWall, true);
});

test("6-Sekmeli Perde Boşluğu (02a/02b) v===0 kapı çentiği vs v>0 pencere iç halkası visibleWhen ve donatı kuralları", () => {
  assert.equal(WALL_OPENING_6TAB_DIALOG_SPEC.tabs.length, 6);
  assert.deepEqual(
    WALL_OPENING_6TAB_DIALOG_SPEC.tabs.map((t) => t.label),
    ["Tipler", "Yerleşim", "Çizim", "Boşluk Donatıları", "Birimler", "Yapı Bileşenleri"],
  );

  const units = createDefaultFourLayerUnitsV2();
  const doorOpening = createShearWallOpeningV2({
    id: "op-door-1",
    name: "K02",
    floorId: "floor-0",
    hostId: "w-1",
    uOffsetM: 0.6,
    vBottomM: 0,
    widthM: 0.9,
    heightM: 2.1,
  });

  // v === 0 (kapı): manuel donatı açılsa bile alt kenar (4496) ve alt köşe çaprazı GİZLİ kalmalı
  let doorSession = createDialogSession(
    WALL_OPENING_6TAB_DIALOG_SPEC,
    [shearWallOpeningToDialogRecord(doorOpening)],
    units,
  );
  doorSession = updateDialogField(doorSession, "autoCalculateRebar", false);
  doorSession = updateDialogField(doorSession, "diagonalBarsEnabled", true);
  assert.equal(isFieldVisibleInSession(doorSession, "topEdgeBandWidthM"), true);
  assert.equal(isFieldVisibleInSession(doorSession, "bottomEdgeEnabled"), false);
  assert.equal(isFieldVisibleInSession(doorSession, "bottomCornerDiagonalsEnabled"), false);

  // Kotu v = 120 cm (1.2 m > 0) yapınca pencere iç halkasına geçer ve alt kenar donatısı görünür!
  doorSession = editDialogQuantityText(doorSession, "vBottomM", "120");
  assert.equal(isFieldVisibleInSession(doorSession, "bottomEdgeEnabled"), true);
  assert.equal(isFieldVisibleInSession(doorSession, "bottomCornerDiagonalsEnabled"), true);

  // CommandBus commit: kapı -> pencere (interiorHole_vPos) dönüşümü
  const doc = createEmptyDocumentV2({ documentId: "doc-opening-dialog" });
  const bus = new CommandBus(doc);
  const hostWall: ShearWallEntityV2 = {
    id: "w-1",
    nativeId: null,
    kind: "shearWall",
    name: "P01",
    floorId: "floor-0",
    materialId: "mat-c25",
    layer: "Perde",
    start: { x: 0, y: 0 },
    end: { x: 4, y: 0 },
    thicknessM: 0.3,
    heightOverrideM: null,
    baseOffsetM: 0,
    topOffsetM: 0,
    align: "center",
    eccentricityM: 0,
    worldLockedFace: null,
    groupCoreId: null,
    isShortHeadWall: false,
    isSubasman: false,
    isBasementPerimeter: false,
    soilWaterLoad4431: null,
    rebarLockDS: { mode: "auto" },
    dwgProvenance: null,
  };
  bus.applyCommand({ type: "UpsertEntity", entity: hostWall });
  bus.applyCommand({ type: "UpsertEntity", entity: doorOpening });

  bus.beginDialogTransaction("Perde Boşluğu Ayarları");
  commitWallOpeningDialogToCommandBus(bus, doorOpening, doorSession);
  bus.commitDialogTransaction();
  const committedOpening = bus.getDocument().graph.openings[0]!;
  assert.equal(committedOpening.ownerKind, "shearWall");
  if (committedOpening.ownerKind === "shearWall") {
    assert.equal(committedOpening.vBottomM, 1.2);
    assert.equal(committedOpening.boundaryKind, "interiorHole_vPos");
    assert.equal(committedOpening.contourSplitMode, "interiorLoop");
  }
});

test("Döşeme Ayarları (SLAB_DIALOG_SPEC): 03-doseme-ayarlari.json birebir 9 sekme, Plak/Nervür/Kaset/Konsol visibleWhen ve 5-katmanlı ADR-045", () => {
  assert.equal(SLAB_DIALOG_SPEC.tabs.length, 9);
  assert.deepEqual(
    SLAB_DIALOG_SPEC.tabs.map((t) => t.label),
    [
      "Genel Ayarlar",
      "Dokular",
      "Yazılar",
      "Nervür",
      "Kaset",
      "Statik",
      "Sehim",
      "Hasır Donatı",
      "Yapı Bileşenleri",
    ],
  );

  const units = createDefaultFourLayerUnitsV2();
  const slab: SlabEntityV2 = {
    id: "d01",
    nativeId: null,
    kind: "slab",
    slabSystem: "plate",
    name: "D01",
    floorId: "floor-0",
    materialId: "mat-c25",
    layer: "Döşeme",
    contour: [
      { x: 0, y: 0 },
      { x: 5, y: 0 },
      { x: 5, y: 4 },
      { x: 0, y: 4 },
    ],
    boundaryElementIds: [],
    thicknessM: 0.15,
    topOffsetM: 0,
    cantileverEdges: [],
    deadFinishLoadKnM2: knownFact(1.76, "document"),
    liveLoadKnM2: knownFact(2.0, "document"),
    designAxisIds: [],
    openingIds: [],
    rebarLockDS: { mode: "auto" },
    dwgProvenance: null,
  };

  let session = createDialogSession(SLAB_DIALOG_SPEC, [slabEntityToDialogRecord(slab)], units);
  // Plak iken Nervür ve Kaset sekmeleri gizli olmalı
  assert.equal(isTabVisibleInSession(session, "nervur"), false);
  assert.equal(isTabVisibleInSession(session, "kaset"), false);
  assert.equal(isFieldVisibleInSession(session, "dwOverrideAreaKnM2"), false);

  // Nervür'e geçince Nervür sekmesi görünür, Kaset gizli kalır
  session = updateDialogField(session, "slabSystem", "ribbed");
  assert.equal(isTabVisibleInSession(session, "nervur"), true);
  assert.equal(isTabVisibleInSession(session, "kaset"), false);
  assert.equal(isFieldVisibleInSession(session, "ribWidthM"), true);

  // Kaset'e geçince Kaset görünür, Nervür gizlenir
  session = updateDialogField(session, "slabSystem", "waffle");
  assert.equal(isTabVisibleInSession(session, "nervur"), false);
  assert.equal(isTabVisibleInSession(session, "kaset"), true);
  assert.equal(isFieldVisibleInSession(session, "waffleSpacingYM"), true);

  // DW override açılıp sonra kapanınca gizlenen taslak temizlenmeli
  session = updateDialogField(session, "dwPartitionOverrideEnabled", true);
  assert.equal(isFieldVisibleInSession(session, "dwOverrideAreaKnM2"), true);
  session = editDialogQuantityText(session, "dwOverrideAreaKnM2", "1,5");
  session = updateDialogField(session, "dwPartitionOverrideEnabled", false);
  assert.equal(isFieldVisibleInSession(session, "dwOverrideAreaKnM2"), false);
  assert.equal(session.dirtyFieldIds.has("dwOverrideAreaKnM2"), false);

  // CommandBus commit: kalınlık 18 cm + plak sistemi
  const doc = createEmptyDocumentV2({ documentId: "doc-slab-dialog" });
  const bus = new CommandBus(doc);
  bus.applyCommand({ type: "UpsertEntity", entity: slab });
  bus.beginDialogTransaction("Döşeme Ayarları");
  let commitSession = createDialogSession(SLAB_DIALOG_SPEC, [slabEntityToDialogRecord(slab)], units);
  commitSession = editDialogQuantityText(commitSession, "thicknessM", "18");
  commitSession = updateDialogField(commitSession, "loadRecipeKey", "balcony");
  commitSlabDialogToCommandBus(bus, [slab], commitSession);
  bus.commitDialogTransaction();
  assert.equal(bus.getDocument().graph.slabs[0]!.thicknessM, 0.18);
  assert.equal(bus.getDocument().graph.slabs[0]!.liveLoadKnM2.value, 5.0);
});

test("Döşeme Boşluk Ayarları (SLAB_OPENING_DIALOG_SPEC): 01-yerlesmis-doseme-bosluk-ayarlari.json birebir 2 Ø 12 ve visibleWhen", () => {
  assert.equal(SLAB_OPENING_DIALOG_SPEC.id, "slab-opening-settings");
  assert.equal(SLAB_OPENING_DIALOG_SPEC.tabs.length, 2);
  assert.equal(SLAB_OPENING_DIALOG_SPEC.tabs[0]?.label, "Boşluk Donatısı");

  const units = createDefaultFourLayerUnitsV2();
  const slab: SlabEntityV2 = {
    id: "d01",
    nativeId: null,
    kind: "slab",
    slabSystem: "plate",
    name: "D01",
    floorId: "floor-0",
    materialId: "mat-c25",
    layer: "Döşeme",
    contour: [
      { x: 0, y: 0 },
      { x: 5, y: 0 },
      { x: 5, y: 5 },
      { x: 0, y: 5 },
    ],
    boundaryElementIds: [],
    thicknessM: 0.15,
    topOffsetM: 0,
    cantileverEdges: [],
    deadFinishLoadKnM2: knownFact(1.76, "document"),
    liveLoadKnM2: knownFact(2.0, "document"),
    designAxisIds: [],
    openingIds: ["op-1"],
    rebarLockDS: { mode: "auto" },
    dwgProvenance: null,
  };
  const opening: HorizontalOpeningEntityV2 = {
    id: "op-1",
    nativeId: null,
    kind: "opening",
    ownerKind: "slab",
    name: "DB01",
    floorId: "floor-0",
    hostId: "d01",
    polygonM: [
      { x: 1, y: 1 },
      { x: 1.6, y: 1 },
      { x: 1.6, y: 1.6 },
      { x: 1, y: 1.6 },
    ],
    minEdgeClearanceM: 1.0,
    affectsPunchingPerimeter: false,
    openingRebar: {
      enabled: true,
      barCountPerSide: 2,
      barDiameterMm: 12,
      anchorageLengthM: 0.6,
      diagonalBarsEnabled: false,
    },
    dwgProvenance: null,
  };

  let session = createDialogSession(
    SLAB_OPENING_DIALOG_SPEC,
    [slabOpeningToDialogRecord(opening)],
    units,
  );
  assert.equal(isFieldVisibleInSession(session, "barCountPerSide"), true);
  assert.equal(isFieldVisibleInSession(session, "barDiameterMm"), true);

  // Boşluk donatısı kapatıldığında adet/çap/bindirme gizlenmeli
  session = updateDialogField(session, "rebarEnabled", false);
  assert.equal(isFieldVisibleInSession(session, "barCountPerSide"), false);
  assert.equal(isFieldVisibleInSession(session, "anchorageLengthM"), false);

  // Tekrar açıp 3 Ø 14 ile CommandBus'a yazalım
  session = updateDialogField(session, "rebarEnabled", true);
  session = updateDialogField(session, "barCountPerSide", 3);
  session = updateDialogField(session, "barDiameterMm", "14");

  const doc = createEmptyDocumentV2({ documentId: "doc-slab-op-dialog" });
  const bus = new CommandBus(doc);
  bus.applyCommand({ type: "UpsertEntity", entity: slab });
  bus.applyCommand({ type: "UpsertEntity", entity: opening });
  bus.beginDialogTransaction("Döşeme Boşluk Ayarları");
  commitSlabOpeningDialogToCommandBus(bus, opening, session);
  bus.commitDialogTransaction();

  const updated = bus.getDocument().graph.openings[0]!;
  assert.equal(updated.ownerKind, "slab");
  assert.equal(updated.openingRebar.barCountPerSide, 3);
  assert.equal(updated.openingRebar.barDiameterMm, 14);
});

test("Bant Kiriş Ayarları (BAND_BEAM_DIALOG_SPEC): 08-bant-kiris-ayarlari.json birebir 1 sekme, 45 cm ve Δ=0 salt-okunur FEM kilidi", () => {
  assert.equal(BAND_BEAM_DIALOG_SPEC.tabs.length, 1);
  assert.equal(BAND_BEAM_DIALOG_SPEC.tabs[0]?.label, "Genel Ayarlar");

  const units = createDefaultFourLayerUnitsV2();
  const band: BandBeamEntityV2 = {
    id: "band-1",
    nativeId: null,
    kind: "band",
    bandType: "outer",
    name: "BAND01",
    floorId: "floor-0",
    materialId: "mat-c25",
    layer: "Bant Kiriş",
    start: { x: 0, y: 0 },
    end: { x: 5, y: 0 },
    bM: 0.45,
    hM: 0.2,
    femStiffnessContribution: 0,
    rebarLockDS: { mode: "auto" },
    dwgProvenance: null,
  };

  let session = createDialogSession(
    BAND_BEAM_DIALOG_SPEC,
    [bandBeamEntityToDialogRecord(band)],
    units,
  );

  // Δ=0 FEM rijitlik kilidi her zaman salt-okunur (readonly -> enabled=false)
  assert.equal(isFieldEnabledInSession(session, "femStiffnessContribution"), false);
  assert.equal(session.fieldStates.femStiffnessContribution?.state, "uniform");
  if (session.fieldStates.femStiffnessContribution?.state === "uniform") {
    assert.equal(session.fieldStates.femStiffnessContribution.value, 0);
  }

  // Atlas 08-bant-kiris-ayarlari.json: Kullanıcı tanımlı (2576) kapalıyken bM (1197) pasif, açınca aktif!
  assert.equal(isFieldEnabledInSession(session, "bM"), false);
  session = updateDialogField(session, "userDefined", true);
  assert.equal(isFieldEnabledInSession(session, "bM"), true);
  session = editDialogQuantityText(session, "bM", "50");

  const doc = createEmptyDocumentV2({ documentId: "doc-band-dialog" });
  const bus = new CommandBus(doc);
  bus.applyCommand({ type: "UpsertEntity", entity: band });
  bus.beginDialogTransaction("Bant Kiriş Ayarları");
  commitBandBeamDialogToCommandBus(bus, [band], session);
  bus.commitDialogTransaction();

  const committed = bus.getDocument().graph.bandBeams[0]!;
  assert.equal(committed.bM, 0.5);
  assert.equal(committed.femStiffnessContribution, 0);
});

test("Döşeme Hesap Aksı Ayarları (SLAB_CALC_AXIS_DIALOG_SPEC): X/Y yönü, düz+pilye/konsol ve çalışma mesafesi visibleWhen", () => {
  assert.equal(SLAB_CALC_AXIS_DIALOG_SPEC.tabs.length, 2);

  const units = createDefaultFourLayerUnitsV2();
  const axis: DesignAxisEntityV2 = {
    id: "ax-d01-x",
    nativeId: null,
    kind: "designAxis",
    ownerKind: "slab",
    hostId: "d01",
    floorId: "floor-0",
    name: "D01-AX1",
    direction: "x",
    axisIndex: 1,
    pointsM: [
      { x: 0, y: 2.5 },
      { x: 6, y: 2.5 },
    ],
    rebarMode: "topAndBottom",
    dwgProvenance: null,
  };

  let session = createDialogSession(
    SLAB_CALC_AXIS_DIALOG_SPEC,
    [designAxisEntityToDialogRecord(axis)],
    units,
  );
  assert.equal(isFieldVisibleInSession(session, "cantileverSide"), false);
  assert.equal(isFieldVisibleInSession(session, "workingDistanceLeftM"), false);

  // Konsol donatı tipine geçince konsol başlığı görünür
  session = updateDialogField(session, "rebarLayoutType", "cantilever");
  assert.equal(isFieldVisibleInSession(session, "cantileverSide"), true);
  // Manuel çalışma mesafesi açılınca sol/sağ mesafe alanları görünür
  session = updateDialogField(session, "workingDistanceMode", "manual");
  assert.equal(isFieldVisibleInSession(session, "workingDistanceLeftM"), true);

  const doc = createEmptyDocumentV2({ documentId: "doc-calc-axis-dialog" });
  const bus = new CommandBus(doc);
  bus.applyCommand({ type: "UpsertEntity", entity: axis });
  bus.beginDialogTransaction("Döşeme Hesap Aksı Ayarları");
  commitSlabCalcAxisDialogToCommandBus(bus, axis, session);
  bus.commitDialogTransaction();
  assert.equal(bus.getDocument().graph.designAxes[0]!.rebarMode, "cantilever");
});

test("Yük Tanımı Ayarları (LOAD_DEFINITION_DIALOG_SPEC): 10030 çizgisel/alansal/noktasal visibleWhen ve DW vs 10580 tek-rota causeId", () => {
  assert.equal(LOAD_DEFINITION_DIALOG_SPEC.tabs.length, 2);

  const units = createDefaultFourLayerUnitsV2();
  const lineLoad: LoadEntityV2 = {
    id: "load-1",
    kind: "load",
    name: "Bölme Duvarı Çizgisel",
    floorId: "floor-0",
    route: "10030",
    causeId: "wall-corridor-1",
    loadCase: "G",
    targetEntityId: "d01",
    magnitudeSI: knownFact(9.80665, "user"),
    unitSI: "kN/m",
    lineSegmentM: { start: { x: 1, y: 1 }, end: { x: 4, y: 1 } },
  };

  let session = createDialogSession(
    LOAD_DEFINITION_DIALOG_SPEC,
    [loadEntityToDialogRecord(lineLoad)],
    units,
  );

  // Başlangıçta çizgisel: 10030 G/Q görünür, alansal ve noktasal gizli
  assert.equal(isFieldVisibleInSession(session, "deadLineLoadKnPerM"), true);
  assert.equal(isFieldVisibleInSession(session, "deadAreaLoadKnM2"), false);
  assert.equal(isFieldVisibleInSession(session, "deadPointLoadKn"), false);

  // Noktasal yüke geç -> yalnız noktasal alanlar görünür
  session = updateDialogField(session, "loadGeometryType", "point");
  assert.equal(isFieldVisibleInSession(session, "deadLineLoadKnPerM"), false);
  assert.equal(isFieldVisibleInSession(session, "deadPointLoadKn"), true);

  // Alansal yüke geç -> yalnız alansal alanlar görünür
  session = updateDialogField(session, "loadGeometryType", "area");
  assert.equal(isFieldVisibleInSession(session, "deadAreaLoadKnM2"), true);
  assert.equal(isFieldVisibleInSession(session, "deadPointLoadKn"), false);

  // Tek-rota sekmesi: 10030 -> DW rota geçişi CommandBus üzerinden tek atomik batch ile yapılır
  const doc = createEmptyDocumentV2({ documentId: "doc-load-dialog" });
  const bus = new CommandBus(doc);
  const slab: SlabEntityV2 = {
    id: "d01",
    nativeId: null,
    kind: "slab",
    slabSystem: "plate",
    name: "D01",
    floorId: "floor-0",
    materialId: "mat-c25",
    layer: "Döşeme",
    contour: [
      { x: 0, y: 0 },
      { x: 5, y: 0 },
      { x: 5, y: 5 },
      { x: 0, y: 5 },
    ],
    boundaryElementIds: [],
    thicknessM: 0.15,
    topOffsetM: 0,
    cantileverEdges: [],
    deadFinishLoadKnM2: knownFact(1.76, "document"),
    liveLoadKnM2: knownFact(2.0, "document"),
    designAxisIds: [],
    openingIds: [],
    rebarLockDS: { mode: "auto" },
    dwgProvenance: null,
  };
  bus.applyCommand({ type: "UpsertEntity", entity: slab });
  bus.applyCommand({ type: "UpsertEntity", entity: lineLoad });

  let switchSession = createDialogSession(
    LOAD_DEFINITION_DIALOG_SPEC,
    [loadEntityToDialogRecord(lineLoad)],
    units,
  );
  switchSession = updateDialogField(switchSession, "partitionWallRoute", "DW");
  assert.equal(isFieldVisibleInSession(switchSession, "dwOverrideAreaKnM2"), true);
  assert.equal(isFieldVisibleInSession(switchSession, "wallHeightM"), false);
  switchSession = editDialogQuantityText(switchSession, "dwOverrideAreaKnM2", "1,4");

  bus.beginDialogTransaction("Yük Tanımı");
  commitLoadDefinitionDialogToCommandBus(bus, lineLoad, switchSession);
  bus.commitDialogTransaction();

  assert.equal(bus.getDocument().graph.loads.length, 1);
  assert.equal(bus.getDocument().graph.loads[0]!.route, "dw_override");
  assert.equal(bus.getDocument().graph.loads[0]!.causeId, "wall-corridor-1");
});

test("Radye Ayarları (RAFT_DIALOG_SPEC): 03-radye-temel-ayarlari.json birebir 5 sekme, 55 cm, 30 cm ampatman, Ø14, zımbalama & CommandBus", () => {
  assert.equal(RAFT_DIALOG_SPEC.tabs.length, 5);
  assert.deepEqual(
    RAFT_DIALOG_SPEC.tabs.map((t) => t.label),
    ["Genel Ayarlar", "Dokular", "Yazılar", "Statik", "Yapı Bileşenleri"],
  );

  const units = createDefaultFourLayerUnitsV2();
  const raft: RaftFoundationV2 = {
    id: "raft-1",
    nativeId: null,
    kind: "foundation",
    foundationKind: "raft",
    name: "RD01",
    floorId: "floor-0",
    materialId: "mat-c25",
    layer: "Radye",
    contour: [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 5 }, { x: 0, y: 5 }],
    thicknessM: 0.55,
    ampatmanM: 0.3,
    meshTargetM: 0.5,
    momentAngleDeg: 0,
    subgradeReactionKoKnM3: knownFact(32000, "user"),
    bearingCapacityQtKnM2: knownFact(275, "user"),
    isBeamSupported: false,
    designAxisIds: [],
    openingIds: [],
    rebarLockDS: { mode: "auto" },
    dwgProvenance: null,
  };

  let session = createDialogSession(RAFT_DIALOG_SPEC, [raftEntityToDialogRecord(raft)], units);
  assert.equal(session.quantityFields.thicknessM?.canonicalSI, 0.55);
  assert.equal(session.quantityFields.ampatmanM?.canonicalSI, 0.3);
  assert.equal(isFieldVisibleInSession(session, "punchingRebarType"), true);

  session = updateDialogField(session, "punchingCheckEnabled", false);
  assert.equal(isFieldVisibleInSession(session, "punchingRebarType"), false);
  session = editDialogQuantityText(session, "thicknessM", "60");
  session = updateDialogField(session, "isBeamSupported", true);

  const doc = createEmptyDocumentV2({ documentId: "doc-raft-dialog" });
  const bus = new CommandBus(doc);
  bus.applyCommand({ type: "UpsertEntity", entity: raft });
  bus.beginDialogTransaction("Radye Ayarları");
  commitRaftDialogToCommandBus(bus, [raft], session);
  bus.commitDialogTransaction();

  const updated = bus.getDocument().graph.foundations[0]!;
  assert.equal(updated.foundationKind, "raft");
  if (updated.foundationKind === "raft") {
    assert.equal(updated.thicknessM, 0.6);
    assert.equal(updated.isBeamSupported, true);
  }
});

test("Sürekli Temel Ayarları (CONTINUOUS_FOOTING_DIALOG_SPEC): 07-surekli-temel-ayarlari.json birebir 5 sekme, kaçıklık/pilye visibleWhen & CommandBus", () => {
  assert.equal(CONTINUOUS_FOOTING_DIALOG_SPEC.tabs.length, 5);
  assert.deepEqual(
    CONTINUOUS_FOOTING_DIALOG_SPEC.tabs.map((t) => t.label),
    ["Genel Ayarlar", "Yazılar", "Statik", "Yükler", "Yapı Bileşenleri"],
  );

  const units = createDefaultFourLayerUnitsV2();
  const cf: ContinuousFoundationV2 = {
    id: "cf-1",
    nativeId: null,
    kind: "foundation",
    foundationKind: "continuous",
    name: "TK01",
    floorId: "floor-0",
    materialId: "mat-c25",
    layer: "Sürekli Temel",
    start: { x: 0, y: 0 },
    end: { x: 5, y: 0 },
    widthM: 0.5,
    heightM: 0.55,
    eccentricityM: 0,
    ampatmanLeftM: 0.2,
    ampatmanRightM: 0.2,
    rebarLockDS: { mode: "auto" },
    dwgProvenance: null,
  };

  let session = createDialogSession(
    CONTINUOUS_FOOTING_DIALOG_SPEC,
    [continuousFootingEntityToDialogRecord(cf)],
    units,
  );
  assert.equal(isFieldVisibleInSession(session, "eccentricityM"), false);
  assert.equal(isFieldVisibleInSession(session, "bentUpAngleDeg"), true);
  assert.equal(isFieldEnabledInSession(session, "wallHeightM"), false);

  session = updateDialogField(session, "eccentricityMode", "custom");
  assert.equal(isFieldVisibleInSession(session, "eccentricityM"), true);
  session = updateDialogField(session, "noBentUpDesign", true);
  assert.equal(isFieldVisibleInSession(session, "bentUpAngleDeg"), false);
  session = editDialogQuantityText(session, "widthM", "65");
  session = editDialogQuantityText(session, "ampatmanLeftM", "30");

  const doc = createEmptyDocumentV2({ documentId: "doc-cf-dialog" });
  const bus = new CommandBus(doc);
  bus.applyCommand({ type: "UpsertEntity", entity: cf });
  bus.beginDialogTransaction("Sürekli Temel Ayarları");
  commitContinuousFootingDialogToCommandBus(bus, [cf], session);
  bus.commitDialogTransaction();

  const updated = bus.getDocument().graph.foundations[0]!;
  assert.equal(updated.foundationKind, "continuous");
  if (updated.foundationKind === "continuous") {
    assert.equal(updated.widthM, 0.65);
    assert.equal(updated.ampatmanLeftM, 0.3);
  }
});

test("Tekil Temel 211001 Ayarları (PAD_FOOTING_DIALOG_SPEC): 08-tekil-temel-ayarlari.json birebir 3 sekme, kolon bağlantısı & CommandBus", () => {
  assert.equal(PAD_FOOTING_DIALOG_SPEC.tabs.length, 3);
  assert.deepEqual(
    PAD_FOOTING_DIALOG_SPEC.tabs.map((t) => t.label),
    ["Genel Ayarlar", "İleri Ayarlar", "Yapı Bileşenleri"],
  );

  const units = createDefaultFourLayerUnitsV2();
  const pad: IsolatedFoundationV2 = {
    id: "pad-1",
    nativeId: null,
    kind: "foundation",
    foundationKind: "isolated",
    name: "T001",
    floorId: "floor-0",
    materialId: "mat-c25",
    layer: "Tekil Temel",
    columnId: "col-s01",
    position: { x: 0, y: 0 },
    lxM: 1.5,
    lyM: 1.5,
    heightM: 0.4,
    rotationRad: 0,
    rebarLockDS: { mode: "auto" },
    dwgProvenance: null,
  };

  let session = createDialogSession(
    PAD_FOOTING_DIALOG_SPEC,
    [padFootingEntityToDialogRecord(pad)],
    units,
  );
  assert.equal(isFieldVisibleInSession(session, "columnId"), true);
  assert.equal(isFieldVisibleInSession(session, "frameDistanceM"), true);

  session = updateDialogField(session, "hasInnerFrame", false);
  assert.equal(isFieldVisibleInSession(session, "frameDistanceM"), false);
  session = editDialogQuantityText(session, "lxM", "180");
  session = editDialogQuantityText(session, "heightM", "50");

  const doc = createEmptyDocumentV2({ documentId: "doc-pad-dialog" });
  const bus = new CommandBus(doc);
  bus.applyCommand({ type: "UpsertEntity", entity: pad });
  bus.beginDialogTransaction("Tekil Temel Ayarları");
  commitPadFootingDialogToCommandBus(bus, [pad], session);
  bus.commitDialogTransaction();

  const updated = bus.getDocument().graph.foundations[0]!;
  assert.equal(updated.foundationKind, "isolated");
  if (updated.foundationKind === "isolated") {
    assert.equal(updated.lxM, 1.8);
    assert.equal(updated.heightM, 0.5);
  }
});

test("Temel Bağ Kirişi Ayarları (TIE_BEAM_DIALOG_SPEC): 09-temel-bag-kirisi-ayarlari.json birebir 4 sekme & CommandBus", () => {
  assert.equal(TIE_BEAM_DIALOG_SPEC.tabs.length, 4);
  assert.deepEqual(
    TIE_BEAM_DIALOG_SPEC.tabs.map((t) => t.label),
    ["Genel Ayarlar", "Yazılar", "Statik/Betonarme", "Yapı Bileşenleri"],
  );

  const units = createDefaultFourLayerUnitsV2();
  const tb: TieBeamFoundationV2 = {
    id: "tb-1",
    nativeId: null,
    kind: "foundation",
    foundationKind: "tieBeam",
    name: "BK01",
    floorId: "floor-0",
    materialId: "mat-c25",
    layer: "Bağ Kirişi",
    start: { x: 0, y: 0 },
    end: { x: 5, y: 0 },
    bM: 0.3,
    hM: 0.5,
    topOffsetM: 0,
    rebarLockDS: { mode: "auto" },
    dwgProvenance: null,
  };

  let session = createDialogSession(
    TIE_BEAM_DIALOG_SPEC,
    [tieBeamEntityToDialogRecord(tb)],
    units,
  );
  assert.equal(isFieldVisibleInSession(session, "sizeOffsetXM"), false);
  session = updateDialogField(session, "combineNameAndSize", false);
  assert.equal(isFieldVisibleInSession(session, "sizeOffsetXM"), true);
  session = editDialogQuantityText(session, "bM", "35");
  session = editDialogQuantityText(session, "hM", "55");

  const doc = createEmptyDocumentV2({ documentId: "doc-tb-dialog" });
  const bus = new CommandBus(doc);
  bus.applyCommand({ type: "UpsertEntity", entity: tb });
  bus.beginDialogTransaction("Temel Bağ Kirişi Ayarları");
  commitTieBeamDialogToCommandBus(bus, [tb], session);
  bus.commitDialogTransaction();

  const updated = bus.getDocument().graph.foundations[0]!;
  assert.equal(updated.foundationKind, "tieBeam");
  if (updated.foundationKind === "tieBeam") {
    assert.ok(Math.abs(updated.bM - 0.35) < 1e-9);
    assert.ok(Math.abs(updated.hM - 0.55) < 1e-9);
  }
});

test("Merdiven Ayarları (STAIR_DIALOG_SPEC): 7 sekme, 39 .stm kataloğu + Rota, 15 cm Ø14, 2323 uyarısı & 2298 hesap aksı alt-diyaloğu", () => {
  assert.equal(STAIR_DIALOG_SPEC.tabs.length, 7);
  assert.equal(STAIR_STM_CATALOG_OPTIONS.length, 39);

  const units = createDefaultFourLayerUnitsV2();
  const stair: StairEntityV2 = {
    id: "st-1",
    nativeId: null,
    kind: "stair",
    name: "M01",
    floorId: "floor-0",
    materialId: "mat-c25",
    layer: "Merdiven",
    creationMode: "stmTemplate",
    stmTemplateName: "merdiven7.stm",
    routePolygonM: null,
    origin: { x: 0, y: 0 },
    rotationRad: 0,
    slabThicknessM: 0.15,
    mainBarDiaMm: 14,
    smartConnect2323: false,
    analysisMode: "withStructure",
    areas: [
      {
        id: "a1",
        name: "KOL1",
        role: "flight",
        deadFinishLoadKnM2: knownFact(1.96, "user"),
        liveLoadKnM2: knownFact(3.43, "user"),
        riserCount: 8,
        riseM: 0.175,
        treadM: 0.28,
      },
    ],
    edgeSupports: [{ edgeIndex: 0, condition: "connectedToElement", connectedElementId: null }],
    designAxisIds: ["ax-1", "ax-2", "ax-3", "ax-4", "ax-5", "ax-6"],
    rebarLockDS: { mode: "auto" },
    dwgProvenance: null,
  };

  let session = createDialogSession(STAIR_DIALOG_SPEC, [stairEntityToDialogRecord(stair)], units);
  assert.equal(isFieldVisibleInSession(session, "stmTemplateName"), true);
  assert.equal(isFieldVisibleInSession(session, "smartConnect2323Warning"), false);

  // 2323 açılınca uyarı bandı görünür
  session = updateDialogField(session, "smartConnect2323", true);
  assert.equal(isFieldVisibleInSession(session, "smartConnect2323Warning"), true);
  session = updateDialogField(session, "smartConnect2323", false);

  // Rota moduna geçince .stm listesi gizlenir, rota bilgi bandı açılır
  session = updateDialogField(session, "creationMode", "route");
  assert.equal(isFieldVisibleInSession(session, "stmTemplateName"), false);
  assert.equal(isFieldVisibleInSession(session, "routeModeBanner"), true);

  // 2298 "Sadece kendi alanı için" alt diyaloğu
  session = openChildDialogSession(session, "stair-calc-axis-params", [
    { createSection: true, onlyOwnArea2298: false },
  ]);
  assert.equal(isFieldVisibleInSession(session.activeChild!, "onlyOwnArea2298"), true);
  session = updateDialogField(session, "onlyOwnArea2298", true);
  session = commitChildDialogSession(session);
  assert.equal(session.pendingChildCommits[0]?.patch.onlyOwnArea2298, true);

  // CommandBus commit
  session = editDialogQuantityText(session, "slabThicknessM", "16");
  const doc = createEmptyDocumentV2({ documentId: "doc-stair-dialog" });
  const bus = new CommandBus(doc);
  bus.applyCommand({ type: "UpsertEntity", entity: stair });
  bus.beginDialogTransaction("Merdiven Ayarları");
  commitStairDialogToCommandBus(bus, [stair], session);
  bus.commitDialogTransaction();
  assert.equal(bus.getDocument().graph.stairs[0]!.slabThicknessM, 0.16);
});

test("Merdiven Mesnet Koşullarını Belirle (STAIR_SUPPORT_MODELESS_SPEC): 01a/01b/01c gerçek 3 durumlu modeless enabledWhen & CommandBus", () => {
  assert.equal(STAIR_SUPPORT_MODELESS_SPEC.tabs.length, 1);
  const units = createDefaultFourLayerUnitsV2();

  // Durum 1 (01a): pasif — tüm mesnet kontrolleri ve 3480 uzaklık pasif!
  const passiveSession = createDialogSession(
    STAIR_SUPPORT_MODELESS_SPEC,
    [createStairSupportModelessRecord("passive", 0)],
    units,
  );
  assert.equal(isFieldVisibleInSession(passiveSession, "passiveNotice"), true);
  assert.equal(isFieldEnabledInSession(passiveSession, "preventTranslation1683"), false);
  assert.equal(isFieldEnabledInSession(passiveSession, "preventRotation1684"), false);
  assert.equal(isFieldEnabledInSession(passiveSession, "connectedToShearWalls1688"), false);
  assert.equal(isFieldEnabledInSession(passiveSession, "supportDistanceM3480"), false);

  // Durum 2 (01b): Yapı ile birlikte — 1685..1691 & 3480 (0.25 m) aktif, 1683/1684 pasif!
  const withStructSession = createDialogSession(
    STAIR_SUPPORT_MODELESS_SPEC,
    [createStairSupportModelessRecord("withStructure", 1)],
    units,
  );
  assert.equal(isFieldVisibleInSession(withStructSession, "passiveNotice"), false);
  assert.equal(isFieldEnabledInSession(withStructSession, "connectedToShearWalls1688"), true);
  assert.equal(isFieldEnabledInSession(withStructSession, "fixedSupport1691"), true);
  assert.equal(isFieldEnabledInSession(withStructSession, "supportDistanceM3480"), true);
  assert.equal(withStructSession.quantityFields.supportDistanceM3480?.canonicalSI, 0.25);
  assert.equal(isFieldEnabledInSession(withStructSession, "preventTranslation1683"), false);

  // Durum 3 (01c): Yapıdan bağımsız — 1683/1684 aktif, 1691/3480 pasif!
  let indepSession = createDialogSession(
    STAIR_SUPPORT_MODELESS_SPEC,
    [createStairSupportModelessRecord("independent", 0)],
    units,
  );
  assert.equal(isFieldEnabledInSession(indepSession, "preventTranslation1683"), true);
  assert.equal(isFieldEnabledInSession(indepSession, "preventRotation1684"), true);
  assert.equal(isFieldEnabledInSession(indepSession, "fixedSupport1691"), false);
  assert.equal(isFieldEnabledInSession(indepSession, "supportDistanceM3480"), false);

  // CommandBus uygulaması
  const doc = createEmptyDocumentV2({ documentId: "doc-stair-support-modeless" });
  const bus = new CommandBus(doc);
  const stair: StairEntityV2 = {
    id: "st-m1",
    nativeId: null,
    kind: "stair",
    name: "M01",
    floorId: "floor-0",
    materialId: "mat-c25",
    layer: "Merdiven",
    creationMode: "stmTemplate",
    stmTemplateName: "default.stm",
    routePolygonM: null,
    origin: { x: 0, y: 0 },
    rotationRad: 0,
    slabThicknessM: 0.15,
    mainBarDiaMm: 14,
    smartConnect2323: false,
    analysisMode: "withStructure",
    areas: [],
    edgeSupports: [{ edgeIndex: 0, condition: "free", connectedElementId: null }],
    designAxisIds: [],
    rebarLockDS: { mode: "auto" },
    dwgProvenance: null,
  };
  bus.applyCommand({ type: "UpsertEntity", entity: stair });

  // Pasif durumda hiçbir şey değişmez
  assert.equal(applyStairSupportModelessToCommandBus(bus, stair, passiveSession), null);

  // Yapıdan bağımsız: öteleme + dönme önlenmiş -> fixed
  indepSession = updateDialogField(indepSession, "preventRotation1684", true);
  const applied = applyStairSupportModelessToCommandBus(bus, stair, indepSession);
  assert.ok(applied);
  assert.equal(applied.analysisMode, "independent");
  assert.equal(applied.edgeSupports[0]!.condition, "fixed");
});

// ============================================================================
// T-F6.1: Faz 6 Kalan ideCAD Ayar Şemaları & Modalları Testleri
// ============================================================================

test("16-Sekmeli Donatı Seçimi Havuzu (REBAR_POOL_16_DIALOG_SPEC): gerçek Atlas sırası, 17 SI çapı ve ADR-057 3-çap reçetesi", () => {
  assert.equal(REBAR_POOL_16_DIALOG_SPEC.tabs.length, 16);
  assert.equal(SI_REBAR_DIAMETER_CATALOG.length, 17);
  assert.deepEqual(
    REBAR_POOL_16_DIALOG_SPEC.tabs.map((t) => t.label),
    [
      "Donatı Tipleri",
      "Kolon",
      "Kiriş",
      "Perde",
      "Subasman Perdesi",
      "Döşeme",
      "Nervür-Kaset",
      "Sürekli Temel",
      "Radye Temel",
      "Tekil Temel",
      "Temel Bağ Kirişi",
      "Merdiven",
      "Kabuk",
      "Kazık",
      "İstinat Duvarı",
      "Kuyu Temel",
    ],
  );

  const adr = buildAdr057RebarPoolPatch();
  assert.deepEqual(adr.diametersMm, [8, 10, 14]);
  assert.deepEqual(adr.rebarPoolTabs.beam.allowedDiametersMm.value, [8, 10, 14]);
  assert.deepEqual(adr.rebarPoolTabs.column.allowedDiametersMm.value, [8, 10, 14]);
  assert.deepEqual(adr.rebarPoolTabs.slab.allowedDiametersMm.value, [8, 10]);
  assert.deepEqual(adr.rebarPoolTabs.raft.allowedDiametersMm.value, [10, 14]);
  assert.equal(adr.rebarPoolTabs.beam.preferredStirrupDiaMm.value, 8);

  // Sınır vakası: geçersiz çaplar ayıklanır, tekrarlar tekilleştirilir
  assert.deepEqual(parseDiameterListText("14, 8, 99, 10, 14, -5"), [8, 10, 14]);
});

test("Donatı Havuzu oturumu: ADR-057 tek-tık yaması ve birim değişimi (cm -> mm) canonicalSI koruması", () => {
  const doc = createEmptyDocumentV2({ documentId: "doc-rebar-pool-16" });
  const units = createDefaultFourLayerUnitsV2();
  let session = createDialogSession(
    REBAR_POOL_16_DIALOG_SPEC,
    [rebarPoolToDialogRecord(doc.graph.rebarPool)],
    units,
  );

  assert.equal(session.quantityFields.kiris__maxSpacingM?.canonicalSI, 0.2);
  const mmUnits = createDefaultFourLayerUnitsV2();
  mmUnits.inputWork.section = "mm";
  session = switchDialogUnits(session, mmUnits);
  assert.equal(session.quantityFields.kiris__maxSpacingM?.canonicalSI, 0.2);

  session = updateDialogField(session, "applyAdr057Preset", true);
  session = editDialogQuantityText(session, "kiris__maxSpacingM", "150"); // 150 mm = 0.15 m
  const compiled = compileDialogCommitPatch(session);
  assert.equal(compiled.valid, true);

  const nextPool = applyRebarPoolDialogPatch(doc.graph.rebarPool, compiled.patch);
  assert.deepEqual(nextPool.tabs.beam.allowedDiametersMm.value, [8, 10, 14]);
  assert.equal(nextPool.tabs.beam.maxSpacingM.value, 0.15);
  assert.deepEqual(nextPool.tabs.slab.allowedDiametersMm.value, [8, 10]);
});

test("15+2 Betonarme Parametreleri (RC_PARAMS_15_CATALOG): 15 çekirdek + Kubbe/Tonoz + Kuyu Temel ve ADR-045 varsayılanları", () => {
  assert.equal(RC_PARAMS_CORE_15_KEYS.length, 15);
  assert.equal(RC_PARAMS_EXTRA_2_KEYS.length, 2);
  assert.equal(Object.keys(RC_PARAMS_15_CATALOG).length, 17);

  // Her şema geçerli bir DialogSpec ve en az 1 sekme taşımalı
  for (const key of [...RC_PARAMS_CORE_15_KEYS, ...RC_PARAMS_EXTRA_2_KEYS]) {
    const spec = RC_PARAMS_15_CATALOG[key];
    assert.ok(spec, `Eksik RC parametre şeması: ${key}`);
    assert.ok(spec.tabs.length >= 1);
    assert.ok(spec.tabs[0]!.fields.length >= 4);
  }

  // Gerçek Atlas + ADR-045 değerleri
  assert.equal(ADR_045_RC_PARAM_DEFAULTS.column.coverM, 0.04);
  assert.equal(ADR_045_RC_PARAM_DEFAULTS.column.minRatioPct, 1.0);
  assert.equal(ADR_045_RC_PARAM_DEFAULTS.column.maxRatioPct, 4.0);
  assert.equal(ADR_045_RC_PARAM_DEFAULTS.slab.coverM, 0.02);
  assert.equal(ADR_045_RC_PARAM_DEFAULTS.raft.coverM, 0.065);
  assert.equal(ADR_045_RC_PARAM_DEFAULTS.domeVault.coverM, 0.03);
  assert.equal(ADR_045_RC_PARAM_DEFAULTS.caissonFoundation.coverM, 0.065);
});

test("Kubbe/Tonoz ve Kuyu Temel RC parametre diyalogları: oturum, paspayı SI dönüşümü ve negatif sınır kontrolü", () => {
  const units = createDefaultFourLayerUnitsV2();

  let domeSession = createDialogSession(
    RC_PARAMS_15_CATALOG.domeVault,
    [getRcParamDefaultRecord("domeVault")],
    units,
  );
  assert.equal(domeSession.quantityFields.coverM?.canonicalSI, 0.03);
  domeSession = updateDialogField(domeSession, "minRatioPct", -2); // min=0 ihlali
  const invalidDome = compileDialogCommitPatch(domeSession);
  assert.equal(invalidDome.valid, false);
  assert.ok(invalidDome.errors.minRatioPct);

  let caissonSession = createDialogSession(
    RC_PARAMS_15_CATALOG.caissonFoundation,
    [getRcParamDefaultRecord("caissonFoundation")],
    units,
  );
  assert.equal(caissonSession.quantityFields.coverM?.canonicalSI, 0.065);
  caissonSession = editDialogQuantityText(caissonSession, "coverM", "7,5"); // 7.5 cm = 0.075 m
  const validCaisson = compileDialogCommitPatch(caissonSession);
  assert.equal(validCaisson.valid, true);
  assert.equal(validCaisson.patch.coverM, 0.075);
});

test("11-Sekmeli Analiz Ayarları (ANALYSIS_SETTINGS_11_DIALOG_SPEC): 11 sekme, 15+4 adım sihirbaz tetikleyicileri, Katman-3 rozeti ve CommandBus", () => {
  assert.equal(ANALYSIS_SETTINGS_11_DIALOG_SPEC.tabs.length, 11);
  assert.deepEqual(
    ANALYSIS_SETTINGS_11_DIALOG_SPEC.tabs.map((t) => t.label),
    [
      "Genel Ayarlar",
      "TBDY 2018 Seçenekleri",
      "Tasarım Spektrumu - TBDY 2018",
      "Aşamalı İnşaat Hesabı",
      "Sıcaklık Yükleri",
      "Rüzgar Yükü",
      "Temel - Zemin",
      "Yük - Güvenlik",
      "Çelik Tasarım Seçenekleri",
      "Güçlendirme",
      "Diğer",
    ],
  );

  // Sihirbaz başlatıcı alt-diyalogları
  assert.ok(ANALYSIS_SETTINGS_11_DIALOG_SPEC.childDialogs?.["tbdy-wizard-15-launcher"]);
  assert.ok(ANALYSIS_SETTINGS_11_DIALOG_SPEC.childDialogs?.["spectrum-wizard-4-launcher"]);

  const doc = createEmptyDocumentV2({ documentId: "doc-analysis-11" });
  const bus = new CommandBus(doc);
  const units = doc.graph.units;

  // Katman-3 source rozeti doğrulaması
  const badge = formatLayer3SourceBadge(doc.graph.analysisSettings.tabs.tbdySeismic.ss);
  assert.ok(badge.includes("Katman-3"));
  assert.ok(badge.includes("source=document"));

  let session = createDialogSession(
    ANALYSIS_SETTINGS_11_DIALOG_SPEC,
    [analysisSettingsToDialogRecord(doc.graph.analysisSettings)],
    units,
  );
  // Yarı rijit iken döşeme deprem seçeneği görünür, tam rijitte gizlenir
  assert.equal(isFieldVisibleInSession(session, "slabSeismicDesign"), true);
  session = updateDialogField(session, "diaphragmMode", "rigid");
  assert.equal(isFieldVisibleInSession(session, "slabSeismicDesign"), false);

  // TBDY 2018 Sihirbazı (15 Adım) alt diyaloğu açılıp kapatılabilmeli
  session = openChildDialogSession(session, "tbdy-wizard-15-launcher", [{ launchWizardMode: "full" }]);
  assert.equal(session.activeChild?.spec.id, "tbdy-wizard-15-launcher");
  session = cancelChildDialogSession(session);

  // R/D ve Temel-Zemin güncellemesi CommandBus'a yazılmalı
  session = updateDialogField(session, "bks", "2");
  session = updateDialogField(session, "rCoefficientX", 8);
  session = updateDialogField(session, "koKnM3", 35000);

  bus.beginDialogTransaction("Analiz Ayarları");
  commitAnalysisSettingsDialogToCommandBus(bus, doc.graph.analysisSettings, session);
  bus.commitDialogTransaction();

  const updated = bus.getDocument().graph.analysisSettings.tabs;
  assert.equal(updated.diaphragm.mode.value, "rigid");
  assert.equal(updated.tbdySeismic.bks.value, 2);
  assert.equal(updated.tbdySeismic.importanceI.value, 1.2);
  assert.equal(updated.tbdySeismic.rCoefficientX.value, 8);
  assert.equal(updated.tbdySeismic.rCoefficientX.source, "user");
  assert.equal(updated.foundationSoil.koKnM3.value, 35000);
});

test("Analiz Ayarları kapsam dışı sekmeler (Çelik & Güçlendirme): Kapsam Dışı rozeti ve salt-okunur koruma", () => {
  const steelTab = ANALYSIS_SETTINGS_11_DIALOG_SPEC.tabs.find((t) => t.id === "steel-out-of-scope");
  const retrofitTab = ANALYSIS_SETTINGS_11_DIALOG_SPEC.tabs.find((t) => t.id === "retrofit-out-of-scope");
  assert.equal(steelTab?.badge, "Kapsam Dışı");
  assert.equal(retrofitTab?.badge, "Kapsam Dışı");

  const doc = createEmptyDocumentV2();
  const session = createDialogSession(
    ANALYSIS_SETTINGS_11_DIALOG_SPEC,
    [analysisSettingsToDialogRecord(doc.graph.analysisSettings)],
    doc.graph.units,
  );
  assert.equal(isFieldEnabledInSession(session, "steelBoltMethod"), false);
  assert.equal(isFieldEnabledInSession(session, "retrofitKnowledgeLevel"), false);
});

test("Malzemeler (MATERIALS_DIALOG_SPEC): C25/30 γ=2.50 tf/m³, SwitchBuildingConcreteGrade ve C25 B420C TEST (γ=2.70) reddi", () => {
  // Negatif doğrulama: bozuk şablon ve γ=2.70 kesinlikle reddedilir
  const badName = validateConcreteMaterialCandidate({ materialName: "C25 B420C TEST", unitWeightTfM3: 2.5 });
  assert.equal(badName.valid, false);
  assert.equal(badName.code, "CORRUPTED_TEST_TEMPLATE");

  const badGamma = validateConcreteMaterialCandidate({ materialName: "C25/30", concreteGrade: "C25/30", unitWeightTfM3: 2.7 });
  assert.equal(badGamma.valid, false);
  assert.equal(badGamma.code, "INVALID_CONCRETE_UNIT_WEIGHT");

  const badGrade = validateConcreteMaterialCandidate({ concreteGrade: "C99/100" });
  assert.equal(badGrade.valid, false);
  assert.equal(badGrade.code, "UNSUPPORTED_CONCRETE_GRADE");

  // CommandBus üzerinden C25/30 -> C30/37 SwitchBuildingConcreteGrade + B500C
  const doc = createEmptyDocumentV2({ documentId: "doc-materials" });
  const bus = new CommandBus(doc);
  bus.applyCommand({ type: "UpsertEntity", entity: makeBeam("b-mat", "K01", 0.25, 0.5, "center") });

  const initialRecord = materialsToDialogRecord(bus.getDocument());
  assert.equal(initialRecord.concreteGrade, "C25/30");
  assert.equal(initialRecord.unitWeightTfM3, 2.5);
  assert.equal(initialRecord.rebarGrade, "B420C");
  assert.equal(initialRecord.exposureClass, "XC2");

  // Bozuk şablon commit girişimi hata fırlatmalı
  let badSession = createDialogSession(MATERIALS_DIALOG_SPEC, [initialRecord], doc.graph.units);
  badSession = updateDialogField(badSession, "materialName", "C25 B420C TEST");
  assert.throws(() => commitMaterialsDialogToCommandBus(bus, badSession), /C25 B420C TEST/);

  let badGammaSession = createDialogSession(MATERIALS_DIALOG_SPEC, [initialRecord], doc.graph.units);
  badGammaSession = updateDialogField(badGammaSession, "unitWeightTfM3", 2.7);
  assert.throws(() => commitMaterialsDialogToCommandBus(bus, badGammaSession), /2\.50 tf\/m³/);

  // Geçerli tek beton sınıfı geçişi: C25/30 -> C30/37
  let okSession = createDialogSession(MATERIALS_DIALOG_SPEC, [initialRecord], doc.graph.units);
  okSession = updateDialogField(okSession, "concreteGrade", "C30/37");
  okSession = updateDialogField(okSession, "rebarGrade", "B500C");
  bus.beginDialogTransaction("Malzemeler");
  const commitRes = commitMaterialsDialogToCommandBus(bus, okSession);
  bus.commitDialogTransaction();

  assert.equal(commitRes.switchedConcreteGrade, "C30/37");
  assert.equal(commitRes.updatedRebarGrade, "B500C");
  const concrete = bus.getDocument().graph.materials.find((m) => m.kind === "concrete");
  assert.equal(concrete?.concreteGrade, "C30/37");
  assert.equal(concrete?.unitWeightTfM3.value, 2.5);
  assert.equal(bus.getDocument().graph.beams[0]!.materialId, concrete?.id);
});

test("Genel Ayarlar Ağacı (#1885): tam 147 düğüm, hiyerarşi bütünlüğü ve Türkçe arama/filtreleme", () => {
  assert.equal(GENERAL_SETTINGS_TREE_CONTROL_ID, 1885);
  assert.equal(GENERAL_SETTINGS_TREE_147.length, 147);

  // Benzersiz kimlikler ve 1..147 sıralı indeksler
  const idSet = new Set(GENERAL_SETTINGS_TREE_147.map((n) => n.id));
  const keySet = new Set(GENERAL_SETTINGS_TREE_147.map((n) => n.uniqueKey));
  assert.equal(idSet.size, 147);
  assert.equal(keySet.size, 147);
  assert.equal(GENERAL_SETTINGS_TREE_147[0]!.index, 1);
  assert.equal(GENERAL_SETTINGS_TREE_147[146]!.index, 147);

  // Hiyerarşik ağaç toplam düğüm sayısı 147'ye eşit olmalı
  const countBranches = (branches: readonly GeneralSettingsTreeBranch[]): number =>
    branches.reduce((acc, b) => acc + 1 + countBranches(b.children), 0);
  assert.equal(countBranches(GENERAL_SETTINGS_TREE_HIERARCHY), 147);

  // Türkçe arama: "kuyu temel" -> Donatı Seçimi + Parametreler + Çizimler dalları ve üst ebeveynleri görünür
  const kuyu = filterGeneralSettingsTree("KUYU TEMEL");
  assert.ok(kuyu.matchedNodeIds.size >= 3);
  assert.ok(kuyu.visibleNodes.some((n) => n.label === "Betonarme Tasarım Ayarları"));
  assert.ok(kuyu.visibleNodes.some((n) => n.label === "Kuyu Temel Parametreleri"));

  // Türkçe İ/ı hassasiyeti: "İÇ ÖLÇÜLENDİRME"
  const icOlcu = filterGeneralSettingsTree("İÇ ÖLÇÜLENDİRME");
  assert.equal(icOlcu.matchedNodeIds.size, 1);
  assert.ok(icOlcu.visibleNodes.some((n) => n.label === "Antet Objeleri"));

  // Eşleşmeyen sorgu -> 0 sonuç
  const none = filterGeneralSettingsTree("eslesmeyen-ozel-kelime-xyz");
  assert.equal(none.matchedNodeIds.size, 0);
  assert.equal(none.visibleNodes.length, 0);

  // Bağlı diyalog eşlemeleri
  const matNode = findGeneralSettingsTreeNodeById("gs-node-016");
  assert.equal(matNode?.label, "Materyaller");
  assert.equal(matNode?.linkedDialogId, "materials-settings");
  const kuyuParamNode = findGeneralSettingsTreeNodeById("gs-node-055");
  assert.equal(kuyuParamNode?.linkedDialogId, "rc-param-caissonFoundation");
  const domeParamNode = findGeneralSettingsTreeNodeById("gs-node-058");
  assert.equal(domeParamNode?.linkedDialogId, "rc-param-domeVault");
});

test("8 Ctrl+Q Betonarme Tablosu projeksiyonu ve YETERLİ / YETERSİZ durum filtresi", () => {
  assert.equal(CTRLQ_TABLE_KINDS.length, 8);
  assert.equal(Object.keys(CTRLQ_TABLES_8_SPEC).length, 8);

  const doc = createEmptyDocumentV2({ documentId: "doc-ctrlq-8" });
  const bus = new CommandBus(doc);

  // 8 farklı eleman türünden en az 1'er tane ekle (bazıları YETERLİ, bazıları YETERSİZ)
  const colOk: ColumnEntityV2 = {
    id: "col-ok",
    nativeId: null,
    kind: "column",
    name: "S01",
    floorId: "floor-0",
    materialId: "mat-c25",
    layer: "Kolon",
    sectionKind: "rect",
    position: { x: 0, y: 0 },
    bM: 0.35,
    hM: 0.6,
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
    support: { restrained: [true, true, true, true, true, true], stiffness: null },
    rebarLockDS: { mode: "auto" },
    dwgProvenance: null,
  };
  const colBad: ColumnEntityV2 = { ...colOk, id: "col-bad", name: "S02", bM: 0.25, hM: 0.4 };
  const beamOk = makeBeam("bm-ok", "K01", 0.25, 0.5, "center");
  const wallOk: ShearWallEntityV2 = {
    id: "w-ok",
    nativeId: null,
    kind: "shearWall",
    name: "P01",
    floorId: "floor-0",
    materialId: "mat-c25",
    layer: "Perde",
    start: { x: 0, y: 0 },
    end: { x: 2.0, y: 0 },
    thicknessM: 0.25,
    heightOverrideM: null,
    baseOffsetM: 0,
    topOffsetM: 0,
    align: "center",
    eccentricityM: 0,
    worldLockedFace: null,
    groupCoreId: null,
    isShortHeadWall: false,
    isSubasman: false,
    isBasementPerimeter: false,
    soilWaterLoad4431: null,
    rebarLockDS: { mode: "auto" },
    dwgProvenance: null,
  };
  const slabOk: SlabEntityV2 = {
    id: "sl-ok",
    nativeId: null,
    kind: "slab",
    slabSystem: "plate",
    name: "D01",
    floorId: "floor-0",
    materialId: "mat-c25",
    layer: "Döşeme",
    contour: [{ x: 0, y: 0 }, { x: 4, y: 0 }, { x: 4, y: 4 }, { x: 0, y: 4 }],
    boundaryElementIds: [],
    thicknessM: 0.15,
    topOffsetM: 0,
    cantileverEdges: [],
    deadFinishLoadKnM2: knownFact(1.76, "document"),
    liveLoadKnM2: knownFact(2.0, "document"),
    designAxisIds: [],
    openingIds: [],
    rebarLockDS: { mode: "auto" },
    dwgProvenance: null,
  };
  const raftOk: RaftFoundationV2 = {
    id: "rf-ok",
    nativeId: null,
    kind: "foundation",
    foundationKind: "raft",
    name: "RD01",
    floorId: "floor-0",
    materialId: "mat-c25",
    layer: "Radye",
    contour: [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 6 }, { x: 0, y: 6 }],
    thicknessM: 0.55,
    ampatmanM: 0.3,
    meshTargetM: 0.5,
    momentAngleDeg: 0,
    subgradeReactionKoKnM3: knownFact(32000, "user"),
    bearingCapacityQtKnM2: knownFact(275, "user"),
    isBeamSupported: false,
    designAxisIds: [],
    openingIds: [],
    rebarLockDS: { mode: "auto" },
    dwgProvenance: null,
  };
  const cfOk: ContinuousFoundationV2 = {
    id: "cf-ok",
    nativeId: null,
    kind: "foundation",
    foundationKind: "continuous",
    name: "TK01",
    floorId: "floor-0",
    materialId: "mat-c25",
    layer: "Sürekli Temel",
    start: { x: 0, y: 0 },
    end: { x: 5, y: 0 },
    widthM: 0.5,
    heightM: 0.55,
    eccentricityM: 0,
    ampatmanLeftM: 0.2,
    ampatmanRightM: 0.2,
    rebarLockDS: { mode: "auto" },
    dwgProvenance: null,
  };
  const padOk: IsolatedFoundationV2 = {
    id: "pd-ok",
    nativeId: null,
    kind: "foundation",
    foundationKind: "isolated",
    name: "T001",
    floorId: "floor-0",
    materialId: "mat-c25",
    layer: "Tekil Temel",
    columnId: "col-ok",
    position: { x: 0, y: 0 },
    lxM: 1.5,
    lyM: 1.5,
    heightM: 0.4,
    rotationRad: 0,
    rebarLockDS: { mode: "auto" },
    dwgProvenance: null,
  };
  const stairOk: StairEntityV2 = {
    id: "st-ok",
    nativeId: null,
    kind: "stair",
    name: "M01",
    floorId: "floor-0",
    materialId: "mat-c25",
    layer: "Merdiven",
    creationMode: "stmTemplate",
    stmTemplateName: "merdiven7.stm",
    routePolygonM: null,
    origin: { x: 0, y: 0 },
    rotationRad: 0,
    slabThicknessM: 0.15,
    mainBarDiaMm: 14,
    smartConnect2323: false,
    analysisMode: "withStructure",
    areas: [],
    edgeSupports: [],
    designAxisIds: [],
    rebarLockDS: { mode: "auto" },
    dwgProvenance: null,
  };

  for (const entity of [colOk, colBad, beamOk, wallOk, slabOk, raftOk, cfOk, padOk, stairOk]) {
    bus.applyCommand({ type: "UpsertEntity", entity });
  }

  const filledDoc = bus.getDocument();
  for (const kind of CTRLQ_TABLE_KINDS) {
    const rows = projectCtrlQTableRows(filledDoc, kind);
    assert.ok(rows.length >= 1, `${kind} tablosu en az 1 satır döndürmelidir`);
  }

  // Kolon tablosunda S01 YETERLİ, S02 (25 cm < 30 cm) YETERSİZ olmalı
  const colRows = projectCtrlQTableRows(filledDoc, "column");
  assert.equal(colRows.length, 2);
  assert.equal(filterCtrlQRowsByStatus(colRows, "adequate").length, 1);
  assert.equal(filterCtrlQRowsByStatus(colRows, "inadequate").length, 1);
  assert.equal(filterCtrlQRowsByStatus(colRows, "inadequate")[0]!.name, "S02");

  // preAnalysis enjeksiyonu ile YETERLİ -> YETERSİZ geçişi
  const beamWithPre = projectCtrlQTableRows(filledDoc, "beam", {
    membersByEntityId: { "bm-ok": { capacityRatio: 1.32, summaryNote: "Kesme kapasitesi aşıldı." } },
  });
  assert.equal(beamWithPre[0]!.status, "YETERSİZ");
  assert.equal(beamWithPre[0]!.capacityRatio, 1.32);
});

test("Ctrl+Q DS donatı kilidi tam döngüsü: auto -> locked -> (geometri değişimi) review -> locked -> auto", () => {
  const doc = createEmptyDocumentV2({ documentId: "doc-ctrlq-ds" });
  const bus = new CommandBus(doc);
  const beam = makeBeam("bm-ds", "K101", 0.25, 0.5, "center");
  bus.applyCommand({ type: "UpsertEntity", entity: beam });

  // 1) Başlangıç: auto
  assert.equal(bus.getDocument().graph.beams[0]!.rebarLockDS.mode, "auto");

  // 2) DS kilitle: auto -> locked
  const locked = toggleRebarLockDS(bus, "beam", "bm-ds", { manualBarsSummary: "4Ø14" });
  assert.equal(locked.mode, "locked");
  assert.equal(locked.manualBarsSummary, "4Ø14");

  // 3) Geometri/kesit değişimi (ResizeWithLockedFace): locked -> review!
  bus.applyCommand({
    type: "ResizeWithLockedFace",
    targetKind: "beam",
    entityId: "bm-ds",
    nextHM: 0.6,
  });
  const afterResize = bus.getDocument().graph.beams[0]!.rebarLockDS;
  assert.equal(afterResize.mode, "review");
  assert.ok(afterResize.reviewReason);

  // Ctrl+Q tablosunda review filtresinde görünmeli
  const rowsAfterResize = projectCtrlQTableRows(bus.getDocument(), "beam");
  assert.equal(filterCtrlQRowsByStatus(rowsAfterResize, "review").length, 1);
  assert.equal(rowsAfterResize[0]!.cells.ds, "İNCELE");

  // 4) İncelendi onayı: review -> locked
  const reviewed = toggleRebarLockDS(bus, "beam", "bm-ds");
  assert.equal(reviewed.mode, "locked");

  // 5) Kilidi aç: locked -> auto
  const unlocked = toggleRebarLockDS(bus, "beam", "bm-ds");
  assert.equal(unlocked.mode, "auto");

  // Saf durum makinesi doğrulaması & negatif test
  const pureLocked = computeNextRebarLockDS({ mode: "auto" }, { type: "toggleLock" }, 1);
  assert.equal(pureLocked.mode, "locked");
  const pureReview = computeNextRebarLockDS(pureLocked, { type: "geometryChanged" }, 2);
  assert.equal(pureReview.mode, "review");
  assert.throws(() => toggleRebarLockDS(bus, "beam", "olmayan-eleman"), /bulunamadı/);
});
