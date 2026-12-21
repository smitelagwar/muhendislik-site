import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import {
  CommandBus,
  EXACT_TF_TO_KN,
  createEmptyDocumentV2,
  createShearWallOpeningV2,
  knownFact,
  type BeamEntityV2,
  type ColumnEntityV2,
  type ContinuousFoundationV2,
  type DocumentCommandV2,
  type HsyncadDocumentV2,
  type IsolatedFoundationV2,
  type OpeningEntityV2,
  type RaftFoundationV2,
  type ShearWallEntityV2,
  type StairEntityV2,
  type TieBeamFoundationV2,
} from "../document-v2";
import { buildDraftDocumentFromDxf } from "../dwg-ingest/index";
import { encodeCp1254 } from "../ide-import/cp1254";
import { sealIdeCarrierHeader, verifyIdeHeaderChecksum } from "../ide-import/ide-binary-codec";
import { parseIde10 } from "../ide-import/index";
import { computeSiteCoefficients } from "../tbdy-wizard/index";
import {
  countNonEmptyF9ResultStreams,
  scanBackboneForbiddenLeaks,
  sha256BytesHex,
} from "./backbone-loader";
import {
  buildSemanticExportIR,
  compileDocumentToIde10,
  compileDocumentToIde11,
  verifyCompiledIdeBytes,
  verifyCrossVersionEquivalence,
} from "./index";
import {
  V10_CONT_FOOTING_12_OFFSETS,
  V10_FOUNDATION_TEMPLATE_SIZES,
  V10_STAIR_40_OFFSETS,
  loadV10FoundationTemplate,
} from "./templates/v10-foundation-templates";
import {
  V10_DIO_TAIL_REL_END,
  V10_PANEL_TEMPLATE_SIZES,
  loadV10PanelTemplate,
} from "./templates/v10-panel-templates";
import {
  V10_LINE_LOAD_TAIL_OFFSETS,
  V10_SLAB_TEMPLATE_SIZES,
  loadV10SlabTemplate,
} from "./templates/v10-slab-templates";
import { buildLinearLoad36Record } from "./writers/linear-load-36-writer";
import { buildPadFooting28Record } from "./writers/pad-footing-28-writer";
import { buildTieBeam15Record } from "./writers/tie-beam-15-writer";

const FIXED_TIMESTAMP = 1765810000;

function createBaseV10ParityDoc(name = "Faz 9 v10 Parite Testi"): HsyncadDocumentV2 {
  const doc = createEmptyDocumentV2({
    documentId: "phase9-v10-parity",
    name,
    floorHeightM: 3.0,
    concreteGrade: "C25/30",
  });
  const s = doc.graph.analysisSettings.tabs.tbdySeismic;
  s.ss = knownFact(0.85, "user", "accepted");
  s.s1 = knownFact(0.24, "user", "accepted");
  s.sds = knownFact(1.02, "user", "accepted");
  s.sd1 = knownFact(0.36, "user", "accepted");
  s.soilClass = knownFact("ZC", "user", "accepted");
  s.bks = knownFact(3, "user", "accepted");
  s.importanceI = knownFact(1.0, "user", "accepted");
  s.rCoefficientX = knownFact(7, "user", "accepted");
  s.rCoefficientY = knownFact(7, "user", "accepted");
  s.dCoefficientX = knownFact(2.5, "user", "accepted");
  s.dCoefficientY = knownFact(2.5, "user", "accepted");
  s.liveLoadParticipationN = knownFact(0.3, "user", "accepted");
  s.spectrumId = knownFact("DSF1", "user", "accepted");
  s.latitude = knownFact(38.4237, "user", "accepted");
  s.longitude = knownFact(27.1428, "user", "accepted");
  doc.graph.analysisSettings.tabs.foundationSoil.koKnM3 = knownFact(2500 * EXACT_TF_TO_KN, "user", "accepted");
  doc.graph.analysisSettings.tabs.foundationSoil.qtKnM2 = knownFact(25 * EXACT_TF_TO_KN, "user", "accepted");
  doc.graph.rcParameters.dialogs.coverExposure.exposureClass = knownFact("XC2", "user", "accepted");
  return doc;
}

