import assert from "node:assert/strict";
import test from "node:test";

import {
  CommandBus,
  createEmptyDocumentV2,
  knownFact,
  type BeamEntityV2,
  type Point2D,
} from "../document-v2";
import {
  DEFAULT_BAND_BEAM_HEIGHT_M,
  DEFAULT_BAND_BEAM_WIDTH_M,
  DEFAULT_SLAB_OPENING_BAR_COUNT,
  DEFAULT_SLAB_OPENING_BAR_DIA_MM,
  DEFAULT_SLAB_THICKNESS_M,
  SLAB_LOAD_RECIPES_5LAYER,
  assignPartitionWallLoadSingleRoute,
  isSimpleClosedPolygon,
  placeBandBeamConstructive,
  placeSlabOpeningTip13,
  placeSlabWithAutoCalcAxes,
  pointInPolygon,
  switchPartitionWallLoadRoute,
} from "./index";

function createTestBus() {
  const doc = createEmptyDocumentV2({
    documentId: "doc-slab-loads-tdd",
    floorHeightM: 3.0,
  });
  return new CommandBus(doc);
}

function makeTestBeam(id: string, name: string): BeamEntityV2 {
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
    end: { x: 6, y: 0 },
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
  };
}

const RECT_6X5: readonly Point2D[] = [
  { x: 0, y: 0 },
  { x: 6, y: 0 },
  { x: 6, y: 5 },
  { x: 0, y: 5 },
];

test("placeSlabWithAutoCalcAxes: Plak (15 cm) + 5-katmanlı ADR-045 reçete + otomatik X ve Y hesap aksları tek atomik batch ile eklenir", () => {
  const bus = createTestBus();
  const revBefore = bus.getDocument().revision;

  const result = placeSlabWithAutoCalcAxes(bus, {
    id: "d01",
    name: "D01",
    floorId: "floor-0",
    contour: RECT_6X5,
    loadRecipeKey: "room",
  });

  // Tek atomik BatchCommands -> revizyon tam +1 artmalı
  assert.equal(bus.getDocument().revision, revBefore + 1);
  assert.equal(result.slab.thicknessM, DEFAULT_SLAB_THICKNESS_M);
  assert.equal(result.slab.slabSystem, "plate");
  assert.equal(result.slab.designAxisIds.length, 2);
  assert.equal(result.calcAxes.length, 2);

  // 5-katmanlı ADR-045 reçete tutarlılığı
  const roomRecipe = SLAB_LOAD_RECIPES_5LAYER.room;
  assert.equal(roomRecipe.layers.length, 5);
  const sumLayers = roomRecipe.layers.reduce((acc, layer) => acc + layer.loadKnM2, 0);
  assert.ok(Math.abs(sumLayers - roomRecipe.deadFinishLoadKnM2) < 1e-9);
  assert.equal(result.slab.deadFinishLoadKnM2.state, "known");
  assert.equal(result.slab.liveLoadKnM2.state, "known");
  if (result.slab.deadFinishLoadKnM2.state === "known" && result.slab.liveLoadKnM2.state === "known") {
    assert.equal(result.slab.deadFinishLoadKnM2.value, roomRecipe.deadFinishLoadKnM2);
    assert.equal(result.slab.liveLoadKnM2.value, roomRecipe.liveLoadKnM2);
  }

  // Otomatik X ve Y hesap aksları belgeye işlenmiş olmalı
  const docAxes = bus.getDocument().graph.designAxes;
  assert.equal(docAxes.length, 2);
  const xAxis = docAxes.find((a) => a.direction === "x");
  const yAxis = docAxes.find((a) => a.direction === "y");
  assert.ok(xAxis);
  assert.ok(yAxis);
  assert.equal(xAxis.ownerKind, "slab");
  assert.equal(xAxis.hostId, "d01");
  assert.equal(yAxis.hostId, "d01");
  assert.equal(xAxis.pointsM.length, 2);
  assert.equal(yAxis.pointsM.length, 2);
  assert.equal(xAxis.pointsM[0]!.x, 0);
  assert.equal(xAxis.pointsM[1]!.x, 6);
  assert.equal(yAxis.pointsM[0]!.y, 0);
  assert.equal(yAxis.pointsM[1]!.y, 5);
});

