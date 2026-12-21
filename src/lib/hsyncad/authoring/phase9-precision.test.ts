import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import {
  createEmptyDocumentV2,
  knownFact,
  type ColumnEntityV2,
  type FloorV2,
  type HorizontalOpeningEntityV2,
  type SlabEntityV2,
} from "../document-v2";
import { encodeCp1254 } from "../ide-import/cp1254";
import { sealIdeCarrierHeader, validateIdeCarrier } from "../ide-import/ide-binary-codec";
import {
  buildSemanticExportIR,
  compileDocumentToIde10,
  compileDocumentToIde11,
  verifyCompiledIdeBytes,
  verifyCrossVersionEquivalence,
} from "./index";

const FIXED_TIMESTAMP = 1765654306;

function createPhase9BaseDocument() {
  const doc = createEmptyDocumentV2({
    documentId: "phase9-precision-base",
    name: "Faz 9 Hassasiyet Testi",
    floorHeightM: 3.0,
    concreteGrade: "C25/30",
  });
  const s = doc.graph.analysisSettings.tabs.tbdySeismic;
  s.ss = knownFact(0.75, "user", "accepted");
  s.s1 = knownFact(0.21, "user", "accepted");
  s.sds = knownFact(0.9, "user", "accepted");
  s.sd1 = knownFact(0.315, "user", "accepted");
  s.soilClass = knownFact("ZC", "user", "accepted");
  s.bks = knownFact(3, "user", "accepted");
  s.importanceI = knownFact(1.0, "user", "accepted");
  s.rCoefficientX = knownFact(8, "user", "accepted");
  s.rCoefficientY = knownFact(8, "user", "accepted");
  s.dCoefficientX = knownFact(3, "user", "accepted");
  s.dCoefficientY = knownFact(3, "user", "accepted");
  s.liveLoadParticipationN = knownFact(0.3, "user", "accepted");
  s.spectrumId = knownFact("DSF1", "user", "accepted");
  s.latitude = knownFact(39.92, "user", "accepted");
  s.longitude = knownFact(32.85, "user", "accepted");
  doc.graph.analysisSettings.tabs.foundationSoil.koKnM3 = knownFact(3000 * 9.80665, "user", "accepted");
  doc.graph.analysisSettings.tabs.foundationSoil.qtKnM2 = knownFact(50 * 9.80665, "user", "accepted");
  doc.graph.rcParameters.dialogs.coverExposure.exposureClass = knownFact("XC2", "user", "accepted");
  return doc;
}

function findColumnAfterColorOffset(bytes: Uint8Array, name: string): number {
  const nameBytes = encodeCp1254(`${name}\0`);
  const needle = new Uint8Array(4 + nameBytes.length + 4);
  const ndv = new DataView(needle.buffer);
  ndv.setUint32(0, nameBytes.length, true);
  needle.set(nameBytes, 4);
  ndv.setUint32(4 + nameBytes.length, 1000000004, true);
  outer: for (let i = 100_000; i + needle.length <= bytes.length; i++) {
    for (let j = 0; j < needle.length; j++) {
      if (bytes[i + j] !== needle[j]) continue outer;
    }
    return i + needle.length;
  }
  return -1;
}

