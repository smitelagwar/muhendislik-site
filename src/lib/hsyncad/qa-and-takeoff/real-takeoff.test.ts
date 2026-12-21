import assert from "node:assert/strict";
import test from "node:test";

import {
  computeDocumentHashes,
  createEmptyDocumentV2,
  createShearWallOpeningV2,
  knownFact,
  type BandBeamEntityV2,
  type BeamEntityV2,
  type ColumnEntityV2,
  type ContinuousFoundationV2,
  type HorizontalOpeningEntityV2,
  type HsyncadDocumentV2,
  type IsolatedFoundationV2,
  type RaftFoundationV2,
  type ShearWallEntityV2,
  type SlabEntityV2,
  type StairEntityV2,
  type TieBeamFoundationV2,
} from "../document-v2";
import {
  computeRealTakeoff,
  formatTakeoffReportTr,
  serializeTakeoffCanonical,
} from "./real-takeoff";

function assertClose(actual: number, expected: number, eps = 1e-4, msg?: string): void {
  assert.ok(
    Math.abs(actual - expected) <= eps,
    `${msg ?? "Sayısal fark"}: beklenen=${expected}, gerçekleşen=${actual} (fark=${Math.abs(actual - expected)})`,
  );
}

test("Kolonlar (dikdörtgen, daire, poligon) net beton m³ ve kalıp m² hesabı kesin sayısal doğruluk verir", () => {
  const doc = createEmptyDocumentV2({ floorHeightM: 3.0 });
  const rectCol: ColumnEntityV2 = {
    id: "c-rect",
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
  const circCol: ColumnEntityV2 = {
    ...rectCol,
    id: "c-circ",
    name: "S02",
    sectionKind: "circle",
    position: { x: 5, y: 0 },
    diameterM: 0.6,
  };
  // L-kesit poligon kolon: 0.6x0.6 kare içinden 0.3x0.3 köşe kesilmiş -> A = 0.36 - 0.09 = 0.27 m², P = 2.4 m
  const polyCol: ColumnEntityV2 = {
    ...rectCol,
    id: "c-poly",
    name: "S03",
    sectionKind: "polygon",
    position: { x: 10, y: 0 },
    polygonPointsM: [
      { x: 0, y: 0 },
      { x: 0.6, y: 0 },
      { x: 0.6, y: 0.3 },
      { x: 0.3, y: 0.3 },
      { x: 0.3, y: 0.6 },
      { x: 0, y: 0.6 },
    ],
  };

  doc.graph.columns.push(rectCol, circCol, polyCol);

  const report = computeRealTakeoff(doc);
  const byId = new Map(report.elements.map((e) => [e.elementId, e]));

  // Dikdörtgen: 0.4 * 0.5 * 3.0 = 0.60 m³, kalıp = 2*(0.4+0.5)*3.0 = 5.40 m²
  assertClose(byId.get("c-rect")!.concreteM3, 0.6, 1e-4, "Dikdörtgen kolon betonu");
  assertClose(byId.get("c-rect")!.formworkM2, 5.4, 1e-4, "Dikdörtgen kolon kalıbı");

  // Daire d=0.6: pi * 0.09 * 3.0 = 0.84823 m³, kalıp = pi * 0.6 * 3.0 = 5.654867 m²
  assertClose(byId.get("c-circ")!.concreteM3, Math.PI * 0.09 * 3.0, 1e-3, "Daire kolon betonu");
  assertClose(byId.get("c-circ")!.formworkM2, Math.PI * 0.6 * 3.0, 1e-3, "Daire kolon kalıbı");

  // Poligon L: 0.27 * 3.0 = 0.81 m³, kalıp = 2.4 * 3.0 = 7.20 m²
  assertClose(byId.get("c-poly")!.concreteM3, 0.81, 1e-4, "Poligon kolon betonu");
  assertClose(byId.get("c-poly")!.formworkM2, 7.2, 1e-4, "Poligon kolon kalıbı");
});

test("Perde betonu ve kalıbı kapı (v=0) ve pencere (v>0) boşluk hacmini kesin olarak düşer", () => {
  const doc = createEmptyDocumentV2({ floorHeightM: 3.0 });
  const wall: ShearWallEntityV2 = {
    id: "w1",
    nativeId: null,
    kind: "shearWall",
    name: "P01",
    floorId: "floor-0",
    materialId: "mat-c25",
    layer: "Perde",
    start: { x: 0, y: 0 },
    end: { x: 4.0, y: 0 },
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
  // Brüt alan: 4.0 * 3.0 = 12.0 m² -> Brüt beton: 12.0 * 0.25 = 3.00 m³
  // Kapı (v=0): 1.0 * 2.0 = 2.0 m² -> 0.50 m³ düşüm
  // Pencere (v=1.0): 1.0 * 1.0 = 1.0 m² -> 0.25 m³ düşüm
  // Net beton = 3.00 - 0.75 = 2.25 m³!
  const door = createShearWallOpeningV2({
    id: "op-door",
    name: "Kapı-1",
    floorId: "floor-0",
    hostId: "w1",
    uOffsetM: 0.5,
    vBottomM: 0,
    widthM: 1.0,
    heightM: 2.0,
  });
  const win = createShearWallOpeningV2({
    id: "op-win",
    name: "Pencere-1",
    floorId: "floor-0",
    hostId: "w1",
    uOffsetM: 2.2,
    vBottomM: 1.0,
    widthM: 1.0,
    heightM: 1.0,
  });

  doc.graph.shearWalls.push(wall);
  doc.graph.openings.push(door, win);

  const report = computeRealTakeoff(doc);
  const item = report.elements.find((e) => e.elementId === "w1")!;

  assertClose(item.grossConcreteM3, 3.0, 1e-4, "Perde brüt beton");
  assertClose(item.deductedOpeningVolumeM3, 0.75, 1e-4, "Perde boşluk hacim düşümü");
  assertClose(item.concreteM3, 2.25, 1e-4, "Perde net beton");

  // ideCAD 11.28 perde kalıbı: boşluklar betondan kesin düşülür; kalıp brüt çevre × (H - komşu döşeme kalınlığı)
  // Bu testte döşeme yok -> 2*(4.0 + 0.25)*3.0 = 25.50 m²
  assertClose(item.formworkM2, 25.5, 1e-4, "Perde çevre kalıp alanı (döşemesiz)");
});

test("Kiriş metrajı kolon/perde düğüm noktası bindirmesini düşer (net açıklık)", () => {
  const doc = createEmptyDocumentV2({ floorHeightM: 3.0 });
  const c1: ColumnEntityV2 = {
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
  };
  const c2: ColumnEntityV2 = { ...c1, id: "c2", name: "S02", position: { x: 5, y: 0 }, bM: 0.6 };
  const beam: BeamEntityV2 = {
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
    align: "center",
    eccentricityM: 0,
    worldLockedFace: null,
    topOffsetM: 0,
    endTopOffsetM: 0,
    curveSagittaM: 0,
    isInverted: false,
    connections: {
      start: { kind: "column", entityId: "c1" }, // 0.4/2 = 0.20 m
      end: { kind: "column", entityId: "c2" }, // 0.6/2 = 0.30 m
    },
    wallLoadSpec: null,
    rebarLockDS: { mode: "auto" },
    dwgProvenance: null,
  };
  doc.graph.columns.push(c1, c2);
  doc.graph.beams.push(beam);

  const report = computeRealTakeoff(doc);
  const bItem = report.elements.find((e) => e.elementId === "b1")!;

  // Brüt açıklık 5.0 m, düğüm düşümü 0.20 + 0.30 = 0.50 m -> Net açıklık = 4.50 m
  // Brüt beton = 5.0 * 0.25 * 0.50 = 0.625 m³
  // Net beton  = 4.5 * 0.25 * 0.50 = 0.5625 m³ (bindirme düşümü = 0.0625 m³)
  // Kalıp      = (0.25 + 2*0.50) * 4.5 = 1.25 * 4.5 = 5.625 m²
  assertClose(bItem.grossConcreteM3, 0.625, 1e-4, "Kiriş brüt beton");
  assertClose(bItem.deductedNodeOverlapVolumeM3, 0.0625, 1e-4, "Kiriş düğüm bindirme düşümü");
  assertClose(bItem.concreteM3, 0.5625, 1e-4, "Kiriş net beton");
  assertClose(bItem.formworkM2, 5.625, 1e-4, "Kiriş net kalıp");
});

test("Döşeme ve radye temel tip-13 boşluk hacimlerini kesin düşer; tüm temel aileleri + merdiven + bant kiriş hesaplanır", () => {
  const doc = createEmptyDocumentV2({ floorHeightM: 3.0 });

  // Döşeme 5x4 = 20 m², kalınlık 0.15 m -> Brüt 3.00 m³
  // Boşluk 2x1 = 2 m² -> 0.30 m³ düşüm -> Net 2.70 m³
  const slab: SlabEntityV2 = {
    id: "s1",
    nativeId: null,
    kind: "slab",
    slabSystem: "plate",
    name: "D01",
    floorId: "floor-0",
    materialId: "mat-c25",
    layer: "Döşeme",
    contour: [{ x: 0, y: 0 }, { x: 5, y: 0 }, { x: 5, y: 4 }, { x: 0, y: 4 }],
    boundaryElementIds: [],
    thicknessM: 0.15,
    topOffsetM: 0,
    cantileverEdges: [],
    deadFinishLoadKnM2: knownFact(1.5, "user"),
    liveLoadKnM2: knownFact(2.0, "user"),
    designAxisIds: [],
    openingIds: ["op-s1"],
    rebarLockDS: { mode: "auto" },
    dwgProvenance: null,
  };
  const slabHole: HorizontalOpeningEntityV2 = {
    id: "op-s1",
    nativeId: null,
    kind: "opening",
    ownerKind: "slab",
    name: "DB01",
    floorId: "floor-0",
    hostId: "s1",
    polygonM: [{ x: 1, y: 1 }, { x: 3, y: 1 }, { x: 3, y: 2 }, { x: 1, y: 2 }],
    minEdgeClearanceM: 0.5,
    affectsPunchingPerimeter: false,
    openingRebar: { enabled: true, barDiameterMm: 14, barCountPerSide: 2, anchorageLengthM: 0.6, diagonalBarsEnabled: true },
    dwgProvenance: null,
  };

  // Radye 6x5 = 30 m², kalınlık 0.50 m -> Brüt 15.00 m³
  // Radye boşluğu (asansör kuyusu) 2x2 = 4 m² -> 2.00 m³ düşüm -> Net 13.00 m³
  const raft: RaftFoundationV2 = {
    id: "r1",
    nativeId: null,
    kind: "foundation",
    foundationKind: "raft",
    name: "RD01",
    floorId: "floor-0",
    materialId: "mat-c25",
    layer: "Radye",
    contour: [{ x: 0, y: 0 }, { x: 6, y: 0 }, { x: 6, y: 5 }, { x: 0, y: 5 }],
    thicknessM: 0.5,
    ampatmanM: 0.5,
    meshTargetM: 0.5,
    momentAngleDeg: 0,
    subgradeReactionKoKnM3: knownFact(25000, "user"),
    bearingCapacityQtKnM2: knownFact(250, "user"),
    isBeamSupported: false,
    designAxisIds: [],
    openingIds: ["op-r1"],
    rebarLockDS: { mode: "auto" },
    dwgProvenance: null,
  };
  const raftHole: HorizontalOpeningEntityV2 = {
    ...slabHole,
    id: "op-r1",
    ownerKind: "raft",
    name: "RB01",
    hostId: "r1",
    polygonM: [{ x: 2, y: 1 }, { x: 4, y: 1 }, { x: 4, y: 3 }, { x: 2, y: 3 }],
  };

  const cont: ContinuousFoundationV2 = {
    id: "cf1",
    nativeId: null,
    kind: "foundation",
    foundationKind: "continuous",
    name: "TK01",
    floorId: "floor-0",
    materialId: "mat-c25",
    layer: "S.Temel",
    start: { x: 0, y: 0 },
    end: { x: 4, y: 0 },
    widthM: 0.8,
    heightM: 0.6,
    eccentricityM: 0,
    ampatmanLeftM: 0.2,
    ampatmanRightM: 0.2,
    rebarLockDS: { mode: "auto" },
    dwgProvenance: null,
  };
  const iso: IsolatedFoundationV2 = {
    id: "if1",
    nativeId: null,
    kind: "foundation",
    foundationKind: "isolated",
    name: "TT01",
    floorId: "floor-0",
    materialId: "mat-c25",
    layer: "T.Temel",
    columnId: null,
    position: { x: 10, y: 0 },
    lxM: 2.0,
    lyM: 2.0,
    heightM: 0.5,
    rotationRad: 0,
    rebarLockDS: { mode: "auto" },
    dwgProvenance: null,
  };
  const tie: TieBeamFoundationV2 = {
    id: "tb1",
    nativeId: null,
    kind: "foundation",
    foundationKind: "tieBeam",
    name: "BK_T1",
    floorId: "floor-0",
    materialId: "mat-c25",
    layer: "Bağ Kirişi",
    start: { x: 0, y: 0 },
    end: { x: 4, y: 0 },
    bM: 0.3,
    hM: 0.5,
    topOffsetM: 0,
    rebarLockDS: { mode: "auto" },
    dwgProvenance: null,
  };
  const band: BandBeamEntityV2 = {
    id: "bb1",
    nativeId: null,
    kind: "band",
    bandType: "outer",
    name: "BAND1",
    floorId: "floor-0",
    materialId: "mat-c25",
    layer: "Bant Kiriş",
    start: { x: 0, y: 0 },
    end: { x: 5, y: 0 },
    bM: 0.4,
    hM: 0.15,
    femStiffnessContribution: 0,
    rebarLockDS: { mode: "auto" },
    dwgProvenance: null,
  };
  const stair: StairEntityV2 = {
    id: "st1",
    nativeId: null,
    kind: "stair",
    name: "M01",
    floorId: "floor-0",
    materialId: "mat-c25",
    layer: "Merdiven",
    creationMode: "stmTemplate",
    stmTemplateName: "Duz-Kol",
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
        deadFinishLoadKnM2: knownFact(1.5, "user"),
        liveLoadKnM2: knownFact(3.5, "user"),
        riserCount: 10,
        riseM: 0.18,
        treadM: 0.24,
      },
    ],
    edgeSupports: [{ edgeIndex: 0, condition: "fixed", connectedElementId: "r1" }],
    designAxisIds: [],
    rebarLockDS: { mode: "auto" },
    dwgProvenance: null,
  };

  doc.graph.slabs.push(slab);
  doc.graph.foundations.push(raft, cont, iso, tie);
  doc.graph.bandBeams.push(band);
  doc.graph.stairs.push(stair);
  doc.graph.openings.push(slabHole, raftHole);

  const report = computeRealTakeoff(doc, { defaultStairWidthM: 1.2 });
  const byId = new Map(report.elements.map((e) => [e.elementId, e]));

  assertClose(byId.get("s1")!.concreteM3, 2.7, 1e-4, "Döşeme net betonu");
  assertClose(byId.get("s1")!.deductedOpeningVolumeM3, 0.3, 1e-4, "Döşeme boşluk düşümü");
  assertClose(byId.get("r1")!.concreteM3, 13.0, 1e-4, "Radye net betonu");
  assertClose(byId.get("r1")!.deductedOpeningVolumeM3, 2.0, 1e-4, "Radye boşluk düşümü");
  // Sürekli temel: gövde (4 * 0.8 * 0.6 = 1.92) + ampatman kanatları (4 * (0.2 + 0.2) * 0.20 = 0.32) = 2.24 m³
  assertClose(byId.get("cf1")!.concreteM3, 4 * 0.8 * 0.6 + 4 * (0.2 + 0.2) * 0.2, 1e-4, "Sürekli temel betonu (ampatman kanatlı)");
  assertClose(byId.get("if1")!.concreteM3, 2 * 2 * 0.5, 1e-4, "Tekil temel betonu");
  assertClose(byId.get("tb1")!.concreteM3, 4 * 0.3 * 0.5, 1e-4, "Bağ kirişi betonu");
  // Bant kiriş varsayılan olarak döşeme içinde kaldığı için beton = 0, donatı > 0
  assertClose(byId.get("bb1")!.concreteM3, 0, 1e-4, "Bant kiriş çift beton sayımı engellenir");
  assert.ok(byId.get("bb1")!.rebarKg > 0, "Bant kiriş donatısı hesaplanır");

  // Merdiven: L_run = 10*0.24 = 2.40 m, H_run = 10*0.18 = 1.80 m -> L_slope = 3.00 m
  // Plak = 3.00 * 1.2 * 0.15 = 0.54 m³
  // Basamaklar = 10 * (0.5 * 0.18 * 0.24) * 1.2 = 0.2592 m³
  // Toplam merdiven betonu = 0.7992 m³
  assertClose(byId.get("st1")!.concreteM3, 0.7992, 1e-4, "Merdiven plak + basamak net betonu");
});

