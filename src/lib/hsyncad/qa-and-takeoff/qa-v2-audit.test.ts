import assert from "node:assert/strict";
import test from "node:test";

import {
  computeDocumentHashes,
  createEmptyDocumentV2,
  createShearWallOpeningV2,
  createStandardConcreteMaterialV2,
  knownFact,
  type BandBeamEntityV2,
  type BeamEntityV2,
  type ColumnEntityV2,
  type DesignAxisEntityV2,
  type HorizontalOpeningEntityV2,
  type HsyncadDocumentV2,
  type LoadEntityV2,
  type RaftFoundationV2,
  type ShearWallEntityV2,
  type SlabEntityV2,
  type StairEntityV2,
} from "../document-v2";
import { runQaV2Audit } from "./qa-v2-audit";

function makeReadyDocument(): HsyncadDocumentV2 {
  const doc = createEmptyDocumentV2({
    documentId: "doc-qa-ready",
    name: "QA v2.0 Tam Uyumlu Referans Bina",
    floorHeightM: 3.0,
    concreteGrade: "C25/30",
  });

  // XC2 çevre etki sınıfı
  doc.graph.rcParameters.dialogs.coverExposure.exposureClass = knownFact("XC2", "user");

  // ADR-057 3-çap (Ø8 / Ø10 / Ø14) donatı havuzu
  for (const tabKey of Object.keys(doc.graph.rebarPool.tabs) as Array<keyof typeof doc.graph.rebarPool.tabs>) {
    doc.graph.rebarPool.tabs[tabKey].allowedDiametersMm = knownFact([8, 10, 14], "user");
    doc.graph.rebarPool.tabs[tabKey].preferredStirrupDiaMm = knownFact(8, "user");
  }

  // Katman-3 saha & deprem kilidi (tamamı source="user")
  const seismic = doc.graph.analysisSettings.tabs.tbdySeismic;
  seismic.ss = knownFact(0.824, "user", "accepted", ["afad-2026"]);
  seismic.s1 = knownFact(0.215, "user", "accepted", ["afad-2026"]);
  seismic.sds = knownFact(0.95, "user", "accepted", ["afad-2026"]);
  seismic.sd1 = knownFact(0.32, "user", "accepted", ["afad-2026"]);
  seismic.soilClass = knownFact("ZC", "user", "accepted", ["zemin-etudu"]);
  seismic.bks = knownFact(3, "user", "accepted", ["tbdy"]);
  seismic.importanceI = knownFact(1.0, "user", "accepted", ["tbdy"]);
  seismic.liveLoadParticipationN = knownFact(0.3, "user", "accepted", ["tbdy"]);
  seismic.rCoefficientX = knownFact(8, "user", "accepted", ["tbdy"]);
  seismic.rCoefficientY = knownFact(8, "user", "accepted", ["tbdy"]);
  seismic.dCoefficientX = knownFact(3, "user", "accepted", ["tbdy"]);
  seismic.dCoefficientY = knownFact(3, "user", "accepted", ["tbdy"]);
  seismic.dts = knownFact("1", "user", "accepted", ["tbdy"]);
  seismic.bys = knownFact(7, "user", "accepted", ["tbdy"]);
  seismic.latitude = knownFact(39.6602, "user", "accepted", ["afad-2026"]);
  seismic.longitude = knownFact(35.8837, "user", "accepted", ["afad-2026"]);
  seismic.wizardCompleted = knownFact(true, "user", "accepted", ["tbdy-wizard"]);

  const soil = doc.graph.analysisSettings.tabs.foundationSoil;
  soil.soilClass = knownFact("ZC", "user", "accepted", ["zemin-etudu"]);
  soil.koKnM3 = knownFact(25000, "user", "accepted", ["zemin-etudu"]);
  soil.qtKnM2 = knownFact(240, "user", "accepted", ["zemin-etudu"]);

  // Temiz tek katlı çerçeve + döşeme + radye + merdiven + perde
  const cols: ColumnEntityV2[] = [
    {
      id: "c1",
      nativeId: null,
      kind: "column",
      name: "S01",
      floorId: "floor-0",
      materialId: "mat-c25",
      layer: "Kolon",
      sectionKind: "rect",
      position: { x: 0, y: 0 },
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
      support: { restrained: [true, true, true, true, true, true], stiffness: null },
      rebarLockDS: { mode: "auto" },
      dwgProvenance: null,
    },
    {
      id: "c2",
      nativeId: null,
      kind: "column",
      name: "S02",
      floorId: "floor-0",
      materialId: "mat-c25",
      layer: "Kolon",
      sectionKind: "rect",
      position: { x: 5, y: 0 },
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
      support: { restrained: [true, true, true, true, true, true], stiffness: null },
      rebarLockDS: { mode: "auto" },
      dwgProvenance: null,
    },
    {
      id: "c3",
      nativeId: null,
      kind: "column",
      name: "S03",
      floorId: "floor-0",
      materialId: "mat-c25",
      layer: "Kolon",
      sectionKind: "rect",
      position: { x: 5, y: 4 },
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
      support: { restrained: [true, true, true, true, true, true], stiffness: null },
      rebarLockDS: { mode: "auto" },
      dwgProvenance: null,
    },
    {
      id: "c4",
      nativeId: null,
      kind: "column",
      name: "S04",
      floorId: "floor-0",
      materialId: "mat-c25",
      layer: "Kolon",
      sectionKind: "rect",
      position: { x: 0, y: 4 },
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
      support: { restrained: [true, true, true, true, true, true], stiffness: null },
      rebarLockDS: { mode: "auto" },
      dwgProvenance: null,
    },
  ];
  doc.graph.columns.push(...cols);

  const beams: BeamEntityV2[] = [
    {
      id: "b1",
      nativeId: null,
      kind: "beam",
      role: "primary",
      name: "K101",
      floorId: "floor-0",
      materialId: "mat-c25",
      layer: "Kiriş",
      start: { x: 0, y: 0 },
      end: { x: 5, y: 0 },
      bM: 0.25,
      hM: 0.5,
      align: "topOrLeftFace",
      eccentricityM: -0.125,
      worldLockedFace: { normalWorld: { x: 0, y: 1 }, offsetFromOriginM: 0 },
      topOffsetM: 0,
      endTopOffsetM: 0,
      curveSagittaM: 0,
      isInverted: false,
      connections: { start: { kind: "column", entityId: "c1" }, end: { kind: "column", entityId: "c2" } },
      wallLoadSpec: { causeId: "cause-k101-wall", wallHeightM: 2.5, unitWeightKnM2: 3.1, lineLoadKnPerM: 7.75 },
      rebarLockDS: { mode: "auto" },
      dwgProvenance: null,
    },
    {
      id: "b2",
      nativeId: null,
      kind: "beam",
      role: "primary",
      name: "K102",
      floorId: "floor-0",
      materialId: "mat-c25",
      layer: "Kiriş",
      start: { x: 5, y: 0 },
      end: { x: 5, y: 4 },
      bM: 0.25,
      hM: 0.5,
      align: "center",
      eccentricityM: 0,
      worldLockedFace: null,
      topOffsetM: 0,
      endTopOffsetM: 0,
      curveSagittaM: 0,
      isInverted: false,
      connections: { start: { kind: "column", entityId: "c2" }, end: { kind: "column", entityId: "c3" } },
      wallLoadSpec: null,
      rebarLockDS: { mode: "auto" },
      dwgProvenance: null,
    },
    {
      id: "b3",
      nativeId: null,
      kind: "beam",
      role: "primary",
      name: "K103",
      floorId: "floor-0",
      materialId: "mat-c25",
      layer: "Kiriş",
      start: { x: 5, y: 4 },
      end: { x: 0, y: 4 },
      bM: 0.25,
      hM: 0.5,
      align: "center",
      eccentricityM: 0,
      worldLockedFace: null,
      topOffsetM: 0,
      endTopOffsetM: 0,
      curveSagittaM: 0,
      isInverted: false,
      connections: { start: { kind: "column", entityId: "c3" }, end: { kind: "column", entityId: "c4" } },
      wallLoadSpec: null,
      rebarLockDS: { mode: "auto" },
      dwgProvenance: null,
    },
    {
      id: "b4",
      nativeId: null,
      kind: "beam",
      role: "primary",
      name: "K104",
      floorId: "floor-0",
      materialId: "mat-c25",
      layer: "Kiriş",
      start: { x: 0, y: 4 },
      end: { x: 0, y: 0 },
      bM: 0.25,
      hM: 0.5,
      align: "center",
      eccentricityM: 0,
      worldLockedFace: null,
      topOffsetM: 0,
      endTopOffsetM: 0,
      curveSagittaM: 0,
      isInverted: false,
      connections: { start: { kind: "column", entityId: "c4" }, end: { kind: "column", entityId: "c1" } },
      wallLoadSpec: null,
      rebarLockDS: { mode: "auto" },
      dwgProvenance: null,
    },
  ];
  doc.graph.beams.push(...beams);

  const band: BandBeamEntityV2 = {
    id: "band-1",
    nativeId: null,
    kind: "band",
    bandType: "inner",
    name: "BK01",
    floorId: "floor-0",
    materialId: "mat-c25",
    layer: "Bant Kiriş",
    start: { x: 0, y: 2 },
    end: { x: 5, y: 2 },
    bM: 0.4,
    hM: 0.15,
    femStiffnessContribution: 0,
    rebarLockDS: { mode: "auto" },
    dwgProvenance: null,
  };
  doc.graph.bandBeams.push(band);

  const slab: SlabEntityV2 = {
    id: "s1",
    nativeId: null,
    kind: "slab",
    slabSystem: "plate",
    name: "D101",
    floorId: "floor-0",
    materialId: "mat-c25",
    layer: "Döşeme",
    contour: [{ x: 0, y: 0 }, { x: 5, y: 0 }, { x: 5, y: 4 }, { x: 0, y: 4 }],
    boundaryElementIds: ["b1", "b2", "b3", "b4"],
    thicknessM: 0.14,
    topOffsetM: 0,
    cantileverEdges: [],
    deadFinishLoadKnM2: knownFact(1.5, "user"),
    liveLoadKnM2: knownFact(2.0, "user"),
    designAxisIds: ["da-sx", "da-sy"],
    openingIds: [],
    rebarLockDS: { mode: "auto" },
    dwgProvenance: null,
  };
  doc.graph.slabs.push(slab);

  const raft: RaftFoundationV2 = {
    id: "r1",
    nativeId: null,
    kind: "foundation",
    foundationKind: "raft",
    name: "RD01",
    floorId: "floor-0",
    materialId: "mat-c25",
    layer: "Radye",
    contour: [{ x: -0.5, y: -0.5 }, { x: 5.5, y: -0.5 }, { x: 5.5, y: 4.5 }, { x: -0.5, y: 4.5 }],
    thicknessM: 0.5,
    ampatmanM: 0.5,
    meshTargetM: 0.5,
    momentAngleDeg: 0,
    subgradeReactionKoKnM3: knownFact(25000, "user"),
    bearingCapacityQtKnM2: knownFact(240, "user"),
    isBeamSupported: false,
    designAxisIds: ["da-rx", "da-ry"],
    openingIds: [],
    rebarLockDS: { mode: "auto" },
    dwgProvenance: null,
  };
  doc.graph.foundations.push(raft);

  const axes: DesignAxisEntityV2[] = [
    {
      id: "da-sx",
      nativeId: null,
      kind: "designAxis",
      ownerKind: "slab",
      hostId: "s1",
      floorId: "floor-0",
      name: "HA-SX",
      direction: "x",
      axisIndex: 1,
      pointsM: [{ x: 0.2, y: 2 }, { x: 4.8, y: 2 }],
      rebarMode: "topAndBottom",
      dwgProvenance: null,
    },
    {
      id: "da-sy",
      nativeId: null,
      kind: "designAxis",
      ownerKind: "slab",
      hostId: "s1",
      floorId: "floor-0",
      name: "HA-SY",
      direction: "y",
      axisIndex: 2,
      pointsM: [{ x: 2.5, y: 0.2 }, { x: 2.5, y: 3.8 }],
      rebarMode: "topAndBottom",
      dwgProvenance: null,
    },
    {
      id: "da-rx",
      nativeId: null,
      kind: "designAxis",
      ownerKind: "raft",
      hostId: "r1",
      floorId: "floor-0",
      name: "HA-RX",
      direction: "x",
      axisIndex: 1,
      pointsM: [{ x: 0, y: 2 }, { x: 5, y: 2 }],
      rebarMode: "topAndBottom",
      dwgProvenance: null,
    },
    {
      id: "da-ry",
      nativeId: null,
      kind: "designAxis",
      ownerKind: "raft",
      hostId: "r1",
      floorId: "floor-0",
      name: "HA-RY",
      direction: "y",
      axisIndex: 2,
      pointsM: [{ x: 2.5, y: 0 }, { x: 2.5, y: 4 }],
      rebarMode: "topAndBottom",
      dwgProvenance: null,
    },
  ];
  doc.graph.designAxes.push(...axes);

  const stair: StairEntityV2 = {
    id: "st1",
    nativeId: null,
    kind: "stair",
    name: "M01",
    floorId: "floor-0",
    materialId: "mat-c25",
    layer: "Merdiven",
    creationMode: "stmTemplate",
    stmTemplateName: "U-Donuslu-1",
    routePolygonM: null,
    origin: { x: 1.0, y: 1.0 },
    rotationRad: 0,
    slabThicknessM: 0.15,
    mainBarDiaMm: 14,
    smartConnect2323: false,
    analysisMode: "withStructure",
    areas: [
      {
        id: "st1-kol1",
        name: "KOL1",
        role: "flight",
        deadFinishLoadKnM2: knownFact(1.5, "user"),
        liveLoadKnM2: knownFact(3.5, "user"),
        riserCount: 8,
        riseM: 0.175,
        treadM: 0.28,
      },
    ],
    edgeSupports: [
      { edgeIndex: 0, condition: "fixed", connectedElementId: "r1" },
      { edgeIndex: 1, condition: "connectedToElement", connectedElementId: "b3" },
    ],
    designAxisIds: [],
    rebarLockDS: { mode: "auto" },
    dwgProvenance: null,
  };
  doc.graph.stairs.push(stair);

  // Taze F9 analiz önbelleği (physicsHash eşleşiyor)
  const hashes = computeDocumentHashes(doc);
  doc.graph.analysisCache = {
    status: "valid",
    physicsHashAtSolve: hashes.physicsHash,
    solveHashAtSolve: hashes.solveHash,
    source: "idecad_f9",
    modalFrequenciesHz: [2.8, 3.1, 4.2],
    recordedAtIso: "2026-12-14T09:00:00Z",
  };

  return doc;
}

