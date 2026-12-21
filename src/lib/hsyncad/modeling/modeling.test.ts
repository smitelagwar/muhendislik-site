import assert from "node:assert/strict";
import test from "node:test";

import {
  CommandBus,
  createEmptyDocumentV2,
  knownFact,
} from "../document-v2";
import {
  DEFAULT_BEAM_HEIGHT_M,
  DEFAULT_BEAM_WIDTH_M,
  DEFAULT_CIRCLE_COLUMN_POINT_COUNT,
  computeLinearMemberFaceOffsetM,
  generateCircleColumnPolygonM,
  measureColumnLockedFaceDriftMm,
  placeBeamsInStructuralOrder,
  placeOrResizeColumnWithLockedFace,
  placeShearWallWithDetails,
  placeWallOpening,
  resizeColumnWithLockedFace,
} from "./index";

function createTestBus() {
  const doc = createEmptyDocumentV2({
    documentId: "doc-modeling-tdd",
    floorHeightM: 3.0,
  });
  return new CommandBus(doc);
}

test("placeBeamsInStructuralOrder: önce V-V birincil çerçeve kirişleri, sonra V-B saplama kirişleri eklenir (25×50 varsayılan)", () => {
  const bus = createTestBus();

  // 4 köşe kolonu: (0,0), (6,0), (0,5), (6,5)
  placeOrResizeColumnWithLockedFace(bus, {
    id: "c1",
    name: "S01",
    floorId: "floor-0",
    sectionKind: "rect",
    position: { x: 0, y: 0 },
    bM: 0.4,
    hM: 0.4,
  });
  placeOrResizeColumnWithLockedFace(bus, {
    id: "c2",
    name: "S02",
    floorId: "floor-0",
    sectionKind: "rect",
    position: { x: 6, y: 0 },
    bM: 0.4,
    hM: 0.4,
  });
  placeOrResizeColumnWithLockedFace(bus, {
    id: "c3",
    name: "S03",
    floorId: "floor-0",
    sectionKind: "rect",
    position: { x: 0, y: 5 },
    bM: 0.4,
    hM: 0.4,
  });
  placeOrResizeColumnWithLockedFace(bus, {
    id: "c4",
    name: "S04",
    floorId: "floor-0",
    sectionKind: "rect",
    position: { x: 6, y: 5 },
    bM: 0.4,
    hM: 0.4,
  });

  // Bilerek karışık sırada veriyoruz: önce saplama (V-B), sonra birinciller (V-V)
  const result = placeBeamsInStructuralOrder(bus, [
    {
      id: "k-saplama-2",
      name: "K106",
      floorId: "floor-0",
      // k-saplama-1 ortasından (3, 2.5) -> k-sag ortasına (6, 2.5) (zincirli saplama)
      start: { x: 3, y: 2.5 },
      end: { x: 6, y: 2.5 },
    },
    {
      id: "k-saplama-1",
      name: "K105",
      floorId: "floor-0",
      // alt kiriş ortası (3,0) -> üst kiriş ortası (3,5)
      start: { x: 3, y: 0 },
      end: { x: 3, y: 5 },
    },
    {
      id: "k-alt",
      name: "K101",
      floorId: "floor-0",
      start: { x: 0, y: 0 },
      end: { x: 6, y: 0 },
    },
    {
      id: "k-ust",
      name: "K102",
      floorId: "floor-0",
      start: { x: 0, y: 5 },
      end: { x: 6, y: 5 },
    },
    {
      id: "k-sol",
      name: "K103",
      floorId: "floor-0",
      start: { x: 0, y: 0 },
      end: { x: 0, y: 5 },
    },
    {
      id: "k-sag",
      name: "K104",
      floorId: "floor-0",
      start: { x: 6, y: 0 },
      end: { x: 6, y: 5 },
    },
  ]);

  assert.deepEqual(result.primaryVVIds, ["k-alt", "k-ust", "k-sol", "k-sag"]);
  assert.deepEqual(result.secondaryVBIds, ["k-saplama-1", "k-saplama-2"]);
  assert.deepEqual(
    result.orderedBeams.map((b) => b.id),
    ["k-alt", "k-ust", "k-sol", "k-sag", "k-saplama-1", "k-saplama-2"],
  );

  // Varsayılan 25×50 kesit ve roller doğrulanır
  const docBeams = bus.getDocument().graph.beams;
  assert.equal(docBeams.length, 6);
  for (const beam of docBeams) {
    assert.equal(beam.bM, DEFAULT_BEAM_WIDTH_M);
    assert.equal(beam.hM, DEFAULT_BEAM_HEIGHT_M);
  }
  const primary = docBeams.find((b) => b.id === "k-alt")!;
  assert.equal(primary.role, "primary");
  assert.equal(primary.connections.start?.kind, "column");
  assert.equal(primary.connections.end?.kind, "column");

  const secondary1 = docBeams.find((b) => b.id === "k-saplama-1")!;
  assert.equal(secondary1.role, "secondary");
  assert.equal(secondary1.connections.start?.kind, "beam");
  assert.equal(secondary1.connections.start?.entityId, "k-alt");
  assert.equal(secondary1.connections.end?.kind, "beam");
  assert.equal(secondary1.connections.end?.entityId, "k-ust");
  assert.ok(Math.abs((secondary1.connections.start?.t ?? 0) - 0.5) < 1e-6);

  const secondary2 = docBeams.find((b) => b.id === "k-saplama-2")!;
  assert.equal(secondary2.role, "secondary");
  assert.equal(secondary2.connections.start?.entityId, "k-saplama-1");
  assert.equal(secondary2.connections.end?.entityId, "k-sag");

  // Atomik BatchCommands -> tek undo ile 6 kiriş birden geri alınır!
  bus.undo();
  assert.equal(bus.getDocument().graph.beams.length, 0);
});