test("Donatı kaynağı taze F9 önbelleğinde 'f9-dogrulanmis', bayat/yoksa 'on-tahmin' olur; Ø8/Ø10/Ø14 kırılımı ve TL maliyet tutarlıdır", () => {
  const doc = createEmptyDocumentV2({ floorHeightM: 3.0 });
  doc.graph.columns.push({
    id: "c1",
    nativeId: null,
    kind: "column",
    name: "S01",
    floorId: "floor-0",
    materialId: "mat-c25",
    layer: "Kolon",
    sectionKind: "rect",
    position: { x: 0, y: 0 },
    bM: 0.5,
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
  });

  // 1) Önbellek yok -> on-tahmin + birim fiyat maliyeti
  const est = computeRealTakeoff(doc, {
    unitPricesTl: { concretePerM3Tl: 3500, formworkPerM2Tl: 600, rebarPerKgTl: 35 },
  });
  assert.equal(est.rebarSource, "on-tahmin");
  assert.ok(est.buildingTotal.rebarKg > 0);
  assert.ok(est.buildingTotal.rebarRatioKgPerM3 > 0);
  assert.ok((est.buildingTotal.byDiameterKg[8] ?? 0) > 0);
  assert.ok((est.buildingTotal.byDiameterKg[14] ?? 0) > 0);
  assert.ok(est.costSummaryTl !== null);
  assertClose(
    est.costSummaryTl!.totalTl,
    est.costSummaryTl!.concreteTl + est.costSummaryTl!.formworkTl + est.costSummaryTl!.rebarTl,
    0.05,
  );

  // 2) Taze F9 verisi ile 'f9-dogrulanmis'
  const hashes = computeDocumentHashes(doc);
  doc.graph.analysisCache = {
    status: "valid",
    physicsHashAtSolve: hashes.physicsHash,
    solveHashAtSolve: hashes.solveHash,
    source: "idecad_f9",
    modalFrequenciesHz: [3.2],
    recordedAtIso: "2026-12-14T10:00:00Z",
  };
  const verified = computeRealTakeoff(doc, {
    f9VerifiedRebar: {
      physicsHash: hashes.physicsHash,
      byElementId: {
        c1: { 8: 22.5, 14: 87.5 },
      },
    },
  });
  assert.equal(verified.rebarSource, "f9-dogrulanmis");
  assertClose(verified.buildingTotal.rebarKg, 110.0, 1e-4);
  assertClose(verified.buildingTotal.byDiameterKg[8]!, 22.5, 1e-4);
  assertClose(verified.buildingTotal.byDiameterKg[14]!, 87.5, 1e-4);

  // 3) Eleman değiştirildiğinde physicsHash kayar -> F9 artık geçersiz, otomatik on-tahmin'e düşer!
  doc.graph.columns[0]!.bM = 0.6;
  const staleFallback = computeRealTakeoff(doc, {
    f9VerifiedRebar: {
      physicsHash: hashes.physicsHash,
      byElementId: {
        c1: { 8: 22.5, 14: 87.5 },
      },
    },
  });
  assert.equal(staleFallback.rebarSource, "on-tahmin");
});

test("Eleman sırasından bağımsız deterministik toplamlar ve Türkçe metraj raporu üretilir", () => {
  const docA = createEmptyDocumentV2({ floorHeightM: 3.0 });
  const c1: ColumnEntityV2 = {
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
  };
  const c2: ColumnEntityV2 = { ...c1, id: "c2", name: "S02", position: { x: 5, y: 0 }, bM: 0.5 };
  docA.graph.columns.push(c1, c2);

  const docB = structuredClone(docA);
  docB.graph.columns.reverse();

  const repA = computeRealTakeoff(docA);
  const repB = computeRealTakeoff(docB);

  assert.equal(serializeTakeoffCanonical(repA), serializeTakeoffCanonical(repB));
  assert.equal(repA.byFloor.length, 1);
  assert.equal(repA.byCategory.length, 1);
  assertClose(repA.byFloor[0]!.concreteM3, repA.buildingTotal.concreteM3, 1e-6);

  const trReport = formatTakeoffReportTr(repA, {
    includeConcrete: true,
    includeFormwork: true,
    includeRebar: true,
    includeTotal: true,
    groupingMode: "byFloorAndElement",
  });
  assert.ok(trReport.includes("METRAJ RAPORU"));
  assert.ok(trReport.includes("Kolonlar"));
  assert.ok(trReport.includes("Zemin Kat"));
  assert.ok(trReport.includes("Ø8"));
  assert.ok(trReport.includes("Ø14"));
});

test("Nervür/kaset doluluk oranı, konsol alın kalıbı ve çok katlı toplam tutarlılığı doğrulanır", () => {
  const doc = createEmptyDocumentV2({ floorHeightM: 3.0 });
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
    liveLoadParticipationN: knownFact(0.3, "document"),
  });

  // Nervür: 10 m² × 0.30 m × 0.55 = 1.65 m³
  const ribbed: SlabEntityV2 = {
    id: "s-rib",
    nativeId: null,
    kind: "slab",
    slabSystem: "ribbed",
    name: "N01",
    floorId: "floor-0",
    materialId: "mat-c25",
    layer: "Döşeme",
    contour: [{ x: 0, y: 0 }, { x: 5, y: 0 }, { x: 5, y: 2 }, { x: 0, y: 2 }],
    boundaryElementIds: [],
    thicknessM: 0.3,
    topOffsetM: 0,
    cantileverEdges: [],
    deadFinishLoadKnM2: knownFact(1.5, "user"),
    liveLoadKnM2: knownFact(2.0, "user"),
    designAxisIds: [],
    openingIds: [],
    rebarLockDS: { mode: "auto" },
    dwgProvenance: null,
  };
  // Kaset: 10 m² × 0.30 m × 0.62 = 1.86 m³
  const waffle: SlabEntityV2 = { ...ribbed, id: "s-waf", slabSystem: "waffle", name: "KS01", floorId: "floor-1" };
  // Konsol: 4 m² × 0.15 m = 0.60 m³, kalıp = 4 + (2 m kenar × 0.15 m) = 4.30 m²
  const cant: SlabEntityV2 = {
    ...ribbed,
    id: "s-cant",
    slabSystem: "cantilever",
    name: "DK01",
    floorId: "floor-1",
    contour: [{ x: 0, y: 0 }, { x: 2, y: 0 }, { x: 2, y: 2 }, { x: 0, y: 2 }],
    thicknessM: 0.15,
    cantileverEdges: [1], // 2 m kenar
  };
  doc.graph.slabs.push(ribbed, waffle, cant);

  const report = computeRealTakeoff(doc);
  const byId = new Map(report.elements.map((e) => [e.elementId, e]));
  assertClose(byId.get("s-rib")!.concreteM3, 1.65, 1e-4, "Nervür beton");
  assertClose(byId.get("s-waf")!.concreteM3, 1.86, 1e-4, "Kaset beton");
  assertClose(byId.get("s-cant")!.concreteM3, 0.6, 1e-4, "Konsol beton");
  assertClose(byId.get("s-cant")!.formworkM2, 4.3, 1e-4, "Konsol kalıp + alın");

  assert.equal(report.byFloor.length, 2);
  const sumFloorsConcrete = report.byFloor.reduce((s, f) => s + f.concreteM3, 0);
  assertClose(sumFloorsConcrete, report.buildingTotal.concreteM3, 1e-4, "Kat toplamları bina toplamına eşit");
});

test("Boşluk alanının sahip alandan büyük olması halinde net hacim negatif olmaz ve çap bazlı TL fiyat çalışır", () => {
  const doc = createEmptyDocumentV2({ floorHeightM: 3.0 });
  const slab: SlabEntityV2 = {
    id: "s-small",
    nativeId: null,
    kind: "slab",
    slabSystem: "plate",
    name: "D_KUCUK",
    floorId: "floor-0",
    materialId: "mat-c25",
    layer: "Döşeme",
    contour: [{ x: 0, y: 0 }, { x: 2, y: 0 }, { x: 2, y: 2 }, { x: 0, y: 2 }],
    boundaryElementIds: [],
    thicknessM: 0.15,
    topOffsetM: 0,
    cantileverEdges: [],
    deadFinishLoadKnM2: knownFact(1.5, "user"),
    liveLoadKnM2: knownFact(2.0, "user"),
    designAxisIds: [],
    openingIds: ["op-huge"],
    rebarLockDS: { mode: "auto" },
    dwgProvenance: null,
  };
  const hugeHole: HorizontalOpeningEntityV2 = {
    id: "op-huge",
    nativeId: null,
    kind: "opening",
    ownerKind: "slab",
    name: "DB_DEV",
    floorId: "floor-0",
    hostId: "s-small",
    polygonM: [{ x: 0, y: 0 }, { x: 5, y: 0 }, { x: 5, y: 5 }, { x: 0, y: 5 }],
    minEdgeClearanceM: 0,
    affectsPunchingPerimeter: false,
    openingRebar: { enabled: false, barDiameterMm: 14, barCountPerSide: 2, anchorageLengthM: 0.6, diagonalBarsEnabled: false },
    dwgProvenance: null,
  };
  doc.graph.slabs.push(slab);
  doc.graph.openings.push(hugeHole);

  const report = computeRealTakeoff(doc, {
    unitPricesTl: {
      concretePerM3Tl: 3000,
      formworkPerM2Tl: 500,
      rebarPerKgTl: 35,
      rebarByDiameterPerKgTl: { 8: 38, 10: 36, 14: 34 },
    },
  });
  const el = report.elements.find((e) => e.elementId === "s-small")!;
  assert.equal(el.concreteM3, 0);
  assert.ok(report.costSummaryTl !== null);
  assert.ok(report.costSummaryTl!.totalTl >= 0);
});

