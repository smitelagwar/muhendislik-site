import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  computeDocumentHashes,
  createEmptyDocumentV2,
  createShearWallOpeningV2,
  knownFact,
  type AxisEntityV2,
  type BandBeamEntityV2,
  type BeamEntityV2,
  type ColumnEntityV2,
  type HsyncadDocumentV2,
  type RaftFoundationV2,
  type ShearWallEntityV2,
  type SlabEntityV2,
  type StairEntityV2,
} from "../../../lib/hsyncad/document-v2";
import {
  HsyncadV2Store,
  RIBBON_10_TABS,
  buildPreDownloadDisclosure,
  buildStructureTree,
  getAdr055StatusColor,
  project3DPoint,
  resolveCommandShortcut,
} from "./hsyncad-v2-store";

function createSampleBuildingDocument(): HsyncadDocumentV2 {
  const doc = createEmptyDocumentV2({
    documentId: "doc-v2-shell-test",
    name: "Örnek 2 Katlı Betonarme Bina",
    floorHeightM: 3.0,
    concreteGrade: "C25/30",
  });

  doc.graph.floors.push({
    id: "floor-1",
    nativeId: 2,
    name: "1. Kat",
    index: 1,
    elevationM: 3.0,
    heightM: 3.0,
    architecturalOffsetM: 0,
    isRigidX: false,
    isRigidY: false,
    isBasement: false,
    isElevatorMachineRoom: false,
    liveLoadParticipationN: knownFact(0.3, "document", "accepted"),
  });

  const axisA: AxisEntityV2 = {
    id: "ax-a",
    nativeId: 10,
    kind: "axis",
    name: "A",
    floorId: "floor-0",
    layer: "AKS",
    geometryKind: "line",
    start: { x: 0, y: 0 },
    end: { x: 6, y: 0 },
    orientation: "horizontal",
    labelSide: "both",
    extensionStartM: 1,
    extensionEndM: 1,
    isMinor: false,
    dwgProvenance: null,
  };

  const axis1: AxisEntityV2 = {
    id: "ax-1",
    nativeId: 11,
    kind: "axis",
    name: "1",
    floorId: "floor-0",
    layer: "AKS",
    geometryKind: "line",
    start: { x: 0, y: 0 },
    end: { x: 0, y: 5 },
    orientation: "vertical",
    labelSide: "both",
    extensionStartM: 1,
    extensionEndM: 1,
    isMinor: false,
    dwgProvenance: null,
  };

  const col1: ColumnEntityV2 = {
    id: "col-s01",
    nativeId: 20,
    kind: "column",
    name: "S01",
    floorId: "floor-0",
    materialId: "mat-c25",
    layer: "KOLON",
    sectionKind: "rect",
    position: { x: 0, y: 0 },
    bM: 0.4,
    hM: 0.5,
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

  const col2: ColumnEntityV2 = {
    ...structuredClone(col1),
    id: "col-s02",
    nativeId: 21,
    name: "S02",
    sectionKind: "circle",
    position: { x: 6, y: 0 },
    bM: 0.45,
    hM: 0.45,
    diameterM: 0.45,
  };

  const beam1: BeamEntityV2 = {
    id: "bm-k01",
    nativeId: 30,
    kind: "beam",
    role: "primary",
    name: "K01",
    floorId: "floor-0",
    materialId: "mat-c25",
    layer: "KIRIS",
    start: { x: 0, y: 0 },
    end: { x: 6, y: 0 },
    bM: 0.25,
    hM: 0.5,
    align: "topOrLeftFace",
    eccentricityM: 0.125,
    worldLockedFace: { normalWorld: { x: 0, y: 1 }, offsetFromOriginM: 0.25 },
    topOffsetM: 0,
    endTopOffsetM: 0,
    curveSagittaM: 0,
    isInverted: false,
    connections: {
      start: { kind: "column", entityId: "col-s01" },
      end: { kind: "column", entityId: "col-s02" },
    },
    wallLoadSpec: null,
    rebarLockDS: { mode: "auto" },
    dwgProvenance: null,
  };

  const band1: BandBeamEntityV2 = {
    id: "band-b01",
    nativeId: 35,
    kind: "band",
    bandType: "outer",
    name: "BK01",
    floorId: "floor-0",
    materialId: "mat-c25",
    layer: "BANT",
    start: { x: 0, y: 2.5 },
    end: { x: 6, y: 2.5 },
    bM: 0.4,
    hM: 0.15,
    femStiffnessContribution: 0,
    rebarLockDS: { mode: "auto" },
    dwgProvenance: null,
  };

  const wall1: ShearWallEntityV2 = {
    id: "sw-p01",
    nativeId: 40,
    kind: "shearWall",
    name: "P01",
    floorId: "floor-0",
    materialId: "mat-c25",
    layer: "PERDE",
    start: { x: 0, y: 5 },
    end: { x: 3.5, y: 5 },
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

  const doorOp = createShearWallOpeningV2({
    id: "op-kapi-1",
    name: "Kapı-1",
    floorId: "floor-0",
    hostId: "sw-p01",
    uOffsetM: 0.6,
    vBottomM: 0,
    widthM: 0.9,
    heightM: 2.1,
  });

  const windowOp = createShearWallOpeningV2({
    id: "op-pencere-1",
    name: "Pencere-1",
    floorId: "floor-0",
    hostId: "sw-p01",
    uOffsetM: 2.0,
    vBottomM: 1.0,
    widthM: 1.0,
    heightM: 1.2,
  });

  const slab1: SlabEntityV2 = {
    id: "sl-d01",
    nativeId: 50,
    kind: "slab",
    slabSystem: "plate",
    name: "D01",
    floorId: "floor-0",
    materialId: "mat-c25",
    layer: "DOSEME",
    contour: [
      { x: 0, y: 0 },
      { x: 6, y: 0 },
      { x: 6, y: 5 },
      { x: 0, y: 5 },
    ],
    boundaryElementIds: ["bm-k01", "sw-p01"],
    thicknessM: 0.15,
    topOffsetM: 0,
    cantileverEdges: [],
    deadFinishLoadKnM2: knownFact(1.5, "document", "accepted"),
    liveLoadKnM2: knownFact(2.0, "document", "accepted"),
    designAxisIds: [],
    openingIds: [],
    rebarLockDS: { mode: "auto" },
    dwgProvenance: null,
  };

  const raft1: RaftFoundationV2 = {
    id: "fnd-rd01",
    nativeId: 60,
    kind: "foundation",
    foundationKind: "raft",
    name: "RD01",
    floorId: "floor-0",
    materialId: "mat-c25",
    layer: "RADYE",
    contour: [
      { x: -0.5, y: -0.5 },
      { x: 6.5, y: -0.5 },
      { x: 6.5, y: 5.5 },
      { x: -0.5, y: 5.5 },
    ],
    thicknessM: 0.5,
    ampatmanM: 0.5,
    meshTargetM: 0.5,
    momentAngleDeg: 0,
    subgradeReactionKoKnM3: knownFact(15000, "user", "accepted"),
    bearingCapacityQtKnM2: knownFact(250, "user", "accepted"),
    isBeamSupported: false,
    designAxisIds: [],
    openingIds: [],
    rebarLockDS: { mode: "auto" },
    dwgProvenance: null,
  };

  const stair1: StairEntityV2 = {
    id: "st-m01",
    nativeId: 70,
    kind: "stair",
    name: "M01",
    floorId: "floor-0",
    materialId: "mat-c25",
    layer: "MERDIVEN",
    creationMode: "stmTemplate",
    stmTemplateName: "Düz Çift Kollu",
    routePolygonM: null,
    origin: { x: 4.2, y: 2.0 },
    rotationRad: 0,
    slabThicknessM: 0.15,
    mainBarDiaMm: 14,
    smartConnect2323: false,
    analysisMode: "withStructure",
    areas: [
      {
        id: "st-a1",
        name: "KOL1",
        role: "flight",
        deadFinishLoadKnM2: knownFact(1.5, "document", "accepted"),
        liveLoadKnM2: knownFact(3.5, "document", "accepted"),
        riserCount: 8,
        riseM: 0.1875,
        treadM: 0.28,
      },
    ],
    edgeSupports: [],
    designAxisIds: [],
    rebarLockDS: { mode: "auto" },
    dwgProvenance: null,
  };

  doc.graph.axes.push(axisA, axis1);
  doc.graph.columns.push(col1, col2);
  doc.graph.beams.push(beam1);
  doc.graph.bandBeams.push(band1);
  doc.graph.shearWalls.push(wall1);
  doc.graph.openings.push(doorOp, windowOp);
  doc.graph.slabs.push(slab1);
  doc.graph.foundations.push(raft1);
  doc.graph.stairs.push(stair1);
  return doc;
}

test("10 şerit sekmesi kataloğu ideCAD Statik 11.28 sırasını ve kapsam rozetlerini eksiksiz içerir", () => {
  assert.equal(RIBBON_10_TABS.length, 10);
  assert.deepEqual(
    RIBBON_10_TABS.map((t) => t.label),
    [
      "Betonarme",
      "Çelik",
      "Birleşim",
      "Objeler",
      "Değiştir",
      "Araçlar",
      "Ayarlar",
      "Görüntü",
      "Analiz ve Tasarım",
      "Raporlar & Çizimler",
    ],
  );
  // Çelik ve Birleşim sekmeleri ANA-PLAN §3.2 gereği kapsam-dışı işaretli olmalı
  assert.equal(RIBBON_10_TABS[1]?.outOfScope, true);
  assert.equal(RIBBON_10_TABS[2]?.outOfScope, true);
  assert.equal(RIBBON_10_TABS[0]?.outOfScope, false);

  // Betonarme sekmesinde temel eleman kısayolları mevcut olmalı
  const betonarmeShortcuts = RIBBON_10_TABS[0]!.groups
    .flatMap((g) => g.items)
    .map((item) => item.shortcut?.toLowerCase())
    .filter((s): s is string => Boolean(s));
  for (const required of ["ak", "kl", "kr", "pr", "ds", "rd", "md"]) {
    assert.ok(
      betonarmeShortcuts.includes(required),
      `Betonarme sekmesinde "${required}" kısayolu eksik.`,
    );
  }
});

test("komut satırı kısayol çözümleyici tüm zorunlu ideCAD kısayollarını çözer ve bilinmeyen komutu reddeder", () => {
  const cases: Array<[string, string]> = [
    ["ak", "tool:axis"],
    ["KL", "tool:column"],
    ["kr", "tool:beam"],
    ["ki", "tool:beam"],
    ["pr", "tool:shearWall"],
    ["ds", "tool:slab"],
    ["rd", "tool:raft"],
    ["md", "tool:stair"],
    ["kg", "modal:story-settings"],
    ["gk", "drawer:gk"],
    ["f9", "action:pre-analysis"],
    ["F9", "action:pre-analysis"],
    ["ctrl+e", "action:open-properties"],
    ["Ctrl+Q", "modal:ctrl-q-rebar"],
  ];

  for (const [input, expectedAction] of cases) {
    const resolved = resolveCommandShortcut(input);
    assert.ok(resolved !== null, `"${input}" komutu çözülemedi.`);
    assert.equal(resolved.actionId, expectedAction);
  }

  assert.equal(resolveCommandShortcut("bilinmeyen_komut_xyz"), null);
  assert.equal(resolveCommandShortcut("   "), null);
});

test("UI oturum etkileşimleri (tema, sekme, kat, 2B/3B seçim, hover, kamera, ADR-055, modal) physicsHash ve documentHash değerini ASLA değiştirmez", () => {
  const doc = createSampleBuildingDocument();
  const store = new HsyncadV2Store(doc);
  const hashesBefore = computeDocumentHashes(store.getDocument());
  const revisionBefore = store.getDocument().revision;

  store.setTheme("light");
  store.setTheme("dark");
  store.setActiveRibbonTab(8);
  store.setActiveFloor("floor-1");
  store.setSelection(["col-s01", "bm-k01"]);
  store.setHoveredEntity("sw-p01");
  store.setHoveredEntity(null);
  store.setViewportMode("2d-only");
  store.setViewportMode("3d-only");
  store.setViewportMode("dual-2d-3d");
  store.setAdr055DisplayMode("all-deficiencies");
  store.setAdr055DisplayMode("analysis-model");
  store.setCamera2D({ centerX: 4, centerY: 2.5, zoom: 1.8 });
  store.setCamera3D({ azimuthDeg: 55, elevationDeg: 35, distanceM: 22, showDeficiencies: true });
  store.updateCoordinateBox({ xM: 2.5, yM: 3.1, zM: 3.0, lockX: true });
  store.openModal({ kind: "save-as-ide" });
  store.closeModal();
  store.executeCommandLine("kl");
  store.executeCommandLine("gk");
  store.executeCommandLine("gecersiz_komut");

  const hashesAfter = computeDocumentHashes(store.getDocument());
  assert.equal(hashesAfter.physicsHash, hashesBefore.physicsHash);
  assert.equal(hashesAfter.solveHash, hashesBefore.solveHash);
  assert.equal(hashesAfter.designHash, hashesBefore.designHash);
  assert.equal(hashesAfter.documentHash, hashesBefore.documentHash);
  assert.equal(store.getDocument().revision, revisionBefore);

  // Komut geçmişi kaydedilmiş olmalı
  const ui = store.getUiState();
  assert.equal(ui.commandHistory.length, 3);
  assert.equal(ui.commandHistory[2]?.status, "error");
});

test("CommandBus üzerinden belge mutasyonu ve Undo/Redo store ile atomik çalışır", () => {
  const doc = createSampleBuildingDocument();
  const store = new HsyncadV2Store(doc);
  const initialHash = computeDocumentHashes(store.getDocument()).physicsHash;

  store.dispatchDocumentCommand({
    type: "ResizeWithLockedFace",
    targetKind: "beam",
    entityId: "bm-k01",
    nextBM: 0.3,
    nextHM: 0.55,
  });

  const changedHash = computeDocumentHashes(store.getDocument()).physicsHash;
  assert.notEqual(changedHash, initialHash);
  assert.equal(store.getUndoCount(), 1);
  assert.equal(store.getRedoCount(), 0);

  store.undo();
  assert.equal(computeDocumentHashes(store.getDocument()).physicsHash, initialHash);
  assert.equal(store.getRedoCount(), 1);

  store.redo();
  assert.equal(computeDocumentHashes(store.getDocument()).physicsHash, changedHash);
});

test("Yapı Ağacı projeksiyonu birebir Tasarım ve Sonuç hiyerarşisini üretir ve arama filtresiyle daraltır", () => {
  const doc = createSampleBuildingDocument();
  const tree = buildStructureTree(doc, "floor-0", "");

  assert.equal(tree.length, 2);
  assert.equal(tree[0]?.label, "Tasarım");
  assert.equal(tree[1]?.label, "Sonuç");

  const designLabels = tree[0]!.children.map((n) => n.label);
  assert.deepEqual(designLabels, [
    "Malzemeler",
    "Kesitler",
    "Analiz Modeli",
    "Analiz",
    "Çizimler (Katlar)",
  ]);

  const resultLabels = tree[1]!.children.map((n) => n.label);
  assert.deepEqual(resultLabels, [
    "Proje Hataları",
    "Döşemeler",
    "Kirişler",
    "Kolonlar",
    "Perdeler",
    "Perde Grubu",
    "Sürekli Temel",
    "Tekil Temel",
    "Radye Döşemeler",
    "Temel Bağ Kirişleri",
    "Merdivenler",
  ]);

  // Perde Grubu altında PG1 yer almalı
  const wallGroupBranch = tree[1]!.children.find((n) => n.label === "Perde Grubu");
  assert.ok(wallGroupBranch);
  assert.equal(wallGroupBranch.children.length, 1);
  assert.ok(wallGroupBranch.children[0]?.label.includes("PG1"));

  // Arama filtresi yalnız eşleşen dalı bırakmalı
  const filtered = buildStructureTree(doc, "floor-0", "RD01");
  const resultBranch = filtered.find((n) => n.id === "root-sonuc");
  assert.ok(resultBranch);
  const raftBranch = resultBranch.children.find((n) => n.label === "Radye Döşemeler");
  assert.ok(raftBranch);
  assert.equal(raftBranch.children.length, 1);
  assert.equal(raftBranch.children[0]?.entityId, "fnd-rd01");
});

test("ADR-055 renk eşlemesi Yeşil=YETERLİ, Kırmızı=YETERSİZ, Amber=UYARI döndürür ve 3B projeksiyon deterministiktir", () => {
  const passLight = getAdr055StatusColor("sufficient", "light");
  const failDark = getAdr055StatusColor("insufficient", "dark");
  const warnDark = getAdr055StatusColor("warning", "dark");

  assert.equal(passLight.badgeTr, "YETERLİ");
  assert.equal(failDark.badgeTr, "YETERSİZ");
  assert.equal(warnDark.badgeTr, "UYARI");
  assert.notEqual(passLight.fill, failDark.fill);
  assert.notEqual(failDark.fill, warnDark.fill);

  const p1 = project3DPoint(
    { x: 3, y: 2, z: 3 },
    { x: 3, y: 2.5, z: 1.5 },
    { azimuthDeg: 35, elevationDeg: 28, distanceM: 18 },
    { width: 600, height: 400 },
  );
  const p2 = project3DPoint(
    { x: 3, y: 2, z: 3 },
    { x: 3, y: 2.5, z: 1.5 },
    { azimuthDeg: 35, elevationDeg: 28, distanceM: 18 },
    { width: 600, height: 400 },
  );
  assert.deepEqual(p1, p2);
  assert.ok(Number.isFinite(p1.sx) && Number.isFinite(p1.sy));
});

test("Farklı Kaydet ön-bildirim kapısı (KARAR-D03 & O10) engelleyici çelişki/opak kayıtta .ide10/.ide11'i bloklar, .hsyncad'e izin verir", () => {
  const cleanDoc = createSampleBuildingDocument();
  const cleanIde11 = buildPreDownloadDisclosure(cleanDoc, "ide11");
  assert.equal(cleanIde11.canDownload, true);
  assert.equal(cleanIde11.blockingIssues.length, 0);
  assert.equal(cleanIde11.targetHeaderTag, "211220");
  assert.equal(cleanIde11.sha256.documentHash.length, 64);
  assert.equal(cleanIde11.sha256.physicsHash.length, 64);

  const cleanIde10 = buildPreDownloadDisclosure(cleanDoc, "ide10");
  assert.equal(cleanIde10.canDownload, true);
  assert.equal(cleanIde10.targetHeaderTag, "201091");
  assert.equal(cleanIde10.formatLabelTr, "ideCAD 10 Uyumlu Proje (.ide10 · 201091)");

  // Engelleyici çelişki + doğrulanmamış opak kayıt ekle
  const blockedDoc = structuredClone(cleanDoc);
  blockedDoc.graph.conflicts.push({
    id: "conf-1",
    fieldPath: "beams[bm-k01].bM",
    sourceA: "DWG Rev B",
    valueA: 0.2,
    sourceB: "Mühendis Kararı",
    valueB: 0.25,
    severity: "blocking",
    resolved: false,
    note: "Kiriş genişliği çelişkisi çözülmeden native export yapılamaz.",
  });
  blockedDoc.nativeEnvelope = {
    sourceFormat: "ide11-211220",
    sourceFilename: "ornek.ide11",
    sourceByteLength: 1024,
    sourceSha256: "a".repeat(64),
    records: [
      {
        id: "op-1",
        tag: "UNVERIFIED_POST_TENSION",
        disposition: "blockUntilVerified",
        dependentEntityIds: ["bm-k01"],
        byteLength: 128,
        sha256: "b".repeat(64),
        note: "Doğrulanmamış ardgerme kaydı hedef sürümde bloklu.",
      },
    ],
  };

  const blockedIde10 = buildPreDownloadDisclosure(blockedDoc, "ide10");
  assert.equal(blockedIde10.canDownload, false);
  assert.equal(blockedIde10.blockingIssues.length, 2);

  // .hsyncad kanonik kayıpsız JSON her durumda indirilebilir olmalı
  const losslessHsyncad = buildPreDownloadDisclosure(blockedDoc, "hsyncad");
  assert.equal(losslessHsyncad.canDownload, true);
  assert.equal(losslessHsyncad.blockingIssues.length, 0);
  assert.ok(losslessHsyncad.warnings.length >= 1);
});

test("Koordinat Kutusu X/Y/Z kilitleri, çoklu seçim (additive), hover temizliği ve store aboneliği doğru çalışır", () => {
  const doc = createSampleBuildingDocument();
  const store = new HsyncadV2Store(doc, "light");
  let notifyCount = 0;
  const unsub = store.subscribe(() => {
    notifyCount += 1;
  });

  // İlk koordinat güncellemesi
  store.updateCoordinateBox({ xM: 3.0, yM: 4.0 });
  assert.equal(store.getUiState().coordinateBox.xM, 3.0);
  assert.equal(store.getUiState().coordinateBox.yM, 4.0);
  assert.equal(Number(store.getUiState().coordinateBox.lengthM.toFixed(4)), 5.0);

  // X kilidi açıkken xM değişmemeli, yM değişmeli
  store.updateCoordinateBox({ lockX: true });
  store.updateCoordinateBox({ xM: 9.5, yM: 6.0 });
  assert.equal(store.getUiState().coordinateBox.xM, 3.0);
  assert.equal(store.getUiState().coordinateBox.yM, 6.0);

  // Çoklu seçim + 2B/3B hover temizliği
  store.toggleSelection("col-s01", false);
  store.toggleSelection("bm-k01", true);
  assert.deepEqual(store.getUiState().selectedEntityIds, ["col-s01", "bm-k01"]);
  store.toggleSelection("col-s01", true);
  assert.deepEqual(store.getUiState().selectedEntityIds, ["bm-k01"]);

  store.setHoveredEntity("sw-p01");
  assert.equal(store.getUiState().hoveredEntityId, "sw-p01");
  store.setHoveredEntity(null);
  assert.equal(store.getUiState().hoveredEntityId, null);

  // Ctrl+E seçili eleman varken özellik modalını açmalı; seçim boşken açmamalı
  store.executeCommandLine("ctrl+e");
  assert.equal(store.getUiState().activeModal?.kind, "element-dialog");
  store.closeModal();
  store.clearSelection();
  store.executeCommandLine("ctrl+e");
  assert.equal(store.getUiState().activeModal, null);

  // F9 ön analiz çekmecesini ve ADR-055 Tüm Yetersizlikler modunu etkinleştirmeli
  store.executeCommandLine("f9");
  assert.equal(store.getUiState().qaDrawerOpen, true);
  assert.equal(store.getUiState().qaDrawerTab, "pre-analysis");
  assert.equal(store.getUiState().adr055DisplayMode, "all-deficiencies");
  assert.equal(store.getUiState().camera3D.showDeficiencies, true);

  assert.ok(notifyCount >= 8);
  unsub();
});

test("T-F9.3B UI cila değişmezleri: .ide10 201091 etiketi, O10 SHA-256 tam sarma ve TBDY adım özeti kırpılma koruması", () => {
  const currentDir = dirname(fileURLToPath(import.meta.url));
  const saveAsModalSrc = readFileSync(resolve(currentDir, "save-as-ide-modal.tsx"), "utf8");
  const storeSrc = readFileSync(resolve(currentDir, "hsyncad-v2-store.ts"), "utf8");
  const shellCss = readFileSync(resolve(currentDir, "hsyncad-v2-shell.module.css"), "utf8");
  const tbdyModalSrc = readFileSync(
    resolve(currentDir, "../dialogs/tbdy-wizard-modal.tsx"),
    "utf8",
  );
  const dialogCss = readFileSync(
    resolve(currentDir, "../dialogs/dialog-engine.module.css"),
    "utf8",
  );

  // 1. .ide10 kartında ve store disclosure bilgisinde gerçek başlık sürümü olan "201091" bulunmalı
  assert.ok(
    saveAsModalSrc.includes('"201091 · Donörsüz"'),
    '.ide10 kartı "201091 · Donörsüz" etiketini içermelidir.',
  );
  assert.equal(
    saveAsModalSrc.includes("201094"),
    false,
    "save-as-ide-modal.tsx eski 201094 etiketini içermemelidir.",
  );
  assert.equal(
    storeSrc.includes("201094"),
    false,
    "hsyncad-v2-store.ts eski 201094 etiketini içermemelidir.",
  );

  // 2. O10 SHA-256 64 haneli hex dizgeleri sağ kenarda kırpılmadan sarılmalı
  const hashCodeBlock = shellCss.match(/\.hashCode\s*\{[^}]*\}/)?.[0] ?? "";
  assert.ok(hashCodeBlock.includes("word-break: break-all"), ".hashCode word-break: break-all içermelidir.");
  assert.ok(hashCodeBlock.includes("overflow-wrap: anywhere"), ".hashCode overflow-wrap: anywhere içermelidir.");
  assert.equal(
    hashCodeBlock.includes("text-overflow: ellipsis"),
    false,
    ".hashCode 64 haneli hex dizgesini ellipsis ile kırpmamalıdır.",
  );

  // 3. TBDY 2018 sol adım listesinde SDS/SD1 özeti sağ kenarda taşmamalı
  const wizardItemBlock = dialogCss.match(/\.wizardStepItem\s*\{[^}]*\}/)?.[0] ?? "";
  const wizardExprBlock = dialogCss.match(/\.wizardExpr\s*\{[^}]*\}/)?.[0] ?? "";
  assert.ok(wizardItemBlock.includes("flex-wrap: wrap"), ".wizardStepItem flex-wrap: wrap içermelidir.");
  assert.ok(wizardExprBlock.includes("text-overflow: ellipsis"), ".wizardExpr text-overflow: ellipsis içermelidir.");
  assert.ok(wizardExprBlock.includes("overflow: hidden"), ".wizardExpr overflow: hidden içermelidir.");
  assert.ok(wizardExprBlock.includes("max-width: 100%"), ".wizardExpr max-width: 100% içermelidir.");
  assert.ok(
    tbdyModalSrc.includes("styles.wizardStepTitle"),
    "tbdy-wizard-modal.tsx adım başlığını styles.wizardStepTitle ile sarmalıdır.",
  );
  assert.ok(
    tbdyModalSrc.includes("title={sel.expression}"),
    "tbdy-wizard-modal.tsx özet değerinde title={sel.expression} sağlamalıdır.",
  );
});

