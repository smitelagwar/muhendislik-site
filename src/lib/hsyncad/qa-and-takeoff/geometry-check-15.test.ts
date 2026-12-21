import assert from "node:assert/strict";
import test from "node:test";

import {
  createEmptyDocumentV2,
  createShearWallOpeningV2,
  knownFact,
  type BeamEntityV2,
  type ColumnEntityV2,
  type DesignAxisEntityV2,
  type FloorV2,
  type HorizontalOpeningEntityV2,
  type HsyncadDocumentV2,
  type RaftFoundationV2,
  type ShearWallEntityV2,
  type SlabEntityV2,
} from "../document-v2";
import {
  GEOMETRY_CHECK_15_CATALOG,
  runGeometryCheck15,
} from "./geometry-check-15";

function makeCleanTwoStoryDoc(): HsyncadDocumentV2 {
  const doc = createEmptyDocumentV2({
    documentId: "doc-gk15-clean",
    name: "Temiz 2 Katlı Test Binası",
    floorHeightM: 3.0,
  });

  const floor1: FloorV2 = {
    id: "floor-1",
    nativeId: null,
    name: "1. Normal Kat",
    index: 1,
    elevationM: 3.0,
    heightM: 3.0,
    architecturalOffsetM: 0,
    isRigidX: false,
    isRigidY: false,
    isBasement: false,
    isElevatorMachineRoom: false,
    liveLoadParticipationN: knownFact(0.3, "document"),
  };
  doc.graph.floors.push(floor1);

  const makeCol = (id: string, name: string, floorId: string, x: number, y: number): ColumnEntityV2 => ({
    id,
    nativeId: null,
    kind: "column",
    name,
    floorId,
    materialId: "mat-c25",
    layer: "Kolon",
    sectionKind: "rect",
    position: { x, y },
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
      restrained: floorId === "floor-0" ? [true, true, true, true, true, true] : [false, false, false, false, false, false],
      stiffness: null,
    },
    rebarLockDS: { mode: "auto" },
    dwgProvenance: null,
  });

  const makeBeam = (
    id: string,
    name: string,
    floorId: string,
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    startId: string,
    endId: string,
  ): BeamEntityV2 => ({
    id,
    nativeId: null,
    kind: "beam",
    role: "primary",
    name,
    floorId,
    materialId: "mat-c25",
    layer: "Kiriş",
    start: { x: x1, y: y1 },
    end: { x: x2, y: y2 },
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
      start: { kind: "column", entityId: startId },
      end: { kind: "column", entityId: endId },
    },
    wallLoadSpec: null,
    rebarLockDS: { mode: "auto" },
    dwgProvenance: null,
  });

  for (const floorId of ["floor-0", "floor-1"]) {
    const tag = floorId === "floor-0" ? "0" : "1";
    doc.graph.columns.push(
      makeCol(`col-${tag}-1`, `S${tag}01`, floorId, 0, 0),
      makeCol(`col-${tag}-2`, `S${tag}02`, floorId, 5, 0),
      makeCol(`col-${tag}-3`, `S${tag}03`, floorId, 5, 4),
      makeCol(`col-${tag}-4`, `S${tag}04`, floorId, 0, 4),
    );
    doc.graph.beams.push(
      makeBeam(`beam-${tag}-1`, `K${tag}01`, floorId, 0, 0, 5, 0, `col-${tag}-1`, `col-${tag}-2`),
      makeBeam(`beam-${tag}-2`, `K${tag}02`, floorId, 5, 0, 5, 4, `col-${tag}-2`, `col-${tag}-3`),
      makeBeam(`beam-${tag}-3`, `K${tag}03`, floorId, 5, 4, 0, 4, `col-${tag}-3`, `col-${tag}-4`),
      makeBeam(`beam-${tag}-4`, `K${tag}04`, floorId, 0, 4, 0, 0, `col-${tag}-4`, `col-${tag}-1`),
    );

    const slab: SlabEntityV2 = {
      id: `slab-${tag}-1`,
      nativeId: null,
      kind: "slab",
      slabSystem: "plate",
      name: `D${tag}01`,
      floorId,
      materialId: "mat-c25",
      layer: "Döşeme",
      contour: [
        { x: 0, y: 0 },
        { x: 5, y: 0 },
        { x: 5, y: 4 },
        { x: 0, y: 4 },
      ],
      boundaryElementIds: [`beam-${tag}-1`, `beam-${tag}-2`, `beam-${tag}-3`, `beam-${tag}-4`],
      thicknessM: 0.14,
      topOffsetM: 0,
      cantileverEdges: [],
      deadFinishLoadKnM2: knownFact(1.5, "user"),
      liveLoadKnM2: knownFact(2.0, "user"),
      designAxisIds: [`da-${tag}-x`, `da-${tag}-y`],
      openingIds: [],
      rebarLockDS: { mode: "auto" },
      dwgProvenance: null,
    };
    const daX: DesignAxisEntityV2 = {
      id: `da-${tag}-x`,
      nativeId: null,
      kind: "designAxis",
      ownerKind: "slab",
      hostId: slab.id,
      floorId,
      name: `HA-${tag}X`,
      direction: "x",
      axisIndex: 1,
      pointsM: [{ x: 0.2, y: 2 }, { x: 4.8, y: 2 }],
      rebarMode: "topAndBottom",
      dwgProvenance: null,
    };
    const daY: DesignAxisEntityV2 = {
      id: `da-${tag}-y`,
      nativeId: null,
      kind: "designAxis",
      ownerKind: "slab",
      hostId: slab.id,
      floorId,
      name: `HA-${tag}Y`,
      direction: "y",
      axisIndex: 2,
      pointsM: [{ x: 2.5, y: 0.2 }, { x: 2.5, y: 3.8 }],
      rebarMode: "topAndBottom",
      dwgProvenance: null,
    };
    doc.graph.slabs.push(slab);
    doc.graph.designAxes.push(daX, daY);
  }

  return doc;
}

