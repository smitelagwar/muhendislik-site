import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { createDemoModel, type CadModel } from "../model";
import { createStructuralProject, type StructuralProject } from "../structural/project-schema";
import { parseIde10, type IdeProject } from "../ide-import";
import { importIdeWorkspace } from "../ide-workspace";
import { validateIdeProjectSnapshot } from "../ide-export";
import {
  compileDocumentToIde10,
  compileDocumentToIde11,
  exportDocumentBundleForDownload,
} from "../authoring";
import { runGeometryCheck15 } from "../qa-and-takeoff";
import {
  EXACT_TF_TO_KN,
  LAYER_3_FORBIDDEN_PROFILE_KEYS,
  CommandBus,
  applyOfficeProfile,
  auditOfficeProfile,
  buildSolveRequestV1,
  commitQuantityFieldState,
  compileEffectiveMixedPatch,
  computeDocumentHashes,
  convertUnit,
  createDefaultUiSessionStateV2,
  createEmptyDocumentV2,
  createMixedSelectionDraft,
  createQuantityFieldState,
  createShearWallOpeningV2,
  editQuantityFieldRawText,
  fromCanonicalSI,
  inspectMultiSelectionFields,
  knownFact,
  migrateCadModelV1ToDocumentV2,
  replayCommands,
  sha256Hex,
  switchQuantityFieldDisplayUnit,
  toCanonicalSI,
  unknownFact,
  type BandBeamEntityV2,
  type BeamEntityV2,
  type ColumnEntityV2,
  type DesignAxisEntityV2,
  type FoundationEntityV2,
  type HorizontalOpeningEntityV2,
  type LoadEntityV2,
  type MaterialV2,
  type PartitionWallEntityV2,
  type ShearWallEntityV2,
  type SlabEntityV2,
  type StairEntityV2,
} from "./index";

const EPS = 1e-12;

function createBaseWall(id = "wall-1", floorId = "floor-0", materialId = "mat-c25"): ShearWallEntityV2 {
  return {
    id,
    nativeId: null,
    kind: "shearWall",
    name: "P01",
    floorId,
    materialId,
    layer: "Perdeler",
    start: { x: 0, y: 0 },
    end: { x: 4, y: 0 },
    thicknessM: 0.25,
    heightOverrideM: null,
    baseOffsetM: 0,
    topOffsetM: 0,
    align: "center",
    eccentricityM: 0,
    worldLockedFace: null,
    groupCoreId: "PG1",
    isShortHeadWall: false,
    isSubasman: false,
    isBasementPerimeter: false,
    soilWaterLoad4431: null,
    rebarLockDS: { mode: "auto" },
    dwgProvenance: null,
  };
}

function createBaseBeam(overrides: Partial<BeamEntityV2> = {}): BeamEntityV2 {
  return {
    id: "beam-1",
    nativeId: null,
    kind: "beam",
    role: "primary",
    name: "K101",
    floorId: "floor-0",
    materialId: "mat-c25",
    layer: "Kirişler",
    start: { x: 0, y: 4 },
    end: { x: 6, y: 4 },
    bM: 0.25,
    hM: 0.5,
    align: "center",
    eccentricityM: 0,
    worldLockedFace: null,
    topOffsetM: 0,
    endTopOffsetM: 0,
    curveSagittaM: 0,
    isInverted: false,
    connections: { start: null, end: null },
    wallLoadSpec: null,
    rebarLockDS: { mode: "auto" },
    dwgProvenance: null,
    ...overrides,
  };
}

function createBaseColumn(overrides: Partial<ColumnEntityV2> = {}): ColumnEntityV2 {
  return {
    id: "col-s13",
    nativeId: null,
    kind: "column",
    name: "S13",
    floorId: "floor-0",
    materialId: "mat-c25",
    layer: "Kolonlar",
    sectionKind: "rect",
    position: { x: 6, y: 4 },
    bM: 0.3,
    hM: 0.5,
    rotationRad: 0,
    anchorMode: "corner",
    eccentricityXM: -0.15,
    eccentricityYM: -0.25,
    worldLockedFaces: {
      alongB: { normalWorld: { x: 1, y: 0 }, offsetFromOriginM: 6 },
      alongH: { normalWorld: { x: 0, y: 1 }, offsetFromOriginM: 4 },
    },
    baseOffsetM: 0,
    topOffsetM: 0,
    heightOverrideM: null,
    leanXM: 0,
    leanYM: 0,
    support: {
      restrained: [true, true, true, true, true, true],
      stiffness: null,
    },
    rebarLockDS: { mode: "auto" },
    dwgProvenance: null,
    ...overrides,
  };
}

function createBaseSlab(id = "slab-1", floorId = "floor-0", materialId = "mat-c25"): SlabEntityV2 {
  return {
    id,
    nativeId: null,
    kind: "slab",
    slabSystem: "plate",
    name: "D101",
    floorId,
    materialId,
    layer: "Döşemeler",
    contour: [
      { x: 0, y: 0 },
      { x: 6, y: 0 },
      { x: 6, y: 4 },
      { x: 0, y: 4 },
    ],
    boundaryElementIds: [],
    thicknessM: 0.15,
    topOffsetM: 0,
    cantileverEdges: [],
    deadFinishLoadKnM2: knownFact(1.5, "user", "accepted"),
    liveLoadKnM2: knownFact(2.0, "user", "accepted"),
    designAxisIds: [],
    openingIds: [],
    rebarLockDS: { mode: "auto" },
    dwgProvenance: null,
  };
}

test("T01: HsyncadDocumentV2 tek yazma sahipli StructuralGraphV2 kurar ve UiSessionStateV2 belgeden ayrıdır", () => {
  const doc = createEmptyDocumentV2({ documentId: "doc-test-01", name: "Akdağmadeni Konut" });
  assert.equal(doc.schemaVersion, 2);
  assert.equal(doc.documentId, "doc-test-01");
  assert.equal(doc.revision, 0);
  assert.equal(doc.nativeEnvelope, null);
  assert.equal("uiSession" in doc, false);

  const ui = createDefaultUiSessionStateV2(doc.graph.floors[0]!.id);
  ui.theme = "light";
  ui.camera2D.zoom = 2.75;
  assert.equal(Object.keys(doc.graph.rebarPool.tabs).length, 16);
  assert.equal(Object.keys(doc.graph.rcParameters.dialogs).length, 15);
  assert.equal(Object.keys(doc.graph.analysisSettings.tabs).length, 11);
});

test("T02: 4 katmanlı birim motorunda 1 tf = 9.80665 kN sabiti tüm eksenlerde sıfır kaymayla çalışır", () => {
  assert.equal(EXACT_TF_TO_KN, 9.80665);
  assert.equal(toCanonicalSI(1, "tf"), 9.80665);
  assert.ok(Math.abs(fromCanonicalSI(9.80665, "tf") - 1) < EPS);
  assert.ok(Math.abs(convertUnit(2.5, "tf/m³", "kN/m³") - 24.516625) < EPS);
  assert.ok(Math.abs(convertUnit(24.516625, "kN/m³", "tf/m³") - 2.5) < EPS);
  assert.ok(Math.abs(convertUnit(10, "tf/m²", "kPa") - 98.0665) < EPS);

  const doc = createEmptyDocumentV2();
  doc.graph.units.design.force = "tf";
  doc.graph.units.report.force = "kN";
  doc.graph.units.inputWork.length = "cm";
  doc.graph.units.drawing.planLength = "mm";
  assert.equal(doc.graph.units.design.force, "tf");
  assert.equal(doc.graph.units.report.force, "kN");
  assert.equal(doc.graph.units.inputWork.length, "cm");
  assert.equal(doc.graph.units.drawing.planLength, "mm");
});

test("T03: qt = 42.375 kPa ekranda 42,4 görünse ve birim önizlemesi değişse bile dokunulmadan Tamam denince bit-özdeş 42.375 ve native kaynak korunur", () => {
  const nativeQt = knownFact(42.375, "native", "accepted", ["r3-offset-0x140"]);
  const field0 = createQuantityFieldState({
    fieldId: "foundation.qt",
    dimension: "pressure",
    layer: "inputWork",
    displayUnit: "kPa",
    decimals: 1,
    fact: nativeQt,
  });

  assert.equal(field0.rawText, "42,4");
  assert.equal(field0.dirty, false);
  assert.equal(Object.is(field0.canonicalSI, 42.375), true);

  const previewTf = switchQuantityFieldDisplayUnit(field0, "tf/m²", 2);
  assert.equal(previewTf.dirty, false);
  const backToKpa = switchQuantityFieldDisplayUnit(previewTf, "kPa", 1);
  assert.equal(backToKpa.rawText, "42,4");
  assert.equal(backToKpa.dirty, false);

  const committed = commitQuantityFieldState(backToKpa);
  assert.equal(committed.state, "known");
  assert.equal(Object.is(committed.value, 42.375), true);
  assert.equal(committed.source, "native");
  assert.deepEqual(committed.evidenceRefs, ["r3-offset-0x140"]);
});

test("T04: QuantityFieldState kullanıcı Türkçe virgüllü metin girdiğinde dirty=true ve source=user üretir", () => {
  const initial = unknownFact<number>("document");
  const field = createQuantityFieldState({
    fieldId: "foundation.qt",
    dimension: "pressure",
    layer: "inputWork",
    displayUnit: "tf/m²",
    decimals: 2,
    fact: initial,
  });

  const edited = editQuantityFieldRawText(field, "3,5");
  assert.equal(edited.dirty, true);
  assert.equal(edited.validationError, null);
  assert.ok(Math.abs((edited.canonicalSI ?? 0) - 3.5 * 9.80665) < EPS);

  const committed = commitQuantityFieldState(edited, "dialog:foundation-soil");
  assert.equal(committed.state, "known");
  assert.equal(committed.source, "user");
  assert.equal(committed.decision, "accepted");
  assert.ok(Math.abs((committed.value ?? 0) - 34.323275) < EPS);
});

test("T05: Boyut uyumsuz birim dönüşümü (tf/m² -> tf/m³) açık Türkçe hatayla reddedilir", () => {
  assert.throws(
    () => convertUnit(15, "tf/m²", "tf/m³"),
    /Boyut uyumsuz birim dönüşümü/i,
  );
});

