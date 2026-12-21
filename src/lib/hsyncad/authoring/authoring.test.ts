import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

import {
  createEmptyDocumentV2,
  createShearWallOpeningV2,
  createStandardConcreteMaterialV2,
  createStandardSteelMaterialV2,
  knownFact,
  unknownFact,
  type BeamEntityV2,
  type ColumnEntityV2,
  type HsyncadDocumentV2,
  type ShearWallEntityV2,
} from "../document-v2";
import {
  encodeCp1254NulString,
  sealIdeCarrierHeader,
  validateIdeCarrier,
} from "../ide-import/ide-binary-codec";
import { decodeCp1254 } from "../ide-import/cp1254";
import {
  BACKBONE_V10_META,
  BACKBONE_V11_META,
  RelocationCycleError,
  RelocationEngine,
  buildSemanticExportIR,
  buildSymbolTable,
  collectGrammarAssumptions,
  compileDocumentToIde10,
  compileDocumentToIde11,
  encodeStrictCp1254NulString,
  evaluateCompileObligations,
  loadSanitizedBackbone,
  resolveBeamLateralOffsetM,
  verifyBackboneIntegrity,
  verifyCompiledIdeBytes,
  verifyCrossVersionEquivalence,
} from "./index";

const FIXED_TIMESTAMP = 1765654306;

/** P0: 0-elemanlı, özelleştirilmiş proje adı ve tam Katman-3 R1/R3 ayarlı boş proje. */
function createP0CustomEmptyDocument(): HsyncadDocumentV2 {
  const doc = createEmptyDocumentV2({
    documentId: "p0-empty-custom",
    name: "P0 Boş Proje — Şantiye",
    floorHeightM: 3.2,
    concreteGrade: "C30/37",
  });
  doc.graph.floors[0]!.name = "Zemin Kat";
  const seismic = doc.graph.analysisSettings.tabs.tbdySeismic;
  seismic.ss = knownFact(0.512, "user", "accepted");
  seismic.s1 = knownFact(0.164, "user", "accepted");
  seismic.soilClass = knownFact("ZC", "user", "accepted");
  seismic.bks = knownFact(3, "user", "accepted");
  seismic.importanceI = knownFact(1.0, "user", "accepted");
  seismic.rCoefficientX = knownFact(7, "user", "accepted");
  seismic.liveLoadParticipationN = knownFact(0.3, "user", "accepted");
  seismic.spectrumId = knownFact("DSF1", "user", "accepted");
  seismic.latitude = knownFact(39.9208, "user", "accepted");
  seismic.longitude = knownFact(32.8541, "user", "accepted");
  doc.graph.analysisSettings.tabs.foundationSoil.koKnM3 = knownFact(3000 * 9.80665, "user", "accepted");
  doc.graph.analysisSettings.tabs.foundationSoil.qtKnM2 = knownFact(45 * 9.80665, "user", "accepted");
  doc.graph.rcParameters.dialogs.coverExposure.exposureClass = knownFact("XC2", "user", "accepted");
  return doc;
}

/**
 * P1 — Erken Ayırt Edici Örnek (ANA-PLAN Faz 1):
 * - Yeni kat + Türkçe uzun ad ("Zemin Kat — Şantiye Örneği ĞŞİ" + "1. Normal Kat — Çatı Altı")
 * - Yatay/Düşey/Eğik aks (Tip 6)
 * - Kaçık dikdörtgen kolon + dairesel kolon + poligon kolon (Tip 4)
 * - Ters yönlü yüz-hizalı 25×50 kiriş + duvar yükü 10580 + saplama bağlantı referansı (Tip 5)
 * - Dinamik R1 (C30/37, γ=2.50 tf/m³) & R3 (ko=3080 tf/m³, qt=55 tf/m², XC2)
 */
function createP1EarlyDiscriminatorDocument(): HsyncadDocumentV2 {
  const doc = createEmptyDocumentV2({
    documentId: "p1-early-discriminator",
    name: "P1 Erken Ayırt Edici — Şantiye ĞŞİ",
    floorHeightM: 3.1,
    concreteGrade: "C30/37",
  });

  doc.graph.floors = [
    {
      id: "floor-zemin",
      nativeId: null,
      name: "Zemin Kat — Şantiye Örneği ĞŞİ",
      index: 0,
      elevationM: 0,
      heightM: 3.1,
      architecturalOffsetM: 0,
      isRigidX: false,
      isRigidY: false,
      isBasement: false,
      isElevatorMachineRoom: false,
      liveLoadParticipationN: knownFact(0.3, "user", "accepted"),
    },
    {
      id: "floor-normal-1",
      nativeId: null,
      name: "1. Normal Kat — Çatı Öncesi ÜÖÇ",
      index: 1,
      elevationM: 3.1,
      heightM: 2.9,
      architecturalOffsetM: 0,
      isRigidX: false,
      isRigidY: false,
      isBasement: false,
      isElevatorMachineRoom: false,
      liveLoadParticipationN: knownFact(0.3, "user", "accepted"),
    },
  ];

  doc.graph.materials = [
    createStandardConcreteMaterialV2("C30/37", "mat-c30", "user"),
    createStandardSteelMaterialV2("B420C", "mat-b420c", "user"),
  ];

  const p1Seismic = doc.graph.analysisSettings.tabs.tbdySeismic;
  p1Seismic.ss = knownFact(0.429, "user", "accepted");
  p1Seismic.s1 = knownFact(0.143, "user", "accepted");
  p1Seismic.sds = knownFact(0.3861, "user", "accepted");
  p1Seismic.sd1 = knownFact(0.1144, "user", "accepted");
  p1Seismic.soilClass = knownFact("ZC", "user", "accepted");
  p1Seismic.bks = knownFact(3, "user", "accepted");
  p1Seismic.importanceI = knownFact(1.0, "user", "accepted");
  p1Seismic.rCoefficientX = knownFact(6, "user", "accepted");
  p1Seismic.liveLoadParticipationN = knownFact(0.3, "user", "accepted");
  p1Seismic.spectrumId = knownFact("DSF1", "user", "accepted");
  p1Seismic.latitude = knownFact(39.6584, "user", "accepted");
  p1Seismic.longitude = knownFact(35.8734, "user", "accepted");
  doc.graph.analysisSettings.tabs.foundationSoil.koKnM3 = knownFact(3080 * 9.80665, "user", "accepted");
  doc.graph.analysisSettings.tabs.foundationSoil.qtKnM2 = knownFact(55 * 9.80665, "user", "accepted");
  doc.graph.rcParameters.dialogs.coverExposure.exposureClass = knownFact("XC2", "user", "accepted");

  doc.graph.axes = [
    {
      id: "ax-1",
      nativeId: null,
      kind: "axis",
      name: "A1",
      floorId: "floor-zemin",
      layer: "Aks",
      geometryKind: "line",
      start: { x: 0, y: 0 },
      end: { x: 6, y: 0 },
      orientation: "horizontal",
      labelSide: "both",
      extensionStartM: 1.0,
      extensionEndM: 1.0,
      isMinor: false,
      dwgProvenance: null,
    },
    {
      id: "ax-2",
      nativeId: null,
      kind: "axis",
      name: "B1",
      floorId: "floor-zemin",
      layer: "Aks",
      geometryKind: "line",
      start: { x: 0, y: 0 },
      end: { x: 0, y: 5 },
      orientation: "vertical",
      labelSide: "start",
      extensionStartM: 0.75,
      extensionEndM: 0.5,
      isMinor: false,
      dwgProvenance: null,
    },
    {
      id: "ax-diag",
      nativeId: null,
      kind: "axis",
      name: "E1",
      floorId: "floor-normal-1",
      layer: "Aks",
      geometryKind: "line",
      start: { x: 0, y: 0 },
      end: { x: 6, y: 4 },
      orientation: "inclined",
      labelSide: "end",
      extensionStartM: 0.5,
      extensionEndM: 0.5,
      isMinor: true,
      dwgProvenance: null,
    },
  ];

  const colEccentric: ColumnEntityV2 = {
    id: "col-s01",
    nativeId: null,
    kind: "column",
    name: "S01",
    floorId: "floor-zemin",
    materialId: "mat-c30",
    layer: "Kolon",
    sectionKind: "rect",
    position: { x: 0, y: 0 },
    bM: 0.4,
    hM: 0.6,
    rotationRad: Math.PI / 6,
    anchorMode: "custom",
    eccentricityXM: 0.08,
    eccentricityYM: -0.05,
    worldLockedFaces: {
      alongB: { normalWorld: { x: 0, y: 1 }, offsetFromOriginM: 0.25 },
      alongH: null,
    },
    baseOffsetM: 0,
    topOffsetM: 0,
    heightOverrideM: null,
    leanXM: 0,
    leanYM: 0,
    support: { restrained: [true, true, true, true, true, true], stiffness: null },
    rebarLockDS: { mode: "auto" },
    dwgProvenance: null,
  };

  const colCircle: ColumnEntityV2 = {
    id: "col-s02",
    nativeId: null,
    kind: "column",
    name: "S02",
    floorId: "floor-zemin",
    materialId: "mat-c30",
    layer: "Kolon",
    sectionKind: "circle",
    position: { x: 6, y: 0 },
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
  };

  const colPoly: ColumnEntityV2 = {
    id: "col-s03",
    nativeId: null,
    kind: "column",
    name: "S03",
    floorId: "floor-normal-1",
    materialId: "mat-c30",
    layer: "Kolon",
    sectionKind: "polygon",
    position: { x: 6, y: 4 },
    bM: 0.6,
    hM: 0.6,
    polygonPointsM: [
      { x: 0, y: 0 },
      { x: 0.6, y: 0 },
      { x: 0.6, y: 0.25 },
      { x: 0.25, y: 0.25 },
      { x: 0.25, y: 0.6 },
      { x: 0, y: 0.6 },
    ],
    rotationRad: 0,
    anchorMode: "corner",
    eccentricityXM: 0,
    eccentricityYM: 0,
    worldLockedFaces: null,
    baseOffsetM: 0,
    topOffsetM: 0,
    heightOverrideM: null,
    leanXM: 0,
    leanYM: 0,
    support: { restrained: [false, false, false, false, false, false], stiffness: null },
    rebarLockDS: { mode: "auto" },
    dwgProvenance: null,
  };

  doc.graph.columns = [colEccentric, colCircle, colPoly];

  // Ters yönlü çizilmiş (6,0 -> 0,0) yüz-hizalı 25x50 ana kiriş + duvar yükü (10580)
  const beamReversed: BeamEntityV2 = {
    id: "beam-k101",
    nativeId: null,
    kind: "beam",
    role: "primary",
    name: "K101",
    floorId: "floor-zemin",
    materialId: "mat-c30",
    layer: "Kiriş",
    start: { x: 6, y: 0 },
    end: { x: 0, y: 0 },
    bM: 0.25,
    hM: 0.5,
    align: "topOrLeftFace",
    eccentricityM: 0,
    // Kuzey (+Y) dünya yüzü y = +0.125 düzlemine sabit
    worldLockedFace: { normalWorld: { x: 0, y: 1 }, offsetFromOriginM: 0.125 },
    topOffsetM: 0,
    endTopOffsetM: 0,
    curveSagittaM: 0,
    isInverted: false,
    connections: {
      start: { kind: "column", entityId: "col-s02" },
      end: { kind: "column", entityId: "col-s01" },
    },
    wallLoadSpec: {
      causeId: "wall-k101-10580",
      wallHeightM: 2.6,
      unitWeightKnM2: 3.2,
      lineLoadKnPerM: 8.32,
    },
    rebarLockDS: { mode: "auto" },
    dwgProvenance: null,
  };

  // Saplama kiriş (V-B): K101'e saplanan ikinci kiriş
  const beamSecondary: BeamEntityV2 = {
    id: "beam-k102",
    nativeId: null,
    kind: "beam",
    role: "secondary",
    name: "K102",
    floorId: "floor-zemin",
    materialId: "mat-c30",
    layer: "Kiriş",
    start: { x: 3, y: 0 },
    end: { x: 3, y: 4 },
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
      start: { kind: "beam", entityId: "beam-k101", t: 0.5 },
      end: null,
    },
    wallLoadSpec: null,
    rebarLockDS: { mode: "auto" },
    dwgProvenance: null,
  };

  // Üst kattaki kiriş
  const beamUpper: BeamEntityV2 = {
    id: "beam-k201",
    nativeId: null,
    kind: "beam",
    role: "primary",
    name: "K201",
    floorId: "floor-normal-1",
    materialId: "mat-c30",
    layer: "Kiriş",
    start: { x: 0, y: 4 },
    end: { x: 6, y: 4 },
    bM: 0.25,
    hM: 0.5,
    align: "bottomOrRightFace",
    eccentricityM: 0,
    worldLockedFace: null,
    topOffsetM: 0,
    endTopOffsetM: 0,
    curveSagittaM: 0,
    isInverted: false,
    connections: {
      start: null,
      end: { kind: "column", entityId: "col-s03" },
    },
    wallLoadSpec: {
      causeId: "wall-k201-10580",
      wallHeightM: 2.4,
      unitWeightKnM2: 2.5,
      lineLoadKnPerM: 6.0,
    },
    rebarLockDS: { mode: "auto" },
    dwgProvenance: null,
  };

  doc.graph.beams = [beamReversed, beamSecondary, beamUpper];
  return doc;
}

/** Verilen CP1254 uzunluk önekli dizeyi ham baytlarda ilk geçtiği konumda bulur. */
function findLengthPrefixedStringOffset(bytes: Uint8Array, text: string, from = 0): number {
  const needle = encodeCp1254NulString(text);
  outer: for (let i = Math.max(0, from); i + needle.length <= bytes.length; i++) {
    for (let j = 0; j < needle.length; j++) {
      if (bytes[i + j] !== needle[j]) continue outer;
    }
    return i;
  }
  return -1;
}

