import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";

import {
  EXACT_TF_TO_KN,
  createEmptyDocumentV2,
  createStandardConcreteMaterialV2,
  createStandardSteelMaterialV2,
  knownFact,
  type AxisEntityV2,
  type BeamEntityV2,
  type ColumnEntityV2,
  type HsyncadDocumentV2,
  type SlabEntityV2,
  type TieBeamFoundationV2,
} from "../document-v2";
import { computeSiteCoefficients } from "../tbdy-wizard";
import { compileDocumentToIde10 } from "./compile-ide10";
import { compileDocumentToIde11 } from "./compile-ide11";
import {
  LOSSLESS_HSYNCAD_GUARANTEE_TR,
  exportDocumentBundleForDownload,
  serializeDocumentLosslessHsyncadBytes,
} from "./web-cli-export-bridge";

function nodeSha256(bytes: Uint8Array): string {
  return crypto.createHash("sha256").update(bytes).digest("hex");
}

function buildCleanPortableFrameDoc(): HsyncadDocumentV2 {
  const doc = createEmptyDocumentV2({
    documentId: "o10-bridge-frame-01",
    name: "İzomorfik Çerçeve Testi",
    floorHeightM: 3.0,
    concreteGrade: "C25/30",
  });
  doc.graph.materials = [
    createStandardConcreteMaterialV2("C25/30", "mat-c25", "user"),
    createStandardSteelMaterialV2("B420C", "mat-b420c", "user"),
  ];

  const site = computeSiteCoefficients("ZC", 0.92, 0.24);
  const tbdy = doc.graph.analysisSettings.tabs.tbdySeismic;
  tbdy.ss = knownFact(0.92, "user", "accepted");
  tbdy.s1 = knownFact(0.24, "user", "accepted");
  tbdy.soilClass = knownFact("ZC", "user", "accepted");
  tbdy.sds = knownFact(site.sds, "user", "accepted");
  tbdy.sd1 = knownFact(site.sd1, "user", "accepted");
  tbdy.bks = knownFact(3, "user", "accepted");
  tbdy.importanceI = knownFact(1.0, "user", "accepted");
  tbdy.liveLoadParticipationN = knownFact(0.3, "user", "accepted");
  tbdy.rCoefficientX = knownFact(7, "user", "accepted");
  tbdy.rCoefficientY = knownFact(6, "user", "accepted");
  tbdy.dCoefficientX = knownFact(2.5, "user", "accepted");
  tbdy.dCoefficientY = knownFact(2.5, "user", "accepted");
  tbdy.spectrumId = knownFact("DSF1", "user", "accepted");
  tbdy.latitude = knownFact(39.6601, "user", "accepted");
  tbdy.longitude = knownFact(35.8832, "user", "accepted");
  tbdy.wizardCompleted = knownFact(true, "user", "accepted");

  const soil = doc.graph.analysisSettings.tabs.foundationSoil;
  soil.koKnM3 = knownFact(3200 * EXACT_TF_TO_KN, "user", "accepted");
  soil.qtKnM2 = knownFact(28 * EXACT_TF_TO_KN, "user", "accepted");
  soil.soilClass = knownFact("ZC", "user", "accepted");
  doc.graph.rcParameters.dialogs.coverExposure.exposureClass = knownFact("XC2", "user", "accepted");

  const axes: AxisEntityV2[] = [
    {
      id: "ax-A",
      nativeId: null,
      kind: "axis",
      name: "A",
      floorId: "floor-0",
      layer: "Aks",
      geometryKind: "line",
      start: { x: 0, y: 0 },
      end: { x: 0, y: 4 },
      orientation: "vertical",
      labelSide: "both",
      extensionStartM: 1,
      extensionEndM: 1,
      isMinor: false,
      dwgProvenance: null,
    },
    {
      id: "ax-B",
      nativeId: null,
      kind: "axis",
      name: "B",
      floorId: "floor-0",
      layer: "Aks",
      geometryKind: "line",
      start: { x: 4.5, y: 0 },
      end: { x: 4.5, y: 4 },
      orientation: "vertical",
      labelSide: "both",
      extensionStartM: 1,
      extensionEndM: 1,
      isMinor: false,
      dwgProvenance: null,
    },
    {
      id: "ax-1",
      nativeId: null,
      kind: "axis",
      name: "1",
      floorId: "floor-0",
      layer: "Aks",
      geometryKind: "line",
      start: { x: 0, y: 0 },
      end: { x: 4.5, y: 0 },
      orientation: "horizontal",
      labelSide: "both",
      extensionStartM: 1,
      extensionEndM: 1,
      isMinor: false,
      dwgProvenance: null,
    },
    {
      id: "ax-2",
      nativeId: null,
      kind: "axis",
      name: "2",
      floorId: "floor-0",
      layer: "Aks",
      geometryKind: "line",
      start: { x: 0, y: 4 },
      end: { x: 4.5, y: 4 },
      orientation: "horizontal",
      labelSide: "both",
      extensionStartM: 1,
      extensionEndM: 1,
      isMinor: false,
      dwgProvenance: null,
    },
  ];
  doc.graph.axes.push(...axes);

  const cols: ColumnEntityV2[] = [
    { id: "c1", name: "S01", x: 0, y: 0 },
    { id: "c2", name: "S02", x: 4.5, y: 0 },
    { id: "c3", name: "S03", x: 0, y: 4 },
    { id: "c4", name: "S04", x: 4.5, y: 4 },
  ].map((c) => ({
    id: c.id,
    nativeId: null,
    kind: "column" as const,
    name: c.name,
    floorId: "floor-0",
    materialId: "mat-c25",
    layer: "Kolon",
    sectionKind: "rect" as const,
    position: { x: c.x, y: c.y },
    bM: 0.4,
    hM: 0.4,
    rotationRad: 0,
    anchorMode: "center" as const,
    eccentricityXM: 0,
    eccentricityYM: 0,
    worldLockedFaces: null,
    baseOffsetM: 0,
    topOffsetM: 0,
    heightOverrideM: null,
    leanXM: 0,
    leanYM: 0,
    support: { restrained: [true, true, true, true, true, true], stiffness: null },
    rebarLockDS: { mode: "auto" as const },
    dwgProvenance: null,
  }));
  doc.graph.columns.push(...cols);

  const mkBeam = (id: string, name: string, sx: number, sy: number, ex: number, ey: number, sc: string, ec: string): BeamEntityV2 => ({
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
    align: "center",
    eccentricityM: 0,
    worldLockedFace: null,
    topOffsetM: 0,
    endTopOffsetM: 0,
    curveSagittaM: 0,
    isInverted: false,
    connections: {
      start: { kind: "column", entityId: sc },
      end: { kind: "column", entityId: ec },
    },
    wallLoadSpec: null,
    rebarLockDS: { mode: "auto" },
    dwgProvenance: null,
  });
  doc.graph.beams.push(
    mkBeam("b1", "K101", 0, 0, 4.5, 0, "c1", "c2"),
    mkBeam("b2", "K102", 0, 4, 4.5, 4, "c3", "c4"),
    mkBeam("b3", "K103", 0, 0, 0, 4, "c1", "c3"),
    mkBeam("b4", "K104", 4.5, 0, 4.5, 4, "c2", "c4"),
  );

  const slab: SlabEntityV2 = {
    id: "s1",
    nativeId: null,
    kind: "slab",
    slabSystem: "plate",
    name: "D01",
    floorId: "floor-0",
    materialId: "mat-c25",
    layer: "Döşeme",
    contour: [{ x: 0, y: 0 }, { x: 4.5, y: 0 }, { x: 4.5, y: 4 }, { x: 0, y: 4 }],
    boundaryElementIds: ["b1", "b4", "b2", "b3"],
    thicknessM: 0.15,
    topOffsetM: 0,
    cantileverEdges: [],
    deadFinishLoadKnM2: knownFact(0.15 * EXACT_TF_TO_KN, "user", "accepted"),
    liveLoadKnM2: knownFact(0.2 * EXACT_TF_TO_KN, "user", "accepted"),
    designAxisIds: [],
    openingIds: [],
    rebarLockDS: { mode: "auto" },
    dwgProvenance: null,
  };
  doc.graph.slabs.push(slab);

  return doc;
}