test("placeBeamsInStructuralOrder: ters yönlü çizimde bile worldLockedFace dünya yüzü 0.0000 mm sapmayla sabit kalır", () => {
  const bus = createTestBus();
  placeOrResizeColumnWithLockedFace(bus, {
    id: "c1",
    name: "S01",
    floorId: "floor-0",
    sectionKind: "rect",
    position: { x: 0, y: 10 },
    bM: 0.4,
    hM: 0.4,
  });
  placeOrResizeColumnWithLockedFace(bus, {
    id: "c2",
    name: "S02",
    floorId: "floor-0",
    sectionKind: "rect",
    position: { x: 5, y: 10 },
    bM: 0.4,
    hM: 0.4,
  });

  // Kuzey cephe dış yüzü y = 10.20 m kilitli (normalWorld = { x: 0, y: 1 })
  const northFacade = { normalWorld: { x: 0, y: 1 }, offsetFromOriginM: 10.2 };

  // Kiriş 1: soldan sağa çizim
  // Kiriş 2: sağdan sola (ters yön!) çizim
  placeBeamsInStructuralOrder(bus, [
    {
      id: "k-fwd",
      name: "K201",
      floorId: "floor-0",
      start: { x: 0, y: 10 },
      end: { x: 5, y: 10 },
      bM: 0.25,
      hM: 0.5,
      align: "topOrLeftFace",
      worldLockedFace: northFacade,
    },
    {
      id: "k-rev",
      name: "K202",
      floorId: "floor-0",
      start: { x: 5, y: 10 },
      end: { x: 0, y: 10 },
      bM: 0.25,
      hM: 0.5,
      align: "topOrLeftFace",
      worldLockedFace: northFacade,
    },
  ]);

  const fwd = bus.getDocument().graph.beams.find((b) => b.id === "k-fwd")!;
  const rev = bus.getDocument().graph.beams.find((b) => b.id === "k-rev")!;

  const fwdFaceY = computeLinearMemberFaceOffsetM(fwd.start, fwd.end, fwd.eccentricityM, fwd.bM, northFacade.normalWorld);
  const revFaceY = computeLinearMemberFaceOffsetM(rev.start, rev.end, rev.eccentricityM, rev.bM, northFacade.normalWorld);

  assert.ok(Math.abs(fwdFaceY - 10.2) < 1e-12, `İleri yön yüz sapması: ${fwdFaceY}`);
  assert.ok(Math.abs(revFaceY - 10.2) < 1e-12, `Ters yön yüz sapması: ${revFaceY}`);

  // Her iki kirişi 25 -> 35 cm büyütelim: yüz hala 10.200000 m olmalı!
  bus.applyCommand({ type: "ResizeWithLockedFace", targetKind: "beam", entityId: "k-fwd", nextBM: 0.35 });
  bus.applyCommand({ type: "ResizeWithLockedFace", targetKind: "beam", entityId: "k-rev", nextBM: 0.35 });

  const fwdAfter = bus.getDocument().graph.beams.find((b) => b.id === "k-fwd")!;
  const revAfter = bus.getDocument().graph.beams.find((b) => b.id === "k-rev")!;
  const fwdFaceAfter = computeLinearMemberFaceOffsetM(
    fwdAfter.start,
    fwdAfter.end,
    fwdAfter.eccentricityM,
    fwdAfter.bM,
    northFacade.normalWorld,
  );
  const revFaceAfter = computeLinearMemberFaceOffsetM(
    revAfter.start,
    revAfter.end,
    revAfter.eccentricityM,
    revAfter.bM,
    northFacade.normalWorld,
  );
  assert.ok(Math.abs(fwdFaceAfter - 10.2) < 1e-12);
  assert.ok(Math.abs(revFaceAfter - 10.2) < 1e-12);
});