test("placeSlabWithAutoCalcAxes: Nervür, Kaset ve Konsol döşeme parametreleri ile özel G/Q yükü doğru kaydedilir", () => {
  const bus = createTestBus();

  // Nervür
  const ribbed = placeSlabWithAutoCalcAxes(bus, {
    id: "d-nervur",
    name: "N01",
    floorId: "floor-0",
    slabSystem: "ribbed",
    contour: RECT_6X5,
    thicknessM: 0.07,
    loadRecipeKey: "corridor",
    ribParams: {
      ribWidthM: 0.1,
      ribSpacingM: 0.5,
      ribHeightM: 0.35,
      fillMaterial: "Bims / Gazbeton",
    },
  });
  assert.equal(ribbed.slab.slabSystem, "ribbed");
  assert.equal(ribbed.slab.thicknessM, 0.07);

  // Kaset
  const waffle = placeSlabWithAutoCalcAxes(bus, {
    id: "d-kaset",
    name: "K01",
    floorId: "floor-0",
    slabSystem: "waffle",
    contour: RECT_6X5,
    thicknessM: 0.08,
    loadRecipeKey: "custom",
    deadFinishLoadKnM2: 2.15,
    liveLoadKnM2: 3.0,
    ribParams: {
      ribWidthM: 0.12,
      ribSpacingM: 0.6,
      ribHeightM: 0.4,
      ribSpacingYM: 0.6,
      fillMaterial: "Kaset Kalıp",
    },
  });
  assert.equal(waffle.slab.slabSystem, "waffle");
  assert.equal(waffle.slab.deadFinishLoadKnM2.value, 2.15);
  assert.equal(waffle.slab.liveLoadKnM2.value, 3.0);

  // Konsol (Balkon reçetesi + cantilever rebarMode)
  const cantilever = placeSlabWithAutoCalcAxes(bus, {
    id: "d-konsol",
    name: "DB01",
    floorId: "floor-0",
    slabSystem: "cantilever",
    contour: [
      { x: 0, y: 0 },
      { x: 4, y: 0 },
      { x: 4, y: 1.5 },
      { x: 0, y: 1.5 },
    ],
    cantileverEdges: [2],
    loadRecipeKey: "balcony",
  });
  assert.equal(cantilever.slab.slabSystem, "cantilever");
  assert.deepEqual(cantilever.slab.cantileverEdges, [2]);
  assert.equal(cantilever.calcAxes[0]!.rebarMode, "cantilever");
  assert.equal(cantilever.slab.liveLoadKnM2.value, SLAB_LOAD_RECIPES_5LAYER.balcony.liveLoadKnM2);
});