test("T06: SHA-256 özeti node:crypto ile Türkçe UTF-8 metinlerde özdeştir ve varlık ekleme sırasından bağımsızdır", () => {
  const sample = "Akdağmadeni İğde Şantiyesi — Çelik/Betonarme ğüşöçıİĞÜŞÖÇ 42.375";
  const expected = createHash("sha256").update(sample, "utf8").digest("hex");
  assert.equal(sha256Hex(sample), expected);

  const docA = createEmptyDocumentV2({ documentId: "order-doc" });
  const docB = createEmptyDocumentV2({ documentId: "order-doc" });
  const beam1 = createBaseBeam({ id: "beam-a", name: "K1", start: { x: 0, y: 0 }, end: { x: 4, y: 0 } });
  const beam2 = createBaseBeam({ id: "beam-b", name: "K2", start: { x: 0, y: 4 }, end: { x: 4, y: 4 } });

  docA.graph.beams = [beam1, beam2];
  docB.graph.beams = [beam2, beam1];

  assert.deepEqual(computeDocumentHashes(docA), computeDocumentHashes(docB));
});

test("T07: Eleman adı, katman, 2B çizim veya kamera/tema değiştiğinde physicsHash değişmez; kesit/yük/mesnet değiştiğinde değişir", () => {
  const bus = new CommandBus(createEmptyDocumentV2({ documentId: "hash-sep-doc" }));
  bus.applyCommand({ type: "UpsertEntity", entity: createBaseColumn() });
  bus.applyCommand({ type: "UpsertEntity", entity: createBaseBeam() });

  const h0 = computeDocumentHashes(bus.getDocument());

  bus.applyCommand({ type: "RenameEntity", entityId: "beam-1", name: "K-UZUN-TÜRKÇE-İSİM-101" });
  bus.applyCommand({
    type: "UpdateDrafting",
    item: {
      id: "draft-1",
      floorId: "floor-0",
      kind: "measureDistance",
      name: "Ölçü 1",
      points: [{ x: 0, y: 0 }, { x: 6, y: 0 }],
    },
  });
  const ui = createDefaultUiSessionStateV2("floor-0");
  ui.theme = "light";
  ui.camera3D.showDeficiencies = true;

  const hAfterCosmetic = computeDocumentHashes(bus.getDocument());
  assert.equal(hAfterCosmetic.physicsHash, h0.physicsHash);
  assert.equal(hAfterCosmetic.solveHash, h0.solveHash);
  assert.notEqual(hAfterCosmetic.documentHash, h0.documentHash);

  bus.applyCommand({
    type: "UpsertEntity",
    entity: createBaseBeam({ hM: 0.6 }),
  });
  const hAfterSection = computeDocumentHashes(bus.getDocument());
  assert.notEqual(hAfterSection.physicsHash, h0.physicsHash);
});

test("T08: solveHash ve designHash katmanları physicsHash sabitken ağ ve donatı değişimlerini ayrı yakalar", () => {
  const doc = createEmptyDocumentV2({ documentId: "hash-layers-doc" });
  const h0 = computeDocumentHashes(doc);

  doc.graph.analysisSettings.tabs.finiteElementMesh.slabMeshSizeM = knownFact(0.25, "user", "accepted");
  const hMesh = computeDocumentHashes(doc);
  assert.equal(hMesh.physicsHash, h0.physicsHash);
  assert.notEqual(hMesh.solveHash, h0.solveHash);
  assert.notEqual(hMesh.designHash, h0.designHash);

  doc.graph.rebarPool.tabs.raft.allowedDiametersMm = knownFact([12, 16], "user", "accepted");
  const hRebar = computeDocumentHashes(doc);
  assert.equal(hRebar.physicsHash, hMesh.physicsHash);
  assert.equal(hRebar.solveHash, hMesh.solveHash);
  assert.notEqual(hRebar.designHash, hMesh.designHash);
});

test("T09: BandBeamEntityV2 normal kirişten ayrıdır ve FEM rijitlik katkısı 0 dışında verilemez", () => {
  const bus = new CommandBus(createEmptyDocumentV2());
  const validBand: BandBeamEntityV2 = {
    id: "band-1",
    nativeId: null,
    kind: "band",
    bandType: "outer",
    name: "BK1",
    floorId: "floor-0",
    materialId: "mat-c25",
    layer: "Kirişler",
    start: { x: 0, y: 0 },
    end: { x: 4, y: 0 },
    bM: 0.4,
    hM: 0.15,
    femStiffnessContribution: 0,
    rebarLockDS: { mode: "auto" },
    dwgProvenance: null,
  };
  bus.applyCommand({ type: "UpsertEntity", entity: validBand });
  assert.equal(bus.getDocument().graph.bandBeams.length, 1);
  assert.equal(bus.getDocument().graph.beams.length, 0);
  assert.equal(bus.getDocument().graph.bandBeams[0]!.femStiffnessContribution, 0);

  const illegalBand = {
    ...validBand,
    id: "band-illegal",
    femStiffnessContribution: 1 as unknown as 0,
  };
  assert.throws(
    () => bus.applyCommand({ type: "UpsertEntity", entity: illegalBand }),
    /Bant kiriş.*rijitlik.*0/i,
  );
});

test("T10 (N4): Perde boşluğunda v === 0 kapı çentiği ile v = 0.005 m pencere iç halkası tip ve çalışma zamanında kesin ayrıktır", () => {
  const bus = new CommandBus(createEmptyDocumentV2());
  bus.applyCommand({ type: "UpsertEntity", entity: createBaseWall("wall-p1") });

  const doorNotch = createShearWallOpeningV2({
    id: "open-door-v0",
    name: "KAPI-1",
    floorId: "floor-0",
    hostId: "wall-p1",
    uOffsetM: 1.0,
    vBottomM: 0,
    widthM: 0.9,
    heightM: 2.1,
  });
  const smallSillWindow = createShearWallOpeningV2({
    id: "open-win-5mm",
    name: "PENCERE-5MM",
    floorId: "floor-0",
    hostId: "wall-p1",
    uOffsetM: 2.4,
    vBottomM: 0.005,
    widthM: 1.2,
    heightM: 1.4,
  });

  assert.equal(doorNotch.boundaryKind, "bottomNotch_v0");
  assert.equal(doorNotch.contourSplitMode, "boundaryNotch");
  assert.equal(doorNotch.vBottomM, 0);

  assert.equal(smallSillWindow.boundaryKind, "interiorHole_vPos");
  assert.equal(smallSillWindow.contourSplitMode, "interiorLoop");
  assert.equal(Object.is(smallSillWindow.vBottomM, 0.005), true);

  bus.applyCommand({ type: "UpsertEntity", entity: doorNotch });
  bus.applyCommand({ type: "UpsertEntity", entity: smallSillWindow });
  assert.equal(bus.getDocument().graph.openings.length, 2);

  const corruptedZeroAsHole = {
    ...smallSillWindow,
    id: "open-corrupt",
    vBottomM: 0,
  };
  assert.throws(
    () => bus.applyCommand({ type: "UpsertEntity", entity: corruptedZeroAsHole }),
    /pencere iç halkası|v > 0|alt çentik/i,
  );
});

test("T11: Döşeme ve Radye boşlukları sahip hostId doğrular ve silindiğinde sahip referansını günceller", () => {
  const bus = new CommandBus(createEmptyDocumentV2());
  bus.applyCommand({ type: "UpsertEntity", entity: createBaseSlab("slab-1") });

  const hole: HorizontalOpeningEntityV2 = {
    id: "hole-1",
    nativeId: null,
    kind: "opening",
    ownerKind: "slab",
    name: "DB1",
    floorId: "floor-0",
    hostId: "slab-1",
    polygonM: [
      { x: 1, y: 1 },
      { x: 2, y: 1 },
      { x: 2, y: 2 },
      { x: 1, y: 2 },
    ],
    minEdgeClearanceM: 1.0,
    affectsPunchingPerimeter: false,
    openingRebar: {
      enabled: true,
      barDiameterMm: 14,
      barCountPerSide: 2,
      anchorageLengthM: 0.6,
      diagonalBarsEnabled: true,
    },
    dwgProvenance: null,
  };

  bus.applyCommand({ type: "UpsertEntity", entity: hole });
  assert.deepEqual(bus.getDocument().graph.slabs[0]!.openingIds, ["hole-1"]);

  bus.applyCommand({ type: "RemoveEntity", kind: "opening", entityId: "hole-1" });
  assert.deepEqual(bus.getDocument().graph.slabs[0]!.openingIds, []);

  assert.throws(
    () => bus.applyCommand({ type: "UpsertEntity", entity: { ...hole, hostId: "missing-slab" } }),
    /sahip.*bulunamadı/i,
  );
});

test("T12: ResizeWithLockedFace ters yönlü (end->start) kirişte ve kaçık kolonda sabitlenen dünya yüzünü 0.0000 mm kaydırır", () => {
  const bus = new CommandBus(createEmptyDocumentV2());
  // (6,4) -> (0,4) ters yönlü kiriş: yerel sol normal (0, -1), dış bina yüzü Y = 4.2000 m (+Y normali)
  const reversedBeam = createBaseBeam({
    id: "beam-rev",
    start: { x: 6, y: 4 },
    end: { x: 0, y: 4 },
    bM: 0.25,
    hM: 0.5,
    align: "bottomOrRightFace",
    eccentricityM: -0.075, // merkez Y = 4.075, dış yüz Y = 4.075 + 0.125 = 4.2000
    worldLockedFace: {
      normalWorld: { x: 0, y: 1 },
      offsetFromOriginM: 4.2,
    },
  });
  const cornerCol = createBaseColumn();

  bus.applyCommand({ type: "UpsertEntity", entity: reversedBeam });
  bus.applyCommand({ type: "UpsertEntity", entity: cornerCol });

  bus.applyCommand({
    type: "ResizeWithLockedFace",
    targetKind: "beam",
    entityId: "beam-rev",
    nextBM: 0.4,
    nextHM: 0.65,
  });
  bus.applyCommand({
    type: "ResizeWithLockedFace",
    targetKind: "column",
    entityId: "col-s13",
    nextBM: 0.4,
    nextHM: 0.6,
  });

  const updatedBeam = bus.getDocument().graph.beams[0]!;
  // Ters kirişte yerel sol normal n_local = (0, -1); merkez Y = 4 - eccentricityM
  const beamCenterY = updatedBeam.start.y - updatedBeam.eccentricityM;
  const beamLockedOuterFaceY = beamCenterY + updatedBeam.bM / 2;
  assert.ok(Math.abs(beamLockedOuterFaceY - 4.2) < EPS, `Kiriş dış yüzü kaydı: ${beamLockedOuterFaceY}`);

  const updatedCol = bus.getDocument().graph.columns[0]!;
  const colOuterFaceX = updatedCol.position.x + updatedCol.eccentricityXM + updatedCol.bM / 2;
  const colOuterFaceY = updatedCol.position.y + updatedCol.eccentricityYM + updatedCol.hM / 2;
  assert.ok(Math.abs(colOuterFaceX - 6.0) < EPS, `Kolon +X yüzü kaydı: ${colOuterFaceX}`);
  assert.ok(Math.abs(colOuterFaceY - 4.0) < EPS, `Kolon +Y yüzü kaydı: ${colOuterFaceY}`);
});

