import assert from "node:assert/strict";
import test from "node:test";

import {
  createEmptyDocumentV2,
  createShearWallOpeningV2,
  knownFact,
  type BandBeamEntityV2,
  type BeamEntityV2,
  type ColumnEntityV2,
  type HsyncadDocumentV2,
  type LoadEntityV2,
  type PartitionWallEntityV2,
  type RaftFoundationV2,
  type ShearWallEntityV2,
} from "../document-v2";
import {
  buildDeterministicSolveRequest,
  serializeSolveRequestCanonical,
} from "./solve-request-builder";

function makeSampleDocument(): HsyncadDocumentV2 {
  const doc = createEmptyDocumentV2({
    documentId: "doc-solve-test",
    name: "Çözüm İsteği Test Binası",
    floorHeightM: 3.0,
  });

  const col1: ColumnEntityV2 = {
    id: "col-1",
    nativeId: null,
    kind: "column",
    name: "S01",
    floorId: "floor-0",
    materialId: "mat-c25",
    layer: "Kolon",
    sectionKind: "rect",
    position: { x: 0, y: 0 },
    bM: 0.4,
    hM: 0.5,
    rotationRad: 0,
    anchorMode: "center",
    eccentricityXM: 0.05,
    eccentricityYM: 0,
    worldLockedFaces: null,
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
  };

  const col2: ColumnEntityV2 = {
    ...col1,
    id: "col-2",
    name: "S02",
    position: { x: 5.0, y: 0 },
    bM: 0.5,
    hM: 0.4,
    eccentricityXM: 0,
  };

  const beam1: BeamEntityV2 = {
    id: "beam-1",
    nativeId: null,
    kind: "beam",
    role: "primary",
    name: "K101",
    floorId: "floor-0",
    materialId: "mat-c25",
    layer: "Kiriş",
    start: { x: 0, y: 0 },
    end: { x: 5.0, y: 0 },
    bM: 0.25,
    hM: 0.5,
    align: "topOrLeftFace",
    eccentricityM: -0.125,
    worldLockedFace: { normalWorld: { x: 0, y: 1 }, offsetFromOriginM: 0 },
    topOffsetM: 0,
    endTopOffsetM: 0,
    curveSagittaM: 0,
    isInverted: false,
    connections: {
      start: { kind: "column", entityId: "col-1" },
      end: { kind: "column", entityId: "col-2" },
    },
    wallLoadSpec: {
      causeId: "cause-wall-k101",
      wallHeightM: 2.5,
      unitWeightKnM2: 3.138,
      lineLoadKnPerM: 7.845,
    },
    rebarLockDS: { mode: "auto" },
    dwgProvenance: null,
  };

  const band1: BandBeamEntityV2 = {
    id: "band-1",
    nativeId: null,
    kind: "band",
    bandType: "outer",
    name: "BK01",
    floorId: "floor-0",
    materialId: "mat-c25",
    layer: "Bant Kiriş",
    start: { x: 0, y: 4.0 },
    end: { x: 5.0, y: 4.0 },
    bM: 0.4,
    hM: 0.15,
    femStiffnessContribution: 0,
    rebarLockDS: { mode: "auto" },
    dwgProvenance: null,
  };

  const wall1: ShearWallEntityV2 = {
    id: "wall-1",
    nativeId: null,
    kind: "shearWall",
    name: "P01",
    floorId: "floor-0",
    materialId: "mat-c25",
    layer: "Perde",
    start: { x: 0, y: 4.0 },
    end: { x: 3.5, y: 4.0 },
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

  const doorNotch = createShearWallOpeningV2({
    id: "op-door-1",
    name: "Kapı-1",
    floorId: "floor-0",
    hostId: "wall-1",
    uOffsetM: 0.6,
    vBottomM: 0,
    widthM: 0.9,
    heightM: 2.1,
  });

  const windowHole = createShearWallOpeningV2({
    id: "op-win-1",
    name: "Pencere-1",
    floorId: "floor-0",
    hostId: "wall-1",
    uOffsetM: 2.0,
    vBottomM: 0.005, // 5 mm pozitif alt kot -> iç halka
    widthM: 0.8,
    heightM: 1.2,
  });

  const raft: RaftFoundationV2 = {
    id: "raft-1",
    nativeId: null,
    kind: "foundation",
    foundationKind: "raft",
    name: "RD01",
    floorId: "floor-0",
    materialId: "mat-c25",
    layer: "Radye",
    contour: [
      { x: -0.5, y: -0.5 },
      { x: 5.5, y: -0.5 },
      { x: 5.5, y: 4.5 },
      { x: -0.5, y: 4.5 },
    ],
    thicknessM: 0.5,
    ampatmanM: 0.5,
    meshTargetM: 0.5,
    momentAngleDeg: 0,
    subgradeReactionKoKnM3: knownFact(25000, "user"),
    bearingCapacityQtKnM2: knownFact(250, "user"),
    isBeamSupported: false,
    designAxisIds: [],
    openingIds: [],
    rebarLockDS: { mode: "auto" },
    dwgProvenance: null,
  };

  doc.graph.columns.push(col1, col2);
  doc.graph.beams.push(beam1);
  doc.graph.bandBeams.push(band1);
  doc.graph.shearWalls.push(wall1);
  doc.graph.openings.push(doorNotch, windowHole);
  doc.graph.foundations.push(raft);

  return doc;
}

test("BAND (Bant Kiriş) elemanları SolveRequest.frameMembers rijitlik listesine ASLA eklenmez", () => {
  const doc = makeSampleDocument();
  const req = buildDeterministicSolveRequest(doc);

  assert.equal(req.blocked, false);
  assert.equal(req.blockedByConflicts, false);

  // frameMembers içinde yalnızca 2 kolon + 1 normal kiriş olmalı; band-1 asla yok!
  assert.equal(req.frameMembers.length, 3);
  assert.equal(
    req.frameMembers.some((m) => m.entityId === "band-1"),
    false,
  );

  // Ayrı constructiveBands ve nonStructuralBandIds listesinde izlenir
  assert.deepEqual(req.nonStructuralBandIds, ["band-1"]);
  assert.equal(req.constructiveBands.length, 1);
  assert.equal(req.constructiveBands[0]!.entityId, "band-1");
  assert.equal(req.constructiveBands[0]!.femStiffnessContribution, 0);
  assert.equal(req.constructiveBands[0]!.includedInStiffnessMatrix, false);
});

test("Perde bottomNotch_v0 (kapı çentiği) ile interiorHole_vPos (pencere iç halkası) açıkça ayrıştırılır", () => {
  const doc = makeSampleDocument();
  const req = buildDeterministicSolveRequest(doc);

  const wallShell = req.shellRegions.find((s) => s.entityId === "wall-1");
  assert.ok(wallShell);
  assert.deepEqual(wallShell.boundaryNotchOpeningIds, ["op-door-1"]);
  assert.deepEqual(wallShell.interiorHoleOpeningIds, ["op-win-1"]);

  const wallDetail = req.shearWallOpeningDetails.find((w) => w.wallId === "wall-1");
  assert.ok(wallDetail);
  assert.deepEqual(wallDetail.bottomNotch_v0, ["op-door-1"]);
  assert.deepEqual(wallDetail.interiorHole_vPos, ["op-win-1"]);
});

test("Rijit kol ofsetleri, yerel eksenler, mesnetler, ağ hedefleri ve hash anahtarları deterministik üretilir", () => {
  const docA = makeSampleDocument();
  const docB = makeSampleDocument();
  // Eleman sıralarını tersine çevir
  docB.graph.columns.reverse();
  docB.graph.openings.reverse();

  const reqA = buildDeterministicSolveRequest(docA);
  const reqB = buildDeterministicSolveRequest(docB);

  // Sıradan bağımsız bit-özdeş determinizm
  assert.equal(reqA.physicsHash, reqB.physicsHash);
  assert.equal(reqA.solveHash, reqB.solveHash);
  assert.equal(
    serializeSolveRequestCanonical(reqA),
    serializeSolveRequestCanonical(reqB),
  );

  // Kiriş rijit kol ofseti (col-1 b=0.40 -> i=0.20 m, col-2 b=0.50 -> j=0.25 m)
  const beamRigid = reqA.rigidEndOffsets.find((r) => r.memberEntityId === "beam-1");
  assert.ok(beamRigid);
  assert.equal(beamRigid.startRigidZoneM, 0.2);
  assert.equal(beamRigid.endRigidZoneM, 0.25);
  assert.equal(beamRigid.eccentricityM.y, -0.125);

  // Mesnet özetinde 2 ankastre kolon + 1 radye Winkler yay desteği bulunmalı
  const restrainedNodes = reqA.supports.filter((s) => s.kind === "nodal");
  const winklerSupports = reqA.supports.filter((s) => s.kind === "winklerSurface");
  assert.equal(restrainedNodes.length, 2);
  assert.equal(winklerSupports.length, 1);
  assert.equal(winklerSupports[0]!.subgradeReactionKoKnM3, 25000);

  // Ağ hedefleri
  assert.equal(reqA.meshTargets.slabMeshSizeM, 0.4);
  assert.equal(reqA.meshTargets.raftMeshSizeM, 0.5);
  assert.equal(reqA.meshTargets.maxMemoryBudgetMb, 450);

  // Kiriş 10580 duvar yükü otomatik olarak SolveLoad listesine eklenir
  const wallLoad = reqA.loads.find((l) => l.causeId === "cause-wall-k101");
  assert.ok(wallLoad);
  assert.equal(wallLoad.route, "10580");
  assert.equal(wallLoad.magnitudeSI, 7.845);
});

test("LoadEntityV2 causeId bazlı çift yük çakışması varsa blocked: true döner", () => {
  const doc = makeSampleDocument();

  const dupLoad1: LoadEntityV2 = {
    id: "load-1",
    kind: "load",
    name: "Bölme Yükü A",
    floorId: "floor-0",
    route: "10030",
    causeId: "cause-dup-wall",
    loadCase: "G",
    targetEntityId: "beam-1",
    magnitudeSI: knownFact(5.2, "user"),
    unitSI: "kN/m",
  };
  const dupLoad2: LoadEntityV2 = {
    ...dupLoad1,
    id: "load-2",
    name: "Bölme Yükü B",
    route: "10580",
  };

  doc.graph.loads.push(dupLoad1, dupLoad2);

  const req = buildDeterministicSolveRequest(doc);
  assert.equal(req.blocked, true);
  assert.equal(req.blockedByConflicts, true);
  assert.ok(
    req.blockingReasons.some((r) => r.includes("cause-dup-wall")),
    `Çift causeId engeli bekleniyordu: ${req.blockingReasons.join("; ")}`,
  );
});

test("Kiriş 10580 duvar yükü ile LoadEntityV2 aynı causeId taşırsa blocked olur; DW override açıkken çift sayım önlenir", () => {
  const docConflict = makeSampleDocument();
  docConflict.graph.loads.push({
    id: "load-conflict-k101",
    kind: "load",
    name: "Çakışan 10030 Yükü",
    floorId: "floor-0",
    route: "10030",
    causeId: "cause-wall-k101", // beam-1.wallLoadSpec ile aynı causeId!
    loadCase: "G",
    targetEntityId: "beam-1",
    magnitudeSI: knownFact(6.0, "user"),
    unitSI: "kN/m",
  });

  const conflictReq = buildDeterministicSolveRequest(docConflict);
  assert.equal(conflictReq.blocked, true);
  assert.ok(conflictReq.blockingReasons.some((r) => r.includes("cause-wall-k101")));

  // Şimdi DW (partitionWall) overridesUpperFloorBeam10580=true ile aynı causeId'yi tekil devralır
  const docOverride = makeSampleDocument();
  const dw: PartitionWallEntityV2 = {
    id: "dw-1",
    nativeId: null,
    kind: "partitionWall",
    name: "DW01",
    floorId: "floor-0",
    layer: "Duvar",
    start: { x: 0, y: 0 },
    end: { x: 5, y: 0 },
    thicknessM: 0.19,
    heightM: 2.5,
    unitWeightKnM2: knownFact(3.138, "user"),
    causeId: "cause-wall-k101",
    overridesUpperFloorBeam10580: true,
    dwgProvenance: null,
  };
  docOverride.graph.partitionWalls.push(dw);

  const overrideReq = buildDeterministicSolveRequest(docOverride);
  assert.equal(overrideReq.blocked, false);
  const matching = overrideReq.loads.filter((l) => l.causeId === "cause-wall-k101");
  assert.equal(matching.length, 1);
  assert.equal(matching[0]!.route, "dw_override");
});

test("F5-C1: Aynı 10030 rotasında aynı causeId için G+Q çifti geçerlidir (blocked=false); aynı (causeId, loadCase) tekrarı ve çapraz rota bloke edilir", () => {
  // 1) Pozitif: 10030 rotasında G + Q çifti
  const docOk = makeSampleDocument();
  const loadG: LoadEntityV2 = {
    id: "ll-10030-z-g",
    kind: "load",
    name: "Bölme Duvar G",
    floorId: "floor-0",
    route: "10030",
    causeId: "partition-wall-d01-z",
    loadCase: "G",
    targetEntityId: "beam-1",
    magnitudeSI: knownFact(4.903325, "user"),
    unitSI: "kN/m",
  };
  const loadQ: LoadEntityV2 = {
    id: "ll-10030-z-q",
    kind: "load",
    name: "Bölme Duvar Q",
    floorId: "floor-0",
    route: "10030",
    causeId: "partition-wall-d01-z",
    loadCase: "Q",
    targetEntityId: "beam-1",
    magnitudeSI: knownFact(0.980665, "user"),
    unitSI: "kN/m",
  };
  docOk.graph.loads.push(loadG, loadQ);

  const okReq = buildDeterministicSolveRequest(docOk);
  assert.equal(okReq.blocked, false, `Beklenmeyen engel: ${okReq.blockingReasons.join("; ")}`);
  const pair = okReq.loads.filter((l) => l.causeId === "partition-wall-d01-z");
  assert.equal(pair.length, 2);
  assert.deepEqual(
    pair.map((l) => l.loadCase),
    ["G", "Q"],
  );

  // 2) Negatif A: Aynı (causeId, loadCase="G") tekrarı -> blocked=true
  const docDupPair = structuredClone(docOk);
  docDupPair.graph.loads.push({
    ...loadG,
    id: "ll-10030-z-g-2",
  });
  const dupPairReq = buildDeterministicSolveRequest(docDupPair);
  assert.equal(dupPairReq.blocked, true);
  assert.ok(dupPairReq.blockingReasons.some((r) => r.includes("partition-wall-d01-z")));

  // 3) Negatif B: Aynı causeId ancak farklı rota (10030 Q vs beam 10580 G) -> blocked=true!
  const docCrossRoute = makeSampleDocument();
  docCrossRoute.graph.loads.push({
    ...loadQ,
    id: "ll-10030-cross-k101",
    causeId: "cause-wall-k101", // beam-1.wallLoadSpec route="10580" loadCase="G" ile çapraz rota!
  });
  const crossReq = buildDeterministicSolveRequest(docCrossRoute);
  assert.equal(crossReq.blocked, true);
  assert.ok(crossReq.blockingReasons.some((r) => r.includes("cause-wall-k101")));
});
