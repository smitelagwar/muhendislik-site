import assert from "node:assert/strict";
import test from "node:test";

import {
  CommandBus,
  createEmptyDocumentV2,
  type ColumnEntityV2,
} from "../document-v2";
import {
  DEFAULT_RAFT_AMPATMAN_M,
  DEFAULT_RAFT_THICKNESS_M,
  DEFAULT_STAIR_MAIN_BAR_DIA_MM,
  DEFAULT_STAIR_SMART_CONNECT_2323,
  DEFAULT_STAIR_THICKNESS_M,
  MAX_STAIR_CALC_AXES,
  STAIR_STM_CATALOG_39,
  assignStairEdgeSupports,
  findStairStmTemplate,
  offsetSimplePolygonOutward,
  placeContinuousFooting,
  placePadFooting211001,
  placeRaftFoundationWithAmpatman,
  placeRaftOpeningTip13,
  placeStairFromCatalogOrRoute,
  placeTieBeam,
} from "./foundations-and-stairs";

function makeColumn(id: string, name: string, x: number, y: number, eccX = 0, eccY = 0): ColumnEntityV2 {
  return {
    id,
    nativeId: null,
    kind: "column",
    name,
    floorId: "floor-0",
    materialId: "mat-c25",
    layer: "Kolon",
    sectionKind: "rect",
    position: { x, y },
    bM: 0.4,
    hM: 0.5,
    rotationRad: 0,
    anchorMode: "center",
    eccentricityXM: eccX,
    eccentricityYM: eccY,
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
}

test("offsetSimplePolygonOutward: 9x4 dış taşıyıcı konturu 0.30 m ampatmanla tam [-0.30..9.30] x [-0.30..4.30] öteleyerek CCW üretir", () => {
  const outer = [
    { x: 0, y: 0 },
    { x: 9, y: 0 },
    { x: 9, y: 4 },
    { x: 0, y: 4 },
  ];
  const expanded = offsetSimplePolygonOutward(outer, 0.3);
  assert.deepEqual(expanded, [
    { x: -0.3, y: -0.3 },
    { x: 9.3, y: -0.3 },
    { x: 9.3, y: 4.3 },
    { x: -0.3, y: 4.3 },
  ]);

  // Saat yönünde (CW) verilse bile aynı dışa ofseti üretir
  const expandedFromCw = offsetSimplePolygonOutward([...outer].reverse(), 0.3);
  assert.equal(expandedFromCw.length, 4);
  const xs = expandedFromCw.map((p) => p.x).sort((a, b) => a - b);
  const ys = expandedFromCw.map((p) => p.y).sort((a, b) => a - b);
  assert.deepEqual(xs, [-0.3, -0.3, 9.3, 9.3]);
  assert.deepEqual(ys, [-0.3, -0.3, 4.3, 4.3]);

  // Negatif ampatman reddedilir
  assert.throws(() => offsetSimplePolygonOutward(outer, -0.1), /Ampatman.*negatif/i);
});

test("placeRaftFoundationWithAmpatman + placeRaftOpeningTip13: 55 cm radye, 30 cm ampatman, Ø14, 2 hesap aksı ve çift yönlü Tip-13 radye boşluğu", () => {
  const doc = createEmptyDocumentV2({ documentId: "doc-raft-test" });
  const bus = new CommandBus(doc);

  const res = placeRaftFoundationWithAmpatman(bus, {
    id: "raft-rd01",
    name: "RD01",
    floorId: "floor-0",
    structuralOuterContour: [
      { x: 0, y: 0 },
      { x: 9, y: 0 },
      { x: 9, y: 4 },
      { x: 0, y: 4 },
    ],
    subgradeReactionKoKnM3: 32000,
    bearingCapacityQtKnM2: 275,
  });

  assert.equal(res.raft.thicknessM, DEFAULT_RAFT_THICKNESS_M); // 0.55 m
  assert.equal(res.raft.ampatmanM, DEFAULT_RAFT_AMPATMAN_M); // 0.30 m
  assert.equal(res.calcAxes.length, 2);
  assert.deepEqual(res.raft.designAxisIds, ["raft-rd01-ax-x", "raft-rd01-ax-y"]);
  assert.equal(res.rebarPoolDia14Verified, true);
  // (9 + 0.6) * (4 + 0.6) = 9.6 * 4.6 = 44.16 m²
  assert.ok(Math.abs(res.areaM2 - 44.16) < 1e-4);

  // Tip-13 radye boşluğu (asansör kuyusu 2x2 m)
  const holeRes = placeRaftOpeningTip13(bus, {
    id: "raft-hole-1",
    name: "RB01",
    floorId: "floor-0",
    hostRaftId: "raft-rd01",
    polygonM: [
      { x: 3.5, y: 1.0 },
      { x: 5.5, y: 1.0 },
      { x: 5.5, y: 3.0 },
      { x: 3.5, y: 3.0 },
    ],
    minRequiredEdgeClearanceM: 0.5,
  });

  assert.equal(holeRes.opening.ownerKind, "raft");
  assert.equal(holeRes.opening.hostId, "raft-rd01");
  assert.deepEqual(holeRes.hostRaftOpeningIds, ["raft-hole-1"]);
  assert.equal(holeRes.areaM2, 4);
  assert.equal(holeRes.opening.openingRebar.barDiameterMm, 14);
  assert.equal(holeRes.opening.affectsPunchingPerimeter, true);

  // Negatif: Radye dışına taşan boşluk reddedilir
  assert.throws(
    () =>
      placeRaftOpeningTip13(bus, {
        id: "raft-hole-out",
        name: "RB_TASAN",
        floorId: "floor-0",
        hostRaftId: "raft-rd01",
        polygonM: [
          { x: 8.5, y: 1.0 },
          { x: 10.5, y: 1.0 },
          { x: 10.5, y: 3.0 },
          { x: 8.5, y: 3.0 },
        ],
      }),
    /sınırları içinde değildir/i,
  );

  // Negatif: Mevcut boşlukla çakışan ikinci radye boşluğu reddedilir
  assert.throws(
    () =>
      placeRaftOpeningTip13(bus, {
        id: "raft-hole-overlap",
        name: "RB_CAKISAN",
        floorId: "floor-0",
        hostRaftId: "raft-rd01",
        polygonM: [
          { x: 4.5, y: 1.5 },
          { x: 6.5, y: 1.5 },
          { x: 6.5, y: 3.5 },
          { x: 4.5, y: 3.5 },
        ],
      }),
    /çakışmaktadır/i,
  );
});

test("placeContinuousFooting, placePadFooting211001 (kolon eksen kilidi) ve placeTieBeam (iki temel arası) atomik çalışır", () => {
  const doc = createEmptyDocumentV2({ documentId: "doc-footings-test" });
  const bus = new CommandBus(doc);
  bus.applyCommand({ type: "UpsertEntity", entity: makeColumn("col-s01", "S01", 0, 0, 0.05, -0.05) });
  bus.applyCommand({ type: "UpsertEntity", entity: makeColumn("col-s02", "S02", 5, 0, 0, 0) });

  // 1) Sürekli temel
  const cf = placeContinuousFooting(bus, {
    id: "tk-01",
    name: "TK01",
    floorId: "floor-0",
    start: { x: 0, y: 4 },
    end: { x: 5, y: 4 },
    widthM: 0.6,
    heightM: 0.55,
    ampatmanLeftM: 0.25,
    ampatmanRightM: 0.25,
  });
  assert.equal(cf.foundationKind, "continuous");
  assert.equal(cf.widthM, 0.6);

  // 2) Tekil temel 211001: kolon S01'in kaçık merkezine (0.05, -0.05) kilitlenir!
  const pad1 = placePadFooting211001(bus, {
    id: "tt-01",
    name: "TT01",
    floorId: "floor-0",
    columnId: "col-s01",
    lxM: 1.6,
    lyM: 1.8,
    heightM: 0.45,
  });
  const pad2 = placePadFooting211001(bus, {
    id: "tt-02",
    name: "TT02",
    floorId: "floor-0",
    columnId: "col-s02",
    lxM: 1.5,
    lyM: 1.5,
    heightM: 0.45,
  });
  assert.deepEqual(pad1.position, { x: 0.05, y: -0.05 });
  assert.equal(pad1.columnId, "col-s01");

  // Negatif: var olmayan kolon reddedilir
  assert.throws(
    () =>
      placePadFooting211001(bus, {
        id: "tt-bad",
        name: "TT_BAD",
        floorId: "floor-0",
        columnId: "col-yok",
      }),
    /bağlı kolon bulunamadı/i,
  );

  // Negatif: kolon kesitinden küçük tekil temel reddedilir
  assert.throws(
    () =>
      placePadFooting211001(bus, {
        id: "tt-tiny",
        name: "TT_KUCUK",
        floorId: "floor-0",
        columnId: "col-s01",
        lxM: 0.3,
        lyM: 0.3,
      }),
    /kesitinden küçük olamaz/i,
  );

  // 3) Bağ kirişi: iki tekil temel (tt-01 -> tt-02) arasını otomatik çeker
  const tie = placeTieBeam(bus, {
    id: "bk-01",
    name: "BK01",
    floorId: "floor-0",
    startFoundationId: "tt-01",
    endFoundationId: "tt-02",
    bM: 0.3,
    hM: 0.5,
  });
  assert.equal(tie.foundationKind, "tieBeam");
  assert.deepEqual(tie.start, { x: 0.05, y: -0.05 });
  assert.deepEqual(tie.end, { x: 5, y: 0 });

  // Negatif: aynı temel kendisine bağlanamaz
  assert.throws(
    () =>
      placeTieBeam(bus, {
        id: "bk-self",
        name: "BK_SELF",
        floorId: "floor-0",
        startFoundationId: "tt-01",
        endFoundationId: "tt-01",
      }),
    /aynı temeli kendisine bağlayamaz/i,
  );
});

test("STAIR_STM_CATALOG_39 tam 39 benzersiz .stm şablonu taşır; placeStairFromCatalogOrRoute (15 cm Ø14 2323=false 6 aks) ve modeless mesnet çalışır", () => {
  assert.equal(STAIR_STM_CATALOG_39.length, 39);
  const uniqueNames = new Set(STAIR_STM_CATALOG_39.map((e) => e.fileName));
  assert.equal(uniqueNames.size, 39);
  assert.ok(findStairStmTemplate("merdiven7.stm") !== null);
  assert.ok(findStairStmTemplate("default.stm") !== null);
  assert.equal(findStairStmTemplate("yok.stm"), null);

  const doc = createEmptyDocumentV2({ documentId: "doc-stair-test", floorHeightM: 3.0 });
  const bus = new CommandBus(doc);

  // 1) Şablon merdiven (merdiven7.stm — 2 kollu U-tipi ara sahanlıklı)
  const stmRes = placeStairFromCatalogOrRoute(bus, {
    id: "stair-m01",
    name: "M01",
    floorId: "floor-0",
    creationMode: "stmTemplate",
    stmTemplateName: "merdiven7.stm",
    origin: { x: 1.0, y: 1.0 },
  });
  assert.equal(stmRes.stair.slabThicknessM, DEFAULT_STAIR_THICKNESS_M); // 0.15 m
  assert.equal(stmRes.stair.mainBarDiaMm, DEFAULT_STAIR_MAIN_BAR_DIA_MM); // 14 mm
  assert.equal(stmRes.stair.smartConnect2323, DEFAULT_STAIR_SMART_CONNECT_2323); // false
  assert.equal(stmRes.calcAxes.length, MAX_STAIR_CALC_AXES); // 6 hesap aksı
  assert.equal(stmRes.stair.designAxisIds.length, 6);
  assert.equal(stmRes.stair.areas.length, 3); // KOL1, SAHANLIK, KOL2

  // 2) Özel Rota merdiveni
  const routeRes = placeStairFromCatalogOrRoute(bus, {
    id: "stair-m02",
    name: "M02",
    floorId: "floor-0",
    creationMode: "route",
    routePolygonM: [
      { x: 5, y: 0 },
      { x: 8, y: 0 },
      { x: 8, y: 3.5 },
      { x: 5, y: 3.5 },
    ],
    origin: { x: 5, y: 0 },
    edgeSupports: [
      { edgeIndex: 0, condition: "fixed", connectedElementId: null },
      { edgeIndex: 2, condition: "pinned", connectedElementId: null },
    ],
    analysisMode: "independent",
    calcAxisCount: 4,
  });
  assert.equal(routeRes.stair.creationMode, "route");
  assert.equal(routeRes.stair.stmTemplateName, null);
  assert.equal(routeRes.calcAxes.length, 4);
  assert.equal(routeRes.stair.analysisMode, "independent");

  // 3) Modeless mesnet güncellemesi
  const updated = assignStairEdgeSupports(
    bus,
    "stair-m01",
    [
      { edgeIndex: 0, condition: "connectedToElement", connectedElementId: "wall-p1" },
      { edgeIndex: 2, condition: "fixed", connectedElementId: null },
    ],
    "withStructure",
  );
  assert.equal(updated.edgeSupports.length, 2);
  assert.equal(updated.edgeSupports[0]!.connectedElementId, "wall-p1");

  // Negatif: 6'dan fazla hesap aksı reddedilir
  assert.throws(
    () =>
      placeStairFromCatalogOrRoute(bus, {
        id: "stair-too-many",
        name: "M_BAD",
        floorId: "floor-0",
        creationMode: "stmTemplate",
        stmTemplateName: "merdiven7.stm",
        origin: { x: 0, y: 0 },
        calcAxisCount: 7,
      }),
    /0 ile 6 arasında/i,
  );

  // Negatif: Geçersiz .stm şablon adı reddedilir
  assert.throws(
    () =>
      placeStairFromCatalogOrRoute(bus, {
        id: "stair-bad-stm",
        name: "M_BAD_STM",
        floorId: "floor-0",
        creationMode: "stmTemplate",
        stmTemplateName: "merdiven999.stm",
        origin: { x: 0, y: 0 },
      }),
    /Geçersiz merdiven şablonu/i,
  );

  // Negatif: Tüm kenarlar serbest (mesnetsiz) bırakılamaz
  assert.throws(
    () =>
      assignStairEdgeSupports(
        bus,
        "stair-m01",
        [{ edgeIndex: 0, condition: "free", connectedElementId: null }],
        "independent",
      ),
    /en az bir kenar mesnetlenmelidir/i,
  );
});