test("placeSlabWithAutoCalcAxes negatif vakalar: kendini kesen poligon, <3 köşe, geçersiz nervür yüksekliği ve konsol kenarsız yerleşim reddedilir", () => {
  const bus = createTestBus();

  // Kelebek (kendini kesen) poligon
  const bowtie: Point2D[] = [
    { x: 0, y: 0 },
    { x: 4, y: 4 },
    { x: 4, y: 0 },
    { x: 0, y: 4 },
  ];
  assert.equal(isSimpleClosedPolygon(bowtie), false);
  assert.throws(
    () =>
      placeSlabWithAutoCalcAxes(bus, {
        id: "d-bad-1",
        name: "D_BAD",
        floorId: "floor-0",
        contour: bowtie,
      }),
    /kendini kes|basit kapalı poligon/i,
  );

  // Yetersiz köşe sayısı
  assert.throws(
    () =>
      placeSlabWithAutoCalcAxes(bus, {
        id: "d-bad-2",
        name: "D_BAD2",
        floorId: "floor-0",
        contour: [
          { x: 0, y: 0 },
          { x: 5, y: 0 },
        ],
      }),
    /en az 3|poligon/i,
  );

  // Nervür diş yüksekliği plak kalınlığından küçük olamaz
  assert.throws(
    () =>
      placeSlabWithAutoCalcAxes(bus, {
        id: "d-bad-rib",
        name: "N_BAD",
        floorId: "floor-0",
        slabSystem: "ribbed",
        contour: RECT_6X5,
        thicknessM: 0.15,
        ribParams: {
          ribWidthM: 0.1,
          ribSpacingM: 0.5,
          ribHeightM: 0.1,
        },
      }),
    /diş yüksekliği/i,
  );

  // Konsol döşemede geçersiz kenar indeksi reddedilir
  assert.throws(
    () =>
      placeSlabWithAutoCalcAxes(bus, {
        id: "d-bad-cant",
        name: "KONS_BAD",
        floorId: "floor-0",
        slabSystem: "cantilever",
        contour: RECT_6X5,
        cantileverEdges: [9],
      }),
    /konsol kenar/i,
  );

  assert.equal(bus.getDocument().graph.slabs.length, 0);
});

test("placeSlabOpeningTip13: döşeme içindeki boşluk 2 Ø 12 varsayılan kenar donatısı ve çift yönlü hostSlabId ↔ openingIds bağı ile eklenir", () => {
  const bus = createTestBus();
  placeSlabWithAutoCalcAxes(bus, {
    id: "d01",
    name: "D01",
    floorId: "floor-0",
    contour: RECT_6X5,
  });

  const openingPoly: Point2D[] = [
    { x: 2.0, y: 2.0 },
    { x: 2.6, y: 2.0 },
    { x: 2.6, y: 2.6 },
    { x: 2.0, y: 2.6 },
  ];
  assert.equal(pointInPolygon({ x: 2.3, y: 2.3 }, RECT_6X5), true);

  const res = placeSlabOpeningTip13(bus, {
    id: "op-d01-1",
    name: "DB01",
    floorId: "floor-0",
    hostSlabId: "d01",
    polygonM: openingPoly,
  });

  assert.equal(res.opening.ownerKind, "slab");
  assert.equal(res.opening.hostId, "d01");
  assert.equal(res.opening.openingRebar.enabled, true);
  assert.equal(res.opening.openingRebar.barCountPerSide, DEFAULT_SLAB_OPENING_BAR_COUNT);
  assert.equal(res.opening.openingRebar.barDiameterMm, DEFAULT_SLAB_OPENING_BAR_DIA_MM);
  assert.ok(Math.abs(res.opening.minEdgeClearanceM - 2.0) < 1e-6);

  // Çift yönlü hostSlabId ↔ openingIds bağı
  const hostSlab = bus.getDocument().graph.slabs.find((s) => s.id === "d01")!;
  assert.deepEqual(hostSlab.openingIds, ["op-d01-1"]);

  // İkinci ayrık boşluk kabul edilmeli
  placeSlabOpeningTip13(bus, {
    id: "op-d01-2",
    name: "DB02",
    floorId: "floor-0",
    hostSlabId: "d01",
    polygonM: [
      { x: 4.0, y: 1.0 },
      { x: 4.8, y: 1.0 },
      { x: 4.8, y: 1.8 },
      { x: 4.0, y: 1.8 },
    ],
  });
  const updatedSlab = bus.getDocument().graph.slabs.find((s) => s.id === "d01")!;
  assert.deepEqual(updatedSlab.openingIds, ["op-d01-1", "op-d01-2"]);
});

