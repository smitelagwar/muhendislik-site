import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import {
  CommandBus,
  EXACT_TF_TO_KN,
  computeDocumentHashes,
  createShearWallOpeningV2,
  knownFact,
  migrateCadModelV1ToDocumentV2,
  parseHsyncadDocumentV2Json,
  type BeamEntityV2,
  type DocumentCommandV2,
  type HsyncadDocumentV2,
  type OpeningEntityV2,
  type RaftFoundationV2,
} from "../document-v2";
import { buildDraftDocumentFromDxf } from "../dwg-ingest/index";
import { parseIde10 } from "../ide-import/index";
import { importIdeWorkspace } from "../ide-workspace";
import { computeRealTakeoff } from "../qa-and-takeoff/real-takeoff";
import { computeSiteCoefficients } from "../tbdy-wizard/index";
import {
  DEFAULT_WEB_CLI_EXPORT_TIMESTAMP,
  exportDocumentBundleForDownload,
  verifyCompiledIdeBytes,
  verifyCrossVersionEquivalence,
  type ExportBundleResult,
} from "./index";

const AUDIT_FIXTURE_DIR =
  "D:\\HsyncadIdeCadParite\\04-kanit-ve-durum\\2026-12-21-kod-denetimi";
const K5_IDE10_PATH = path.join(AUDIT_FIXTURE_DIR, "k5-v2-strict.ide10");
const K5_IDE11_PATH = path.join(AUDIT_FIXTURE_DIR, "k5-v2-strict.ide11");
const SAMPLE2_IDE10_PATH = path.join(
  AUDIT_FIXTURE_DIR,
  "web-hsyncad-v2-ornek-2-katli-betonarme-bina-c25-30.ide10",
);
const SAMPLE2_IDE11_PATH = path.join(
  AUDIT_FIXTURE_DIR,
  "web-hsyncad-v2-ornek-2-katli-betonarme-bina-c25-30.ide11",
);
const SAMPLE2_HSYNCAD_JSON_PATH = path.join(
  AUDIT_FIXTURE_DIR,
  "web-hsyncad-v2-ornek-2-katli-betonarme-bina-c25-30.hsyncad.json",
);

const HAS_REAL_FIXTURES = [
  K5_IDE10_PATH,
  K5_IDE11_PATH,
  SAMPLE2_IDE10_PATH,
  SAMPLE2_IDE11_PATH,
  SAMPLE2_HSYNCAD_JSON_PATH,
].every((p) => fs.existsSync(p));

interface GraphCountsSnapshot {
  readonly floors: number;
  readonly axes: number;
  readonly columns: number;
  readonly beams: number;
  readonly shearWalls: number;
  readonly slabs: number;
  readonly foundations: number;
  readonly stairs: number;
  readonly openings: number;
  readonly loads: number;
}

interface Layer3Snapshot {
  readonly exposureClass: string | null;
  readonly soilClass: string | null;
  readonly ss: number | null;
  readonly s1: number | null;
  readonly sds: number | null;
  readonly sd1: number | null;
  readonly rCoefficientX: number | null;
  readonly rCoefficientY: number | null;
  readonly importanceI: number | null;
  readonly liveLoadParticipationN: number | null;
  readonly koKnM3: number | null;
  readonly qtKnM2: number | null;
}

function readBufferToArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  return bytes.buffer.slice(
    bytes.byteOffset,
    bytes.byteOffset + bytes.byteLength,
  ) as ArrayBuffer;
}

function snapshotCounts(doc: HsyncadDocumentV2): GraphCountsSnapshot {
  const g = doc.graph;
  return {
    floors: g.floors.length,
    axes: g.axes.length,
    columns: g.columns.length,
    beams: g.beams.length,
    shearWalls: g.shearWalls.length,
    slabs: g.slabs.length,
    foundations: g.foundations.length,
    stairs: g.stairs.length,
    openings: g.openings.length,
    loads: g.loads.length,
  };
}

function snapshotLayer3(doc: HsyncadDocumentV2): Layer3Snapshot {
  const tbdy = doc.graph.analysisSettings.tabs.tbdySeismic;
  const fnd = doc.graph.analysisSettings.tabs.foundationSoil;
  const cov = doc.graph.rcParameters.dialogs.coverExposure;
  return {
    exposureClass: cov.exposureClass.value,
    soilClass: tbdy.soilClass.value,
    ss: tbdy.ss.value,
    s1: tbdy.s1.value,
    sds: tbdy.sds.value,
    sd1: tbdy.sd1.value,
    rCoefficientX: tbdy.rCoefficientX.value,
    rCoefficientY: tbdy.rCoefficientY.value,
    importanceI: tbdy.importanceI.value,
    liveLoadParticipationN: tbdy.liveLoadParticipationN.value,
    koKnM3: fnd.koKnM3.value,
    qtKnM2: fnd.qtKnM2.value,
  };
}