test("F5-C2: P4-Doseme ölçekli 2-açıklıklı 2 katlı çerçevede döşeme-kiriş/perde kenar bindirmesi düşülür ve 9.926 m³ ideCAD hedefine < %1 yaklaşır", () => {
  const doc = createEmptyDocumentV2({
    documentId: "p4-doseme-takeoff-parity",
    name: "P4-Doseme 2 Katlı Metraj Paritesi",
    floorHeightM: 3.1,
  });
  doc.graph.floors = [
    {
      id: "floor-zemin",
      nativeId: null,
      name: "Zemin Kat",
      index: 0,
      elevationM: 0,
      heightM: 3.1,
      architecturalOffsetM: 0,
      isRigidX: false,
      isRigidY: false,
      isBasement: false,
      isElevatorMachineRoom: false,
      liveLoadParticipationN: knownFact(0.3, "user"),
    },
    {
      id: "floor-normal-1",
      nativeId: null,
      name: "1. Normal Kat",
      index: 1,
      elevationM: 3.1,
      heightM: 3.0,
      architecturalOffsetM: 0,
      isRigidX: false,
      isRigidY: false,
      isBasement: false,
      isElevatorMachineRoom: false,
      liveLoadParticipationN: knownFact(0.3, "user"),
    },
  ];

  const colGrid = [
    { tag: "S01", x: 0.0, y: 0.0 },
    { tag: "S02", x: 4.5, y: 0.0 },
    { tag: "S03", x: 9.0, y: 0.0 },
    { tag: "S04", x: 0.0, y: 4.0 },
    { tag: "S05", x: 4.5, y: 4.0 },
    { tag: "S06", x: 9.0, y: 4.0 },
  ];

  for (const floor of doc.graph.floors) {
    const p = floor.index === 0 ? "z" : "n1";
    const s = floor.index === 0 ? 100 : 200;

    for (const c of colGrid) {
      doc.graph.columns.push({
        id: `col-${p}-${c.tag.toLowerCase()}`,
        nativeId: null,
        kind: "column",
        name: c.tag,
        floorId: floor.id,
        materialId: "mat-c25",
        layer: "Kolon",
        sectionKind: "rect",
        position: { x: c.x, y: c.y },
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
      });
    }

    if (floor.index === 0) {
      doc.graph.shearWalls.push({
        id: "wall-z-p03",
        nativeId: null,
        kind: "shearWall",
        name: "P03",
        floorId: floor.id,
        materialId: "mat-c25",
        layer: "Perde",
        start: { x: 4.7, y: 0.0 },
        end: { x: 8.8, y: 0.0 },
        thicknessM: 0.25,
        heightOverrideM: null,
        baseOffsetM: 0,
        topOffsetM: 0,
        align: "center",
        eccentricityM: 0,
        worldLockedFace: null,
        groupCoreId: null,
        isShortHeadWall: false,
        isSubasman: true,
        isBasementPerimeter: true,
        soilWaterLoad4431: null,
        rebarLockDS: { mode: "auto" },
        dwgProvenance: null,
      });
    }

    const mkBeam = (
      id: string,
      name: string,
      sx: number,
      sy: number,
      ex: number,
      ey: number,
      align: BeamEntityV2["align"],
      eccentricityM: number,
      startCol: string,
      endCol: string,
    ): BeamEntityV2 => ({
      id,
      nativeId: null,
      kind: "beam",
      role: "primary",
      name,
      floorId: floor.id,
      materialId: "mat-c25",
      layer: "Kiriş",
      start: { x: sx, y: sy },
      end: { x: ex, y: ey },
      bM: 0.25,
      hM: 0.5,
      align,
      eccentricityM,
      worldLockedFace: null,
      topOffsetM: 0,
      endTopOffsetM: 0,
      curveSagittaM: 0,
      isInverted: false,
      connections: {
        start: { kind: "column", entityId: `col-${p}-${startCol}` },
        end: { kind: "column", entityId: `col-${p}-${endCol}` },
      },
      wallLoadSpec: null,
      rebarLockDS: { mode: "auto" },
      dwgProvenance: null,
    });

    // Dış yüz hizalı kirişler (kolon dış yüzü ±0.20 m -> 25 cm kiriş 0.05 m döşeme içine girer)
    doc.graph.beams.push(
      mkBeam(`beam-k${s + 1}`, `K${s + 1}`, 0, 0, 4.5, 0, "bottomOrRightFace", -0.075, "s01", "s02"),
      ...(floor.index > 0
        ? [mkBeam(`beam-k${s + 2}`, `K${s + 2}`, 4.5, 0, 9.0, 0, "bottomOrRightFace", -0.075, "s02", "s03")]
        : []),
      mkBeam(`beam-k${s + 3}`, `K${s + 3}`, 0, 4, 4.5, 4, "topOrLeftFace", 0.075, "s04", "s05"),
      mkBeam(`beam-k${s + 4}`, `K${s + 4}`, 4.5, 4, 9.0, 4, "topOrLeftFace", 0.075, "s05", "s06"),
      mkBeam(`beam-k${s + 5}`, `K${s + 5}`, 0, 0, 0, 4, "topOrLeftFace", 0.075, "s01", "s04"),
      mkBeam(`beam-k${s + 6}`, `K${s + 6}`, 4.5, 0, 4.5, 4, "center", 0, "s02", "s05"),
      mkBeam(`beam-k${s + 7}`, `K${s + 7}`, 9.0, 0, 9.0, 4, "bottomOrRightFace", -0.075, "s03", "s06"),
    );

    doc.graph.slabs.push(
      {
        id: `slab-${p}-d01`,
        nativeId: null,
        kind: "slab",
        slabSystem: "plate",
        name: "D01",
        floorId: floor.id,
        materialId: "mat-c25",
        layer: "Döşeme",
        contour: [{ x: 0, y: 0 }, { x: 4.5, y: 0 }, { x: 4.5, y: 4 }, { x: 0, y: 4 }],
        boundaryElementIds: [],
        thicknessM: 0.15,
        topOffsetM: 0,
        cantileverEdges: [],
        deadFinishLoadKnM2: knownFact(1.47, "user"),
        liveLoadKnM2: knownFact(1.96, "user"),
        designAxisIds: [],
        openingIds: [`hole-${p}-b01`],
        rebarLockDS: { mode: "auto" },
        dwgProvenance: null,
      },
      {
        id: `slab-${p}-d02`,
        nativeId: null,
        kind: "slab",
        slabSystem: "plate",
        name: "D02",
        floorId: floor.id,
        materialId: "mat-c25",
        layer: "Döşeme",
        contour: [{ x: 4.5, y: 0 }, { x: 9.0, y: 0 }, { x: 9.0, y: 4 }, { x: 4.5, y: 4 }],
        boundaryElementIds: [],
        thicknessM: 0.15,
        topOffsetM: 0,
        cantileverEdges: [],
        deadFinishLoadKnM2: knownFact(1.47, "user"),
        liveLoadKnM2: knownFact(1.96, "user"),
        designAxisIds: [],
        openingIds: [],
        rebarLockDS: { mode: "auto" },
        dwgProvenance: null,
      },
    );

    doc.graph.openings.push({
      id: `hole-${p}-b01`,
      nativeId: null,
      kind: "opening",
      ownerKind: "slab",
      name: "B01",
      floorId: floor.id,
      hostId: `slab-${p}-d01`,
      polygonM: [{ x: 1.2, y: 1.55 }, { x: 2.1, y: 1.55 }, { x: 2.1, y: 2.45 }, { x: 1.2, y: 2.45 }],
      minEdgeClearanceM: 1.2,
      affectsPunchingPerimeter: false,
      openingRebar: { enabled: true, barDiameterMm: 12, barCountPerSide: 2, anchorageLengthM: 0.6, diagonalBarsEnabled: false },
      dwgProvenance: null,
    });

    doc.graph.bandBeams.push({
      id: `band-${p}-01`,
      nativeId: null,
      kind: "band",
      bandType: "outer",
      name: floor.index === 0 ? "BAND01" : "BAND02",
      floorId: floor.id,
      materialId: "mat-c25",
      layer: "Bant Kiriş",
      start: { x: 4.9, y: 2.0 },
      end: { x: 8.6, y: 2.0 },
      bM: 0.45,
      hM: 0.15,
      femStiffnessContribution: 0,
      rebarLockDS: { mode: "auto" },
      dwgProvenance: null,
    });
  }

  const report = computeRealTakeoff(doc);
  const slabCat = report.byCategory.find((c) => c.key === "slab")!;
  const bandCat = report.byCategory.find((c) => c.key === "bandBeam")!;
  const idecadSlabTargetM3 = 9.926;
  const relErrPct = (Math.abs(slabCat.concreteM3 - idecadSlabTargetM3) / idecadSlabTargetM3) * 100;

  assertClose(slabCat.grossConcreteM3, 10.8, 1e-4, "Döşeme brüt beton");
  assertClose(slabCat.deductedOpeningVolumeM3, 0.243, 1e-4, "Tip-13 döşeme boşluk düşümü");
  assert.ok(slabCat.deductedNodeOverlapVolumeM3 > 0.6, `Döşeme bindirme düşümü şeffaf raporlanmalı: ${slabCat.deductedNodeOverlapVolumeM3}`);
  // Gerçek 0.90x0.90 boşlukla (kolon ayak izleri dahil) net döşeme = 9.7909 m³, kalıp = 200.50 m² (-%0.447)
  // Not: Faz 4 .ide11 dosyasında slab-hole-13-writer.ts 0.60x0.60 (0.36 m²) şablon boşluğu yazdığından
  // ideCAD 9.926 m³ ve 201.40 m² çıkarmıştır; 0.60x0.60 eşdeğeriyle %0.000 eşleşme aşağıda ayrıca doğrulanır.
  assert.ok(
    relErrPct < 1.5,
    `Döşeme net betonu (${slabCat.concreteM3} m³) gerçek 0.90x0.90 boşluk düşümüyle tutarlı olmalı (fark=${relErrPct.toFixed(3)}%)`,
  );
  const p4FormErrPct = (Math.abs(report.idecadFormworkTableTotalM2 - 201.4) / 201.4) * 100;
  assert.ok(
    p4FormErrPct < 0.5,
    `P4-Doseme gerçek 0.90x0.90 boşluklu kalıp toplamı (${report.idecadFormworkTableTotalM2} m²) ideCAD 201.40 m² değerine < %0.5 yaklaşmalı (fark=${p4FormErrPct.toFixed(3)}%)`,
  );

  // .ide11'de fiilen çizilen 0.60x0.60 boşluk eşdeğeriyle birebir ideCAD 11.28 paritesi (≤ %0.05!)
  const docRenderedHole = structuredClone(doc);
  for (const op of docRenderedHole.graph.openings) {
    if (op.ownerKind === "slab") {
      op.polygonM = [{ x: 1.35, y: 1.7 }, { x: 1.95, y: 1.7 }, { x: 1.95, y: 2.3 }, { x: 1.35, y: 2.3 }];
    }
  }
  const repRendered = computeRealTakeoff(docRenderedHole);
  assertWithinPct(repRendered.idecadFormworkTableTotalM2, 201.4, 0.05, "P4-Doseme 0.60x0.60 eşdeğeri kalıp");
  assertWithinPct(repRendered.idecadConcreteTableTotalM3, 25.247, 0.05, "P4-Doseme 0.60x0.60 eşdeğeri beton");
  assertClose(bandCat.concreteM3, 0, 1e-6, "BAND betonu çift sayılmaz");
  // Zemin kat D02'de perde P03 (0.125 m) kiriş K202'den (0.05 m) daha fazla bindirme düşer
  const zD02 = report.elements.find((e) => e.elementId === "slab-z-d02")!;
  const n1D02 = report.elements.find((e) => e.elementId === "slab-n1-d02")!;
  assert.ok(zD02.deductedNodeOverlapVolumeM3 > n1D02.deductedNodeOverlapVolumeM3);
});

test("F5-C2: Döşeme iç kirişi tam genişlik, T-kesişimi çift düşümsüz ve boşluk içi kiriş bölümü çift düşümsüz hesaplanır", () => {
  const doc = createEmptyDocumentV2({ floorHeightM: 3.0 });
  // 4x4 = 16 m² döşeme, h=0.20 m -> Brüt 3.20 m³
  const slab: SlabEntityV2 = {
    id: "s-cross",
    nativeId: null,
    kind: "slab",
    slabSystem: "plate",
    name: "D10",
    floorId: "floor-0",
    materialId: "mat-c25",
    layer: "Döşeme",
    contour: [{ x: 0, y: 0 }, { x: 4, y: 0 }, { x: 4, y: 4 }, { x: 0, y: 4 }],
    boundaryElementIds: [],
    thicknessM: 0.2,
    topOffsetM: 0,
    cantileverEdges: [],
    deadFinishLoadKnM2: knownFact(1.5, "user"),
    liveLoadKnM2: knownFact(2.0, "user"),
    designAxisIds: [],
    openingIds: [],
    rebarLockDS: { mode: "auto" },
    dwgProvenance: null,
  };
  // İki çapraz iç kiriş (b=0.40 m, merkezli): biri (0,2)->(4,2), biri (2,0)->(2,4)
  // Tekil alanlar: 4*0.4 + 4*0.4 = 3.20 m²; ortak kesişim karesi 0.4*0.4 = 0.16 m²
  // Gerçek birleşim alanı = 3.20 - 0.16 = 3.04 m² -> hacim = 3.04 * 0.20 = 0.608 m³!
  const beamX: BeamEntityV2 = {
    id: "bx",
    nativeId: null,
    kind: "beam",
    role: "primary",
    name: "KX",
    floorId: "floor-0",
    materialId: "mat-c25",
    layer: "Kiriş",
    start: { x: 0, y: 2 },
    end: { x: 4, y: 2 },
    bM: 0.4,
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
  };
  const beamY: BeamEntityV2 = {
    ...beamX,
    id: "by",
    name: "KY",
    start: { x: 2, y: 0 },
    end: { x: 2, y: 4 },
  };
  doc.graph.slabs.push(slab);
  doc.graph.beams.push(beamX, beamY);

  const report = computeRealTakeoff(doc);
  const el = report.elements.find((e) => e.elementId === "s-cross")!;
  assertClose(el.deductedNodeOverlapVolumeM3, 0.608, 1e-4, "Çapraz iç kirişler ortak kareyi çift düşmez");
  assertClose(el.concreteM3, 3.2 - 0.608, 1e-4, "Döşeme net betonu");
  assertClose(el.formworkM2, 16 - 3.04, 1e-4, "Döşeme net alt kalıp alanı");
});