function buildMiniK5ThreeStoryDoc(): HsyncadDocumentV2 {
  const k = 1000;
  const sc = (m: number): number => Number((m * k).toFixed(3));
  const pairs: Array<[number, string | number]> = [];
  const push = (code: number, val: string | number): void => {
    pairs.push([code, val]);
  };
  const rectVerts = (cx: number, cy: number, w: number, h: number) => [
    { x: cx - w / 2, y: cy - h / 2 },
    { x: cx + w / 2, y: cy - h / 2 },
    { x: cx + w / 2, y: cy + h / 2 },
    { x: cx - w / 2, y: cy + h / 2 },
  ];

  push(0, "SECTION");
  push(2, "HEADER");
  push(9, "$ACADVER");
  push(1, "AC1027");
  push(9, "$MEASUREMENT");
  push(70, 1);
  push(9, "$INSUNITS");
  push(70, 4);
  push(0, "ENDSEC");

  push(0, "SECTION");
  push(2, "TABLES");
  push(0, "TABLE");
  push(2, "LAYER");
  const layers = ["AKS", "KOLON", "PERDE", "PENCERE", "KIRIS", "DIS_DUVAR", "SAFT", "MERDIVEN"];
  for (let i = 0; i < layers.length; i++) {
    push(0, "LAYER");
    push(2, layers[i]!);
    push(70, 0);
    push(62, i + 1);
  }
  push(0, "ENDTAB");
  push(0, "ENDSEC");

  push(0, "SECTION");
  push(2, "ENTITIES");
  let handle = 100;
  const nextHandle = (): string => `K5V${(++handle).toString(16).toUpperCase()}`;
  const addLine = (layer: string, x1: number, y1: number, x2: number, y2: number): void => {
    push(0, "LINE");
    push(5, nextHandle());
    push(8, layer);
    push(10, sc(x1));
    push(20, sc(y1));
    push(11, sc(x2));
    push(21, sc(y2));
  };
  const addPoly = (layer: string, pts: ReadonlyArray<{ x: number; y: number }>): void => {
    push(0, "LWPOLYLINE");
    push(5, nextHandle());
    push(8, layer);
    push(90, pts.length);
    push(70, 1);
    for (const pt of pts) {
      push(10, sc(pt.x));
      push(20, sc(pt.y));
    }
  };
  const addCircle = (layer: string, cx: number, cy: number, r: number): void => {
    push(0, "CIRCLE");
    push(5, nextHandle());
    push(8, layer);
    push(10, sc(cx));
    push(20, sc(cy));
    push(40, sc(r));
  };
  const addText = (layer: string, x: number, y: number, text: string): void => {
    push(0, "TEXT");
    push(5, nextHandle());
    push(8, layer);
    push(10, sc(x));
    push(20, sc(y));
    push(40, sc(0.28));
    push(1, text);
  };

  const xs = [0, 4.2, 8.7, 13.5];
  const ys = [0, 4.8, 9.2];
  const vLabels = ["A", "B", "C", "D"];
  const hLabels = ["1", "2", "3"];
  for (let i = 0; i < xs.length; i++) {
    addLine("AKS", xs[i]!, -1.2, xs[i]!, ys[2]! + 1.2);
    addCircle("AKS", xs[i]!, ys[2]! + 1.65, 0.35);
    addText("AKS", xs[i]!, ys[2]! + 1.65, vLabels[i]!);
  }
  for (let j = 0; j < ys.length; j++) {
    addLine("AKS", -1.2, ys[j]!, xs[3]! + 1.2, ys[j]!);
    addCircle("AKS", -1.65, ys[j]!, 0.35);
    addText("AKS", -1.65, ys[j]!, hLabels[j]!);
  }

  // Kolonlar: dikdörtgen + dairesel Ø50 @ B2 + L-poligon @ D3
  addPoly("KOLON", rectVerts(xs[0]!, ys[0]!, 0.4, 0.4));
  addPoly("KOLON", rectVerts(xs[1]!, ys[0]!, 0.4, 0.55));
  addPoly("KOLON", rectVerts(xs[2]!, ys[0]!, 0.35, 0.55));
  addPoly("KOLON", rectVerts(xs[3]!, ys[0]!, 0.4, 0.4));
  addCircle("KOLON", xs[1]!, ys[1]!, 0.25);
  addPoly("KOLON", rectVerts(xs[2]!, ys[1]!, 0.35, 0.55));
  addPoly("KOLON", rectVerts(xs[3]!, ys[1]!, 0.4, 0.4));
  addPoly("KOLON", rectVerts(xs[0]!, ys[2]!, 0.4, 0.4));
  addPoly("KOLON", rectVerts(xs[2]!, ys[2]!, 0.4, 0.4));
  addPoly("KOLON", [
    { x: xs[3]! + 0.15, y: ys[2]! + 0.15 },
    { x: xs[3]! - 0.45, y: ys[2]! + 0.15 },
    { x: xs[3]! - 0.45, y: ys[2]! - 0.15 },
    { x: xs[3]! - 0.15, y: ys[2]! - 0.15 },
    { x: xs[3]! - 0.15, y: ys[2]! - 0.45 },
    { x: xs[3]! + 0.15, y: ys[2]! - 0.45 },
  ]);

  // 2 Perde + 2 Pencere (3 katta 6×Tip-18 DIO!)
  addPoly("PERDE", rectVerts(xs[0]!, 4.8 + 1.8, 0.25, 3.6));
  addPoly("PERDE", rectVerts(4.2 + 1.8, ys[2]!, 3.6, 0.25));
  addPoly("PENCERE", rectVerts(xs[0]!, 4.8 + 1.8, 0.3, 0.7));
  addPoly("PENCERE", rectVerts(4.2 + 1.8, ys[2]!, 0.7, 0.3));

  // Dış duvarlar (10580 tuğla duvar yükü), Şaft (Tip-13), Merdiven (3×Tip-40)
  addLine("DIS_DUVAR", xs[0]!, ys[0]!, xs[3]!, ys[0]!);
  addLine("DIS_DUVAR", xs[0]!, ys[0]!, xs[0]!, ys[1]!);
  addLine("DIS_DUVAR", xs[3]!, ys[0]!, xs[3]!, ys[2]!);
  addPoly("SAFT", rectVerts((xs[1]! + xs[2]!) / 2, (ys[0]! + ys[1]!) / 2, 1.1, 1.1));
  addPoly("MERDIVEN", rectVerts(xs[2]! + 2.25, (ys[1]! + ys[2]!) / 2, 2.0, 2.8));

  push(0, "ENDSEC");
  push(0, "EOF");
  const dxfText = `${pairs.flatMap(([c, v]) => [String(c), String(v)]).join("\n")}\n`;

  const draft = buildDraftDocumentFromDxf(dxfText, {
    documentId: "k5-v10-parity-3story",
    projectName: "K5 3 Katli V10 V11 Parite Binasi",
    revisionTag: "rev-f9",
    floors: [
      { name: "Zemin Kat", heightM: 3.2 },
      { name: "1. Normal Kat", heightM: 3.0 },
      { name: "2. Normal Kat", heightM: 3.0 },
    ],
    siteData: null,
  });

  const next = structuredClone(draft.document);
  const site = computeSiteCoefficients("ZD", 1.15, 0.31);
  const koKnM3 = 2400 * EXACT_TF_TO_KN;
  const qtKnM2 = 22 * EXACT_TF_TO_KN;
  const tbdy = next.graph.analysisSettings.tabs.tbdySeismic;
  tbdy.ss = knownFact(1.15, "user", "accepted");
  tbdy.s1 = knownFact(0.31, "user", "accepted");
  tbdy.soilClass = knownFact("ZD", "user", "accepted");
  tbdy.sds = knownFact(site.sds, "user", "accepted");
  tbdy.sd1 = knownFact(site.sd1, "user", "accepted");
  tbdy.bks = knownFact(3, "user", "accepted");
  tbdy.importanceI = knownFact(1.0, "user", "accepted");
  tbdy.liveLoadParticipationN = knownFact(0.3, "user", "accepted");
  tbdy.rCoefficientX = knownFact(7, "user", "accepted");
  tbdy.rCoefficientY = knownFact(6, "user", "accepted");
  tbdy.dCoefficientX = knownFact(2.5, "user", "accepted");
  tbdy.dCoefficientY = knownFact(2.5, "user", "accepted");
  tbdy.dts = knownFact("1", "document", "accepted");
  tbdy.bys = knownFact(7, "document", "accepted");
  tbdy.spectrumId = knownFact("DSF1", "user", "accepted");
  tbdy.latitude = knownFact(38.4237, "user", "accepted");
  tbdy.longitude = knownFact(27.1428, "user", "accepted");
  tbdy.wizardCompleted = knownFact(true, "user", "accepted");

  next.graph.analysisSettings.tabs.foundationSoil.koKnM3 = knownFact(koKnM3, "user", "accepted");
  next.graph.analysisSettings.tabs.foundationSoil.qtKnM2 = knownFact(qtKnM2, "user", "accepted");
  next.graph.analysisSettings.tabs.foundationSoil.soilClass = knownFact("ZD", "user", "accepted");
  next.graph.rcParameters.dialogs.coverExposure.exposureClass = knownFact("XC2", "user", "accepted");
  next.graph.foundations = next.graph.foundations.map((f) => {
    if (f.foundationKind === "raft") {
      const raft: RaftFoundationV2 = {
        ...f,
        subgradeReactionKoKnM3: knownFact(koKnM3, "user", "accepted"),
        bearingCapacityQtKnM2: knownFact(qtKnM2, "user", "accepted"),
      };
      return raft;
    }
    return f;
  });

  // Radye boşluğu da ekle (K5 tam kapsama)
  const zeminFloor = next.graph.floors[0]!;
  const raft = next.graph.foundations.find((f) => f.foundationKind === "raft");
  if (raft) {
    const raftHole: OpeningEntityV2 = {
      id: "op-k5-raft-hole",
      nativeId: null,
      kind: "opening",
      ownerKind: "raft",
      hostId: raft.id,
      floorId: zeminFloor.id,
      name: "RB01",
      polygonM: [
        { x: 5.5, y: 1.5 },
        { x: 6.7, y: 1.5 },
        { x: 6.7, y: 2.7 },
        { x: 5.5, y: 2.7 },
      ],
      minEdgeClearanceM: 0.3,
      affectsPunchingPerimeter: true,
      openingRebar: {
        enabled: true,
        barDiameterMm: 14,
        barCountPerSide: 2,
        anchorageLengthM: 0.6,
        diagonalBarsEnabled: false,
      },
      dwgProvenance: null,
    };
    next.graph.openings.push(raftHole);
  }

  // Pencere boşluklarını TBDY 7.6.9 uyumlu 70x55 cm yap
  const bus = new CommandBus(next);
  const cmds: DocumentCommandV2[] = [];
  for (const op of bus.getDocument().graph.openings) {
    if (op.ownerKind === "shearWall") {
      const editedOp = createShearWallOpeningV2({
        id: op.id,
        name: op.name,
        floorId: op.floorId,
        hostId: op.hostId,
        uOffsetM: op.uOffsetM,
        vBottomM: 1.35,
        widthM: 0.7,
        heightM: 0.55,
      });
      cmds.push({
        type: "UpsertEntity",
        entity: editedOp,
      });
    }
  }
  const beams = bus.getDocument().graph.beams;
  if (beams[0]) {
    const bm: BeamEntityV2 = { ...beams[0], bM: 0.3, hM: 0.6 };
    cmds.push({ type: "UpsertEntity", entity: bm });
  }
  if (cmds.length > 0) {
    bus.applyCommand({ type: "BatchCommands", label: "K5 düzeltme", commands: cmds });
  }
  return bus.getDocument();
}