test("Katalog tam 15 gerçek ideCAD Geometri Kontrolü maddesini içerir ve temiz modelde 0 hata/uyarı verir", () => {
  assert.equal(GEOMETRY_CHECK_15_CATALOG.length, 15);
  assert.deepEqual(
    GEOMETRY_CHECK_15_CATALOG.map((r) => r.checkIndex),
    [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15],
  );
  assert.equal(GEOMETRY_CHECK_15_CATALOG[0]!.idecadLabel, "Kısa objeler");
  assert.equal(GEOMETRY_CHECK_15_CATALOG[14]!.idecadLabel, "Hatalı kapı/pencereler");

  const doc = makeCleanTwoStoryDoc();
  const report = runGeometryCheck15(doc);
  assert.equal(report.checkedRules, 15);
  assert.equal(report.passed, true);
  assert.equal(report.errorCount, 0);
  assert.equal(report.warningCount, 0);
  assert.equal(report.items.length, 0);
});

test("GK-1 (Kısa objeler) & GK-2 (Üst üste olan objeler) ihlallerini yakalar", () => {
  const doc = makeCleanTwoStoryDoc();
  // GK-1: 3 cm uzunluğunda çok kısa kiriş
  doc.graph.beams.push({
    ...doc.graph.beams[0]!,
    id: "beam-short",
    name: "K_KISA",
    start: { x: 2, y: 2 },
    end: { x: 2.03, y: 2 },
  });
  // GK-2: Üst üste çakışan kolon ve eşdoğrusal üst üste kiriş
  doc.graph.columns.push({
    ...doc.graph.columns[0]!,
    id: "col-overlap",
    name: "S_CAKISIK",
    position: { x: 0.005, y: 0 },
  });
  doc.graph.beams.push({
    ...doc.graph.beams[0]!,
    id: "beam-overlap",
    name: "K_CAKISIK",
    start: { x: 0, y: 0 },
    end: { x: 4.5, y: 0 },
  });

  const report = runGeometryCheck15(doc);
  assert.equal(report.passed, false);
  const gk1 = report.items.filter((i) => i.checkIndex === 1);
  const gk2 = report.items.filter((i) => i.checkIndex === 2);
  assert.ok(gk1.some((i) => i.elementIds.includes("beam-short")));
  assert.ok(gk2.some((i) => i.elementIds.includes("col-overlap")));
  assert.ok(gk2.some((i) => i.elementIds.includes("beam-overlap")));
});