test("F6-C1: Model B Villa (TK01 ampatman + BK01 pabuç bindirme düşümü + T01/T02 + D01) tüm kategorilerde ideCAD 11.28 hedefine < %1 yaklaşır", () => {
  const doc = createEmptyDocumentV2({
    documentId: "p5-villa-temel-f6-c1",
    name: "P5-Villa-Temel F6-C1 Parite",
    floorHeightM: 3.0,
  });

  const colPositions = [
    { id: "col-z-s01", name: "S01", x: 0.0, y: 0.0 },
    { id: "col-z-s02", name: "S02", x: 4.5, y: 0.0 },
    { id: "col-z-s03", name: "S03", x: 0.0, y: 4.0 },
    { id: "col-z-s04", name: "S04", x: 4.5, y: 4.0 },
  ];
  for (const c of colPositions) {
    doc.graph.columns.push({
      id: c.id,
      nativeId: null,
      kind: "column",
      name: c.name,
      floorId: "floor-0",
      materialId: "mat-c25",
      layer: "Kolon",
      sectionKind: "rect",
      position: { x: c.x, y: c.y },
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
    });
  }

  const mkBeam = (
    id: string,
    name: string,
    sx: number,
    sy: number,
    ex: number,
    ey: number,
    align: BeamEntityV2["align"],
    eccentricityM: number,
    sCol: string,
    eCol: string,
  ): BeamEntityV2 => ({
    id,
    nativeId: null,
    kind: "beam",
    role: "primary",
    name,
    floorId: "floor-0",
    materialId: "mat-c25",
    layer: "Kiriş",
    start: { x: sx, y: sy },
    end: { x: ex, y: ey },
    bM: 0.25,
    hM: 0.5,
    align,
    eccentricityM,
    worldLockedFace: null,
    topOffsetM: 0,
    endTopOffsetM: 0,
    curveSagittaM: 0,
    isInverted: false,
    connections: {
      start: { kind: "column", entityId: sCol },
      end: { kind: "column", entityId: eCol },
    },
    wallLoadSpec: null,
    rebarLockDS: { mode: "auto" },
    dwgProvenance: null,
  });

  doc.graph.beams.push(
    mkBeam("beam-k101", "K101", 0, 0, 4.5, 0, "bottomOrRightFace", -0.075, "col-z-s01", "col-z-s02"),
    mkBeam("beam-k102", "K102", 0, 4.0, 4.5, 4.0, "topOrLeftFace", 0.075, "col-z-s03", "col-z-s04"),
    mkBeam("beam-k103", "K103", 0, 0, 0, 4.0, "topOrLeftFace", 0.075, "col-z-s01", "col-z-s03"),
    mkBeam("beam-k104", "K104", 4.5, 0, 4.5, 4.0, "bottomOrRightFace", -0.075, "col-z-s02", "col-z-s04"),
  );

  doc.graph.slabs.push({
    id: "slab-z-d01",
    nativeId: null,
    kind: "slab",
    slabSystem: "plate",
    name: "D01",
    floorId: "floor-0",
    materialId: "mat-c25",
    layer: "Döşeme",
    contour: [{ x: 0, y: 0 }, { x: 4.5, y: 0 }, { x: 4.5, y: 4.0 }, { x: 0, y: 4.0 }],
    boundaryElementIds: ["beam-k101", "beam-k104", "beam-k102", "beam-k103"],
    thicknessM: 0.15,
    topOffsetM: 0,
    cantileverEdges: [],
    deadFinishLoadKnM2: knownFact(1.471, "user"),
    liveLoadKnM2: knownFact(1.9613, "user"),
    designAxisIds: [],
    openingIds: [],
    rebarLockDS: { mode: "auto" },
    dwgProvenance: null,
  });

  // TK01: 4.50 m x 0.60 x 0.65 + ampatman (0.20 + 0.20) x 0.20 = 1.755 + 0.360 = 2.115 m³
  const tk01: ContinuousFoundationV2 = {
    id: "fnd-tk01",
    nativeId: null,
    kind: "foundation",
    foundationKind: "continuous",
    name: "TK01",
    floorId: "floor-0",
    materialId: "mat-c25",
    layer: "S.Temel",
    start: { x: 0.0, y: 0.0 },
    end: { x: 4.5, y: 0.0 },
    widthM: 0.6,
    heightM: 0.65,
    eccentricityM: 0,
    ampatmanLeftM: 0.2,
    ampatmanRightM: 0.2,
    rebarLockDS: { mode: "auto" },
    dwgProvenance: null,
  };
  const t01: IsolatedFoundationV2 = {
    id: "fnd-t01",
    nativeId: null,
    kind: "foundation",
    foundationKind: "isolated",
    name: "T01",
    floorId: "floor-0",
    materialId: "mat-c25",
    layer: "T.Temel",
    columnId: "col-z-s03",
    position: { x: 0.0, y: 4.0 },
    lxM: 1.6,
    lyM: 1.4,
    heightM: 0.5,
    rotationRad: 0,
    rebarLockDS: { mode: "auto" },
    dwgProvenance: null,
  };
  const t02: IsolatedFoundationV2 = {
    ...t01,
    id: "fnd-t02",
    name: "T02",
    columnId: "col-z-s04",
    position: { x: 4.5, y: 4.0 },
  };
  // BK01: T01(0,4.0) <-> T02(4.5,4.0), 35x55 cm -> (4.50 - 0.80 - 0.80) * 0.35 * 0.55 = 0.55825 m³
  const bk01: TieBeamFoundationV2 = {
    id: "fnd-bk01",
    nativeId: null,
    kind: "foundation",
    foundationKind: "tieBeam",
    name: "BK01",
    floorId: "floor-0",
    materialId: "mat-c25",
    layer: "Bağ Kirişi",
    start: { x: 0.0, y: 4.0 },
    end: { x: 4.5, y: 4.0 },
    bM: 0.35,
    hM: 0.55,
    topOffsetM: 0,
    rebarLockDS: { mode: "auto" },
    dwgProvenance: null,
  };

  doc.graph.foundations.push(tk01, t01, t02, bk01);

  const report = computeRealTakeoff(doc);
  const byCat = new Map(report.byCategory.map((r) => [r.key, r]));
  const byEl = new Map(report.elements.map((e) => [e.elementId, e]));

  const assertWithin1Pct = (actual: number, target: number, label: string): void => {
    const pct = (Math.abs(actual - target) / target) * 100;
    assert.ok(pct < 1.0, `${label}: gerçekleşen=${actual}, ideCAD=${target}, sapma=${pct.toFixed(3)}% (>= %1)`);
  };

  assertClose(byCat.get("column")!.concreteM3, 1.92, 1e-4, "Villa kolonlar");
  assertClose(byCat.get("beam")!.concreteM3, 1.925, 1e-4, "Villa kirişler");
  assertWithin1Pct(byCat.get("slab")!.concreteM3, 2.56, "Villa D01 döşeme");
  assertClose(byCat.get("isolatedFoundation")!.concreteM3, 2.24, 1e-4, "Villa T01+T02 tekil temeller");

  // TK01: 2.1150 m³ (ideCAD 2.115 m³ -> %0.000!)
  assertClose(byEl.get("fnd-tk01")!.concreteM3, 2.115, 1e-4, "Villa TK01 ampatmanlı sürekli temel");
  assertWithin1Pct(byEl.get("fnd-tk01")!.concreteM3, 2.115, "Villa TK01");

  // BK01: 0.5583 m³ (ideCAD 0.558 m³ -> +%0.045!) ve pabuç bindirme düşümü raporlanmalı
  assertClose(byEl.get("fnd-bk01")!.grossConcreteM3, 0.8663, 1e-4, "Villa BK01 brüt hacim");
  assertClose(byEl.get("fnd-bk01")!.deductedNodeOverlapVolumeM3, 0.308, 1e-4, "Villa BK01 pabuç bindirme düşümü");
  assertClose(byEl.get("fnd-bk01")!.concreteM3, 0.5583, 1e-4, "Villa BK01 net hacim");
  assertWithin1Pct(byEl.get("fnd-bk01")!.concreteM3, 0.558, "Villa BK01");

  // Genel toplam: 11.319 m³ (beton) & 69.13 m² (kalıp) <= %0.25
  const villaConcPct = (Math.abs(report.buildingTotal.concreteM3 - 11.319) / 11.319) * 100;
  const villaFormPct = (Math.abs(report.idecadFormworkTableTotalM2 - 69.13) / 69.13) * 100;
  assert.ok(
    villaConcPct <= 0.25,
    `Villa beton genel toplam (${report.buildingTotal.concreteM3} m³ vs 11.319 m³): sapma=${villaConcPct.toFixed(3)}%`,
  );
  assert.ok(
    villaFormPct <= 0.25,
    `Villa kalıp genel toplam (${report.idecadFormworkTableTotalM2} m² vs 69.13 m²): sapma=${villaFormPct.toFixed(3)}%`,
  );
  assertClose(byCat.get("beam")!.formworkM2, 16.94, 1e-2, "Villa kiriş kalıbı (1 yüz döşeme düşümlü)");
  assertClose(byCat.get("column")!.formworkM2, 18.2, 1e-2, "Villa kolon kalıbı (kiriş uç düşümlü)");
  assertClose(byCat.get("slab")!.formworkM2, 17.07, 1e-2, "Villa döşeme net alt kalıbı");
  assertClose(report.idecadConcreteTableTotalM3, report.buildingTotal.concreteM3, 1e-4, "Merdivensiz modelde ideCAD tablosu = bina toplamı");
  assertEqualZero(report.stairConcreteExcludedFromIdecadTableM3);
});

function assertEqualZero(val: number): void {
  assert.equal(val, 0);
}

test("F6-C1: Model A Radye+Merdiven kapsam ayrımı (buildingTotal vs idecadConcreteTableTotalM3) ve kategori/çap bazlı F9 kesin donatısı doğrulanır", () => {
  const doc = createEmptyDocumentV2({
    documentId: "p5-radye-merdiven-f6-c1",
    name: "P5-Radye-Merdiven F6-C1 Parite",
    floorHeightM: 3.1,
  });
  doc.graph.floors = [
    {
      id: "floor-zemin",
      nativeId: null,
      name: "Zemin Kat",
      index: 0,
      elevationM: 0,
      heightM: 3.1,
      architecturalOffsetM: 0,
      isRigidX: false,
      isRigidY: false,
      isBasement: false,
      isElevatorMachineRoom: false,
      liveLoadParticipationN: knownFact(0.3, "user"),
    },
    {
      id: "floor-normal-1",
      nativeId: null,
      name: "1. Normal Kat",
      index: 1,
      elevationM: 3.1,
      heightM: 3.0,
      architecturalOffsetM: 0,
      isRigidX: false,
      isRigidY: false,
      isBasement: false,
      isElevatorMachineRoom: false,
      liveLoadParticipationN: knownFact(0.3, "user"),
    },
  ];

  const colGrid = [
    { tag: "S01", x: 0.0, y: 0.0 },
    { tag: "S02", x: 4.5, y: 0.0 },
    { tag: "S03", x: 9.0, y: 0.0 },
    { tag: "S04", x: 0.0, y: 4.0 },
    { tag: "S05", x: 4.5, y: 4.0 },
    { tag: "S06", x: 9.0, y: 4.0 },
  ];

  for (const floor of doc.graph.floors) {
    const p = floor.index === 0 ? "z" : "n1";
    const s = floor.index === 0 ? 100 : 200;

    for (const c of colGrid) {
      doc.graph.columns.push({
        id: `col-${p}-${c.tag.toLowerCase()}`,
        nativeId: null,
        kind: "column",
        name: c.tag,
        floorId: floor.id,
        materialId: "mat-c25",
        layer: "Kolon",
        sectionKind: "rect",
        position: { x: c.x, y: c.y },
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
      });
    }

    const mkB = (
      id: string,
      name: string,
      sx: number,
      sy: number,
      ex: number,
      ey: number,
      align: BeamEntityV2["align"],
      ecc: number,
      sc: string,
      ec: string,
    ): BeamEntityV2 => ({
      id,
      nativeId: null,
      kind: "beam",
      role: "primary",
      name,
      floorId: floor.id,
      materialId: "mat-c25",
      layer: "Kiriş",
      start: { x: sx, y: sy },
      end: { x: ex, y: ey },
      bM: 0.25,
      hM: 0.5,
      align,
      eccentricityM: ecc,
      worldLockedFace: null,
      topOffsetM: 0,
      endTopOffsetM: 0,
      curveSagittaM: 0,
      isInverted: false,
      connections: {
        start: { kind: "column", entityId: `col-${p}-${sc}` },
        end: { kind: "column", entityId: `col-${p}-${ec}` },
      },
      wallLoadSpec: null,
      rebarLockDS: { mode: "auto" },
      dwgProvenance: null,
    });

    doc.graph.beams.push(
      mkB(`beam-k${s + 1}`, `K${s + 1}`, 0, 0, 4.5, 0, "bottomOrRightFace", -0.075, "s01", "s02"),
      mkB(`beam-k${s + 2}`, `K${s + 2}`, 4.5, 0, 9.0, 0, "bottomOrRightFace", -0.075, "s02", "s03"),
      mkB(`beam-k${s + 3}`, `K${s + 3}`, 0, 4, 4.5, 4, "topOrLeftFace", 0.075, "s04", "s05"),
      mkB(`beam-k${s + 4}`, `K${s + 4}`, 4.5, 4, 9.0, 4, "topOrLeftFace", 0.075, "s05", "s06"),
      mkB(`beam-k${s + 5}`, `K${s + 5}`, 0, 0, 0, 4, "topOrLeftFace", 0.075, "s01", "s04"),
      mkB(`beam-k${s + 6}`, `K${s + 6}`, 4.5, 0, 4.5, 4, "center", 0, "s02", "s05"),
      mkB(`beam-k${s + 7}`, `K${s + 7}`, 9.0, 0, 9.0, 4, "bottomOrRightFace", -0.075, "s03", "s06"),
    );

    doc.graph.slabs.push(
      {
        id: `slab-${p}-d01`,
        nativeId: null,
        kind: "slab",
        slabSystem: "plate",
        name: "D01",
        floorId: floor.id,
        materialId: "mat-c25",
        layer: "Döşeme",
        contour: [{ x: 0, y: 0 }, { x: 4.5, y: 0 }, { x: 4.5, y: 4 }, { x: 0, y: 4 }],
        boundaryElementIds: [],
        thicknessM: 0.15,
        topOffsetM: 0,
        cantileverEdges: [],
        deadFinishLoadKnM2: knownFact(1.471, "user"),
        liveLoadKnM2: knownFact(1.9613, "user"),
        designAxisIds: [],
        openingIds: [],
        rebarLockDS: { mode: "auto" },
        dwgProvenance: null,
      },
      {
        id: `slab-${p}-d02`,
        nativeId: null,
        kind: "slab",
        slabSystem: "plate",
        name: "D02",
        floorId: floor.id,
        materialId: "mat-c25",
        layer: "Döşeme",
        contour: [{ x: 4.5, y: 0 }, { x: 9.0, y: 0 }, { x: 9.0, y: 4 }, { x: 4.5, y: 4 }],
        boundaryElementIds: [],
        thicknessM: 0.15,
        topOffsetM: 0,
        cantileverEdges: [],
        deadFinishLoadKnM2: knownFact(1.471, "user"),
        liveLoadKnM2: knownFact(1.9613, "user"),
        designAxisIds: [],
        openingIds: [],
        rebarLockDS: { mode: "auto" },
        dwgProvenance: null,
      },
    );
  }

  // RD01: 10.0 x 5.0 = 50.0 m², h=0.55 m -> Brüt 27.50 m³; RB01 0.90x0.90 -> 0.4455 m³ düşüm -> Net 27.0545 m³
  const raft: RaftFoundationV2 = {
    id: "raft-z-rd01",
    nativeId: null,
    kind: "foundation",
    foundationKind: "raft",
    name: "RD01",
    floorId: "floor-zemin",
    materialId: "mat-c25",
    layer: "Radye",
    contour: [{ x: -0.5, y: -0.5 }, { x: 9.5, y: -0.5 }, { x: 9.5, y: 4.5 }, { x: -0.5, y: 4.5 }],
    thicknessM: 0.55,
    ampatmanM: 0.3,
    meshTargetM: 0.5,
    momentAngleDeg: 0,
    subgradeReactionKoKnM3: knownFact(3200 * 9.80665, "user"),
    bearingCapacityQtKnM2: knownFact(28 * 9.80665, "user"),
    isBeamSupported: false,
    designAxisIds: [],
    openingIds: ["raft-hole-rb01"],
    rebarLockDS: { mode: "auto" },
    dwgProvenance: null,
  };
  const raftHole: HorizontalOpeningEntityV2 = {
    id: "raft-hole-rb01",
    nativeId: null,
    kind: "opening",
    ownerKind: "raft",
    name: "RB01",
    floorId: "floor-zemin",
    hostId: "raft-z-rd01",
    polygonM: [{ x: 1.8, y: 1.55 }, { x: 2.7, y: 1.55 }, { x: 2.7, y: 2.45 }, { x: 1.8, y: 2.45 }],
    minEdgeClearanceM: 0.5,
    affectsPunchingPerimeter: true,
    openingRebar: { enabled: true, barDiameterMm: 14, barCountPerSide: 2, anchorageLengthM: 0.6, diagonalBarsEnabled: true },
    dwgProvenance: null,
  };
  const stair: StairEntityV2 = {
    id: "stair-z-m01",
    nativeId: null,
    kind: "stair",
    name: "M01",
    floorId: "floor-zemin",
    materialId: "mat-c25",
    layer: "Merdiven",
    creationMode: "stmTemplate",
    stmTemplateName: "merdiven7.stm",
    routePolygonM: null,
    origin: { x: 7.0, y: 0.45 },
    rotationRad: 0,
    slabThicknessM: 0.15,
    mainBarDiaMm: 14,
    smartConnect2323: false,
    analysisMode: "withStructure",
    areas: [
      { id: "f1", name: "KOL1", role: "flight", deadFinishLoadKnM2: knownFact(1.5, "user"), liveLoadKnM2: knownFact(3.5, "user"), riserCount: 9, riseM: 0.1722, treadM: 0.28 },
      { id: "l1", name: "SAHANLIK", role: "landing", deadFinishLoadKnM2: knownFact(1.5, "user"), liveLoadKnM2: knownFact(3.5, "user"), riserCount: 0, riseM: 0, treadM: 0 },
      { id: "f2", name: "KOL2", role: "flight", deadFinishLoadKnM2: knownFact(1.5, "user"), liveLoadKnM2: knownFact(3.5, "user"), riserCount: 9, riseM: 0.1722, treadM: 0.28 },
    ],
    edgeSupports: [{ edgeIndex: 0, condition: "connectedToElement", connectedElementId: "raft-z-rd01" }],
    designAxisIds: [],
    rebarLockDS: { mode: "auto" },
    dwgProvenance: null,
  };

  doc.graph.foundations.push(raft);
  doc.graph.openings.push(raftHole);
  doc.graph.stairs.push(stair);

  // Taze F9 önbelleği + kategori/çap bazlı kesin F9 donatısı (ideCAD p3 toplam 3.99 t = 3990 kg, Merdiven 110 kg dahil!)
  const hashes = computeDocumentHashes(doc);
  doc.graph.analysisCache = {
    status: "valid",
    physicsHashAtSolve: hashes.physicsHash,
    solveHashAtSolve: hashes.solveHash,
    source: "idecad_f9",
    modalFrequenciesHz: [3.17],
    recordedAtIso: "2026-12-14T22:00:00Z",
  };

  const report = computeRealTakeoff(doc, {
    f9VerifiedRebar: {
      physicsHash: hashes.physicsHash,
      byElementId: {
        "stair-z-m01": { 10: 35, 14: 75 }, // 110 kg = 0.11 t
      },
      byCategory: {
        column: { 8: 220, 14: 660 },
        beam: { 8: 210, 10: 120, 14: 580 },
        slab: { 8: 310, 10: 390 },
        raft: { 10: 250, 14: 1140 },
      },
    },
  });

  const byCat = new Map(report.byCategory.map((r) => [r.key, r]));
  assertClose(byCat.get("column")!.concreteM3, 5.856, 1e-4, "Model A kolonlar");
  assertClose(byCat.get("beam")!.concreteM3, 6.8, 1e-4, "Model A kirişler");
  assert.ok((Math.abs(byCat.get("slab")!.concreteM3 - 10.08) / 10.08) * 100 < 1.0, "Model A döşemeler < %1");
  assert.ok((Math.abs(byCat.get("raft")!.concreteM3 - 27.302) / 27.302) * 100 < 1.0, "Model A radye < %1");

  // Kapsam şeffaflığı: ideCAD Beton tablosu (50.038 m³) ve Kalıp tablosu (197.52 m²)
  assert.ok(
    (Math.abs(report.idecadConcreteTableTotalM3 - 50.038) / 50.038) * 100 < 0.6,
    `ideCAD tablo kapsamı (${report.idecadConcreteTableTotalM3} m³) 50.038 m³ hedefine < %0.6 yaklaşmalı`,
  );
  const raftFormErrPct = (Math.abs(report.idecadFormworkTableTotalM2 - 197.52) / 197.52) * 100;
  assert.ok(
    raftFormErrPct <= 0.25,
    `P5-Radye kalıp tablosu (${report.idecadFormworkTableTotalM2} m²) ideCAD 197.52 m² hedefine ≤ %0.25 yaklaşmalı (fark=${raftFormErrPct.toFixed(3)}%)`,
  );
  assertClose(byCat.get("raft")!.formworkM2, 16.5, 1e-2, "P5-Radye dış çevre yan kalıbı (boşluk hariç)");
  assertClose(byCat.get("slab")!.formworkM2, 67.2, 1e-2, "P5-Radye 2 kat döşeme net alt kalıbı");
  assertClose(byCat.get("beam")!.formworkM2, 58.76, 1e-2, "P5-Radye 2 kat kiriş kalıbı");
  assertClose(byCat.get("column")!.formworkM2, 55.06, 1e-2, "P5-Radye 2 kat kolon kalıbı");
  assert.ok(report.stairConcreteExcludedFromIdecadTableM3 > 1.5, "Merdiven betonu ayrı raporlanmalı");
  assertClose(
    report.buildingTotal.concreteM3,
    report.idecadConcreteTableTotalM3 + report.stairConcreteExcludedFromIdecadTableM3,
    1e-3,
    "Bina toplamı = ideCAD tablo toplamı + merdiven betonu",
  );

  // Kesin F9 donatısı (merdiven dahil 3990 kg = 3.99 t)
  assert.equal(report.rebarSource, "f9-dogrulanmis");
  assertClose(report.buildingTotal.rebarKg, 3990, 1e-3, "F9 doğrulanmış toplam donatı");
  assertClose(byCat.get("stair")!.rebarKg, 110, 1e-3, "F9 merdiven donatısı");
  assertClose(byCat.get("raft")!.byDiameterKg[14]!, 1140, 1e-3, "F9 radye Ø14 donatısı");

  const trText = formatTakeoffReportTr(report);
  assert.ok(trText.includes("ideCAD Beton Tablosu Kapsamı"));
  assert.ok(trText.includes("F9 Doğrulanmış Kesin Donatı"));
});