test("T13: MixedPatch çoklu seçimde Karışık Değer döndürür, yalnız dirty alanları yamar ve gizlenen koşullu alanı sızdırmaz", () => {
  const b1 = createBaseBeam({ id: "b1", bM: 0.25, hM: 0.5, isInverted: false });
  const b2 = createBaseBeam({ id: "b2", bM: 0.3, hM: 0.6, isInverted: false });

  const inspection = inspectMultiSelectionFields([b1, b2], ["bM", "hM", "isInverted"]);
  assert.equal(inspection.bM.state, "mixed");
  assert.equal(inspection.hM.state, "mixed");
  assert.deepEqual(inspection.isInverted, { state: "uniform", value: false });

  type DraftShape = {
    bM: number;
    hM: number;
    hasWallLoad: boolean;
    wallLoadKnPerM: number;
  };
  let draft = createMixedSelectionDraft<DraftShape>(
    ["b1", "b2"],
    {
      bM: { state: "mixed", distinctCount: 2 },
      hM: { state: "mixed", distinctCount: 2 },
      hasWallLoad: { state: "uniform", value: false },
      wallLoadKnPerM: { state: "uniform", value: 0 },
    },
    {
      wallLoadKnPerM: (values) => Boolean(values.hasWallLoad),
    },
  );

  // Kullanıcı hM alanını düzenler, hasWallLoad açıp duvar yükü yazar, sonra hasWallLoad'u geri kapatır!
  draft = draft.setField("hM", 0.55);
  draft = draft.setField("hasWallLoad", true);
  draft = draft.setField("wallLoadKnPerM", 9.8);
  draft = draft.setField("hasWallLoad", false);

  const patch = compileEffectiveMixedPatch(draft);
  assert.equal("bM" in patch, false);
  assert.equal(patch.hM, 0.55);
  assert.equal(patch.hasWallLoad, false);
  assert.equal("wallLoadKnPerM" in patch, false);

  const bus = new CommandBus(createEmptyDocumentV2());
  bus.applyCommand({ type: "UpsertEntity", entity: b1 });
  bus.applyCommand({ type: "UpsertEntity", entity: b2 });
  bus.applyCommand({
    type: "ApplyMixedPatch",
    targetKind: "beam",
    targetIds: ["b1", "b2"],
    patch: { hM: patch.hM },
  });

  const beams = bus.getDocument().graph.beams;
  assert.equal(beams.find((b) => b.id === "b1")!.bM, 0.25);
  assert.equal(beams.find((b) => b.id === "b2")!.bM, 0.3);
  assert.equal(beams.find((b) => b.id === "b1")!.hM, 0.55);
  assert.equal(beams.find((b) => b.id === "b2")!.hM, 0.55);
});

test("T14 (N2): Kaçık kolonda ters kiriş, çoklu Karışık seçim, birim değişimi ve alt diyalog onayından sonra ana İptal her şeyi %100 özdeş bırakır", () => {
  const bus = new CommandBus(createEmptyDocumentV2({ documentId: "n2-cancel-doc" }));
  bus.applyCommand({ type: "UpsertEntity", entity: createBaseColumn() });
  bus.applyCommand({
    type: "UpsertEntity",
    entity: createBaseBeam({
      id: "beam-rev",
      start: { x: 6, y: 4 },
      end: { x: 0, y: 4 },
      bM: 0.25,
      hM: 0.5,
      eccentricityM: -0.075,
      worldLockedFace: { normalWorld: { x: 0, y: 1 }, offsetFromOriginM: 4.2 },
    }),
  });
  bus.applyCommand({
    type: "UpsertEntity",
    entity: createBaseBeam({
      id: "beam-2",
      start: { x: 0, y: 0 },
      end: { x: 6, y: 0 },
      bM: 0.3,
      hM: 0.6,
    }),
  });
  bus.applyCommand({
    type: "RecordAnalysisResult",
    modalFrequenciesHz: [1.85, 2.1, 2.64],
    source: "idecad_f9",
  });

  const snapshotBeforeJson = JSON.stringify(bus.getDocument());
  const hashesBefore = computeDocumentHashes(bus.getDocument());
  const revisionBefore = bus.getDocument().revision;
  const undoDepthBefore = bus.getUndoCount();
  const journalBefore = bus.getJournal().length;
  assert.equal(bus.getDocument().graph.analysisCache.status, "valid");

  // Ana diyalog açılır
  bus.beginDialogTransaction("Kiriş Özellikleri (Çoklu Seçim)");
  bus.stageDialogCommand({
    type: "ApplyMixedPatch",
    targetKind: "beam",
    targetIds: ["beam-rev", "beam-2"],
    patch: { hM: 0.7 },
  });

  // Alt diyalog açılır, DS kilidi ve duvar yükü değiştirilip ONAYLANIR
  bus.beginChildDialog("Duvar Yükü ve DS Kilidi");
  bus.stageDialogCommand({
    type: "UpdateRebarDS",
    targetKind: "beam",
    entityId: "beam-rev",
    action: "manualEdit",
  });
  bus.stageDialogCommand({
    type: "ResizeWithLockedFace",
    targetKind: "beam",
    entityId: "beam-rev",
    nextBM: 0.35,
    nextHM: 0.7,
  });
  bus.commitChildDialog();

  // Taslakta değişiklik görünür ama kalıcı belgede henüz yoktur
  assert.equal(
    bus.getWorkingDraft().graph.beams.find((b) => b.id === "beam-rev")!.rebarLockDS.mode,
    "locked",
  );

  // Ana diyalogda İPTAL edilir!
  bus.cancelDialogTransaction();

  const hashesAfter = computeDocumentHashes(bus.getDocument());
  assert.equal(bus.getDocument().revision, revisionBefore);
  assert.equal(hashesAfter.documentHash, hashesBefore.documentHash);
  assert.equal(hashesAfter.physicsHash, hashesBefore.physicsHash);
  assert.equal(bus.getDocument().graph.analysisCache.status, "valid");
  assert.equal(bus.getUndoCount(), undoDepthBefore);
  assert.equal(bus.getJournal().length, journalBefore);
  assert.equal(JSON.stringify(bus.getDocument()), snapshotBeforeJson);
});

test("T15: Onaylanan iç içe diyalog tek atomik undo kaydı üretir ve replayCommands aynı physicsHash değerini verir", () => {
  const initial = createEmptyDocumentV2({ documentId: "replay-doc" });
  const bus = new CommandBus(initial);

  bus.applyCommand({ type: "UpsertEntity", entity: createBaseColumn() });
  const revAfterCol = bus.getDocument().revision;

  bus.beginDialogTransaction("Kiriş Ekleme ve Boyutlandırma");
  bus.stageDialogCommand({ type: "UpsertEntity", entity: createBaseBeam() });
  bus.beginChildDialog("Kesit Büyütme");
  bus.stageDialogCommand({
    type: "ApplyMixedPatch",
    targetKind: "beam",
    targetIds: ["beam-1"],
    patch: { hM: 0.6 },
  });
  bus.commitChildDialog();
  bus.commitDialogTransaction();

  assert.equal(bus.getDocument().revision, revAfterCol + 1);
  const hashesCommitted = computeDocumentHashes(bus.getDocument());

  const replayed = replayCommands(initial, bus.getJournal());
  assert.deepEqual(computeDocumentHashes(replayed), hashesCommitted);

  // Tek undo tüm diyalog işlemini geri alır
  bus.undo();
  assert.equal(bus.getDocument().revision, revAfterCol);
  assert.equal(bus.getDocument().graph.beams.length, 0);

  bus.redo();
  assert.deepEqual(computeDocumentHashes(bus.getDocument()), hashesCommitted);
});

test("T16: RebarLockDSV2 elle müdahalede auto -> locked, geometri/kesit değişiminde locked -> review olur", () => {
  const bus = new CommandBus(createEmptyDocumentV2());
  bus.applyCommand({ type: "UpsertEntity", entity: createBaseBeam() });
  assert.equal(bus.getDocument().graph.beams[0]!.rebarLockDS.mode, "auto");

  bus.applyCommand({
    type: "UpdateRebarDS",
    targetKind: "beam",
    entityId: "beam-1",
    action: "manualEdit",
  });
  assert.equal(bus.getDocument().graph.beams[0]!.rebarLockDS.mode, "locked");

  bus.applyCommand({
    type: "ApplyMixedPatch",
    targetKind: "beam",
    targetIds: ["beam-1"],
    patch: { hM: 0.6 },
  });
  assert.equal(bus.getDocument().graph.beams[0]!.rebarLockDS.mode, "review");
});

test("T17 (N5): Fiziksel yük değişimi F9 önbelleğini otomatik stale yapar ve aynı causeId ile çift yük eklenmesi reddedilir", () => {
  const bus = new CommandBus(createEmptyDocumentV2());
  bus.applyCommand({ type: "UpsertEntity", entity: createBaseSlab("slab-1") });
  bus.applyCommand({ type: "UpsertEntity", entity: createBaseBeam({ id: "beam-1" }) });
  bus.applyCommand({
    type: "RecordAnalysisResult",
    modalFrequenciesHz: [2.05, 2.41],
    source: "idecad_f9",
  });
  assert.equal(bus.getDocument().graph.analysisCache.status, "valid");

  const wallLoad10580: LoadEntityV2 = {
    id: "load-1",
    kind: "load",
    name: "B Aksı Tuğla Duvar Yükü",
    floorId: "floor-0",
    route: "10580",
    causeId: "cause-wall-axis-B-1-2",
    loadCase: "G",
    targetEntityId: "beam-1",
    magnitudeSI: knownFact(6.5, "user", "accepted"),
    unitSI: "kN/m",
  };
  bus.applyCommand({ type: "UpsertEntity", entity: wallLoad10580 });

  // Fiziksel yük değiştiği an eski F9 sonucu bayat (stale) işaretlenir!
  assert.equal(bus.getDocument().graph.analysisCache.status, "stale");

  // Aynı fiziksel duvarı bir de 10030 çizgisel döşeme yükü olarak ikinci kez ekleme girişimi reddedilir!
  const duplicate10030: LoadEntityV2 = {
    id: "load-2-dup",
    kind: "load",
    name: "Aynı Duvar Çizgisel Döşeme Yükü",
    floorId: "floor-0",
    route: "10030",
    causeId: "cause-wall-axis-B-1-2",
    loadCase: "G",
    targetEntityId: "slab-1",
    magnitudeSI: knownFact(6.5, "user", "accepted"),
    unitSI: "kN/m",
    lineSegmentM: { start: { x: 0, y: 4 }, end: { x: 6, y: 4 } },
  };
  assert.throws(
    () => bus.applyCommand({ type: "UpsertEntity", entity: duplicate10030 }),
    /Çift yük hatası.*cause-wall-axis-B-1-2/i,
  );
});