test("GK-3 (Kolon/kiriş-perde kesişimleri) & GK-4 (Düşey süreklilik) ihlallerini yakalar", () => {
  const doc = makeCleanTwoStoryDoc();
  // GK-3: Kiriş ucu bağlı olduğu kolondan 0.60 m uzakta kopuk
  doc.graph.beams[0]!.start = { x: 0.6, y: 0 };
  // GK-4: Üst katta altta mesnedi/kolonu olmayan süreksiz kolon
  doc.graph.columns.push({
    ...doc.graph.columns[0]!,
    id: "col-floating-f1",
    name: "S199",
    floorId: "floor-1",
    position: { x: 2.5, y: 2.0 },
  });

  const report = runGeometryCheck15(doc);
  assert.ok(report.items.some((i) => i.checkIndex === 3 && i.elementIds.includes("beam-0-1")));
  assert.ok(report.items.some((i) => i.checkIndex === 4 && i.elementIds.includes("col-floating-f1")));
});

test("GK-5 (Aynı isimli objeler) & GK-6 (Hesap aksı eksik döşeme/radye) yakalanır", () => {
  const doc = makeCleanTwoStoryDoc();
  // GK-5: Aynı katta aynı isim
  doc.graph.columns[1]!.name = doc.graph.columns[0]!.name;
  // GK-6: Döşeme hesap akslarından birini sil (yalnız X kalsın) ve ikinci döşemenin tümünü boşalt
  doc.graph.designAxes = doc.graph.designAxes.filter((d) => d.id !== "da-0-y" && d.hostId !== "slab-1-1");
  doc.graph.slabs[0]!.designAxisIds = ["da-0-x"];
  doc.graph.slabs[1]!.designAxisIds = [];

  const report = runGeometryCheck15(doc);
  assert.ok(report.items.some((i) => i.checkIndex === 5 && i.elementIds.includes("col-0-2")));
  assert.ok(report.items.some((i) => i.checkIndex === 6 && i.elementIds.includes("slab-0-1")));
  assert.ok(report.items.some((i) => i.checkIndex === 6 && i.elementIds.includes("slab-1-1")));
});

test("GK-7 (Döşeme kotları ve açık/dejenere kontur) & GK-8 (Mesnetsiz kiriş / boşta saplama) yakalanır", () => {
  const doc = makeCleanTwoStoryDoc();
  // GK-7: Kapalı alan oluşturmayan (2 noktalı) döşeme + aşırı kot farkı
  doc.graph.slabs[0]!.topOffsetM = -0.6;
  doc.graph.slabs.push({
    ...doc.graph.slabs[0]!,
    id: "slab-open-contour",
    name: "D_ACIK",
    contour: [{ x: 0, y: 0 }, { x: 5, y: 0 }],
    topOffsetM: 0,
  });
  // GK-8: İki ucu boşta kiriş ve tek ucu boşta saplama kiriş
  doc.graph.beams.push({
    ...doc.graph.beams[0]!,
    id: "beam-free",
    name: "K_BOSTA",
    start: { x: 1, y: 2 },
    end: { x: 4, y: 2 },
    connections: { start: null, end: null },
  });
  doc.graph.beams.push({
    ...doc.graph.beams[0]!,
    id: "beam-sec-dangling",
    role: "secondary",
    name: "K_SAPLAMA_BOSTA",
    start: { x: 2.5, y: 0 },
    end: { x: 2.5, y: 2.5 },
    connections: { start: { kind: "beam", entityId: "beam-0-1" }, end: null },
  });

  const report = runGeometryCheck15(doc);
  assert.ok(report.items.some((i) => i.checkIndex === 7 && i.elementIds.includes("slab-0-1")));
  assert.ok(report.items.some((i) => i.checkIndex === 7 && i.elementIds.includes("slab-open-contour")));
  assert.ok(report.items.some((i) => i.checkIndex === 8 && i.elementIds.includes("beam-free")));
  assert.ok(report.items.some((i) => i.checkIndex === 8 && i.elementIds.includes("beam-sec-dangling")));
});