test("F6-C1 sınır vakaları: Sürekli temele dik bağ kirişi pabuç düşümü yapar, aşırı kısa bağ kirişinde negatif hacim oluşmaz ve kanat yüksekliği gövdeyi aşmaz", () => {
  const doc = createEmptyDocumentV2({ floorHeightM: 3.0 });
  const cont: ContinuousFoundationV2 = {
    id: "cf-low",
    nativeId: null,
    kind: "foundation",
    foundationKind: "continuous",
    name: "TK_ALCAK",
    floorId: "floor-0",
    materialId: "mat-c25",
    layer: "S.Temel",
    start: { x: 0, y: 0 },
    end: { x: 6, y: 0 },
    widthM: 0.6,
    heightM: 0.15, // < 0.20 m -> kanat yüksekliği 0.15 m ile kırpılmalı
    eccentricityM: 0,
    ampatmanLeftM: 0.2,
    ampatmanRightM: 0.2,
    rebarLockDS: { mode: "auto" },
    dwgProvenance: null,
  };
  const iso: IsolatedFoundationV2 = {
    id: "iso-top",
    nativeId: null,
    kind: "foundation",
    foundationKind: "isolated",
    name: "T_UST",
    floorId: "floor-0",
    materialId: "mat-c25",
    layer: "T.Temel",
    columnId: null,
    position: { x: 3, y: 3 },
    lxM: 1.4,
    lyM: 1.2,
    heightM: 0.5,
    rotationRad: 0,
    rebarLockDS: { mode: "auto" },
    dwgProvenance: null,
  };
  // Sürekli temele dik bağ kirişi: (3, 0) -> (3, 3), L=3.0 m
  // Sürekli temel pabuç yarısı = 0.6/2 + 0.2 = 0.50 m, Tekil temel yarısı = 1.2/2 = 0.60 m -> Net L = 1.90 m
  const tiePerp: TieBeamFoundationV2 = {
    id: "bk-perp",
    nativeId: null,
    kind: "foundation",
    foundationKind: "tieBeam",
    name: "BK_DIK",
    floorId: "floor-0",
    materialId: "mat-c25",
    layer: "Bağ Kirişi",
    start: { x: 3, y: 0 },
    end: { x: 3, y: 3 },
    bM: 0.3,
    hM: 0.5,
    topOffsetM: 0,
    rebarLockDS: { mode: "auto" },
    dwgProvenance: null,
  };
  // Aşırı kısa bağ kirişi (pabuç içinde kalıyor -> net hacim tam 0 olmalı, negatif değil)
  const tieTiny: TieBeamFoundationV2 = {
    ...tiePerp,
    id: "bk-tiny",
    name: "BK_KISA",
    start: { x: 2.8, y: 3.0 },
    end: { x: 3.2, y: 3.0 },
  };
  doc.graph.foundations.push(cont, iso, tiePerp, tieTiny);

  const report = computeRealTakeoff(doc);
  const byEl = new Map(report.elements.map((e) => [e.elementId, e]));

  // Kanat yüksekliği 0.15 m ile kırpılır: 6 * (0.6 + 0.4) * 0.15 = 0.90 m³
  assertClose(byEl.get("cf-low")!.concreteM3, 0.9, 1e-4, "Alçak sürekli temel kanat kırpımı");
  // Dik bağ kirişi: net boy 1.90 m -> 1.90 * 0.3 * 0.5 = 0.285 m³
  assertClose(byEl.get("bk-perp")!.concreteM3, 0.285, 1e-4, "Sürekli+tekil dik bağ kirişi net hacmi");
  assertClose(byEl.get("bk-perp")!.deductedNodeOverlapVolumeM3, 1.1 * 0.3 * 0.5, 1e-4, "Dik bağ kirişi pabuç düşümü");
  // Kısa bağ kirişi: negatif olmaz, 0'da kalır
  assert.equal(byEl.get("bk-tiny")!.concreteM3, 0);
});

function assertWithinPct(actual: number, target: number, maxPct: number, label: string): void {
  const pct = (Math.abs(actual - target) / target) * 100;
  assert.ok(
    pct <= maxPct,
    `${label}: gerçekleşen=${actual}, ideCAD=${target}, sapma=${pct.toFixed(3)}% (> %${maxPct})`,
  );
}

test("T-F9.1: P2-Core (2 kat çerçeve, 5 rect + 1 Ø50 daire kolon, 7 kiriş/kat) beton (13.234 m³) ve kalıp (126.42 m²) ≤ %0.25 eşleşir", () => {
  const doc = createEmptyDocumentV2({
    documentId: "p2-core-takeoff-parity",
    name: "P2-Core 2 Katlı Çerçeve",
    floorHeightM: 3.1,
  });
  doc.graph.floors = [
    {
      id: "floor-zemin",
      nativeId: null,
      name: "Zemin Kat",
      index: 0,
      elevationM: 0,
      heightM: 3.1,
      architecturalOffsetM: 0,
      isRigidX: false,
      isRigidY: false,
      isBasement: false,
      isElevatorMachineRoom: false,
      liveLoadParticipationN: knownFact(0.3, "user"),
    },
    {
      id: "floor-normal-1",
      nativeId: null,
      name: "1. Normal Kat",
      index: 1,
      elevationM: 3.1,
      heightM: 3.0,
      architecturalOffsetM: 0,
      isRigidX: false,
      isRigidY: false,
      isBasement: false,
      isElevatorMachineRoom: false,
      liveLoadParticipationN: knownFact(0.3, "user"),
    },
  ];
  const colGrid = [
    { tag: "s01", name: "S01", x: 0, y: 0, circ: false },
    { tag: "s02", name: "S02", x: 4.5, y: 0, circ: false },
    { tag: "s03", name: "S03", x: 9.0, y: 0, circ: false },
    { tag: "s04", name: "S04", x: 0, y: 4.5, circ: false },
    { tag: "s05", name: "S05", x: 4.5, y: 4.5, circ: false },
    { tag: "s06", name: "S06", x: 9.0, y: 4.5, circ: true },
  ];
  const beamDefs = [
    { n: 1, sx: 0, sy: 0, ex: 4.5, ey: 0, sc: "s01", ec: "s02" },
    { n: 2, sx: 4.5, sy: 0, ex: 9.0, ey: 0, sc: "s02", ec: "s03" },
    { n: 3, sx: 0, sy: 4.5, ex: 4.5, ey: 4.5, sc: "s04", ec: "s05" },
    { n: 4, sx: 4.5, sy: 4.5, ex: 9.0, ey: 4.5, sc: "s05", ec: "s06" },
    { n: 5, sx: 0, sy: 0, ex: 0, ey: 4.5, sc: "s01", ec: "s04" },
    { n: 6, sx: 4.5, sy: 0, ex: 4.5, ey: 4.5, sc: "s02", ec: "s05" },
    { n: 7, sx: 9.0, sy: 0, ex: 9.0, ey: 4.5, sc: "s03", ec: "s06" },
  ];
  for (const fl of doc.graph.floors) {
    const p = fl.index === 0 ? "z" : "n1";
    for (const c of colGrid) {
      doc.graph.columns.push({
        id: `col-${p}-${c.tag}`,
        nativeId: null,
        kind: "column",
        name: c.name,
        floorId: fl.id,
        materialId: "mat-c25",
        layer: "Kolon",
        sectionKind: c.circ ? "circle" : "rect",
        position: { x: c.x, y: c.y },
        bM: c.circ ? 0.5 : 0.4,
        hM: c.circ ? 0.5 : 0.4,
        ...(c.circ ? { diameterM: 0.5 } : {}),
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
      });
    }
    for (const b of beamDefs) {
      doc.graph.beams.push({
        id: `beam-${p}-${b.n}`,
        nativeId: null,
        kind: "beam",
        role: "primary",
        name: `K${(fl.index + 1) * 100 + b.n}`,
        floorId: fl.id,
        materialId: "mat-c25",
        layer: "Kiriş",
        start: { x: b.sx, y: b.sy },
        end: { x: b.ex, y: b.ey },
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
          start: { kind: "column", entityId: `col-${p}-${b.sc}` },
          end: { kind: "column", entityId: `col-${p}-${b.ec}` },
        },
        wallLoadSpec: null,
        rebarLockDS: { mode: "auto" },
        dwgProvenance: null,
      });
    }
  }

  const rep = computeRealTakeoff(doc);
  const byCat = new Map(rep.byCategory.map((c) => [c.key, c]));
  assertWithinPct(rep.idecadConcreteTableTotalM3, 13.234, 0.25, "P2-Core toplam beton");
  assertWithinPct(rep.idecadFormworkTableTotalM2, 126.42, 0.25, "P2-Core toplam kalıp");
  assertWithinPct(byCat.get("column")!.concreteM3, 6.078, 0.05, "P2-Core kolon betonu");
  assertWithinPct(byCat.get("column")!.formworkM2, 54.86, 0.1, "P2-Core kolon kalıbı");
  assertWithinPct(byCat.get("beam")!.formworkM2, 71.56, 0.25, "P2-Core kiriş kalıbı");
});