test("T18: Tek beton sınıfı kuralı aynı binada ikinci farklı beton sınıfını reddeder ve SwitchBuildingConcreteGrade tüm binayı atomik dönüştürür", () => {
  const bus = new CommandBus(createEmptyDocumentV2());
  const secondConcrete: MaterialV2 = {
    id: "mat-c35",
    name: "C35/45",
    kind: "concrete",
    concreteGrade: "C35/45",
    fckMpa: knownFact(35, "user", "accepted"),
    fykMpa: knownFact(0, "document", "accepted"),
    elasticModulusMpa: knownFact(33000, "user", "accepted"),
    poisson: knownFact(0.2, "user", "accepted"),
    unitWeightTfM3: knownFact(2.5, "user", "accepted"),
    unitWeightKnM3: knownFact(2.5 * 9.80665, "user", "accepted"),
    k1Factor: knownFact(0.85, "user", "accepted"),
    isCatalogLocked: true,
  };

  assert.throws(
    () => bus.applyCommand({ type: "UpsertMaterial", material: secondConcrete }),
    /Tek beton sınıfı kuralı/i,
  );

  bus.applyCommand({ type: "SwitchBuildingConcreteGrade", targetGrade: "C30/37" });
  const concretes = bus.getDocument().graph.materials.filter((m) => m.kind === "concrete");
  assert.equal(concretes.length, 1);
  assert.equal(concretes[0]!.concreteGrade, "C30/37");
  assert.equal(concretes[0]!.fckMpa.value, 30);
});

test("T19: Büro profili (akdagmadeni-adr057 & c25-ekonomi-r2) Katman 1-2 kurallarını uygular, açık mühendis kararını ezmez ve 2. çağrıda idempotent kalır", () => {
  const doc = createEmptyDocumentV2({ documentId: "office-doc" });
  // Mühendis Radye sekmesinde Ø16 çapını açıkça kabul etmiş olsun
  doc.graph.rebarPool.tabs.raft.allowedDiametersMm = knownFact([14, 16], "user", "accepted", ["engineer-raft-choice"]);

  const first = applyOfficeProfile(doc, "akdagmadeni-adr057");
  const concrete = first.document.graph.materials.find((m) => m.kind === "concrete")!;
  assert.equal(concrete.concreteGrade, "C25/30");
  assert.equal(concrete.unitWeightTfM3.value, 2.5);
  assert.ok(Math.abs((concrete.unitWeightKnM3.value ?? 0) - 24.516625) < EPS);

  // Kirişte Ø12 kapalı ([8, 10, 14])
  assert.deepEqual(first.document.graph.rebarPool.tabs.beam.allowedDiametersMm.value, [8, 10, 14]);
  // Radyede açık mühendis kararı ([14, 16]) EZİLMEDİ!
  assert.deepEqual(first.document.graph.rebarPool.tabs.raft.allowedDiametersMm.value, [14, 16]);
  assert.ok(first.skippedUserDecisions.some((key) => key.includes("raft")));

  // Kiriş 25x50 cm ve Merdiven 15 cm Ø14 2323=false
  assert.equal(first.document.graph.elementDefaults.beamSectionBM.value, 0.25);
  assert.equal(first.document.graph.elementDefaults.beamSectionHM.value, 0.5);
  assert.equal(first.document.graph.elementDefaults.stairThicknessM.value, 0.15);
  assert.equal(first.document.graph.elementDefaults.stairMainBarDiaMm.value, 14);
  assert.equal(first.document.graph.elementDefaults.stairSmartConnect2323.value, false);

  // 2. kez uygulama: fark = 0 (tam idempotent)
  const second = applyOfficeProfile(first.document, "akdagmadeni-adr057");
  assert.equal(second.appliedChanges.length, 0);
  assert.deepEqual(computeDocumentHashes(second.document), computeDocumentHashes(first.document));

  const audit = auditOfficeProfile(second.document, "c25-ekonomi-r2");
  assert.equal(audit.profileId, "c25-ekonomi-r2");
  assert.ok(audit.protectedUserDecisions.length >= 1);
});

test("T20: Katman 3 saha/bina alanlarının büro profilinden kopyalanması kesin Türkçe hatayla engellenir", () => {
  const doc = createEmptyDocumentV2();
  assert.equal(LAYER_3_FORBIDDEN_PROFILE_KEYS.length, 11);

  for (const forbiddenKey of LAYER_3_FORBIDDEN_PROFILE_KEYS) {
    assert.throws(
      () =>
        applyOfficeProfile(doc, "akdagmadeni-adr057", {
          attemptedOverrides: { [forbiddenKey]: 1 },
        }),
      new RegExp(`Katman 3.*${forbiddenKey}`, "i"),
    );
  }
});

test("T21: v1 -> v2 göçü CadModel + StructuralProject + IdeProject verilerini kayıpsız taşır, C25 B420C TEST (γ=2.7) uyarısı ve çelişki kaydı üretir", () => {
  const cad: CadModel = createDemoModel();
  cad.materials = [
    {
      id: "concrete",
      name: "C25 B420C TEST",
      kind: "concrete",
      fckMpa: 25,
      unitWeightTfM3: 2.7,
    },
  ];
  const structural: StructuralProject = createStructuralProject(cad, "proj-v1-demo");
  structural.settings.concreteGrade = { value: "C30", source: "user_input", evidence: "statik-not" };
  structural.settings.qt = { value: 42.375, source: "native_decoded", evidence: "zemin-etudu" };

  const ideProject: IdeProject = {
    format: "ide10",
    filename: "ornek.ide10",
    name: "Örnek Bina",
    byteLength: 4096,
    floors: [{ id: "floor-0", name: "Zemin kat", elevation: 0, height: 3, sourceOffset: 100, endOffset: 200 }],
    elements: [
      {
        id: "ide-stair-1",
        nativeId: 901,
        name: "M01",
        type: "stair",
        floorId: "floor-0",
        points: [{ x: 1, y: 1 }],
        thickness: 0.15,
        bottom: 0,
        top: 3,
        sourceOffset: 500,
        primitiveType: 40,
        layerId: 10,
        nativeZ: 0,
        lateralOffset: 0,
        rotation: 0,
      },
      {
        id: "ide-band-1",
        nativeId: 902,
        name: "BK01",
        type: "band",
        floorId: "floor-0",
        points: [{ x: 0, y: 1 }, { x: 4, y: 1 }],
        width: 0.4,
        bottom: 2.85,
        top: 3,
        sourceOffset: 700,
        primitiveType: 128,
        layerId: 11,
        nativeZ: 3,
        lateralOffset: 0,
        rotation: 0,
      },
    ],
    coverage: {
      candidateRecords: 2,
      decodedRecords: 2,
      unsupportedRecords: 0,
      ignoredTemplateRecords: 0,
      holeRecords: 0,
      rejectedCandidates: 0,
      byType: { stair: 1, band: 1 },
      unsupportedTypes: {},
      limitations: [],
    },
    warnings: [],
    f9Results: {
      modalTables: [{ name: "Modal", modeCount: 3, frequenciesHz: [1.5, 1.8, 2.2] }],
      barForceStreamsCount: 4,
      nodalDisplacementStreamsCount: 1,
      shellResultStreamsCount: 1,
    },
  };

  const cadSnapshotBefore = JSON.stringify(cad);
  const { document, report } = migrateCadModelV1ToDocumentV2(cad, {
    structuralProject: structural,
    ideProject,
  });

  // Kaynak v1 nesnesi asla mutasyona uğramaz
  assert.equal(JSON.stringify(cad), cadSnapshotBefore);

  // Bozuk şablon malzemesi algılandı
  assert.equal(report.corruptedTemplateMaterialDetected, true);
  assert.ok(report.warnings.some((w) => w.includes("C25 B420C TEST")));

  // CadModel fck=25 vs StructuralProject C30 çelişkisi kaydedildi
  assert.ok(report.conflicts.length >= 1);
  // Girilmemiş saha gerçekleri (Ss, S1, soilClass vb.) unknown olarak raporlandı
  assert.ok(report.unknownFacts.some((u) => u.includes("Ss") || u.includes("sds")));

  // qt = 42.375 kPa bit-özdeş taşındı
  assert.equal(Object.is(document.graph.analysisSettings.tabs.foundationSoil.qtKnM2.value, 42.375), true);
  // Merdiven ve Bant kiriş (Δ=0) birinci sınıf varlıklara taşındı
  assert.equal(document.graph.stairs.length, 1);
  assert.equal(document.graph.bandBeams.length, 1);
  assert.equal(document.graph.bandBeams[0]!.femStiffnessContribution, 0);
});