test("Tüm 6 kapıdan (G1..G6) geçen temiz referans bina READY kararı ve Türkçe yönetici özeti üretir", () => {
  const doc = makeReadyDocument();
  const audit = runQaV2Audit(doc);

  assert.equal(audit.overallVerdict, "READY");
  assert.equal(audit.gates.length, 6);
  assert.deepEqual(
    audit.gates.map((g) => g.gateId),
    ["G1", "G2", "G3", "G4", "G5", "G6"],
  );
  for (const gate of audit.gates) {
    assert.equal(gate.status, "PASS", `${gate.gateId} PASS bekleniyordu: ${gate.findings.map((f) => f.message).join("; ")}`);
  }
  assert.ok(audit.executiveSummaryTr.includes("READY") || audit.executiveSummaryTr.includes("HAZIR"));
});

test("G1: Yasak 'C25 B420C TEST (γ=2.70)' şablonunu ve çoklu beton sınıfını FAIL ile reddeder", () => {
  const docCorrupted = makeReadyDocument();
  const concrete = docCorrupted.graph.materials.find((m) => m.kind === "concrete")!;
  concrete.name = "C25 B420C TEST";
  concrete.unitWeightTfM3 = knownFact(2.7, "native");
  concrete.unitWeightKnM3 = knownFact(2.7 * 9.80665, "native");
  concrete.isCorruptedTemplate = true;

  const audit1 = runQaV2Audit(docCorrupted);
  const g1a = audit1.gates.find((g) => g.gateId === "G1")!;
  assert.equal(g1a.status, "FAIL");
  assert.equal(audit1.overallVerdict, "BLOCKED");
  assert.ok(g1a.findings.some((f) => f.code === "G1_CORRUPTED_CONCRETE_TEMPLATE" || f.code === "G1_INVALID_UNIT_WEIGHT"));

  // İki farklı beton sınıfı kullanılması (C25/30 + C30/37) -> tek beton sınıfı ihlali
  const docMulti = makeReadyDocument();
  const c30 = createStandardConcreteMaterialV2("C30/37", "mat-c30", "user");
  docMulti.graph.materials.push(c30);
  docMulti.graph.columns[0]!.materialId = "mat-c30";

  const audit2 = runQaV2Audit(docMulti);
  const g1b = audit2.gates.find((g) => g.gateId === "G1")!;
  assert.equal(g1b.status, "FAIL");
  assert.ok(g1b.findings.some((f) => f.code === "G1_MULTIPLE_CONCRETE_GRADES"));
});