test("placeSlabOpeningTip13 negatif vakalar: dışarı taşan boşluk, kenar kesen boşluk, mevcut boşlukla çakışma ve olmayan döşeme reddedilir", () => {
  const bus = createTestBus();
  placeSlabWithAutoCalcAxes(bus, {
    id: "d01",
    name: "D01",
    floorId: "floor-0",
    contour: RECT_6X5,
  });

  // İlk geçerli boşluk
  placeSlabOpeningTip13(bus, {
    id: "op-1",
    name: "DB01",
    floorId: "floor-0",
    hostSlabId: "d01",
    polygonM: [
      { x: 1.0, y: 1.0 },
      { x: 2.0, y: 1.0 },
      { x: 2.0, y: 2.0 },
      { x: 1.0, y: 2.0 },
    ],
  });

  // 1. Döşeme sınırından dışarı taşan boşluk
  assert.throws(
    () =>
      placeSlabOpeningTip13(bus, {
        id: "op-out",
        name: "DB_OUT",
        floorId: "floor-0",
        hostSlabId: "d01",
        polygonM: [
          { x: 5.5, y: 2.0 },
          { x: 6.5, y: 2.0 },
          { x: 6.5, y: 3.0 },
          { x: 5.5, y: 3.0 },
        ],
      }),
    /sınırları içinde|dışına/i,
  );

  // 2. Mevcut boşlukla çakışan boşluk
  assert.throws(
    () =>
      placeSlabOpeningTip13(bus, {
        id: "op-overlap",
        name: "DB_OV",
        floorId: "floor-0",
        hostSlabId: "d01",
        polygonM: [
          { x: 1.5, y: 1.5 },
          { x: 2.5, y: 1.5 },
          { x: 2.5, y: 2.5 },
          { x: 1.5, y: 2.5 },
        ],
      }),
    /çakış/i,
  );

  // 3. L-şekilli döşemenin iç girintisini kesen boşluk (köşeler içeride ama kenar dışarıdan geçiyor!)
  placeSlabWithAutoCalcAxes(bus, {
    id: "d-lshape",
    name: "DL01",
    floorId: "floor-0",
    contour: [
      { x: 0, y: 0 },
      { x: 6, y: 0 },
      { x: 6, y: 2 },
      { x: 2, y: 2 },
      { x: 2, y: 6 },
      { x: 0, y: 6 },
    ],
  });
  assert.throws(
    () =>
      placeSlabOpeningTip13(bus, {
        id: "op-cut-notch",
        name: "DB_L",
        floorId: "floor-0",
        hostSlabId: "d-lshape",
        polygonM: [
          { x: 0.5, y: 5.0 },
          { x: 1.5, y: 5.0 },
          { x: 5.0, y: 1.5 },
          { x: 5.0, y: 0.5 },
        ],
      }),
    /kenar|sınır/i,
  );

  // 4. Olmayan hostSlabId
  assert.throws(
    () =>
      placeSlabOpeningTip13(bus, {
        id: "op-missing",
        name: "DB_MISS",
        floorId: "floor-0",
        hostSlabId: "yok-slab",
        polygonM: [
          { x: 1, y: 1 },
          { x: 2, y: 1 },
          { x: 2, y: 2 },
          { x: 1, y: 2 },
        ],
      }),
    /döşeme bulunamadı/i,
  );
});