test("T22: v1 -> v2 göçü aynı girdi üzerinde 2. kez çalıştırıldığında kararlı kimlikler ve özdeş physicsHash üretir (sıfır çoğalma)", () => {
  const cad = createDemoModel();
  cad.elements.push({
    id: "slab-loaded",
    name: "D2",
    type: "slab",
    floorId: "floor-0",
    materialId: "concrete",
    layer: "Döşemeler",
    points: [
      { x: 4, y: 0 },
      { x: 8, y: 0 },
      { x: 8, y: 4 },
      { x: 4, y: 4 },
    ],
    thickness: 0.15,
    finishLoad: 1.2,
    liveLoad: 2.0,
  });

  const run1 = migrateCadModelV1ToDocumentV2(cad);
  const run2 = migrateCadModelV1ToDocumentV2(cad);

  const hashes1 = computeDocumentHashes(run1.document);
  const hashes2 = computeDocumentHashes(run2.document);

  assert.equal(run1.document.documentId, run2.document.documentId);
  assert.equal(hashes1.physicsHash, hashes2.physicsHash);
  assert.equal(hashes1.documentHash, hashes2.documentHash);
  assert.deepEqual(
    run1.document.graph.beams.map((b) => b.id),
    run2.document.graph.beams.map((b) => b.id),
  );
  // S-3: Döşeme G/Q yükleri yalnızca SlabEntityV2 üzerinde yaşar, serbest area yüküne çiftlenmez.
  const migratedLoadedSlab = run1.document.graph.slabs.find((s) => s.id === "slab-loaded");
  assert.equal(migratedLoadedSlab?.deadFinishLoadKnM2.value, 1.2);
  assert.equal(migratedLoadedSlab?.liveLoadKnM2.value, 2.0);
  assert.equal(run1.document.graph.loads.length, 0);
  assert.equal(run1.document.graph.loads.length, run2.document.graph.loads.length);
});

test("T23: buildSolveRequestV1 deterministik SolveRequestV1 üretir, BAND elemanını FEM çubuklarından dışlar ve çözülmemiş çelişkide engeller", () => {
  const bus = new CommandBus(createEmptyDocumentV2({ documentId: "solve-req-doc" }));
  bus.applyCommand({ type: "UpsertEntity", entity: createBaseColumn() });
  bus.applyCommand({ type: "UpsertEntity", entity: createBaseBeam() });
  bus.applyCommand({ type: "UpsertEntity", entity: createBaseWall("wall-s1") });
  bus.applyCommand({
    type: "UpsertEntity",
    entity: createShearWallOpeningV2({
      id: "op-v0",
      name: "KAPI",
      floorId: "floor-0",
      hostId: "wall-s1",
      uOffsetM: 0.8,
      vBottomM: 0,
      widthM: 0.9,
      heightM: 2.1,
    }),
  });
  bus.applyCommand({
    type: "UpsertEntity",
    entity: createShearWallOpeningV2({
      id: "op-v5mm",
      name: "PENCERE",
      floorId: "floor-0",
      hostId: "wall-s1",
      uOffsetM: 2.2,
      vBottomM: 0.005,
      widthM: 1.0,
      heightM: 1.2,
    }),
  });
  const band: BandBeamEntityV2 = {
    id: "band-zero-fem",
    nativeId: null,
    kind: "band",
    bandType: "uType",
    name: "BK-U",
    floorId: "floor-0",
    materialId: "mat-c25",
    layer: "Kirişler",
    start: { x: 0, y: 2 },
    end: { x: 6, y: 2 },
    bM: 0.45,
    hM: 0.15,
    femStiffnessContribution: 0,
    rebarLockDS: { mode: "auto" },
    dwgProvenance: null,
  };
  bus.applyCommand({ type: "UpsertEntity", entity: band });

  const req1 = buildSolveRequestV1(bus.getDocument());
  const req2 = buildSolveRequestV1(bus.getDocument());
  assert.deepEqual(req1, req2);
  assert.equal(req1.schemaVersion, 1);
  assert.equal(req1.units, "SI_m_kN_s_rad");
  assert.equal(req1.blockedByConflicts, false);
  // BAND çubuk listesinde YOK, yalnız nonStructuralBandIds içinde izlenir
  assert.equal(req1.frameMembers.some((m) => m.entityId === "band-zero-fem"), false);
  assert.deepEqual(req1.nonStructuralBandIds, ["band-zero-fem"]);

  const wallShell = req1.shellRegions.find((s) => s.entityId === "wall-s1")!;
  assert.deepEqual(wallShell.boundaryNotchOpeningIds, ["op-v0"]);
  assert.deepEqual(wallShell.interiorHoleOpeningIds, ["op-v5mm"]);

  // Çözülmemiş engelleyici çelişki varsa SolveRequestV1 bloklanır
  const docWithConflict = structuredClone(bus.getDocument());
  docWithConflict.graph.conflicts.push({
    id: "conf-1",
    fieldPath: "materials.concreteGrade",
    sourceA: "CadModel",
    valueA: "C25",
    sourceB: "StructuralProject",
    valueB: "C30",
    severity: "blocking",
    resolved: false,
    note: "Çözülmemiş beton sınıfı çelişkisi",
  });
  const blockedReq = buildSolveRequestV1(docWithConflict);
  assert.equal(blockedReq.blockedByConflicts, true);
  assert.equal(blockedReq.blockingReasons.length, 1);
});

test("T24: Tüm temeller (radye+delik, sürekli, tekil, bağ), merdiven (15cm Ø14 2323=false 6 aks), bölme duvar ve alt diyalog iptali eksiksiz çalışır", () => {
  const bus = new CommandBus(createEmptyDocumentV2({ documentId: "full-family-doc" }));

  const raft: FoundationEntityV2 = {
    id: "fnd-raft-1",
    nativeId: null,
    kind: "foundation",
    foundationKind: "raft",
    name: "RD01",
    floorId: "floor-0",
    materialId: "mat-c25",
    layer: "Radye Döşeme",
    contour: [
      { x: -0.5, y: -0.5 },
      { x: 6.5, y: -0.5 },
      { x: 6.5, y: 4.5 },
      { x: -0.5, y: 4.5 },
    ],
    thicknessM: 0.5,
    ampatmanM: 0.5,
    meshTargetM: 0.25,
    momentAngleDeg: 0,
    subgradeReactionKoKnM3: knownFact(18000, "user", "accepted"),
    bearingCapacityQtKnM2: knownFact(196.133, "user", "accepted"),
    isBeamSupported: false,
    designAxisIds: [],
    openingIds: [],
    rebarLockDS: { mode: "auto" },
    dwgProvenance: null,
  };
  const continuous: FoundationEntityV2 = {
    id: "fnd-cont-1",
    nativeId: null,
    kind: "foundation",
    foundationKind: "continuous",
    name: "TK01",
    floorId: "floor-0",
    materialId: "mat-c25",
    layer: "S. Temel",
    start: { x: 0, y: 0 },
    end: { x: 6, y: 0 },
    widthM: 0.8,
    heightM: 0.6,
    eccentricityM: 0,
    ampatmanLeftM: 0.2,
    ampatmanRightM: 0.2,
    rebarLockDS: { mode: "auto" },
    dwgProvenance: null,
  };
  const isolated: FoundationEntityV2 = {
    id: "fnd-iso-1",
    nativeId: null,
    kind: "foundation",
    foundationKind: "isolated",
    name: "TT01",
    floorId: "floor-0",
    materialId: "mat-c25",
    layer: "Tekil Temel",
    columnId: null,
    position: { x: 8, y: 0 },
    lxM: 1.8,
    lyM: 1.8,
    heightM: 0.5,
    rotationRad: 0,
    rebarLockDS: { mode: "auto" },
    dwgProvenance: null,
  };
  const tieBeam: FoundationEntityV2 = {
    id: "fnd-tie-1",
    nativeId: null,
    kind: "foundation",
    foundationKind: "tieBeam",
    name: "BK-T01",
    floorId: "floor-0",
    materialId: "mat-c25",
    layer: "Temel Bağ Kirişi",
    start: { x: 6, y: 0 },
    end: { x: 8, y: 0 },
    bM: 0.3,
    hM: 0.5,
    topOffsetM: 0,
    rebarLockDS: { mode: "auto" },
    dwgProvenance: null,
  };
  const stair: StairEntityV2 = {
    id: "stair-1",
    nativeId: null,
    kind: "stair",
    name: "M01",
    floorId: "floor-0",
    materialId: "mat-c25",
    layer: "Merdiven",
    creationMode: "stmTemplate",
    stmTemplateName: "Merdiven-U-01.stm",
    routePolygonM: null,
    origin: { x: 2, y: 1 },
    rotationRad: 0,
    slabThicknessM: 0.15,
    mainBarDiaMm: 14,
    smartConnect2323: false,
    analysisMode: "withStructure",
    areas: [
      {
        id: "area-kol1",
        name: "KOL1",
        role: "flight",
        deadFinishLoadKnM2: knownFact(1.5, "user", "accepted"),
        liveLoadKnM2: knownFact(3.5, "user", "accepted"),
        riserCount: 9,
        riseM: 0.17,
        treadM: 0.28,
      },
    ],
    edgeSupports: [{ edgeIndex: 0, condition: "fixed", connectedElementId: null }],
    designAxisIds: ["da-1", "da-2", "da-3", "da-4", "da-5", "da-6"],
    rebarLockDS: { mode: "auto" },
    dwgProvenance: null,
  };
  const partitionWall: PartitionWallEntityV2 = {
    id: "dw-1",
    nativeId: null,
    kind: "partitionWall",
    name: "DW01",
    floorId: "floor-0",
    layer: "Duvarlar",
    start: { x: 0, y: 2 },
    end: { x: 6, y: 2 },
    thicknessM: 0.135,
    heightM: 2.5,
    unitWeightKnM2: knownFact(2.6, "user", "accepted"),
    causeId: "cause-dw-01",
    overridesUpperFloorBeam10580: false,
    dwgProvenance: null,
  };
  const raftHole: HorizontalOpeningEntityV2 = {
    id: "raft-pit-1",
    nativeId: null,
    kind: "opening",
    ownerKind: "raft",
    name: "ASANSOR-KUYUSU",
    floorId: "floor-0",
    hostId: "fnd-raft-1",
    polygonM: [
      { x: 1, y: 1 },
      { x: 2.5, y: 1 },
      { x: 2.5, y: 2.5 },
      { x: 1, y: 2.5 },
    ],
    minEdgeClearanceM: 0.5,
    affectsPunchingPerimeter: true,
    openingRebar: {
      enabled: true,
      barDiameterMm: 14,
      barCountPerSide: 3,
      anchorageLengthM: 0.7,
      diagonalBarsEnabled: true,
    },
    dwgProvenance: null,
  };
  const designAxis: DesignAxisEntityV2 = {
    id: "da-1",
    nativeId: null,
    kind: "designAxis",
    ownerKind: "stair",
    hostId: "stair-1",
    floorId: "floor-0",
    name: "HA1",
    direction: "x",
    axisIndex: 1,
    pointsM: [
      { x: 2, y: 1.5 },
      { x: 4, y: 1.5 },
    ],
    rebarMode: "topAndBottom",
    dwgProvenance: null,
  };

  bus.applyCommand({ type: "UpsertEntity", entity: raft });
  bus.applyCommand({ type: "UpsertEntity", entity: continuous });
  bus.applyCommand({ type: "UpsertEntity", entity: isolated });
  bus.applyCommand({ type: "UpsertEntity", entity: tieBeam });
  bus.applyCommand({ type: "UpsertEntity", entity: stair });
  bus.applyCommand({ type: "UpsertEntity", entity: partitionWall });
  bus.applyCommand({ type: "UpsertEntity", entity: raftHole });
  bus.applyCommand({ type: "UpsertEntity", entity: designAxis });

  assert.equal(bus.getDocument().graph.foundations.length, 4);
  assert.equal(bus.getDocument().graph.stairs.length, 1);
  assert.equal(bus.getDocument().graph.partitionWalls.length, 1);
  assert.equal(bus.getDocument().graph.designAxes.length, 1);
  const storedRaft = bus.getDocument().graph.foundations.find((f) => f.id === "fnd-raft-1");
  assert.equal(storedRaft?.foundationKind, "raft");
  if (storedRaft?.foundationKind === "raft") {
    assert.deepEqual(storedRaft.openingIds, ["raft-pit-1"]);
  }

  // Alt diyalog iptal edildiğinde yalnız alt taslak atılır, üst taslak korunur
  bus.beginDialogTransaction("Üst Diyalog");
  bus.stageDialogCommand({ type: "UpsertEntity", entity: createBaseBeam({ id: "beam-parent" }) });
  bus.beginChildDialog("Alt Diyalog");
  bus.stageDialogCommand({ type: "UpsertEntity", entity: createBaseBeam({ id: "beam-child-discarded" }) });
  bus.cancelChildDialog();

  assert.equal(bus.getWorkingDraft().graph.beams.some((b) => b.id === "beam-parent"), true);
  assert.equal(bus.getWorkingDraft().graph.beams.some((b) => b.id === "beam-child-discarded"), false);
  bus.commitDialogTransaction();
  assert.equal(bus.getDocument().graph.beams.some((b) => b.id === "beam-parent"), true);
  assert.equal(bus.getDocument().graph.beams.some((b) => b.id === "beam-child-discarded"), false);
});