test("Web↔CLI O10 köprüsü: target='both' ile .ide10, .ide11 ve .hsyncad.json CLI derleyicisiyle bit-birebir aynı SHA-256 ve O4=true üretir", () => {
  const doc = buildCleanPortableFrameDoc();
  const FIXED_TS = 1765745000;

  const bundleA = exportDocumentBundleForDownload(doc, {
    target: "both",
    strictLossless: true,
    fixedTimestamp: FIXED_TS,
  });
  const bundleB = exportDocumentBundleForDownload(doc, {
    target: "both",
    strictLossless: true,
    fixedTimestamp: FIXED_TS,
  });

  // Doğrudan CLI derleyicileriyle birebir karşılaştırma (O10)
  const cliIde10 = compileDocumentToIde10(doc, { strictLossless: true, fixedTimestamp: FIXED_TS });
  const cliIde11 = compileDocumentToIde11(doc, { strictLossless: true, fixedTimestamp: FIXED_TS });

  assert.equal(bundleA.ok, true);
  assert.equal(cliIde10.ok, true);
  assert.equal(cliIde11.ok, true);

  const f10 = bundleA.files.find((f) => f.format === "ide10")!;
  const f11 = bundleA.files.find((f) => f.format === "ide11")!;
  const fHsyn = bundleA.files.find((f) => f.format === "hsyncad")!;

  assert.ok(f10.bytes instanceof Uint8Array);
  assert.ok(f11.bytes instanceof Uint8Array);
  assert.ok(fHsyn.bytes instanceof Uint8Array);

  // Bit-birebir bayt ve SHA-256 eşitliği (pure-JS sha256 === Node crypto sha256 === CLI sha256)
  assert.equal(f10.sha256, cliIde10.sha256);
  assert.equal(f10.sha256, nodeSha256(f10.bytes));
  assert.deepEqual(f10.bytes, cliIde10.bytes);

  assert.equal(f11.sha256, cliIde11.sha256);
  assert.equal(f11.sha256, nodeSha256(f11.bytes));
  assert.deepEqual(f11.bytes, cliIde11.bytes);

  assert.equal(fHsyn.sha256, nodeSha256(fHsyn.bytes));
  assert.equal(
    bundleA.disclosure.o10DeterminismStamp.bundleManifestSha256,
    bundleB.disclosure.o10DeterminismStamp.bundleManifestSha256,
  );

  // Bağımsız sınır doğrulayıcı & O4 çapraz sürüm eşitliği
  assert.equal(f10.verifierReport?.ok, true);
  assert.equal(f11.verifierReport?.ok, true);
  assert.equal(bundleA.disclosure.crossVersionO4Summary.checked, true);
  assert.equal(bundleA.disclosure.crossVersionO4Summary.ok, true);
  assert.equal(bundleA.disclosure.crossVersionO4Summary.mismatches.length, 0);
  assert.equal(bundleA.disclosure.blockedFormats.length, 0);
  assert.equal(bundleA.disclosure.hsyncadBackupIncluded, true);
  assert.equal(bundleA.disclosure.losslessGuaranteeTr, LOSSLESS_HSYNCAD_GUARANTEE_TR);

  // .hsyncad.json tam kayıpsız geri okunabilir
  const decodedJson = JSON.parse(new TextDecoder().decode(fHsyn.bytes)) as HsyncadDocumentV2;
  assert.equal(decodedJson.documentId, doc.documentId);
  assert.equal(decodedJson.graph.columns.length, 4);
  assert.equal(decodedJson.graph.beams.length, 4);
});