test("placeBeamsInStructuralOrder: boşta kalan uçlu kirişi varsayılan olarak reddeder", () => {
  const bus = createTestBus();
  assert.throws(
    () =>
      placeBeamsInStructuralOrder(bus, [
        {
          id: "k-orphan",
          name: "K999",
          floorId: "floor-0",
          start: { x: 10, y: 10 },
          end: { x: 15, y: 10 },
        },
      ]),
    /mesnet|taşıyıcı/i,
  );
});

test("placeOrResizeColumnWithLockedFace: dikdörtgen, daire (25 nokta) ve poligon kolon + 0.0000 mm sabit yüz büyütme/küçültme", () => {
  const bus = createTestBus();

  // 1. Dikdörtgen kolon — iki yüzü birden kilitli (x = 1.00 m sol/batı yüzü: normal (-1,0), d = -1.0; y = 2.00 m kuzey yüzü: normal (0,1), d = 2.0)
  const rectRes = placeOrResizeColumnWithLockedFace(bus, {
    id: "col-rect",
    name: "S01",
    floorId: "floor-0",
    sectionKind: "rect",
    position: { x: 1.0, y: 2.0 },
    bM: 0.3,
    hM: 0.6,
    worldLockedFaces: {
      alongB: { normalWorld: { x: -1, y: 0 }, offsetFromOriginM: -1.0 },
      alongH: { normalWorld: { x: 0, y: 1 }, offsetFromOriginM: 2.0 },
    },
  });
  assert.ok(rectRes.maxFaceDriftMm <= 1e-9, `İlk yerleşimde yüz kayması: ${rectRes.maxFaceDriftMm} mm`);
  // Merkez (1.15, 1.70) olmalı -> x_min = 1.00, y_max = 2.00
  assert.ok(Math.abs(rectRes.column.position.x + rectRes.column.eccentricityXM - 1.15) < 1e-12);
  assert.ok(Math.abs(rectRes.column.position.y + rectRes.column.eccentricityYM - 1.7) < 1e-12);

  // Kesiti 30×60 -> 50×80 büyüt, sonra 40×50 küçült: yüz kayması 0.0000 mm!
  const growRes = resizeColumnWithLockedFace(bus, {
    entityId: "col-rect",
    nextBM: 0.5,
    nextHM: 0.8,
  });
  assert.ok(growRes.maxFaceDriftMm <= 1e-9, `Büyütmede yüz kayması: ${growRes.maxFaceDriftMm} mm`);
  assert.ok(Math.abs(growRes.column.position.x + growRes.column.eccentricityXM - 1.25) < 1e-12);
  assert.ok(Math.abs(growRes.column.position.y + growRes.column.eccentricityYM - 1.6) < 1e-12);

  const shrinkRes = resizeColumnWithLockedFace(bus, {
    entityId: "col-rect",
    nextBM: 0.4,
    nextHM: 0.5,
  });
  assert.ok(shrinkRes.maxFaceDriftMm <= 1e-9, `Küçültmede yüz kayması: ${shrinkRes.maxFaceDriftMm} mm`);
  assert.equal(measureColumnLockedFaceDriftMm(shrinkRes.column).maxDriftMm <= 1e-9, true);

  // 2. Daire kolon (varsayılan 25 nokta)
  const circleRes = placeOrResizeColumnWithLockedFace(bus, {
    id: "col-circle",
    name: "S02",
    floorId: "floor-0",
    sectionKind: "circle",
    position: { x: 5, y: 0 },
    diameterM: 0.6,
  });
  assert.equal(circleRes.column.sectionKind, "circle");
  assert.equal(circleRes.column.diameterM, 0.6);
  assert.equal(circleRes.column.polygonPointsM?.length, DEFAULT_CIRCLE_COLUMN_POINT_COUNT);
  assert.equal(circleRes.column.polygonPointsM?.length, 25);
  assert.equal(generateCircleColumnPolygonM(0.6, 25).length, 25);

  // Daire kolonu Ø60 -> Ø80 büyüt
  const circleGrow = resizeColumnWithLockedFace(bus, {
    entityId: "col-circle",
    nextDiameterM: 0.8,
  });
  assert.equal(circleGrow.column.diameterM, 0.8);
  assert.equal(circleGrow.column.bM, 0.8);
  assert.equal(circleGrow.column.hM, 0.8);
  assert.equal(circleGrow.column.polygonPointsM?.length, 25);

  // 3. Poligon (L tipi) kolon
  const lPoly = [
    { x: 0, y: 0 },
    { x: 0.8, y: 0 },
    { x: 0.8, y: 0.3 },
    { x: 0.3, y: 0.3 },
    { x: 0.3, y: 0.8 },
    { x: 0, y: 0.8 },
  ];
  const polyRes = placeOrResizeColumnWithLockedFace(bus, {
    id: "col-poly",
    name: "S03",
    floorId: "floor-0",
    sectionKind: "polygon",
    position: { x: 10, y: 0 },
    polygonPointsM: lPoly,
  });
  assert.equal(polyRes.column.sectionKind, "polygon");
  assert.equal(polyRes.column.polygonPointsM?.length, 6);
  assert.ok(Math.abs(polyRes.column.bM - 0.8) < 1e-9);
  assert.ok(Math.abs(polyRes.column.hM - 0.8) < 1e-9);

  // Geçersiz poligon (< 3 nokta) reddedilir
  assert.throws(
    () =>
      placeOrResizeColumnWithLockedFace(bus, {
        id: "col-bad-poly",
        name: "S04",
        floorId: "floor-0",
        sectionKind: "polygon",
        position: { x: 0, y: 0 },
        polygonPointsM: [
          { x: 0, y: 0 },
          { x: 1, y: 0 },
        ],
      }),
    /en az 3/i,
  );
});