test("T25: Geçersiz QuantityFieldState metni onayda reddedilir ve c25-ekonomi-r2 profili idempotent uygulanır", () => {
  const f0 = createQuantityFieldState({
    fieldId: "beam.h",
    dimension: "length",
    layer: "inputWork",
    displayUnit: "cm",
    decimals: 1,
    fact: knownFact(0.5, "user", "accepted"),
  });
  const invalid = editQuantityFieldRawText(f0, "50cm-abc");
  assert.equal(invalid.dirty, true);
  assert.ok(invalid.validationError !== null);
  assert.throws(() => commitQuantityFieldState(invalid), /Geçersiz nicelik/i);

  const doc = createEmptyDocumentV2({ documentId: "econ-doc" });
  const r1 = applyOfficeProfile(doc, "c25-ekonomi-r2");
  assert.deepEqual(r1.document.graph.rebarPool.tabs.slab.allowedDiametersMm.value, [8, 10]);
  assert.deepEqual(r1.document.graph.rebarPool.tabs.raft.allowedDiametersMm.value, [12, 14]);
  const r2 = applyOfficeProfile(r1.document, "c25-ekonomi-r2");
  assert.equal(r2.appliedChanges.length, 0);
});

test("T26 (F5-C1): Aynı rota içinde (causeId, loadCase) G+Q çifti geçerlidir; aynı (causeId, loadCase) tekrarı ve çapraz-rota kesin reddedilir", () => {
  const bus = new CommandBus(createEmptyDocumentV2({ documentId: "f5-c1-doc" }));
  bus.applyCommand({ type: "UpsertEntity", entity: createBaseSlab("slab-1") });
  bus.applyCommand({ type: "UpsertEntity", entity: createBaseBeam({ id: "beam-1" }) });

  const load10030G: LoadEntityV2 = {
    id: "ll-10030-g",
    kind: "load",
    name: "Bölme Duvarı G (10030)",
    floorId: "floor-0",
    route: "10030",
    causeId: "partition-wall-d01",
    loadCase: "G",
    targetEntityId: "slab-1",
    magnitudeSI: knownFact(4.903325, "user", "accepted"),
    unitSI: "kN/m",
    lineSegmentM: { start: { x: 3.1, y: 0.5 }, end: { x: 3.1, y: 3.5 } },
  };
  const load10030Q: LoadEntityV2 = {
    id: "ll-10030-q",
    kind: "load",
    name: "Bölme Duvarı Q (10030)",
    floorId: "floor-0",
    route: "10030",
    causeId: "partition-wall-d01",
    loadCase: "Q",
    targetEntityId: "slab-1",
    magnitudeSI: knownFact(0.980665, "user", "accepted"),
    unitSI: "kN/m",
    lineSegmentM: { start: { x: 3.1, y: 0.5 }, end: { x: 3.1, y: 3.5 } },
  };

  // Aynı causeId + aynı rota (10030) + farklı loadCase (G + Q) -> GEÇERLİ!
  bus.applyCommand({ type: "UpsertEntity", entity: load10030G });
  bus.applyCommand({ type: "UpsertEntity", entity: load10030Q });
  assert.equal(bus.getDocument().graph.loads.length, 2);

  // Aynı (causeId, loadCase="G") ikinci kayıt -> KESİN RED!
  assert.throws(
    () =>
      bus.applyCommand({
        type: "UpsertEntity",
        entity: { ...load10030G, id: "ll-10030-g-dup" },
      }),
    /Çift yük hatası.*partition-wall-d01/i,
  );

  // Aynı causeId ancak farklı rota (10580, farklı loadCase="S" olsa bile!) -> KESİN RED!
  assert.throws(
    () =>
      bus.applyCommand({
        type: "UpsertEntity",
        entity: {
          ...load10030Q,
          id: "ll-10580-cross",
          route: "10580",
          loadCase: "S",
          targetEntityId: "beam-1",
        },
      }),
    /Çift yük hatası.*çapraz rota.*partition-wall-d01/i,
  );

  // Aynı causeId farklı rota (dw_override) -> KESİN RED!
  assert.throws(
    () =>
      bus.applyCommand({
        type: "UpsertEntity",
        entity: {
          ...load10030Q,
          id: "ll-dw-cross",
          route: "dw_override",
          loadCase: "W",
        },
      }),
    /Çift yük hatası.*çapraz rota.*partition-wall-d01/i,
  );
});