test("GK-9 (Eğimli döşeme), GK-10 (Kaset/nervür döşeme) & GK-11 (Kullanıcı tanımlı statik özellik) yakalanır", () => {
  const doc = makeCleanTwoStoryDoc();
  // GK-9: Sınır kirişi eğimli ama döşeme kotu uyumsuz
  doc.graph.beams[0]!.topOffsetM = 0;
  doc.graph.beams[0]!.endTopOffsetM = 0.8;
  // GK-10: Nervür döşeme çok ince (<25 cm)
  doc.graph.slabs[1]!.slabSystem = "ribbed";
  doc.graph.slabs[1]!.thicknessM = 0.16;
  // GK-11: Ters kiriş + DS kilitli kolon
  doc.graph.beams[1]!.isInverted = true;
  doc.graph.columns[0]!.rebarLockDS = { mode: "locked", lockedAtRevision: 0 };

  const report = runGeometryCheck15(doc);
  assert.ok(report.items.some((i) => i.checkIndex === 9 && i.elementIds.includes("slab-0-1")));
  assert.ok(report.items.some((i) => i.checkIndex === 10 && i.elementIds.includes("slab-1-1")));
  assert.ok(report.items.some((i) => i.checkIndex === 11 && i.elementIds.includes("beam-0-2")));
  assert.ok(report.items.some((i) => i.checkIndex === 11 && i.elementIds.includes("col-0-1")));
});

test("GK-12 (Hatalı malzeme), GK-13 (Küçük açılı obje) & GK-14 (Yönetmelik boyut sınırları) yakalanır", () => {
  const doc = makeCleanTwoStoryDoc();
  // GK-12: Var olmayan malzeme ve bozuk şablon malzemesi
  doc.graph.columns[0]!.materialId = "mat-yok";
  // GK-13: 0.8 derece eğik küçük açılı kiriş
  const smallAngleRad = (0.8 * Math.PI) / 180;
  doc.graph.beams[2]!.end = {
    x: 0,
    y: 4 + Math.tan(smallAngleRad) * 5,
  };
  // GK-14: Yönetmelik altı 20x20 kolon ve 20x40 kiriş ve 8 cm döşeme
  doc.graph.columns[1]!.bM = 0.2;
  doc.graph.columns[1]!.hM = 0.2;
  doc.graph.beams[1]!.bM = 0.2;
  doc.graph.slabs[0]!.thicknessM = 0.08;

  const report = runGeometryCheck15(doc);
  assert.ok(report.items.some((i) => i.checkIndex === 12 && i.elementIds.includes("col-0-1")));
  assert.ok(report.items.some((i) => i.checkIndex === 13 && i.elementIds.includes("beam-0-3")));
  assert.ok(report.items.some((i) => i.checkIndex === 14 && i.elementIds.includes("col-0-2")));
  assert.ok(report.items.some((i) => i.checkIndex === 14 && i.elementIds.includes("beam-0-2")));
  assert.ok(report.items.some((i) => i.checkIndex === 14 && i.elementIds.includes("slab-0-1")));
});