describe("T-F1.2 — Donörsüz .ide10 & .ide11 Çift Hedefli Derleyici ve Bağımsız Sınır Okuyucu", () => {
  it("1. Gömülü sanitize v10 ve v11 omurgaları SHA-256, 0 sızıntı ve 0 F9 akışıyla doğrulanır", () => {
    const v10 = loadSanitizedBackbone("ide10");
    const v11 = loadSanitizedBackbone("ide11");

    const rep10 = verifyBackboneIntegrity(v10, "ide10");
    const rep11 = verifyBackboneIntegrity(v11, "ide11");

    assert.equal(rep10.ok, true, `v10 omurga bütünlük hatası: ${rep10.errors.join("; ")}`);
    assert.equal(rep10.sha256, BACKBONE_V10_META.expectedSha256);
    assert.equal(rep10.formatVersion, 201091);
    assert.equal(rep10.forbiddenLeaks.length, 0);
    assert.equal(rep10.f9StreamCount, 0);

    assert.equal(rep11.ok, true, `v11 omurga bütünlük hatası: ${rep11.errors.join("; ")}`);
    assert.equal(rep11.sha256, BACKBONE_V11_META.expectedSha256);
    assert.equal(rep11.formatVersion, 211280);
    assert.equal(rep11.lockStudent, 0);
    assert.equal(rep11.lockDemo, 0);
    assert.equal(rep11.forbiddenLeaks.length, 0);
    assert.equal(rep11.f9StreamCount, 0);
  });

  it("2. Bozulmuş omurga (CRC veya SHA-256 veya C25 TEST sızıntısı) verifyBackboneIntegrity tarafından reddedilir", () => {
    const corrupted = loadSanitizedBackbone("ide11");
    corrupted[500] ^= 0xff;
    const rep = verifyBackboneIntegrity(corrupted, "ide11");
    assert.equal(rep.ok, false);
    assert.ok(rep.errors.some((e) => e.includes("SHA-256") || e.includes("CRC32")));
  });

  it("3. P0 boş özelleştirilmiş proje donörsüz .ide10 ve .ide11 derlenir ve bağımsız doğrulayıcıdan geçer", () => {
    const doc = createP0CustomEmptyDocument();
    const res10 = compileDocumentToIde10(doc, { fixedTimestamp: FIXED_TIMESTAMP });
    const res11 = compileDocumentToIde11(doc, { fixedTimestamp: FIXED_TIMESTAMP });

    assert.equal(res10.ok, true, `P0 v10 hata: ${JSON.stringify(res10.diagnostics)}`);
    assert.equal(res11.ok, true, `P0 v11 hata: ${JSON.stringify(res11.diagnostics)}`);
    assert.ok(res10.bytes && res10.bytes.byteLength > 200_000);
    assert.ok(res11.bytes && res11.bytes.byteLength > 200_000);

    const v10 = verifyCompiledIdeBytes(res10.bytes, {
      expectedFormat: "ide10",
      expectedIr: buildSemanticExportIR(doc),
      expectedSymbolTable: res10.symbolTable,
    });
    const v11 = verifyCompiledIdeBytes(res11.bytes, {
      expectedFormat: "ide11",
      expectedIr: buildSemanticExportIR(doc),
      expectedSymbolTable: res11.symbolTable,
    });

    assert.equal(v10.ok, true, `P0 v10 bağımsız doğrulama hatası: ${JSON.stringify(v10.issues)}`);
    assert.equal(v11.ok, true, `P0 v11 bağımsız doğrulama hatası: ${JSON.stringify(v11.issues)}`);
    assert.equal(v10.parseIde10Status, "empty_zero_elements_ok");
    assert.equal(v11.parseIde10Status, "empty_zero_elements_ok");
    assert.equal(v10.f9ResultStreamCount, 0);
    assert.equal(v11.f9ResultStreamCount, 0);
    assert.equal(v10.projectName, doc.name);
    assert.equal(v11.projectName, doc.name);
  });

  it("4. P1 Erken Ayırt Edici Örnek — hem .ide10 hem .ide11 derlenir ve parseIde10 + bağımsız doğrulayıcıdan geçer", () => {
    const doc = createP1EarlyDiscriminatorDocument();
    const ir = buildSemanticExportIR(doc);

    const res10 = compileDocumentToIde10(doc, { fixedTimestamp: FIXED_TIMESTAMP });
    const res11 = compileDocumentToIde11(doc, { fixedTimestamp: FIXED_TIMESTAMP });

    assert.equal(res10.ok, true, `P1 v10 derleme hatası: ${JSON.stringify(res10.diagnostics)}`);
    assert.equal(res11.ok, true, `P1 v11 derleme hatası: ${JSON.stringify(res11.diagnostics)}`);
    assert.ok(res10.bytes);
    assert.ok(res11.bytes);

    const ver10 = verifyCompiledIdeBytes(res10.bytes, {
      expectedFormat: "ide10",
      expectedIr: ir,
      expectedSymbolTable: res10.symbolTable,
    });
    const ver11 = verifyCompiledIdeBytes(res11.bytes, {
      expectedFormat: "ide11",
      expectedIr: ir,
      expectedSymbolTable: res11.symbolTable,
    });

    assert.equal(ver10.ok, true, `P1 v10 doğrulama hatası: ${JSON.stringify(ver10.issues)}`);
    assert.equal(ver11.ok, true, `P1 v11 doğrulama hatası: ${JSON.stringify(ver11.issues)}`);
    assert.equal(ver10.parseIde10Status, "parsed_ok");
    assert.equal(ver11.parseIde10Status, "parsed_ok");

    // Katlar + Türkçe uzun adlar
    assert.equal(ver10.floors.length, 2);
    assert.equal(ver10.floors[0]!.name, "Zemin Kat — Şantiye Örneği ĞŞİ");
    assert.equal(ver10.floors[1]!.name, "1. Normal Kat — Çatı Öncesi ÜÖÇ");
    assert.equal(ver11.floors[0]!.name, "Zemin Kat — Şantiye Örneği ĞŞİ");
    assert.equal(ver11.floors[1]!.name, "1. Normal Kat — Çatı Öncesi ÜÖÇ");

    // Eleman sayıları: 3 aks + 3 kolon + 3 kiriş = 9
    assert.equal(ver10.elements.length, 9);
    assert.equal(ver11.elements.length, 9);

    // K101 kirişi duvar yükü (10580) ve saplama referansı
    const k101v10 = ver10.elements.find((e) => e.name === "K101");
    const k102v10 = ver10.elements.find((e) => e.name === "K102");
    assert.ok(k101v10);
    assert.ok(k102v10);
    assert.ok(Math.abs((k101v10.width ?? 0) - 0.25) < 1e-6);
    assert.ok(Math.abs((k101v10.height ?? 0) - 0.5) < 1e-6);
    assert.ok(Math.abs((k101v10.wallLoadKnPerM ?? 0) - 8.32) < 1e-6);
    assert.ok(k102v10.relations.includes(k101v10.nativeId), "Saplama kiriş K102, ana kiriş K101 nativeId referansını taşımalı");

    // R1 & R3 geri okuma
    assert.equal(ver10.materials[0]?.name, "C30/37");
    assert.ok(Math.abs((ver10.materials[0]?.unitWeightTfM3 ?? 0) - 2.5) < 1e-6);
    assert.equal(ver10.r3?.exposureClass, "XC2");
    assert.ok(Math.abs((ver10.r3?.koTfM3 ?? 0) - 3080) < 1e-3);
    assert.ok(Math.abs((ver10.r3?.qtTfM2 ?? 0) - 55) < 1e-3);
  });

  it("5. O4 Çapraz-Sürüm Eşitliği: P1 .ide10 ↔ .ide11 anlamsal olarak tam eşittir", () => {
    const doc = createP1EarlyDiscriminatorDocument();
    const res10 = compileDocumentToIde10(doc, { fixedTimestamp: FIXED_TIMESTAMP });
    const res11 = compileDocumentToIde11(doc, { fixedTimestamp: FIXED_TIMESTAMP });

    assert.ok(res10.bytes && res11.bytes);
    const eq = verifyCrossVersionEquivalence(res10.bytes, res11.bytes);
    assert.equal(eq.ok, true, `O4 çapraz sürüm uyumsuzluğu: ${JSON.stringify(eq.mismatches)}`);
    assert.equal(eq.floorCount, 2);
    assert.equal(eq.elementCount, 9);
  });

  it("6. O10 Determinizm: Aynı belge + fixedTimestamp her çalıştırmada bayt-özdeş SHA-256 üretir", () => {
    const doc = createP1EarlyDiscriminatorDocument();
    const a10 = compileDocumentToIde10(doc, { fixedTimestamp: FIXED_TIMESTAMP });
    const b10 = compileDocumentToIde10(doc, { fixedTimestamp: FIXED_TIMESTAMP });
    const a11 = compileDocumentToIde11(doc, { fixedTimestamp: FIXED_TIMESTAMP });
    const b11 = compileDocumentToIde11(doc, { fixedTimestamp: FIXED_TIMESTAMP });

    assert.equal(a10.sha256, b10.sha256);
    assert.equal(a11.sha256, b11.sha256);
    assert.deepEqual(a10.bytes, b10.bytes);
    assert.deepEqual(a11.bytes, b11.bytes);
  });

  it("7. N1 Negatif Çürütme (Kat Takası): İki geçerli katın adları takas edilip CRC yeniden mühürlense bile SYMBOL_MISMATCH ile REDDEDİLİR", () => {
    const doc = createP1EarlyDiscriminatorDocument();
    const res10 = compileDocumentToIde10(doc, { fixedTimestamp: FIXED_TIMESTAMP });
    assert.ok(res10.bytes);

    // İki katı eşit CP1254 uzunluklu isimlerle oluşturup yerlerini takas edelim ki bayt boyutu sabit kalsın
    const docEqualLen = createP1EarlyDiscriminatorDocument();
    docEqualLen.graph.floors[0]!.name = "KAT ALFA 01";
    docEqualLen.graph.floors[1]!.name = "KAT BETA 02";
    const compiled = compileDocumentToIde10(docEqualLen, { fixedTimestamp: FIXED_TIMESTAMP });
    assert.ok(compiled.bytes);

    const tampered = new Uint8Array(compiled.bytes);
    // Gerçek ideCAD akışında üst kat ("KAT BETA 02", ordinal=1) taban kattan ("KAT ALFA 01", ordinal=0) ÖNCE gelir
    const offUpper = findLengthPrefixedStringOffset(tampered, "KAT BETA 02", 88);
    const offBase = findLengthPrefixedStringOffset(tampered, "KAT ALFA 01", offUpper + 16);
    assert.ok(offUpper > 0 && offBase > offUpper, "İki kat adı yukarıdan-aşağıya sırada bulunmalı");

    // İki geçerli kat adını birbirleriyle takas et (yalnızca kat başlığı adını)
    const encA = encodeCp1254NulString("KAT ALFA 01");
    const encB = encodeCp1254NulString("KAT BETA 02");
    tampered.set(encA, offUpper);
    tampered.set(encB, offBase);

    // CRC32'yi yeniden mühürle (taşıyıcı başlığı geçerli görünür!)
    const carrier = validateIdeCarrier(compiled.bytes);
    sealIdeCarrierHeader(tampered, {
      formatVersion: carrier.formatVersion,
      encodedFlag: carrier.encodedFlag,
    });

    // Kör (expectedSymbolTable OLMADAN) doğrulama dahi SYMBOL_MISMATCH yakalamalı!
    const blindReport = verifyCompiledIdeBytes(tampered, { expectedFormat: "ide10" });
    assert.equal(blindReport.ok, false);
    assert.ok(
      blindReport.issues.some((issue) => issue.code === "SYMBOL_MISMATCH"),
      `Beklenen SYMBOL_MISMATCH bulunamadı: ${JSON.stringify(blindReport.issues)}`,
    );

    // Sembol tablosuyla doğrulama da SYMBOL_MISMATCH yakalamalı!
    const boundReport = verifyCompiledIdeBytes(tampered, {
      expectedFormat: "ide10",
      expectedSymbolTable: compiled.symbolTable,
    });
    assert.equal(boundReport.ok, false);
    assert.ok(boundReport.issues.some((issue) => issue.code === "SYMBOL_MISMATCH"));
  });

  it("8. N1 Negatif Çürütme (Biçem Sembolü Takası): İki geçerli biçem/katman sembolü takas edilip CRC mühürlendiğinde SYMBOL_MISMATCH ile REDDEDİLİR", () => {
    const doc = createP1EarlyDiscriminatorDocument();
    const compiled = compileDocumentToIde11(doc, { fixedTimestamp: FIXED_TIMESTAMP });
    assert.ok(compiled.bytes);

    const tampered = new Uint8Array(compiled.bytes);
    // Aynı uzunlukta iki geçerli katman/biçem sembolü: "Kolon" (slen=6) <-> "Kiriş" (slen=6)
    const offKiris = findLengthPrefixedStringOffset(tampered, "Kiriş", 130_000);
    const offKolon = findLengthPrefixedStringOffset(tampered, "Kolon", 130_000);
    assert.ok(offKiris > 0 && offKolon > 0, "Kiriş ve Kolon biçem sembolleri omurgada bulunmalı");

    const encKiris = encodeCp1254NulString("Kiriş");
    const encKolon = encodeCp1254NulString("Kolon");
    assert.equal(encKiris.length, encKolon.length);

    tampered.set(encKolon, offKiris);
    tampered.set(encKiris, offKolon);

    const carrier = validateIdeCarrier(compiled.bytes);
    sealIdeCarrierHeader(tampered, {
      formatVersion: carrier.formatVersion,
      encodedFlag: carrier.encodedFlag,
    });

    const report = verifyCompiledIdeBytes(tampered, {
      expectedFormat: "ide11",
      expectedSymbolTable: compiled.symbolTable,
    });
    assert.equal(report.ok, false);
    assert.ok(
      report.issues.some((issue) => issue.code === "SYMBOL_MISMATCH"),
      `Biçem takası SYMBOL_MISMATCH üretmedi: ${JSON.stringify(report.issues)}`,
    );
  });

  it("9. O2 Negatif Gramer Kapısı: assumption:true gramer satırına dayanan veya desteksiz fiziksel alan strictLossless modda BLOKLANIR", () => {
    const doc = createP1EarlyDiscriminatorDocument();
    // .ide10'da korpussuz olduğu için dürüstçe kapılı bağ kirişi (prim=15) + desteksiz bölme duvarı (DW tip 2) ekle
    doc.graph.foundations.push({
      id: "fnd-bk01",
      nativeId: null,
      kind: "foundation",
      foundationKind: "tieBeam",
      name: "BK01",
      floorId: "floor-zemin",
      materialId: "mat-c30",
      layer: "Bağ Kirişi",
      start: { x: 0, y: 0 },
      end: { x: 6, y: 0 },
      bM: 0.35,
      hM: 0.55,
      topOffsetM: 0,
      rebarLockDS: { mode: "auto" },
      dwgProvenance: null,
    });
    doc.graph.partitionWalls.push({
      id: "pw-dw01",
      nativeId: null,
      kind: "partitionWall",
      name: "DW01",
      floorId: "floor-zemin",
      layer: "Duvar",
      start: { x: 0, y: 2 },
      end: { x: 6, y: 2 },
      thicknessM: 0.19,
      heightM: 2.6,
      unitWeightKnM2: knownFact(3.2, "user", "accepted"),
      causeId: "dw-01",
      overridesUpperFloorBeam10580: false,
      dwgProvenance: null,
    });

    const res10 = compileDocumentToIde10(doc, { strictLossless: true, fixedTimestamp: FIXED_TIMESTAMP });
    assert.equal(res10.ok, false);
    assert.equal(res10.bytes, null);
    assert.ok(
      res10.diagnostics.some(
        (d) =>
          d.severity === "error" &&
          d.code === "UNVERIFIED_V10_TIE_BEAM" &&
          d.elementId === "fnd-bk01" &&
          d.reason.includes(".hsyncad"),
      ),
    );
    assert.ok(res10.diagnostics.some((d) => d.severity === "error" && d.elementId === "pw-dw01"));

    // Gramer assumption:true listesinin boş olmadığı doğrulanır
    const assumptions = collectGrammarAssumptions();
    assert.ok(assumptions.length >= 8, `ide10-grammar.json en az 8 VARSAYIM satırı içermeli, bulunan: ${assumptions.length}`);

    // Enjekte edilen zorunlu gramer kuralı assumption:true olursa derleyici reddetmeli
    const ir = buildSemanticExportIR(createP0CustomEmptyDocument());
    const fakeGrammar = {
      semaSurumu: "1.0.2",
      kayitTipleri: [{ id: "ELEMAN-GEOMETRI", kaynak: "VARSAYIM", assumption: true }],
    };
    const guard = evaluateCompileObligations(ir, "ide10", {
      strictLossless: true,
      grammarOverride: fakeGrammar,
    });
    assert.equal(guard.blocked, true);
    assert.ok(guard.diagnostics.some((d) => d.code === "GRAMMAR_ASSUMPTION_BLOCKED"));
  });

  it("10. Aynı isimli iki kat asla aynı sayaca / nativeId'ye bağlanmaz ve #1885 biçemleri ad+tür anahtarıyla bağlanır", () => {
    const doc = createP0CustomEmptyDocument();
    doc.graph.floors.push({
      id: "floor-1-dupname",
      nativeId: null,
      name: "Zemin Kat", // İlk kat ile aynı ad!
      index: 1,
      elevationM: 3.2,
      heightM: 3.0,
      architecturalOffsetM: 0,
      isRigidX: false,
      isRigidY: false,
      isBasement: false,
      isElevatorMachineRoom: false,
      liveLoadParticipationN: knownFact(0.3, "user", "accepted"),
    });

    const ir = buildSemanticExportIR(doc);
    const backbone = loadSanitizedBackbone("ide10");
    const sym = buildSymbolTable(ir, backbone);

    const f0 = sym.floorsById.get("floor-0");
    const f1 = sym.floorsById.get("floor-1-dupname");
    assert.ok(f0 && f1);
    assert.notEqual(f0.nativeId, f1.nativeId);
    assert.notEqual(f0.ordinal, f1.ordinal);

    // #1885 / düz gövde biçemleri ad+tür sembol anahtarıyla bağlanır
    const contStyle = sym.stylesByKey.get("linetype:CONTINUOUS");
    const beamLayer = sym.stylesByKey.get("layer:Kiriş");
    const colLayer = sym.stylesByKey.get("layer:Kolon");
    assert.ok(contStyle, "linetype:CONTINUOUS sembolü bağlanmalı");
    assert.ok(beamLayer, "layer:Kiriş sembolü bağlanmalı");
    assert.ok(colLayer, "layer:Kolon sembolü bağlanmalı");
    assert.notEqual(beamLayer.symbolIndex, colLayer.symbolIndex);
  });

  it("11. RelocationEngine: döngüsel bağımlılık algılandığında LAYOUT_CYCLE hatası fırlatır", () => {
    const engine = new RelocationEngine();
    engine.defineSymbol("symA", 100);
    engine.defineSymbol("symB", 200);
    engine.addRelocation({
      owner: "symA",
      field: "nextPtr",
      base: 100,
      targetSymbol: "symB",
      addend: 0,
      width: 4,
      signed: false,
      endian: "le",
    });
    engine.addRelocation({
      owner: "symB",
      field: "backPtr",
      base: 200,
      targetSymbol: "symA",
      addend: 0,
      width: 4,
      signed: false,
      endian: "le",
    });

    assert.throws(
      () => engine.resolveAll(new Uint8Array(512)),
      (err: unknown) => err instanceof RelocationCycleError && err.code === "LAYOUT_CYCLE",
    );
  });

  it("12. RelocationEngine: değişken uzunluklu Türkçe CP1254 dizeleri kayıpsız kodlar ve ? ikamesini reddeder", () => {
    const turkish = "İıŞşĞğÖöÜüÇç — Şantiye 100€";
    const encoded = encodeStrictCp1254NulString(turkish);
    const view = new DataView(encoded.buffer);
    const slen = view.getUint32(0, true);
    assert.equal(slen, turkish.length + 1);
    assert.equal(encoded[4 + turkish.length], 0);
    const decoded = decodeCp1254(encoded.subarray(4, 4 + turkish.length));
    assert.equal(decoded, turkish);

    // CP1254 dışı karakter (örn. emoji) asla sessizce '?' yapılmaz
    assert.throws(() => encodeStrictCp1254NulString("Kolon 🚀"), /CP1254/);
  });

  it("13. Ters yönlü yüz-hizalı kirişte (start↔end takası) worldLockedFace sabit dünya yüzünü korur", () => {
    const forward: BeamEntityV2 = {
      id: "b-fwd",
      nativeId: null,
      kind: "beam",
      role: "primary",
      name: "K1",
      floorId: "floor-0",
      materialId: "mat-c25",
      layer: "Kiriş",
      start: { x: 0, y: 0 },
      end: { x: 6, y: 0 },
      bM: 0.25,
      hM: 0.5,
      align: "topOrLeftFace",
      eccentricityM: 0,
      worldLockedFace: { normalWorld: { x: 0, y: 1 }, offsetFromOriginM: 0.25 },
      topOffsetM: 0,
      endTopOffsetM: 0,
      curveSagittaM: 0,
      isInverted: false,
      connections: { start: null, end: null },
      wallLoadSpec: null,
      rebarLockDS: { mode: "auto" },
      dwgProvenance: null,
    };

    const reversed: BeamEntityV2 = {
      ...forward,
      id: "b-rev",
      start: { x: 6, y: 0 },
      end: { x: 0, y: 0 },
    };

    const latFwd = resolveBeamLateralOffsetM(forward);
    const latRev = resolveBeamLateralOffsetM(reversed);

    // İleri yönde sol normal +Y: left = latFwd = +0.25, right = 0.0 -> Y aralığı [0.0, 0.25]
    // Ters yönde sol normal -Y: left = latRev, right = latRev - 0.25 -> Y aralığı [-left, -right] = [-latRev, 0.25 - latRev]
    // İkisinin de kuzey (maxY) yüzü +0.25 olmalı!
    const maxYFwd = latFwd;
    const minYFwd = latFwd - 0.25;
    const minYRev = -latRev;
    const maxYRev = -(latRev - 0.25);

    assert.ok(Math.abs(maxYFwd - 0.25) < 1e-9);
    assert.ok(Math.abs(maxYRev - 0.25) < 1e-9);
    assert.ok(Math.abs(minYFwd - minYRev) < 1e-9);
  });

  it("14. Bozuk şablon malzemesi (C25 B420C TEST / γ=2.70) derleyici tarafından reddedilir", () => {
    const doc = createP0CustomEmptyDocument();
    doc.graph.materials[0]!.name = "C25 B420C TEST";
    doc.graph.materials[0]!.unitWeightTfM3 = knownFact(2.7, "user", "accepted");
    doc.graph.materials[0]!.isCorruptedTemplate = true;

    const res = compileDocumentToIde10(doc, { strictLossless: true });
    assert.equal(res.ok, false);
    assert.ok(res.diagnostics.some((d) => d.code === "CORRUPTED_MATERIAL_FORBIDDEN"));
  });

  it("15. Bağımsız doğrulayıcı, CP1254 Türkçe dize bozulmasını ('?' ikamesi) yakalar", () => {
    const doc = createP0CustomEmptyDocument();
    doc.name = "Şantiye Projesi";
    const res = compileDocumentToIde10(doc, { fixedTimestamp: FIXED_TIMESTAMP });
    assert.ok(res.bytes);

    const tampered = new Uint8Array(res.bytes);
    // Başlık proje adındaki 'Ş' (0xde) baytını '?' (0x3f) ile boz ve CRC'yi yeniden mühürle
    assert.equal(tampered[100], 0xde);
    tampered[100] = 0x3f;
    const carrier = validateIdeCarrier(res.bytes);
    sealIdeCarrierHeader(tampered, {
      formatVersion: carrier.formatVersion,
      encodedFlag: carrier.encodedFlag,
    });

    const report = verifyCompiledIdeBytes(tampered, { expectedFormat: "ide10" });
    assert.equal(report.ok, false);
    assert.ok(
      report.issues.some((i) => i.code === "CP1254_CORRUPTION"),
      `Beklenen CP1254_CORRUPTION yok: ${JSON.stringify(report.issues)}`,
    );
  });

  it("16. v11 çıktısında kilit baytları (lockStudent=0, lockDemo=0) ve Blowfish kodlu float64 doğrulanır", () => {
    const doc = createP1EarlyDiscriminatorDocument();
    const res11 = compileDocumentToIde11(doc, { fixedTimestamp: FIXED_TIMESTAMP });
    assert.equal(res11.ok, true);
    assert.ok(res11.bytes);

    const carrier = validateIdeCarrier(res11.bytes);
    assert.equal(carrier.encodedFlag, 1);
    assert.ok(carrier.formatVersion === 211220 || carrier.formatVersion === 211280);

    const ver = verifyCompiledIdeBytes(res11.bytes, { expectedFormat: "ide11" });
    assert.equal(ver.ok, true, `v11 doğrulama hatası: ${JSON.stringify(ver.issues)}`);
    assert.equal(ver.detectedFormat, "ide11");
    assert.equal(ver.lockStudent, 0);
    assert.equal(ver.lockDemo, 0);
  });

  it("17. Mimari izolasyon: independent-verifier.ts, writers/ veya derleyici ofset tablolarını IMPORT ETMEZ", () => {
    const verifierPath = path.join(
      process.cwd(),
      "src",
      "lib",
      "hsyncad",
      "authoring",
      "independent-verifier.ts",
    );
    const source = fs.readFileSync(verifierPath, "utf8");
    assert.equal(/from\s+["']\.\/writers/.test(source), false, "independent-verifier.ts writers/ import edemez!");
    assert.equal(/from\s+["']\.\/templates/.test(source), false, "independent-verifier.ts templates/ import edemez!");
    assert.equal(/from\s+["']\.\/compile-ide/.test(source), false, "independent-verifier.ts compile-ide* import edemez!");
    assert.equal(/from\s+["']\.\/relocation-engine/.test(source), false, "independent-verifier.ts relocation-engine import edemez!");
  });

  it("18. strictLossless=false açık önizleme modunda desteksiz elemanlar warning olarak raporlanır ve desteklenen çekirdek derlenir", () => {
    const doc = createP1EarlyDiscriminatorDocument();
    doc.graph.partitionWalls.push({
      id: "pw-preview",
      nativeId: null,
      kind: "partitionWall",
      name: "DW99",
      floorId: "floor-zemin",
      layer: "Duvar",
      start: { x: 0, y: 1 },
      end: { x: 6, y: 1 },
      thicknessM: 0.19,
      heightM: 2.6,
      unitWeightKnM2: knownFact(3.2, "user", "accepted"),
      causeId: "pw-preview-cause",
      overridesUpperFloorBeam10580: false,
      dwgProvenance: null,
    });

    const res10 = compileDocumentToIde10(doc, { strictLossless: false, fixedTimestamp: FIXED_TIMESTAMP });
    assert.equal(res10.ok, true);
    assert.ok(res10.bytes);
    assert.ok(res10.diagnostics.some((d) => d.severity === "warning" && d.elementId === "pw-preview"));
    assert.equal(res10.coverageReport.omittedElements.includes("pw-preview"), true);
  });

  it("19. 201091 & 211220 sürüm varyantları ve boş F9 yuvaları (includeEmptyF9Slots=true) sıfır F9 sonuç sızıntısıyla doğrulanır", () => {
    const doc = createP1EarlyDiscriminatorDocument();
    const r10 = compileDocumentToIde10(doc, {
      targetVersion: 201091,
      includeEmptyF9Slots: true,
      fixedTimestamp: FIXED_TIMESTAMP,
    });
    const r11 = compileDocumentToIde11(doc, {
      targetVersion: 211220,
      includeEmptyF9Slots: true,
      fixedTimestamp: FIXED_TIMESTAMP,
    });

    assert.equal(r10.ok, true);
    assert.equal(r11.ok, true);
    assert.ok(r10.bytes && r11.bytes);

    const v10 = verifyCompiledIdeBytes(r10.bytes, { expectedFormat: "ide10" });
    const v11 = verifyCompiledIdeBytes(r11.bytes, { expectedFormat: "ide11" });
    assert.equal(v10.ok, true, `201091 doğrulama hatası: ${JSON.stringify(v10.issues)}`);
    assert.equal(v11.ok, true, `211220 doğrulama hatası: ${JSON.stringify(v11.issues)}`);
    assert.equal(v10.formatVersion, 201091);
    assert.equal(v11.formatVersion, 211220);
    assert.equal(v10.f9ResultStreamCount, 0);
    assert.equal(v11.f9ResultStreamCount, 0);
  });

  it("20. parseIde10 geri okumasında daire kolon (S02) ve kiriş kesiti (K101 25/50) v11'de birebir çözülür", async () => {
    const { parseIde10 } = await import("../ide-import/index");
    const doc = createP1EarlyDiscriminatorDocument();
    const res11 = compileDocumentToIde11(doc, { fixedTimestamp: FIXED_TIMESTAMP });
    assert.equal(res11.ok, true);
    assert.ok(res11.bytes);

    const buf = new ArrayBuffer(res11.bytes.byteLength);
    new Uint8Array(buf).set(res11.bytes);
    const parsed = parseIde10(buf, "p1-early-discriminator.ide11");

    const s02 = parsed.elements.find((e) => e.name === "S02");
    const k101 = parsed.elements.find((e) => e.name === "K101");
    assert.ok(s02 && s02.circleSection, "Dairesel kolon S02 circleSection ile geri okunmalı");
    assert.ok(Math.abs(s02.circleSection.radius - 0.25) < 1e-6);
    assert.ok(k101);
    assert.equal(k101.sectionLabel, "25/50");
    assert.ok(Math.abs((k101.height ?? 0) - 0.5) < 1e-6);
  });

  it("21. Yasak FLRF bloğu çıktıda 0 adettir ve FLRF enjekte edilen dosya FORBIDDEN_FLRF_BLOCK ile REDDEDİLİR", () => {
    const doc = createP1EarlyDiscriminatorDocument();
    const res10 = compileDocumentToIde10(doc, { fixedTimestamp: FIXED_TIMESTAMP });
    const res11 = compileDocumentToIde11(doc, { fixedTimestamp: FIXED_TIMESTAMP });
    assert.ok(res10.bytes && res11.bytes);

    const hasFlrf = (b: Uint8Array): boolean => {
      for (let i = 0; i + 4 <= b.length; i++) {
        if (b[i] === 0x46 && b[i + 1] === 0x4c && b[i + 2] === 0x52 && b[i + 3] === 0x46) return true;
      }
      return false;
    };
    assert.equal(hasFlrf(res10.bytes), false, "Temiz .ide10 çıktısında FLRF bulunamaz");
    assert.equal(hasFlrf(res11.bytes), false, "Temiz .ide11 çıktısında FLRF bulunamaz");

    // Geçerli v11 çıktısına FLRF imzası enjekte et ve CRC32'yi yeniden mühürle
    const tampered = new Uint8Array(res11.bytes);
    tampered.set([0x46, 0x4c, 0x52, 0x46], 200);
    const carrier = validateIdeCarrier(res11.bytes);
    sealIdeCarrierHeader(tampered, {
      formatVersion: carrier.formatVersion,
      encodedFlag: carrier.encodedFlag,
    });

    const report = verifyCompiledIdeBytes(tampered, { expectedFormat: "ide11" });
    assert.equal(report.ok, false);
    assert.ok(
      report.issues.some((i) => i.code === "FORBIDDEN_FLRF_BLOCK"),
      `Beklenen FORBIDDEN_FLRF_BLOCK yok: ${JSON.stringify(report.issues)}`,
    );
  });

  it("22. .ide10 varsayılan sürümü 201091'dir; 201094 başlık damgası hem derleyicide hem doğrulayıcıda VERSION_SCHEMA_MISMATCH ile REDDEDİLİR", () => {
    const doc = createP1EarlyDiscriminatorDocument();
    const defaultRes = compileDocumentToIde10(doc, { fixedTimestamp: FIXED_TIMESTAMP });
    assert.equal(defaultRes.ok, true);
    assert.equal(defaultRes.formatVersion, 201091);
    assert.ok(defaultRes.bytes);

    // 201091 omurga gövdesine 201094 başlık istemi derleyici tarafından açıkça reddedilmeli
    const rejected = compileDocumentToIde10(doc, {
      targetVersion: 201094,
      fixedTimestamp: FIXED_TIMESTAMP,
    });
    assert.equal(rejected.ok, false);
    assert.equal(rejected.bytes, null);
    assert.ok(rejected.diagnostics.some((d) => d.code === "VERSION_SCHEMA_MISMATCH"));

    // 201091 çıktısının başlık sürümünü 201094 yapıp CRC mühürle -> bağımsız doğrulayıcı REDDETMELİ!
    const tamperedHeader = new Uint8Array(defaultRes.bytes);
    sealIdeCarrierHeader(tamperedHeader, {
      formatVersion: 201094,
      encodedFlag: 0,
    });
    const repHeader = verifyCompiledIdeBytes(tamperedHeader, { expectedFormat: "ide10" });
    assert.equal(repHeader.ok, false);
    assert.ok(
      repHeader.issues.some((i) => i.code === "VERSION_SCHEMA_MISMATCH"),
      `Başlık 201094/gövde 201091 uyuşmazlığı yakalanmadı: ${JSON.stringify(repHeader.issues)}`,
    );
  });

  it("23. Gerçek ideCAD konteyner ve sayaçları (floorCount, layerEndSig+17 elemCount, nextNativeId) doğrulanır ve bozulduğunda REDDEDİLİR", () => {
    const doc = createP1EarlyDiscriminatorDocument();
    const ir = buildSemanticExportIR(doc);
    const res11 = compileDocumentToIde11(doc, { fixedTimestamp: FIXED_TIMESTAMP });
    const res10 = compileDocumentToIde10(doc, { fixedTimestamp: FIXED_TIMESTAMP });
    assert.ok(res11.bytes && res10.bytes);

    const ver11 = verifyCompiledIdeBytes(res11.bytes, { expectedFormat: "ide11", expectedIr: ir });
    const ver10 = verifyCompiledIdeBytes(res10.bytes, { expectedFormat: "ide10", expectedIr: ir });
    assert.equal(ver11.ok, true, JSON.stringify(ver11.issues));
    assert.equal(ver10.ok, true, JSON.stringify(ver10.issues));

    // 2 kat: üst katta 3 eleman (E1, S03, K201), zemin katta 6 eleman (A1, B1, S01, S02, K101, K102)
    assert.equal(ver11.containerCounters.floorCount, 2);
    assert.equal(ver11.containerCounters.activeFloorIdx, 1);
    assert.equal(ver11.containerCounters.floorLayerSigCount, 2);
    assert.deepEqual(ver11.containerCounters.floorElemCounts, [3, 6]);
    assert.equal(ver10.containerCounters.floorCount, 2);
    assert.equal(ver10.containerCounters.floorLayerSigCount, 2);
    assert.deepEqual(ver10.containerCounters.floorElemCounts, [3, 6]);

    // Üst katın layerEndSig+17 elemCount sayacını 3 -> 99 yapıp CRC mühürle -> CONTAINER_COUNTER_MISMATCH!
    const tampered = new Uint8Array(res11.bytes);
    const sig = [0x81, 0x18, 0x00, 0x00, 0xf7, 0x8f, 0x00, 0x00, 0x4f, 0x00, 0x00, 0x00];
    const sigOffsets: number[] = [];
    outer: for (let i = 0; i <= tampered.length - sig.length; i++) {
      for (let j = 0; j < sig.length; j++) {
        if (tampered[i + j] !== sig[j]) continue outer;
      }
      sigOffsets.push(i);
    }
    // sigOffsets[0] = proje katman tablosu, sigOffsets[1] = 1. Normal Kat, sigOffsets[2] = Zemin Kat
    assert.equal(sigOffsets.length, 3);
    new DataView(tampered.buffer).setUint32(sigOffsets[1]! + 17, 99, true);
    const carrier = validateIdeCarrier(res11.bytes);
    sealIdeCarrierHeader(tampered, {
      formatVersion: carrier.formatVersion,
      encodedFlag: carrier.encodedFlag,
    });

    const rep = verifyCompiledIdeBytes(tampered, { expectedFormat: "ide11", expectedIr: ir });
    assert.equal(rep.ok, false);
    assert.ok(
      rep.issues.some((i) => i.code === "CONTAINER_COUNTER_MISMATCH"),
      `Beklenen CONTAINER_COUNTER_MISMATCH yok: ${JSON.stringify(rep.issues)}`,
    );
  });

  it("24. Tüm gömülü v10 ve v11 kayıt şablonları 0 PII / 0 C25 TEST / 0 Arzu / 0 Desktop / 0 dolu F9 akışı içerir", async () => {
    const { loadV11RecordTemplate } = await import("./templates/v11-record-templates");
    const { loadV10RecordTemplate } = await import("./templates/v10-record-templates");
    const { scanBackboneForbiddenLeaks, countNonEmptyF9ResultStreams } = await import("./backbone-loader");

    const v11Keys = [
      "axisTail",
      "colRectTail",
      "colCirclePre",
      "colCirclePost",
      "beamPre",
      "beamMid",
      "beamPost",
      "extraFloorBlock",
    ] as const;
    const v10Keys = [
      "axisTail",
      "colRectTail",
      "colCirclePre",
      "colCirclePost",
      "beamPre",
      "beamMid",
      "beamPost",
    ] as const;

    const checkClean = (label: string, raw: Uint8Array): void => {
      const padded = new Uint8Array(88 + raw.byteLength);
      padded.set(raw, 88);
      assert.deepEqual(scanBackboneForbiddenLeaks(padded), [], `${label} yasak PII/sızıntı içeriyor`);
      assert.equal(countNonEmptyF9ResultStreams(padded), 0, `${label} dolu F9 akışı içeriyor`);
      const ascii = Buffer.from(raw).toString("latin1");
      assert.equal(/C25\s*B420C\s*TEST|Arzu|\\Desktop\\|\\Users\\/i.test(ascii), false, `${label} ham metin PII içeriyor`);
    };

    for (const k of v11Keys) checkClean(`v11:${k}`, loadV11RecordTemplate(k));
    for (const k of v10Keys) checkClean(`v10:${k}`, loadV10RecordTemplate(k));
  });

  it("25. V10-RC1: .ide10 çıktısında PN2+2791 (projEnd+2774) orijinal 256 korunur; nextNativeId CONTINUOUS-33'e yazılır ve bozulursa REDDEDİLİR", () => {
    const doc = createP1EarlyDiscriminatorDocument();
    const ir = buildSemanticExportIR(doc);
    const res10 = compileDocumentToIde10(doc, { fixedTimestamp: FIXED_TIMESTAMP });
    assert.equal(res10.ok, true);
    assert.ok(res10.bytes);

    const bytes = res10.bytes;
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const carrier = validateIdeCarrier(bytes);
    const bodyProjOff = findLengthPrefixedStringOffset(bytes, carrier.projectName, 120);
    assert.ok(bodyProjOff >= 120, "Gövde proje adı çapası bulunmalı");
    const projEnd = bodyProjOff + 4 + carrier.projectNameByteLength;

    // 1) bb10'da projEnd + 2774 (PN2 + 2791) asla ezilmez; orijinal 256 (0x100) korunur!
    const preserved256 = view.getUint32(projEnd + 2774, true);
    assert.equal(preserved256, 256, `v10 projEnd+2774 orijinal 256 korunmalı, okunan: ${preserved256}`);

    // 2) Gerçek v10 nextNativeId ofseti = CONTINUOUS - 33 (> maxElementNativeId)
    const contOff = findLengthPrefixedStringOffset(bytes, "CONTINUOUS", projEnd);
    assert.ok(contOff > projEnd + 3500, "v10 CONTINUOUS çapası projEnd+3630 civarında olmalı");
    const v10NextId = view.getUint32(contOff - 33, true);
    let maxElemId = 0;
    for (const sym of res10.symbolTable.elementsById.values()) {
      if (sym.nativeId > maxElemId) maxElemId = sym.nativeId;
    }
    assert.ok(v10NextId > maxElemId, `v10 CONTINUOUS-33 nextNativeId (${v10NextId}) > maxElemId (${maxElemId}) olmalı`);

    const verOk = verifyCompiledIdeBytes(bytes, { expectedFormat: "ide10", expectedIr: ir });
    assert.equal(verOk.ok, true, JSON.stringify(verOk.issues));
    assert.equal(verOk.containerCounters.nextNativeId, v10NextId);

    // 3) Negatif test: projEnd + 2774 alanı 256 dışına bozulup CRC mühürlenirse CONTAINER_COUNTER_MISMATCH!
    const tampered = new Uint8Array(bytes);
    new DataView(tampered.buffer).setUint32(projEnd + 2774, 500011, true);
    sealIdeCarrierHeader(tampered, {
      formatVersion: carrier.formatVersion,
      encodedFlag: carrier.encodedFlag,
    });
    const verBad = verifyCompiledIdeBytes(tampered, { expectedFormat: "ide10", expectedIr: ir });
    assert.equal(verBad.ok, false);
    assert.ok(
      verBad.issues.some((i) => i.code === "CONTAINER_COUNTER_MISMATCH"),
      `v10 projEnd+2774 bozulması CONTAINER_COUNTER_MISMATCH üretmeli: ${JSON.stringify(verBad.issues)}`,
    );
  });

  it("26. V10-RC2/RC3 & S01/S02/S03/K101: .ide10 kolon hasLocalProfile=1, 2B koordinat hizası ve kiriş ofsetleri doğrulanır", async () => {
    const { loadV10RecordTemplate } = await import("./templates/v10-record-templates");
    const { parseIde10 } = await import("../ide-import/index");

    // Ham v10 şablonlarında donör koordinatı (22.764 / 6.551) olmamalı ve colCirclePre@100 = 1 olmalı
    const tplRect = loadV10RecordTemplate("colRectTail");
    const tplRectView = new DataView(tplRect.buffer, tplRect.byteOffset, tplRect.byteLength);
    assert.equal(tplRectView.getFloat64(491, true), 0);
    assert.equal(tplRectView.getFloat64(499, true), 0);
    const tplCirc = loadV10RecordTemplate("colCirclePre");
    const tplCircView = new DataView(tplCirc.buffer, tplCirc.byteOffset, tplCirc.byteLength);
    assert.equal(tplCircView.getUint32(100, true), 1, "v10 colCirclePre@100 hasLocalProfile=1 olmalı");
    assert.equal(tplCircView.getFloat64(136, true), 0);
    assert.equal(tplCircView.getFloat64(144, true), 0);

    const doc = createP1EarlyDiscriminatorDocument();
    const res10 = compileDocumentToIde10(doc, { fixedTimestamp: FIXED_TIMESTAMP });
    assert.equal(res10.ok, true);
    assert.ok(res10.bytes);
    const bytes = res10.bytes;
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

    const findAfterColor = (elemName: string, color: number): number => {
      const nameBytes = encodeCp1254NulString(elemName);
      const needle = new Uint8Array(nameBytes.length + 4);
      needle.set(nameBytes, 0);
      new DataView(needle.buffer).setUint32(nameBytes.length, color, true);
      outer: for (let i = 100_000; i + needle.length <= bytes.length; i++) {
        for (let j = 0; j < needle.length; j++) {
          if (bytes[i + j] !== needle[j]) continue outer;
        }
        return i + needle.length;
      }
      return -1;
    };

    // S01 (dikdörtgen, kaçıklı, 30° dönük, position=(0,0))
    const acS01 = findAfterColor("S01", 1000000004);
    assert.ok(acS01 > 0, "S01 v10 kaydı bulunmalı");
    assert.equal(view.getUint32(acS01 + 12, true), 0x520);
    assert.equal(view.getUint32(acS01 + 24, true), 6);
    assert.equal(view.getUint32(acS01 + 455, true), 0);
    assert.ok(Math.abs(view.getFloat64(acS01 + 459, true) - 0.28) < 1e-9);
    assert.ok(Math.abs(view.getFloat64(acS01 + 467, true) - 0.25) < 1e-9);
    assert.ok(Math.abs(view.getFloat64(acS01 + 475, true) - 0.4) < 1e-9);
    assert.ok(Math.abs(view.getFloat64(acS01 + 483, true) - 0.6) < 1e-9);
    assert.ok(Math.abs(view.getFloat64(acS01 + 491, true) - 0) < 1e-9, "S01 refX = 0 olmalı");
    assert.ok(Math.abs(view.getFloat64(acS01 + 499, true) - 0) < 1e-9, "S01 refY = 0 olmalı");
    assert.ok(Math.abs(view.getFloat64(acS01 + 507, true) - 0) < 1e-9);
    assert.ok(Math.abs(view.getFloat64(acS01 + 515, true) - 0) < 1e-9);
    assert.ok(Math.abs(view.getFloat64(acS01 + 1558, true) - 30) < 1e-6, "S01 angleDeg = 30 olmalı");
    assert.equal(view.getUint32(acS01 + 872, true), 201091);
    assert.equal(view.getUint32(acS01 + 927, true), 201091);
    assert.equal(view.getUint32(acS01 + 982, true), 201091);

    // S02 (daire, Ø50, 25 nokta, position=(6,0))
    const acS02 = findAfterColor("S02", 1000000004);
    assert.ok(acS02 > 0, "S02 v10 kaydı bulunmalı");
    assert.equal(view.getUint32(acS02 + 12, true), 0x7e0);
    assert.equal(view.getUint32(acS02 + 24, true), 1);
    assert.equal(view.getUint32(acS02 + 100, true), 1, "S02 hasLocalProfile@100 = 1 olmalı");
    assert.ok(Math.abs(view.getFloat64(acS02 + 104, true) - 0.25) < 1e-9);
    assert.ok(Math.abs(view.getFloat64(acS02 + 120, true) - 0.5) < 1e-9);
    assert.ok(Math.abs(view.getFloat64(acS02 + 136, true) - 6.0) < 1e-6, "S02 refX = 6.0 olmalı");
    assert.ok(Math.abs(view.getFloat64(acS02 + 144, true) - 0.0) < 1e-6, "S02 refY = 0.0 olmalı");
    assert.equal(view.getUint32(acS02 + 917, true), 201091);
    assert.equal(view.getUint32(acS02 + 972, true), 201091);
    assert.equal(view.getUint32(acS02 + 1027, true), 201091);

    // S03 (poligon L-kolon, 6 nokta, position=(6,4)) — Faz 9: 0x200 çember bayrağı kapalı (0x5e0)
    const acS03 = findAfterColor("S03", 1000000004);
    assert.ok(acS03 > 0, "S03 v10 kaydı bulunmalı");
    assert.equal(view.getUint32(acS03 + 12, true), 0x5e0);
    assert.equal(view.getUint32(acS03 + 12, true) & 0x200, 0, "S03 poligon 0x200 çember bayrağı kapalı olmalı");
    assert.equal(view.getUint32(acS03 + 24, true), 1);
    assert.equal(view.getUint32(acS03 + 100, true), 1, "S03 hasLocalProfile@100 = 1 olmalı");
    const expectedS03Cx = (6 + 6.6 + 6.6 + 6.25 + 6.25 + 6) / 6;
    const expectedS03Cy = (4 + 4 + 4.25 + 4.25 + 4.6 + 4.6) / 6;
    assert.ok(Math.abs(view.getFloat64(acS03 + 136, true) - expectedS03Cx) < 1e-6, "S03 refX poligon merkezi olmalı");
    assert.ok(Math.abs(view.getFloat64(acS03 + 144, true) - expectedS03Cy) < 1e-6, "S03 refY poligon merkezi olmalı");
    assert.equal(view.getUint32(acS03 + 613, true), 201091);
    assert.equal(view.getUint32(acS03 + 668, true), 201091);
    assert.equal(view.getUint32(acS03 + 723, true), 201091);

    // S03 localPoly (6 × 16 B @acS03+510) + ref tam olarak L-poligon köşelerini geri vermeli
    const expectedLPoly = [
      { x: 6, y: 4 },
      { x: 6.6, y: 4 },
      { x: 6.6, y: 4.25 },
      { x: 6.25, y: 4.25 },
      { x: 6.25, y: 4.6 },
      { x: 6, y: 4.6 },
    ];
    for (let pi = 0; pi < expectedLPoly.length; pi++) {
      const lx = view.getFloat64(acS03 + 510 + pi * 16, true);
      const ly = view.getFloat64(acS03 + 510 + pi * 16 + 8, true);
      assert.ok(Math.abs(expectedS03Cx + lx - expectedLPoly[pi]!.x) < 1e-6);
      assert.ok(Math.abs(expectedS03Cy + ly - expectedLPoly[pi]!.y) < 1e-6);
    }

    // K101 (kiriş, 25x50, duvar yükü 10580)
    const acK101 = findAfterColor("K101", 1000000001);
    assert.ok(acK101 > 0, "K101 v10 kaydı bulunmalı");
    assert.equal(view.getUint32(acK101 + 258, true), 1);
    assert.ok(Math.abs(view.getFloat64(acK101 + 262, true) - 0.5) < 1e-9);

    // parseIde10 v10 geri okumasında S02 (25 noktalı çember r=0.25), S03 (6 noktalı L-poligon) ve K101 ("25/50") çözülür
    const buf = new ArrayBuffer(bytes.byteLength);
    new Uint8Array(buf).set(bytes);
    const parsed = parseIde10(buf, "p1-early-discriminator.ide10");
    const s02Parsed = parsed.elements.find((e) => e.name === "S02");
    const s03Parsed = parsed.elements.find((e) => e.name === "S03");
    const k101Parsed = parsed.elements.find((e) => e.name === "K101");
    assert.ok(s02Parsed && s02Parsed.points.length === 25, "v10 S02 25 noktalı daire olarak geri okunmalı");
    for (const pt of s02Parsed.points) {
      assert.ok(Math.abs(Math.hypot(pt.x - 6, pt.y - 0) - 0.25) < 1e-6);
    }
    assert.ok(s03Parsed && s03Parsed.points.length === 6, "v10 S03 6 noktalı poligon olarak geri okunmalı");
    assert.ok(k101Parsed && k101Parsed.sectionLabel === "25/50");
  });

  it("27. F2-C1: v11 colCirclePre@136 ve colRectTail donör koordinatları sıfırdır; (10,7) daire & (12,8) poligon kolon v10/v11 sızıntısız yazılır", async () => {
    const { loadV11RecordTemplate } = await import("./templates/v11-record-templates");
    const { decodeIdeNumericBlock } = await import("../ide-import/numeric-codec");

    const readDecF64 = (buf: Uint8Array, off: number): number => {
      const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
      const b = decodeIdeNumericBlock(dv, off);
      return new DataView(b.buffer).getFloat64(0, true);
    };

    // 1. Ham v11 şablonlarında donör (4,0) veya etiket koordinatı kalmamış olmalı
    const tplCirc = loadV11RecordTemplate("colCirclePre");
    const tplCircView = new DataView(tplCirc.buffer, tplCirc.byteOffset, tplCirc.byteLength);
    assert.equal(tplCircView.getUint32(100, true), 1);
    assert.equal(tplCircView.getFloat64(136, true), 0);
    assert.equal(tplCircView.getFloat64(144, true), 0);
    assert.equal(tplCircView.getFloat64(152, true), 0);
    assert.equal(tplCircView.getFloat64(160, true), 0);
    assert.equal(readDecF64(tplCirc, 168), 0);
    assert.equal(readDecF64(tplCirc, 176), 0);
    assert.equal(readDecF64(tplCirc, 184), 0);
    assert.equal(readDecF64(tplCirc, 192), 0);

    const tplRect = loadV11RecordTemplate("colRectTail");
    const tplRectView = new DataView(tplRect.buffer, tplRect.byteOffset, tplRect.byteLength);
    assert.equal(tplRectView.getFloat64(491, true), 0);
    assert.equal(tplRectView.getFloat64(499, true), 0);
    assert.equal(readDecF64(tplRect, 523), 0);
    assert.equal(readDecF64(tplRect, 531), 0);
    assert.equal(readDecF64(tplRect, 539), 0);
    assert.equal(readDecF64(tplRect, 547), 0);

    // 2. (4,0) dışındaki konumlara yerleştirilmiş kolonlar: S01@(3,5), S02@(10,7), S03@(12,8)
    const doc = createP1EarlyDiscriminatorDocument();
    doc.graph.columns[0]!.position = { x: 3, y: 5 };
    doc.graph.columns[0]!.worldLockedFaces = null;
    doc.graph.columns[1]!.position = { x: 10, y: 7 };
    doc.graph.columns[2]!.position = { x: 12, y: 8 };

    const res10 = compileDocumentToIde10(doc, { fixedTimestamp: FIXED_TIMESTAMP });
    const res11 = compileDocumentToIde11(doc, { fixedTimestamp: FIXED_TIMESTAMP });
    assert.equal(res10.ok, true, JSON.stringify(res10.diagnostics));
    assert.equal(res11.ok, true, JSON.stringify(res11.diagnostics));
    assert.ok(res10.bytes && res11.bytes);

    const findAfterColor = (bytes: Uint8Array, elemName: string, color: number): number => {
      const nameBytes = encodeCp1254NulString(elemName);
      const needle = new Uint8Array(nameBytes.length + 4);
      needle.set(nameBytes, 0);
      new DataView(needle.buffer).setUint32(nameBytes.length, color, true);
      outer: for (let i = 100_000; i + needle.length <= bytes.length; i++) {
        for (let j = 0; j < needle.length; j++) {
          if (bytes[i + j] !== needle[j]) continue outer;
        }
        return i + needle.length;
      }
      return -1;
    };

    const expectedS03Cx = (12 + 12.6 + 12.6 + 12.25 + 12.25 + 12) / 6;
    const expectedS03Cy = (8 + 8 + 8.25 + 8.25 + 8.6 + 8.6) / 6;

    for (const [label, bytes, encoded] of [
      ["v10", res10.bytes, false] as const,
      ["v11", res11.bytes, true] as const,
    ]) {
      const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
      const readLabelF64 = (off: number) => (encoded ? readDecF64(bytes, off) : dv.getFloat64(off, true));

      // Dikdörtgen S01 @(3, 5)
      const acS01 = findAfterColor(bytes, "S01", 1000000004);
      assert.ok(acS01 > 0, `${label} S01 bulunmalı`);
      assert.ok(Math.abs(dv.getFloat64(acS01 + 491, true) - 3) < 1e-6, `${label} S01 refX=3`);
      assert.ok(Math.abs(dv.getFloat64(acS01 + 499, true) - 5) < 1e-6, `${label} S01 refY=5`);
      assert.ok(readLabelF64(acS01 + 523) > 2.0, `${label} S01 etiket X sızıntısız olmalı`);

      // Dairesel S02 @(10, 7) — asla (4, 0) veya (22.76, 6.55) olmamalı!
      const acS02 = findAfterColor(bytes, "S02", 1000000004);
      assert.ok(acS02 > 0, `${label} S02 bulunmalı`);
      assert.equal(dv.getUint32(acS02 + 100, true), 1);
      assert.ok(Math.abs(dv.getFloat64(acS02 + 136, true) - 10) < 1e-6, `${label} S02 refX=10`);
      assert.ok(Math.abs(dv.getFloat64(acS02 + 144, true) - 7) < 1e-6, `${label} S02 refY=7`);
      assert.ok(Math.abs(dv.getFloat64(acS02 + 152, true) - 10) < 1e-6, `${label} S02 refX2=10`);
      assert.ok(Math.abs(dv.getFloat64(acS02 + 160, true) - 7) < 1e-6, `${label} S02 refY2=7`);
      assert.ok(Math.abs(readLabelF64(acS02 + 168) - 9.7) < 0.05, `${label} S02 labelX1 ≈ 9.7`);
      assert.ok(Math.abs(readLabelF64(acS02 + 176) - 7.3) < 0.05, `${label} S02 labelY1 ≈ 7.3`);

      // Poligon S03 @(12, 8)
      const acS03 = findAfterColor(bytes, "S03", 1000000004);
      assert.ok(acS03 > 0, `${label} S03 bulunmalı`);
      assert.ok(Math.abs(dv.getFloat64(acS03 + 136, true) - expectedS03Cx) < 1e-6, `${label} S03 centroid X`);
      assert.ok(Math.abs(dv.getFloat64(acS03 + 144, true) - expectedS03Cy) < 1e-6, `${label} S03 centroid Y`);
      assert.ok(readLabelF64(acS03 + 168) > 11.5, `${label} S03 etiket X sızıntısız`);
    }

    const eq = verifyCrossVersionEquivalence(res10.bytes, res11.bytes);
    assert.equal(eq.ok, true, JSON.stringify(eq.mismatches));
  });

  it("28. Tam R1 Malzeme: C30/37 + B500C (fck/fyk/fctk/Ec/G/k1/γ=2.50) çift-format geri okunur; çoklu beton sınıfı bloklanır", () => {
    const doc = createP0CustomEmptyDocument();
    doc.graph.materials = [
      createStandardConcreteMaterialV2("C30/37", "mat-c30", "user"),
      createStandardSteelMaterialV2("B500C", "mat-b500c", "user"),
    ];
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

    const expectedFctk = 0.35 * Math.sqrt(30);
    const expectedG = 32000 / (2 * 1.2);
    for (const rep of [v10, v11]) {
      const c = rep.materials[0]!;
      assert.equal(c.name, "C30/37");
      assert.ok(Math.abs(c.fckMpa - 30) < 1e-3);
      assert.ok(Math.abs(c.fykMpa - 500) < 1e-2);
      assert.ok(Math.abs(c.fctkMpa - expectedFctk) < 1e-3);
      assert.ok(Math.abs(c.elasticModulusMpa - 32000) < 1.0);
      assert.ok(Math.abs(c.shearModulusMpa - expectedG) < 1.0);
      assert.ok(Math.abs(c.k1Factor - 0.85) < 1e-6);
      assert.ok(Math.abs(c.gammaS - 1.15) < 1e-6);
      assert.ok(Math.abs(c.gammaC - 1.5) < 1e-6);
      assert.ok(Math.abs(c.unitWeightTfM3 - 2.5) < 1e-6);
    }

    // Negatif: Tek beton sınıfı kuralı ihlali (C25/30 + C30/37) kesin BLOKLANIR
    const multiConcrete = createP0CustomEmptyDocument();
    multiConcrete.graph.materials = [
      createStandardConcreteMaterialV2("C25/30", "mat-c25", "user"),
      createStandardConcreteMaterialV2("C30/37", "mat-c30", "user"),
      createStandardSteelMaterialV2("B420C", "mat-b420c", "user"),
    ];
    const blocked = compileDocumentToIde10(multiConcrete, { strictLossless: true });
    assert.equal(blocked.ok, false);
    assert.ok(blocked.diagnostics.some((d) => d.code === "MULTIPLE_CONCRETE_GRADES_FORBIDDEN"));
  });

  it("29. Tam R3 Katman-3 Kilidi: eksik Katman-3 bloklanır; Ankara/Kayseri verisi İstanbul şablon değerlerini v10/v11'de kesin ezer", () => {
    // 1. Katman-3 eksik boş belge -> strictLossless: true BLOK, strictLossless: false WARNING
    const bareDoc = createEmptyDocumentV2({
      documentId: "layer3-missing",
      name: "Katman3 Eksik",
      floorHeightM: 3.0,
      concreteGrade: "C25/30",
    });
    const blocked = compileDocumentToIde10(bareDoc, { strictLossless: true, fixedTimestamp: FIXED_TIMESTAMP });
    assert.equal(blocked.ok, false);
    assert.ok(blocked.diagnostics.some((d) => d.code === "R3_LAYER3_MISSING" && d.severity === "error"));
    const warned = compileDocumentToIde10(bareDoc, { strictLossless: false, fixedTimestamp: FIXED_TIMESTAMP });
    assert.equal(warned.ok, true);
    assert.ok(warned.diagnostics.some((d) => d.code === "R3_LAYER3_MISSING" && d.severity === "warning"));

    // 2. Özel Katman-3 verisi (soilClass=ZD -> otomatik SDs/SD1, BKS=2 -> otomatik I=1.2)
    const doc = createP0CustomEmptyDocument();
    const s = doc.graph.analysisSettings.tabs.tbdySeismic;
    s.ss = knownFact(0.612, "user", "accepted");
    s.s1 = knownFact(0.185, "user", "accepted");
    s.sds = { state: "unknown", value: null, source: "document", decision: "pending", evidenceRefs: [] };
    s.sd1 = { state: "unknown", value: null, source: "document", decision: "pending", evidenceRefs: [] };
    s.soilClass = knownFact("ZD", "user", "accepted");
    s.bks = knownFact(2, "user", "accepted");
    s.importanceI = { state: "unknown", value: null, source: "document", decision: "pending", evidenceRefs: [] };
    s.rCoefficientX = knownFact(7, "user", "accepted");
    s.rCoefficientY = knownFact(7, "user", "accepted");
    s.liveLoadParticipationN = knownFact(0.6, "user", "accepted");
    s.spectrumId = knownFact("DSF1", "user", "accepted");
    s.latitude = knownFact(38.7312, "user", "accepted");
    s.longitude = knownFact(35.4787, "user", "accepted");
    doc.graph.floors[0]!.liveLoadParticipationN = knownFact(0.6, "user", "accepted");
    doc.graph.analysisSettings.tabs.foundationSoil.koKnM3 = knownFact(3450 * 9.80665, "user", "accepted");
    doc.graph.analysisSettings.tabs.foundationSoil.qtKnM2 = knownFact(62 * 9.80665, "user", "accepted");
    doc.graph.rcParameters.dialogs.coverExposure.exposureClass = knownFact("XC3", "user", "accepted");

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

    for (const rep of [v10, v11]) {
      assert.ok(rep.r3);
      assert.equal(rep.r3.exposureClass, "XC3");
      assert.equal(rep.r3.spectrumId, "DSF1");
      assert.ok(Math.abs((rep.r3.koTfM3 ?? 0) - 3450) < 1e-2);
      assert.ok(Math.abs((rep.r3.qtTfM2 ?? 0) - 62) < 1e-2);
      assert.ok(Math.abs((rep.r3.rEntered ?? 0) - 7) < 1e-6);
      assert.ok(Math.abs((rep.r3.liveLoadParticipationN ?? 0) - 0.6) < 1e-6);
      assert.ok(Math.abs((rep.r3.importanceI ?? 0) - 1.2) < 1e-6);
      assert.ok(Math.abs((rep.r3.ss ?? 0) - 0.612) < 1e-5);
      assert.ok(Math.abs((rep.r3.s1 ?? 0) - 0.185) < 1e-5);
      // ZD için Fs(0.612) ≈ 1.3104 -> SDs ≈ 0.8020; F1(0.185) ≈ 2.23 -> SD1 ≈ 0.4126
      assert.ok((rep.r3.sds ?? 0) > 0.78 && (rep.r3.sds ?? 0) < 0.83);
      assert.ok((rep.r3.sd1 ?? 0) > 0.39 && (rep.r3.sd1 ?? 0) < 0.44);
      assert.ok(Math.abs((rep.r3.latitude ?? 0) - 38.7312) < 1e-4);
      assert.ok(Math.abs((rep.r3.longitude ?? 0) - 35.4787) < 1e-4);
    }

    // 3. Faz 9: DTS/BYS ayrı ikili bayt taşımadığı kanıtlandığından geçerli değerler derlenir;
    // yalnızca geçersiz aralıktaki DTS/BYS değerleri engellenir.
    s.rCoefficientY = knownFact(5, "user", "accepted");
    s.dCoefficientX = knownFact(3, "user", "accepted");
    s.dts = knownFact("1", "user", "accepted");
    s.bys = knownFact(7, "user", "accepted");
    const allowedPhase9R3 = compileDocumentToIde10(doc, { strictLossless: true });
    assert.equal(allowedPhase9R3.ok, true, JSON.stringify(allowedPhase9R3.diagnostics));

    s.dts = knownFact("9z", "user", "accepted");
    s.bys = knownFact(99, "user", "accepted");
    const blockedInvalid = compileDocumentToIde10(doc, { strictLossless: true });
    assert.equal(blockedInvalid.ok, false);
    assert.ok(blockedInvalid.diagnostics.some((d) => d.code === "INVALID_R3_DTS_VALUE"));
    assert.ok(blockedInvalid.diagnostics.some((d) => d.code === "INVALID_R3_BYS_VALUE"));
  });

  it("30. Tam R4 Donatı Yazıcısı: kiriş & kolon (v10+v11) ve v11 16-sekme çap havuzu geri okunur; v10 16-sekme dürüstçe bloklanır", async () => {
    const { buildWallRebarRecord, buildRaftRebarRecord } = await import("./writers/r4-rebar-writer");

    const doc = createP1EarlyDiscriminatorDocument();
    doc.graph.rebarPool.tabs.beam.allowedDiametersMm = knownFact([16], "user", "accepted");
    doc.graph.rebarPool.tabs.beam.preferredStirrupDiaMm = knownFact(10, "user", "accepted");
    doc.graph.rebarPool.tabs.beam.maxSpacingM = knownFact(0.16, "user", "accepted");

    const r10 = compileDocumentToIde10(doc, { fixedTimestamp: FIXED_TIMESTAMP });
    const r11 = compileDocumentToIde11(doc, { fixedTimestamp: FIXED_TIMESTAMP });
    assert.equal(r10.ok, true, JSON.stringify(r10.diagnostics));
    assert.equal(r11.ok, true, JSON.stringify(r11.diagnostics));
    assert.ok(r10.bytes && r11.bytes);

    const v10 = verifyCompiledIdeBytes(r10.bytes, { expectedFormat: "ide10" });
    const v11 = verifyCompiledIdeBytes(r11.bytes, { expectedFormat: "ide11" });
    assert.equal(v10.ok, true, JSON.stringify(v10.issues));
    assert.equal(v11.ok, true, JSON.stringify(v11.issues));

    for (const [label, rep] of [["v10", v10] as const, ["v11", v11] as const]) {
      const k101 = rep.elements.find((e) => e.name === "K101");
      assert.ok(k101?.rebar && k101.rebar.kind === "beam", `${label} K101 R4 donatı geri okunmalı`);
      assert.equal(k101.rebar.topDiaMm, 16);
      assert.equal(k101.rebar.bottomDiaMm, 16);
      assert.equal(k101.rebar.stirrupDiaMm, 10);
      assert.deepEqual(k101.rebar.stirrupSpacingCm, [16, 8]);
    }
    const eq = verifyCrossVersionEquivalence(r10.bytes, r11.bytes);
    assert.equal(eq.ok, true, JSON.stringify(eq.mismatches));

    // Faz 9: Kolon donatısı kullanıcı özelleştirmesi -> HEM v10 HEM v11 PASS & geri okuma!
    doc.graph.rebarPool.tabs.column.allowedDiametersMm = knownFact([18], "user", "accepted");
    doc.graph.rebarPool.tabs.column.preferredStirrupDiaMm = knownFact(10, "user", "accepted");
    doc.graph.rebarPool.tabs.column.maxSpacingM = knownFact(0.15, "user", "accepted");

    const r10Col = compileDocumentToIde10(doc, { fixedTimestamp: FIXED_TIMESTAMP });
    const r11Col = compileDocumentToIde11(doc, { fixedTimestamp: FIXED_TIMESTAMP });
    assert.equal(r10Col.ok, true, JSON.stringify(r10Col.diagnostics));
    assert.equal(r11Col.ok, true, JSON.stringify(r11Col.diagnostics));
    assert.ok(r10Col.bytes && r11Col.bytes);

    for (const [label, rep] of [
      ["v10", verifyCompiledIdeBytes(r10Col.bytes, { expectedFormat: "ide10" })] as const,
      ["v11", verifyCompiledIdeBytes(r11Col.bytes, { expectedFormat: "ide11" })] as const,
    ]) {
      assert.equal(rep.ok, true, `${label}: ${JSON.stringify(rep.issues)}`);
      const s01 = rep.elements.find((e) => e.name === "S01");
      assert.ok(s01?.rebar && s01.rebar.kind === "column", `${label} S01 kolon R4 okunmalı`);
      assert.equal(s01.rebar.barDiaMm, 18);
      assert.equal(s01.rebar.stirrupDiaMm, 10);
    }

    // Faz 9: 16-sekme havuzu (örn. slab) v11'de 58 RebarColumnList akışına yazılıp geri okunur; v10'da dürüstçe BLOKLANIR!
    doc.graph.rebarPool.tabs.slab.allowedDiametersMm = knownFact([8, 10], "user", "accepted");
    const r11Slab = compileDocumentToIde11(doc, { strictLossless: true, fixedTimestamp: FIXED_TIMESTAMP });
    assert.equal(r11Slab.ok, true, JSON.stringify(r11Slab.diagnostics));
    assert.ok(r11Slab.bytes);
    const v11Slab = verifyCompiledIdeBytes(r11Slab.bytes, { expectedFormat: "ide11" });
    assert.equal(v11Slab.ok, true, JSON.stringify(v11Slab.issues));
    assert.ok(v11Slab.v11RebarPoolLists && v11Slab.v11RebarPoolLists.length === 58);
    assert.deepEqual(v11Slab.v11RebarPoolLists[12], [8, 10]);

    const r10SlabBlocked = compileDocumentToIde10(doc, { strictLossless: true, fixedTimestamp: FIXED_TIMESTAMP });
    assert.equal(r10SlabBlocked.ok, false);
    assert.ok(r10SlabBlocked.diagnostics.some((d) => d.code === "UNVERIFIED_R4_REBAR_POOL_TAB"));

    // Faz 3/5 için hazır perde (40 B v10 / 92 B v11) & radye (16 B v10 / 40 B v11) R4 üreticileri boyut & veri doğrular
    assert.equal(
      buildWallRebarRecord(
        {
          webDiaMm: 10,
          webSpacingCm: 25,
          headDiaMm: 14,
          headCount: 8,
          headStirrupDiaMm: 8,
          headStirrupSpacingCm: 15,
          webStirrupDiaMm: 8,
          webStirrupSpacingCm: 20,
        },
        false,
      ).byteLength,
      40,
    );
    assert.equal(
      buildWallRebarRecord(
        {
          webDiaMm: 10,
          webSpacingCm: 25,
          headDiaMm: 14,
          headCount: 8,
          headStirrupDiaMm: 8,
          headStirrupSpacingCm: 15,
          webStirrupDiaMm: 8,
          webStirrupSpacingCm: 20,
        },
        true,
      ).byteLength,
      92,
    );
    assert.equal(buildRaftRebarRecord({ d1DiaMm: 14, d1SpacingCm: 15, d2DiaMm: 14, d2SpacingCm: 15 }, false).byteLength, 16);
    assert.equal(buildRaftRebarRecord({ d1DiaMm: 14, d1SpacingCm: 15, d2DiaMm: 14, d2SpacingCm: 15 }, true).byteLength, 40);
  });

  it("31. prebody / KAYIT-KAT #2 kapanışı: rijit bodrum bayrakları, asansör makine dairesi ve kat-bazlı farklı HYK hem v10 hem v11 yazılıp geri okunur", () => {
    const doc = createP1EarlyDiscriminatorDocument();
    doc.graph.floors[0]!.isRigidX = true;
    doc.graph.floors[0]!.isRigidY = true;
    doc.graph.floors[0]!.isBasement = true;
    doc.graph.floors[0]!.liveLoadParticipationN = knownFact(0.3, "user", "accepted");
    doc.graph.floors[1]!.isElevatorMachineRoom = true;
    doc.graph.floors[1]!.liveLoadParticipationN = knownFact(0.6, "user", "accepted");

    const ir = buildSemanticExportIR(doc);
    const r10 = compileDocumentToIde10(doc, { strictLossless: true, fixedTimestamp: FIXED_TIMESTAMP });
    const r11 = compileDocumentToIde11(doc, { strictLossless: true, fixedTimestamp: FIXED_TIMESTAMP });
    assert.equal(r10.ok, true, JSON.stringify(r10.diagnostics));
    assert.equal(r11.ok, true, JSON.stringify(r11.diagnostics));
    assert.ok(r10.bytes && r11.bytes);

    for (const [label, rep] of [
      ["v10", verifyCompiledIdeBytes(r10.bytes, { expectedFormat: "ide10", expectedIr: ir })] as const,
      ["v11", verifyCompiledIdeBytes(r11.bytes, { expectedFormat: "ide11", expectedIr: ir })] as const,
    ]) {
      assert.equal(rep.ok, true, `${label}: ${JSON.stringify(rep.issues)}`);
      assert.ok(Math.abs(rep.floors[0]!.liveLoadParticipationN - 0.3) < 1e-6, `${label} Kat 0 HYK=0.3`);
      assert.ok(Math.abs(rep.floors[1]!.liveLoadParticipationN - 0.6) < 1e-6, `${label} Kat 1 HYK=0.6`);
      assert.equal(rep.r3?.rigidFloorOrdinalX, 0, `${label} rigidX=0`);
      assert.equal(rep.r3?.rigidFloorOrdinalY, 0, `${label} rigidY=0`);
      assert.equal(rep.r3?.elevatorMachineRoomOrdinal, 1, `${label} asansör=1`);
    }

    const eq = verifyCrossVersionEquivalence(r10.bytes, r11.bytes);
    assert.equal(eq.ok, true, JSON.stringify(eq.mismatches));
  });

  it("32. Negatif Çürütme (R3_TEMPLATE_LEAK): G1 alanına İstanbul (41.062163, 28.974016) enjekte edilip CRC mühürlendiğinde REDDEDİLİR", () => {
    const doc = createP0CustomEmptyDocument();
    const ir = buildSemanticExportIR(doc);
    const res11 = compileDocumentToIde11(doc, { fixedTimestamp: FIXED_TIMESTAMP });
    assert.ok(res11.bytes);

    const tampered = new Uint8Array(res11.bytes);
    const g1Needle = [0x03, 0x00, 0x00, 0x00, 0x47, 0x31, 0x00];
    let g1Off = -1;
    outer: for (let i = 130_000; i + g1Needle.length <= tampered.length; i++) {
      for (let j = 0; j < g1Needle.length; j++) {
        if (tampered[i + j] !== g1Needle[j]) continue outer;
      }
      g1Off = i;
      break;
    }
    assert.ok(g1Off > 130_000, "G1 çapası bulunmalı");
    const dv = new DataView(tampered.buffer);
    dv.setFloat64(g1Off + 7, 41.062163, true);
    dv.setFloat64(g1Off + 15, 28.974016, true);

    const carrier = validateIdeCarrier(res11.bytes);
    sealIdeCarrierHeader(tampered, {
      formatVersion: carrier.formatVersion,
      encodedFlag: carrier.encodedFlag,
    });

    const report = verifyCompiledIdeBytes(tampered, { expectedFormat: "ide11", expectedIr: ir });
    assert.equal(report.ok, false);
    assert.ok(
      report.issues.some((i) => i.code === "R3_TEMPLATE_LEAK"),
      `Beklenen R3_TEMPLATE_LEAK bulunamadı: ${JSON.stringify(report.issues)}`,
    );
  });

  it("33. Faz 3 F3-C1 & F3-C2: soilClass (ZA..ZF + 3 spektrum satırı FS/F1/SDS/SD1) ve R_x/R_y/D_x/D_y/BKS/diyafram/ecc v10↔v11 tam eşittir", () => {
    const doc = createP0CustomEmptyDocument();
    const s = doc.graph.analysisSettings.tabs.tbdySeismic;
    s.ss = knownFact(0.824, "user", "accepted");
    s.s1 = knownFact(0.239, "user", "accepted");
    s.sds = unknownFact<number>("document");
    s.sd1 = unknownFact<number>("document");
    s.soilClass = knownFact("ZC", "user", "accepted");
    s.bks = knownFact(2, "user", "accepted");
    s.importanceI = unknownFact<number>("document");
    s.rCoefficientX = knownFact(7, "user", "accepted");
    s.rCoefficientY = knownFact(5, "user", "accepted");
    s.dCoefficientX = knownFact(3.0, "user", "accepted");
    s.dCoefficientY = knownFact(2.5, "user", "accepted");
    doc.graph.analysisSettings.tabs.diaphragm.mode = knownFact("semiRigid", "user", "accepted");
    doc.graph.analysisSettings.tabs.loadSafety.accidentalEccentricityRatio = knownFact(0.1, "user", "accepted");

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
      assert.ok(rep.r3, `${label} R3 okunmalı`);
      assert.equal(rep.r3.soilClass, "ZC");
      assert.equal(rep.r3.bks, 2);
      assert.equal(rep.r3.diaphragmMode, "semiRigid");
      assert.ok(Math.abs((rep.r3.eccentricity ?? 0) - 0.1) < 1e-6);
      assert.ok(Math.abs((rep.r3.rCoefficientX ?? 0) - 7) < 1e-6);
      assert.ok(Math.abs((rep.r3.rCoefficientY ?? 0) - 5) < 1e-6);
      assert.ok(Math.abs((rep.r3.dCoefficientX ?? 0) - 3.0) < 1e-6);
      assert.ok(Math.abs((rep.r3.dCoefficientY ?? 0) - 2.5) < 1e-6);
      assert.ok(Math.abs((rep.r3.fs ?? 0) - 1.2) < 1e-4, `${label} FS=1.2`);
      assert.ok(Math.abs((rep.r3.f1 ?? 0) - 1.5) < 1e-4, `${label} F1=1.5`);
      assert.ok(Math.abs((rep.r3.sds ?? 0) - 0.9888) < 1e-4, `${label} SDS=0.9888`);
      assert.ok(Math.abs((rep.r3.sd1 ?? 0) - 0.3585) < 1e-4, `${label} SD1=0.3585`);
      assert.equal(rep.r3.spectrumRows.length, 3, `${label} 3 spektrum satırı`);
      // Satır 1 (DD-2 kopya) ve Satır 2 (DD-3: FS=1.3, F1=1.5, SDS=0.4225, SD1=0.1425)
      assert.ok(Math.abs(rep.r3.spectrumRows[1]!.sds - 0.9888) < 1e-4);
      assert.ok(Math.abs(rep.r3.spectrumRows[1]!.fs - 1.2) < 1e-4);
      assert.ok(Math.abs(rep.r3.spectrumRows[2]!.fs - 1.3) < 1e-4);
      assert.ok(Math.abs(rep.r3.spectrumRows[2]!.f1 - 1.5) < 1e-4);
      assert.ok(Math.abs(rep.r3.spectrumRows[2]!.sds - 0.4225) < 1e-4);
      assert.ok(Math.abs(rep.r3.spectrumRows[2]!.sd1 - 0.1425) < 1e-4);
    }

    const eq = verifyCrossVersionEquivalence(r10.bytes, r11.bytes);
    assert.equal(eq.ok, true, JSON.stringify(eq.mismatches));

    // ZA..ZF tüm 6 zemin sınıfı enumu & rigid diyafram doğrulaması
    for (const sc of ["ZA", "ZB", "ZC", "ZD", "ZE", "ZF"] as const) {
      s.soilClass = knownFact(sc, "user", "accepted");
      doc.graph.analysisSettings.tabs.diaphragm.mode = knownFact("rigid", "user", "accepted");
      const c10 = compileDocumentToIde10(doc, { fixedTimestamp: FIXED_TIMESTAMP });
      const c11 = compileDocumentToIde11(doc, { fixedTimestamp: FIXED_TIMESTAMP });
      assert.ok(c10.ok && c10.bytes && c11.ok && c11.bytes);
      const rep10 = verifyCompiledIdeBytes(c10.bytes, { expectedFormat: "ide10" });
      const rep11 = verifyCompiledIdeBytes(c11.bytes, { expectedFormat: "ide11" });
      assert.equal(rep10.r3?.soilClass, sc);
      assert.equal(rep11.r3?.soilClass, sc);
      assert.equal(rep10.r3?.diaphragmMode, "rigid");
      assert.equal(rep11.r3?.diaphragmMode, "rigid");
    }
  });

  it("34. Faz 3 Tip-17 Perde (v10 + v11): P01 (PG1 + subasman + v11 4431 toprak/su yükü) ve P02 çift-format derlenir, parseIde10 & O4 eşitliğinden geçer", () => {
    const doc = createP0CustomEmptyDocument();
    const wallP01: ShearWallEntityV2 = {
      id: "wall-p01",
      nativeId: null,
      kind: "shearWall",
      name: "P01",
      floorId: doc.graph.floors[0]!.id,
      materialId: doc.graph.materials[0]!.id,
      layer: "Perde",
      start: { x: 0, y: 0 },
      end: { x: 3, y: 0 },
      thicknessM: 0.25,
      heightOverrideM: null,
      baseOffsetM: 0,
      topOffsetM: 0,
      align: "center",
      eccentricityM: 0,
      worldLockedFace: null,
      groupCoreId: "PG1",
      isShortHeadWall: false,
      isSubasman: true,
      isBasementPerimeter: true,
      soilWaterLoad4431: {
        globalTopElevationM: 2.5,
        drySoilUnitWeightKnM3: knownFact(18, "user", "accepted"),
        saturatedSoilUnitWeightKnM3: knownFact(20, "user", "accepted"),
        waterTableElevationM: knownFact(1.2, "user", "accepted"),
        surchargeKnM2: knownFact(2.0 * 9.80665, "user", "accepted"),
        earthPressureCoeffK0: knownFact(0.5, "user", "accepted"),
        side: "left",
      },
      rebarLockDS: { mode: "auto" },
      dwgProvenance: null,
    };
    const wallP02: ShearWallEntityV2 = {
      id: "wall-p02",
      nativeId: null,
      kind: "shearWall",
      name: "P02",
      floorId: doc.graph.floors[0]!.id,
      materialId: doc.graph.materials[0]!.id,
      layer: "Perde",
      start: { x: 3, y: 0 },
      end: { x: 3, y: 4 },
      thicknessM: 0.3,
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
    doc.graph.shearWalls = [wallP01, wallP02];

    // 1) v11 (211280 & 211220): 4431 toprak/su yükü dahil tam derlenir ve geri okunur
    const irV11 = buildSemanticExportIR(doc);
    const r11 = compileDocumentToIde11(doc, { fixedTimestamp: FIXED_TIMESTAMP });
    const r11v220 = compileDocumentToIde11(doc, { fixedTimestamp: FIXED_TIMESTAMP, targetVersion: 211220 });
    assert.equal(r11.ok, true, JSON.stringify(r11.diagnostics));
    assert.equal(r11v220.ok, true, JSON.stringify(r11v220.diagnostics));
    assert.ok(r11.bytes && r11v220.bytes);
    assert.equal(r11.coverageReport.shearWallsCompiled, 2);

    const v11 = verifyCompiledIdeBytes(r11.bytes, { expectedFormat: "ide11", expectedIr: irV11, expectedSymbolTable: r11.symbolTable });
    const v11v220 = verifyCompiledIdeBytes(r11v220.bytes, { expectedFormat: "ide11", expectedIr: irV11 });
    assert.equal(v11.ok, true, JSON.stringify(v11.issues));
    assert.equal(v11v220.ok, true, JSON.stringify(v11v220.issues));
    assert.equal(v11.parseIde10Status, "parsed_ok");

    const p01v11 = v11.elements.find((e) => e.name === "P01");
    assert.ok(p01v11 && p01v11.primitiveType === 17 && p01v11.wallMeta);
    assert.equal(p01v11.wallMeta.soilLoadCount, 1);
    assert.ok(p01v11.wallMeta.soilLoad4431);
    assert.ok(Math.abs(p01v11.wallMeta.soilLoad4431.topElevationM - 2.5) < 1e-6);
    assert.ok(Math.abs(p01v11.wallMeta.soilLoad4431.surchargeTfM2 - 2.0) < 1e-4);
    assert.ok(Math.abs(p01v11.wallMeta.soilLoad4431.waterLevelM - 1.2) < 1e-6);

    // 2) v10 ↔ v11 O4 çapraz-sürüm eşitliği (kanıtlı ortak alt-küme: PG1 + subasman + kalınlık, 4431=null)
    const docDual = structuredClone(doc);
    docDual.graph.shearWalls[0]!.soilWaterLoad4431 = null;
    const irDual = buildSemanticExportIR(docDual);
    const r10 = compileDocumentToIde10(docDual, { fixedTimestamp: FIXED_TIMESTAMP });
    const r11Dual = compileDocumentToIde11(docDual, { fixedTimestamp: FIXED_TIMESTAMP });
    assert.equal(r10.ok, true, JSON.stringify(r10.diagnostics));
    assert.equal(r11Dual.ok, true, JSON.stringify(r11Dual.diagnostics));
    assert.ok(r10.bytes && r11Dual.bytes);
    assert.equal(r10.coverageReport.shearWallsCompiled, 2);

    const v10 = verifyCompiledIdeBytes(r10.bytes, { expectedFormat: "ide10", expectedIr: irDual, expectedSymbolTable: r10.symbolTable });
    const v11Dual = verifyCompiledIdeBytes(r11Dual.bytes, { expectedFormat: "ide11", expectedIr: irDual, expectedSymbolTable: r11Dual.symbolTable });
    assert.equal(v10.ok, true, JSON.stringify(v10.issues));
    assert.equal(v11Dual.ok, true, JSON.stringify(v11Dual.issues));
    assert.equal(v10.parseIde10Status, "parsed_ok");

    for (const [label, rep] of [["v10", v10] as const, ["v11", v11Dual] as const]) {
      const p01 = rep.elements.find((e) => e.name === "P01");
      const p02 = rep.elements.find((e) => e.name === "P02");
      assert.ok(p01 && p01.primitiveType === 17 && p01.wallMeta, `${label} P01 okunmalı`);
      assert.equal(p01.layerId, 45);
      assert.ok(Math.abs(p01.width - 0.25) < 1e-6);
      assert.ok(Math.abs(p01.lateralOffset - 0.125) < 1e-6);
      assert.equal(p01.wallMeta.isSubasman, true);
      assert.equal(p01.wallMeta.groupName, "PG1");
      assert.ok(Math.abs((p01.wallMeta.widthRawCopy ?? 0) - 0.75) < 1e-6);
      assert.equal(p01.wallMeta.soilLoadCount, 0);
      assert.equal(p01.wallMeta.soilLoad4431, null);

      assert.ok(p02 && p02.primitiveType === 17 && p02.wallMeta, `${label} P02 okunmalı`);
      assert.ok(Math.abs(p02.width - 0.3) < 1e-6);
      assert.equal(p02.wallMeta.isSubasman, false);
      assert.equal(p02.wallMeta.groupName, "");
      assert.ok(Math.abs((p02.wallMeta.widthRawCopy ?? 0) - 0.9) < 1e-6);
      assert.equal(p02.wallMeta.soilLoadCount, 0);
      assert.equal(p02.wallMeta.soilLoad4431, null);
    }

    const eq = verifyCrossVersionEquivalence(r10.bytes, r11Dual.bytes);
    assert.equal(eq.ok, true, JSON.stringify(eq.mismatches));
  });

  it("35. Faz 3/9 Tip-18 Perde Boşluğu (IDE_DIO_ENTITY): hem v11 hem v10 (201091) v=0 kapı + v>0 pencere çift yönlü bağ & O4 eşitliği doğrulanır", () => {
    const doc = createP0CustomEmptyDocument();
    const floorId = doc.graph.floors[0]!.id;
    const wallP01: ShearWallEntityV2 = {
      id: "wall-p01",
      nativeId: null,
      kind: "shearWall",
      name: "P01",
      floorId,
      materialId: doc.graph.materials[0]!.id,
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
    const doorV0 = createShearWallOpeningV2({
      id: "op-door-k01",
      name: "K01",
      floorId,
      hostId: "wall-p01",
      uOffsetM: 0.5,
      vBottomM: 0,
      widthM: 1.0,
      heightM: 2.1,
    });
    const windowVPos = createShearWallOpeningV2({
      id: "op-win-p01",
      name: "PN1",
      floorId,
      hostId: "wall-p01",
      uOffsetM: 2.5,
      vBottomM: 1.2,
      widthM: 1.2,
      heightM: 1.0,
    });
    doc.graph.shearWalls = [wallP01];
    doc.graph.openings = [doorV0, windowVPos];

    const ir = buildSemanticExportIR(doc);

    // 1. v11: %100 geçer (1 perde + 2 boşluk = 3 eleman, çift yönlü bağ + v=0 vs v>0 ayrımı)
    const r11 = compileDocumentToIde11(doc, { fixedTimestamp: FIXED_TIMESTAMP });
    assert.equal(r11.ok, true, JSON.stringify(r11.diagnostics));
    assert.ok(r11.bytes);
    assert.equal(r11.coverageReport.shearWallsCompiled, 1);
    assert.equal(r11.coverageReport.wallOpeningsCompiled, 2);

    const v11 = verifyCompiledIdeBytes(r11.bytes, {
      expectedFormat: "ide11",
      expectedIr: ir,
      expectedSymbolTable: r11.symbolTable,
    });
    assert.equal(v11.ok, true, JSON.stringify(v11.issues));
    assert.equal(v11.elements.length, 3);
    assert.equal(v11.containerCounters.floorElemCounts[0], 3);

    const p01 = v11.elements.find((e) => e.name === "P01");
    const k01 = v11.elements.find((e) => e.name === "K01");
    const pn1 = v11.elements.find((e) => e.name === "PN1");
    assert.ok(p01 && k01 && pn1);
    assert.deepEqual(p01.relations, [k01.nativeId, pn1.nativeId]);

    // Kapı (v=0): nativeZ === 0, openingKind === "door_v0", height=2.1, owner=P01
    assert.equal(k01.primitiveType, 18);
    assert.equal(k01.layerId, 95);
    assert.ok(k01.dioMeta);
    assert.equal(k01.dioMeta.ownerNativeId, p01.nativeId);
    assert.equal(k01.dioMeta.openingKind, "door_v0");
    assert.equal(k01.dioMeta.sillElevationM, 0);
    assert.ok(Math.abs((k01.dioMeta.openingWidthM ?? 0) - 1.0) < 1e-6);
    assert.ok(Math.abs((k01.dioMeta.openingHeightM ?? 0) - 2.1) < 1e-6);
    assert.ok(Math.abs((k01.dioMeta.hostThicknessM ?? 0) - 0.25) < 1e-6);
    assert.ok(Math.abs(k01.points[0]!.x - 0.5) < 1e-6 && Math.abs(k01.points[1]!.x - 1.5) < 1e-6);

    // Pencere (v>0): sillElevationM === 1.2 (ham baytta 2.4), openingKind === "window_vPos", width=1.2, height=1.0
    assert.equal(pn1.primitiveType, 18);
    assert.equal(pn1.layerId, 95);
    assert.ok(pn1.dioMeta);
    assert.equal(pn1.dioMeta.ownerNativeId, p01.nativeId);
    assert.equal(pn1.dioMeta.openingKind, "window_vPos");
    assert.ok(Math.abs(pn1.dioMeta.sillElevationM - 1.2) < 1e-6);
    assert.ok(Math.abs((pn1.dioMeta.openingWidthM ?? 0) - 1.2) < 1e-6);
    assert.ok(Math.abs((pn1.dioMeta.openingHeightM ?? 0) - 1.0) < 1e-6);
    assert.ok(Math.abs((pn1.dioMeta.hostThicknessM ?? 0) - 0.25) < 1e-6);
    assert.ok(Math.abs(pn1.points[0]!.x - 2.5) < 1e-6 && Math.abs(pn1.points[1]!.x - 3.7) < 1e-6);

    // 2. Faz 9: Yerel .ide10 (201091) Tip-18 DIO tam derlenir, çift yönlü bağ + O4 eşitliği doğrulanır!
    const r10 = compileDocumentToIde10(doc, { strictLossless: true, fixedTimestamp: FIXED_TIMESTAMP });
    assert.equal(r10.ok, true, JSON.stringify(r10.diagnostics));
    assert.ok(r10.bytes);
    assert.equal(r10.coverageReport.wallOpeningsCompiled, 2);
    const v10 = verifyCompiledIdeBytes(r10.bytes, {
      expectedFormat: "ide10",
      expectedIr: ir,
      expectedSymbolTable: r10.symbolTable,
    });
    assert.equal(v10.ok, true, JSON.stringify(v10.issues));
    assert.equal(v10.elements.length, 3);
    const p01V10 = v10.elements.find((e) => e.primitiveType === 17);
    const k01V10 = v10.elements.find((e) => e.name === "K01");
    const pn1V10 = v10.elements.find((e) => e.name === "PN1");
    assert.ok(p01V10 && k01V10?.dioMeta && pn1V10?.dioMeta);
    assert.deepEqual(p01V10.relations, [k01V10.nativeId, pn1V10.nativeId]);
    assert.equal(k01V10.dioMeta.openingKind, "door_v0");
    assert.equal(pn1V10.dioMeta.openingKind, "window_vPos");

    const o4 = verifyCrossVersionEquivalence(r10.bytes, r11.bytes);
    assert.equal(o4.ok, true, JSON.stringify(o4.mismatches));
  });

  it("36. Negatif Çürütme: Tip-18 DIO ownerNativeId bozulup CRC mühürlendiğinde çift yönlü bağ hatası SYMBOL_MISMATCH ile REDDEDİLİR", () => {
    const doc = createP0CustomEmptyDocument();
    const floorId = doc.graph.floors[0]!.id;
    doc.graph.shearWalls = [
      {
        id: "wall-p01",
        nativeId: null,
        kind: "shearWall",
        name: "P01",
        floorId,
        materialId: doc.graph.materials[0]!.id,
        layer: "Perde",
        start: { x: 0, y: 0 },
        end: { x: 4, y: 0 },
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
      },
    ];
    doc.graph.openings = [
      createShearWallOpeningV2({
        id: "op-win",
        name: "PN1",
        floorId,
        hostId: "wall-p01",
        uOffsetM: 1.0,
        vBottomM: 1.0,
        widthM: 1.0,
        heightM: 1.0,
      }),
    ];

    const r11 = compileDocumentToIde11(doc, { fixedTimestamp: FIXED_TIMESTAMP });
    assert.ok(r11.ok && r11.bytes);
    const wallSym = r11.symbolTable.elementsById.get("wall-p01")!;
    const tampered = new Uint8Array(r11.bytes);
    const dv = new DataView(tampered.buffer);

    // Tip-18 DIO kaydını bul (`type=18, pts=2`) ve ownerNativeId (@+100) değerini boz!
    let dioOff = -1;
    for (let i = 100_000; i + 110 < tampered.length; i++) {
      if (
        dv.getUint32(i, true) === 18 &&
        dv.getUint32(i + 4, true) === 2 &&
        dv.getUint32(i + 60, true) === 95 &&
        dv.getUint32(i + 96, true) === 1 &&
        dv.getUint32(i + 100, true) === wallSym.nativeId
      ) {
        dioOff = i;
        break;
      }
    }
    assert.ok(dioOff > 100_000, "Tip-18 DIO kaydı bulunmalı");
    dv.setUint32(dioOff + 100, wallSym.nativeId + 999, true);

    const carrier = validateIdeCarrier(r11.bytes);
    sealIdeCarrierHeader(tampered, {
      formatVersion: carrier.formatVersion,
      encodedFlag: carrier.encodedFlag,
    });

    const rep = verifyCompiledIdeBytes(tampered, { expectedFormat: "ide11" });
    assert.equal(rep.ok, false);
    assert.ok(
      rep.issues.some((x) => x.code === "SYMBOL_MISMATCH"),
      `Beklenen SYMBOL_MISMATCH bulunamadı: ${JSON.stringify(rep.issues)}`,
    );
  });

  it("37. Faz 3/9 Gömülü Perde & DIO Şablonları: 0 PII / 0 C25 TEST / 0 F9 ve v10/v11 ayrı DIO kuyruğu doğrulanır", async () => {
    const { loadV11PanelTemplate } = await import("./templates/v11-panel-templates");
    const { loadV10PanelTemplate } = await import("./templates/v10-panel-templates");
    const { buildWallOpeningDioRecord } = await import("./writers/wall-opening-dio-writer");
    const { countNonEmptyF9ResultStreams, scanBackboneForbiddenLeaks } = await import("./backbone-loader");

    for (const [name, bytes] of [
      ["v11PanelTail", loadV11PanelTemplate("panelTail")] as const,
      ["v11DioTail", loadV11PanelTemplate("dioTail")] as const,
      ["v10PanelTail", loadV10PanelTemplate("panelTail")] as const,
      ["v10DioTail", loadV10PanelTemplate("dioTail")] as const,
    ]) {
      const padded = new Uint8Array(88 + bytes.byteLength);
      padded.set(bytes, 88);
      const leaks = scanBackboneForbiddenLeaks(padded);
      assert.equal(leaks.length, 0, `${name} yasak PII/C25 TEST sızıntısı: ${JSON.stringify(leaks)}`);
      assert.equal(countNonEmptyF9ResultStreams(padded), 0, `${name} dolu F9 akışı 0 olmalı`);
    }

    // Faz 9: encoded=false kendi 38418 B yerel v10 DIO şablonunu kullanır (v11 38105 B baytını kopyalamaz!)
    const dummyWall: ShearWallEntityV2 = {
      id: "w1",
      nativeId: null,
      kind: "shearWall",
      name: "P01",
      floorId: "f0",
      materialId: "m0",
      layer: "Perde",
      start: { x: 0, y: 0 },
      end: { x: 3, y: 0 },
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
    const dummyOp = createShearWallOpeningV2({
      id: "op1",
      name: "K01",
      floorId: "f0",
      hostId: "w1",
      uOffsetM: 0.5,
      vBottomM: 0,
      widthM: 1.0,
      heightM: 2.1,
    });
    const dummySym = {
      elementId: "op1",
      kind: "wallOpening" as const,
      name: "K01",
      floorId: "f0",
      floorOrdinal: 0,
      nativeId: 500002,
      primitiveType: 18,
      layerSymbolKey: "layer:Perde",
      layerId: 95,
      lineTypeSymbolKey: "linetype:CONTINUOUS",
    };
    const recV10 = buildWallOpeningDioRecord(dummyOp, dummyWall, dummySym, 500001, false, FIXED_TIMESTAMP);
    const recV11 = buildWallOpeningDioRecord(dummyOp, dummyWall, dummySym, 500001, true, FIXED_TIMESTAMP);
    assert.notEqual(recV10.byteLength, recV11.byteLength, "v10 ve v11 DIO kayıtları kendi ayrı şablonlarını kullanmalıdır.");
    assert.equal(recV10.byteLength, 125 + 38418);
  });

  it("38. T-F3.1R Regresyon — v10 Tip-17 şablonu (3088 B, 0 dangling a_blok ID, 15 B stored substream) ve v10 4431 kapısı doğrulanır", async () => {
    const { loadV10PanelTemplate, V10_PANEL_TAIL_OFFSETS, V10_PANEL_TEMPLATE_SIZES } = await import(
      "./templates/v10-panel-templates"
    );
    const { loadV10RecordTemplate } = await import("./templates/v10-record-templates");

    const tpl = loadV10PanelTemplate("panelTail");
    assert.equal(V10_PANEL_TEMPLATE_SIZES.panelTail, 3088);
    assert.equal(tpl.byteLength, 3088);
    assert.deepEqual(V10_PANEL_TAIL_OFFSETS.substreamMagicOffsets, [1255, 1310, 1365]);
    assert.equal(V10_PANEL_TAIL_OFFSETS.ff8Sentinel, 1703);
    assert.equal(V10_PANEL_TAIL_OFFSETS.subasmanFlag, 1711);
    assert.equal(V10_PANEL_TAIL_OFFSETS.widthRawCopy, 1718);
    assert.equal(V10_PANEL_TAIL_OFFSETS.groupName, 1808);

    // 0 adet a_blok dangling nativeId (0x005f....)
    const dv = new DataView(tpl.buffer, tpl.byteOffset, tpl.byteLength);
    for (let i = 0; i <= tpl.byteLength - 4; i++) {
      const val = dv.getUint32(i, true);
      assert.equal(
        val >= 0x005f0000 && val <= 0x0060ffff,
        false,
        `v10PanelTail @${i} konumunda dangling a_blok ID sızıntısı: 0x${val.toString(16)}`,
      );
    }

    // 3 alt-akış, canlıda kanıtlı colRectTail 27 B (15 B stored zlib) bloğuyla birebir aynı olmalı
    const colTail = loadV10RecordTemplate("colRectTail");
    const expectedSub27 = colTail.subarray(872, 872 + 27);
    for (const off of V10_PANEL_TAIL_OFFSETS.substreamMagicOffsets) {
      assert.deepEqual(tpl.subarray(off, off + 27), expectedSub27, `substream @${off} 15 B stored-block olmalı`);
    }
    // gap01 (1282..1310) === gap12 (1337..1365) — 28 B, g1Count=0
    assert.deepEqual(tpl.subarray(1282, 1310), tpl.subarray(1337, 1365));

    // v10 4431 toprak yükü kapısı: strictLossless=true -> UNVERIFIED_V10_WALL_SOIL_LOAD_4431 ile BLOK!
    const doc = createP0CustomEmptyDocument();
    doc.graph.shearWalls = [
      {
        id: "wall-p03",
        nativeId: null,
        kind: "shearWall",
        name: "P03",
        floorId: doc.graph.floors[0]!.id,
        materialId: doc.graph.materials[0]!.id,
        layer: "Perde",
        start: { x: 0, y: 0 },
        end: { x: 3, y: 0 },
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
        soilWaterLoad4431: {
          globalTopElevationM: 2.5,
          drySoilUnitWeightKnM3: knownFact(18, "user", "accepted"),
          saturatedSoilUnitWeightKnM3: knownFact(20, "user", "accepted"),
          waterTableElevationM: knownFact(1.2, "user", "accepted"),
          surchargeKnM2: knownFact(2.0 * 9.80665, "user", "accepted"),
          earthPressureCoeffK0: knownFact(0.5, "user", "accepted"),
          side: "left",
        },
        rebarLockDS: { mode: "auto" },
        dwgProvenance: null,
      },
    ];

    const r10Blocked = compileDocumentToIde10(doc, { strictLossless: true, fixedTimestamp: FIXED_TIMESTAMP });
    assert.equal(r10Blocked.ok, false);
    assert.ok(
      r10Blocked.diagnostics.some(
        (d) => d.code === "UNVERIFIED_V10_WALL_SOIL_LOAD_4431" && d.severity === "error",
      ),
      `Beklenen UNVERIFIED_V10_WALL_SOIL_LOAD_4431: ${JSON.stringify(r10Blocked.diagnostics)}`,
    );

    // strictLossless=false -> uyarı verir ama v11 52 B kaydını v10'a ASLA yazmaz (soilLoadCount === 0)!
    const r10Warned = compileDocumentToIde10(doc, { strictLossless: false, fixedTimestamp: FIXED_TIMESTAMP });
    assert.equal(r10Warned.ok, true, JSON.stringify(r10Warned.diagnostics));
    assert.ok(r10Warned.bytes);
    assert.ok(
      r10Warned.diagnostics.some(
        (d) => d.code === "UNVERIFIED_V10_WALL_SOIL_LOAD_4431" && d.severity === "warning",
      ),
    );
    const v10Rep = verifyCompiledIdeBytes(r10Warned.bytes, { expectedFormat: "ide10" });
    assert.equal(v10Rep.ok, true, JSON.stringify(v10Rep.issues));
    const p03 = v10Rep.elements.find((e) => e.name === "P03");
    assert.ok(p03?.wallMeta);
    assert.equal(p03.wallMeta.soilLoadCount, 0);
    assert.equal(p03.wallMeta.soilLoad4431, null);
  });

  it("39. T-F3.1R Regresyon — v11 P03 4431 toprak/su yükü W2b_pg_4431 ofsetleri (+526 56 B + +702 floorHeightM) ve route=4431 ayna muafiyeti doğrulanır", async () => {
    const { createIdeDataView } = await import("../ide-import/numeric-codec");
    const doc = createP0CustomEmptyDocument();
    doc.graph.floors[0]!.heightM = 3.1;
    const floorId = doc.graph.floors[0]!.id;
    doc.graph.shearWalls = [
      {
        id: "wall-z-p03",
        nativeId: null,
        kind: "shearWall",
        name: "P03",
        floorId,
        materialId: doc.graph.materials[0]!.id,
        layer: "Perde",
        start: { x: 7.2, y: 0 },
        end: { x: 10.2, y: 0 },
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
        soilWaterLoad4431: {
          globalTopElevationM: 2.5,
          drySoilUnitWeightKnM3: knownFact(18, "user", "accepted"),
          saturatedSoilUnitWeightKnM3: knownFact(20, "user", "accepted"),
          waterTableElevationM: knownFact(1.2, "user", "accepted"),
          surchargeKnM2: knownFact(2.0 * 9.80665, "user", "accepted"),
          earthPressureCoeffK0: knownFact(0.5, "user", "accepted"),
          side: "left",
        },
        rebarLockDS: { mode: "auto" },
        dwgProvenance: null,
      },
    ];
    // placeShearWallWithDetails'in graph.loads içine yazdığı route="4431" aynası
    doc.graph.loads = [
      {
        id: "load-4431-wall-z-p03",
        kind: "load",
        name: "P03 Toprak/Su Yükü (4431)",
        floorId,
        route: "4431",
        causeId: "soilWater4431:wall-z-p03",
        loadCase: "H",
        targetEntityId: "wall-z-p03",
        magnitudeSI: knownFact(39.3926, "computed", "accepted"),
        unitSI: "kN/m²",
        lineSegmentM: { start: { x: 7.2, y: 0 }, end: { x: 10.2, y: 0 } },
        elevationTopM: 2.5,
      },
    ];

    // Ham doküman strip hack'i olmadan strictLossless=true ile v11'e 0 hata ile derlenmeli!
    const r11 = compileDocumentToIde11(doc, { strictLossless: true, fixedTimestamp: FIXED_TIMESTAMP });
    assert.equal(r11.ok, true, JSON.stringify(r11.diagnostics));
    assert.ok(r11.bytes);
    assert.equal(r11.diagnostics.length, 0);

    // W2b_pg_4431 & p3_v11_p01_edited round-trip ofset doğrulaması:
    // P03 kaydının afterColor+526 (56 B) ve afterColor+702 (650+52 -> floorHeightM=3.10) baytları
    const bytes = r11.bytes;
    const rawDv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const ab = new ArrayBuffer(bytes.byteLength);
    new Uint8Array(ab).set(bytes);
    const encDv = createIdeDataView(ab);

    // P03 name ("P03\0" = 4 B + color 1000000002) bul
    let afterColor = -1;
    for (let i = 100_000; i + 12 < bytes.byteLength; i++) {
      if (
        rawDv.getUint32(i, true) === 4 &&
        bytes[i + 4] === 0x50 &&
        bytes[i + 5] === 0x30 &&
        bytes[i + 6] === 0x33 &&
        bytes[i + 7] === 0x00 &&
        rawDv.getUint32(i + 8, true) === 1000000002
      ) {
        afterColor = i + 12;
        break;
      }
    }
    assert.ok(afterColor > 100_000, "v11 P03 afterColor bulunmalı");
    const listOff = afterColor + 526;
    assert.equal(rawDv.getUint32(listOff + 0, true), 1); // count = 1
    assert.equal(rawDv.getUint32(listOff + 4, true), 11); // loadTypeA = 11
    assert.equal(rawDv.getUint32(listOff + 8, true), 11); // loadTypeB = 11
    assert.equal(rawDv.getInt32(listOff + 12, true), -1); // sentinel = -1
    assert.equal(bytes[listOff + 16], 0); // activeFlag = 0
    assert.equal(rawDv.getUint32(listOff + 17, true), 1); // faceFlag = 1
    assert.ok(Math.abs(encDv.getFloat64(listOff + 30, true) - 2.5) < 1e-6);
    assert.ok(Math.abs(encDv.getFloat64(listOff + 38, true) - 2.0) < 1e-4);
    // Bonus F4-C2 (`cid=4437`): waterLevelM = 1.2 > 0 => loadCountOff + 46 === 1, +47 === 0
    assert.equal(bytes[listOff + 46], 1);
    assert.equal(bytes[listOff + 47], 0);
    assert.ok(Math.abs(encDv.getFloat64(listOff + 48, true) - 1.2) < 1e-6);
    // W2b_pg_4431 (+650 -> +702) etkin kat yüksekliği paritesi
    assert.ok(
      Math.abs(encDv.getFloat64(afterColor + 702, true) - 3.1) < 1e-6,
      `afterColor+702 etkin yükseklik 3.10 m olmalı, bulunan=${encDv.getFloat64(afterColor + 702, true)}`,
    );
  });

  it("40. Faz 4 Tip-43 Döşeme (Plak, Düşük -15cm, Nervür, Kaset, Konsol): hem .ide11 hem .ide10 derlenir, UI ComboBox/Axis ve O4 eşitliği doğrulanır", async () => {
    const { parseIde10 } = await import("../ide-import/index");
    const doc = createP0CustomEmptyDocument();
    const floorId = doc.graph.floors[0]!.id;
    const matId = doc.graph.materials[0]!.id;
    const TF = 9.80665;

    doc.graph.slabs = [
      {
        id: "slab-d01-plate",
        nativeId: null,
        kind: "slab",
        slabSystem: "plate",
        name: "D01",
        floorId,
        materialId: matId,
        layer: "Döşeme",
        contour: [
          { x: 0, y: 0 },
          { x: 5, y: 0 },
          { x: 5, y: 4 },
          { x: 0, y: 4 },
        ],
        boundaryElementIds: [],
        thicknessM: 0.15,
        topOffsetM: 0,
        cantileverEdges: [],
        deadFinishLoadKnM2: knownFact(0.15 * TF, "user", "accepted"),
        liveLoadKnM2: knownFact(0.2 * TF, "user", "accepted"),
        designAxisIds: [],
        openingIds: [],
        rebarLockDS: { mode: "auto" },
        dwgProvenance: null,
      },
      {
        id: "slab-d02-dropped",
        nativeId: null,
        kind: "slab",
        slabSystem: "dropped",
        name: "D02",
        floorId,
        materialId: matId,
        layer: "Döşeme",
        contour: [
          { x: 5, y: 0 },
          { x: 8, y: 0 },
          { x: 8, y: 4 },
          { x: 5, y: 4 },
        ],
        boundaryElementIds: [],
        thicknessM: 0.14,
        topOffsetM: -0.15,
        cantileverEdges: [],
        deadFinishLoadKnM2: knownFact(0.532 * TF, "user", "accepted"),
        liveLoadKnM2: knownFact(0.2 * TF, "user", "accepted"),
        designAxisIds: [],
        openingIds: [],
        rebarLockDS: { mode: "auto" },
        dwgProvenance: null,
      },
      {
        id: "slab-d03-ribbed",
        nativeId: null,
        kind: "slab",
        slabSystem: "ribbed",
        name: "D03",
        floorId,
        materialId: matId,
        layer: "Döşeme",
        contour: [
          { x: 0, y: 4 },
          { x: 5, y: 4 },
          { x: 5, y: 8 },
          { x: 0, y: 8 },
        ],
        boundaryElementIds: [],
        thicknessM: 0.07,
        topOffsetM: 0,
        cantileverEdges: [],
        deadFinishLoadKnM2: knownFact(0.17 * TF, "user", "accepted"),
        liveLoadKnM2: knownFact(0.2 * TF, "user", "accepted"),
        designAxisIds: [],
        openingIds: [],
        rebarLockDS: { mode: "auto" },
        dwgProvenance: null,
      },
      {
        id: "slab-d04-waffle",
        nativeId: null,
        kind: "slab",
        slabSystem: "waffle",
        name: "D04",
        floorId,
        materialId: matId,
        layer: "Döşeme",
        contour: [
          { x: 5, y: 4 },
          { x: 9, y: 4 },
          { x: 9, y: 8 },
          { x: 5, y: 8 },
        ],
        boundaryElementIds: [],
        thicknessM: 0.07,
        topOffsetM: 0,
        cantileverEdges: [],
        deadFinishLoadKnM2: knownFact(0.15 * TF, "user", "accepted"),
        liveLoadKnM2: knownFact(0.35 * TF, "user", "accepted"),
        designAxisIds: [],
        openingIds: [],
        rebarLockDS: { mode: "auto" },
        dwgProvenance: null,
      },
      {
        id: "slab-d05-cantilever",
        nativeId: null,
        kind: "slab",
        slabSystem: "cantilever",
        name: "D05",
        floorId,
        materialId: matId,
        layer: "Döşeme",
        contour: [
          { x: 0, y: -1.5 },
          { x: 5, y: -1.5 },
          { x: 5, y: 0 },
          { x: 0, y: 0 },
        ],
        boundaryElementIds: [],
        thicknessM: 0.15,
        topOffsetM: 0,
        cantileverEdges: [0],
        deadFinishLoadKnM2: knownFact(0.15 * TF, "user", "accepted"),
        liveLoadKnM2: knownFact(0.5 * TF, "user", "accepted"),
        designAxisIds: [],
        openingIds: [],
        rebarLockDS: { mode: "auto" },
        dwgProvenance: null,
      },
    ];

    const ir = buildSemanticExportIR(doc);
    const r10 = compileDocumentToIde10(doc, { fixedTimestamp: FIXED_TIMESTAMP });
    const r11 = compileDocumentToIde11(doc, { fixedTimestamp: FIXED_TIMESTAMP });
    const r11v220 = compileDocumentToIde11(doc, { fixedTimestamp: FIXED_TIMESTAMP, targetVersion: 211220 });

    assert.equal(r10.ok, true, JSON.stringify(r10.diagnostics));
    assert.equal(r11.ok, true, JSON.stringify(r11.diagnostics));
    assert.equal(r11v220.ok, true, JSON.stringify(r11v220.diagnostics));
    assert.ok(r10.bytes && r11.bytes && r11v220.bytes);
    assert.equal(r10.coverageReport.slabsCompiled, 5);
    assert.equal(r11.coverageReport.slabsCompiled, 5);

    const v10 = verifyCompiledIdeBytes(r10.bytes, { expectedFormat: "ide10", expectedIr: ir, expectedSymbolTable: r10.symbolTable });
    const v11 = verifyCompiledIdeBytes(r11.bytes, { expectedFormat: "ide11", expectedIr: ir, expectedSymbolTable: r11.symbolTable });
    const v11v220 = verifyCompiledIdeBytes(r11v220.bytes, { expectedFormat: "ide11", expectedIr: ir });
    assert.equal(v10.ok, true, `v10 issues: ${JSON.stringify(v10.issues)}`);
    assert.equal(v11.ok, true, `v11 issues: ${JSON.stringify(v11.issues)}`);
    assert.equal(v11v220.ok, true, `v11v220 issues: ${JSON.stringify(v11v220.issues)}`);

    for (const [label, rep] of [["v10", v10] as const, ["v11", v11] as const]) {
      const d01 = rep.elements.find((e) => e.name === "D01");
      const d02 = rep.elements.find((e) => e.name === "D02");
      const d03 = rep.elements.find((e) => e.name === "D03");
      const d04 = rep.elements.find((e) => e.name === "D04");
      const d05 = rep.elements.find((e) => e.name === "D05");
      assert.ok(d01?.slabMeta && d02?.slabMeta && d03?.slabMeta && d04?.slabMeta && d05?.slabMeta, `${label} tüm slabMeta okunmalı`);

      // D01 Plak: h=0.15, area=20, G_tot=0.525, G_kap=0.15, Q=0.20, Q_idx=7, Axis1/2=0
      assert.equal(d01.slabMeta.slabType, 0);
      assert.ok(Math.abs(d01.slabMeta.thicknessM - 0.15) < 1e-6);
      assert.ok(Math.abs(d01.slabMeta.areaM2 - 20.0) < 1e-4);
      assert.ok(Math.abs(d01.slabMeta.deadTfM2 - 0.525) < 1e-5);
      assert.ok(Math.abs(d01.slabMeta.finishTfM2 - 0.15) < 1e-5);
      assert.ok(Math.abs(d01.slabMeta.liveTfM2 - 0.2) < 1e-5);
      assert.equal(d01.slabMeta.customGFlag, 1);
      assert.equal(d01.slabMeta.gComboIdx, -1);
      assert.equal(d01.slabMeta.customQFlag, 0);
      assert.equal(d01.slabMeta.qComboIdx, 7);
      assert.equal(d01.slabMeta.axis1Type, 0);
      assert.equal(d01.slabMeta.axis2Type, 0);

      // D02 Düşük döşeme: kot = -0.15 m
      assert.ok(Math.abs(d02.nativeZ - -0.15) < 1e-6);
      assert.ok(Math.abs(d02.slabMeta.finishTfM2 - 0.532) < 1e-5);

      // D03 Nervür: slabType=1, Axis1/2=1
      assert.equal(d03.slabMeta.slabType, 1);
      assert.equal(d03.slabMeta.axis1Type, 1);
      assert.equal(d03.slabMeta.axis2Type, 1);

      // D04 Kaset: slabType=2, özel Q=0.35 => customQFlag=1, qComboIdx=-1
      assert.equal(d04.slabMeta.slabType, 2);
      assert.equal(d04.slabMeta.customQFlag, 1);
      assert.equal(d04.slabMeta.qComboIdx, -1);
      assert.equal(d04.slabMeta.axis1Type, 1);
      assert.equal(d04.slabMeta.axis2Type, 1);

      // D05 Konsol: slabType=0, Axis1=2 (Konsol Asal), Axis2=3 (Konsol Dağıtma), Q=0.50 (Q_idx=27)
      assert.equal(d05.slabMeta.slabType, 0);
      assert.equal(d05.slabMeta.axis1Type, 2);
      assert.equal(d05.slabMeta.axis2Type, 3);
      assert.equal(d05.slabMeta.customQFlag, 0);
      assert.equal(d05.slabMeta.qComboIdx, 27);
    }

    // parseIde10 readSlabDesignAxes + readSlabPlanLoads her iki sürümde de 2 dik aks okumalı!
    for (const [ext, bytes] of [["ide10", r10.bytes] as const, ["ide11", r11.bytes] as const]) {
      const ab = new ArrayBuffer(bytes.byteLength);
      new Uint8Array(ab).set(bytes);
      const parsed = parseIde10(ab, `test.${ext}`);
      const d01P = parsed.elements.find((e) => e.name === "D01");
      assert.ok(d01P?.slabLoads, `${ext} parseIde10 slabLoads okumalı`);
      assert.equal(d01P?.planAnnotation?.designAxes?.length, 2, `${ext} parseIde10 2 dik hesap aksı okumalı`);
    }

    // O4 çapraz-sürüm eşitliği
    const eq = verifyCrossVersionEquivalence(r10.bytes, r11.bytes);
    assert.equal(eq.ok, true, `O4 Tip-43 uyumsuzluğu: ${JSON.stringify(eq.mismatches)}`);
  });

  it("41. Faz 4 Tip-13 Döşeme Boşluğu: v11 (392 B) & v10 (368 B) çift yönlü bağ (r1Ids ↔ r2Ids), donatı kuyruğu ve O4 eşitliği doğrulanır", async () => {
    const { parseIde10 } = await import("../ide-import/index");
    const { buildSlabHole13Record } = await import("./writers/slab-hole-13-writer");
    const doc = createP0CustomEmptyDocument();
    const floorId = doc.graph.floors[0]!.id;
    const matId = doc.graph.materials[0]!.id;

    doc.graph.slabs = [
      {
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
          { x: 5, y: 0 },
          { x: 5, y: 5 },
          { x: 0, y: 5 },
        ],
        boundaryElementIds: [],
        thicknessM: 0.15,
        topOffsetM: 0,
        cantileverEdges: [],
        deadFinishLoadKnM2: knownFact(0.15 * 9.80665, "user", "accepted"),
        liveLoadKnM2: knownFact(0.2 * 9.80665, "user", "accepted"),
        designAxisIds: [],
        openingIds: ["hole-b01"],
        rebarLockDS: { mode: "auto" },
        dwgProvenance: null,
      },
    ];
    doc.graph.openings = [
      {
        id: "hole-b01",
        nativeId: null,
        kind: "opening",
        ownerKind: "slab",
        name: "B01",
        floorId,
        hostId: "slab-d01",
        polygonM: [
          { x: 1.8, y: 1.8 },
          { x: 2.7, y: 1.8 },
          { x: 2.7, y: 2.7 },
          { x: 1.8, y: 2.7 },
        ],
        minEdgeClearanceM: 0.3,
        affectsPunchingPerimeter: false,
        openingRebar: {
          enabled: true,
          barDiameterMm: 12,
          barCountPerSide: 2,
          anchorageLengthM: 0.6,
          diagonalBarsEnabled: false,
        },
        dwgProvenance: null,
      },
    ];

    // Kesin 4-köşe r0=0 kayıt uzunlukları: v11 === 392 B, v10 === 368 B!
    const holeOp = doc.graph.openings[0]!;
    assert.equal(holeOp.ownerKind, "slab");
    const dummySym = {
      elementId: "hole-b01",
      kind: "slabHole" as const,
      name: "",
      floorId,
      floorOrdinal: 0,
      nativeId: 500002,
      primitiveType: 13,
      layerSymbolKey: "layer:Döşeme Boşluğu",
      layerId: 66,
      lineTypeSymbolKey: "linetype:CONTINUOUS",
    };
    assert.equal(buildSlabHole13Record(holeOp, dummySym, 500001, true, FIXED_TIMESTAMP).byteLength, 392);
    assert.equal(buildSlabHole13Record(holeOp, dummySym, 500001, false, FIXED_TIMESTAMP).byteLength, 368);

    const ir = buildSemanticExportIR(doc);
    const r10 = compileDocumentToIde10(doc, { fixedTimestamp: FIXED_TIMESTAMP });
    const r11 = compileDocumentToIde11(doc, { fixedTimestamp: FIXED_TIMESTAMP });
    assert.equal(r10.ok, true, JSON.stringify(r10.diagnostics));
    assert.equal(r11.ok, true, JSON.stringify(r11.diagnostics));
    assert.ok(r10.bytes && r11.bytes);
    assert.equal(r10.coverageReport.slabHolesCompiled, 1);
    assert.equal(r11.coverageReport.slabHolesCompiled, 1);

    const v10 = verifyCompiledIdeBytes(r10.bytes, { expectedFormat: "ide10", expectedIr: ir, expectedSymbolTable: r10.symbolTable });
    const v11 = verifyCompiledIdeBytes(r11.bytes, { expectedFormat: "ide11", expectedIr: ir, expectedSymbolTable: r11.symbolTable });
    assert.equal(v10.ok, true, JSON.stringify(v10.issues));
    assert.equal(v11.ok, true, JSON.stringify(v11.issues));

    for (const [label, rep, bytes] of [
      ["v10", v10, r10.bytes] as const,
      ["v11", v11, r11.bytes] as const,
    ]) {
      assert.equal(rep.elements.length, 2, `${label} 1 döşeme + 1 boşluk = 2 eleman`);
      assert.equal(rep.containerCounters.floorElemCounts[0], 2);
      const slab = rep.elements.find((e) => e.primitiveType === 7);
      const hole = rep.elements.find((e) => e.primitiveType === 13);
      assert.ok(slab?.slabMeta && hole?.slabHoleMeta);
      assert.deepEqual(slab.slabMeta.childHoleIds, [hole.nativeId]);
      assert.equal(hole.slabHoleMeta.hostSlabNativeId, slab.nativeId);
      assert.equal(hole.slabHoleMeta.rebarActive, true);
      assert.equal(hole.slabHoleMeta.rebarDiaMm, 12);
      assert.equal(hole.slabHoleMeta.rebarCount, 2);

      // parseIde10 döşeme üzerine hole poligonunu bağlamış olmalı!
      const ab = new ArrayBuffer(bytes.byteLength);
      new Uint8Array(ab).set(bytes);
      const parsed = parseIde10(ab, `hole.${label === "v10" ? "ide10" : "ide11"}`);
      assert.equal(parsed.coverage.holeRecords, 1);
      assert.equal(parsed.elements.find((e) => e.name === "D01")?.holes?.length, 1);
    }

    const eq = verifyCrossVersionEquivalence(r10.bytes, r11.bytes);
    assert.equal(eq.ok, true, JSON.stringify(eq.mismatches));
  });

  it("42. Negatif Çürütme: Tip-13 Döşeme Boşluğu r2Ids[0] (hostSlabNativeId) bozulup CRC mühürlendiğinde SYMBOL_MISMATCH ile REDDEDİLİR", () => {
    const doc = createP0CustomEmptyDocument();
    const floorId = doc.graph.floors[0]!.id;
    doc.graph.slabs = [
      {
        id: "slab-d01",
        nativeId: null,
        kind: "slab",
        slabSystem: "plate",
        name: "D01",
        floorId,
        materialId: doc.graph.materials[0]!.id,
        layer: "Döşeme",
        contour: [
          { x: 0, y: 0 },
          { x: 5, y: 0 },
          { x: 5, y: 5 },
          { x: 0, y: 5 },
        ],
        boundaryElementIds: [],
        thicknessM: 0.15,
        topOffsetM: 0,
        cantileverEdges: [],
        deadFinishLoadKnM2: knownFact(0.15 * 9.80665, "user", "accepted"),
        liveLoadKnM2: knownFact(0.2 * 9.80665, "user", "accepted"),
        designAxisIds: [],
        openingIds: ["hole-b01"],
        rebarLockDS: { mode: "auto" },
        dwgProvenance: null,
      },
    ];
    doc.graph.openings = [
      {
        id: "hole-b01",
        nativeId: null,
        kind: "opening",
        ownerKind: "slab",
        name: "B01",
        floorId,
        hostId: "slab-d01",
        polygonM: [
          { x: 1.5, y: 1.5 },
          { x: 2.5, y: 1.5 },
          { x: 2.5, y: 2.5 },
          { x: 1.5, y: 2.5 },
        ],
        minEdgeClearanceM: 0.3,
        affectsPunchingPerimeter: false,
        openingRebar: {
          enabled: true,
          barDiameterMm: 12,
          barCountPerSide: 2,
          anchorageLengthM: 0.6,
          diagonalBarsEnabled: false,
        },
        dwgProvenance: null,
      },
    ];

    const r11 = compileDocumentToIde11(doc, { fixedTimestamp: FIXED_TIMESTAMP });
    assert.ok(r11.ok && r11.bytes);
    const slabSym = r11.symbolTable.elementsById.get("slab-d01")!;
    const tampered = new Uint8Array(r11.bytes);
    const dv = new DataView(tampered.buffer);

    // Tip-13 boşluk kaydını bul (`prim=13, pts=4, layer@+92=66, r2Len@+128=1, r2[0]@+132=slabId`) ve boz!
    let holeOff = -1;
    for (let i = 100_000; i + 140 < tampered.length; i++) {
      if (
        dv.getUint32(i, true) === 13 &&
        dv.getUint32(i + 4, true) === 4 &&
        dv.getUint32(i + 92, true) === 66 &&
        dv.getUint32(i + 128, true) === 1 &&
        dv.getUint32(i + 132, true) === slabSym.nativeId
      ) {
        holeOff = i;
        break;
      }
    }
    assert.ok(holeOff > 100_000, "Tip-13 boşluk kaydı bulunmalı");
    dv.setUint32(holeOff + 132, slabSym.nativeId + 777, true);

    const carrier = validateIdeCarrier(r11.bytes);
    sealIdeCarrierHeader(tampered, {
      formatVersion: carrier.formatVersion,
      encodedFlag: carrier.encodedFlag,
    });

    const rep = verifyCompiledIdeBytes(tampered, { expectedFormat: "ide11" });
    assert.equal(rep.ok, false);
    assert.ok(
      rep.issues.some((x) => x.code === "SYMBOL_MISMATCH"),
      `Tip-13 kırık bağ SYMBOL_MISMATCH üretmedi: ${JSON.stringify(rep.issues)}`,
    );
  });

  it("43. Faz 4 BAND Bant Kiriş (prim=128, layer=69, Δ=0 FEM): v11 (315 B) & v10 (279 B), v11 +154 aralık < +166 çap sırası ve O4 eşitliği doğrulanır", async () => {
    const { buildBand128Record } = await import("./writers/band-128-writer");
    const doc = createP0CustomEmptyDocument();
    const floorId = doc.graph.floors[0]!.id;
    const matId = doc.graph.materials[0]!.id;

    doc.graph.bandBeams = [
      {
        id: "band-02",
        nativeId: null,
        kind: "band",
        bandType: "uType",
        name: "BAND02",
        floorId,
        materialId: matId,
        layer: "Kiriş",
        start: { x: 0.8, y: 1.1 },
        end: { x: 3.6, y: 1.1 },
        bM: 0.45,
        hM: 0.15,
        femStiffnessContribution: 0,
        rebarLockDS: { mode: "auto" },
        dwgProvenance: null,
      },
      {
        id: "band-03",
        nativeId: null,
        kind: "band",
        bandType: "inner",
        name: "BAND03",
        floorId,
        materialId: matId,
        layer: "Kiriş",
        start: { x: 0.8, y: 3.0 },
        end: { x: 3.6, y: 3.0 },
        bM: 0.4,
        hM: 0.15,
        femStiffnessContribution: 0,
        rebarLockDS: { mode: "auto" },
        dwgProvenance: null,
      },
    ];

    // Kesin uzunluklar ("BAND02", r0=0): v11 === 315 B, v10 === 279 B!
    const dummySym = {
      elementId: "band-02",
      kind: "bandBeam" as const,
      name: "BAND02",
      floorId,
      floorOrdinal: 0,
      nativeId: 500001,
      primitiveType: 128,
      layerSymbolKey: "layer:Kiriş",
      layerId: 69,
      lineTypeSymbolKey: "linetype:CONTINUOUS",
    };
    assert.equal(buildBand128Record(doc.graph.bandBeams[0]!, dummySym, true, FIXED_TIMESTAMP).byteLength, 315);
    assert.equal(buildBand128Record(doc.graph.bandBeams[0]!, dummySym, false, FIXED_TIMESTAMP).byteLength, 279);

    const ir = buildSemanticExportIR(doc);
    const r10 = compileDocumentToIde10(doc, { fixedTimestamp: FIXED_TIMESTAMP });
    const r11 = compileDocumentToIde11(doc, { fixedTimestamp: FIXED_TIMESTAMP });
    assert.equal(r10.ok, true, JSON.stringify(r10.diagnostics));
    assert.equal(r11.ok, true, JSON.stringify(r11.diagnostics));
    assert.ok(r10.bytes && r11.bytes);
    assert.equal(r10.coverageReport.bandBeamsCompiled, 2);
    assert.equal(r11.coverageReport.bandBeamsCompiled, 2);

    const v10 = verifyCompiledIdeBytes(r10.bytes, { expectedFormat: "ide10", expectedIr: ir, expectedSymbolTable: r10.symbolTable });
    const v11 = verifyCompiledIdeBytes(r11.bytes, { expectedFormat: "ide11", expectedIr: ir, expectedSymbolTable: r11.symbolTable });
    assert.equal(v10.ok, true, JSON.stringify(v10.issues));
    assert.equal(v11.ok, true, JSON.stringify(v11.issues));

    const b02v11 = v11.elements.find((e) => e.name === "BAND02");
    const b03v11 = v11.elements.find((e) => e.name === "BAND03");
    assert.ok(b02v11?.bandMeta && b03v11?.bandMeta);
    assert.equal(b02v11.layerId, 69);
    assert.ok(Math.abs(b02v11.width - 0.45) < 1e-6);
    assert.equal(b02v11.bandMeta.isInnerBand, false);
    assert.equal(b02v11.bandMeta.isUStirrup, true);
    assert.equal(b02v11.bandMeta.rebarCount, 5);
    assert.equal(b02v11.bandMeta.rebarDiaMm, 14);
    assert.equal(b02v11.bandMeta.stirrupDiaMm, 8);
    assert.ok(Math.abs(b02v11.bandMeta.stirrupSpacingM - 0.15) < 1e-6);
    assert.equal(b03v11.bandMeta.isInnerBand, true);

    const eq = verifyCrossVersionEquivalence(r10.bytes, r11.bytes);
    assert.equal(eq.ok, true, JSON.stringify(eq.mismatches));
  });

  it("44. Faz 4/9 10030 Çizgisel Döşeme Yükü (prim=36, 183 B v11 / 167 B v10, kgf/m = tf/m × 1000) + O4 eşitliği", async () => {
    const { buildLinearLoad36Record } = await import("./writers/linear-load-36-writer");
    const doc = createP0CustomEmptyDocument();
    const floorId = doc.graph.floors[0]!.id;
    const TF = 9.80665;

    doc.graph.slabs = [
      {
        id: "slab-d01",
        nativeId: null,
        kind: "slab",
        slabSystem: "plate",
        name: "D01",
        floorId,
        materialId: doc.graph.materials[0]!.id,
        layer: "Döşeme",
        contour: [
          { x: 0, y: 0 },
          { x: 5, y: 0 },
          { x: 5, y: 4 },
          { x: 0, y: 4 },
        ],
        boundaryElementIds: [],
        thicknessM: 0.15,
        topOffsetM: 0,
        cantileverEdges: [],
        deadFinishLoadKnM2: knownFact(0.15 * TF, "user", "accepted"),
        liveLoadKnM2: knownFact(0.2 * TF, "user", "accepted"),
        designAxisIds: [],
        openingIds: [],
        rebarLockDS: { mode: "auto" },
        dwgProvenance: null,
      },
    ];
    // Aynı causeId ile G=0.50 tf/m ve Q=0.10 tf/m -> tek 183 B prim=36 kaydında G=500 kgf/m, Q=100 kgf/m!
    doc.graph.loads = [
      {
        id: "ll-10030-g",
        kind: "load",
        name: "Duvar Çizgisel Yükü G",
        floorId,
        route: "10030",
        causeId: "partition-line-1",
        loadCase: "G",
        targetEntityId: "slab-d01",
        magnitudeSI: knownFact(0.5 * TF, "user", "accepted"),
        unitSI: "kN/m",
        lineSegmentM: { start: { x: 0.8, y: 3.4 }, end: { x: 3.6, y: 3.4 } },
      },
      {
        id: "ll-10030-q",
        kind: "load",
        name: "Duvar Çizgisel Yükü Q",
        floorId,
        route: "10030",
        causeId: "partition-line-1",
        loadCase: "Q",
        targetEntityId: "slab-d01",
        magnitudeSI: knownFact(0.1 * TF, "user", "accepted"),
        unitSI: "kN/m",
        lineSegmentM: { start: { x: 0.8, y: 3.4 }, end: { x: 3.6, y: 3.4 } },
      },
    ];

    const ir = buildSemanticExportIR(doc);
    assert.equal(ir.linearLoads10030.length, 1);

    // 1. v11: kesin 183 B prim=36, G=500 kgf/m, Q=100 kgf/m
    const llSym = {
      elementId: "ll-10030-g",
      kind: "linearLoad10030" as const,
      name: "",
      floorId,
      floorOrdinal: 0,
      nativeId: 500002,
      primitiveType: 36,
      layerSymbolKey: "layer:Standart",
      layerId: 1,
      lineTypeSymbolKey: "linetype:CONTINUOUS",
    };
    const rawLl = buildLinearLoad36Record(ir.linearLoads10030[0]!, llSym, true, FIXED_TIMESTAMP);
    assert.equal(rawLl.byteLength, 183);

    const r11 = compileDocumentToIde11(doc, { fixedTimestamp: FIXED_TIMESTAMP });
    assert.equal(r11.ok, true, JSON.stringify(r11.diagnostics));
    assert.ok(r11.bytes);
    assert.equal(r11.coverageReport.linearLoads10030Compiled, 1);

    const v11 = verifyCompiledIdeBytes(r11.bytes, {
      expectedFormat: "ide11",
      expectedIr: ir,
      expectedSymbolTable: r11.symbolTable,
    });
    assert.equal(v11.ok, true, JSON.stringify(v11.issues));
    assert.equal(v11.elements.length, 2);
    assert.equal(v11.containerCounters.floorElemCounts[0], 2);

    const llEl = v11.elements.find((e) => e.primitiveType === 36);
    assert.ok(llEl?.linearLoadMeta);
    assert.equal(llEl.layerId, 1);
    assert.ok(Math.abs(llEl.linearLoadMeta.deadKgfPerM - 500.0) < 1e-4);
    assert.ok(Math.abs(llEl.linearLoadMeta.liveKgfPerM - 100.0) < 1e-4);

    // 2. Faz 9: Yerel .ide10 (201091) prim=36 (167 B) tam derlenir ve O4 eşitliği doğrulanır!
    const rawLlV10 = buildLinearLoad36Record(ir.linearLoads10030[0]!, llSym, false, FIXED_TIMESTAMP);
    assert.equal(rawLlV10.byteLength, 167);

    const r10 = compileDocumentToIde10(doc, { strictLossless: true, fixedTimestamp: FIXED_TIMESTAMP });
    assert.equal(r10.ok, true, JSON.stringify(r10.diagnostics));
    assert.ok(r10.bytes);
    assert.equal(r10.coverageReport.linearLoads10030Compiled, 1);

    const v10 = verifyCompiledIdeBytes(r10.bytes, {
      expectedFormat: "ide10",
      expectedIr: ir,
      expectedSymbolTable: r10.symbolTable,
    });
    assert.equal(v10.ok, true, JSON.stringify(v10.issues));
    const llElV10 = v10.elements.find((e) => e.primitiveType === 36);
    assert.ok(llElV10?.linearLoadMeta);
    assert.ok(Math.abs(llElV10.linearLoadMeta.deadKgfPerM - 500.0) < 1e-4);
    assert.ok(Math.abs(llElV10.linearLoadMeta.liveKgfPerM - 100.0) < 1e-4);

    const o4 = verifyCrossVersionEquivalence(r10.bytes, r11.bytes);
    assert.equal(o4.ok, true, JSON.stringify(o4.mismatches));
  });

  it("45. Bonus F4-C2 (cid=4437 Su yükü ekle checkbox): waterLevelM > 0 -> 1, waterLevelM === 0 -> 0 doğrulanır", async () => {
    const { buildWallSoilLoad4431Chunk } = await import("./writers/wall-17-writer");
    const doc = createP0CustomEmptyDocument();
    const floorId = doc.graph.floors[0]!.id;

    // Doğrudan chunk kontrolü (loadCountOff + 46)
    const chunkOn = buildWallSoilLoad4431Chunk(
      {
        globalTopElevationM: 2.5,
        drySoilUnitWeightKnM3: knownFact(18, "user", "accepted"),
        saturatedSoilUnitWeightKnM3: knownFact(20, "user", "accepted"),
        waterTableElevationM: knownFact(1.5, "user", "accepted"),
        surchargeKnM2: knownFact(10, "user", "accepted"),
        earthPressureCoeffK0: knownFact(0.5, "user", "accepted"),
        side: "left",
      },
      true,
    );
    const chunkOff = buildWallSoilLoad4431Chunk(
      {
        globalTopElevationM: 2.5,
        drySoilUnitWeightKnM3: knownFact(18, "user", "accepted"),
        saturatedSoilUnitWeightKnM3: knownFact(20, "user", "accepted"),
        waterTableElevationM: knownFact(0, "user", "accepted"),
        surchargeKnM2: knownFact(10, "user", "accepted"),
        earthPressureCoeffK0: knownFact(0.5, "user", "accepted"),
        side: "left",
      },
      true,
    );
    assert.equal(chunkOn[46], 1);
    assert.equal(chunkOff[46], 0);

    // Tam derleme + izole doğrulayıcı okuma (P01 su=1.5m -> true, P02 su=0m -> false)
    doc.graph.shearWalls = [
      {
        id: "wall-water-on",
        nativeId: null,
        kind: "shearWall",
        name: "P01",
        floorId,
        materialId: doc.graph.materials[0]!.id,
        layer: "Perde",
        start: { x: 0, y: 0 },
        end: { x: 3, y: 0 },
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
        soilWaterLoad4431: {
          globalTopElevationM: 2.5,
          drySoilUnitWeightKnM3: knownFact(18, "user", "accepted"),
          saturatedSoilUnitWeightKnM3: knownFact(20, "user", "accepted"),
          waterTableElevationM: knownFact(1.5, "user", "accepted"),
          surchargeKnM2: knownFact(9.80665, "user", "accepted"),
          earthPressureCoeffK0: knownFact(0.5, "user", "accepted"),
          side: "left",
        },
        rebarLockDS: { mode: "auto" },
        dwgProvenance: null,
      },
      {
        id: "wall-water-off",
        nativeId: null,
        kind: "shearWall",
        name: "P02",
        floorId,
        materialId: doc.graph.materials[0]!.id,
        layer: "Perde",
        start: { x: 4, y: 0 },
        end: { x: 7, y: 0 },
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
        soilWaterLoad4431: {
          globalTopElevationM: 2.5,
          drySoilUnitWeightKnM3: knownFact(18, "user", "accepted"),
          saturatedSoilUnitWeightKnM3: knownFact(20, "user", "accepted"),
          waterTableElevationM: knownFact(0, "user", "accepted"),
          surchargeKnM2: knownFact(9.80665, "user", "accepted"),
          earthPressureCoeffK0: knownFact(0.5, "user", "accepted"),
          side: "left",
        },
        rebarLockDS: { mode: "auto" },
        dwgProvenance: null,
      },
    ];

    const r11 = compileDocumentToIde11(doc, { fixedTimestamp: FIXED_TIMESTAMP });
    assert.equal(r11.ok, true, JSON.stringify(r11.diagnostics));
    assert.ok(r11.bytes);
    const v11 = verifyCompiledIdeBytes(r11.bytes, { expectedFormat: "ide11" });
    assert.equal(v11.ok, true, JSON.stringify(v11.issues));

    const p01 = v11.elements.find((e) => e.name === "P01");
    const p02 = v11.elements.find((e) => e.name === "P02");
    assert.equal(p01?.wallMeta?.soilLoad4431?.waterLoadEnabled, true);
    assert.equal(p02?.wallMeta?.soilLoad4431?.waterLoadEnabled, false);
  });

  it("46. Faz 4 Gömülü Şablonlar (v11 & v10): 0 PII / 0 C25 TEST / 0 dolu F9 / 0 dangling a_blok ID ve gerçek v10 D31 (4865 B) sözleşmesi", async () => {
    const { loadV11SlabTemplate, V11_SLAB_TEMPLATE_SIZES } = await import("./templates/v11-slab-templates");
    const { loadV10SlabTemplate, V10_SLAB_TEMPLATE_SIZES } = await import("./templates/v10-slab-templates");
    const { countNonEmptyF9ResultStreams, scanBackboneForbiddenLeaks } = await import("./backbone-loader");

    // Kritik sözleşme: v10 Tip-43 gövdesi ASLA v11 2838 B'den kısaltılmaz, gerçek v10 D31 4865 B'dir!
    assert.equal(V11_SLAB_TEMPLATE_SIZES.slabTail, 2838);
    assert.equal(V10_SLAB_TEMPLATE_SIZES.slabTail, 4865);
    assert.notEqual(V10_SLAB_TEMPLATE_SIZES.slabTail, V11_SLAB_TEMPLATE_SIZES.slabTail);

    const templates = [
      ["v11.slabTail", loadV11SlabTemplate("slabTail")] as const,
      ["v11.slabHoleTail", loadV11SlabTemplate("slabHoleTail")] as const,
      ["v11.bandTail", loadV11SlabTemplate("bandTail")] as const,
      ["v11.lineLoadTail", loadV11SlabTemplate("lineLoadTail")] as const,
      ["v10.slabTail", loadV10SlabTemplate("slabTail")] as const,
      ["v10.slabHoleTail", loadV10SlabTemplate("slabHoleTail")] as const,
      ["v10.bandTail", loadV10SlabTemplate("bandTail")] as const,
    ];

    for (const [name, raw] of templates) {
      // 88 B başlık öndolgu ekleyerek tarama (scanBackboneForbiddenLeaks & countNonEmptyF9ResultStreams @88'den başlar)
      const padded = new Uint8Array(88 + raw.byteLength);
      padded.set(raw, 88);
      const leaks = scanBackboneForbiddenLeaks(padded);
      assert.equal(leaks.length, 0, `${name} PII/C25 TEST sızıntısı: ${JSON.stringify(leaks)}`);
      assert.equal(countNonEmptyF9ResultStreams(padded), 0, `${name} dolu F9 akışı 0 olmalı`);

      // v10 şablonlarında dangling a_blok nativeId (0x005f.... .. 0x0060....) olmamalı
      if (name.startsWith("v10.")) {
        const dv = new DataView(raw.buffer, raw.byteOffset, raw.byteLength);
        for (let i = 0; i <= raw.byteLength - 4; i++) {
          const val = dv.getUint32(i, true);
          assert.equal(
            val >= 0x005f0000 && val <= 0x0060ffff,
            false,
            `${name} @${i} dangling a_blok ID: 0x${val.toString(16)}`,
          );
        }
      }
    }
  });

  it("47. Faz 5 Radye Sistemi (4×prim=45 kenar + prim=7/p+246=2 RD01 + Tip-13 Radye Boşluğu): v11 + v10, koMult=2.0, Axis2@2375 ve O4 eşitliği doğrulanır", async () => {
    const { parseIde10 } = await import("../ide-import/index");
    const doc = createP0CustomEmptyDocument();
    const floorId = doc.graph.floors[0]!.id;
    const matId = doc.graph.materials[0]!.id;
    const TF = 9.80665;

    // Proje ko = 3000 tf/m³, radye ko = 6000 tf/m³ -> koMult (cid=1771) = 2.0!
    doc.graph.foundations = [
      {
        id: "fnd-rd01",
        nativeId: null,
        kind: "foundation",
        foundationKind: "raft",
        name: "RD01",
        floorId,
        materialId: matId,
        layer: "Radye Temel",
        contour: [
          { x: -0.5, y: -0.5 },
          { x: 9.5, y: -0.5 },
          { x: 9.5, y: 5.0 },
          { x: -0.5, y: 5.0 },
        ],
        thicknessM: 0.55,
        ampatmanM: 0.3,
        meshTargetM: 0.4,
        momentAngleDeg: 0,
        subgradeReactionKoKnM3: knownFact(6000 * TF, "user", "accepted"),
        bearingCapacityQtKnM2: knownFact(45 * TF, "user", "accepted"),
        isBeamSupported: false,
        designAxisIds: [],
        openingIds: ["raft-hole-1"],
        rebarLockDS: { mode: "auto" },
        dwgProvenance: null,
      },
    ];
    doc.graph.openings = [
      {
        id: "raft-hole-1",
        nativeId: null,
        kind: "opening",
        ownerKind: "raft",
        name: "RB01",
        floorId,
        hostId: "fnd-rd01",
        polygonM: [
          { x: 1.8, y: 1.8 },
          { x: 2.7, y: 1.8 },
          { x: 2.7, y: 2.7 },
          { x: 1.8, y: 2.7 },
        ],
        minEdgeClearanceM: 0.3,
        affectsPunchingPerimeter: true,
        openingRebar: {
          enabled: true,
          barDiameterMm: 12,
          barCountPerSide: 2,
          anchorageLengthM: 0.6,
          diagonalBarsEnabled: false,
        },
        dwgProvenance: null,
      },
    ];

    const ir = buildSemanticExportIR(doc);
    const r10 = compileDocumentToIde10(doc, { fixedTimestamp: FIXED_TIMESTAMP });
    const r11 = compileDocumentToIde11(doc, { fixedTimestamp: FIXED_TIMESTAMP });
    assert.equal(r10.ok, true, JSON.stringify(r10.diagnostics));
    assert.equal(r11.ok, true, JSON.stringify(r11.diagnostics));
    assert.ok(r10.bytes && r11.bytes);
    assert.equal(r10.coverageReport.raftFoundationsCompiled, 1);
    assert.equal(r10.coverageReport.raftEdgesCompiled, 4);
    assert.equal(r10.coverageReport.raftHolesCompiled, 1);
    assert.equal(r11.coverageReport.raftFoundationsCompiled, 1);
    assert.equal(r11.coverageReport.raftEdgesCompiled, 4);
    assert.equal(r11.coverageReport.raftHolesCompiled, 1);

    const v10 = verifyCompiledIdeBytes(r10.bytes, {
      expectedFormat: "ide10",
      expectedIr: ir,
      expectedSymbolTable: r10.symbolTable,
    });
    const v11 = verifyCompiledIdeBytes(r11.bytes, {
      expectedFormat: "ide11",
      expectedIr: ir,
      expectedSymbolTable: r11.symbolTable,
    });
    assert.equal(v10.ok, true, JSON.stringify(v10.issues));
    assert.equal(v11.ok, true, JSON.stringify(v11.issues));

    for (const [label, rep, bytes] of [
      ["v10", v10, r10.bytes] as const,
      ["v11", v11, r11.bytes] as const,
    ]) {
      // 4 prim=45 kenar + 1 prim=7 RD01 + 1 prim=13 boşluk = 6 eleman
      assert.equal(rep.elements.length, 6, `${label} toplam 6 eleman beklenir`);
      assert.equal(rep.containerCounters.floorElemCounts[0], 6);

      const edges = rep.elements.filter((e) => e.primitiveType === 45);
      const raft = rep.elements.find((e) => e.primitiveType === 7);
      const hole = rep.elements.find((e) => e.primitiveType === 13);
      assert.equal(edges.length, 4);
      assert.ok(raft?.slabMeta && hole?.slabHoleMeta);

      assert.equal(raft.name, "RD01");
      assert.equal(raft.layerId, 66);
      assert.equal(raft.slabMeta.slabKind, 2, `${label} p+246 === 2 (Radye)`);
      assert.ok(Math.abs(raft.slabMeta.thicknessM - 0.55) < 1e-6);
      assert.ok(Math.abs(raft.slabMeta.areaM2 - 55.0) < 1e-4);
      assert.equal(raft.slabMeta.axis1Type, 4);
      assert.equal(raft.slabMeta.axis2Type, 4);
      assert.ok(Math.abs((raft.slabMeta.koMultiplier ?? 0) - 2.0) < 1e-5, `${label} koMult=2.0`);
      assert.deepEqual(raft.slabMeta.childHoleIds, [hole.nativeId]);
      assert.equal(hole.slabHoleMeta.hostSlabNativeId, raft.nativeId);
      assert.equal(raft.slabMeta.raftEdgeIds.length, 4);
      for (const edge of edges) {
        assert.equal(edge.layerId, 1);
        assert.equal(edge.raftEdgeMeta?.hostRaftNativeId, raft.nativeId);
        assert.ok(raft.slabMeta.raftEdgeIds.includes(edge.nativeId));
      }

      const ab = new ArrayBuffer(bytes.byteLength);
      new Uint8Array(ab).set(bytes);
      const parsed = parseIde10(ab, `raft.${label === "v10" ? "ide10" : "ide11"}`);
      assert.equal(parsed.coverage.holeRecords, 1);
      assert.equal(parsed.elements.filter((e) => e.primitiveType === 45).length, 4);
      assert.equal(parsed.elements.filter((e) => e.primitiveType === 7).length, 1);
    }

    // O4 v10 <-> v11 radye eşitliği!
    const eq = verifyCrossVersionEquivalence(r10.bytes, r11.bytes);
    assert.equal(eq.ok, true, JSON.stringify(eq.mismatches));
    assert.equal(eq.elementCount, 6);
  });

  it("48. Faz 5 Sürekli Temel (TK01, 1388 B), Tekil Temel (T01, 739 B, >=211001, r2=[S04]) ve Bağ Kirişi (BK01, 2067 B) v11 tam derlenir", async () => {
    const { buildContinuousFooting12Record } = await import("./writers/continuous-footing-12-writer");
    const { buildPadFooting28Record } = await import("./writers/pad-footing-28-writer");
    const { buildTieBeam15Record } = await import("./writers/tie-beam-15-writer");

    const doc = createP0CustomEmptyDocument();
    const floorId = doc.graph.floors[0]!.id;
    const matId = doc.graph.materials[0]!.id;

    // Sahip kolon S04 (0, 4.5), 40x40 cm
    doc.graph.columns = [
      {
        id: "col-s04",
        nativeId: null,
        kind: "column",
        name: "S04",
        floorId,
        materialId: matId,
        layer: "Kolon",
        sectionKind: "rect",
        position: { x: 0, y: 4.5 },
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
      },
    ];
    doc.graph.foundations = [
      {
        id: "fnd-tk01",
        nativeId: null,
        kind: "foundation",
        foundationKind: "continuous",
        name: "TK01",
        floorId,
        materialId: matId,
        layer: "S. Temel",
        start: { x: 0, y: 0 },
        end: { x: 4.5, y: 0 },
        widthM: 0.6,
        heightM: 0.65,
        eccentricityM: 0,
        ampatmanLeftM: 0.2,
        ampatmanRightM: 0.2,
        rebarLockDS: { mode: "auto" },
        dwgProvenance: null,
      },
      {
        id: "fnd-t01",
        nativeId: null,
        kind: "foundation",
        foundationKind: "isolated",
        name: "T01",
        floorId,
        materialId: matId,
        layer: "Tekil Temel",
        columnId: "col-s04",
        position: { x: 0, y: 4.5 },
        lxM: 1.6,
        lyM: 1.4,
        heightM: 0.5,
        rotationRad: 0,
        rebarLockDS: { mode: "auto" },
        dwgProvenance: null,
      },
      {
        id: "fnd-bk01",
        nativeId: null,
        kind: "foundation",
        foundationKind: "tieBeam",
        name: "BK01",
        floorId,
        materialId: matId,
        layer: "Bağ Kirişi",
        start: { x: 0, y: 4.5 },
        end: { x: 4.5, y: 4.5 },
        bM: 0.35,
        hM: 0.55,
        topOffsetM: 0,
        rebarLockDS: { mode: "auto" },
        dwgProvenance: null,
      },
    ];

    // Kesin kayıt uzunlukları kontrolü: TK01=1388 B, T01=739 B, BK01=2067 B!
    const ir = buildSemanticExportIR(doc);
    const r11 = compileDocumentToIde11(doc, { fixedTimestamp: FIXED_TIMESTAMP });
    assert.equal(r11.ok, true, JSON.stringify(r11.diagnostics));
    assert.ok(r11.bytes);
    assert.equal(r11.coverageReport.continuousFootingsCompiled, 1);
    assert.equal(r11.coverageReport.padFootingsCompiled, 1);
    assert.equal(r11.coverageReport.tieBeamsCompiled, 1);

    const tkSym = r11.symbolTable.elementsById.get("fnd-tk01")!;
    const tSym = r11.symbolTable.elementsById.get("fnd-t01")!;
    const bkSym = r11.symbolTable.elementsById.get("fnd-bk01")!;
    const s04Sym = r11.symbolTable.elementsById.get("col-s04")!;
    assert.equal(
      buildContinuousFooting12Record(doc.graph.foundations[0]! as Extract<typeof doc.graph.foundations[0], { foundationKind: "continuous" }>, tkSym, true, 211280, FIXED_TIMESTAMP).byteLength,
      1388,
    );
    assert.equal(
      buildPadFooting28Record(doc.graph.foundations[1]! as Extract<typeof doc.graph.foundations[1], { foundationKind: "isolated" }>, tSym, s04Sym.nativeId, true, 211280, FIXED_TIMESTAMP, { hostColumnBM: 0.4, hostColumnHM: 0.4, edgeHeightM: 0.35, colFaceHeightM: 0.5 }).byteLength,
      739,
    );
    assert.equal(
      buildTieBeam15Record(doc.graph.foundations[2]! as Extract<typeof doc.graph.foundations[2], { foundationKind: "tieBeam" }>, bkSym, true, 211280, FIXED_TIMESTAMP).byteLength,
      2067,
    );

    const v11 = verifyCompiledIdeBytes(r11.bytes, {
      expectedFormat: "ide11",
      expectedIr: ir,
      expectedSymbolTable: r11.symbolTable,
    });
    assert.equal(v11.ok, true, JSON.stringify(v11.issues));
    assert.equal(v11.elements.length, 4); // S04 + TK01 + T01 + BK01

    const tk = v11.elements.find((e) => e.name === "TK01");
    const t01 = v11.elements.find((e) => e.name === "T01");
    const bk = v11.elements.find((e) => e.name === "BK01");
    assert.ok(tk?.continuousFootingMeta && t01?.padFootingMeta && bk?.tieBeamMeta);

    assert.equal(tk.primitiveType, 12);
    assert.equal(tk.layerId, 1);
    assert.ok(Math.abs(tk.width - 0.6) < 1e-6);
    assert.ok(Math.abs(tk.lateralOffset - 0.3) < 1e-6);
    assert.ok(Math.abs(tk.continuousFootingMeta.heightM - 0.65) < 1e-6);
    assert.ok(Math.abs(tk.continuousFootingMeta.stemWidthM - 0.6) < 1e-6);
    assert.deepEqual(tk.continuousFootingMeta.cantileversAndSteps6x.map((v) => Number(v.toFixed(2))), [0.2, 0.2, 0.2, 0.2, 0.2, 0.2]);

    assert.equal(t01.primitiveType, 28);
    assert.equal(t01.layerId, 66);
    assert.equal(t01.points.length, 4);
    assert.equal(t01.padFootingMeta.hostColumnNativeId, s04Sym.nativeId);
    assert.ok(Math.abs(t01.padFootingMeta.cantileverX - 0.6) < 1e-6);
    assert.ok(Math.abs(t01.padFootingMeta.cantileverY - 0.5) < 1e-6);
    assert.ok(Math.abs(t01.padFootingMeta.lxM - 1.6) < 1e-6);
    assert.ok(Math.abs(t01.padFootingMeta.lyM - 1.4) < 1e-6);
    assert.ok(Math.abs(t01.padFootingMeta.colFaceHeightM - 0.5) < 1e-6);

    assert.equal(bk.primitiveType, 15);
    assert.equal(bk.layerId, 103);
    assert.ok(Math.abs(bk.width - 0.35) < 1e-6);
    assert.ok(Math.abs(bk.tieBeamMeta.heightM - 0.55) < 1e-6);
  });

  it("49. Negatif Çürütme: Tekil Temel (prim=28) hostColumnNativeId (r2Ids[0]) bozulup CRC mühürlendiğinde SYMBOL_MISMATCH ile REDDEDİLİR", () => {
    const doc = createP0CustomEmptyDocument();
    const floorId = doc.graph.floors[0]!.id;
    const matId = doc.graph.materials[0]!.id;
    doc.graph.columns = [
      {
        id: "col-s04",
        nativeId: null,
        kind: "column",
        name: "S04",
        floorId,
        materialId: matId,
        layer: "Kolon",
        sectionKind: "rect",
        position: { x: 0, y: 4.5 },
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
      },
    ];
    doc.graph.foundations = [
      {
        id: "fnd-t01",
        nativeId: null,
        kind: "foundation",
        foundationKind: "isolated",
        name: "T01",
        floorId,
        materialId: matId,
        layer: "Tekil Temel",
        columnId: "col-s04",
        position: { x: 0, y: 4.5 },
        lxM: 1.6,
        lyM: 1.4,
        heightM: 0.5,
        rotationRad: 0,
        rebarLockDS: { mode: "auto" },
        dwgProvenance: null,
      },
    ];

    const r11 = compileDocumentToIde11(doc, { fixedTimestamp: FIXED_TIMESTAMP });
    assert.ok(r11.ok && r11.bytes);
    const s04Sym = r11.symbolTable.elementsById.get("col-s04")!;
    const tampered = new Uint8Array(r11.bytes);
    const dv = new DataView(tampered.buffer);

    // prim=28, ptCount=4, layer@+92=66, r2Len@+128=1, r2[0]@+132=s04Sym.nativeId
    let padOff = -1;
    for (let i = 100_000; i + 140 < tampered.length; i++) {
      if (
        dv.getUint32(i, true) === 28 &&
        dv.getUint32(i + 4, true) === 4 &&
        dv.getUint32(i + 92, true) === 66 &&
        dv.getUint32(i + 128, true) === 1 &&
        dv.getUint32(i + 132, true) === s04Sym.nativeId
      ) {
        padOff = i;
        break;
      }
    }
    assert.ok(padOff > 100_000, "Tekil temel prim=28 kaydı bulunmalı");
    dv.setUint32(padOff + 132, s04Sym.nativeId + 999, true);

    const carrier = validateIdeCarrier(r11.bytes);
    sealIdeCarrierHeader(tampered, {
      formatVersion: carrier.formatVersion,
      encodedFlag: carrier.encodedFlag,
    });

    const rep = verifyCompiledIdeBytes(tampered, { expectedFormat: "ide11" });
    assert.equal(rep.ok, false);
    assert.ok(
      rep.issues.some((x) => x.code === "SYMBOL_MISMATCH" && x.message.includes("Tekil temel")),
      `Tekil temel kırık kolon bağı SYMBOL_MISMATCH üretmedi: ${JSON.stringify(rep.issues)}`,
    );
  });

  it("50. Faz 5 Tip-40 Merdiven (M01 15 cm THICK, 2323=0 & 2323=1, 12 kenar mesnet, 90° dönüş, 6×472 B hesap aksı & cid=2298) v11 doğrulanır", async () => {
    const { buildStair40Record } = await import("./writers/stair-40-writer");
    const doc = createP0CustomEmptyDocument();
    const floorId = doc.graph.floors[0]!.id;
    const matId = doc.graph.materials[0]!.id;
    const TF = 9.80665;

    doc.graph.stairs = [
      {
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
        origin: { x: 5.0, y: 2.0 },
        rotationRad: Math.PI / 2, // 90°
        slabThicknessM: 0.15,
        mainBarDiaMm: 14,
        smartConnect2323: false, // 2323 = 0 (büro standardı)
        analysisMode: "withStructure",
        areas: [
          {
            id: "area-1",
            name: "KOL1",
            role: "flight",
            deadFinishLoadKnM2: knownFact(0.15 * TF, "user", "accepted"),
            liveLoadKnM2: knownFact(0.35 * TF, "user", "accepted"),
            riserCount: 9,
            riseM: 0.17,
            treadM: 0.28,
          },
        ],
        edgeSupports: [
          { edgeIndex: 0, condition: "free", connectedElementId: null },
        ],
        designAxisIds: ["sax-1", "sax-2", "sax-3", "sax-4", "sax-5", "sax-6"],
        rebarLockDS: { mode: "auto" },
        dwgProvenance: null,
      },
      {
        id: "stair-m02",
        nativeId: null,
        kind: "stair",
        name: "M02",
        floorId,
        materialId: matId,
        layer: "Merdiven",
        creationMode: "stmTemplate",
        stmTemplateName: "U_STAIR_DEFAULT",
        routePolygonM: null,
        origin: { x: 10.0, y: 2.0 },
        rotationRad: 0,
        slabThicknessM: 0.15,
        mainBarDiaMm: 14,
        smartConnect2323: true, // 2323 = 1
        analysisMode: "independent",
        areas: [],
        edgeSupports: [],
        designAxisIds: [],
        rebarLockDS: { mode: "auto" },
        dwgProvenance: null,
      },
    ];

    // M01'e 6 adet hesap aksı bağla; Aks 4 (indeks 3) cantilever -> cid=2298=1!
    doc.graph.designAxes = [0, 1, 2, 3, 4, 5].map((idx) => ({
      id: `sax-${idx + 1}`,
      nativeId: null,
      kind: "designAxis" as const,
      ownerKind: "stair" as const,
      hostId: "stair-m01",
      floorId,
      name: `MA${idx + 1}`,
      direction: idx % 2 === 0 ? ("x" as const) : ("y" as const),
      axisIndex: idx,
      pointsM: [
        { x: 0.2 + idx * 0.2, y: 0 },
        { x: 0.2 + idx * 0.2, y: 2.4 },
      ],
      rebarMode: idx === 3 ? ("cantilever" as const) : ("topAndBottom" as const),
      dwgProvenance: null,
    }));

    const ir = buildSemanticExportIR(doc);
    const r11 = compileDocumentToIde11(doc, { fixedTimestamp: FIXED_TIMESTAMP });
    assert.equal(r11.ok, true, JSON.stringify(r11.diagnostics));
    assert.ok(r11.bytes);
    assert.equal(r11.coverageReport.stairsCompiled, 2);

    // Kesin kayıt boyutları: 0 akslı M02 === 6919 B, 6 akslı M01 === 6919 + 6*472 = 9751 B!
    const m01Sym = r11.symbolTable.elementsById.get("stair-m01")!;
    const m02Sym = r11.symbolTable.elementsById.get("stair-m02")!;
    const rawM02 = buildStair40Record(doc.graph.stairs[1]!, m02Sym, true, 211280, FIXED_TIMESTAMP);
    const rawM01 = buildStair40Record(doc.graph.stairs[0]!, m01Sym, true, 211280, FIXED_TIMESTAMP, {
      designAxes: doc.graph.designAxes,
    });
    assert.equal(rawM02.byteLength, 6919);
    assert.equal(rawM02[rawM02.byteLength - 1], 1); // cid=2323 @recordEnd-1 = 1
    assert.equal(rawM01.byteLength, 6919 + 6 * 472);
    assert.equal(rawM01[rawM01.byteLength - 1], 0); // cid=2323 @recordEnd-1 = 0

    const v11 = verifyCompiledIdeBytes(r11.bytes, {
      expectedFormat: "ide11",
      expectedIr: ir,
      expectedSymbolTable: r11.symbolTable,
    });
    assert.equal(v11.ok, true, JSON.stringify(v11.issues));
    assert.equal(v11.elements.length, 2);

    const m01 = v11.elements.find((e) => e.name === "M01");
    const m02 = v11.elements.find((e) => e.name === "M02");
    assert.ok(m01?.stairMeta && m02?.stairMeta);

    assert.equal(m01.primitiveType, 40);
    assert.equal(m01.layerId, 1);
    assert.ok(Math.abs(m01.points[0]!.x - 5.0) < 1e-6);
    assert.ok(Math.abs(m01.points[0]!.y - 2.0) < 1e-6);
    assert.ok(Math.abs(m01.stairMeta.thicknessM - 0.15) < 1e-6);
    assert.ok(Math.abs(m01.stairMeta.rotationDeg - 90.0) < 1e-5);
    assert.equal(m01.stairMeta.smartConnect2323, false);
    assert.equal(m01.stairMeta.supportModes12.length, 12);
    assert.equal(m01.stairMeta.supportModes12[0], 1); // edgeIndex=0 free -> 1
    assert.equal(m01.stairMeta.supportModes12[1], 0); // withStructure -> 0
    assert.ok(m01.stairMeta.supportDistances12.every((d) => Math.abs(d - 0.25) < 1e-6));
    assert.equal(m01.stairMeta.axisCount, 6);
    assert.deepEqual(m01.stairMeta.axisOwnAreaFlags2298, [0, 0, 0, 1, 0, 0]);

    assert.equal(m02.stairMeta.smartConnect2323, true);
    assert.equal(m02.stairMeta.axisCount, 0);
    assert.ok(m02.stairMeta.supportModes12.every((m) => m === 1)); // independent -> 1
  });

  it("51. Faz 5/9 Dürüst .ide10 (201091) Kapıları: Sürekli & Merdiven v10'da derlenir; korpussuz Tekil (<211001) & Bağ Kirişi BLOKLANIR ve encoded=false throw eder", async () => {
    const { buildContinuousFooting12Record } = await import("./writers/continuous-footing-12-writer");
    const { buildPadFooting28Record } = await import("./writers/pad-footing-28-writer");
    const { buildTieBeam15Record } = await import("./writers/tie-beam-15-writer");
    const { buildStair40Record } = await import("./writers/stair-40-writer");

    const doc = createP0CustomEmptyDocument();
    const floorId = doc.graph.floors[0]!.id;
    const matId = doc.graph.materials[0]!.id;

    doc.graph.columns = [
      {
        id: "col-s04",
        nativeId: null,
        kind: "column",
        name: "S04",
        floorId,
        materialId: matId,
        layer: "Kolon",
        sectionKind: "rect",
        position: { x: 0, y: 4.5 },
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
      },
    ];
    const contFnd = {
      id: "fnd-tk01",
      nativeId: null,
      kind: "foundation" as const,
      foundationKind: "continuous" as const,
      name: "TK01",
      floorId,
      materialId: matId,
      layer: "S. Temel",
      start: { x: 0, y: 0 },
      end: { x: 4.5, y: 0 },
      widthM: 0.6,
      heightM: 0.65,
      eccentricityM: 0,
      ampatmanLeftM: 0.2,
      ampatmanRightM: 0.2,
      rebarLockDS: { mode: "auto" as const },
      dwgProvenance: null,
    };
    const padFnd = {
      id: "fnd-t01",
      nativeId: null,
      kind: "foundation" as const,
      foundationKind: "isolated" as const,
      name: "T01",
      floorId,
      materialId: matId,
      layer: "Tekil Temel",
      columnId: "col-s04",
      position: { x: 0, y: 4.5 },
      lxM: 1.6,
      lyM: 1.4,
      heightM: 0.5,
      rotationRad: 0,
      rebarLockDS: { mode: "auto" as const },
      dwgProvenance: null,
    };
    const tieFnd = {
      id: "fnd-bk01",
      nativeId: null,
      kind: "foundation" as const,
      foundationKind: "tieBeam" as const,
      name: "BK01",
      floorId,
      materialId: matId,
      layer: "Bağ Kirişi",
      start: { x: 0, y: 4.5 },
      end: { x: 4.5, y: 4.5 },
      bM: 0.35,
      hM: 0.55,
      topOffsetM: 0,
      rebarLockDS: { mode: "auto" as const },
      dwgProvenance: null,
    };
    const stairEnt = {
      id: "stair-m01",
      nativeId: null,
      kind: "stair" as const,
      name: "M01",
      floorId,
      materialId: matId,
      layer: "Merdiven",
      creationMode: "stmTemplate" as const,
      stmTemplateName: "U_STAIR_DEFAULT",
      routePolygonM: null,
      origin: { x: 2, y: 2 },
      rotationRad: 0,
      slabThicknessM: 0.15,
      mainBarDiaMm: 14,
      smartConnect2323: false,
      analysisMode: "withStructure" as const,
      areas: [],
      edgeSupports: [],
      designAxisIds: [],
      rebarLockDS: { mode: "auto" as const },
      dwgProvenance: null,
    };
    doc.graph.foundations = [contFnd, padFnd, tieFnd];
    doc.graph.stairs = [stairEnt];

    // 1. strictLossless=true -> korpussuz Tekil Temel & Bağ Kirişi 2 açık hata koduyla BLOK!
    // (Sürekli Temel prim=12 ve Merdiven prim=40 artık Faz 9'da kanıtlı olduğundan bloklanmaz!)
    const r10Blocked = compileDocumentToIde10(doc, { strictLossless: true, fixedTimestamp: FIXED_TIMESTAMP });
    assert.equal(r10Blocked.ok, false);
    assert.equal(r10Blocked.bytes, null);
    for (const code of [
      "UNVERIFIED_V10_PAD_FOOTING",
      "UNVERIFIED_V10_TIE_BEAM",
    ]) {
      assert.ok(
        r10Blocked.diagnostics.some((d) => d.code === code && d.severity === "error"),
        `Beklenen .ide10 kapı kodu yok: ${code}`,
      );
    }

    // 2. strictLossless=false -> uyarı üretir, v11 pad/tie baytlarını ASLA v10'a kopyalamaz!
    // S04 + TK01 (prim=12) + M01 (prim=40) = 3 kanıtlı v10 elemanı temiz derlenir.
    const r10Warned = compileDocumentToIde10(doc, { strictLossless: false, fixedTimestamp: FIXED_TIMESTAMP });
    assert.equal(r10Warned.ok, true, JSON.stringify(r10Warned.diagnostics));
    assert.ok(r10Warned.bytes);
    assert.equal(r10Warned.coverageReport.continuousFootingsCompiled, 1);
    assert.equal(r10Warned.coverageReport.padFootingsCompiled, 0);
    assert.equal(r10Warned.coverageReport.tieBeamsCompiled, 0);
    assert.equal(r10Warned.coverageReport.stairsCompiled, 1);
    const v10 = verifyCompiledIdeBytes(r10Warned.bytes, {
      expectedFormat: "ide10",
      expectedIr: buildSemanticExportIR(doc),
    });
    assert.equal(v10.ok, true, JSON.stringify(v10.issues));
    assert.equal(v10.elements.length, 3); // S04 + TK01 + M01!

    // 3. Doğrudan writer negatif çağrıları: pad/tie encoded=false & pad <211001 kesin throw; cont/stair v10 çalışır!
    const dummySym = (primitiveType: number, layerId: number) => ({
      elementId: "dummy",
      kind: "stair" as const,
      name: "X",
      floorId,
      floorOrdinal: 0,
      nativeId: 500099,
      primitiveType,
      layerSymbolKey: "layer:Standart",
      layerId,
      lineTypeSymbolKey: "linetype:CONTINUOUS",
    });
    assert.ok(
      buildContinuousFooting12Record(contFnd, dummySym(12, 1), false, 201091, FIXED_TIMESTAMP).byteLength > 5500,
    );
    assert.throws(
      () => buildPadFooting28Record(padFnd, dummySym(28, 66), 500001, false, 201091, FIXED_TIMESTAMP),
      /UNVERIFIED_V10_PAD_FOOTING/,
    );
    assert.throws(
      () => buildPadFooting28Record(padFnd, dummySym(28, 66), 500001, true, 211000, FIXED_TIMESTAMP),
      /UNVERIFIED_V10_PAD_FOOTING/,
    );
    assert.throws(
      () => buildTieBeam15Record(tieFnd, dummySym(15, 103), false, 201091, FIXED_TIMESTAMP),
      /UNVERIFIED_V10_TIE_BEAM/,
    );
    assert.ok(
      buildStair40Record(stairEnt, dummySym(40, 1), false, 201091, FIXED_TIMESTAMP).byteLength > 300_000,
    );
  });

  it("52. Faz 5 Gömülü Şablonlar (7 v11 + 2 v10): 0 PII / 0 C25 TEST / 0 dolu F9 / 0 dangling ID ve v10 Axis2 @2371 (relNameEnd+2375) sözleşmesi", async () => {
    const {
      loadV11FoundationStairTemplate,
      V11_FOUNDATION_STAIR_TEMPLATE_SIZES,
    } = await import("./templates/v11-foundation-stair-templates");
    const {
      loadV10FoundationTemplate,
      V10_FOUNDATION_TEMPLATE_SIZES,
      V10_RAFT_7_OFFSETS,
    } = await import("./templates/v10-foundation-templates");
    const { countNonEmptyF9ResultStreams, scanBackboneForbiddenLeaks } = await import("./backbone-loader");

    // Kritik sözleşme: v10 radye 4865 B afterColor ve Axis2 @2371 (relNameEnd+2375), ASLA @1355 değil!
    assert.equal(V11_FOUNDATION_STAIR_TEMPLATE_SIZES.raft7Tail, 2838);
    assert.equal(V10_FOUNDATION_TEMPLATE_SIZES.raft7Tail, 4865);
    assert.equal(V10_RAFT_7_OFFSETS.axis1Start, 740);
    assert.equal(V10_RAFT_7_OFFSETS.axis2Start, 2371);
    assert.notEqual(V10_RAFT_7_OFFSETS.axis2Start, 1355);

    const templates = [
      ["v11.raftEdge45Tail", loadV11FoundationStairTemplate("raftEdge45Tail")] as const,
      ["v11.raft7Tail", loadV11FoundationStairTemplate("raft7Tail")] as const,
      ["v11.continuousFooting12Tail", loadV11FoundationStairTemplate("continuousFooting12Tail")] as const,
      ["v11.padFooting28Tail", loadV11FoundationStairTemplate("padFooting28Tail")] as const,
      ["v11.tieBeam15Tail", loadV11FoundationStairTemplate("tieBeam15Tail")] as const,
      ["v11.stair40Tail", loadV11FoundationStairTemplate("stair40Tail")] as const,
      ["v11.stairAxis472", loadV11FoundationStairTemplate("stairAxis472")] as const,
      ["v10.raftEdge45Tail", loadV10FoundationTemplate("raftEdge45Tail")] as const,
      ["v10.raft7Tail", loadV10FoundationTemplate("raft7Tail")] as const,
    ];

    for (const [name, raw] of templates) {
      const padded = new Uint8Array(88 + raw.byteLength);
      padded.set(raw, 88);
      const leaks = scanBackboneForbiddenLeaks(padded);
      assert.equal(leaks.length, 0, `${name} PII/C25 TEST sızıntısı: ${JSON.stringify(leaks)}`);
      assert.equal(countNonEmptyF9ResultStreams(padded), 0, `${name} dolu F9 akışı 0 olmalı`);

      if (name.startsWith("v10.")) {
        const dv = new DataView(raw.buffer, raw.byteOffset, raw.byteLength);
        for (let i = 0; i <= raw.byteLength - 4; i++) {
          const val = dv.getUint32(i, true);
          assert.equal(
            val >= 0x005f0000 && val <= 0x0060ffff,
            false,
            `${name} @${i} dangling a_blok ID: 0x${val.toString(16)}`,
          );
        }
      }
    }
  });
});