function buildSyntheticK5LikeDoc() {
  const doc = createEmptyDocumentV2({
    documentId: "synth-k5-roundtrip",
    name: "Sentetik K5 3 Katli",
  });
  doc.graph.floors = [
    {
      id: "floor-0",
      nativeId: null,
      name: "Zemin Kat",
      index: 0,
      elevationM: 0,
      heightM: 3.2,
      architecturalOffsetM: 0,
      isRigidX: false,
      isRigidY: false,
      isBasement: false,
      isElevatorMachineRoom: false,
      liveLoadParticipationN: knownFact(0.3, "user", "accepted"),
    },
    {
      id: "floor-1",
      nativeId: null,
      name: "1. Normal Kat",
      index: 1,
      elevationM: 3.2,
      heightM: 3.0,
      architecturalOffsetM: 0,
      isRigidX: false,
      isRigidY: false,
      isBasement: false,
      isElevatorMachineRoom: false,
      liveLoadParticipationN: knownFact(0.3, "user", "accepted"),
    },
    {
      id: "floor-2",
      nativeId: null,
      name: "2. Normal Kat",
      index: 2,
      elevationM: 6.2,
      heightM: 3.0,
      architecturalOffsetM: 0,
      isRigidX: false,
      isRigidY: false,
      isBasement: false,
      isElevatorMachineRoom: false,
      liveLoadParticipationN: knownFact(0.3, "user", "accepted"),
    },
  ];
  const tbdy = doc.graph.analysisSettings.tabs.tbdySeismic;
  tbdy.ss = knownFact(1.15, "user", "accepted");
  tbdy.s1 = knownFact(0.31, "user", "accepted");
  tbdy.sds = knownFact(1.196, "user", "accepted");
  tbdy.sd1 = knownFact(0.6169, "user", "accepted");
  tbdy.soilClass = knownFact("ZC", "user", "accepted");
  tbdy.rCoefficientX = knownFact(6, "user", "accepted");
  tbdy.rCoefficientY = knownFact(6, "user", "accepted");
  tbdy.importanceI = knownFact(1.0, "user", "accepted");
  tbdy.liveLoadParticipationN = knownFact(0.3, "user", "accepted");
  tbdy.spectrumId = knownFact("DSF1", "user", "accepted");
  tbdy.latitude = knownFact(38.4237, "user", "accepted");
  tbdy.longitude = knownFact(27.1428, "user", "accepted");
  const fndSoil = doc.graph.analysisSettings.tabs.foundationSoil;
  fndSoil.koKnM3 = knownFact(2400 * EXACT_TF_TO_KN, "user", "accepted");
  fndSoil.qtKnM2 = knownFact(22 * EXACT_TF_TO_KN, "user", "accepted");
  doc.graph.rcParameters.dialogs.coverExposure.exposureClass = knownFact("XC2", "user", "accepted");

  for (let fi = 0; fi < 3; fi++) {
    const floorId = `floor-${fi}`;
    doc.graph.axes.push(
      {
        id: `ax-x-${fi}`,
        nativeId: null,
        kind: "axis",
        name: "A",
        floorId,
        layer: "Akslar",
        geometryKind: "line",
        start: { x: 0, y: 0 },
        end: { x: 6, y: 0 },
        orientation: "horizontal",
        labelSide: "both",
        extensionStartM: 0,
        extensionEndM: 0,
        isMinor: false,
        dwgProvenance: null,
      },
      {
        id: `ax-y-${fi}`,
        nativeId: null,
        kind: "axis",
        name: "1",
        floorId,
        layer: "Akslar",
        geometryKind: "line",
        start: { x: 0, y: 0 },
        end: { x: 0, y: 4 },
        orientation: "vertical",
        labelSide: "both",
        extensionStartM: 0,
        extensionEndM: 0,
        isMinor: false,
        dwgProvenance: null,
      },
    );
    const cols: [string, number, number][] = [
      ["S1", 0, 0],
      ["S2", 6, 0],
      ["S3", 6, 4],
      ["S4", 0, 4],
    ];
    for (const [cname, x, y] of cols) {
      doc.graph.columns.push({
        ...createBaseColumn({
          id: `col-${fi}-${cname}`,
          floorId,
          name: cname,
          position: { x, y },
          bM: 0.4,
          hM: 0.4,
          eccentricityXM: 0,
          eccentricityYM: 0,
          worldLockedFaces: null,
          anchorMode: "center",
        }),
      });
    }
    doc.graph.beams.push(
      createBaseBeam({ id: `bm-${fi}-1`, floorId, name: "K1", start: { x: 0, y: 0 }, end: { x: 6, y: 0 }, bM: 0.25, hM: 0.5 }),
      createBaseBeam({ id: `bm-${fi}-2`, floorId, name: "K2", start: { x: 6, y: 0 }, end: { x: 6, y: 4 }, bM: 0.25, hM: 0.5 }),
      createBaseBeam({ id: `bm-${fi}-3`, floorId, name: "K3", start: { x: 6, y: 4 }, end: { x: 0, y: 4 }, bM: 0.25, hM: 0.5 }),
    );
    const wallId = `wall-${fi}`;
    doc.graph.shearWalls.push({
      ...createBaseWall(wallId, floorId),
      name: "P1",
      start: { x: 0, y: 0 },
      end: { x: 0, y: 4 },
      thicknessM: 0.25,
    });
    // Alt katta v=0 kapı çentiği, üst katlarda v>0 pencere iç halkası
    doc.graph.openings.push(
      createShearWallOpeningV2({
        id: `op-wall-${fi}`,
        name: fi === 0 ? "KP1" : "PN1",
        floorId,
        hostId: wallId,
        uOffsetM: 1.5,
        vBottomM: fi === 0 ? 0 : 1.1,
        widthM: 0.8,
        heightM: fi === 0 ? 2.1 : 0.9,
      }),
    );
    const slabId = `slab-${fi}`;
    doc.graph.slabs.push({
      ...createBaseSlab(slabId, floorId),
      name: "D2",
      deadFinishLoadKnM2: knownFact(1.5, "user", "accepted"),
      liveLoadKnM2: knownFact(2.0, "user", "accepted"),
      openingIds: [`hole-slab-${fi}`],
    });
    doc.graph.openings.push({
      id: `hole-slab-${fi}`,
      nativeId: null,
      kind: "opening",
      ownerKind: "slab",
      name: "DB1",
      floorId,
      hostId: slabId,
      polygonM: [
        { x: 2.0, y: 1.0 },
        { x: 3.2, y: 1.0 },
        { x: 3.2, y: 2.2 },
        { x: 2.0, y: 2.2 },
      ],
      minEdgeClearanceM: 1.0,
      affectsPunchingPerimeter: false,
      openingRebar: {
        enabled: true,
        barDiameterMm: 14,
        barCountPerSide: 2,
        anchorageLengthM: 0.6,
        diagonalBarsEnabled: true,
      },
      dwgProvenance: null,
    });
    doc.graph.stairs.push({
      id: `stair-${fi}`,
      nativeId: null,
      kind: "stair",
      name: "MRD1",
      floorId,
      materialId: "mat-c25",
      layer: "Merdiven",
      creationMode: "stmTemplate",
      stmTemplateName: null,
      routePolygonM: null,
      origin: { x: 8.5, y: 1.5 },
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
    });
  }
  doc.graph.foundations.push({
    id: "raft-rd1",
    nativeId: null,
    kind: "foundation",
    foundationKind: "raft",
    name: "RD1",
    floorId: "floor-0",
    materialId: "mat-c25",
    layer: "Radye Döşeme",
    contour: [
      { x: -0.5, y: -0.5 },
      { x: 6.5, y: -0.5 },
      { x: 6.5, y: 4.5 },
      { x: -0.5, y: 4.5 },
    ],
    thicknessM: 0.55,
    ampatmanM: 0.5,
    meshTargetM: 0.5,
    momentAngleDeg: 0,
    subgradeReactionKoKnM3: knownFact(2400 * EXACT_TF_TO_KN, "user", "accepted"),
    bearingCapacityQtKnM2: knownFact(22 * EXACT_TF_TO_KN, "user", "accepted"),
    isBeamSupported: false,
    designAxisIds: [],
    openingIds: ["raft-hole-1"],
    rebarLockDS: { mode: "auto" },
    dwgProvenance: null,
  });
  doc.graph.openings.push({
    id: "raft-hole-1",
    nativeId: null,
    kind: "opening",
    ownerKind: "raft",
    name: "RD_BOSLUK",
    floorId: "floor-0",
    hostId: "raft-rd1",
    polygonM: [
      { x: 4.0, y: 1.5 },
      { x: 5.0, y: 1.5 },
      { x: 5.0, y: 2.5 },
      { x: 4.0, y: 2.5 },
    ],
    minEdgeClearanceM: 0.5,
    affectsPunchingPerimeter: true,
    openingRebar: {
      enabled: true,
      barDiameterMm: 14,
      barCountPerSide: 2,
      anchorageLengthM: 0.6,
      diagonalBarsEnabled: true,
    },
    dwgProvenance: null,
  });
  return doc;
}

test("T27 (WP-3 S-2/S-3/S-5): Sentetik 3 katlı (radye+boşluk, boşluklu döşeme, kapı/pencere perde boşluğu, merdiven) .ide11/.ide10 tam round-trip göçü", () => {
  const sourceDoc = buildSyntheticK5LikeDoc();
  const targets: Array<"ide11" | "ide10"> = ["ide11", "ide10"];

  for (const fmt of targets) {
    const compiled =
      fmt === "ide11"
        ? compileDocumentToIde11(sourceDoc, { strictLossless: true })
        : compileDocumentToIde10(sourceDoc, { strictLossless: true });
    assert.equal(compiled.ok, true, `${fmt} ilk derleme başarısız`);
    const bytes = compiled.bytes!;
    const ab = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;

    const ide = parseIde10(ab, `synth-k5.${fmt}`);
    const cad = importIdeWorkspace(ide);
    // S-2: options.ideProject geçmeden cad.ideImport?.source fallback'i çalışmalı!
    const { document: migrated, report } = migrateCadModelV1ToDocumentV2(cad);

    assert.equal(report.warnings.length, 0, `${fmt} beklenmeyen uyarı: ${report.warnings.join(" | ")}`);
    assert.equal(migrated.graph.foundations.length, 1, `${fmt} foundations`);
    assert.equal(migrated.graph.foundations[0]?.foundationKind, "raft");
    assert.equal(migrated.graph.foundations[0]?.name, "RD1");
    assert.equal(migrated.graph.stairs.length, 3, `${fmt} stairs`);
    assert.equal(migrated.graph.slabs.length, 3, `${fmt} holed slabs`);
    assert.equal(migrated.graph.openings.filter((o) => o.ownerKind === "slab").length, 3, `${fmt} slab holes`);
    assert.equal(migrated.graph.openings.filter((o) => o.ownerKind === "raft").length, 1, `${fmt} raft holes`);
    assert.equal(migrated.graph.openings.filter((o) => o.ownerKind === "shearWall").length, 3, `${fmt} wall openings`);
    assert.equal(
      migrated.graph.openings.some((o) => o.ownerKind === "shearWall" && o.boundaryKind === "bottomNotch_v0"),
      true,
      `${fmt} v=0 kapı çentiği korunmalı`,
    );
    assert.equal(
      migrated.graph.openings.filter((o) => o.ownerKind === "shearWall" && o.boundaryKind === "interiorHole_vPos").length,
      2,
      `${fmt} v>0 pencere iç halkaları korunmalı`,
    );
    assert.equal(migrated.graph.loads.length, 0, `${fmt} sahte serbest area yükü olmamalı`);
    assert.equal(migrated.graph.rcParameters.dialogs.coverExposure.exposureClass.value, "XC2");
    assert.equal(migrated.graph.rcParameters.dialogs.coverExposure.exposureClass.source, "native");
    assert.equal(migrated.graph.analysisSettings.tabs.tbdySeismic.rCoefficientX.value, 6);
    assert.equal(migrated.graph.analysisSettings.tabs.tbdySeismic.rCoefficientY.value, 6);
    assert.equal(migrated.graph.analysisSettings.tabs.tbdySeismic.importanceI.value, 1);
    assert.equal(migrated.graph.analysisSettings.tabs.tbdySeismic.liveLoadParticipationN.value, 0.3);
    assert.equal(migrated.nativeEnvelope?.sourceFilename, `synth-k5.${fmt}`);

    // Göç edilen belge hem .ide11 hem .ide10 hedefinde strictLossless: true ile yeniden derlenmeli!
    const reExport11 = compileDocumentToIde11(migrated, { strictLossless: true });
    const reExport10 = compileDocumentToIde10(migrated, { strictLossless: true });
    assert.equal(reExport11.ok, true, `${fmt}->ide11 strictLossless başarısız: ${JSON.stringify(reExport11.diagnostics)}`);
    assert.equal(reExport10.ok, true, `${fmt}->ide10 strictLossless başarısız: ${JSON.stringify(reExport10.diagnostics)}`);
    assert.equal(reExport11.diagnostics.length, 0);
    assert.equal(reExport10.diagnostics.length, 0);
  }
});