test("placeShearWallWithDetails: PG perde grubu, TBDY 2018 lw/bw >= 6 & kısa başlık (1/6 / 2×bw), subasman ve 4431 toprak-su yükü tekil causeId", () => {
  const bus = createTestBus();

  // 1. Ana taşıyıcı perde: lw = 2.50 m, bw = 0.25 m -> lw/bw = 10 >= 6, başlık = max(2.5/6=0.4167, 2*0.25=0.50) = 0.50 m
  const p1 = placeShearWallWithDetails(bus, {
    id: "p1",
    name: "P01",
    floorId: "floor-0",
    start: { x: 0, y: 0 },
    end: { x: 2.5, y: 0 },
    thicknessM: 0.25,
    groupCoreId: "PG01",
    soilWaterLoad4431: {
      globalTopElevationM: 0,
      drySoilUnitWeightKnM3: knownFact(18, "user"),
      saturatedSoilUnitWeightKnM3: knownFact(20, "user"),
      waterTableElevationM: knownFact(-1.0, "user"),
      surchargeKnM2: knownFact(10, "user"),
      earthPressureCoeffK0: knownFact(0.5, "user"),
      side: "left",
    },
  });

  assert.equal(p1.wall.groupCoreId, "PG01");
  assert.equal(p1.tbdyCheck.meetsWallRatio6, true);
  assert.equal(p1.tbdyCheck.aspectRatio, 10);
  assert.ok(Math.abs(p1.tbdyCheck.requiredEndZoneLengthM - 0.5) < 1e-9);
  assert.ok(p1.soilLoadEntity !== null);
  assert.equal(p1.soilLoadEntity!.route, "4431");
  assert.equal(p1.soilLoadEntity!.causeId, "soilWater4431:p1");
  assert.equal(p1.soilLoadEntity!.loadCase, "H");
  assert.equal(bus.getDocument().graph.loads.length, 1);

  // 2. Aynı PG01 grubuna bağlanan kısa başlık kolu (lw = 1.20 m, bw = 0.25 m -> lw/bw = 4.8 < 6)
  const p2 = placeShearWallWithDetails(bus, {
    id: "p2",
    name: "P02",
    floorId: "floor-0",
    start: { x: 0, y: 0 },
    end: { x: 0, y: 1.2 },
    thicknessM: 0.25,
    groupCoreId: "PG01",
    isShortHeadWall: true,
  });

  assert.equal(p2.tbdyCheck.meetsWallRatio6, false);
  assert.equal(p2.tbdyCheck.isShortHeadCompliant, true);
  assert.deepEqual(p2.groupMemberIds, ["p1", "p2"]);

  // 3. Subasman perdesi (lw/bw < 6 olabilir, subasman bayrağı taşıyıcı perde oranı ihlali üretmez)
  const pSub = placeShearWallWithDetails(bus, {
    id: "p-sub",
    name: "P03",
    floorId: "floor-0",
    start: { x: 5, y: 0 },
    end: { x: 6, y: 0 },
    thicknessM: 0.25,
    isSubasman: true,
    isBasementPerimeter: true,
  });
  assert.equal(pSub.wall.isSubasman, true);
  assert.equal(pSub.wall.isBasementPerimeter, true);
  assert.equal(pSub.tbdyCheck.subasmanExempt, true);

  // 4. Aynı causeId ile ikinci 4431 yükü reddedilir (N3 çift yük yasağı)
  assert.throws(
    () =>
      placeShearWallWithDetails(bus, {
        id: "p-dup-load",
        name: "P04",
        floorId: "floor-0",
        start: { x: 8, y: 0 },
        end: { x: 10.5, y: 0 },
        thicknessM: 0.25,
        soilWaterLoadCauseId: "soilWater4431:p1",
        soilWaterLoad4431: {
          globalTopElevationM: 0,
          drySoilUnitWeightKnM3: knownFact(18, "user"),
          saturatedSoilUnitWeightKnM3: knownFact(20, "user"),
          waterTableElevationM: knownFact(-1.0, "user"),
          surchargeKnM2: knownFact(5, "user"),
          earthPressureCoeffK0: knownFact(0.5, "user"),
          side: "right",
        },
      }),
    /Çift yük hatası/i,
  );
});