test("G2: Katman-3 saha/deprem alanları profilden miras alındıysa veya eksikse FAIL döner", () => {
  const docProfileLeak = makeReadyDocument();
  docProfileLeak.graph.analysisSettings.tabs.tbdySeismic.ss = knownFact(1.15, "profile", "accepted", ["profile:akdagmadeni-adr057"]);
  docProfileLeak.graph.analysisSettings.tabs.foundationSoil.qtKnM2 = knownFact(200, "profile", "accepted", ["istanbul-default"]);

  const audit = runQaV2Audit(docProfileLeak);
  const g2 = audit.gates.find((g) => g.gateId === "G2")!;
  assert.equal(g2.status, "FAIL");
  assert.equal(audit.overallVerdict, "BLOCKED");
  assert.ok(g2.findings.some((f) => f.code === "G2_LAYER3_FORBIDDEN_SOURCE"));
});

test("G3: 25x50 dışı kirişte WARN, çift causeId yük çakışmasında FAIL döner", () => {
  const docWarn = makeReadyDocument();
  docWarn.graph.beams[0]!.bM = 0.3;
  docWarn.graph.beams[0]!.hM = 0.6;
  // Taze cache güncelle
  const hashes = computeDocumentHashes(docWarn);
  docWarn.graph.analysisCache.physicsHashAtSolve = hashes.physicsHash;
  docWarn.graph.analysisCache.solveHashAtSolve = hashes.solveHash;

  const auditWarn = runQaV2Audit(docWarn);
  const g3Warn = auditWarn.gates.find((g) => g.gateId === "G3")!;
  assert.equal(g3Warn.status, "WARN");
  assert.equal(auditWarn.overallVerdict, "NEEDS_REVIEW");
  assert.ok(g3Warn.findings.some((f) => f.code === "G3_NONSTANDARD_BEAM_SECTION"));

  // Çift causeId (kiriş 10580 + LoadEntityV2 10030 aynı causeId) -> FAIL!
  const docDupLoad = makeReadyDocument();
  const dupLoad: LoadEntityV2 = {
    id: "load-dup-10030",
    kind: "load",
    name: "Çift Duvar Yükü",
    floorId: "floor-0",
    route: "10030",
    causeId: "cause-k101-wall",
    loadCase: "G",
    targetEntityId: "b1",
    magnitudeSI: knownFact(7.75, "user"),
    unitSI: "kN/m",
  };
  docDupLoad.graph.loads.push(dupLoad);

  const auditDup = runQaV2Audit(docDupLoad);
  const g3Dup = auditDup.gates.find((g) => g.gateId === "G3")!;
  assert.equal(g3Dup.status, "FAIL");
  assert.equal(auditDup.overallVerdict, "BLOCKED");
  assert.ok(g3Dup.findings.some((f) => f.code === "G3_DUPLICATE_LOAD_CAUSE"));
});