function assertApprox(
  actual: number | null,
  expected: number | null,
  label: string,
  tol = 1e-3,
): void {
  if (expected === null || actual === null) {
    assert.equal(actual, expected, `${label}: null uyuşmazlığı`);
    return;
  }
  assert.ok(
    Math.abs(actual - expected) <= tol,
    `${label}: beklenen=${expected}, gerçek=${actual} (fark=${Math.abs(actual - expected)})`,
  );
}

function assertLayer3Equal(
  actual: Layer3Snapshot,
  expected: Layer3Snapshot,
  label: string,
): void {
  assert.equal(actual.exposureClass, expected.exposureClass, `${label}: exposureClass`);
  assert.equal(actual.soilClass, expected.soilClass, `${label}: soilClass`);
  assertApprox(actual.ss, expected.ss, `${label}: ss`);
  assertApprox(actual.s1, expected.s1, `${label}: s1`);
  assertApprox(actual.sds, expected.sds, `${label}: sds`);
  assertApprox(actual.sd1, expected.sd1, `${label}: sd1`);
  assertApprox(actual.rCoefficientX, expected.rCoefficientX, `${label}: rCoefficientX`);
  assertApprox(actual.rCoefficientY, expected.rCoefficientY, `${label}: rCoefficientY`);
  assertApprox(actual.importanceI, expected.importanceI, `${label}: importanceI`);
  assertApprox(
    actual.liveLoadParticipationN,
    expected.liveLoadParticipationN,
    `${label}: liveLoadParticipationN`,
  );
  assertApprox(actual.koKnM3, expected.koKnM3, `${label}: koKnM3`, 1.0);
  assertApprox(actual.qtKnM2, expected.qtKnM2, `${label}: qtKnM2`, 0.5);
}

function migrateFromIdeBytes(bytes: Uint8Array, filename: string): HsyncadDocumentV2 {
  const ide = parseIde10(readBufferToArrayBuffer(bytes), filename);
  assert.equal(
    ide.coverage.unsupportedRecords,
    0,
    `${filename} unsupportedRecords: ${JSON.stringify(ide.coverage.unsupportedTypes)}`,
  );
  const cad = importIdeWorkspace(ide);
  const { document, report } = migrateCadModelV1ToDocumentV2(cad, {
    ideProject: ide,
  });
  assert.equal(
    report.warnings.length,
    0,
    `${filename} göç uyarıları: ${report.warnings.join(" | ")}`,
  );
  return document;
}

function assertExportBundleOk(
  bundle: ExportBundleResult,
  label: string,
): { ide10Bytes: Uint8Array; ide11Bytes: Uint8Array; hsyncadText: string } {
  assert.equal(
    bundle.ok,
    true,
    `${label} export bundle başarısız: ${JSON.stringify(bundle.disclosure.diagnostics)}`,
  );
  assert.deepEqual(bundle.disclosure.blockedFormats, [], `${label} blockedFormats`);
  assert.equal(
    bundle.disclosure.crossVersionO4Summary.ok,
    true,
    `${label} O4 çapraz sürüm: ${bundle.disclosure.crossVersionO4Summary.mismatches.join(" | ")}`,
  );
  const ide10File = bundle.files.find((f) => f.format === "ide10");
  const ide11File = bundle.files.find((f) => f.format === "ide11");
  const jsonFile = bundle.files.find((f) => f.format === "hsyncad");
  assert.ok(ide10File, `${label} .ide10 çıktısı eksik`);
  assert.ok(ide11File, `${label} .ide11 çıktısı eksik`);
  assert.ok(jsonFile, `${label} .hsyncad.json çıktısı eksik`);

  const rep10 = verifyCompiledIdeBytes(ide10File.bytes, { expectedFormat: "ide10" });
  const rep11 = verifyCompiledIdeBytes(ide11File.bytes, { expectedFormat: "ide11" });
  assert.equal(
    rep10.ok,
    true,
    `${label} v10 verifier hatası: ${rep10.issues.map((i) => i.code).join(",")}`,
  );
  assert.equal(
    rep11.ok,
    true,
    `${label} v11 verifier hatası: ${rep11.issues.map((i) => i.code).join(",")}`,
  );
  const eq = verifyCrossVersionEquivalence(ide10File.bytes, ide11File.bytes);
  assert.equal(eq.ok, true, `${label} O4 eşitsizlik: ${eq.mismatches.join(" | ")}`);

  const hsyncadText = new TextDecoder("utf-8").decode(jsonFile.bytes);
  return { ide10Bytes: ide10File.bytes, ide11Bytes: ide11File.bytes, hsyncadText };
}