test("placeWallOpening: v===0 kapı çentiği (bottomNotch_v0) vs v>0 pencere iç halkası (interiorHole_vPos), taşma/çakışma reddi (N4)", () => {
  const bus = createTestBus();

  // 4.00 m × 3.00 m perde
  placeShearWallWithDetails(bus, {
    id: "w-open",
    name: "P10",
    floorId: "floor-0",
    start: { x: 0, y: 0 },
    end: { x: 4.0, y: 0 },
    thicknessM: 0.3,
  });

  // 1. Kapı (v === 0): bottomNotch_v0 / boundaryNotch
  const door = placeWallOpening(bus, {
    id: "op-door",
    name: "K01",
    hostWallId: "w-open",
    uOffsetM: 0.5,
    vBottomM: 0,
    widthM: 0.9,
    heightM: 2.1,
    openingRebar: {
      barDiameterMm: 14,
      barCountPerSide: 2,
      stirrupDiameterMm: 8,
      stirrupSpacingM: 0.15,
    },
  });
  assert.equal(door.boundaryKind, "bottomNotch_v0");
  assert.equal(door.contourSplitMode, "boundaryNotch");
  assert.equal(door.vBottomM, 0);
  assert.equal(door.openingRebar.barDiameterMm, 14);
  assert.equal(door.openingRebar.diagonalBarsEnabled, false);

  // 2. Pencere (v > 0): interiorHole_vPos / interiorLoop
  const win = placeWallOpening(bus, {
    id: "op-win",
    name: "P01",
    hostWallId: "w-open",
    uOffsetM: 2.0,
    vBottomM: 1.2,
    widthM: 1.0,
    heightM: 0.8,
  });
  assert.equal(win.boundaryKind, "interiorHole_vPos");
  assert.equal(win.contourSplitMode, "interiorLoop");
  assert.equal(win.vBottomM, 1.2);
  assert.equal(win.openingRebar.diagonalBarsEnabled, true);

  // 3. Yatay taşma reddi (u + w > lw)
  assert.throws(
    () =>
      placeWallOpening(bus, {
        id: "op-overflow-u",
        name: "B-OverflowU",
        hostWallId: "w-open",
        uOffsetM: 3.5,
        vBottomM: 1.0,
        widthM: 0.8,
        heightM: 0.8,
      }),
    /yatay sınır/i,
  );

  // 4. Düşey taşma reddi (v + h > kat yüksekliği 3.0 m)
  assert.throws(
    () =>
      placeWallOpening(bus, {
        id: "op-overflow-v",
        name: "B-OverflowV",
        hostWallId: "w-open",
        uOffsetM: 3.1,
        vBottomM: 2.4,
        widthM: 0.5,
        heightM: 0.8,
      }),
    /düşey.*sınır|yüksekli/i,
  );

  // 5. Çakışma reddi (op-door [0.5..1.4] × [0..2.1] ile kesişiyor)
  assert.throws(
    () =>
      placeWallOpening(bus, {
        id: "op-overlap",
        name: "B-Overlap",
        hostWallId: "w-open",
        uOffsetM: 1.2,
        vBottomM: 0.5,
        widthM: 0.6,
        heightM: 0.8,
      }),
    /çakış/i,
  );

  // 6. Negatif kot reddi
  assert.throws(
    () =>
      placeWallOpening(bus, {
        id: "op-neg-v",
        name: "B-NegV",
        hostWallId: "w-open",
        uOffsetM: 3.1,
        vBottomM: -0.1,
        widthM: 0.4,
        heightM: 0.5,
      }),
    /negatif/i,
  );

  // Belgede yalnız geçerli 2 boşluk kayıtlı olmalı
  assert.equal(bus.getDocument().graph.openings.length, 2);
});