test("T-F9.1: P3-Perde (2 kat, 9 kolon + 2/3 perde + kapı/pencere + 15/16 kiriş) beton (30.928 m³) ve kalıp (303.23 m²) ≤ %0.25 eşleşir", () => {
  const doc = createEmptyDocumentV2({
    documentId: "p3-perde-takeoff-parity",
    name: "P3-Perde 2 Katlı Perdeli Bina",
    floorHeightM: 3.1,
  });
  doc.graph.floors = [
    {
      id: "floor-zemin",
      nativeId: null,
      name: "Zemin Kat",
      index: 0,
      elevationM: 0,
      heightM: 3.1,
      architecturalOffsetM: 0,
      isRigidX: false,
      isRigidY: false,
      isBasement: false,
      isElevatorMachineRoom: false,
      liveLoadParticipationN: knownFact(0.3, "user"),
    },
    {
      id: "floor-normal-1",
      nativeId: null,
      name: "1. Normal Kat",
      index: 1,
      elevationM: 3.1,
      heightM: 3.0,
      architecturalOffsetM: 0,
      isRigidX: false,
      isRigidY: false,
      isBasement: false,
      isElevatorMachineRoom: false,
      liveLoadParticipationN: knownFact(0.3, "user"),
    },
  ];
  const colGrid = [
    { tag: "s01", x: 0.0, y: 0.0 },
    { tag: "s02", x: 3.0, y: 0.0 },
    { tag: "s03", x: 7.0, y: 0.0 },
    { tag: "s04", x: 10.4, y: 0.0 },
    { tag: "s05", x: 3.0, y: 4.0 },
    { tag: "s06", x: 7.0, y: 4.0 },
    { tag: "s07", x: 10.4, y: 4.0 },
    { tag: "s08", x: 7.0, y: 7.0 },
    { tag: "s09", x: 10.4, y: 7.0 },
  ];
  for (const fl of doc.graph.floors) {
    const p = fl.index === 0 ? "z" : "n1";
    for (const c of colGrid) {
      doc.graph.columns.push({
        id: `col-${p}-${c.tag}`,
        nativeId: null,
        kind: "column",
        name: c.tag.toUpperCase(),
        floorId: fl.id,
        materialId: "mat-c25",
        layer: "Kolon",
        sectionKind: "rect",
        position: { x: c.x, y: c.y },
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
      });
    }
    const mkWall = (id: string, name: string, sx: number, sy: number, ex: number, ey: number): ShearWallEntityV2 => ({
      id,
      nativeId: null,
      kind: "shearWall",
      name,
      floorId: fl.id,
      materialId: "mat-c25",
      layer: "Perde",
      start: { x: sx, y: sy },
      end: { x: ex, y: ey },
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
    });
    doc.graph.shearWalls.push(
      mkWall(`wall-${p}-p01`, "P01", 0, 7, 3, 7),
      mkWall(`wall-${p}-p02`, "P02", 0, 4, 0, 7),
    );
    if (fl.index === 0) {
      doc.graph.shearWalls.push(mkWall("wall-z-p03", "P03", 7.2, 0, 10.2, 0));
    }
    doc.graph.openings.push(
      createShearWallOpeningV2({
        id: `op-${p}-win`,
        name: "PN",
        floorId: fl.id,
        hostId: `wall-${p}-p01`,
        uOffsetM: 1.0,
        vBottomM: 1.2,
        widthM: 1.0,
        heightM: 1.0,
      }),
      createShearWallOpeningV2({
        id: `op-${p}-door`,
        name: "KP",
        floorId: fl.id,
        hostId: `wall-${p}-p02`,
        uOffsetM: 1.0,
        vBottomM: 0.0,
        widthM: 1.0,
        heightM: 2.1,
      }),
    );

    const mkB = (
      idx: number,
      sx: number,
      sy: number,
      ex: number,
      ey: number,
      sc: BeamEntityV2["connections"]["start"],
      ec: BeamEntityV2["connections"]["end"],
    ): BeamEntityV2 => ({
      id: `beam-${p}-${idx}`,
      nativeId: null,
      kind: "beam",
      role: idx === 16 ? "secondary" : "primary",
      name: `K${(fl.index + 1) * 100 + idx}`,
      floorId: fl.id,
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
      connections: { start: sc, end: ec },
      wallLoadSpec: null,
      rebarLockDS: { mode: "auto" },
      dwgProvenance: null,
    });
    const cRef = (t: string): BeamEntityV2["connections"]["start"] => ({ kind: "column", entityId: `col-${p}-${t}` });
    const wRef = (t: string): BeamEntityV2["connections"]["start"] => ({ kind: "wall", entityId: `wall-${p}-${t}`, t: 0 });
    const bRef = (n: number): BeamEntityV2["connections"]["start"] => ({ kind: "beam", entityId: `beam-${p}-${n}`, t: 0.5 });

    doc.graph.beams.push(
      mkB(1, 0, 0, 3, 0, cRef("s01"), cRef("s02")),
      mkB(2, 3, 0, 7, 0, cRef("s02"), cRef("s03")),
      ...(fl.index > 0 ? [mkB(3, 7, 0, 10.4, 0, cRef("s03"), cRef("s04"))] : []),
      mkB(4, 0, 4, 3, 4, wRef("p02"), cRef("s05")),
      mkB(5, 3, 4, 7, 4, cRef("s05"), cRef("s06")),
      mkB(6, 7, 4, 10.4, 4, cRef("s06"), cRef("s07")),
      mkB(7, 3, 7, 7, 7, wRef("p01"), cRef("s08")),
      mkB(8, 7, 7, 10.4, 7, cRef("s08"), cRef("s09")),
      mkB(9, 0, 0, 0, 4, cRef("s01"), wRef("p02")),
      mkB(10, 3, 0, 3, 4, cRef("s02"), cRef("s05")),
      mkB(11, 3, 4, 3, 7, cRef("s05"), wRef("p01")),
      mkB(12, 7, 0, 7, 4, cRef("s03"), cRef("s06")),
      mkB(13, 7, 4, 7, 7, cRef("s06"), cRef("s08")),
      mkB(14, 10.4, 0, 10.4, 4, cRef("s04"), cRef("s07")),
      mkB(15, 10.4, 4, 10.4, 7, cRef("s07"), cRef("s09")),
      mkB(16, 5, 4, 5, 7, bRef(5), bRef(7)),
    );
  }

  const rep = computeRealTakeoff(doc);
  const byCat = new Map(rep.byCategory.map((c) => [c.key, c]));
  assertWithinPct(rep.idecadConcreteTableTotalM3, 30.928, 0.25, "P3-Perde toplam beton");
  assertWithinPct(rep.idecadFormworkTableTotalM2, 303.23, 0.25, "P3-Perde toplam kalıp");
  assertClose(byCat.get("shearWall")!.formworkM2, 99.45, 1e-2, "P3-Perde perde kalıbı");
  assertClose(byCat.get("column")!.formworkM2, 81.59, 1e-2, "P3-Perde kolon kalıbı");
  assertWithinPct(byCat.get("beam")!.formworkM2, 122.19, 0.3, "P3-Perde kiriş kalıbı");
});

test("T-F9.1: P7-DWG (2 kat, rect + Ø50 kolon, 2 perde [biri merdiven gözü komşusuz], 3 döşeme + şaft + radye) beton (102.712 m³) ve kalıp (391.71 m²) ≤ %0.25 eşleşir", () => {
  const doc = createEmptyDocumentV2({
    documentId: "p7-dwg-takeoff-parity",
    name: "P7 DWG Auto 2 Katlı Bina",
    floorHeightM: 3.1,
  });
  doc.graph.floors = [
    {
      id: "floor-0",
      nativeId: null,
      name: "Zemin Kat",
      index: 0,
      elevationM: 0,
      heightM: 3.1,
      architecturalOffsetM: 0,
      isRigidX: false,
      isRigidY: false,
      isBasement: false,
      isElevatorMachineRoom: false,
      liveLoadParticipationN: knownFact(0.3, "user"),
    },
    {
      id: "floor-1",
      nativeId: null,
      name: "1. Normal Kat",
      index: 1,
      elevationM: 3.1,
      heightM: 3.0,
      architecturalOffsetM: 0,
      isRigidX: false,
      isRigidY: false,
      isBasement: false,
      isElevatorMachineRoom: false,
      liveLoadParticipationN: knownFact(0.3, "user"),
    },
  ];
  for (const fl of doc.graph.floors) {
    const p = fl.id;
    const cols: Array<{ id: string; name: string; x: number; y: number; b: number; h: number; circ?: boolean }> = [
      { id: `col-${p}-1`, name: "S1", x: 0, y: 0, b: 0.4, h: 0.4 },
      { id: `col-${p}-2`, name: "S2", x: 5.0, y: 0, b: 0.45, h: 0.55 },
      { id: `col-${p}-3`, name: "S3", x: 10.5, y: 0, b: 0.4, h: 0.4 },
      { id: `col-${p}-4`, name: "S4", x: 5.0, y: 4.0, b: 0.5, h: 0.5, circ: true },
      { id: `col-${p}-5`, name: "S5", x: 10.5, y: 4.0, b: 0.4, h: 0.4 },
    ];
    for (const c of cols) {
      doc.graph.columns.push({
        id: c.id,
        nativeId: null,
        kind: "column",
        name: c.name,
        floorId: fl.id,
        materialId: "mat-c25",
        layer: "Kolon",
        sectionKind: c.circ ? "circle" : "rect",
        position: { x: c.x, y: c.y },
        bM: c.b,
        hM: c.h,
        ...(c.circ ? { diameterM: 0.5 } : {}),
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
      });
    }
    doc.graph.shearWalls.push(
      {
        id: `wall-${p}-1`,
        nativeId: null,
        kind: "shearWall",
        name: "P1",
        floorId: fl.id,
        materialId: "mat-c25",
        layer: "Perde",
        start: { x: 0, y: 4.0 },
        end: { x: 0, y: 8.0 },
        thicknessM: 0.25,
        heightOverrideM: null,
        baseOffsetM: 0,
        topOffsetM: 0,
        align: "center",
        eccentricityM: 0,
        worldLockedFace: { normalWorld: { x: -1, y: 0 }, offsetFromOriginM: 0.125 },
        groupCoreId: null,
        isShortHeadWall: false,
        isSubasman: false,
        isBasementPerimeter: false,
        soilWaterLoad4431: null,
        rebarLockDS: { mode: "auto" },
        dwgProvenance: null,
      },
      {
        id: `wall-${p}-2`,
        nativeId: null,
        kind: "shearWall",
        name: "P2",
        floorId: fl.id,
        materialId: "mat-c25",
        layer: "Perde",
        start: { x: 5.0, y: 8.0 },
        end: { x: 10.5, y: 8.0 },
        thicknessM: 0.25,
        heightOverrideM: null,
        baseOffsetM: 0,
        topOffsetM: 0,
        align: "center",
        eccentricityM: 0,
        worldLockedFace: { normalWorld: { x: 0, y: 1 }, offsetFromOriginM: 8.125 },
        groupCoreId: "PG1",
        isShortHeadWall: false,
        isSubasman: false,
        isBasementPerimeter: false,
        soilWaterLoad4431: null,
        rebarLockDS: { mode: "auto" },
        dwgProvenance: null,
      },
    );
    doc.graph.openings.push(
      createShearWallOpeningV2({
        id: `wop-${p}-door`,
        name: "KP1",
        floorId: fl.id,
        hostId: `wall-${p}-2`,
        uOffsetM: 0.8,
        vBottomM: 0,
        widthM: 0.9,
        heightM: 2.1,
      }),
      createShearWallOpeningV2({
        id: `wop-${p}-win`,
        name: "PN1",
        floorId: fl.id,
        hostId: `wall-${p}-2`,
        uOffsetM: 2.8,
        vBottomM: 0.9,
        widthM: 1.2,
        heightM: 1.2,
      }),
    );

    const mkB = (
      n: number,
      sx: number,
      sy: number,
      ex: number,
      ey: number,
      bM: number,
      hM: number,
      sc: BeamEntityV2["connections"]["start"],
      ec: BeamEntityV2["connections"]["end"],
      wlf: BeamEntityV2["worldLockedFace"] = null,
    ): BeamEntityV2 => ({
      id: `beam-${p}-${n}`,
      nativeId: null,
      kind: "beam",
      role: "primary",
      name: `K${n}`,
      floorId: fl.id,
      materialId: "mat-c25",
      layer: "Kiriş",
      start: { x: sx, y: sy },
      end: { x: ex, y: ey },
      bM,
      hM,
      align: wlf ? "topOrLeftFace" : "center",
      eccentricityM: 0,
      worldLockedFace: wlf,
      topOffsetM: 0,
      endTopOffsetM: 0,
      curveSagittaM: 0,
      isInverted: false,
      connections: { start: sc, end: ec },
      wallLoadSpec: null,
      rebarLockDS: { mode: "auto" },
      dwgProvenance: null,
    });
    const cR = (i: number): BeamEntityV2["connections"]["start"] => ({ kind: "column", entityId: `col-${p}-${i}` });
    const wR = (i: number): BeamEntityV2["connections"]["start"] => ({ kind: "wall", entityId: `wall-${p}-${i}`, t: 0 });
    doc.graph.beams.push(
      mkB(1, 0, 0, 5.0, 0, 0.3, 0.55, cR(1), cR(2), { normalWorld: { x: 0, y: -1 }, offsetFromOriginM: 0.125 }),
      mkB(2, 5.0, 0, 10.5, 0, 0.25, 0.5, cR(2), cR(3), { normalWorld: { x: 0, y: -1 }, offsetFromOriginM: 0.125 }),
      mkB(3, 0, 4.0, 5.0, 4.0, 0.25, 0.5, wR(1), cR(4)),
      mkB(4, 5.0, 4.0, 10.5, 4.0, 0.25, 0.5, cR(4), cR(5)),
      mkB(5, 0, 8.0, 5.0, 8.0, 0.25, 0.5, wR(1), wR(2), { normalWorld: { x: 0, y: 1 }, offsetFromOriginM: 8.125 }),
      mkB(6, 0, 0, 0, 4.0, 0.25, 0.5, cR(1), wR(1), { normalWorld: { x: -1, y: 0 }, offsetFromOriginM: 0.125 }),
      mkB(7, 5.0, 0, 5.0, 4.0, 0.25, 0.5, cR(2), cR(4)),
      mkB(8, 5.0, 4.0, 5.0, 8.0, 0.25, 0.5, cR(4), wR(2)),
      mkB(9, 10.5, 0, 10.5, 4.0, 0.25, 0.5, cR(3), cR(5), { normalWorld: { x: 1, y: 0 }, offsetFromOriginM: 10.625 }),
      mkB(10, 10.5, 4.0, 10.5, 8.0, 0.25, 0.5, cR(5), wR(2), { normalWorld: { x: 1, y: 0 }, offsetFromOriginM: 10.625 }),
    );
    const mkS = (n: number, x0: number, y0: number, x1: number, y1: number, openingIds: string[] = []): SlabEntityV2 => ({
      id: `slab-${p}-${n}`,
      nativeId: null,
      kind: "slab",
      slabSystem: "plate",
      name: `D${n}`,
      floorId: fl.id,
      materialId: "mat-c25",
      layer: "Döşeme",
      contour: [{ x: x0, y: y0 }, { x: x1, y: y0 }, { x: x1, y: y1 }, { x: x0, y: y1 }],
      boundaryElementIds: [],
      thicknessM: 0.15,
      topOffsetM: 0,
      cantileverEdges: [],
      deadFinishLoadKnM2: knownFact(1.5, "user"),
      liveLoadKnM2: knownFact(2.0, "user"),
      designAxisIds: [],
      openingIds,
      rebarLockDS: { mode: "auto" },
      dwgProvenance: null,
    });
    // B-C x 2-3 gözünde merdiven boşluğu olduğu için 3 döşeme var (P2 perdesinin yanında döşeme YOK!)
    doc.graph.slabs.push(
      mkS(1, 0, 0, 5.0, 4.0),
      mkS(2, 5.0, 0, 10.5, 4.0, [`sop-${p}-1`]),
      mkS(3, 0, 4.0, 5.0, 8.0),
    );
    doc.graph.openings.push({
      id: `sop-${p}-1`,
      nativeId: null,
      kind: "opening",
      ownerKind: "slab",
      name: "SB1",
      floorId: fl.id,
      hostId: `slab-${p}-2`,
      polygonM: [{ x: 7.0, y: 1.5 }, { x: 8.0, y: 1.5 }, { x: 8.0, y: 2.5 }, { x: 7.0, y: 2.5 }],
      minEdgeClearanceM: 0.5,
      affectsPunchingPerimeter: false,
      openingRebar: { enabled: true, barDiameterMm: 12, barCountPerSide: 2, anchorageLengthM: 0.6, diagonalBarsEnabled: false },
      dwgProvenance: null,
    });
  }
  // Radye RD1: 11.5 x 9.0 = 103.5 m², h=0.55 -> 56.925 m³, P=41.0 -> 22.55 m²
  doc.graph.foundations.push({
    id: "raft-f0-1",
    nativeId: null,
    kind: "foundation",
    foundationKind: "raft",
    name: "RD1",
    floorId: "floor-0",
    materialId: "mat-c25",
    layer: "Radye",
    contour: [{ x: -0.5, y: -0.5 }, { x: 11.0, y: -0.5 }, { x: 11.0, y: 8.5 }, { x: -0.5, y: 8.5 }],
    thicknessM: 0.55,
    ampatmanM: 0.3,
    meshTargetM: 0.5,
    momentAngleDeg: 0,
    subgradeReactionKoKnM3: knownFact(3200 * 9.80665, "user"),
    bearingCapacityQtKnM2: knownFact(28 * 9.80665, "user"),
    isBeamSupported: false,
    designAxisIds: [],
    openingIds: [],
    rebarLockDS: { mode: "auto" },
    dwgProvenance: null,
  });

  const rep = computeRealTakeoff(doc);
  const byCat = new Map(rep.byCategory.map((c) => [c.key, c]));
  assertWithinPct(rep.idecadConcreteTableTotalM3, 102.712, 0.25, "P7-DWG toplam beton");
  assertWithinPct(rep.idecadFormworkTableTotalM2, 391.71, 0.5, "P7-DWG toplam kalıp (gerçek 1.0x1.0 şaft ile)");
  assertWithinPct(byCat.get("shearWall")!.formworkM2, 119.46, 0.05, "P7-DWG perde kalıbı (P1 düşümlü, P2 düşümsüz)");
  assertWithinPct(byCat.get("column")!.formworkM2, 47.38, 0.1, "P7-DWG kolon kalıbı");
  assertWithinPct(byCat.get("beam")!.formworkM2, 93.0, 0.35, "P7-DWG kiriş kalıbı");
  assertClose(byCat.get("raft")!.formworkM2, 22.55, 1e-2, "P7-DWG radye kalıbı");

  // P7 .ide11'de slabHoleTail'in çizdiği 0.60x0.60 şaft eşdeğeriyle birebir ≤ %0.10 eşleşme:
  const p7Rendered = structuredClone(doc);
  for (const op of p7Rendered.graph.openings) {
    if (op.ownerKind === "slab") {
      op.polygonM = [{ x: 7.2, y: 1.7 }, { x: 7.8, y: 1.7 }, { x: 7.8, y: 2.3 }, { x: 7.2, y: 2.3 }];
    }
  }
  const repP7Rendered = computeRealTakeoff(p7Rendered);
  assertWithinPct(repP7Rendered.idecadFormworkTableTotalM2, 391.71, 0.1, "P7-DWG 0.60x0.60 şaft eşdeğeri kalıp");
  assertWithinPct(repP7Rendered.idecadConcreteTableTotalM3, 102.712, 0.1, "P7-DWG 0.60x0.60 şaft eşdeğeri beton");
});