function buildDxfPairs(includeK5Extras: boolean): string {
  const k = 1000;
  const sc = (m: number): number => Number((m * k).toFixed(3));
  const pairs: Array<[number, string | number]> = [];
  const push = (code: number, val: string | number): void => {
    pairs.push([code, val]);
  };
  const rectVerts = (
    cx: number,
    cy: number,
    w: number,
    h: number,
  ): Array<{ x: number; y: number }> => [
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
  const layers = includeK5Extras
    ? ["AKS", "KOLON", "PERDE", "PENCERE", "KIRIS", "DIS_DUVAR", "SAFT", "MERDIVEN"]
    : ["AKS", "KOLON", "KIRIS", "DIS_DUVAR"];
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
  const nextHandle = (): string => `RT${(++handle).toString(16).toUpperCase()}`;
  const addLine = (
    layer: string,
    x1: number,
    y1: number,
    x2: number,
    y2: number,
  ): void => {
    push(0, "LINE");
    push(5, nextHandle());
    push(8, layer);
    push(10, sc(x1));
    push(20, sc(y1));
    push(11, sc(x2));
    push(21, sc(y2));
  };
  const addPoly = (
    layer: string,
    pts: ReadonlyArray<{ x: number; y: number }>,
  ): void => {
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

  if (includeK5Extras) {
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
    // 2 perde + 2 pencere (3 katta 6 perde boşluğu)
    addPoly("PERDE", rectVerts(xs[0]!, 4.8 + 1.8, 0.25, 3.6));
    addPoly("PERDE", rectVerts(4.2 + 1.8, ys[2]!, 3.6, 0.25));
    addPoly("PENCERE", rectVerts(xs[0]!, 4.8 + 1.8, 0.3, 0.7));
    addPoly("PENCERE", rectVerts(4.2 + 1.8, ys[2]!, 0.7, 0.3));
    addLine("DIS_DUVAR", xs[0]!, ys[0]!, xs[3]!, ys[0]!);
    addLine("DIS_DUVAR", xs[0]!, ys[0]!, xs[0]!, ys[1]!);
    addLine("DIS_DUVAR", xs[3]!, ys[0]!, xs[3]!, ys[2]!);
    // 3 katta 3 boşluklu döşeme + 3 merdiven
    addPoly("SAFT", rectVerts((xs[1]! + xs[2]!) / 2, (ys[0]! + ys[1]!) / 2, 1.1, 1.1));
    addPoly("MERDIVEN", rectVerts(xs[2]! + 2.25, (ys[1]! + ys[2]!) / 2, 2.0, 2.8));
  } else {
    const xs = [0, 5.0, 10.0];
    const ys = [0, 4.5, 9.0];
    const vLabels = ["A", "B", "C"];
    const hLabels = ["1", "2", "3"];
    for (let i = 0; i < xs.length; i++) {
      addLine("AKS", xs[i]!, -1.0, xs[i]!, ys[2]! + 1.0);
      addCircle("AKS", xs[i]!, ys[2]! + 1.5, 0.35);
      addText("AKS", xs[i]!, ys[2]! + 1.5, vLabels[i]!);
    }
    for (let j = 0; j < ys.length; j++) {
      addLine("AKS", -1.0, ys[j]!, xs[2]! + 1.0, ys[j]!);
      addCircle("AKS", -1.5, ys[j]!, 0.35);
      addText("AKS", -1.5, ys[j]!, hLabels[j]!);
    }
    for (const x of xs) {
      for (const y of ys) {
        addPoly("KOLON", rectVerts(x, y, 0.35, 0.5));
      }
    }
    addLine("DIS_DUVAR", xs[0]!, ys[0]!, xs[2]!, ys[0]!);
    addLine("DIS_DUVAR", xs[2]!, ys[0]!, xs[2]!, ys[2]!);
    addLine("DIS_DUVAR", xs[2]!, ys[2]!, xs[0]!, ys[2]!);
    addLine("DIS_DUVAR", xs[0]!, ys[2]!, xs[0]!, ys[0]!);
  }

  push(0, "ENDSEC");
  push(0, "EOF");
  return `${pairs.flatMap(([c, v]) => [String(c), String(v)]).join("\n")}\n`;
}

function buildSyntheticTwoStoryDoc(): HsyncadDocumentV2 {
  const draft = buildDraftDocumentFromDxf(buildDxfPairs(false), {
    documentId: "wp4-synth-2story",
    projectName: "WP4 Sentetik 2 Katli Bina",
    revisionTag: "rev-wp4",
    floors: [
      { name: "Zemin Kat", heightM: 3.0 },
      { name: "1. Normal Kat", heightM: 3.0 },
    ],
    siteData: null,
  });
  const next = structuredClone(draft.document);
  const site = computeSiteCoefficients("ZC", 0.85, 0.24);
  const koKnM3 = 2500 * EXACT_TF_TO_KN;
  const qtKnM2 = 25 * EXACT_TF_TO_KN;
  const tbdy = next.graph.analysisSettings.tabs.tbdySeismic;
  tbdy.ss = knownFact(0.85, "user", "accepted");
  tbdy.s1 = knownFact(0.24, "user", "accepted");
  tbdy.soilClass = knownFact("ZC", "user", "accepted");
  tbdy.sds = knownFact(site.sds, "user", "accepted");
  tbdy.sd1 = knownFact(site.sd1, "user", "accepted");
  tbdy.bks = knownFact(3, "user", "accepted");
  tbdy.importanceI = knownFact(1.0, "user", "accepted");
  tbdy.liveLoadParticipationN = knownFact(0.3, "user", "accepted");
  tbdy.rCoefficientX = knownFact(7, "user", "accepted");
  tbdy.rCoefficientY = knownFact(7, "user", "accepted");
  tbdy.dCoefficientX = knownFact(2.5, "user", "accepted");
  tbdy.dCoefficientY = knownFact(2.5, "user", "accepted");
  tbdy.dts = knownFact("1", "document", "accepted");
  tbdy.bys = knownFact(7, "document", "accepted");
  tbdy.spectrumId = knownFact("DSF1", "user", "accepted");
  tbdy.latitude = knownFact(38.4237, "user", "accepted");
  tbdy.longitude = knownFact(27.1428, "user", "accepted");
  tbdy.wizardCompleted = knownFact(true, "user", "accepted");
  next.graph.analysisSettings.tabs.foundationSoil.koKnM3 = knownFact(
    koKnM3,
    "user",
    "accepted",
  );
  next.graph.analysisSettings.tabs.foundationSoil.qtKnM2 = knownFact(
    qtKnM2,
    "user",
    "accepted",
  );
  next.graph.analysisSettings.tabs.foundationSoil.soilClass = knownFact(
    "ZC",
    "user",
    "accepted",
  );
  next.graph.rcParameters.dialogs.coverExposure.exposureClass = knownFact(
    "XC2",
    "user",
    "accepted",
  );
  return next;
}

function buildSyntheticK5ThreeStoryDoc(): HsyncadDocumentV2 {
  const draft = buildDraftDocumentFromDxf(buildDxfPairs(true), {
    documentId: "wp4-synth-k5-3story",
    projectName: "WP4 Sentetik 3 Katli K5 Binasi",
    revisionTag: "rev-wp4",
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

  next.graph.analysisSettings.tabs.foundationSoil.koKnM3 = knownFact(
    koKnM3,
    "user",
    "accepted",
  );
  next.graph.analysisSettings.tabs.foundationSoil.qtKnM2 = knownFact(
    qtKnM2,
    "user",
    "accepted",
  );
  next.graph.analysisSettings.tabs.foundationSoil.soilClass = knownFact(
    "ZD",
    "user",
    "accepted",
  );
  next.graph.rcParameters.dialogs.coverExposure.exposureClass = knownFact(
    "XC2",
    "user",
    "accepted",
  );

  next.graph.foundations = next.graph.foundations.map((f) => {
    if (f.foundationKind === "raft") {
      const raft: RaftFoundationV2 = {
        ...f,
        thicknessM: 0.55,
        subgradeReactionKoKnM3: knownFact(koKnM3, "user", "accepted"),
        bearingCapacityQtKnM2: knownFact(qtKnM2, "user", "accepted"),
      };
      return raft;
    }
    return f;
  });

  const zeminFloor = next.graph.floors[0]!;
  const raft = next.graph.foundations.find((f) => f.foundationKind === "raft");
  if (raft) {
    const raftHole: OpeningEntityV2 = {
      id: "op-wp4-raft-hole",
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
    raft.openingIds = [...raft.openingIds, raftHole.id];
  }

  const bus = new CommandBus(next);
  const cmds: DocumentCommandV2[] = [];
  for (const op of bus.getDocument().graph.openings) {
    if (op.ownerKind === "shearWall") {
      cmds.push({
        type: "UpsertEntity",
        entity: createShearWallOpeningV2({
          id: op.id,
          name: op.name,
          floorId: op.floorId,
          hostId: op.hostId,
          uOffsetM: op.uOffsetM,
          vBottomM: 1.35,
          widthM: 0.7,
          heightM: 0.55,
        }),
      });
    }
  }
  const beams = bus.getDocument().graph.beams;
  if (beams[0]) {
    const bm: BeamEntityV2 = { ...beams[0], bM: 0.3, hM: 0.6 };
    cmds.push({ type: "UpsertEntity", entity: bm });
  }
  if (cmds.length > 0) {
    bus.applyCommand({ type: "BatchCommands", label: "WP4 K5 ayar", commands: cmds });
  }
  return bus.getDocument();
}

function runTwoTurnRoundTrip(
  initialDoc: HsyncadDocumentV2,
  sourceFormat: "ide10" | "ide11",
  label: string,
): { docTurn1: HsyncadDocumentV2; docTurn2: HsyncadDocumentV2 } {
  const bundle0 = exportDocumentBundleForDownload(initialDoc, {
    target: "both",
    strictLossless: true,
    fixedTimestamp: DEFAULT_WEB_CLI_EXPORT_TIMESTAMP,
  });
  const exp0 = assertExportBundleOk(bundle0, `${label}-export0`);

  const bytes0 = sourceFormat === "ide10" ? exp0.ide10Bytes : exp0.ide11Bytes;
  const docTurn1 = migrateFromIdeBytes(bytes0, `${label}-turn1.${sourceFormat}`);
  const bundle1 = exportDocumentBundleForDownload(docTurn1, {
    target: "both",
    strictLossless: true,
    fixedTimestamp: DEFAULT_WEB_CLI_EXPORT_TIMESTAMP,
  });
  const exp1 = assertExportBundleOk(bundle1, `${label}-export1`);

  const bytes1 = sourceFormat === "ide10" ? exp1.ide10Bytes : exp1.ide11Bytes;
  const docTurn2 = migrateFromIdeBytes(bytes1, `${label}-turn2.${sourceFormat}`);
  const bundle2 = exportDocumentBundleForDownload(docTurn2, {
    target: "both",
    strictLossless: true,
    fixedTimestamp: DEFAULT_WEB_CLI_EXPORT_TIMESTAMP,
  });
  assertExportBundleOk(bundle2, `${label}-export2`);

  assert.deepEqual(
    snapshotCounts(docTurn2),
    snapshotCounts(docTurn1),
    `${label}: 1. tur ↔ 2. tur eleman sayıları`,
  );
  assert.equal(docTurn1.graph.loads.length, 0, `${label}: 1. tur loads=0`);
  assert.equal(docTurn2.graph.loads.length, 0, `${label}: 2. tur loads=0`);
  assertLayer3Equal(
    snapshotLayer3(docTurn2),
    snapshotLayer3(docTurn1),
    `${label}: 1. tur ↔ 2. tur Katman-3`,
  );

  const takeoff1 = computeRealTakeoff(docTurn1);
  const takeoff2 = computeRealTakeoff(docTurn2);
  assertApprox(
    takeoff2.buildingTotal.concreteM3,
    takeoff1.buildingTotal.concreteM3,
    `${label}: buildingTotal.concreteM3`,
    1e-2,
  );
  assertApprox(
    takeoff2.buildingTotal.formworkM2,
    takeoff1.buildingTotal.formworkM2,
    `${label}: buildingTotal.formworkM2`,
    1e-2,
  );
  assertApprox(
    takeoff2.buildingTotal.rebarKg,
    takeoff1.buildingTotal.rebarKg,
    `${label}: buildingTotal.rebarKg`,
    1.0,
  );

  return { docTurn1, docTurn2 };
}

describe("WP-4: 2-Tur Round-Trip, Mutasyon İzolasyonu ve .hsyncad.json Yedek Özdeşliği", () => {
  it("CI sentetik 2-katlı bina: .ide10 ve .ide11 2-tur round-trip özdeşliği", () => {
    const doc = buildSyntheticTwoStoryDoc();
    runTwoTurnRoundTrip(doc, "ide10", "synth-2kat-ide10");
    runTwoTurnRoundTrip(doc, "ide11", "synth-2kat-ide11");
  });

  it("CI sentetik 3-katlı K5-eşdeğeri bina (radye+boşluk+merdiven): .ide10 ve .ide11 2-tur round-trip", () => {
    const doc = buildSyntheticK5ThreeStoryDoc();
    assert.equal(doc.graph.foundations.length, 1);
    assert.equal(doc.graph.stairs.length, 3);
    assert.ok(doc.graph.openings.filter((o) => o.ownerKind === "shearWall").length === 6);
    assert.ok(doc.graph.openings.filter((o) => o.ownerKind === "slab").length === 3);
    assert.ok(doc.graph.openings.filter((o) => o.ownerKind === "raft").length === 1);

    const r10 = runTwoTurnRoundTrip(doc, "ide10", "synth-k5-ide10");
    const r11 = runTwoTurnRoundTrip(doc, "ide11", "synth-k5-ide11");
    for (const r of [r10, r11]) {
      assert.equal(r.docTurn1.graph.foundations.length, 1);
      assert.equal(r.docTurn1.graph.stairs.length, 3);
      assert.equal(r.docTurn1.graph.openings.filter((o) => o.ownerKind === "shearWall").length, 6);
      assert.equal(r.docTurn1.graph.openings.filter((o) => o.ownerKind === "slab").length, 3);
    }
  });

  it("CI sentetik K5: tek özellik mutasyonu (RD1 0.55 → 0.60 m) izolasyon testi", () => {
    const base = buildSyntheticK5ThreeStoryDoc();
    const baseBundle = exportDocumentBundleForDownload(base, {
      target: "both",
      strictLossless: true,
      fixedTimestamp: DEFAULT_WEB_CLI_EXPORT_TIMESTAMP,
    });
    const baseExp = assertExportBundleOk(baseBundle, "mut-synth-base");
    const migratedBase = migrateFromIdeBytes(baseExp.ide11Bytes, "mut-synth-base.ide11");
    const baseRaft = migratedBase.graph.foundations.find(
      (f): f is RaftFoundationV2 => f.foundationKind === "raft",
    );
    assert.ok(baseRaft, "Göç sonrası RD1 radye temel bulunamadı");
    assertApprox(baseRaft.thicknessM, 0.55, "RD1 taban kalınlığı", 1e-4);

    const mutated = structuredClone(migratedBase);
    const targetRaft = mutated.graph.foundations.find(
      (f): f is RaftFoundationV2 => f.foundationKind === "raft" && f.id === baseRaft.id,
    );
    assert.ok(targetRaft);
    targetRaft.thicknessM = 0.6;

    const mutBundle = exportDocumentBundleForDownload(mutated, {
      target: "both",
      strictLossless: true,
      fixedTimestamp: DEFAULT_WEB_CLI_EXPORT_TIMESTAMP,
    });
    const mutExp = assertExportBundleOk(mutBundle, "mut-synth-after");

    for (const fmt of ["ide10", "ide11"] as const) {
      const bytes = fmt === "ide10" ? mutExp.ide10Bytes : mutExp.ide11Bytes;
      const reimported = migrateFromIdeBytes(bytes, `mut-synth-after.${fmt}`);
      const reRaft = reimported.graph.foundations.find(
        (f): f is RaftFoundationV2 => f.foundationKind === "raft",
      );
      assert.ok(reRaft, `${fmt}: RD1 korunmalı`);
      assertApprox(reRaft.thicknessM, 0.6, `${fmt}: RD1 yeni kalınlık 0.60 m`, 1e-4);
      assert.deepEqual(
        snapshotCounts(reimported),
        snapshotCounts(migratedBase),
        `${fmt}: Mutasyon sonrası eleman sayıları değişmemeli`,
      );
      assertLayer3Equal(
        snapshotLayer3(reimported),
        snapshotLayer3(migratedBase),
        `${fmt}: Mutasyon sonrası Katman-3 değişmemeli`,
      );
      assert.equal(
        reimported.graph.columns.length,
        migratedBase.graph.columns.length,
        `${fmt}: Kolon sayısı değişmemeli`,
      );
      for (let i = 0; i < migratedBase.graph.columns.length; i++) {
        const a = reimported.graph.columns[i]!;
        const e = migratedBase.graph.columns[i]!;
        assert.equal(a.name, e.name, `${fmt}: kolon adı[${i}]`);
        assert.equal(a.sectionKind, e.sectionKind, `${fmt}: kolon ${a.name} sectionKind`);
        if (a.name === "S5") {
          assert.equal(a.sectionKind, "circle", `${fmt}: kolon S5 dairesel olmalı`);
          assertApprox(a.diameterM ?? null, 0.5, `${fmt}: kolon S5 diameterM`, 1e-4);
        }
        assertApprox(a.bM, e.bM, `${fmt}: kolon ${a.name} bM`, 1e-4);
        assertApprox(a.hM, e.hM, `${fmt}: kolon ${a.name} hM`, 1e-4);
      }
      assert.equal(
        reimported.graph.beams.length,
        migratedBase.graph.beams.length,
        `${fmt}: Kiriş sayısı değişmemeli`,
      );
      for (let i = 0; i < migratedBase.graph.beams.length; i++) {
        const a = reimported.graph.beams[i]!;
        const e = migratedBase.graph.beams[i]!;
        assert.equal(a.name, e.name, `${fmt}: kiriş adı[${i}]`);
        assertApprox(a.bM, e.bM, `${fmt}: kiriş ${a.name} bM`, 1e-4);
        assertApprox(a.hM, e.hM, `${fmt}: kiriş ${a.name} hM`, 1e-4);
      }
    }
  });

  it("CI sentetik K5: .hsyncad.json yedek özdeşliği (hash + .ide10/.ide11 bayt SHA-256)", () => {
    const doc = buildSyntheticK5ThreeStoryDoc();
    const bundle1 = exportDocumentBundleForDownload(doc, {
      target: "both",
      strictLossless: true,
      fixedTimestamp: DEFAULT_WEB_CLI_EXPORT_TIMESTAMP,
    });
    const exp1 = assertExportBundleOk(bundle1, "json-orig");
    const parsedDoc = parseHsyncadDocumentV2Json(exp1.hsyncadText);
    const h1 = computeDocumentHashes(doc);
    const h2 = computeDocumentHashes(parsedDoc);

    assert.equal(h2.physicsHash, h1.physicsHash, "physicsHash özdeşliği");
    assert.equal(h2.solveHash, h1.solveHash, "solveHash özdeşliği");
    assert.equal(h2.designHash, h1.designHash, "designHash özdeşliği");
    assert.equal(h2.documentHash, h1.documentHash, "documentHash özdeşliği");

    const bundle2 = exportDocumentBundleForDownload(parsedDoc, {
      target: "both",
      strictLossless: true,
      fixedTimestamp: DEFAULT_WEB_CLI_EXPORT_TIMESTAMP,
    });
    assertExportBundleOk(bundle2, "json-reloaded");
    const sha10A = bundle1.files.find((f) => f.format === "ide10")?.sha256;
    const sha10B = bundle2.files.find((f) => f.format === "ide10")?.sha256;
    const sha11A = bundle1.files.find((f) => f.format === "ide11")?.sha256;
    const sha11B = bundle2.files.find((f) => f.format === "ide11")?.sha256;
    assert.equal(sha10B, sha10A, ".ide10 SHA-256 bit-birebir eşitliği");
    assert.equal(sha11B, sha11A, ".ide11 SHA-256 bit-birebir eşitliği");
  });

  it(
    "Gerçek 4 referans dosya: 2-tur round-trip (k5-v2-strict.{ide10,ide11} ve 2-katlı örnek.{ide10,ide11})",
    { skip: !HAS_REAL_FIXTURES },
    () => {
      const cases = [
        { filePath: SAMPLE2_IDE10_PATH, fmt: "ide10" as const, floors: 2, slabs: 2, foundations: 0, stairs: 0, openings: 0 },
        { filePath: SAMPLE2_IDE11_PATH, fmt: "ide11" as const, floors: 2, slabs: 2, foundations: 0, stairs: 0, openings: 0 },
        { filePath: K5_IDE10_PATH, fmt: "ide10" as const, floors: 3, slabs: 18, foundations: 1, stairs: 3, openings: 9 },
        { filePath: K5_IDE11_PATH, fmt: "ide11" as const, floors: 3, slabs: 18, foundations: 1, stairs: 3, openings: 9 },
      ];

      for (const tc of cases) {
        const label = path.basename(tc.filePath);
        const bytes = new Uint8Array(fs.readFileSync(tc.filePath));
        const doc0 = migrateFromIdeBytes(bytes, label);
        const c0 = snapshotCounts(doc0);
        assert.equal(c0.floors, tc.floors, `${label} kat`);
        assert.equal(c0.slabs, tc.slabs, `${label} döşeme`);
        assert.equal(c0.foundations, tc.foundations, `${label} temel`);
        assert.equal(c0.stairs, tc.stairs, `${label} merdiven`);
        assert.equal(c0.openings, tc.openings, `${label} boşluk`);
        assert.equal(c0.loads, 0, `${label} serbest yük`);

        const { docTurn1, docTurn2 } = runTwoTurnRoundTrip(doc0, tc.fmt, label);
        assert.deepEqual(snapshotCounts(docTurn1), c0, `${label} tur-1 vs orijinal`);
        assert.deepEqual(snapshotCounts(docTurn2), c0, `${label} tur-2 vs orijinal`);
        assertLayer3Equal(snapshotLayer3(docTurn1), snapshotLayer3(doc0), `${label} tur-1 Katman-3`);
        assertLayer3Equal(snapshotLayer3(docTurn2), snapshotLayer3(doc0), `${label} tur-2 Katman-3`);
      }

      const k5Doc10 = migrateFromIdeBytes(new Uint8Array(fs.readFileSync(K5_IDE10_PATH)), "k5-v2-strict.ide10");
      const k5Doc11 = migrateFromIdeBytes(new Uint8Array(fs.readFileSync(K5_IDE11_PATH)), "k5-v2-strict.ide11");
      const s5Cols10 = k5Doc10.graph.columns.filter((c) => c.name === "S5");
      const s5Cols11 = k5Doc11.graph.columns.filter((c) => c.name === "S5");
      assert.equal(s5Cols10.length, 3, "K5 .ide10 içinde 3 adet S5 kolonu olmalı");
      assert.equal(s5Cols11.length, 3, "K5 .ide11 içinde 3 adet S5 kolonu olmalı");
      for (const col of s5Cols10) {
        assert.equal(col.sectionKind, "circle", "K5 .ide10 S5 sectionKind === circle olmalı");
        assertApprox(col.diameterM ?? null, 0.5, "K5 .ide10 S5 diameterM === 0.50", 1e-4);
      }
      for (const col of s5Cols11) {
        assert.equal(col.sectionKind, "circle", "K5 .ide11 S5 sectionKind === circle olmalı");
        assertApprox(col.diameterM ?? null, 0.5, "K5 .ide11 S5 diameterM === 0.50", 1e-4);
      }
      const colTakeoff10 = computeRealTakeoff(k5Doc10).byCategory.find((r) => r.key === "column");
      const colTakeoff11 = computeRealTakeoff(k5Doc11).byCategory.find((r) => r.key === "column");
      assert.ok(colTakeoff10, "K5 .ide10 kolon metrajı bulunmalı");
      assert.ok(colTakeoff11, "K5 .ide11 kolon metrajı bulunmalı");
      assertApprox(colTakeoff10.concreteM3, colTakeoff11.concreteM3, "K5 .ide10 vs .ide11 kolon concreteM3", 1e-4);
      assertApprox(colTakeoff10.formworkM2, colTakeoff11.formworkM2, "K5 .ide10 vs .ide11 kolon formworkM2", 1e-4);
    },
  );

  it(
    "Gerçek k5-v2-strict.ide11: tek özellik mutasyonu (RD1 0.55 → 0.60 m) izolasyon testi",
    { skip: !HAS_REAL_FIXTURES },
    () => {
      const k5Bytes = new Uint8Array(fs.readFileSync(K5_IDE11_PATH));
      const baseDoc = migrateFromIdeBytes(k5Bytes, "k5-v2-strict.ide11");
      const baseCounts = snapshotCounts(baseDoc);
      const baseRaft = baseDoc.graph.foundations.find(
        (f): f is RaftFoundationV2 => f.foundationKind === "raft",
      );
      assert.ok(baseRaft, "Gerçek K5'te RD1 radye temel bulunamadı");
      assertApprox(baseRaft.thicknessM, 0.55, "Gerçek K5 RD1 taban kalınlığı", 1e-4);

      const mutatedDoc = structuredClone(baseDoc);
      const targetRaft = mutatedDoc.graph.foundations.find(
        (f): f is RaftFoundationV2 => f.foundationKind === "raft" && f.id === baseRaft.id,
      );
      assert.ok(targetRaft);
      targetRaft.thicknessM = 0.6;

      const mutBundle = exportDocumentBundleForDownload(mutatedDoc, {
        target: "both",
        strictLossless: true,
        fixedTimestamp: DEFAULT_WEB_CLI_EXPORT_TIMESTAMP,
      });
      const mutExp = assertExportBundleOk(mutBundle, "real-k5-mut");

      for (const fmt of ["ide10", "ide11"] as const) {
        const outBytes = fmt === "ide10" ? mutExp.ide10Bytes : mutExp.ide11Bytes;
        const roundDoc = migrateFromIdeBytes(outBytes, `real-k5-mut.${fmt}`);
        const reRaft = roundDoc.graph.foundations.find(
          (f): f is RaftFoundationV2 => f.foundationKind === "raft",
        );
        assert.ok(reRaft);
        assertApprox(reRaft.thicknessM, 0.6, `real-k5-${fmt}: RD1 kalınlığı 0.60 m`, 1e-4);
        assert.deepEqual(
          snapshotCounts(roundDoc),
          baseCounts,
          `real-k5-${fmt}: eleman sayıları korunmalı`,
        );
        assertLayer3Equal(
          snapshotLayer3(roundDoc),
          snapshotLayer3(baseDoc),
          `real-k5-${fmt}: Katman-3 korunmalı`,
        );
        assert.equal(
          roundDoc.graph.columns.length,
          baseDoc.graph.columns.length,
          `real-k5-${fmt}: kolon sayısı korunmalı`,
        );
        for (let i = 0; i < baseDoc.graph.columns.length; i++) {
          const a = roundDoc.graph.columns[i]!;
          const e = baseDoc.graph.columns[i]!;
          assert.equal(a.name, e.name, `real-k5-${fmt}: kolon adı[${i}]`);
          assert.equal(a.sectionKind, e.sectionKind, `real-k5-${fmt}: kolon ${a.name} sectionKind`);
          if (a.name === "S5") {
            assert.equal(a.sectionKind, "circle", `real-k5-${fmt}: kolon S5 dairesel olmalı`);
            assertApprox(a.diameterM ?? null, 0.5, `real-k5-${fmt}: kolon S5 diameterM`, 1e-4);
          }
          assertApprox(a.bM, e.bM, `real-k5-${fmt}: kolon ${a.name} bM`, 1e-4);
          assertApprox(a.hM, e.hM, `real-k5-${fmt}: kolon ${a.name} hM`, 1e-4);
        }
        assert.equal(
          roundDoc.graph.beams.length,
          baseDoc.graph.beams.length,
          `real-k5-${fmt}: kiriş sayısı korunmalı`,
        );
        for (let i = 0; i < baseDoc.graph.beams.length; i++) {
          const a = roundDoc.graph.beams[i]!;
          const e = baseDoc.graph.beams[i]!;
          assert.equal(a.name, e.name, `real-k5-${fmt}: kiriş adı[${i}]`);
          assertApprox(a.bM, e.bM, `real-k5-${fmt}: kiriş ${a.name} bM`, 1e-4);
          assertApprox(a.hM, e.hM, `real-k5-${fmt}: kiriş ${a.name} hM`, 1e-4);
        }
      }
    },
  );

  it(
    "Gerçek .hsyncad.json yedek özdeşliği (2-katlı örnek.hsyncad.json & K5 yeniden dışa aktarım)",
    { skip: !HAS_REAL_FIXTURES },
    () => {
      const sampleJsonText = fs.readFileSync(SAMPLE2_HSYNCAD_JSON_PATH, "utf8");
      const sampleDoc = parseHsyncadDocumentV2Json(sampleJsonText);
      const sampleBundle1 = exportDocumentBundleForDownload(sampleDoc, {
        target: "both",
        strictLossless: true,
        fixedTimestamp: DEFAULT_WEB_CLI_EXPORT_TIMESTAMP,
      });
      const sampleExp1 = assertExportBundleOk(sampleBundle1, "real-sample2-json-1");
      const sampleDoc2 = parseHsyncadDocumentV2Json(sampleExp1.hsyncadText);
      assert.deepEqual(
        computeDocumentHashes(sampleDoc2),
        computeDocumentHashes(sampleDoc),
        "Gerçek 2-katlı .hsyncad.json hash özdeşliği",
      );
      const sampleBundle2 = exportDocumentBundleForDownload(sampleDoc2, {
        target: "both",
        strictLossless: true,
        fixedTimestamp: DEFAULT_WEB_CLI_EXPORT_TIMESTAMP,
      });
      assertExportBundleOk(sampleBundle2, "real-sample2-json-2");
      assert.equal(
        sampleBundle2.files.find((f) => f.format === "ide10")?.sha256,
        sampleBundle1.files.find((f) => f.format === "ide10")?.sha256,
      );
      assert.equal(
        sampleBundle2.files.find((f) => f.format === "ide11")?.sha256,
        sampleBundle1.files.find((f) => f.format === "ide11")?.sha256,
      );
    },
  );
});