test("G4: ADR-057 3-çap (Ø8/Ø10/Ø14) dışı çap ve bayatlamış DS kilidi WARN üretir", () => {
  const doc = makeReadyDocument();
  doc.revision = 5;
  doc.graph.rebarPool.tabs.beam.allowedDiametersMm = knownFact([8, 10, 12, 14, 16, 18], "user");
  doc.graph.columns[0]!.rebarLockDS = { mode: "locked", lockedAtRevision: 2 };
  doc.graph.beams[0]!.rebarLockDS = { mode: "review", reviewReason: "Kesit büyütüldü" };
  const hashes = computeDocumentHashes(doc);
  doc.graph.analysisCache.physicsHashAtSolve = hashes.physicsHash;
  doc.graph.analysisCache.solveHashAtSolve = hashes.solveHash;

  const audit = runQaV2Audit(doc);
  const g4 = audit.gates.find((g) => g.gateId === "G4")!;
  assert.equal(g4.status, "WARN");
  assert.ok(g4.findings.some((f) => f.code === "G4_OUTSIDE_THREE_DIA_POOL"));
  assert.ok(g4.findings.some((f) => f.code === "G4_STALE_OR_REVIEW_DS_LOCK"));
});

test("G5: Perde v=0/v>0 tutarsızlığı, sahipsiz tip-13 boşluk ve merdiven 2323/15cm/Ø14 sapmaları yakalanır", () => {
  const doc = makeReadyDocument();
  const wall: ShearWallEntityV2 = {
    id: "w1",
    nativeId: null,
    kind: "shearWall",
    name: "P01",
    floorId: "floor-0",
    materialId: "mat-c25",
    layer: "Perde",
    start: { x: 0, y: 4 },
    end: { x: 3.5, y: 4 },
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
  doc.graph.shearWalls.push(wall);

  // N4 bozulması: vBottomM > 0 ama boundaryKind zorla bottomNotch_v0 yapılmış
  const brokenOpening = createShearWallOpeningV2({
    id: "op-n4-bad",
    name: "Bozuk-Boşluk",
    floorId: "floor-0",
    hostId: "w1",
    uOffsetM: 0.5,
    vBottomM: 0.9,
    widthM: 0.8,
    heightM: 1.0,
  });
  const corruptedWallOp = {
    ...brokenOpening,
    boundaryKind: "bottomNotch_v0" as const,
  } as unknown as typeof brokenOpening;

  // Sahipsiz döşeme boşluğu
  const orphanSlabOp: HorizontalOpeningEntityV2 = {
    id: "op-slab-orphan",
    nativeId: null,
    kind: "opening",
    ownerKind: "slab",
    name: "DB_YETIM",
    floorId: "floor-0",
    hostId: "slab-yok",
    polygonM: [{ x: 1, y: 1 }, { x: 2, y: 1 }, { x: 2, y: 2 }, { x: 1, y: 2 }],
    minEdgeClearanceM: 0.1,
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
  doc.graph.openings.push(corruptedWallOp, orphanSlabOp);

  // Merdiven 2323=true ve 12cm Ø12 sapması
  doc.graph.stairs[0]!.smartConnect2323 = true;
  doc.graph.stairs[0]!.slabThicknessM = 0.12;
  doc.graph.stairs[0]!.mainBarDiaMm = 12;

  const audit = runQaV2Audit(doc);
  const g5 = audit.gates.find((g) => g.gateId === "G5")!;
  assert.equal(g5.status, "FAIL");
  assert.ok(g5.findings.some((f) => f.code === "G5_WALL_OPENING_N4_VIOLATION"));
  assert.ok(g5.findings.some((f) => f.code === "G5_HORIZONTAL_OPENING_HOST_BROKEN"));
  assert.ok(g5.findings.some((f) => f.code === "G5_STAIR_SMART_CONNECT_2323"));
  assert.ok(g5.findings.some((f) => f.code === "G5_STAIR_STANDARD_DEVIATION"));
});

test("G6 (N5 Koruması): Geometri değiştikten sonra analysisCache='valid' eski physicsHash taşıyorsa FAIL döner", () => {
  const doc = makeReadyDocument();
  // Önbellek "valid" ve eski physicsHash taşıyor ama şimdi kiriş yükünü değiştiriyoruz!
  doc.graph.beams[0]!.wallLoadSpec!.lineLoadKnPerM = 12.5;

  const audit = runQaV2Audit(doc);
  const g6 = audit.gates.find((g) => g.gateId === "G6")!;
  assert.equal(g6.status, "FAIL");
  assert.equal(audit.overallVerdict, "BLOCKED");
  assert.ok(g6.findings.some((f) => f.code === "G6_STALE_ANALYSIS_CACHE_CLAIMED_VALID"));
});

test("G6: Analiz henüz çalıştırılmamışsa (status='none') diğer kapılar temizken NEEDS_REVIEW döner", () => {
  const doc = makeReadyDocument();
  doc.graph.analysisCache = {
    status: "none",
    physicsHashAtSolve: null,
    solveHashAtSolve: null,
    source: "none",
    modalFrequenciesHz: [],
    recordedAtIso: null,
  };

  const audit = runQaV2Audit(doc);
  const g6 = audit.gates.find((g) => g.gateId === "G6")!;
  assert.equal(g6.status, "WARN");
  assert.equal(audit.overallVerdict, "NEEDS_REVIEW");
  assert.ok(g6.findings.some((f) => f.code === "G6_ANALYSIS_CACHE_NOT_FRESH"));
});

test("G1 XC2 profil sızıntısı ve G2 İstanbul varsayılan koordinat/zemin sınıfı uyuşmazlığı FAIL verir", () => {
  const doc = makeReadyDocument();
  doc.graph.rcParameters.dialogs.coverExposure.exposureClass = knownFact("XC2", "profile", "accepted", ["profile:akdagmadeni-adr057"]);
  doc.graph.analysisSettings.tabs.tbdySeismic.latitude = knownFact(41.0082, "document");
  doc.graph.analysisSettings.tabs.tbdySeismic.longitude = knownFact(28.9784, "document");
  doc.graph.analysisSettings.tabs.foundationSoil.soilClass = knownFact("ZD", "user");

  const audit = runQaV2Audit(doc);
  const g1 = audit.gates.find((g) => g.gateId === "G1")!;
  const g2 = audit.gates.find((g) => g.gateId === "G2")!;
  assert.equal(g1.status, "FAIL");
  assert.ok(g1.findings.some((f) => f.code === "G1_EXPOSURE_CLASS_FROM_PROFILE"));
  assert.equal(g2.status, "FAIL");
  assert.ok(g2.findings.some((f) => f.code === "G2_ISTANBUL_DEFAULT_COORDINATES"));
  assert.ok(g2.findings.some((f) => f.code === "G2_SOIL_CLASS_MISMATCH"));
});

test("G3 yüz-hizalı kirişte worldLockedFace eksikliği WARN, G6 blockUntilVerified opak kayıt FAIL verir", () => {
  const doc = makeReadyDocument();
  doc.graph.beams[0]!.align = "topOrLeftFace";
  doc.graph.beams[0]!.worldLockedFace = null;
  doc.nativeEnvelope = {
    sourceFormat: "ide11-211220",
    sourceFilename: "ornek.ide11",
    sourceByteLength: 1024,
    sourceSha256: "abc",
    records: [
      {
        id: "opq-1",
        tag: "UNKNOWN_BLOCK",
        disposition: "blockUntilVerified",
        dependentEntityIds: ["b1"],
        byteLength: 64,
        sha256: "def",
        note: "Doğrulanmamış alan",
      },
    ],
  };

  const audit = runQaV2Audit(doc);
  const g3 = audit.gates.find((g) => g.gateId === "G3")!;
  const g6 = audit.gates.find((g) => g.gateId === "G6")!;
  assert.ok(g3.findings.some((f) => f.code === "G3_ALIGNED_BEAM_MISSING_WORLD_FACE_LOCK"));
  assert.equal(g6.status, "FAIL");
  assert.ok(g6.findings.some((f) => f.code === "G6_UNVERIFIED_OPAQUE_RECORDS"));
});

test("F5-C1 (G3): Aynı 10030 rotasında G+Q çifti PASS alır; aynı (causeId, loadCase) tekrarı veya çapraz rota FAIL alır", () => {
  const doc = makeReadyDocument();
  const loadG: LoadEntityV2 = {
    id: "ll-10030-g",
    kind: "load",
    name: "D101 Bölme Duvarı G",
    floorId: "floor-0",
    route: "10030",
    causeId: "cause-d101-partition",
    loadCase: "G",
    targetEntityId: "s1",
    magnitudeSI: knownFact(4.9, "user"),
    unitSI: "kN/m",
    lineSegmentM: { start: { x: 2.5, y: 0.5 }, end: { x: 2.5, y: 3.5 } },
  };
  const loadQ: LoadEntityV2 = {
    id: "ll-10030-q",
    kind: "load",
    name: "D101 Bölme Duvarı Q",
    floorId: "floor-0",
    route: "10030",
    causeId: "cause-d101-partition",
    loadCase: "Q",
    targetEntityId: "s1",
    magnitudeSI: knownFact(1.0, "user"),
    unitSI: "kN/m",
    lineSegmentM: { start: { x: 2.5, y: 0.5 }, end: { x: 2.5, y: 3.5 } },
  };
  doc.graph.loads.push(loadG, loadQ);
  const hashes = computeDocumentHashes(doc);
  doc.graph.analysisCache.physicsHashAtSolve = hashes.physicsHash;
  doc.graph.analysisCache.solveHashAtSolve = hashes.solveHash;

  const auditOk = runQaV2Audit(doc);
  const g3Ok = auditOk.gates.find((g) => g.gateId === "G3")!;
  assert.equal(g3Ok.status, "PASS", `G3 PASS bekleniyordu: ${g3Ok.findings.map((f) => f.message).join("; ")}`);
  assert.equal(auditOk.overallVerdict, "READY");

  // Çapraz rota (10030 Q ile kiriş 10580 G aynı causeId) -> FAIL!
  const docCross = structuredClone(doc);
  docCross.graph.loads.push({
    ...loadQ,
    id: "ll-cross-10030-q",
    causeId: "cause-k101-wall",
  });
  const auditCross = runQaV2Audit(docCross);
  const g3Cross = auditCross.gates.find((g) => g.gateId === "G3")!;
  assert.equal(g3Cross.status, "FAIL");
  assert.ok(g3Cross.findings.some((f) => f.code === "G3_DUPLICATE_LOAD_CAUSE"));
});