test("GK-15 (Hatalı kapı/pencereler): perde dışına taşan kapı, N4 v=0/v>0 bozulması ve tip-13 boşluk taşması yakalanır", () => {
  const doc = makeCleanTwoStoryDoc();
  const wall: ShearWallEntityV2 = {
    id: "wall-1",
    nativeId: null,
    kind: "shearWall",
    name: "P01",
    floorId: "floor-0",
    materialId: "mat-c25",
    layer: "Perde",
    start: { x: 0, y: 0 },
    end: { x: 3.0, y: 0 },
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

  // Perde uzunluğu 3.0 m, boşluk 2.5 + 1.0 = 3.5 m dışarı taşıyor
  const overflowDoor = createShearWallOpeningV2({
    id: "op-overflow",
    name: "Kapı-Taşan",
    floorId: "floor-0",
    hostId: "wall-1",
    uOffsetM: 2.5,
    vBottomM: 0,
    widthM: 1.0,
    heightM: 2.1,
  });

  // Tip-13 döşeme boşluğu sahip döşeme sınırının dışına taşıyor (x=6 > 5)
  const overflowSlabHole: HorizontalOpeningEntityV2 = {
    id: "op-slab-out",
    nativeId: null,
    kind: "opening",
    ownerKind: "slab",
    name: "DB01",
    floorId: "floor-0",
    hostId: "slab-0-1",
    polygonM: [
      { x: 4.5, y: 1.0 },
      { x: 6.0, y: 1.0 },
      { x: 6.0, y: 2.0 },
      { x: 4.5, y: 2.0 },
    ],
    minEdgeClearanceM: 0.02,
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
  doc.graph.slabs[0]!.openingIds.push("op-slab-out");

  // Radye boşluğu var olmayan bir hostId'ye işaret ediyor
  const orphanRaftHole: HorizontalOpeningEntityV2 = {
    ...overflowSlabHole,
    id: "op-raft-orphan",
    ownerKind: "raft",
    name: "RB_YETIM",
    hostId: "raft-missing",
  };

  doc.graph.openings.push(overflowDoor, overflowSlabHole, orphanRaftHole);

  const report = runGeometryCheck15(doc);
  const gk15 = report.items.filter((i) => i.checkIndex === 15);
  assert.ok(gk15.some((i) => i.elementIds.includes("op-overflow")));
  assert.ok(gk15.some((i) => i.elementIds.includes("op-slab-out")));
  assert.ok(gk15.some((i) => i.elementIds.includes("op-raft-orphan")));
});

test("Yapılandırılabilir eşikler, tek kat filtresi ve seçmeli kural kapatma deterministik çalışır", () => {
  const doc = makeCleanTwoStoryDoc();
  doc.graph.beams[0]!.bM = 0.25;
  // Eşiği 0.30 m yaparsak GK-14 tetiklenmeli
  const strictReport = runGeometryCheck15(doc, {
    thresholds: { minBeamWidthM: 0.3 },
  });
  assert.ok(strictReport.items.some((i) => i.checkIndex === 14 && i.elementIds.includes("beam-0-1")));

  // GK-14 kapatıldığında checkedRules=14 ve 0 bulgu
  const disabledReport = runGeometryCheck15(doc, {
    thresholds: { minBeamWidthM: 0.3 },
    enabledRules: { 14: false },
  });
  assert.equal(disabledReport.checkedRules, 14);
  assert.equal(disabledReport.items.length, 0);

  // Tek kat filtresi (yalnız floor-1)
  const onlyFloor1 = runGeometryCheck15(doc, {
    thresholds: { minBeamWidthM: 0.3 },
    applyAllFloors: false,
    targetFloorId: "floor-1",
  });
  assert.ok(onlyFloor1.items.every((i) => i.storyId === "floor-1"));
  assert.equal(
    onlyFloor1.items.some((i) => i.elementIds.includes("beam-0-1")),
    false,
  );
});

test("Radye temel boyut ve hesap aksı eksiklikleri GK-6 ve GK-14 kapsamında denetlenir", () => {
  const doc = makeCleanTwoStoryDoc();
  const thinRaft: RaftFoundationV2 = {
    id: "raft-thin",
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
    thicknessM: 0.22, // < 0.30 m
    ampatmanM: 0.5,
    meshTargetM: 0.5,
    momentAngleDeg: 0,
    subgradeReactionKoKnM3: knownFact(25000, "user"),
    bearingCapacityQtKnM2: knownFact(250, "user"),
    isBeamSupported: false,
    designAxisIds: [], // Hesap aksı yok
    openingIds: [],
    rebarLockDS: { mode: "auto" },
    dwgProvenance: null,
  };
  doc.graph.foundations.push(thinRaft);

  const report = runGeometryCheck15(doc);
  assert.ok(report.items.some((i) => i.checkIndex === 6 && i.elementIds.includes("raft-thin")));
  assert.ok(report.items.some((i) => i.checkIndex === 14 && i.elementIds.includes("raft-thin")));
});

test("GK-7 kendini kesen döşeme konturunu, GK-15 ise aynı perdede üst üste çakışan boşlukları yakalar", () => {
  const doc = makeCleanTwoStoryDoc();
  // Papyon (kendini kesen) kontur
  doc.graph.slabs[0]!.contour = [
    { x: 0, y: 0 },
    { x: 5, y: 4 },
    { x: 5, y: 0 },
    { x: 0, y: 4 },
  ];

  const wall: ShearWallEntityV2 = {
    id: "wall-dup-op",
    nativeId: null,
    kind: "shearWall",
    name: "P02",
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
  doc.graph.shearWalls.push(wall);
  doc.graph.openings.push(
    createShearWallOpeningV2({
      id: "op-a",
      name: "Pencere-A",
      floorId: "floor-0",
      hostId: "wall-dup-op",
      uOffsetM: 0.5,
      vBottomM: 0.8,
      widthM: 1.2,
      heightM: 1.0,
    }),
    createShearWallOpeningV2({
      id: "op-b",
      name: "Pencere-B",
      floorId: "floor-0",
      hostId: "wall-dup-op",
      uOffsetM: 1.2, // [0.5..1.7] ile [1.2..2.4] çakışır!
      vBottomM: 1.0,
      widthM: 1.2,
      heightM: 1.0,
    }),
  );

  const report = runGeometryCheck15(doc);
  assert.ok(report.items.some((i) => i.checkIndex === 7 && i.elementIds.includes("slab-0-1")));
  assert.ok(
    report.items.some(
      (i) => i.checkIndex === 15 && i.elementIds.includes("op-a") && i.elementIds.includes("op-b"),
    ),
  );
});

test("GK-4 üst katta süreksiz perdeyi, GK-14 daire kolon ve ince perdeyi yakalar", () => {
  const doc = makeCleanTwoStoryDoc();
  doc.graph.shearWalls.push({
    id: "wall-floating-f1",
    nativeId: null,
    kind: "shearWall",
    name: "P101",
    floorId: "floor-1",
    materialId: "mat-c25",
    layer: "Perde",
    start: { x: 1, y: 2 },
    end: { x: 3.5, y: 2 },
    thicknessM: 0.2, // < 0.25 m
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
  });
  doc.graph.columns[0]!.sectionKind = "circle";
  doc.graph.columns[0]!.diameterM = 0.28; // < 0.35 m

  const report = runGeometryCheck15(doc);
  assert.ok(report.items.some((i) => i.checkIndex === 4 && i.elementIds.includes("wall-floating-f1")));
  assert.ok(report.items.some((i) => i.checkIndex === 14 && i.elementIds.includes("wall-floating-f1")));
  assert.ok(report.items.some((i) => i.checkIndex === 14 && i.elementIds.includes("col-0-1")));
});

test("GK-15 (TBDY 2018 7.6.9): perde boşluk toplam alanı > %20 veya tek boşluk genişliği > lw/3 olduğunda açık uyarı üretir; sınır altında üretmez", () => {
  const doc = makeCleanTwoStoryDoc();

  const makeWall = (id: string, name: string, y: number, lenM: number): ShearWallEntityV2 => ({
    id,
    nativeId: null,
    kind: "shearWall",
    name,
    floorId: "floor-0",
    materialId: "mat-c25",
    layer: "Perde",
    start: { x: 0, y },
    end: { x: lenM, y },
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
  });

  // 1) Toplam boşluk alanı > %20: lw=5.0 m, H=3.0 m -> brüt alan 15.0 m²; kapı 0.90×2.10=1.89 + pencere 1.20×1.20=1.44 -> 3.33 m² (%22.2 > %20)
  const wallOverArea = makeWall("wall-tbdy-area", "P_ALAN", 8.0, 5.0);
  // 2) Genişlik > lw/3 ama alan <= %20: lw=3.0 m, H=3.0 m -> brüt alan 9.0 m²; boşluk 1.20×0.80 = 0.96 m² (%10.7 <= %20 ama 1.20/3.0 = %40 > %33.3)
  const wallOverWidth = makeWall("wall-tbdy-width", "P_GENISLIK", 12.0, 3.0);
  // 3) Sınır altı (negatif vaka): lw=5.0 m, H=3.0 m -> brüt alan 15.0 m²; pencere 1.00×1.00 = 1.00 m² (%6.7 <= %20 ve 1.0/5.0 = %20 <= %33.3)
  const wallCompliant = makeWall("wall-tbdy-ok", "P_UYGUN", 16.0, 5.0);

  doc.graph.shearWalls.push(wallOverArea, wallOverWidth, wallCompliant);
  doc.graph.openings.push(
    createShearWallOpeningV2({
      id: "op-area-door",
      name: "KAPI_1",
      floorId: "floor-0",
      hostId: wallOverArea.id,
      uOffsetM: 0.8,
      vBottomM: 0,
      widthM: 0.9,
      heightM: 2.1,
    }),
    createShearWallOpeningV2({
      id: "op-area-win",
      name: "PENCERE_1",
      floorId: "floor-0",
      hostId: wallOverArea.id,
      uOffsetM: 2.6,
      vBottomM: 0.9,
      widthM: 1.2,
      heightM: 1.2,
    }),
    createShearWallOpeningV2({
      id: "op-wide-win",
      name: "PENCERE_GENIS",
      floorId: "floor-0",
      hostId: wallOverWidth.id,
      uOffsetM: 0.9,
      vBottomM: 1.2,
      widthM: 1.2,
      heightM: 0.8,
    }),
    createShearWallOpeningV2({
      id: "op-ok-win",
      name: "PENCERE_UYGUN",
      floorId: "floor-0",
      hostId: wallCompliant.id,
      uOffsetM: 2.0,
      vBottomM: 1.0,
      widthM: 1.0,
      heightM: 1.0,
    }),
  );

  const report = runGeometryCheck15(doc, { enabledRules: { 15: true }, applyAllFloors: true });
  const tbdyWarnings = report.items.filter(
    (i) => i.checkIndex === 15 && i.severity === "warning" && i.message.includes("TBDY 2018 7.6.9"),
  );

  assert.ok(
    tbdyWarnings.some((i) => i.elementIds.includes(wallOverArea.id) && i.message.includes("%20")),
    "Toplam boşluk alanı %20'yi aşan perde için TBDY 2018 7.6.9 uyarısı üretilmelidir.",
  );
  assert.ok(
    tbdyWarnings.some((i) => i.elementIds.includes(wallOverWidth.id) && i.elementIds.includes("op-wide-win")),
    "Genişliği perde uzunluğunun 1/3'ünü aşan boşluk için TBDY 2018 7.6.9 uyarısı üretilmelidir.",
  );
  assert.equal(
    tbdyWarnings.some((i) => i.elementIds.includes(wallCompliant.id)),
    false,
    "Alanı <= %20 ve genişliği <= lw/3 olan perde için TBDY 2018 7.6.9 uyarısı üretilmemelidir.",
  );
});