test("placeBandBeamConstructive: BAND 45 cm varsayılan, femStiffnessContribution === 0 değişmezi ve normal kirişlerden kesin yalıtım", () => {
  const bus = createTestBus();
  bus.applyCommand({ type: "UpsertEntity", entity: makeTestBeam("k101", "K101") });

  const band = placeBandBeamConstructive(bus, {
    id: "band-01",
    name: "BAND01",
    floorId: "floor-0",
    start: { x: 0, y: 2.5 },
    end: { x: 6, y: 2.5 },
  });

  assert.equal(band.kind, "band");
  assert.equal(band.bM, DEFAULT_BAND_BEAM_WIDTH_M);
  assert.equal(band.hM, DEFAULT_BAND_BEAM_HEIGHT_M);
  assert.equal(band.femStiffnessContribution, 0);
  assert.equal(band.bandType, "outer");

  // Normal kiriş listesinden kesin yalıtılmış olmalı
  assert.equal(bus.getDocument().graph.beams.length, 1);
  assert.equal(bus.getDocument().graph.beams[0]!.id, "k101");
  assert.equal(bus.getDocument().graph.bandBeams.length, 1);
  assert.equal(bus.getDocument().graph.bandBeams[0]!.id, "band-01");

  // Normal kirişle aynı ID ile bant kiriş ekleme reddedilir
  assert.throws(
    () =>
      placeBandBeamConstructive(bus, {
        id: "k101",
        name: "BAND_CLASH",
        floorId: "floor-0",
        start: { x: 0, y: 1 },
        end: { x: 4, y: 1 },
      }),
    /normal kiriş|yalıt/i,
  );

  // Sıfır uzunluklu bant kiriş reddedilir
  assert.throws(
    () =>
      placeBandBeamConstructive(bus, {
        id: "band-zero",
        name: "BAND_ZERO",
        floorId: "floor-0",
        start: { x: 2, y: 2 },
        end: { x: 2, y: 2 },
      }),
    /uzunlu/i,
  );
});

test("assignPartitionWallLoadSingleRoute (N5): tek causeId yalnız TEK rotadan (DW | 10580 | 10030) yazılabilir; ikinci rota kesin reddedilir", () => {
  const bus = createTestBus();
  bus.applyCommand({ type: "UpsertEntity", entity: makeTestBeam("k101", "K101") });
  placeSlabWithAutoCalcAxes(bus, {
    id: "d01",
    name: "D01",
    floorId: "floor-0",
    contour: RECT_6X5,
  });

  // 1. causeId = "wall-salon-koridor" için önce 10580 (kiriş duvar yükü) ata
  const assigned = assignPartitionWallLoadSingleRoute(bus, {
    loadId: "load-wall-1",
    causeId: "wall-salon-koridor",
    name: "Salon-Koridor Bölme Duvarı",
    floorId: "floor-0",
    route: "10580",
    targetEntityId: "k101",
    wallHeightM: 2.5,
    unitWeightKnM2: 3.138,
  });

  assert.equal(assigned.load.route, "10580");
  assert.equal(assigned.load.unitSI, "kN/m");
  assert.equal(assigned.load.magnitudeSI.state, "known");
  if (assigned.load.magnitudeSI.state === "known") {
    assert.ok(Math.abs(assigned.load.magnitudeSI.value - 2.5 * 3.138) < 1e-9);
  }
  const beamAfter = bus.getDocument().graph.beams.find((b) => b.id === "k101")!;
  assert.equal(beamAfter.wallLoadSpec?.causeId, "wall-salon-koridor");

  // 2. Aynı causeId ile DW (döşeme override) denemesi -> N5 RED!
  assert.throws(
    () =>
      assignPartitionWallLoadSingleRoute(bus, {
        loadId: "load-wall-dup-dw",
        causeId: "wall-salon-koridor",
        name: "Çift Yük DW Denemesi",
        floorId: "floor-0",
        route: "DW",
        targetEntityId: "d01",
        areaLoadKnM2: 1.5,
      }),
    /çift yük|zaten|causeId/i,
  );

  // 3. Aynı causeId ile 10030 (çizgisel döşeme yükü) denemesi -> N5 RED!
  assert.throws(
    () =>
      assignPartitionWallLoadSingleRoute(bus, {
        loadId: "load-wall-dup-10030",
        causeId: "wall-salon-koridor",
        name: "Çift Yük 10030 Denemesi",
        floorId: "floor-0",
        route: "10030",
        targetEntityId: "d01",
        lineLoadKnPerM: 6.5,
        lineSegmentM: { start: { x: 1, y: 1 }, end: { x: 5, y: 1 } },
      }),
    /çift yük|zaten|causeId/i,
  );

  // Yük sayısı hala tam 1 olmalı
  assert.equal(bus.getDocument().graph.loads.length, 1);
});