test("Şeffaf ön-bildirim: v10'da korpussuz bağ kirişi (BK01) strictLossless ile .ide10'u bloklarken .ide11 ve .hsyncad.json yedeği eksiksiz üretilir", () => {
  const doc = buildCleanPortableFrameDoc();
  const bk01: TieBeamFoundationV2 = {
    id: "fnd-bk01",
    nativeId: null,
    kind: "foundation",
    foundationKind: "tieBeam",
    name: "BK01",
    floorId: "floor-0",
    materialId: "mat-c25",
    layer: "Bağ Kirişi",
    start: { x: 0, y: 0 },
    end: { x: 4.5, y: 0 },
    bM: 0.35,
    hM: 0.55,
    topOffsetM: 0,
    rebarLockDS: { mode: "auto" },
    dwgProvenance: null,
  };
  doc.graph.foundations.push(bk01);

  const bundle = exportDocumentBundleForDownload(doc, {
    target: "both",
    strictLossless: true,
    fixedTimestamp: 1765745000,
  });

  // .ide10 bloklu, .ide11 + .hsyncad.json üretildi
  assert.equal(bundle.ok, false);
  assert.deepEqual(bundle.disclosure.blockedFormats, ["ide10"]);
  assert.ok(bundle.disclosure.producedFormats.includes("ide11"));
  assert.ok(bundle.disclosure.producedFormats.includes("hsyncad"));
  assert.equal(bundle.ide10Result?.ok, false);
  assert.equal(bundle.ide11Result?.ok, true);
  assert.equal(bundle.files.find((f) => f.format === "ide11")?.verifierReport?.ok, true);
  assert.ok(
    bundle.disclosure.blockedOrRestrictedItemsTr.some((msg) =>
      msg.includes("UNVERIFIED_V10_TIE_BEAM"),
    ),
    "Blokaj bildiriminde UNVERIFIED_V10_TIE_BEAM açıkça yer almalı",
  );
  assert.equal(bundle.disclosure.crossVersionO4Summary.checked, false);
  assert.ok(bundle.hsyncadBackup !== null);
});

test("target='hsyncad' yalnız kayıpsız .hsyncad.json üretir ve köprü kodu saf izomorfiktir (node:/Buffer/Blob içermez)", () => {
  const doc = buildCleanPortableFrameDoc();
  const direct = serializeDocumentLosslessHsyncadBytes(doc);
  const bundle = exportDocumentBundleForDownload(doc, {
    target: "hsyncad",
    fileBaseName: "Örnek Şantiye 01",
  });

  assert.equal(bundle.ok, true);
  assert.equal(bundle.ide10Result, null);
  assert.equal(bundle.ide11Result, null);
  assert.equal(bundle.files.length, 1);
  assert.equal(bundle.files[0]!.fileName, "ornek-santiye-01.hsyncad.json");
  assert.equal(bundle.files[0]!.sha256, direct.sha256);

  // İzomorfik garanti: kaynak kodda node:, Buffer veya Blob yok
  const srcPath = path.resolve(
    "c:/Users/hsyn/Desktop/muhendis-mimar-portali/src/lib/hsyncad/authoring/web-cli-export-bridge.ts",
  );
  const src = fs.readFileSync(srcPath, "utf8");
  assert.equal(/from\s+["']node:/.test(src), false, "node:* import'u yasaktır");
  assert.equal(/\bBuffer\b/.test(src), false, "Node Buffer kullanımı yasaktır");
  assert.equal(/\bnew\s+Blob\b/.test(src), false, "DOM Blob kullanımı yasaktır");
});