test("T28 (WP-3 S-2): X0 çevre etki sınıfı XO olarak normalize edilir ve nativeEnvelope doludur", () => {
  const cad = createDemoModel();
  const ide: IdeProject = {
    format: "ide11",
    filename: "x0-test.ide11",
    name: "X0 Test",
    byteLength: 2048,
    floors: [{ id: "floor-0", name: "Zemin kat", elevation: 0, height: 3, sourceOffset: 0, endOffset: 100 }],
    elements: [],
    coverage: {
      candidateRecords: 0,
      decodedRecords: 0,
      unsupportedRecords: 0,
      ignoredTemplateRecords: 0,
      holeRecords: 0,
      rejectedCandidates: 0,
      byType: {},
      unsupportedTypes: {},
      limitations: [],
    },
    warnings: [],
    seismicSoil: {
      exposureClass: "X0",
      rEntered: 7,
      rSelectedRatio: 1,
      liveLoadFactorN: 0.3,
      subgradeKoTfM3: 3000,
      bearingCapacityQtTfM2: 25,
      importanceI: 1.2,
      spectrumId: "DSF1",
      ss: 0.85,
      s1: 0.22,
      sds: 1.02,
      sd1: 0.33,
      latitude: 39.9,
      longitude: 32.85,
    },
  };
  const { document } = migrateCadModelV1ToDocumentV2(cad, { ideProject: ide });
  assert.equal(document.graph.rcParameters.dialogs.coverExposure.exposureClass.value, "XO");
  assert.equal(document.graph.analysisSettings.tabs.tbdySeismic.rCoefficientX.value, 7);
  assert.equal(document.graph.analysisSettings.tabs.tbdySeismic.rCoefficientY.value, 7);
  assert.equal(document.graph.analysisSettings.tabs.tbdySeismic.importanceI.value, 1.2);
  assert.equal(document.graph.analysisSettings.tabs.tbdySeismic.liveLoadParticipationN.value, 0.3);
  assert.equal(document.graph.analysisSettings.tabs.tbdySeismic.spectrumId.value, "DSF1");
  assert.equal(document.graph.analysisSettings.tabs.tbdySeismic.latitude.value, 39.9);
  assert.equal(document.graph.analysisSettings.tabs.tbdySeismic.longitude.value, 32.85);
  assert.equal(document.nativeEnvelope?.sourceFormat, "ide11-211220");
  assert.equal(document.nativeEnvelope?.sourceFilename, "x0-test.ide11");
});

test("T29 (WP-3 S-5): Sahipsiz perde boşluğu, aktarılamayan eleman ve unsupportedRecords şeffaf warnings üretir", () => {
  const cad = createDemoModel();
  const ide: IdeProject = {
    format: "ide10",
    filename: "warn-test.ide10",
    name: "Uyarı Test",
    byteLength: 1024,
    floors: [{ id: "floor-0", name: "Zemin kat", elevation: 0, height: 3, sourceOffset: 0, endOffset: 100 }],
    elements: [
      {
        id: "floor-0:777",
        nativeId: 777,
        name: "PN-ORPHAN",
        type: "wallOpening",
        floorId: "floor-0",
        points: [{ x: 0, y: 0 }, { x: 1, y: 0 }],
        sourceOffset: 50,
        primitiveType: 18,
        layerId: 95,
        nativeZ: 1.0,
        lateralOffset: 0,
        rotation: 0,
        wallOpening: {
          hostNativeId: 999999,
          sillElevationM: 1.0,
          widthM: 1.0,
          heightM: 1.2,
          centerOffsetM: 0,
          alignMode: 2,
        },
      },
      {
        id: "floor-0:888",
        nativeId: 888,
        name: "BILINMEYEN-1",
        type: "unknown",
        floorId: "floor-0",
        points: [{ x: 0, y: 0 }],
        sourceOffset: 80,
        primitiveType: 99,
        layerId: 1,
        nativeZ: 0,
        lateralOffset: 0,
        rotation: 0,
      },
    ],
    coverage: {
      candidateRecords: 3,
      decodedRecords: 2,
      unsupportedRecords: 1,
      ignoredTemplateRecords: 0,
      holeRecords: 0,
      rejectedCandidates: 0,
      byType: { wallOpening: 1, unknown: 1 },
      unsupportedTypes: { "Tür 99": 1 },
      limitations: [],
    },
    warnings: [],
  };
  const { report } = migrateCadModelV1ToDocumentV2(cad, { ideProject: ide });
  assert.ok(report.warnings.some((w) => w.includes("floor-0:777") && w.includes("PN-ORPHAN")));
  assert.ok(report.warnings.some((w) => w.includes("floor-0:888") && w.includes("BILINMEYEN-1")));
  assert.ok(report.warnings.some((w) => w.includes("1 kayıt") && w.includes("Tür 99")));
});

test("T30 (WP-3): ide-export validateIdeProjectSnapshot wallOpening meta doğrulamasını uygular", () => {
  const validProject: IdeProject = {
    format: "ide11",
    filename: "wo.ide11",
    name: "WO",
    byteLength: 512,
    floors: [{ id: "ide-floor-0", name: "Zemin Kat", elevation: 0, height: 3, sourceOffset: 0, endOffset: 100 }],
    elements: [
      {
        id: "ide-floor-0:10",
        nativeId: 10,
        name: "PN1",
        type: "wallOpening",
        floorId: "ide-floor-0",
        points: [{ x: 0, y: 0 }, { x: 0.7, y: 0 }],
        sourceOffset: 20,
        primitiveType: 18,
        layerId: 95,
        nativeZ: 1.35,
        lateralOffset: 0,
        rotation: 0,
        wallOpening: {
          hostNativeId: 1,
          sillElevationM: 1.35,
          widthM: 0.7,
          heightM: 0.55,
          centerOffsetM: 0,
          alignMode: 2,
          hostThicknessM: 0.25,
        },
      },
    ],
    coverage: {
      candidateRecords: 1,
      decodedRecords: 1,
      unsupportedRecords: 0,
      ignoredTemplateRecords: 0,
      holeRecords: 0,
      rejectedCandidates: 0,
      byType: { wallOpening: 1 },
      unsupportedTypes: {},
      limitations: [],
    },
    warnings: [],
  };
  assert.doesNotThrow(() => validateIdeProjectSnapshot(validProject));

  const invalidProject = structuredClone(validProject);
  invalidProject.elements[0]!.wallOpening!.widthM = -1;
  assert.throws(() => validateIdeProjectSnapshot(invalidProject), /hsynCAD IDE/);
});

const AUDIT_FIXTURE_DIR = "D:\\HsyncadIdeCadParite\\04-kanit-ve-durum\\2026-12-21-kod-denetimi";
const K5_IDE11 = path.join(AUDIT_FIXTURE_DIR, "k5-v2-strict.ide11");
const K5_IDE10 = path.join(AUDIT_FIXTURE_DIR, "k5-v2-strict.ide10");
const SAMPLE2_IDE11 = path.join(AUDIT_FIXTURE_DIR, "web-hsyncad-v2-ornek-2-katli-betonarme-bina-c25-30.ide11");
const SAMPLE2_IDE10 = path.join(AUDIT_FIXTURE_DIR, "web-hsyncad-v2-ornek-2-katli-betonarme-bina-c25-30.ide10");
const HAS_AUDIT_FIXTURES = [K5_IDE11, K5_IDE10, SAMPLE2_IDE11, SAMPLE2_IDE10].every((p) => fs.existsSync(p));

test("T31 (WP-3 Gerçek Dosya): K5 (.ide11/.ide10) ve 2 katlı örnek (.ide11/.ide10) kayıpsız göç + strictLossless yeniden derleme", { skip: !HAS_AUDIT_FIXTURES }, () => {
  const cases = [
    { file: K5_IDE11, expectedFloors: 3, expectedSlabs: 18, expectedFoundations: 1, expectedStairs: 3, expectedOpenings: 9, expectedFormat: "ide11-211220" },
    { file: K5_IDE10, expectedFloors: 3, expectedSlabs: 18, expectedFoundations: 1, expectedStairs: 3, expectedOpenings: 9, expectedFormat: "ide10-201094" },
    { file: SAMPLE2_IDE11, expectedFloors: 2, expectedSlabs: 2, expectedFoundations: 0, expectedStairs: 0, expectedOpenings: 0, expectedFormat: "ide11-211220" },
    { file: SAMPLE2_IDE10, expectedFloors: 2, expectedSlabs: 2, expectedFoundations: 0, expectedStairs: 0, expectedOpenings: 0, expectedFormat: "ide10-201094" },
  ] as const;

  for (const tc of cases) {
    const fileName = path.basename(tc.file);
    const buf = fs.readFileSync(tc.file);
    const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer;
    const ide = parseIde10(ab, fileName);
    const cad = importIdeWorkspace(ide);
    const { document, report } = migrateCadModelV1ToDocumentV2(cad);

    assert.equal(report.warnings.length, 0, `${fileName} uyarılar: ${report.warnings.join(" | ")}`);
    assert.equal(document.graph.floors.length, tc.expectedFloors, `${fileName} kat`);
    assert.equal(document.graph.slabs.length, tc.expectedSlabs, `${fileName} döşeme`);
    assert.equal(document.graph.foundations.length, tc.expectedFoundations, `${fileName} temel`);
    assert.equal(document.graph.stairs.length, tc.expectedStairs, `${fileName} merdiven`);
    assert.equal(document.graph.openings.length, tc.expectedOpenings, `${fileName} boşluk`);
    assert.equal(document.graph.loads.length, 0, `${fileName} serbest yük`);
    assert.equal(document.graph.rcParameters.dialogs.coverExposure.exposureClass.value, "XC2");
    assert.equal(document.nativeEnvelope?.sourceFormat, tc.expectedFormat);

    // WP-5 (Kusur #2): K5 Tip-13 D2 döşeme boşluklarında gerçek kenar açıklığı (~1.70 m) hesaplanır
    // ve GK-15 sahte "0.0 cm < 5 cm" uyarısı üretilmez.
    if (tc.expectedOpenings > 0) {
      const slabOpenings = document.graph.openings.filter(
        (o): o is HorizontalOpeningEntityV2 => o.ownerKind === "slab",
      );
      assert.equal(slabOpenings.length, 3, `${fileName} D2 döşeme boşluğu sayısı`);
      for (const op of slabOpenings) {
        assert.ok(
          op.minEdgeClearanceM > 0.5 && Math.abs(op.minEdgeClearanceM - 1.7) < 0.05,
          `${fileName} ${op.name} beklenmeyen minEdgeClearanceM=${op.minEdgeClearanceM}`,
        );
      }
      const gk15 = runGeometryCheck15(document);
      const fakeClearanceWarnings = gk15.items.filter(
        (f) => f.checkIndex === 15 && f.message.includes("0.0 cm"),
      );
      assert.equal(
        fakeClearanceWarnings.length,
        0,
        `${fileName} sahte GK-15 (0.0 cm) uyarısı bulundu: ${fakeClearanceWarnings.map((f) => f.message).join(" | ")}`,
      );
    }

    const bundle = exportDocumentBundleForDownload(document, {
      target: "both",
      strictLossless: true,
    });
    assert.equal(bundle.ok, true, `${fileName} bundle.ok=false: ${JSON.stringify(bundle.disclosure.diagnostics)}`);
    assert.deepEqual(bundle.disclosure.blockedFormats, []);
    assert.equal(bundle.disclosure.crossVersionO4Summary.ok, true);
  }
});