test("switchPartitionWallLoadRoute: tek atomik BatchCommands ile 10580 → 10030 → DW rota geçişi yapılır ve eski rota tamamen temizlenir", () => {
  const bus = createTestBus();
  bus.applyCommand({ type: "UpsertEntity", entity: makeTestBeam("k101", "K101") });
  placeSlabWithAutoCalcAxes(bus, {
    id: "d01",
    name: "D01",
    floorId: "floor-0",
    contour: RECT_6X5,
  });

  assignPartitionWallLoadSingleRoute(bus, {
    loadId: "load-w1",
    causeId: "wall-mutfak",
    name: "Mutfak Bölme Duvarı",
    floorId: "floor-0",
    route: "10580",
    targetEntityId: "k101",
    wallHeightM: 2.5,
    unitWeightKnM2: 2.45,
  });

  const revBeforeSwitch1 = bus.getDocument().revision;
  const sw1 = switchPartitionWallLoadRoute(bus, {
    causeId: "wall-mutfak",
    nextLoadId: "load-w1-10030",
    name: "Mutfak Duvarı (10030 Çizgisel)",
    floorId: "floor-0",
    route: "10030",
    targetEntityId: "d01",
    lineLoadKnPerM: 6.125,
    lineSegmentM: { start: { x: 2, y: 0.5 }, end: { x: 2, y: 4.5 } },
  });

  // Tek atomik batch -> revizyon +1
  assert.equal(bus.getDocument().revision, revBeforeSwitch1 + 1);
  assert.equal(sw1.previousRoute, "10580");
  assert.equal(sw1.nextRoute, "10030");
  assert.equal(bus.getDocument().graph.loads.length, 1);
  assert.equal(bus.getDocument().graph.loads[0]!.route, "10030");
  assert.equal(bus.getDocument().graph.loads[0]!.id, "load-w1-10030");
  // Eski kirişin wallLoadSpec'i temizlenmiş olmalı!
  assert.equal(bus.getDocument().graph.beams[0]!.wallLoadSpec, null);

  // Şimdi 10030 → DW geçişi
  const sw2 = switchPartitionWallLoadRoute(bus, {
    causeId: "wall-mutfak",
    nextLoadId: "load-w1-dw",
    name: "Mutfak Duvarı (DW Yayılı)",
    floorId: "floor-0",
    route: "DW",
    targetEntityId: "d01",
    areaLoadKnM2: 1.25,
  });
  assert.equal(sw2.previousRoute, "10030");
  assert.equal(sw2.nextRoute, "DW");
  assert.equal(bus.getDocument().graph.loads.length, 1);
  assert.equal(bus.getDocument().graph.loads[0]!.route, "dw_override");
  assert.equal(bus.getDocument().graph.loads[0]!.unitSI, "kN/m²");

  // Negatif: Olmayan hedef kirişe geçiş denersek atomik rollback olmalı ve eski DW yükü korunmalı!
  const revBeforeBad = bus.getDocument().revision;
  assert.throws(
    () =>
      switchPartitionWallLoadRoute(bus, {
        causeId: "wall-mutfak",
        nextLoadId: "load-w1-bad",
        name: "Hatalı Geçiş",
        floorId: "floor-0",
        route: "10580",
        targetEntityId: "olmayan-kiris",
        wallHeightM: 2.5,
        unitWeightKnM2: 2.5,
      }),
    /kiriş bulunamadı/i,
  );
  assert.equal(bus.getDocument().revision, revBeforeBad);
  assert.equal(bus.getDocument().graph.loads.length, 1);
  assert.equal(bus.getDocument().graph.loads[0]!.id, "load-w1-dw");

  // Bilinen Fact kontrolü (ek güvence)
  assert.deepEqual(
    bus.getDocument().graph.loads[0]!.magnitudeSI,
    knownFact(1.25, "user", "accepted", ["partition-wall:DW"]),
  );
});