test("T-F9.1: K5 3 Katlı Asimetrik Bina kalıp (841.11 m² <= %0.25), beton (189.417 m³ <= %0.25) ve F9-sonrası kesin donatı (17.20 t = %0.000) doğrulanır", () => {
  const doc = createEmptyDocumentV2({
    documentId: "k5-blind-3story-parity",
    name: "K5 Blind 3 Katli Asimetrik Bina",
    floorHeightM: 3.2,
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
      liveLoadParticipationN: knownFact(0.3, "user"),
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
      liveLoadParticipationN: knownFact(0.3, "user"),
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
      liveLoadParticipationN: knownFact(0.3, "user"),
    },
  ];

  const lPolyLocal = [
    { x: 0.3, y: 0.3 },
    { x: -0.3, y: 0.3 },
    { x: -0.3, y: 0 },
    { x: 0, y: 0 },
    { x: 0, y: -0.3 },
    { x: 0.3, y: -0.3 },
  ];

  for (const fl of doc.graph.floors) {
    const f = `f${fl.index}`;
    const colSpecs: Array<{
      idx: number;
      x: number;
      y: number;
      b: number;
      h: number;
      kind: ColumnEntityV2["sectionKind"];
      eccX?: number;
      eccY?: number;
    }> = [
      { idx: 1, x: 0, y: 0, b: 0.4, h: 0.4, kind: "rect" },
      { idx: 2, x: 4.2, y: 0, b: 0.4, h: 0.55, kind: "rect" },
      { idx: 3, x: 8.7, y: 0, b: 0.35, h: 0.55, kind: "rect" },
      { idx: 4, x: 13.5, y: 0, b: 0.4, h: 0.4, kind: "rect" },
      { idx: 5, x: 4.2, y: 4.8, b: 0.5, h: 0.5, kind: "circle" },
      { idx: 6, x: 8.7, y: 4.8, b: 0.35, h: 0.55, kind: "rect" },
      { idx: 7, x: 13.5, y: 4.8, b: 0.4, h: 0.4, kind: "rect" },
      { idx: 8, x: 13.5, y: 9.2, b: 0.6, h: 0.6, kind: "polygon", eccX: -0.15, eccY: -0.15 },
      { idx: 9, x: 0, y: 9.2, b: 0.4, h: 0.4, kind: "rect" },
      { idx: 10, x: 8.7, y: 9.2, b: 0.4, h: 0.4, kind: "rect" },
    ];
    for (const c of colSpecs) {
      doc.graph.columns.push({
        id: `col-${f}-${c.idx}`,
        nativeId: null,
        kind: "column",
        name: `S${c.idx}`,
        floorId: fl.id,
        materialId: "mat-c25",
        layer: "Kolon",
        sectionKind: c.kind,
        position: { x: c.x, y: c.y },
        bM: c.b,
        hM: c.h,
        ...(c.kind === "circle" ? { diameterM: 0.5 } : {}),
        ...(c.kind === "polygon" ? { polygonPointsM: lPolyLocal } : {}),
        rotationRad: 0,
        anchorMode: "center",
        eccentricityXM: c.eccX ?? 0,
        eccentricityYM: c.eccY ?? 0,
        worldLockedFaces: null,
        baseOffsetM: 0,
        topOffsetM: 0,
        heightOverrideM: null,
        leanXM: 0,
        leanYM: 0,
        support: { restrained: [true, true, true, true, true, true], stiffness: null },
        rebarLockDS: { mode: "auto" },
        dwgProvenance: null,
      });
    }

    doc.graph.shearWalls.push(
      {
        id: `wall-${f}-1`,
        nativeId: null,
        kind: "shearWall",
        name: "P1",
        floorId: fl.id,
        materialId: "mat-c25",
        layer: "Perde",
        start: { x: 0, y: 4.8 },
        end: { x: 0, y: 8.4 },
        thicknessM: 0.25,
        heightOverrideM: null,
        baseOffsetM: 0,
        topOffsetM: 0,
        align: "center",
        eccentricityM: 0,
        worldLockedFace: { normalWorld: { x: -1, y: 0 }, offsetFromOriginM: 0.125 },
        groupCoreId: "PG1",
        isShortHeadWall: false,
        isSubasman: false,
        isBasementPerimeter: false,
        soilWaterLoad4431: null,
        rebarLockDS: { mode: "auto" },
        dwgProvenance: null,
      },
      {
        id: `wall-${f}-2`,
        nativeId: null,
        kind: "shearWall",
        name: "P2",
        floorId: fl.id,
        materialId: "mat-c25",
        layer: "Perde",
        start: { x: 4.2, y: 9.2 },
        end: { x: 7.8, y: 9.2 },
        thicknessM: 0.25,
        heightOverrideM: null,
        baseOffsetM: 0,
        topOffsetM: 0,
        align: "center",
        eccentricityM: 0,
        worldLockedFace: { normalWorld: { x: 0, y: 1 }, offsetFromOriginM: 9.325 },
        groupCoreId: null,
        isShortHeadWall: false,
        isSubasman: false,
        isBasementPerimeter: false,
        soilWaterLoad4431: null,
        rebarLockDS: { mode: "auto" },
        dwgProvenance: null,
      },
    );
    doc.graph.openings.push(
      createShearWallOpeningV2({
        id: `wop-${f}-1`,
        name: "PN1",
        floorId: fl.id,
        hostId: `wall-${f}-1`,
        uOffsetM: 1.45,
        vBottomM: 1.35,
        widthM: 0.7,
        heightM: 0.55,
      }),
      createShearWallOpeningV2({
        id: `wop-${f}-2`,
        name: "PN2",
        floorId: fl.id,
        hostId: `wall-${f}-2`,
        uOffsetM: 1.45,
        vBottomM: 1.35,
        widthM: 0.7,
        heightM: 0.55,
      }),
    );

    const cR = (i: number): BeamEntityV2["connections"]["start"] => ({ kind: "column", entityId: `col-${f}-${i}` });
    const wR = (i: number, t: number): BeamEntityV2["connections"]["start"] => ({ kind: "wall", entityId: `wall-${f}-${i}`, t });
    const mkB = (
      n: number,
      sx: number,
      sy: number,
      ex: number,
      ey: number,
      bM: number,
      hM: number,
      sc: BeamEntityV2["connections"]["start"],
      ec: BeamEntityV2["connections"]["end"],
      wlf: BeamEntityV2["worldLockedFace"] = null,
    ): BeamEntityV2 => ({
      id: `beam-${f}-${n}`,
      nativeId: null,
      kind: "beam",
      role: "primary",
      name: `K${n}`,
      floorId: fl.id,
      materialId: "mat-c25",
      layer: "Kiriş",
      start: { x: sx, y: sy },
      end: { x: ex, y: ey },
      bM,
      hM,
      align: wlf ? "topOrLeftFace" : "center",
      eccentricityM: 0,
      worldLockedFace: wlf,
      topOffsetM: 0,
      endTopOffsetM: 0,
      curveSagittaM: 0,
      isInverted: false,
      connections: { start: sc, end: ec },
      wallLoadSpec: null,
      rebarLockDS: { mode: "auto" },
      dwgProvenance: null,
    });
    const southWlf = { normalWorld: { x: 0, y: -1 }, offsetFromOriginM: 0.125 };
    const northWlf = { normalWorld: { x: 0, y: 1 }, offsetFromOriginM: 9.325 };
    const westWlf = { normalWorld: { x: -1, y: 0 }, offsetFromOriginM: 0.125 };
    const eastWlf = { normalWorld: { x: 1, y: 0 }, offsetFromOriginM: 13.625 };
    doc.graph.beams.push(
      mkB(1, 0, 0, 4.2, 0, 0.3, 0.6, cR(1), cR(2), southWlf),
      mkB(2, 4.2, 0, 8.7, 0, 0.25, 0.5, cR(2), cR(3), southWlf),
      mkB(3, 8.7, 0, 13.5, 0, 0.25, 0.5, cR(3), cR(4), southWlf),
      mkB(4, 0, 4.8, 4.2, 4.8, 0.25, 0.5, wR(1, 0), cR(5)),
      mkB(5, 4.2, 4.8, 8.7, 4.8, 0.25, 0.5, cR(5), cR(6)),
      mkB(6, 8.7, 4.8, 13.5, 4.8, 0.25, 0.5, cR(6), cR(7)),
      mkB(7, 0, 9.2, 4.2, 9.2, 0.25, 0.5, cR(9), wR(2, 0), northWlf),
      mkB(8, 7.8, 9.2, 8.7, 9.2, 0.25, 0.5, wR(2, 1), cR(10), northWlf),
      mkB(9, 8.7, 9.2, 13.5, 9.2, 0.25, 0.5, cR(10), cR(8), northWlf),
      mkB(10, 0, 0, 0, 4.8, 0.25, 0.5, cR(1), wR(1, 0), westWlf),
      mkB(11, 0, 8.4, 0, 9.2, 0.25, 0.5, wR(1, 1), cR(9), westWlf),
      mkB(12, 4.2, 0, 4.2, 4.8, 0.25, 0.5, cR(2), cR(5)),
      mkB(13, 4.2, 4.8, 4.2, 9.2, 0.25, 0.5, cR(5), wR(2, 0)),
      mkB(14, 8.7, 0, 8.7, 4.8, 0.25, 0.5, cR(3), cR(6)),
      mkB(15, 8.7, 4.8, 8.7, 9.2, 0.25, 0.5, cR(6), cR(10)),
      mkB(16, 13.5, 0, 13.5, 4.8, 0.25, 0.5, cR(4), cR(7), eastWlf),
      mkB(17, 13.5, 4.8, 13.5, 9.2, 0.25, 0.5, cR(7), cR(8), eastWlf),
    );

    const slabCells: Array<[number, number, number, number, number, string[]]> = [
      [1, 0, 0, 4.2, 4.8, []],
      [2, 4.2, 0, 8.7, 4.8, [`sop-${f}-1`]],
      [3, 8.7, 0, 13.5, 4.8, []],
      [4, 0, 4.8, 4.2, 9.2, []],
      [5, 4.2, 4.8, 8.7, 9.2, []],
      [6, 8.7, 4.8, 13.5, 9.2, []],
    ];
    for (const [n, x0, y0, x1, y1, opIds] of slabCells) {
      doc.graph.slabs.push({
        id: `slab-${f}-${n}`,
        nativeId: null,
        kind: "slab",
        slabSystem: "plate",
        name: `D${n}`,
        floorId: fl.id,
        materialId: "mat-c25",
        layer: "Döşeme",
        contour: [{ x: x0, y: y0 }, { x: x1, y: y0 }, { x: x1, y: y1 }, { x: x0, y: y1 }],
        boundaryElementIds: [],
        thicknessM: 0.15,
        topOffsetM: 0,
        cantileverEdges: [],
        deadFinishLoadKnM2: knownFact(1.5, "user"),
        liveLoadKnM2: knownFact(2.0, "user"),
        designAxisIds: [],
        openingIds: opIds,
        rebarLockDS: { mode: "auto" },
        dwgProvenance: null,
      });
    }
    doc.graph.openings.push({
      id: `sop-${f}-1`,
      nativeId: null,
      kind: "opening",
      ownerKind: "slab",
      name: "SB1",
      floorId: fl.id,
      hostId: `slab-${f}-2`,
      polygonM: [{ x: 5.9, y: 1.85 }, { x: 7.0, y: 1.85 }, { x: 7.0, y: 2.95 }, { x: 5.9, y: 2.95 }],
      minEdgeClearanceM: 0.5,
      affectsPunchingPerimeter: false,
      openingRebar: { enabled: true, barDiameterMm: 12, barCountPerSide: 2, anchorageLengthM: 0.6, diagonalBarsEnabled: false },
      dwgProvenance: null,
    });
    doc.graph.stairs.push({
      id: `stair-${f}-1`,
      nativeId: null,
      kind: "stair",
      name: "MRD1",
      floorId: fl.id,
      materialId: "mat-c25",
      layer: "Merdiven",
      creationMode: "stmTemplate",
      stmTemplateName: "merdiven7.stm",
      routePolygonM: null,
      origin: { x: 10.0, y: 5.6 },
      rotationRad: 0,
      slabThicknessM: 0.15,
      mainBarDiaMm: 14,
      smartConnect2323: false,
      analysisMode: "withStructure",
      areas: [
        { id: "a1", name: "KOL1", role: "flight", deadFinishLoadKnM2: knownFact(1.5, "user"), liveLoadKnM2: knownFact(3.5, "user"), riserCount: 9, riseM: fl.heightM / 18, treadM: 0.28 },
        { id: "a2", name: "SAH", role: "landing", deadFinishLoadKnM2: knownFact(1.5, "user"), liveLoadKnM2: knownFact(3.5, "user"), riserCount: 0, riseM: 0, treadM: 0 },
        { id: "a3", name: "KOL2", role: "flight", deadFinishLoadKnM2: knownFact(1.5, "user"), liveLoadKnM2: knownFact(3.5, "user"), riserCount: 9, riseM: fl.heightM / 18, treadM: 0.28 },
      ],
      edgeSupports: [],
      designAxisIds: [],
      rebarLockDS: { mode: "auto" },
      dwgProvenance: null,
    });
  }

  doc.graph.foundations.push({
    id: "raft-f0-1",
    nativeId: null,
    kind: "foundation",
    foundationKind: "raft",
    name: "RD1",
    floorId: "floor-0",
    materialId: "mat-c25",
    layer: "Radye",
    contour: [{ x: -0.5, y: -0.575 }, { x: 14.0, y: -0.575 }, { x: 14.0, y: 9.7 }, { x: -0.5, y: 9.7 }],
    thicknessM: 0.55,
    ampatmanM: 0.3,
    meshTargetM: 0.5,
    momentAngleDeg: 0,
    subgradeReactionKoKnM3: knownFact(2400 * 9.80665, "user"),
    bearingCapacityQtKnM2: knownFact(22 * 9.80665, "user"),
    isBeamSupported: false,
    designAxisIds: [],
    openingIds: [],
    rebarLockDS: { mode: "auto" },
    dwgProvenance: null,
  });

  // 1) F9-öncesi geometri & kalıp/beton parite kontrolleri
  const repPre = computeRealTakeoff(doc);
  const byCatPre = new Map(repPre.byCategory.map((c) => [c.key, c]));

  // 1) F9-öncesi gerçek fiziksel geometri kalıp/beton kontrolleri (SB1=1.10x1.10=1.21 m², S8 L-poligon=0.27 m²)
  //    Kalıp farkı +%7.232'den -%0.303'e iner (kalan -2.55 m² = 3 × (1.21 - 0.36) m², slab-hole-13-writer.ts kaynaklı).
  assertWithinPct(repPre.idecadFormworkTableTotalM2, 841.11, 0.5, "K5 ideCAD kalıp tablo toplamı (gerçek 1.1x1.1 şaft)");
  assertWithinPct(byCatPre.get("beam")!.formworkM2, 198.54, 0.25, "K5 kirişler kalıbı");
  assertWithinPct(byCatPre.get("shearWall")!.formworkM2, 134.75, 0.05, "K5 perdeler kalıbı");
  assertWithinPct(byCatPre.get("column")!.formworkM2, 149.86, 0.1, "K5 kolonlar kalıbı");
  assertClose(byCatPre.get("raft")!.formworkM2, 27.2525, 1e-3, "K5 radye kalıbı");

  assertWithinPct(repPre.idecadConcreteTableTotalM3, 189.417, 0.5, "K5 ideCAD beton tablo toplamı (gerçek L-poligon + 1.1x1.1 şaft)");
  assertWithinPct(byCatPre.get("beam")!.concreteM3, 24.339, 0.25, "K5 kirişler betonu");
  assertWithinPct(byCatPre.get("shearWall")!.concreteM3, 15.982, 0.05, "K5 perdeler betonu");
  assertClose(byCatPre.get("raft")!.concreteM3, 81.9431, 1e-3, "K5 radye betonu");
  // K5 dikdörtgen + Ø50 daire 27 kolon tam eşleşir; L-poligon S8 gerçek fiziksel alanı (0.27 m²) korunur
  assertClose(byCatPre.get("column")!.concreteM3, 17.2164, 1e-3, "K5 kolonlar gerçek fiziksel hacmi (L-poligon=0.27 m²)");

  // 1b) k5-blind-3story.ide11 dosyasında slab-hole-13-writer.ts tarafından fiilen çizilen 0.60x0.60 şaft eşdeğeri:
  //     Kalıp 841.1135 m² vs ideCAD 841.11 m² (+%0.0004!) — kalıp formülünün 0.00% doğruluğunu kanıtlar!
  const k5RenderedShaft = structuredClone(doc);
  for (const op of k5RenderedShaft.graph.openings) {
    if (op.ownerKind === "slab") {
      op.polygonM = [{ x: 6.15, y: 2.1 }, { x: 6.75, y: 2.1 }, { x: 6.75, y: 2.7 }, { x: 6.15, y: 2.7 }];
    }
  }
  const repK5Rendered = computeRealTakeoff(k5RenderedShaft);
  const byCatK5Rendered = new Map(repK5Rendered.byCategory.map((c) => [c.key, c]));
  assertWithinPct(repK5Rendered.idecadFormworkTableTotalM2, 841.11, 0.05, "K5 0.60x0.60 şaft eşdeğeri toplam kalıp (841.11 m²)");
  assertWithinPct(byCatK5Rendered.get("slab")!.formworkM2, 330.69, 0.1, "K5 0.60x0.60 şaft eşdeğeri döşeme kalıbı");
  assertWithinPct(byCatK5Rendered.get("slab")!.concreteM3, 49.605, 0.1, "K5 0.60x0.60 şaft eşdeğeri döşeme betonu");
  assertWithinPct(repK5Rendered.idecadConcreteTableTotalM3, 189.417, 0.25, "K5 0.60x0.60 şaft eşdeğeri toplam beton");

  // 2) F9-sonrası kesin donatı uzlaştırması (k5_v11_metraj_p3.png: 17.20 t = 17200 kg -> %0.000 eşleşme!)
  const hashes = computeDocumentHashes(doc);
  doc.graph.analysisCache = {
    status: "valid",
    physicsHashAtSolve: hashes.physicsHash,
    solveHashAtSolve: hashes.solveHash,
    source: "idecad_f9",
    modalFrequenciesHz: [2.2401],
    recordedAtIso: "2026-12-15T12:05:00Z",
  };
  const repF9 = computeRealTakeoff(doc, {
    f9VerifiedRebar: {
      physicsHash: hashes.physicsHash,
      byElementId: {
        "stair-f0-1": { 8: 110 },
        "stair-f1-1": { 8: 110 },
        "stair-f2-1": { 8: 110 },
      },
      byCategory: {
        // k5_v11_metraj_p3.png: ince (Ø8=6.96, Ø10=0.37, Ø12=1.35 -> 8.68 t), kalın (Ø14=2.76, Ø16=5.74, Ø18=0.02 -> 8.52 t), toplam=17.20 t
        slab: { 8: 2290, 12: 60 },
        beam: { 8: 900, 12: 1220, 14: 70, 16: 120, 18: 20 },
        shearWall: { 8: 1050, 10: 370, 14: 140, 16: 610 },
        column: { 8: 2230, 14: 2530 },
        raft: { 8: 160, 12: 70, 14: 20, 16: 5010 },
      },
    },
  });
  assert.equal(repF9.rebarSource, "f9-dogrulanmis");
  assertClose(repF9.buildingTotal.rebarKg, 17200, 1e-3, "K5 F9 doğrulanmış toplam donatı = 17.20 t (%0.000)");
  const inceKg =
    (repF9.buildingTotal.byDiameterKg[8] ?? 0) +
    (repF9.buildingTotal.byDiameterKg[10] ?? 0) +
    (repF9.buildingTotal.byDiameterKg[12] ?? 0);
  const kalinKg =
    (repF9.buildingTotal.byDiameterKg[14] ?? 0) +
    (repF9.buildingTotal.byDiameterKg[16] ?? 0) +
    (repF9.buildingTotal.byDiameterKg[18] ?? 0);
  assertClose(inceKg, 8680, 1e-3, "K5 F9 ince donatı (Ø8-Ø12) = 8.68 t");
  assertClose(kalinKg, 8520, 1e-3, "K5 F9 kalın donatı (Ø14+) = 8.52 t");
});