describe("Faz 9 Dalga-2B — 4 Yeni Kanıtlı Yerel .ide10 (201091) Yazıcısı (T-F9.2B-2)", () => {
  it("1. prim=12 Sürekli Temel (.ide10): tekil derleme, CRC, parseIde10, independent-verifier ve O4 eşitliği", () => {
    const doc = createBaseV10ParityDoc("V10 Surekli Temel");
    const floorId = doc.graph.floors[0]!.id;
    const matId = doc.graph.materials[0]!.id;
    const tk01: ContinuousFoundationV2 = {
      id: "fnd-tk01",
      nativeId: null,
      kind: "foundation",
      foundationKind: "continuous",
      name: "TK01",
      floorId,
      materialId: matId,
      layer: "S. Temel",
      start: { x: 0, y: 0 },
      end: { x: 5.5, y: 0 },
      widthM: 0.7,
      heightM: 0.75,
      eccentricityM: 0.05,
      ampatmanLeftM: 0.25,
      ampatmanRightM: 0.3,
      rebarLockDS: { mode: "auto" },
      dwgProvenance: null,
    };
    doc.graph.foundations.push(tk01);

    const r10 = compileDocumentToIde10(doc, { strictLossless: true, fixedTimestamp: FIXED_TIMESTAMP });
    const r11 = compileDocumentToIde11(doc, { strictLossless: true, fixedTimestamp: FIXED_TIMESTAMP });
    assert.equal(r10.ok, true, JSON.stringify(r10.diagnostics));
    assert.equal(r11.ok, true, JSON.stringify(r11.diagnostics));
    assert.ok(r10.bytes && r11.bytes);
    assert.equal(r10.coverageReport.continuousFootingsCompiled, 1);
    assert.equal(r10.coverageReport.omittedElements.length, 0);
    assert.equal(verifyIdeHeaderChecksum(r10.bytes).valid, true);

    const ir = buildSemanticExportIR(doc);
    const v10 = verifyCompiledIdeBytes(r10.bytes, {
      expectedFormat: "ide10",
      expectedIr: ir,
      expectedSymbolTable: r10.symbolTable,
    });
    assert.equal(v10.ok, true, JSON.stringify(v10.issues));
    const tk = v10.elements.find((e) => e.primitiveType === 12);
    assert.ok(tk?.continuousFootingMeta);
    assert.equal(tk.name, "TK01");
    assert.equal(tk.layerId, 1);
    assert.ok(Math.abs(tk.continuousFootingMeta.heightM - 0.75) < 1e-6);
    assert.ok(Math.abs(tk.continuousFootingMeta.stemWidthM - 0.7) < 1e-6);
    assert.ok(Math.abs(tk.continuousFootingMeta.bentAngleDeg - 60) < 1e-6);
    assert.ok(Math.abs(tk.continuousFootingMeta.cantileversAndSteps6x[2]! - 0.25) < 1e-6);
    assert.ok(Math.abs(tk.continuousFootingMeta.cantileversAndSteps6x[5]! - 0.3) < 1e-6);

    // Donör ST01 etiketi sızmamış olmalı
    const latin1 = Buffer.from(r10.bytes).toString("latin1");
    assert.equal(latin1.includes("ST01 60/60"), false, "Donör ST01 60/60 etiketi sızmamalıdır.");

    const o4 = verifyCrossVersionEquivalence(r10.bytes, r11.bytes);
    assert.equal(o4.ok, true, JSON.stringify(o4.mismatches));
  });

  it("2. prim=18 IDE_DIO_ENTITY Perde Boşluğu (.ide10): kapı (v=0) + pencere (v>0), çift yönlü bağ, O4 ve negatif çürütme", () => {
    const doc = createBaseV10ParityDoc("V10 Perde Boslugu DIO");
    const floorId = doc.graph.floors[0]!.id;
    const matId = doc.graph.materials[0]!.id;

    const wall: ShearWallEntityV2 = {
      id: "wall-p01",
      nativeId: null,
      kind: "shearWall",
      name: "P01",
      floorId,
      materialId: matId,
      layer: "Perde",
      start: { x: 0, y: 0 },
      end: { x: 5.0, y: 0 },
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
    const door = createShearWallOpeningV2({
      id: "op-k01",
      name: "K01",
      floorId,
      hostId: wall.id,
      uOffsetM: 0.5,
      vBottomM: 0,
      widthM: 1.0,
      heightM: 2.1,
    });
    const win = createShearWallOpeningV2({
      id: "op-pn01",
      name: "PN01",
      floorId,
      hostId: wall.id,
      uOffsetM: 2.5,
      vBottomM: 1.1,
      widthM: 1.2,
      heightM: 0.9,
    });
    doc.graph.shearWalls.push(wall);
    doc.graph.openings.push(door, win);

    const r10 = compileDocumentToIde10(doc, { strictLossless: true, fixedTimestamp: FIXED_TIMESTAMP });
    const r11 = compileDocumentToIde11(doc, { strictLossless: true, fixedTimestamp: FIXED_TIMESTAMP });
    assert.equal(r10.ok, true, JSON.stringify(r10.diagnostics));
    assert.equal(r11.ok, true, JSON.stringify(r11.diagnostics));
    assert.ok(r10.bytes && r11.bytes);
    assert.equal(r10.coverageReport.wallOpeningsCompiled, 2);

    const ir = buildSemanticExportIR(doc);
    const v10 = verifyCompiledIdeBytes(r10.bytes, {
      expectedFormat: "ide10",
      expectedIr: ir,
      expectedSymbolTable: r10.symbolTable,
    });
    assert.equal(v10.ok, true, JSON.stringify(v10.issues));

    const p01 = v10.elements.find((e) => e.primitiveType === 17);
    const k01 = v10.elements.find((e) => e.primitiveType === 18 && e.name === "K01");
    const pn01 = v10.elements.find((e) => e.primitiveType === 18 && e.name === "PN01");
    assert.ok(p01 && k01?.dioMeta && pn01?.dioMeta);
    assert.deepEqual(p01.relations, [k01.nativeId, pn01.nativeId]);
    assert.equal(k01.dioMeta.ownerNativeId, p01.nativeId);
    assert.equal(k01.dioMeta.openingKind, "door_v0");
    assert.equal(k01.dioMeta.sillElevationM, 0);
    assert.ok(Math.abs((k01.dioMeta.openingWidthM ?? 0) - 1.0) < 1e-6);
    assert.ok(Math.abs((k01.dioMeta.openingHeightM ?? 0) - 2.1) < 1e-6);
    assert.ok(Math.abs((k01.dioMeta.hostThicknessM ?? 0) - 0.25) < 1e-6);

    assert.equal(pn01.dioMeta.ownerNativeId, p01.nativeId);
    assert.equal(pn01.dioMeta.openingKind, "window_vPos");
    assert.ok(Math.abs(pn01.dioMeta.sillElevationM - 1.1) < 1e-6);
    assert.ok(Math.abs((pn01.dioMeta.openingWidthM ?? 0) - 1.2) < 1e-6);
    assert.ok(Math.abs((pn01.dioMeta.openingHeightM ?? 0) - 0.9) < 1e-6);
    assert.ok(Math.abs((pn01.dioMeta.hostThicknessM ?? 0) - 0.25) < 1e-6);

    const o4 = verifyCrossVersionEquivalence(r10.bytes, r11.bytes);
    assert.equal(o4.ok, true, JSON.stringify(o4.mismatches));

    // Negatif çürütme: v10 DIO ownerNativeId'yi (refsList2[0]) bozup CRC mühürle -> SYMBOL_MISMATCH!
    const corrupted = new Uint8Array(r10.bytes);
    const dv = new DataView(corrupted.buffer, corrupted.byteOffset, corrupted.byteLength);
    const k01Needle = encodeCp1254("K01\0");
    let patched = false;
    for (let i = 100_000; i + 4 + k01Needle.length + 4 <= corrupted.length; i++) {
      if (
        dv.getUint32(i, true) === k01Needle.length &&
        k01Needle.every((b, idx) => corrupted[i + 4 + idx] === b) &&
        dv.getUint32(i + 4 + k01Needle.length, true) === 1000000003
      ) {
        // v10'da isim başlangıcı i'den önce: bbox(16) + 1(flag) + refsList2(4 + 4) = i - 25 civarı;
        // doğrudan geriye doğru wall.nativeId (p01.nativeId) değerini ara ve boz!
        for (let back = i - 4; back >= Math.max(88, i - 64); back--) {
          if (dv.getUint32(back, true) === p01.nativeId && dv.getUint32(back - 4, true) === 1) {
            dv.setUint32(back, p01.nativeId + 999, true);
            patched = true;
            break;
          }
        }
        break;
      }
    }
    assert.equal(patched, true, "v10 DIO ownerNativeId ofseti bulunup bozulabilmelidir.");
    sealIdeCarrierHeader(corrupted, { formatVersion: 201091, encodedFlag: 0 });
    const badReport = verifyCompiledIdeBytes(corrupted, { expectedFormat: "ide10" });
    assert.equal(badReport.ok, false);
    assert.ok(
      badReport.issues.some((iss) => iss.code === "SYMBOL_MISMATCH"),
      `Beklenen SYMBOL_MISMATCH yok: ${JSON.stringify(badReport.issues)}`,
    );
  });

  it("3. prim=36 10030 Çizgisel Döşeme Yükü (.ide10): 167 B kayıt, G/Q kgf/m, parseIde10 ve O4 eşitliği", () => {
    const doc = createBaseV10ParityDoc("V10 Cizgisel Yuk 10030");
    const floorId = doc.graph.floors[0]!.id;

    doc.graph.loads.push(
      {
        id: "load-g-1",
        kind: "load",
        name: "Bölme Duvar G",
        floorId,
        targetEntityId: "slab-virtual",
        route: "10030",
        loadCase: "G",
        lineSegmentM: { start: { x: 1.0, y: 2.0 }, end: { x: 5.0, y: 2.0 } },
        magnitudeSI: knownFact(0.5 * EXACT_TF_TO_KN, "user", "accepted"),
        unitSI: "kN/m",
        causeId: "partition-line-v10",
      },
      {
        id: "load-q-1",
        kind: "load",
        name: "Bölme Duvar Q",
        floorId,
        targetEntityId: "slab-virtual",
        route: "10030",
        loadCase: "Q",
        lineSegmentM: { start: { x: 1.0, y: 2.0 }, end: { x: 5.0, y: 2.0 } },
        magnitudeSI: knownFact(0.15 * EXACT_TF_TO_KN, "user", "accepted"),
        unitSI: "kN/m",
        causeId: "partition-line-v10",
      },
    );

    const ir = buildSemanticExportIR(doc);
    assert.equal(ir.linearLoads10030.length, 1);
    const llSym = {
      elementId: ir.linearLoads10030[0]!.id,
      kind: "linearLoad10030" as const,
      name: "",
      floorId,
      floorOrdinal: 0,
      nativeId: 500036,
      primitiveType: 36,
      layerSymbolKey: "layer:Standart",
      layerId: 1,
      lineTypeSymbolKey: "linetype:CONTINUOUS",
    };
    const rawV10 = buildLinearLoad36Record(ir.linearLoads10030[0]!, llSym, false, FIXED_TIMESTAMP);
    assert.equal(rawV10.byteLength, 167, "v10 prim=36 kaydı tam 167 B (118 B başlık + 49 B kuyruk) olmalıdır.");

    const r10 = compileDocumentToIde10(doc, { strictLossless: true, fixedTimestamp: FIXED_TIMESTAMP });
    const r11 = compileDocumentToIde11(doc, { strictLossless: true, fixedTimestamp: FIXED_TIMESTAMP });
    assert.equal(r10.ok, true, JSON.stringify(r10.diagnostics));
    assert.equal(r11.ok, true, JSON.stringify(r11.diagnostics));
    assert.ok(r10.bytes && r11.bytes);
    assert.equal(r10.coverageReport.linearLoads10030Compiled, 1);

    const v10 = verifyCompiledIdeBytes(r10.bytes, {
      expectedFormat: "ide10",
      expectedIr: ir,
      expectedSymbolTable: r10.symbolTable,
    });
    assert.equal(v10.ok, true, JSON.stringify(v10.issues));
    const llEl = v10.elements.find((e) => e.primitiveType === 36);
    assert.ok(llEl?.linearLoadMeta);
    assert.ok(Math.abs(llEl.linearLoadMeta.deadKgfPerM - 500) < 1e-4);
    assert.ok(Math.abs(llEl.linearLoadMeta.liveKgfPerM - 150) < 1e-4);

    const o4 = verifyCrossVersionEquivalence(r10.bytes, r11.bytes);
    assert.equal(o4.ok, true, JSON.stringify(o4.mismatches));
  });

  it("4. prim=40 Merdiven (.ide10): kalınlık, dönüş, mesnet, hareketli yük, parseIde10 ve O4 eşitliği", () => {
    const doc = createBaseV10ParityDoc("V10 Merdiven");
    const floorId = doc.graph.floors[0]!.id;
    const matId = doc.graph.materials[0]!.id;

    const stair: StairEntityV2 = {
      id: "stair-m01",
      nativeId: null,
      kind: "stair",
      name: "M01",
      floorId,
      materialId: matId,
      layer: "Merdiven",
      creationMode: "stmTemplate",
      stmTemplateName: "U_STAIR_DEFAULT",
      routePolygonM: null,
      origin: { x: 4.5, y: 3.2 },
      rotationRad: Math.PI / 2,
      slabThicknessM: 0.18,
      mainBarDiaMm: 14,
      smartConnect2323: false,
      analysisMode: "withStructure",
      areas: [
        {
          id: "stair-area-1",
          name: "Kol 1",
          role: "flight",
          liveLoadKnM2: knownFact(3.5, "user", "accepted"),
          deadFinishLoadKnM2: knownFact(1.5, "user", "accepted"),
          riserCount: 8,
          riseM: 0.175,
          treadM: 0.28,
        },
      ],
      edgeSupports: [
        { edgeIndex: 0, condition: "free", connectedElementId: null },
        { edgeIndex: 1, condition: "fixed", connectedElementId: null },
      ],
      designAxisIds: [],
      rebarLockDS: { mode: "auto" },
      dwgProvenance: null,
    };
    doc.graph.stairs.push(stair);

    const r10 = compileDocumentToIde10(doc, { strictLossless: true, fixedTimestamp: FIXED_TIMESTAMP });
    const r11 = compileDocumentToIde11(doc, { strictLossless: true, fixedTimestamp: FIXED_TIMESTAMP });
    assert.equal(r10.ok, true, JSON.stringify(r10.diagnostics));
    assert.equal(r11.ok, true, JSON.stringify(r11.diagnostics));
    assert.ok(r10.bytes && r11.bytes);
    assert.equal(r10.coverageReport.stairsCompiled, 1);

    const ir = buildSemanticExportIR(doc);
    const v10 = verifyCompiledIdeBytes(r10.bytes, {
      expectedFormat: "ide10",
      expectedIr: ir,
      expectedSymbolTable: r10.symbolTable,
    });
    assert.equal(v10.ok, true, JSON.stringify(v10.issues));
    const m01 = v10.elements.find((e) => e.primitiveType === 40);
    assert.ok(m01?.stairMeta);
    assert.equal(m01.name, "M01");
    assert.ok(Math.abs(m01.stairMeta.thicknessM - 0.18) < 1e-6);
    assert.ok(Math.abs(m01.stairMeta.rotationDeg - 90) < 1e-5);
    assert.equal(m01.stairMeta.supportModes12[0], 1);
    assert.equal(m01.stairMeta.supportModes12[1], 0);
    assert.ok(Math.abs(m01.points[0]!.x - 4.5) < 1e-6 && Math.abs(m01.points[0]!.y - 3.2) < 1e-6);

    const o4 = verifyCrossVersionEquivalence(r10.bytes, r11.bytes);
    assert.equal(o4.ok, true, JSON.stringify(o4.mismatches));
  });

  it("5. Birleşik 4 Yeni .ide10 Tipi (prim=12 + 18 + 36 + 40): deterministik CRC + parseIde10 + O4 eşitliği", () => {
    const doc = createBaseV10ParityDoc("V10 All4 Combined");
    const floorId = doc.graph.floors[0]!.id;
    const matId = doc.graph.materials[0]!.id;

    const wall: ShearWallEntityV2 = {
      id: "wall-p01",
      nativeId: null,
      kind: "shearWall",
      name: "P01",
      floorId,
      materialId: matId,
      layer: "Perde",
      start: { x: 0, y: 0 },
      end: { x: 5, y: 0 },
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
    const dio = createShearWallOpeningV2({
      id: "op-pb01",
      name: "PB01",
      floorId,
      hostId: wall.id,
      uOffsetM: 1.9,
      vBottomM: 0.9,
      widthM: 1.2,
      heightM: 1.2,
    });
    const tk: ContinuousFoundationV2 = {
      id: "fnd-tk01",
      nativeId: null,
      kind: "foundation",
      foundationKind: "continuous",
      name: "TK01",
      floorId,
      materialId: matId,
      layer: "S. Temel",
      start: { x: 0, y: -3 },
      end: { x: 5, y: -3 },
      widthM: 0.6,
      heightM: 0.65,
      eccentricityM: 0,
      ampatmanLeftM: 0.2,
      ampatmanRightM: 0.2,
      rebarLockDS: { mode: "auto" },
      dwgProvenance: null,
    };
    const stair: StairEntityV2 = {
      id: "stair-m01",
      nativeId: null,
      kind: "stair",
      name: "M01",
      floorId,
      materialId: matId,
      layer: "Merdiven",
      creationMode: "stmTemplate",
      stmTemplateName: "U_STAIR_DEFAULT",
      routePolygonM: null,
      origin: { x: 8, y: 2 },
      rotationRad: 0,
      slabThicknessM: 0.16,
      mainBarDiaMm: 14,
      smartConnect2323: false,
      analysisMode: "withStructure",
      areas: [],
      edgeSupports: [],
      designAxisIds: [],
      rebarLockDS: { mode: "auto" },
      dwgProvenance: null,
    };
    doc.graph.shearWalls.push(wall);
    doc.graph.openings.push(dio);
    doc.graph.foundations.push(tk);
    doc.graph.stairs.push(stair);
    doc.graph.loads.push({
      id: "load-10030-g",
      kind: "load",
      name: "Yük G",
      floorId,
      targetEntityId: "slab-virtual",
      route: "10030",
      loadCase: "G",
      lineSegmentM: { start: { x: 0, y: 3 }, end: { x: 4, y: 3 } },
      magnitudeSI: knownFact(1.0 * EXACT_TF_TO_KN, "user", "accepted"),
      unitSI: "kN/m",
      causeId: "all4-line-g",
    });

    const r10A = compileDocumentToIde10(doc, { strictLossless: true, fixedTimestamp: FIXED_TIMESTAMP });
    const r10B = compileDocumentToIde10(doc, { strictLossless: true, fixedTimestamp: FIXED_TIMESTAMP });
    const r11 = compileDocumentToIde11(doc, { strictLossless: true, fixedTimestamp: FIXED_TIMESTAMP });
    assert.equal(r10A.ok, true, JSON.stringify(r10A.diagnostics));
    assert.equal(r10B.ok, true);
    assert.equal(r11.ok, true, JSON.stringify(r11.diagnostics));
    assert.ok(r10A.bytes && r10B.bytes && r11.bytes);
    assert.equal(r10A.sha256, r10B.sha256, ".ide10 derlemesi deterministik olmalıdır.");
    assert.equal(r10A.coverageReport.omittedElements.length, 0);

    // parseIde10 doğrudan geri-okuma (P01 perde + Tip 18 DIO + Tip 40 merdiven çözüldü; Tür 12 unsupported)
    const ab = new ArrayBuffer(r10A.bytes.byteLength);
    new Uint8Array(ab).set(r10A.bytes);
    const parsed = parseIde10(ab, "v10_all4_combined.ide10");
    assert.equal(parsed.elements.length, 3); // P01 perde + Tip 18 wallOpening + Tip 40 stair
    assert.equal(parsed.coverage.byType.wallOpening, 1);
    assert.equal(parsed.coverage.byType.stair, 1);
    assert.equal(parsed.coverage.unsupportedTypes["Tür 12"], 1);
    assert.equal(parsed.coverage.unsupportedTypes["Tür 18"] ?? 0, 0);

    const o4 = verifyCrossVersionEquivalence(r10A.bytes, r11.bytes);
    assert.equal(o4.ok, true, JSON.stringify(o4.mismatches));
  });

  it("6. Dürüst Kapılar Korunur: 3 korpussuz tip (prim=15 Bağ Kirişi, prim=28 Tekil Temel, 4431 Toprak Yükü) .ide10'da hâlâ BLOKLANIR", () => {
    const doc = createBaseV10ParityDoc("V10 Durust 3 Kapi");
    const floorId = doc.graph.floors[0]!.id;
    const matId = doc.graph.materials[0]!.id;

    doc.graph.columns.push({
      id: "col-s01",
      nativeId: null,
      kind: "column",
      name: "S01",
      floorId,
      materialId: matId,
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
    });
    const pad: IsolatedFoundationV2 = {
      id: "fnd-t01",
      nativeId: null,
      kind: "foundation",
      foundationKind: "isolated",
      name: "T01",
      floorId,
      materialId: matId,
      layer: "Tekil Temel",
      columnId: "col-s01",
      position: { x: 0, y: 0 },
      lxM: 1.6,
      lyM: 1.4,
      heightM: 0.5,
      rotationRad: 0,
      rebarLockDS: { mode: "auto" },
      dwgProvenance: null,
    };
    const tie: TieBeamFoundationV2 = {
      id: "fnd-bk01",
      nativeId: null,
      kind: "foundation",
      foundationKind: "tieBeam",
      name: "BK01",
      floorId,
      materialId: matId,
      layer: "Bağ Kirişi",
      start: { x: 0, y: 0 },
      end: { x: 4, y: 0 },
      bM: 0.35,
      hM: 0.5,
      topOffsetM: 0,
      rebarLockDS: { mode: "auto" },
      dwgProvenance: null,
    };
    const soilWall: ShearWallEntityV2 = {
      id: "wall-p01-soil",
      nativeId: null,
      kind: "shearWall",
      name: "P01",
      floorId,
      materialId: matId,
      layer: "Perde",
      start: { x: 0, y: 4 },
      end: { x: 4, y: 4 },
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
      isBasementPerimeter: false,
      soilWaterLoad4431: {
        globalTopElevationM: 2.5,
        drySoilUnitWeightKnM3: knownFact(18, "user", "accepted"),
        saturatedSoilUnitWeightKnM3: knownFact(20, "user", "accepted"),
        waterTableElevationM: knownFact(1.0, "user", "accepted"),
        surchargeKnM2: knownFact(10, "user", "accepted"),
        earthPressureCoeffK0: knownFact(0.5, "user", "accepted"),
        side: "left",
      },
      rebarLockDS: { mode: "auto" },
      dwgProvenance: null,
    };
    doc.graph.foundations.push(pad, tie);
    doc.graph.shearWalls.push(soilWall);

    const blocked = compileDocumentToIde10(doc, { strictLossless: true, fixedTimestamp: FIXED_TIMESTAMP });
    assert.equal(blocked.ok, false);
    assert.equal(blocked.bytes, null);
    for (const code of [
      "UNVERIFIED_V10_TIE_BEAM",
      "UNVERIFIED_V10_PAD_FOOTING",
      "UNVERIFIED_V10_WALL_SOIL_LOAD_4431",
    ]) {
      assert.ok(
        blocked.diagnostics.some((d) => d.code === code && d.severity === "error"),
        `Korunması gereken dürüst kapı eksik: ${code}`,
      );
    }

    // strictLossless=false -> v11 baytları kopyalanmaz (pad/tie=0, 4431 loadCount=0)
    const warned = compileDocumentToIde10(doc, { strictLossless: false, fixedTimestamp: FIXED_TIMESTAMP });
    assert.equal(warned.ok, true);
    assert.ok(warned.bytes);
    assert.equal(warned.coverageReport.padFootingsCompiled, 0);
    assert.equal(warned.coverageReport.tieBeamsCompiled, 0);
    const v10 = verifyCompiledIdeBytes(warned.bytes, { expectedFormat: "ide10" });
    assert.equal(v10.ok, true, JSON.stringify(v10.issues));
    assert.equal(v10.elements.find((e) => e.primitiveType === 17)?.wallMeta?.soilLoadCount, 0);

    // Doğrudan writer negatif çağrıları
    const dummyTieSym = {
      elementId: "dummy-tie",
      kind: "tieBeam" as const,
      name: "BK01",
      floorId,
      floorOrdinal: 0,
      nativeId: 500099,
      primitiveType: 15,
      layerSymbolKey: "layer:Bağ Kirişi",
      layerId: 103,
      lineTypeSymbolKey: "linetype:CONTINUOUS",
    };
    const dummyPadSym = {
      elementId: "dummy-pad",
      kind: "padFooting" as const,
      name: "T01",
      floorId,
      floorOrdinal: 0,
      nativeId: 500098,
      primitiveType: 28,
      layerSymbolKey: "layer:Tekil Temel",
      layerId: 66,
      lineTypeSymbolKey: "linetype:CONTINUOUS",
    };
    assert.throws(
      () => buildTieBeam15Record(tie, dummyTieSym, false, 201091, FIXED_TIMESTAMP),
      /UNVERIFIED_V10_TIE_BEAM/,
    );
    assert.throws(
      () => buildPadFooting28Record(pad, dummyPadSym, 500001, false, 201091, FIXED_TIMESTAMP),
      /UNVERIFIED_V10_PAD_FOOTING/,
    );
  });

  it("7. 4 Gömülü v10 Şablonunun Hijyen & İzomorfik Doğrulaması (0 PII, 0 C25 TEST, 0 F9, 0 dangling ID, 0 node: import)", () => {
    const dio = loadV10PanelTemplate("dioTail");
    const ll = loadV10SlabTemplate("lineLoadTail");
    const cont = loadV10FoundationTemplate("continuousFooting12Tail");
    const stair = loadV10FoundationTemplate("stair40Tail");

    assert.equal(dio.byteLength, V10_PANEL_TEMPLATE_SIZES.dioTail);
    assert.equal(ll.byteLength, V10_SLAB_TEMPLATE_SIZES.lineLoadTail);
    assert.equal(cont.byteLength, V10_FOUNDATION_TEMPLATE_SIZES.continuousFooting12Tail);
    assert.equal(stair.byteLength, V10_FOUNDATION_TEMPLATE_SIZES.stair40Tail);

    // Kanıtlı faz9-grammar.json SHA-256 eşleşmeleri
    assert.equal(sha256BytesHex(dio), "2557cac0a1768dafb98f0c5940be3379de15e862406fa32593d2006ceb80c82d");
    assert.equal(sha256BytesHex(ll), "cf371ef4b1fc6f06e3207c0203ba22994a9c0ef8459be69b09b8410b08fc2855");
    assert.equal(sha256BytesHex(cont), "c964f058cf623e2b2940981ebb6f78aa0f415dd726ac6328ba737638c743089e");
    assert.equal(sha256BytesHex(stair), "ae54af640382fa92076aa43e66d22fddd9394a0be5a3776be9ccfcae95834fa0");

    // Kanıtlı ofset sabitleri
    assert.equal(V10_DIO_TAIL_REL_END.positionOffset, -423);
    assert.equal(V10_DIO_TAIL_REL_END.positionAlignMode, -415);
    assert.equal(V10_DIO_TAIL_REL_END.openingWidth, -411);
    assert.equal(V10_DIO_TAIL_REL_END.openingHeight, -403);
    assert.equal(V10_DIO_TAIL_REL_END.hostThickness, -371);
    assert.equal(V10_LINE_LOAD_TAIL_OFFSETS.deadKgfPerM, 33);
    assert.equal(V10_LINE_LOAD_TAIL_OFFSETS.liveKgfPerM, 41);
    assert.equal(V10_CONT_FOOTING_12_OFFSETS.heightM, 85);
    assert.equal(V10_CONT_FOOTING_12_OFFSETS.stemWidthM, 189);
    assert.equal(V10_STAIR_40_OFFSETS.thicknessM, 627);
    assert.equal(V10_STAIR_40_OFFSETS.heightM, 667);
    assert.equal(V10_STAIR_40_OFFSETS.rotationDeg, 381513);
    assert.equal(V10_STAIR_40_OFFSETS.substreamMagic, 395595);

    const piiRegex = /C:\\Users\\|\\Desktop\\|fatih|yildirim|mustafa|selvi|suheyla|kara|arzu|C25.*TEST/i;
    for (const [label, buf] of [
      ["dioTail", dio],
      ["lineLoadTail", ll],
      ["continuousFooting12Tail", cont],
      ["stair40Tail", stair],
    ] as const) {
      const padded = new Uint8Array(88 + buf.byteLength);
      padded.set(buf, 88);
      assert.deepEqual(scanBackboneForbiddenLeaks(padded), [], `${label} yasak sızıntı içermemelidir.`);
      assert.equal(countNonEmptyF9ResultStreams(padded), 0, `${label} dolu F9 akışı içermemelidir.`);
      const latin1 = Buffer.from(buf).toString("latin1");
      assert.equal(piiRegex.test(latin1), false, `${label} PII / C25 TEST içermemelidir.`);
      // Dangling donör nativeId taraması (a_blok 0x005f0000..0x0060ffff & selvi host 6480367/6562006 = 0)
      // Not: stair40Tail (suheyla_kara.ide10 kaynaklı, a_blok dışı) 304 KB 3B mesh float verisi içerdiğinden
      // a_blok aralığı taraması a_blok/fatih/selvi şablonları için uygulanır; stair40Tail için afterSub 28 B sıfır ve
      // 201091 boş alt-akış magic'i doğrulanır.
      const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
      if (label === "stair40Tail") {
        assert.equal(dv.getUint32(395595, true), 201091);
        assert.equal(dv.getUint32(395599, true), 15);
        assert.equal(dv.getUint32(395603, true), 4);
        for (let z = 395622; z < buf.byteLength; z++) {
          assert.equal(buf[z], 0, `stair40Tail afterSub @${z} sıfır olmalıdır.`);
        }
      } else {
        for (let i = 0; i <= buf.byteLength - 4; i++) {
          const val = dv.getUint32(i, true);
          assert.notEqual(val, 6480367, `${label} @${i} dangling selvi2 host ID (6480367)`);
          assert.notEqual(val, 6562006, `${label} @${i} dangling selvi1 host ID (6562006)`);
          // dioTail @38376 = 01 01 + (@38378 u32(95) = layerId 95) hizasız sınır hariç 0x005f0000..0x0060ffff yok
          const isDioLayer95Boundary =
            label === "dioTail" && i === 38376 && dv.getUint32(38378, true) === 95;
          if (!isDioLayer95Boundary) {
            assert.equal(
              val >= 0x005f0000 && val <= 0x0060ffff,
              false,
              `${label} @${i} dangling a_blok ID: 0x${val.toString(16)}`,
            );
          }
        }
      }
    }

    // İzomorfik tarayıcı uyumu: şablon dosyalarında node: importu veya fs/Buffer çağrısı olmamalı
    const tplDir = path.join(process.cwd(), "src", "lib", "hsyncad", "authoring", "templates");
    for (const fileName of [
      "v10-panel-templates.ts",
      "v10-slab-templates.ts",
      "v10-foundation-templates.ts",
      "v10-stair-40-data.ts",
    ]) {
      const src = readFileSync(path.join(tplDir, fileName), "utf8");
      assert.equal(/from\s+["']node:/.test(src), false, `${fileName} node: importu içermemelidir.`);
      assert.equal(/\brequire\s*\(/.test(src), false, `${fileName} require() içermemelidir.`);
    }
  });

  it("8. K5 3 Katlı Kör Bina Çift-Hedef strictLossless=true: HEM .ide11 HEM .ide10 0 blok + 0 atlanan eleman + O4 GEÇTİ", () => {
    const k5Doc = buildMiniK5ThreeStoryDoc();
    assert.equal(k5Doc.graph.floors.length, 3);
    assert.equal(k5Doc.graph.openings.filter((o) => o.ownerKind === "shearWall").length, 6);
    assert.equal(k5Doc.graph.stairs.length, 3);
    assert.ok(k5Doc.graph.openings.some((o) => o.ownerKind === "slab"));
    assert.ok(k5Doc.graph.openings.some((o) => o.ownerKind === "raft"));

    const res11 = compileDocumentToIde11(k5Doc, { strictLossless: true, fixedTimestamp: FIXED_TIMESTAMP });
    const res10 = compileDocumentToIde10(k5Doc, { strictLossless: true, fixedTimestamp: FIXED_TIMESTAMP });

    assert.equal(res11.ok, true, `K5 .ide11 strictLossless=true hatası: ${JSON.stringify(res11.diagnostics)}`);
    assert.equal(res10.ok, true, `K5 .ide10 strictLossless=true hatası: ${JSON.stringify(res10.diagnostics)}`);
    assert.ok(res11.bytes && res10.bytes);

    assert.equal(res11.coverageReport.omittedElements.length, 0);
    assert.equal(res10.coverageReport.omittedElements.length, 0);
    assert.equal(res10.coverageReport.wallOpeningsCompiled, 6);
    assert.equal(res10.coverageReport.stairsCompiled, 3);
    assert.equal(res10.coverageReport.raftFoundationsCompiled, 1);
    assert.equal(res10.coverageReport.raftHolesCompiled, 1);

    const ir = buildSemanticExportIR(k5Doc);
    const v11 = verifyCompiledIdeBytes(res11.bytes, {
      expectedFormat: "ide11",
      expectedIr: ir,
      expectedSymbolTable: res11.symbolTable,
    });
    const v10 = verifyCompiledIdeBytes(res10.bytes, {
      expectedFormat: "ide10",
      expectedIr: ir,
      expectedSymbolTable: res10.symbolTable,
    });
    assert.equal(v11.ok, true, `K5 .ide11 verifier hatası: ${JSON.stringify(v11.issues)}`);
    assert.equal(v10.ok, true, `K5 .ide10 verifier hatası: ${JSON.stringify(v10.issues)}`);
    assert.equal(v10.elements.length, v11.elements.length);

    const o4 = verifyCrossVersionEquivalence(res10.bytes, res11.bytes);
    assert.equal(o4.ok, true, `K5 O4 eşitlik hatası: ${JSON.stringify(o4.mismatches)}`);
  });

  it("9. Bulgu-1 (T-F9.4C-FIX): Kolon DS kilidi (mode=locked, tail[2]=0x02) v10+v11 strictLossless=true GEÇER; kiriş/döşeme DS kilidi dürüstçe BLOKLANIR", () => {
    const doc = createBaseV10ParityDoc("bulgu1-ds-lock");
    const floorId = doc.graph.floors[0]!.id;
    const matId = doc.graph.materials[0]!.id;

    const col: ColumnEntityV2 = {
      id: "col-ds-locked",
      nativeId: null,
      kind: "column",
      name: "S01",
      floorId,
      materialId: matId,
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
      rebarLockDS: { mode: "locked", manualBarsSummary: "6Ø16+4Ø16 / Ø10/10/10" },
      dwgProvenance: null,
    };
    const col2: ColumnEntityV2 = {
      ...col,
      id: "col-ds-auto",
      name: "S02",
      position: { x: 4.5, y: 0 },
      rebarLockDS: { mode: "auto" },
    };
    const beam: BeamEntityV2 = {
      id: "beam-ds-auto",
      nativeId: null,
      kind: "beam",
      role: "primary",
      name: "K01",
      floorId,
      materialId: matId,
      layer: "Kiriş",
      start: { x: 0, y: 0 },
      end: { x: 4.5, y: 0 },
      bM: 0.25,
      hM: 0.5,
      topOffsetM: 0,
      endTopOffsetM: 0,
      curveSagittaM: 0,
      isInverted: false,
      align: "center",
      eccentricityM: 0,
      worldLockedFace: null,
      connections: {
        start: { entityId: col.id, kind: "column" },
        end: { entityId: col2.id, kind: "column" },
      },
      wallLoadSpec: null,
      rebarLockDS: { mode: "auto" },
      dwgProvenance: null,
    };

    doc.graph.columns = [col, col2];
    doc.graph.beams = [beam];

    const r11 = compileDocumentToIde11(doc, { strictLossless: true, fixedTimestamp: FIXED_TIMESTAMP });
    const r10 = compileDocumentToIde10(doc, { strictLossless: true, fixedTimestamp: FIXED_TIMESTAMP });
    assert.equal(r11.ok, true, `v11 kolon DS kilidi strictLossless=true geçmeliydi: ${JSON.stringify(r11.diagnostics)}`);
    assert.equal(r10.ok, true, `v10 kolon DS kilidi strictLossless=true geçmeliydi: ${JSON.stringify(r10.diagnostics)}`);
    assert.ok(r11.bytes && r10.bytes);

    const v11 = verifyCompiledIdeBytes(r11.bytes, { expectedFormat: "ide11", expectedIr: buildSemanticExportIR(doc) });
    const v10 = verifyCompiledIdeBytes(r10.bytes, { expectedFormat: "ide10", expectedIr: buildSemanticExportIR(doc) });
    assert.equal(v11.ok, true, JSON.stringify(v11.issues));
    assert.equal(v10.ok, true, JSON.stringify(v10.issues));
    assert.equal(v11.elements.find((e) => e.name === "S01")?.columnMeta?.dsLockFlag, 0x02);
    assert.equal(v10.elements.find((e) => e.name === "S01")?.columnMeta?.dsLockFlag, 0x02);
    assert.equal(v11.elements.find((e) => e.name === "S02")?.columnMeta?.dsLockFlag, 0x00);
    assert.equal(v10.elements.find((e) => e.name === "S02")?.columnMeta?.dsLockFlag, 0x00);

    // Negatif sınır 1: kirişte elle kilitli DS donatısı (dsLockFlag yazıcısı henüz yok) dürüstçe BLOKLANMALI!
    const docWithBeamDs = structuredClone(doc);
    docWithBeamDs.graph.beams[0]!.rebarLockDS = { mode: "locked", manualBarsSummary: "2Ø14/2Ø14" };
    const blockedBeam11 = compileDocumentToIde11(docWithBeamDs, { strictLossless: true, fixedTimestamp: FIXED_TIMESTAMP });
    const blockedBeam10 = compileDocumentToIde10(docWithBeamDs, { strictLossless: true, fixedTimestamp: FIXED_TIMESTAMP });
    assert.equal(blockedBeam11.ok, false);
    assert.equal(blockedBeam10.ok, false);
    assert.ok(blockedBeam11.diagnostics.some((d) => d.code === "UNVERIFIED_DS_MANUAL_REBAR_WRITER"));
    assert.ok(blockedBeam10.diagnostics.some((d) => d.code === "UNVERIFIED_DS_MANUAL_REBAR_WRITER"));

    // Negatif sınır 2: döşemede elle kilitli DS donatısı hâlâ dürüstçe BLOKLANMALI!
    const docWithSlabDs = structuredClone(doc);
    docWithSlabDs.graph.slabs = [
      {
        id: "slab-ds-locked",
        nativeId: null,
        kind: "slab",
        slabSystem: "plate",
        name: "D01",
        floorId,
        materialId: matId,
        layer: "Döşeme",
        contour: [
          { x: 0, y: 0 },
          { x: 4.5, y: 0 },
          { x: 4.5, y: 4.0 },
          { x: 0, y: 4.0 },
        ],
        boundaryElementIds: [],
        thicknessM: 0.15,
        topOffsetM: 0,
        cantileverEdges: [],
        deadFinishLoadKnM2: knownFact(1.5, "user", "accepted"),
        liveLoadKnM2: knownFact(2.0, "user", "accepted"),
        designAxisIds: [],
        openingIds: [],
        rebarLockDS: { mode: "locked", manualBarsSummary: "Ø10/15" },
        dwgProvenance: null,
      },
    ];
    const blocked11 = compileDocumentToIde11(docWithSlabDs, { strictLossless: true, fixedTimestamp: FIXED_TIMESTAMP });
    const blocked10 = compileDocumentToIde10(docWithSlabDs, { strictLossless: true, fixedTimestamp: FIXED_TIMESTAMP });
    assert.equal(blocked11.ok, false);
    assert.equal(blocked10.ok, false);
    assert.ok(blocked11.diagnostics.some((d) => d.code === "UNVERIFIED_DS_MANUAL_REBAR_WRITER"));
    assert.ok(blocked10.diagnostics.some((d) => d.code === "UNVERIFIED_DS_MANUAL_REBAR_WRITER"));
  });

  it("10. Bulgu-2 (T-F9.4C-FIX): Tip-18 DIO perde boşluğu konumu (base-145 & base-137) hem merkezde (0 sapma) hem merkez-dışında v10↔v11 birebir; şablon 0.70m kalıntısı enjekte edilirse REDDEDİLİR", () => {
    const doc = createBaseV10ParityDoc("bulgu2-dio-center-and-offset");
    const floorId = doc.graph.floors[0]!.id;
    const matId = doc.graph.materials[0]!.id;

    const wallCenter: ShearWallEntityV2 = {
      id: "wall-p01",
      nativeId: null,
      kind: "shearWall",
      name: "P01",
      floorId,
      materialId: matId,
      layer: "Perde",
      start: { x: 0, y: 4.8 },
      end: { x: 0, y: 8.4 }, // L = 3.60 m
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
    const wallOffCenter: ShearWallEntityV2 = {
      ...wallCenter,
      id: "wall-p02",
      name: "P02",
      start: { x: 4.2, y: 9.2 },
      end: { x: 7.8, y: 9.2 }, // L = 3.60 m
      groupCoreId: null,
    };

    // Tam orta: u=1.45, W=0.70 -> merkez=1.80 = L/2 -> offset = 0.00 m (TBDY 7.6.9 orta 1/3 [1.20..2.40])
    const opCenter = createShearWallOpeningV2({
      id: "dio-center",
      name: "PN1",
      floorId,
      hostId: wallCenter.id,
      uOffsetM: 1.45,
      vBottomM: 1.35,
      widthM: 0.7,
      heightM: 0.55,
    });
    // Merkezden -0.15 m kayık: u=1.30, W=0.70 -> merkez=1.65 -> offset = -0.15 m
    const opOffCenter = createShearWallOpeningV2({
      id: "dio-offcenter",
      name: "PN2",
      floorId,
      hostId: wallOffCenter.id,
      uOffsetM: 1.3,
      vBottomM: 1.35,
      widthM: 0.7,
      heightM: 0.55,
    });

    doc.graph.shearWalls = [wallCenter, wallOffCenter];
    doc.graph.openings = [opCenter, opOffCenter];

    const ir = buildSemanticExportIR(doc);
    const r10 = compileDocumentToIde10(doc, { strictLossless: true, fixedTimestamp: FIXED_TIMESTAMP });
    const r11 = compileDocumentToIde11(doc, { strictLossless: true, fixedTimestamp: FIXED_TIMESTAMP });
    assert.equal(r10.ok, true, JSON.stringify(r10.diagnostics));
    assert.equal(r11.ok, true, JSON.stringify(r11.diagnostics));
    assert.ok(r10.bytes && r11.bytes);

    const v10 = verifyCompiledIdeBytes(r10.bytes, { expectedFormat: "ide10", expectedIr: ir });
    const v11 = verifyCompiledIdeBytes(r11.bytes, { expectedFormat: "ide11", expectedIr: ir });
    assert.equal(v10.ok, true, JSON.stringify(v10.issues));
    assert.equal(v11.ok, true, JSON.stringify(v11.issues));

    const pn1V10 = v10.elements.find((e) => e.primitiveType === 18 && e.name === "PN1");
    const pn2V10 = v10.elements.find((e) => e.primitiveType === 18 && e.name === "PN2");
    assert.ok(pn1V10?.dioMeta && pn2V10?.dioMeta);
    assert.equal(pn1V10.dioMeta.positionAlignMode, 2);
    assert.ok(Math.abs((pn1V10.dioMeta.positionOffsetM ?? 99) - 0) < 1e-6);
    assert.equal(pn2V10.dioMeta.positionAlignMode, 2);
    assert.ok(Math.abs((pn2V10.dioMeta.positionOffsetM ?? 99) - -0.15) < 1e-6);

    const o4 = verifyCrossVersionEquivalence(r10.bytes, r11.bytes);
    assert.equal(o4.ok, true, JSON.stringify(o4.mismatches));

    // Negatif test: v10 DIO kuyruğuna eski 0.70 m / mode=0 kalıntısı enjekte edilirse verifier SEMANTIC_MISMATCH ile reddetmeli!
    const tampered = new Uint8Array(r10.bytes);
    const anchor = Buffer.from(".\\DIO\\default.dio\0", "ascii");
    let foundAnc = -1;
    // İlk DIO örneğini (PN1, gövde başında olmayan) bul: 100 KB sonrasında ara
    for (let i = 100_000; i <= tampered.length - anchor.length; i++) {
      let m = true;
      for (let j = 0; j < anchor.length; j++) if (tampered[i + j] !== anchor[j]) { m = false; break; }
      if (m) { foundAnc = i; break; }
    }
    assert.ok(foundAnc > 100_000);
    const tdv = new DataView(tampered.buffer, tampered.byteOffset, tampered.byteLength);
    const base = foundAnc - 4;
    tdv.setFloat64(base - 145, 0.7, true);
    tdv.setUint32(base - 137, 0, true);
    sealIdeCarrierHeader(tampered, { formatVersion: 201091, encodedFlag: 0 });

    const vTampered = verifyCompiledIdeBytes(tampered, { expectedFormat: "ide10", expectedIr: ir });
    assert.equal(vTampered.ok, false, "Bozulmuş DIO konum ofseti (0.70 m kalıntı) reddedilmeliydi!");
    assert.ok(vTampered.issues.some((iss) => iss.code === "SEMANTIC_MISMATCH"));
  });

  it("11. Bulgu-3 (T-F9.4C-FIX): v10 kompakt U-tipi merdiven (M131) K5 gözünden taşmaz, kat yüksekliğini (@667) yazar ve döşeme/kiriş/perde/temel bağ bayraklarını (dist-6..-3) ASLA ezmez", () => {
    const k5Doc = buildMiniK5ThreeStoryDoc();
    const r10 = compileDocumentToIde10(k5Doc, { strictLossless: true, fixedTimestamp: FIXED_TIMESTAMP });
    const r11 = compileDocumentToIde11(k5Doc, { strictLossless: true, fixedTimestamp: FIXED_TIMESTAMP });
    assert.equal(r10.ok, true, JSON.stringify(r10.diagnostics));
    assert.equal(r11.ok, true, JSON.stringify(r11.diagnostics));
    assert.ok(r10.bytes && r11.bytes);

    const v10 = verifyCompiledIdeBytes(r10.bytes, { expectedFormat: "ide10" });
    const v11 = verifyCompiledIdeBytes(r11.bytes, { expectedFormat: "ide11" });
    assert.equal(v10.ok, true, JSON.stringify(v10.issues));
    assert.equal(v11.ok, true, JSON.stringify(v11.issues));

    const v10Stairs = v10.elements.filter((e) => e.primitiveType === 40);
    assert.equal(v10Stairs.length, 3);
    for (const st of v10Stairs) {
      assert.ok(st.stairMeta);
      assert.equal(st.stairMeta.supportModes12.length, 10);
      assert.ok(st.stairMeta.supportModes12.every((m) => m === 0));
      assert.ok(Math.abs(st.stairMeta.thicknessM - 0.15) < 1e-6);
    }

    // Ham bayt kanıtı: hem v10 hem v11'de kenar mesnet dist-6..-3 bağlantı bayrakları (01 01 01 01) korunmuş olmalı
    // ve v10 kompakt U-tipi merdiven bbox'ı K5 bina sınırlarından ([0..13.5] x [0..9.2]) taşmamalı!
    const checkSupportConnectFlags = (bytes: Uint8Array, encoded: boolean): void => {
      const needle = encodeCp1254("THICK\0");
      const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
      let foundCount = 0;
      for (let i = 100_000; i < bytes.length - 4000; i++) {
        if (dv.getUint32(i - 4, true) !== 6) continue;
        let match = true;
        for (let j = 0; j < needle.length; j++) if (bytes[i + j] !== needle[j]) { match = false; break; }
        if (!match) continue;
        // Yalnız ilk tanım parametresi (`u32(6)+"THICK\0" + 0x00 + u32(19)+"MERDİVEN KALINLIĞI\0"`):
        // alan bloklarındaki ikincil `"THICK\0"` etiketlerini atla!
        if (dv.getUint32(i + 7, true) !== 19) continue;
        // v10 M131: u32(6)+"THICK\0" @afterColor+597, edge[0] dist @afterColor+2955
        // v11 M01:  u32(6)+"THICK\0" @afterColor+614, edge[0] dist @afterColor+2521
        const afterColor = encoded ? i - 614 : i - 597;
        const distOffs = encoded
          ? [2521, 2587, 2653, 2719, 2785, 2851, 2917, 2983, 3049, 3116, 3183, 3250]
          : [...V10_STAIR_40_OFFSETS.edgeSupportDistOffsets];
        for (const dRel of distOffs) {
          const d = afterColor + dRel;
          assert.equal(bytes[d - 8], 0, `${encoded ? "v11" : "v10"} edge mode @${d - 8} === 0`);
          assert.equal(bytes[d - 6], 1, `${encoded ? "v11" : "v10"} Döşemeye bağla bayrağı @${d - 6} silinmemeli!`);
          assert.equal(bytes[d - 5], 1, `${encoded ? "v11" : "v10"} Kirişe bağla bayrağı @${d - 5} silinmemeli!`);
          assert.equal(bytes[d - 4], 1, `${encoded ? "v11" : "v10"} Perdeye bağla bayrağı @${d - 4} silinmemeli!`);
          assert.equal(bytes[d - 3], 1, `${encoded ? "v11" : "v10"} Temele bağla bayrağı @${d - 3} silinmemeli!`);
        }
        if (!encoded) {
          const hVal = dv.getFloat64(afterColor + V10_STAIR_40_OFFSETS.heightM, true);
          assert.ok(hVal === 3.2 || hVal === 3.0, `v10 merdiven kat yüksekliği 3.0 veya 3.2 m olmalı: ${hVal}`);
          // Ortak başlıktaki bbox2D (f32×4) kontrolü: name="MRD1\0" (len=5 -> 4+5=9 B) + 0x00 (1 B) + color (4 B)
          // bbox bitişi = afterColor - 4 (color) - 9 (len+name) - 1 (0x00) = afterColor - 14; başlangıcı = afterColor - 30
          const minX = dv.getFloat32(afterColor - 30, true);
          const minY = dv.getFloat32(afterColor - 26, true);
          const maxX = dv.getFloat32(afterColor - 22, true);
          const maxY = dv.getFloat32(afterColor - 18, true);
          assert.ok(minX >= 0 && maxX <= 13.5, `v10 merdiven X sınırı taşmamalı: [${minX}, ${maxX}]`);
          assert.ok(minY >= 0 && maxY <= 9.2, `v10 merdiven Y sınırı taşmamalı: [${minY}, ${maxY}]`);
          assert.ok(maxX - minX <= 2.95 && maxY - minY <= 2.6, `v10 merdiven kompakt U-tipi olmalı: W=${maxX - minX}, H=${maxY - minY}`);
        }
        foundCount++;
        i += 4000;
      }
      assert.equal(foundCount, 3, `${encoded ? "v11" : "v10"} 3 kat merdiveni denetlenmeliydi`);
    };
    checkSupportConnectFlags(r10.bytes, false);
    checkSupportConnectFlags(r11.bytes, true);
  });
});