describe("Faz 9 Dalga-2A — İkili Düzeltmeler & Gramer Kapanışları (T-F9.2B-1)", () => {
  it("1. L-Poligon Kolon (S8 = 0.2700 m²): 0x200 çember bayrağı kapalı, rect/circle korunur; 0x200 enjeksiyonu REDDEDİLİR", () => {
    const doc = createPhase9BaseDocument();
    const floorId = doc.graph.floors[0]!.id;
    const matId = doc.graph.materials[0]!.id;

    // K5 S8 L-poligon (60×60 cm, 30 cm bacak -> A = 0.60² - 0.30² = 0.2700 m²)
    const colS8: ColumnEntityV2 = {
      id: "col-s8-lpoly",
      nativeId: null,
      kind: "column",
      name: "S8",
      floorId,
      materialId: matId,
      layer: "Kolon",
      sectionKind: "polygon",
      position: { x: 12.0, y: 8.0 },
      bM: 0.6,
      hM: 0.6,
      polygonPointsM: [
        { x: 0.15, y: 0.15 },
        { x: -0.45, y: 0.15 },
        { x: -0.45, y: -0.15 },
        { x: -0.15, y: -0.15 },
        { x: -0.15, y: -0.45 },
        { x: 0.15, y: -0.45 },
      ],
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

    const colS1Rect: ColumnEntityV2 = {
      ...colS8,
      id: "col-s1-rect",
      name: "S1",
      sectionKind: "rect",
      position: { x: 0, y: 0 },
      bM: 0.4,
      hM: 0.6,
      polygonPointsM: undefined,
    };

    const colS5Circ: ColumnEntityV2 = {
      ...colS8,
      id: "col-s5-circ",
      name: "S5",
      sectionKind: "circle",
      position: { x: 4.5, y: 4.0 },
      bM: 0.5,
      hM: 0.5,
      diameterM: 0.5,
      polygonPointsM: undefined,
    };

    doc.graph.columns = [colS1Rect, colS5Circ, colS8];
    const ir = buildSemanticExportIR(doc);

    const r10 = compileDocumentToIde10(doc, { fixedTimestamp: FIXED_TIMESTAMP });
    const r11 = compileDocumentToIde11(doc, { fixedTimestamp: FIXED_TIMESTAMP });
    assert.equal(r10.ok, true, JSON.stringify(r10.diagnostics));
    assert.equal(r11.ok, true, JSON.stringify(r11.diagnostics));
    assert.ok(r10.bytes && r11.bytes);

    const v10 = verifyCompiledIdeBytes(r10.bytes, { expectedFormat: "ide10", expectedIr: ir });
    const v11 = verifyCompiledIdeBytes(r11.bytes, { expectedFormat: "ide11", expectedIr: ir });
    assert.equal(v10.ok, true, JSON.stringify(v10.issues));
    assert.equal(v11.ok, true, JSON.stringify(v11.issues));

    for (const [label, rep, bytes] of [
      ["v10", v10, r10.bytes] as const,
      ["v11", v11, r11.bytes] as const,
    ]) {
      const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
      const s8 = rep.elements.find((e) => e.name === "S8");
      const s5 = rep.elements.find((e) => e.name === "S5");
      const s1 = rep.elements.find((e) => e.name === "S1");
      assert.ok(s8?.columnMeta, `${label} S8 columnMeta okunmalı`);
      assert.ok(s5?.columnMeta, `${label} S5 columnMeta okunmalı`);
      assert.ok(s1?.columnMeta, `${label} S1 columnMeta okunmalı`);

      // S8 L-poligon: 0x200 çember bayrağı KAPALI, hasLocalProfile=1, alan = 0.2700 m²
      assert.equal(s8.columnMeta.isCircleFlagSet, false, `${label} S8 0x200 çember bayrağı kapalı olmalı`);
      assert.equal(s8.columnMeta.sectionFlags & 0x200, 0, `${label} S8 flags & 0x200 === 0`);
      assert.equal(s8.columnMeta.hasLocalProfile, true, `${label} S8 yerel profil korunmalı`);
      assert.ok(
        Math.abs(s8.columnMeta.polygonAreaM2 - 0.27) <= 1e-4,
        `${label} S8 alan 0.2700 m² olmalı, okunan=${s8.columnMeta.polygonAreaM2}`,
      );

      // S5 Dairesel kolon: 0x200 çember bayrağı AÇIK (0x7e0), 25 nokta
      assert.equal(s5.columnMeta.isCircleFlagSet, true, `${label} S5 daire bayrağı açık olmalı`);
      assert.equal(s5.columnMeta.sectionFlags, 0x7e0, `${label} S5 flags=0x7e0`);
      assert.equal(s5.points.length, 25);

      // S1 Dikdörtgen kolon: 0x520, hasLocalProfile=0, alan = 0.24 m²
      assert.equal(s1.columnMeta.isCircleFlagSet, false);
      assert.equal(s1.columnMeta.sectionFlags, 0x520);
      assert.equal(s1.columnMeta.hasLocalProfile, false);
      assert.ok(Math.abs(s1.columnMeta.polygonAreaM2 - 0.24) <= 1e-4);

      const acS8 = findColumnAfterColorOffset(bytes, "S8");
      assert.ok(acS8 > 0);
      assert.equal(dv.getUint32(acS8 + 12, true) & 0x200, 0);
    }

    const eq = verifyCrossVersionEquivalence(r10.bytes, r11.bytes);
    assert.equal(eq.ok, true, JSON.stringify(eq.mismatches));

    // Negatif çürütme: S8 üzerine 0x200 çember biti enjekte edilip CRC mühürlendiğinde REDDEDİLİR
    const tampered = new Uint8Array(r11.bytes);
    const acS8 = findColumnAfterColorOffset(tampered, "S8");
    assert.ok(acS8 > 0);
    const tdv = new DataView(tampered.buffer);
    tdv.setUint32(acS8 + 12, tdv.getUint32(acS8 + 12, true) | 0x200, true);
    const carrier = validateIdeCarrier(r11.bytes);
    sealIdeCarrierHeader(tampered, {
      formatVersion: carrier.formatVersion,
      encodedFlag: carrier.encodedFlag,
    });
    const negRep = verifyCompiledIdeBytes(tampered, { expectedFormat: "ide11", expectedIr: ir });
    assert.equal(negRep.ok, false, "0x200 çember bayrağı enjekte edilen L-poligon reddedilmeli");
    assert.ok(negRep.issues.some((i) => i.code === "SEMANTIC_MISMATCH"));
  });

  it("2. v11 Kolon R4: rect, circle ve polygon kolonların donatı ofsetleri (+85..+177) & dsLockFlag (+2) yazılır ve geri okunur", () => {
    const doc = createPhase9BaseDocument();
    const floorId = doc.graph.floors[0]!.id;
    const matId = doc.graph.materials[0]!.id;

    doc.graph.rebarPool.tabs.column.allowedDiametersMm = knownFact([18], "user", "accepted");
    doc.graph.rebarPool.tabs.column.preferredStirrupDiaMm = knownFact(10, "user", "accepted");
    doc.graph.rebarPool.tabs.column.maxSpacingM = knownFact(0.15, "user", "accepted");

    doc.graph.columns = [
      {
        id: "col-r4-rect",
        nativeId: null,
        kind: "column",
        name: "S01",
        floorId,
        materialId: matId,
        layer: "Kolon",
        sectionKind: "rect",
        position: { x: 0, y: 0 },
        bM: 0.4,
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
      },
      {
        id: "col-r4-circ",
        nativeId: null,
        kind: "column",
        name: "S02",
        floorId,
        materialId: matId,
        layer: "Kolon",
        sectionKind: "circle",
        position: { x: 5, y: 0 },
        bM: 0.5,
        hM: 0.5,
        diameterM: 0.5,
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

    const r11 = compileDocumentToIde11(doc, { fixedTimestamp: FIXED_TIMESTAMP });
    assert.equal(r11.ok, true, JSON.stringify(r11.diagnostics));
    assert.ok(r11.bytes);

    const v11 = verifyCompiledIdeBytes(r11.bytes, { expectedFormat: "ide11" });
    assert.equal(v11.ok, true, JSON.stringify(v11.issues));

    const s01 = v11.elements.find((e) => e.name === "S01");
    const s02 = v11.elements.find((e) => e.name === "S02");
    assert.ok(s01?.rebar && s01.rebar.kind === "column", "v11 S01 kolon R4 geri okunmalı");
    assert.equal(s01.rebar.barDiaMm, 18);
    assert.equal(s01.rebar.majorCount, 6);
    assert.equal(s01.rebar.minorCount, 4);
    assert.equal(s01.rebar.stirrupDiaMm, 10);
    assert.deepEqual(s01.rebar.stirrupSpacingCm, [15, 10, 10]);
    assert.equal(s01.rebar.crosstieDiaMm, 10);
    assert.equal(s01.columnMeta?.dsLockFlag, 0);

    assert.ok(s02?.rebar && s02.rebar.kind === "column", "v11 S02 dairesel kolon R4 geri okunmalı");
    assert.equal(s02.rebar.barDiaMm, 18);
    assert.equal(s02.rebar.majorCount, 6);
    assert.equal(s02.rebar.minorCount, 0);
    assert.equal(s02.rebar.stirrupDiaMm, 10);
    assert.deepEqual(s02.rebar.stirrupSpacingCm, [15, 10, 10]);
    assert.equal(s02.rebar.crosstieDiaMm, 10);
  });

  it("3. Tip-13 Döşeme Boşluğu: 1.10×1.10 (1.21 m²) ve 6-köşeli L-boşluk gerçek konturla yazılır (0.60×0.60 hatası kapalı); bozulursa REDDEDİLİR", () => {
    const doc = createPhase9BaseDocument();
    const floorId = doc.graph.floors[0]!.id;
    const matId = doc.graph.materials[0]!.id;

    const slab: SlabEntityV2 = {
      id: "slab-d01",
      nativeId: null,
      kind: "slab",
      slabSystem: "plate",
      name: "D01",
      floorId,
      materialId: matId,
      layer: "Döşeme",
      contour: [
        { x: 0, y: 0 },
        { x: 6, y: 0 },
        { x: 6, y: 5 },
        { x: 0, y: 5 },
      ],
      boundaryElementIds: [],
      thicknessM: 0.15,
      topOffsetM: 0,
      cantileverEdges: [],
      deadFinishLoadKnM2: knownFact(1.5, "user", "accepted"),
      liveLoadKnM2: knownFact(2.0, "user", "accepted"),
      designAxisIds: [],
      openingIds: ["hole-shaft-110", "hole-l6"],
      rebarLockDS: { mode: "auto" },
      dwgProvenance: null,
    };

    const shaft110: HorizontalOpeningEntityV2 = {
      id: "hole-shaft-110",
      nativeId: null,
      kind: "opening",
      ownerKind: "slab",
      name: "SB1",
      floorId,
      hostId: slab.id,
      polygonM: [
        { x: 2.0, y: 1.5 },
        { x: 3.1, y: 1.5 },
        { x: 3.1, y: 2.6 },
        { x: 2.0, y: 2.6 },
      ],
      openingRebar: {
        enabled: true,
        barDiameterMm: 14,
        barCountPerSide: 3,
        anchorageLengthM: 0.5,
        diagonalBarsEnabled: true,
      },
      minEdgeClearanceM: 0.25,
      affectsPunchingPerimeter: false,
      dwgProvenance: null,
    };

    const lHole6Pt: HorizontalOpeningEntityV2 = {
      id: "hole-l6",
      nativeId: null,
      kind: "opening",
      ownerKind: "slab",
      name: "SB2",
      floorId,
      hostId: slab.id,
      // 1.0×1.0 - 0.4×0.4 = 0.84 m²
      polygonM: [
        { x: 4.0, y: 1.0 },
        { x: 5.0, y: 1.0 },
        { x: 5.0, y: 1.6 },
        { x: 4.6, y: 1.6 },
        { x: 4.6, y: 2.0 },
        { x: 4.0, y: 2.0 },
      ],
      openingRebar: {
        enabled: true,
        barDiameterMm: 12,
        barCountPerSide: 2,
        anchorageLengthM: 0.5,
        diagonalBarsEnabled: true,
      },
      minEdgeClearanceM: 0.25,
      affectsPunchingPerimeter: false,
      dwgProvenance: null,
    };

    doc.graph.slabs = [slab];
    doc.graph.openings = [shaft110, lHole6Pt];
    const ir = buildSemanticExportIR(doc);

    const r10 = compileDocumentToIde10(doc, { fixedTimestamp: FIXED_TIMESTAMP });
    const r11 = compileDocumentToIde11(doc, { fixedTimestamp: FIXED_TIMESTAMP });
    assert.equal(r10.ok, true, JSON.stringify(r10.diagnostics));
    assert.equal(r11.ok, true, JSON.stringify(r11.diagnostics));
    assert.ok(r10.bytes && r11.bytes);

    const v10 = verifyCompiledIdeBytes(r10.bytes, { expectedFormat: "ide10", expectedIr: ir });
    const v11 = verifyCompiledIdeBytes(r11.bytes, { expectedFormat: "ide11", expectedIr: ir });
    assert.equal(v10.ok, true, JSON.stringify(v10.issues));
    assert.equal(v11.ok, true, JSON.stringify(v11.issues));

    for (const [label, rep] of [["v10", v10] as const, ["v11", v11] as const]) {
      const holes = rep.elements.filter((e) => e.primitiveType === 13);
      assert.equal(holes.length, 2, `${label} 2 boşluk geri okunmalı`);
      const h4 = holes.find((h) => h.points.length === 4);
      const h6 = holes.find((h) => h.points.length === 6);
      assert.ok(h4?.slabHoleMeta, `${label} 4-köşeli 1.10×1.10 boşluk okunmalı`);
      assert.ok(h6?.slabHoleMeta, `${label} 6-köşeli L-boşluk okunmalı`);
      assert.ok(
        Math.abs((h4.slabHoleMeta.innerPolygonAreaM2 ?? 0) - 1.21) <= 1e-4,
        `${label} iç kontur alanı 1.2100 m² olmalı, okunan=${h4.slabHoleMeta.innerPolygonAreaM2}`,
      );
      assert.equal(h4.slabHoleMeta.rebarDiaMm, 14);
      assert.equal(h4.slabHoleMeta.rebarCount, 3);
      assert.ok(
        Math.abs((h6.slabHoleMeta.innerPolygonAreaM2 ?? 0) - 0.84) <= 1e-4,
        `${label} 6-köşe iç kontur alanı 0.8400 m² olmalı, okunan=${h6.slabHoleMeta.innerPolygonAreaM2}`,
      );
    }

    const eq = verifyCrossVersionEquivalence(r10.bytes, r11.bytes);
    assert.equal(eq.ok, true, JSON.stringify(eq.mismatches));

    // Negatif çürütme: v11 Tip-13 iç poligonunu eski 0.60×0.60'a bozup CRC mühürle -> SEMANTIC_MISMATCH
    const tampered = new Uint8Array(r11.bytes);
    const tdv = new DataView(tampered.buffer);
    let patched = false;
    for (let i = 100_000; i + 105 < tampered.length; i++) {
      if (
        tdv.getUint32(i, true) === 4 &&
        Math.abs(tdv.getFloat64(i + 4, true) - 2.0) < 1e-9 &&
        Math.abs(tdv.getFloat64(i + 12, true) - 1.5) < 1e-9 &&
        Math.abs(tdv.getFloat64(i + 20, true) - 3.1) < 1e-9
      ) {
        const fakePts = [
          [1.95, 1.95],
          [2.55, 1.95],
          [2.55, 2.55],
          [1.95, 2.55],
        ] as const;
        for (let k = 0; k < 4; k++) {
          tdv.setFloat64(i + 4 + k * 16, fakePts[k]![0], true);
          tdv.setFloat64(i + 4 + k * 16 + 8, fakePts[k]![1], true);
        }
        patched = true;
        break;
      }
    }
    assert.equal(patched, true, "Tip-13 iç poligon ofseti bulunmalı");
    const carrier = validateIdeCarrier(r11.bytes);
    sealIdeCarrierHeader(tampered, {
      formatVersion: carrier.formatVersion,
      encodedFlag: carrier.encodedFlag,
    });
    const negRep = verifyCompiledIdeBytes(tampered, { expectedFormat: "ide11", expectedIr: ir });
    assert.equal(negRep.ok, false, "0.60×0.60'a bozulmuş Tip-13 reddedilmeli");
    assert.ok(negRep.issues.some((i) => i.code === "SEMANTIC_MISMATCH"));
  });

  it("4. KAYIT-KAT #2 & DTS/BYS Kapanışı: kat-bazlı HYK (0.6/0.3/0.8), rijit kat X/Y, asansör makine dairesi ve DTS/BYS hem v10 hem v11 doğrulanır", () => {
    const doc = createPhase9BaseDocument();
    const f0: FloorV2 = {
      ...doc.graph.floors[0]!,
      id: "fl-bodrum",
      name: "Bodrum Kat",
      index: 0,
      elevationM: -3.0,
      heightM: 3.0,
      isBasement: true,
      isRigidX: true,
      isRigidY: true,
      isElevatorMachineRoom: false,
      liveLoadParticipationN: knownFact(0.6, "user", "accepted"),
    };
    const f1: FloorV2 = {
      id: "fl-zemin",
      nativeId: null,
      name: "Zemin Kat",
      index: 1,
      elevationM: 0.0,
      heightM: 3.2,
      architecturalOffsetM: 0,
      isRigidX: false,
      isRigidY: false,
      isBasement: false,
      isElevatorMachineRoom: false,
      liveLoadParticipationN: knownFact(0.3, "user", "accepted"),
    };
    const f2: FloorV2 = {
      id: "fl-normal1",
      nativeId: null,
      name: "1. Normal Kat",
      index: 2,
      elevationM: 3.2,
      heightM: 3.0,
      architecturalOffsetM: 0,
      isRigidX: false,
      isRigidY: false,
      isBasement: false,
      isElevatorMachineRoom: true,
      liveLoadParticipationN: knownFact(0.8, "user", "accepted"),
    };
    doc.graph.floors = [f0, f1, f2];
    const s = doc.graph.analysisSettings.tabs.tbdySeismic;
    s.bks = knownFact(2, "user", "accepted");
    s.dts = knownFact("2a", "user", "accepted");
    s.bys = knownFact(6, "user", "accepted");

    const ir = buildSemanticExportIR(doc);
    const r10 = compileDocumentToIde10(doc, { fixedTimestamp: FIXED_TIMESTAMP });
    const r11 = compileDocumentToIde11(doc, { fixedTimestamp: FIXED_TIMESTAMP });
    assert.equal(r10.ok, true, JSON.stringify(r10.diagnostics));
    assert.equal(r11.ok, true, JSON.stringify(r11.diagnostics));
    assert.ok(r10.bytes && r11.bytes);

    const v10 = verifyCompiledIdeBytes(r10.bytes, { expectedFormat: "ide10", expectedIr: ir });
    const v11 = verifyCompiledIdeBytes(r11.bytes, { expectedFormat: "ide11", expectedIr: ir });
    assert.equal(v10.ok, true, JSON.stringify(v10.issues));
    assert.equal(v11.ok, true, JSON.stringify(v11.issues));

    for (const [label, rep] of [["v10", v10] as const, ["v11", v11] as const]) {
      assert.equal(rep.floors.length, 3);
      assert.ok(Math.abs(rep.floors[0]!.liveLoadParticipationN - 0.6) < 1e-6, `${label} Kat 0 HYK=0.6`);
      assert.ok(Math.abs(rep.floors[1]!.liveLoadParticipationN - 0.3) < 1e-6, `${label} Kat 1 HYK=0.3`);
      assert.ok(Math.abs(rep.floors[2]!.liveLoadParticipationN - 0.8) < 1e-6, `${label} Kat 2 HYK=0.8`);
      assert.equal(rep.r3?.rigidFloorOrdinalX, 0, `${label} rigidX=0`);
      assert.equal(rep.r3?.rigidFloorOrdinalY, 0, `${label} rigidY=0`);
      assert.equal(rep.r3?.elevatorMachineRoomOrdinal, 2, `${label} asansör=2`);
      assert.equal(rep.r3?.bks, 2);
    }

    const eq = verifyCrossVersionEquivalence(r10.bytes, r11.bytes);
    assert.equal(eq.ok, true, JSON.stringify(eq.mismatches));

    // Negatif: geçersiz DTS / BYS / kat HYK aralığı reddedilir
    const badDtsDoc = createPhase9BaseDocument();
    badDtsDoc.graph.analysisSettings.tabs.tbdySeismic.dts = knownFact("9z", "user", "accepted");
    const badDts = compileDocumentToIde11(badDtsDoc, { strictLossless: true });
    assert.equal(badDts.ok, false);
    assert.ok(badDts.diagnostics.some((d) => d.code === "INVALID_R3_DTS_VALUE"));

    const badBysDoc = createPhase9BaseDocument();
    badBysDoc.graph.analysisSettings.tabs.tbdySeismic.bys = knownFact(12, "user", "accepted");
    const badBys = compileDocumentToIde11(badBysDoc, { strictLossless: true });
    assert.equal(badBys.ok, false);
    assert.ok(badBys.diagnostics.some((d) => d.code === "INVALID_R3_BYS_VALUE"));

    const badHykDoc = createPhase9BaseDocument();
    badHykDoc.graph.floors[0]!.liveLoadParticipationN = knownFact(1.5, "user", "accepted");
    const badHyk = compileDocumentToIde11(badHykDoc, { strictLossless: true });
    assert.equal(badHyk.ok, false);
    assert.ok(badHyk.diagnostics.some((d) => d.code === "INVALID_FLOOR_HYK"));
  });

  it("5. v11 16-Sekme R4 Donatı Havuzu (58 RebarColumnList): tüm sekmeler v11'e yazılıp geri okunur; v10 dürüstçe bloklu kalır", () => {
    const doc = createPhase9BaseDocument();
    const tabs = doc.graph.rebarPool.tabs;
    tabs.beam.allowedDiametersMm = knownFact([12, 14], "user", "accepted");
    tabs.beam.preferredStirrupDiaMm = knownFact(8, "user", "accepted");
    tabs.column.allowedDiametersMm = knownFact([14, 16], "user", "accepted");
    tabs.column.preferredStirrupDiaMm = knownFact(10, "user", "accepted");
    tabs.slab.allowedDiametersMm = knownFact([8, 10], "user", "accepted");
    tabs.shearWall.allowedDiametersMm = knownFact([10, 14], "user", "accepted");
    tabs.shearWall.preferredStirrupDiaMm = knownFact(8, "user", "accepted");
    tabs.raft.allowedDiametersMm = knownFact([14, 16], "user", "accepted");
    tabs.continuousFoundation.allowedDiametersMm = knownFact([12, 14], "user", "accepted");
    tabs.isolatedFoundation.allowedDiametersMm = knownFact([14], "user", "accepted");
    tabs.tieBeam.allowedDiametersMm = knownFact([12, 14], "user", "accepted");
    tabs.stair.allowedDiametersMm = knownFact([10, 12], "user", "accepted");
    tabs.ribbedSlab.allowedDiametersMm = knownFact([10, 14], "user", "accepted");
    tabs.pile.allowedDiametersMm = knownFact([16, 18], "user", "accepted");
    tabs.retainingWall.allowedDiametersMm = knownFact([14, 16], "user", "accepted");

    const ir = buildSemanticExportIR(doc);
    const r11 = compileDocumentToIde11(doc, { fixedTimestamp: FIXED_TIMESTAMP });
    assert.equal(r11.ok, true, JSON.stringify(r11.diagnostics));
    assert.ok(r11.bytes);

    const v11 = verifyCompiledIdeBytes(r11.bytes, { expectedFormat: "ide11", expectedIr: ir });
    assert.equal(v11.ok, true, JSON.stringify(v11.issues));
    assert.ok(v11.v11RebarPoolLists && v11.v11RebarPoolLists.length === 58, "58 RebarColumnList geri okunmalı");

    const lists = v11.v11RebarPoolLists;
    // Kiriş (#00..#03 boyuna, #04 etriye)
    assert.deepEqual(lists[0], [12, 14]);
    assert.deepEqual(lists[4], [8]);
    // Temel Bağ Kirişi (#07..#10)
    assert.deepEqual(lists[7], [12, 14]);
    // Döşeme (#12..#15)
    assert.deepEqual(lists[12], [8, 10]);
    assert.deepEqual(lists[15], [8, 10]);
    // Nervür-Kaset (#16..#19)
    assert.deepEqual(lists[16], [10, 14]);
    // Radye (#22..#25)
    assert.deepEqual(lists[22], [14, 16]);
    // Kolon (#26..#27 boyuna, #28 etriye)
    assert.deepEqual(lists[26], [14, 16]);
    assert.deepEqual(lists[28], [10]);
    // Perde (#30..#31 boyuna, #32 etriye)
    assert.deepEqual(lists[30], [10, 14]);
    assert.deepEqual(lists[32], [8]);
    // Sürekli Temel (#36) & Tekil Temel (#43) & Merdiven (#44) & Kazık (#48) & İstinat (#50)
    assert.deepEqual(lists[36], [12, 14]);
    assert.deepEqual(lists[43], [14]);
    assert.deepEqual(lists[44], [10, 12]);
    assert.deepEqual(lists[48], [16, 18]);
    assert.deepEqual(lists[50], [14, 16]);

    // v10: kanıtlanmamış 16-sekme (slab, stair, vb.) v11 baytları kopyalanmadan dürüstçe bloklanır
    const r10Blocked = compileDocumentToIde10(doc, { strictLossless: true, fixedTimestamp: FIXED_TIMESTAMP });
    assert.equal(r10Blocked.ok, false);
    assert.ok(r10Blocked.diagnostics.some((d) => d.code === "UNVERIFIED_R4_REBAR_POOL_TAB"));
  });

  it("6. Mimari izolasyon: independent-verifier.ts yasak authoring writer/template/compile importu içermez", () => {
    const src = readFileSync("src/lib/hsyncad/authoring/independent-verifier.ts", "utf8");
    assert.equal(/from\s+["']\.\/writers\//.test(src), false);
    assert.equal(/from\s+["']\.\/templates\//.test(src), false);
    assert.equal(/from\s+["']\.\/compile-/.test(src), false);
    assert.equal(/from\s+["']\.\/relocation-engine/.test(src), false);
  });
});