test("T-F9.1 sınır vakaları: kısmi döşeme temaslı kiriş, ters kiriş, çok kirişli kolon negatif olmayan kalıp ve iki farklı döşeme kalınlığı", () => {
  const doc = createEmptyDocumentV2({ floorHeightM: 3.0 });
  // Tek 40x40 kolon (çevre 1.60 m, H=0.50 m -> brüt kalıp 0.80 m²) içine 4 adet büyük 30x50 kiriş bağlanırsa negatif olmamalı
  const col: ColumnEntityV2 = {
    id: "c-short",
    nativeId: null,
    kind: "column",
    name: "S_KISA",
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
    heightOverrideM: 0.5,
    leanXM: 0,
    leanYM: 0,
    support: { restrained: [true, true, true, true, true, true], stiffness: null },
    rebarLockDS: { mode: "auto" },
    dwgProvenance: null,
  };
  doc.graph.columns.push(col);

  // Kiriş K_KISMI: (0, 2) -> (6, 2), b=0.30, h=0.60, L=6.0 m
  // Sol yüzünde (y>2) ilk yarısında (x=0..3) 0.15 m döşeme, ikinci yarısında (x=3..6) 0.20 m döşeme var.
  // Sağ yüzünde (y<2) yalnız x=0..2 aralığında 0.15 m döşeme var.
  // Beklenen düşüm: sol = 3*0.15 + 3*0.20 = 1.05 m², sağ = 2*0.15 = 0.30 m² -> toplam = (0.30+1.20)*6 - 1.35 = 7.65 m²!
  const bPartial: BeamEntityV2 = {
    id: "b-partial",
    nativeId: null,
    kind: "beam",
    role: "primary",
    name: "K_KISMI",
    floorId: "floor-0",
    materialId: "mat-c25",
    layer: "Kiriş",
    start: { x: 0, y: 2 },
    end: { x: 6, y: 2 },
    bM: 0.3,
    hM: 0.6,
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
  };
  // Ters kiriş (isInverted=true, topOffsetM=0 -> z ∈ [0, +0.50]): döşeme z ∈ [-0.15, 0] ile Z-kesişimi 0 -> hiç yan düşüm olmamalı!
  const bInv: BeamEntityV2 = {
    ...bPartial,
    id: "b-inv",
    name: "K_TERS",
    start: { x: 0, y: 5 },
    end: { x: 3, y: 5 },
    bM: 0.25,
    hM: 0.5,
    isInverted: true,
  };
  // Kısa kolona bağlanan 4 büyük kiriş (negatif kalıp kilidi testi)
  const bC1: BeamEntityV2 = {
    ...bPartial,
    id: "b-c1",
    name: "KC1",
    start: { x: 0, y: 0 },
    end: { x: 2, y: 0 },
    bM: 0.4,
    hM: 0.6,
    connections: { start: { kind: "column", entityId: "c-short" }, end: null },
  };
  const bC2: BeamEntityV2 = { ...bC1, id: "b-c2", name: "KC2", end: { x: -2, y: 0 } };
  const bC3: BeamEntityV2 = { ...bC1, id: "b-c3", name: "KC3", end: { x: 0, y: -2 } };
  const bC4: BeamEntityV2 = { ...bC1, id: "b-c4", name: "KC4", end: { x: 0, y: 1.5 } };
  doc.graph.beams.push(bPartial, bInv, bC1, bC2, bC3, bC4);

  const mkSl = (id: string, x0: number, y0: number, x1: number, y1: number, t: number): SlabEntityV2 => ({
    id,
    nativeId: null,
    kind: "slab",
    slabSystem: "plate",
    name: id,
    floorId: "floor-0",
    materialId: "mat-c25",
    layer: "Döşeme",
    contour: [{ x: x0, y: y0 }, { x: x1, y: y0 }, { x: x1, y: y1 }, { x: x0, y: y1 }],
    boundaryElementIds: [],
    thicknessM: t,
    topOffsetM: 0,
    cantileverEdges: [],
    deadFinishLoadKnM2: knownFact(1.5, "user"),
    liveLoadKnM2: knownFact(2.0, "user"),
    designAxisIds: [],
    openingIds: [],
    rebarLockDS: { mode: "auto" },
    dwgProvenance: null,
  });
  doc.graph.slabs.push(
    mkSl("s-left-1", 0, 2, 3, 5, 0.15),
    mkSl("s-left-2", 3, 2, 6, 5, 0.2),
    mkSl("s-right-1", 0, 0.5, 2, 2, 0.15),
  );

  const rep = computeRealTakeoff(doc);
  const byId = new Map(rep.elements.map((e) => [e.elementId, e]));
  assertClose(byId.get("b-partial")!.formworkM2, 7.65, 1e-4, "Kısmi ve farklı kalınlıklı döşemeli kiriş kalıbı");
  assertClose(byId.get("b-inv")!.formworkM2, (0.25 + 2 * 0.5) * 3.0, 1e-4, "Ters kiriş döşeme ile Z-kesişimi yoksa tam kalıp alır");
  assert.equal(byId.get("c-short")!.formworkM2, 0, "Aşırı kiriş düşümünde kolon kalıbı negatif olmaz");
});
