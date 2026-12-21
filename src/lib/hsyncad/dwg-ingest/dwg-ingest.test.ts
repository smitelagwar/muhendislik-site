import assert from "node:assert/strict";
import test from "node:test";

import {
  CommandBus,
  EXACT_TF_TO_KN,
  computeDocumentHashes,
  type BeamEntityV2,
  type ColumnEntityV2,
  type ShearWallEntityV2,
} from "../document-v2";
import {
  buildSemanticExportIR,
  compileDocumentToIde10,
  compileDocumentToIde11,
  verifyCompiledIdeBytes,
} from "../authoring";
import {
  DEFAULT_EXTERIOR_WALL_HEIGHT_M,
  DEFAULT_EXTERIOR_WALL_UNIT_WEIGHT_TF_M2,
  buildDraftDocumentFromDxf,
  extractStructuralCandidatesFromDxf,
  mergeArchitecturalRevision,
  parseDxfLite,
  type DwgSiteDataLayer3,
} from "./index";

// ---------------------------------------------------------------------------
// Gerçekçi Çok Açıklıklı Mimari ASCII DXF Fikstür Üreticisi
// ---------------------------------------------------------------------------

interface SyntheticDxfOptions {
  /** $INSUNITS kodu: 0=birimsiz, 1=inç, 4=mm, 5=cm, 6=m */
  insunits?: number | null;
  /** Koordinat ölçek çarpanı (örn. m=1, cm=100, mm=1000) */
  unitMultiplier?: number;
  /** Aks çizgilerine ±1.5 cm içinde deterministik gürültü ekle */
  axisNoiseM?: number;
  /** C aksının X koordinatı (varsayılan 10.0 m; revizyon B'de kaydırma testi için) */
  axisCX?: number;
  /** B2 kolonunun boyutu (varsayılan 0.40x0.40 m) */
  colB2SizeM?: { b: number; h: number };
  /** A1 kolonunun boyutu (varsayılan 0.40x0.40 m) */
  colA1SizeM?: { b: number; h: number };
  /** N3 testi: A1-B1 (y=0, x=0..5) kirişini saplama noktasında ikiye böl + 2. parçayı ters çiz */
  splitAndReverseBottomLeftBeam?: boolean;
  /** Perde kapı/pencere boşlukları eklensin mi? */
  includeWallOpenings?: boolean;
  /** Merdiven eklensin mi? */
  includeStair?: boolean;
  /** Tip-13 şaft boşluğu eklensin mi? */
  includeShaftOpening?: boolean;
  /** Daire ve L-poligon kolonlar eklensin mi? */
  includeSpecialColumns?: boolean;
  /** Ekstra bir iç kolon (B revizyonunda mimar eklemesi testi için) */
  extraColumnAt?: { x: number; y: number; b: number; h: number; handle: string };
}

function buildDxfPairs(pairs: ReadonlyArray<readonly [number, string | number]>): string {
  const lines: string[] = [];
  for (const [code, value] of pairs) {
    lines.push(String(code));
    lines.push(String(value));
  }
  return `${lines.join("\n")}\n`;
}

function rectVertices(cx: number, cy: number, w: number, h: number): Array<{ x: number; y: number }> {
  const hw = w / 2;
  const hh = h / 2;
  return [
    { x: cx - hw, y: cy - hh },
    { x: cx + hw, y: cy - hh },
    { x: cx + hw, y: cy + hh },
    { x: cx - hw, y: cy + hh },
  ];
}

function createArchitecturalDxfFixture(opts: SyntheticDxfOptions = {}): string {
  const insunits = opts.insunits === undefined ? 5 : opts.insunits; // varsayılan cm
  const k = opts.unitMultiplier ?? (insunits === 4 ? 1000 : insunits === 6 ? 1 : insunits === 1 ? 1 / 0.0254 : 100);
  const sc = (meters: number): number => Number((meters * k).toFixed(6));

  const axisNoise = opts.axisNoiseM ?? 0.012; // ±1.2 cm (< 1.5 cm tolerans)
  const xA = 0;
  const xB = 5.0;
  const xC = opts.axisCX ?? 10.0;
  const y1 = 0;
  const y2 = 4.0;
  const y3 = 8.0;

  const pairs: Array<[number, string | number]> = [];
  const push = (code: number, value: string | number): void => {
    pairs.push([code, value]);
  };

  // HEADER
  push(0, "SECTION");
  push(2, "HEADER");
  push(9, "$ACADVER");
  push(1, "AC1027");
  push(9, "$MEASUREMENT");
  push(70, insunits === 1 ? 0 : 1);
  if (insunits !== null) {
    push(9, "$INSUNITS");
    push(70, insunits);
  }
  push(0, "ENDSEC");

  // TABLES -> LAYER
  push(0, "SECTION");
  push(2, "TABLES");
  push(0, "TABLE");
  push(2, "LAYER");
  const layerNames = [
    "AKS",
    "KOLON",
    "PERDE",
    "KAPI",
    "PENCERE",
    "KIRIS",
    "DIS_DUVAR",
    "SAFT",
    "MERDIVEN",
  ];
  for (let i = 0; i < layerNames.length; i++) {
    push(0, "LAYER");
    push(2, layerNames[i]!);
    push(70, 0);
    push(62, i + 1);
  }
  push(0, "ENDTAB");
  push(0, "ENDSEC");

  // ENTITIES
  push(0, "SECTION");
  push(2, "ENTITIES");

  let autoHandle = 100;
  const nextHandle = (custom?: string): string => {
    if (custom) return custom;
    autoHandle += 1;
    return `H${autoHandle.toString(16).toUpperCase()}`;
  };

  const addLine = (
    layer: string,
    x1m: number,
    y1m: number,
    x2m: number,
    y2m: number,
    handle?: string,
  ): void => {
    push(0, "LINE");
    push(5, nextHandle(handle));
    push(8, layer);
    push(10, sc(x1m));
    push(20, sc(y1m));
    push(11, sc(x2m));
    push(21, sc(y2m));
  };

  const addClosedPoly = (
    layer: string,
    ptsM: ReadonlyArray<{ x: number; y: number }>,
    handle?: string,
  ): void => {
    push(0, "LWPOLYLINE");
    push(5, nextHandle(handle));
    push(8, layer);
    push(90, ptsM.length);
    push(70, 1);
    for (const pt of ptsM) {
      push(10, sc(pt.x));
      push(20, sc(pt.y));
    }
  };

  const addCircle = (layer: string, cxm: number, cym: number, rm: number, handle?: string): void => {
    push(0, "CIRCLE");
    push(5, nextHandle(handle));
    push(8, layer);
    push(10, sc(cxm));
    push(20, sc(cym));
    push(40, sc(rm));
  };

  const addText = (layer: string, xm: number, ym: number, text: string, handle?: string): void => {
    push(0, "TEXT");
    push(5, nextHandle(handle));
    push(8, layer);
    push(10, sc(xm));
    push(20, sc(ym));
    push(40, sc(0.25));
    push(1, text);
  };

  // 1) Akslar: Her aks için ±axisNoise gürültülü 3 parça çizgi (medyan tam gerçek eksen verir!)
  const verticalAxes: Array<{ label: string; x: number }> = [
    { label: "A", x: xA },
    { label: "B", x: xB },
    { label: "C", x: xC },
  ];
  for (const ax of verticalAxes) {
    addLine("AKS", ax.x - axisNoise, -1.0, ax.x - axisNoise, y2);
    addLine("AKS", ax.x, -1.0, ax.x, y3 + 1.0);
    addLine("AKS", ax.x + axisNoise, y2, ax.x + axisNoise, y3 + 1.0);
    addCircle("AKS", ax.x, y3 + 1.45, 0.35);
    addText("AKS", ax.x, y3 + 1.45, ax.label);
  }

  const horizontalAxes: Array<{ label: string; y: number }> = [
    { label: "1", y: y1 },
    { label: "2", y: y2 },
    { label: "3", y: y3 },
  ];
  for (const ax of horizontalAxes) {
    addLine("AKS", -1.0, ax.y - axisNoise, xB, ax.y - axisNoise);
    addLine("AKS", -1.0, ax.y, xC + 1.0, ax.y);
    addLine("AKS", xB, ax.y + axisNoise, xC + 1.0, ax.y + axisNoise);
    addCircle("AKS", -1.45, ax.y, 0.35);
    addText("AKS", -1.45, ax.y, ax.label);
  }

  // 2) Kolonlar (dikdörtgen + opsiyonel dairesel + L-poligon)
  const colA1 = opts.colA1SizeM ?? { b: 0.4, h: 0.4 };
  const colB2 = opts.colB2SizeM ?? { b: 0.4, h: 0.4 };

  // A1 (köşe dikdörtgen, +0.05m X kaçıklı)
  addClosedPoly("KOLON", rectVertices(xA + 0.05, y1 + 0.05, colA1.b, colA1.h), "COL_A1");
  // B1 (dikdörtgen 0.40x0.50)
  addClosedPoly("KOLON", rectVertices(xB, y1, 0.4, 0.5), "COL_B1");
  // C1 (dikdörtgen 0.40x0.40)
  addClosedPoly("KOLON", rectVertices(xC, y1, 0.4, 0.4), "COL_C1");
  // A2 (dikdörtgen 0.40x0.40)
  addClosedPoly("KOLON", rectVertices(xA, y2, 0.4, 0.4), "COL_A2");
  // B2 (merkez kolon)
  if (opts.includeSpecialColumns) {
    // B2 dairesel kolon Ø0.50m
    addCircle("KOLON", xB, y2, 0.25, "COL_B2_CIRC");
  } else {
    addClosedPoly("KOLON", rectVertices(xB, y2, colB2.b, colB2.h), "COL_B2");
  }
  // C2 (dikdörtgen 0.40x0.40)
  addClosedPoly("KOLON", rectVertices(xC, y2, 0.4, 0.4), "COL_C2");
  // A3 (L-poligon kolon veya dikdörtgen)
  if (opts.includeSpecialColumns) {
    const lPts = [
      { x: xA - 0.15, y: y3 - 0.15 },
      { x: xA + 0.45, y: y3 - 0.15 },
      { x: xA + 0.45, y: y3 + 0.15 },
      { x: xA + 0.15, y: y3 + 0.15 },
      { x: xA + 0.15, y: y3 + 0.45 },
      { x: xA - 0.15, y: y3 + 0.45 },
    ];
    addClosedPoly("KOLON", lPts, "COL_A3_LPOLY");
  } else {
    addClosedPoly("KOLON", rectVertices(xA, y3, 0.4, 0.4), "COL_A3");
  }
  // B3 ve C3: Arasında perde var (xB..xC, y=y3), uçlarda kolon da yer alsın
  addClosedPoly("KOLON", rectVertices(xB, y3, 0.4, 0.4), "COL_B3");
  addClosedPoly("KOLON", rectVertices(xC, y3, 0.4, 0.4), "COL_C3");

  if (opts.extraColumnAt) {
    addClosedPoly(
      "KOLON",
      rectVertices(opts.extraColumnAt.x, opts.extraColumnAt.y, opts.extraColumnAt.b, opts.extraColumnAt.h),
      opts.extraColumnAt.handle,
    );
  }

  // 3) Perde: y=y3 aksında x=xB..xC (lw = 5.0 m, bw = 0.25 m -> lw/bw = 20 >= 4)
  const wallLen = xC - xB;
  addClosedPoly("PERDE", rectVertices((xB + xC) / 2, y3, wallLen, 0.25), "WALL_B3_C3");

  // 4) Perde boşlukları: 1 kapı (v=0) + 1 pencere (v>0)
  if (opts.includeWallOpenings ?? true) {
    // Kapı: x = xB + 0.8 .. xB + 1.7 (width = 0.90m, uOffset = 0.80m)
    addClosedPoly("KAPI", rectVertices(xB + 1.25, y3, 0.9, 0.3), "DOOR_W1");
    // Pencere: x = xB + 2.8 .. xB + 4.0 (width = 1.20m, uOffset = 2.80m)
    addClosedPoly("PENCERE", rectVertices(xB + 3.4, y3, 1.2, 0.3), "WIN_W1");
  }

  // 5) Kirişler: V-B ikincil saplama kirişi (x=2.5m, y1=0 .. y2=4.0m) + N3 bölünmüş/ters kiriş senaryosu
  if (opts.splitAndReverseBottomLeftBeam) {
    // Mimar A1-B1 (0..5, y=0) kirişini saplama noktasında (x=2.5) ikiye böldü ve 2. parçayı ters çizdi!
    addLine("KIRIS", xA, y1, 2.5, y1, "BM_A1_MID");
    addLine("KIRIS", xB, y1, 2.5, y1, "BM_B1_MID_REV");
  } else {
    addLine("KIRIS", xA, y1, xB, y1, "BM_A1_B1");
  }
  // Saplama kirişi (V-B): (2.5, 0) -> (2.5, 4.0) (iki birincil kiriş arasında!)
  addLine("KIRIS", 2.5, y1, 2.5, y2, "BM_SEC_1");

  // Dış duvar çizgileri (DIS_DUVAR) -> dış kirişlere otomatik 10580 duvar yükü
  addLine("DIS_DUVAR", xA, y1, xC, y1);
  addLine("DIS_DUVAR", xA, y1, xA, y3);
  addLine("DIS_DUVAR", xC, y1, xC, y3);
  addLine("DIS_DUVAR", xA, y3, xB, y3);

  // 6) Tip-13 Şaft boşluğu: (xB..xC, y1..y2) döşemesi içinde 1.0x1.0 m boşluk
  if (opts.includeShaftOpening ?? true) {
    addClosedPoly("SAFT", rectVertices(xB + 2.5, y1 + 2.0, 1.0, 1.0), "SHAFT_1");
  }

  // 7) Merdiven: (xB..xC, y2..y3) gözünde 2.8x3.4 m merdiven kovası
  if (opts.includeStair ?? true) {
    addClosedPoly("MERDIVEN", rectVertices(xB + 2.5, y2 + 2.0, 2.8, 3.4), "STAIR_1");
  }

  // Ek olarak POLYLINE/VERTEX + ARC + MTEXT + INSERT parser doğrulama kayıtları
  push(0, "MTEXT");
  push(5, "MT_NOTE");
  push(8, "AKS");
  push(10, sc(1.0));
  push(20, sc(y3 + 2.0));
  push(40, sc(0.2));
  push(1, "{\\fArial;KAT PLANI\\P+0.00}");

  push(0, "ARC");
  push(5, "ARC_TEST");
  push(8, "KAPI");
  push(10, sc(0.5));
  push(20, sc(0.5));
  push(40, sc(0.8));
  push(50, 0);
  push(51, 90);

  push(0, "INSERT");
  push(5, "INS_TEST");
  push(8, "AKS");
  push(2, "AKS_BALON");
  push(10, sc(0));
  push(20, sc(-1.4));
  push(41, 1);
  push(42, 1);
  push(50, 0);

  push(0, "ENDSEC");
  push(0, "EOF");

  return buildDxfPairs(pairs);
}

const SAMPLE_SITE_DATA_LAYER3: DwgSiteDataLayer3 = {
  ss: 0.712,
  s1: 0.198,
  soilClass: "ZC",
  qtKnM2: 245.16625, // 25 tf/m²
  koKnM3: 19613.3, // 2000 tf/m³
  exposureClass: "XC2",
  bks: 3,
  rCoefficientX: 8,
  rCoefficientY: 8,
  dCoefficientX: 3,
  dCoefficientY: 3,
  liveLoadParticipationN: 0.3,
};

// ---------------------------------------------------------------------------
// 1. DXF Lite Parser & $INSUNITS Birim/Ölçek Testleri
// ---------------------------------------------------------------------------

test("dxf-lite-parser: $INSUNITS (mm, cm, m, in, 0-birimsiz + overrideUnit) ve provenance doğruluğu", () => {
  // cm ($INSUNITS=5)
  const dxfCm = createArchitecturalDxfFixture({ insunits: 5, unitMultiplier: 100 });
  const parsedCm = parseDxfLite(dxfCm);
  assert.equal(parsedCm.unitResolution.resolvedUnit, "cm");
  assert.equal(parsedCm.unitResolution.scaleToMeter, 0.01);
  assert.equal(parsedCm.unitResolution.source, "header_insunits");
  assert.equal(parsedCm.unitResolution.unitWarning, null);
  assert.equal(parsedCm.sourceSha256.length, 64);

  // mm ($INSUNITS=4)
  const dxfMm = createArchitecturalDxfFixture({ insunits: 4, unitMultiplier: 1000 });
  const parsedMm = parseDxfLite(dxfMm);
  assert.equal(parsedMm.unitResolution.resolvedUnit, "mm");
  assert.equal(parsedMm.unitResolution.scaleToMeter, 0.001);
  assert.equal(parsedMm.unitResolution.unitWarning, null);

  // m ($INSUNITS=6)
  const dxfM = createArchitecturalDxfFixture({ insunits: 6, unitMultiplier: 1 });
  const parsedM = parseDxfLite(dxfM);
  assert.equal(parsedM.unitResolution.resolvedUnit, "m");
  assert.equal(parsedM.unitResolution.scaleToMeter, 1.0);
  assert.equal(parsedM.unitResolution.unitWarning, null);

  // inç ($INSUNITS=1)
  const dxfIn = createArchitecturalDxfFixture({ insunits: 1, unitMultiplier: 1 / 0.0254 });
  const parsedIn = parseDxfLite(dxfIn);
  assert.equal(parsedIn.unitResolution.resolvedUnit, "in");
  assert.equal(parsedIn.unitResolution.scaleToMeter, 0.0254);

  // $INSUNITS=0 (birimsiz) — cm ölçekli çizim: sessiz geçilmez, açık unitWarning + "cm" önerisi üretir!
  const dxfUnitlessCm = createArchitecturalDxfFixture({ insunits: 0, unitMultiplier: 100 });
  const parsedUnitless = parseDxfLite(dxfUnitlessCm);
  assert.equal(parsedUnitless.unitResolution.source, "heuristic_inference");
  assert.equal(parsedUnitless.unitResolution.resolvedUnit, "cm");
  assert.equal(parsedUnitless.unitResolution.suggestedUnit, "cm");
  assert.ok(parsedUnitless.unitResolution.unitWarning !== null && parsedUnitless.unitResolution.unitWarning.includes("$INSUNITS=0"));

  // overrideUnit verildiğinde kesin dönüştürür ve uyarıyı kapatır
  const parsedOverride = parseDxfLite(dxfUnitlessCm, { overrideUnit: "cm" });
  assert.equal(parsedOverride.unitResolution.source, "override");
  assert.equal(parsedOverride.unitResolution.scaleToMeter, 0.01);
  assert.equal(parsedOverride.unitResolution.unitWarning, null);

  // Tüm varlık türleri (LINE, LWPOLYLINE, CIRCLE, ARC, TEXT, MTEXT, INSERT) ve deterministik provenance
  const kinds = new Set(parsedCm.entities.map((e) => e.provenance.kind));
  for (const expectedKind of ["LINE", "LWPOLYLINE", "CIRCLE", "ARC", "TEXT", "MTEXT", "INSERT"] as const) {
    assert.ok(kinds.has(expectedKind), `${expectedKind} ayrıştırılmalıdır.`);
  }
  const mtext = parsedCm.entities.find((e) => e.provenance.kind === "MTEXT");
  assert.ok(mtext && mtext.kind === "MTEXT");
  assert.ok(mtext.text.includes("KAT PLANI"), "MTEXT biçim kodu temizlenmelidir.");
  assert.ok(parsedCm.entities.every((e) => e.provenance.sourceSha256 === parsedCm.sourceSha256 && e.provenance.handle.length > 0));
});

test("dxf-lite-parser: klasik R12 POLYLINE/VERTEX/SEQEND kapalı kontur ayrıştırması", () => {
  const r12Dxf = buildDxfPairs([
    [0, "SECTION"],
    [2, "HEADER"],
    [9, "$INSUNITS"],
    [70, 6],
    [0, "ENDSEC"],
    [0, "SECTION"],
    [2, "ENTITIES"],
    [0, "POLYLINE"],
    [5, "P100"],
    [8, "KOLON"],
    [70, 1],
    [0, "VERTEX"],
    [10, 0],
    [20, 0],
    [0, "VERTEX"],
    [10, 0.5],
    [20, 0],
    [0, "VERTEX"],
    [10, 0.5],
    [20, 0.4],
    [0, "VERTEX"],
    [10, 0],
    [20, 0.4],
    [0, "SEQEND"],
    [0, "ENDSEC"],
    [0, "EOF"],
  ]);
  const parsed = parseDxfLite(r12Dxf);
  assert.equal(parsed.entities.length, 1);
  const poly = parsed.entities[0]!;
  assert.equal(poly.kind, "POLYLINE");
  assert.equal(poly.provenance.handle, "P100");
  assert.equal(poly.closed, true);
  assert.equal(poly.vertices.length, 4);
});

// ---------------------------------------------------------------------------
// 2. ADR-040..060 Mimari -> Betonarme Aday Çıkarımı & Taslak Belge İnşası
// ---------------------------------------------------------------------------

test("structural-candidate-extractor: medyan aks (±1.5cm), dikdörtgen/daire/L kolon, perde+kapı/pencere, V-V->V-B 25x50 kiriş, 10580 yük, döşeme+Tip-13 şaft, merdiven ve radye", () => {
  const dxf = createArchitecturalDxfFixture({
    insunits: 4, // mm
    unitMultiplier: 1000,
    axisNoiseM: 0.012,
    includeSpecialColumns: true,
    includeWallOpenings: true,
    includeShaftOpening: true,
    includeStair: true,
  });

  const extracted = extractStructuralCandidatesFromDxf(dxf);

  // Medyan aks kontrolü: 3 düşey (A=0, B=5, C=10) + 3 yatay (1=0, 2=4, 3=8)
  const vAxes = extracted.axes.filter((a) => a.orientation === "vertical");
  const hAxes = extracted.axes.filter((a) => a.orientation === "horizontal");
  assert.equal(vAxes.length, 3);
  assert.equal(hAxes.length, 3);
  assert.deepEqual(
    vAxes.map((a) => a.name),
    ["A", "B", "C"],
  );
  assert.deepEqual(
    hAxes.map((a) => a.name),
    ["1", "2", "3"],
  );
  assert.ok(Math.abs(vAxes[0]!.coordinateM - 0) < 1e-4);
  assert.ok(Math.abs(vAxes[1]!.coordinateM - 5.0) < 1e-4);
  assert.ok(Math.abs(vAxes[2]!.coordinateM - 10.0) < 1e-4);
  assert.ok(Math.abs(hAxes[0]!.coordinateM - 0) < 1e-4);
  assert.ok(Math.abs(hAxes[1]!.coordinateM - 4.0) < 1e-4);
  assert.ok(Math.abs(hAxes[2]!.coordinateM - 8.0) < 1e-4);

  // Kolonlar: dikdörtgen + dairesel + L-poligon ve A1 aks snap + kaçıklık
  assert.equal(extracted.columns.length, 9);
  const circleCol = extracted.columns.find((c) => c.sectionKind === "circle");
  assert.ok(circleCol, "Dairesel kolon çıkarılmalıdır.");
  assert.ok(Math.abs((circleCol.diameterM ?? 0) - 0.5) < 1e-3);

  const polyCol = extracted.columns.find((c) => c.sectionKind === "polygon");
  assert.ok(polyCol, "L-poligon kolon çıkarılmalıdır.");
  assert.ok((polyCol.polygonPointsM?.length ?? 0) >= 6);

  const a1Col = extracted.columns.find((c) => c.snappedGridKey === "A-1");
  assert.ok(a1Col, "A1 kolonu A-1 aks kesişimine snap edilmelidir.");
  assert.ok(Math.abs(a1Col.position.x - 0) < 1e-3);
  assert.ok(Math.abs(a1Col.eccentricityXM - 0.05) < 1e-3);
  assert.ok(a1Col.worldLockedFaces !== null);

  // Perde + kapı (v=0) + pencere (v>0)
  assert.equal(extracted.shearWalls.length, 1);
  assert.ok(Math.abs(extracted.shearWalls[0]!.thicknessM - 0.25) < 1e-3);
  assert.ok(Math.abs(extracted.shearWalls[0]!.lengthM - 5.0) < 1e-3);

  const doorOp = extracted.wallOpenings.find((o) => o.boundaryKind === "bottomNotch_v0");
  const winOp = extracted.wallOpenings.find((o) => o.boundaryKind === "interiorHole_vPos");
  assert.ok(doorOp && doorOp.vBottomM === 0, "Perde kapı boşluğu v=0 bottomNotch_v0 olmalıdır.");
  assert.ok(winOp && winOp.vBottomM > 0, "Perde pencere boşluğu v>0 interiorHole_vPos olmalıdır.");

  // Kirişler: V-V birincil + V-B ikincil saplama, 25x50 cm, dış duvar 10580 yükü
  const primaryBeams = extracted.beams.filter((b) => b.role === "primary");
  const secondaryBeams = extracted.beams.filter((b) => b.role === "secondary");
  assert.ok(primaryBeams.length >= 10, `En az 10 birincil V-V kiriş beklenir, bulunan: ${primaryBeams.length}`);
  assert.ok(secondaryBeams.length >= 1, "En az 1 ikincil V-B saplama kiriş beklenir.");
  assert.ok(extracted.beams.every((b) => Math.abs(b.bM - 0.25) < 1e-6 && Math.abs(b.hM - 0.5) < 1e-6));

  const extLoadedBeams = extracted.beams.filter((b) => b.isExteriorWallLoaded);
  assert.ok(extLoadedBeams.length >= 6, "Dış çevre kirişlerinde 10580 tuğla duvar yükü bulunmalıdır.");
  const uniqueCauseIds = new Set(extLoadedBeams.map((b) => b.wallLoadCauseId));
  assert.equal(uniqueCauseIds.size, extLoadedBeams.length, "Her dış duvar yükünün causeId anahtarı tekil olmalıdır.");

  // Döşemeler, Tip-13 şaft, Merdiven ve +30cm ampatmanlı 55cm Radye
  assert.ok(extracted.slabs.length >= 3, `En az 3 kapalı döşeme gözü beklenir, bulunan: ${extracted.slabs.length}`);
  assert.ok(extracted.slabs.every((s) => Math.abs(s.thicknessM - 0.15) < 1e-6));
  assert.equal(extracted.slabOpenings.length, 1, "Tip-13 şaft boşluğu çıkarılmalıdır.");
  assert.equal(extracted.stairs.length, 1, "Merdiven adayı çıkarılmalıdır.");
  assert.equal(extracted.stairs[0]!.slabThicknessM, 0.15);
  assert.equal(extracted.stairs[0]!.mainBarDiaMm, 14);
  assert.equal(extracted.stairs[0]!.smartConnect2323, false);
  assert.ok(extracted.raft !== null);
  assert.equal(extracted.raft!.ampatmanM, 0.3);
  assert.equal(extracted.raft!.thicknessM, 0.55);
});

test("buildDraftDocumentFromDxf: Katman-3 saha verisi yoksa Layer3Missing uyarısı verir ve İstanbul varsayılanını ASLA gerçek yazmaz", () => {
  const dxf = createArchitecturalDxfFixture({ insunits: 5 });
  const result = buildDraftDocumentFromDxf(dxf, {
    projectName: "Taslak Katman3 Testi",
    floors: [
      { name: "Zemin Kat", heightM: 3.0 },
      { name: "1. Normal Kat", heightM: 3.0 },
    ],
    siteData: null,
  });

  assert.equal(result.document.provenance.createdFrom, "dwg_ingest");
  assert.equal(result.document.graph.floors.length, 2);
  assert.ok(
    result.warnings.some((w) => w.code === "Layer3Missing"),
    "Katman-3 saha verisi verilmediğinde açık Layer3Missing uyarısı üretilmelidir.",
  );
  assert.ok(result.layer3MissingFields.length >= 5);

  // Katman-3 alanları kesinlikle unknown kalmalı!
  const seismic = result.document.graph.analysisSettings.tabs.tbdySeismic;
  const soil = result.document.graph.analysisSettings.tabs.foundationSoil;
  assert.equal(seismic.ss.state, "unknown");
  assert.equal(seismic.s1.state, "unknown");
  assert.equal(seismic.soilClass.state, "unknown");
  assert.equal(soil.koKnM3.state, "unknown");
  assert.equal(soil.qtKnM2.state, "unknown");

  // Radye zemin parametreleri de unknown kalmalı (sahte İstanbul ko/qt yazılmamalı!)
  const raft = result.document.graph.foundations.find((f) => f.foundationKind === "raft");
  assert.ok(raft && raft.foundationKind === "raft");
  assert.equal(raft.subgradeReactionKoKnM3.state, "unknown");
  assert.equal(raft.bearingCapacityQtKnM2.state, "unknown");

  // Dış duvar yükü 0.32 tf/m² x 2.6 m doğruluğu
  const loadedBeam = result.document.graph.beams.find((b) => b.wallLoadSpec !== null);
  assert.ok(loadedBeam && loadedBeam.wallLoadSpec);
  const expectedUnitKnM2 = DEFAULT_EXTERIOR_WALL_UNIT_WEIGHT_TF_M2 * EXACT_TF_TO_KN;
  assert.ok(Math.abs(loadedBeam.wallLoadSpec.wallHeightM - DEFAULT_EXTERIOR_WALL_HEIGHT_M) < 1e-6);
  assert.ok(Math.abs(loadedBeam.wallLoadSpec.unitWeightKnM2 - expectedUnitKnM2) < 1e-4);

  // strictLossless derleyici eksik Katman-3'ü bloklamalı (K-0A.2 uyumu)
  const blockedCompile = compileDocumentToIde11(result.document, { strictLossless: true });
  assert.equal(blockedCompile.ok, false);
  assert.ok(blockedCompile.diagnostics.some((d) => d.code === "R3_LAYER3_MISSING"));
});

// ---------------------------------------------------------------------------
// 3. A_dwg x Model x B_dwg 3-Yollu Birleştirme & N3 Çift-Import Idempotency
// ---------------------------------------------------------------------------

test("three-way-merge: mühendis düzenlemeleri korunur, mimar değişiklikleri uygulanır, çelişki raporlanır, N3 bölünmüş/ters kiriş ve çift-import birebir özdeş", () => {
  // Revizyon A
  const dxfA = createArchitecturalDxfFixture({
    insunits: 5,
    axisCX: 10.0,
    colA1SizeM: { b: 0.4, h: 0.4 },
    colB2SizeM: { b: 0.4, h: 0.4 },
    splitAndReverseBottomLeftBeam: false,
  });
  const builtA = buildDraftDocumentFromDxf(dxfA, {
    documentId: "doc-merge-test",
    projectName: "Revizyon Birleştirme Testi",
    revisionTag: "rev-A",
    siteData: SAMPLE_SITE_DATA_LAYER3,
  });

  // Mühendis Model üzerinde manuel değişiklikler yapıyor:
  // 1) A1-B1 kirişini 25x50 -> 30x60 büyütüyor + DS donatı kilidi koyuyor
  // 2) B2 kolonunu 0.40x0.40 -> 0.50x0.60 büyütüyor + döndürüyor + taşıyor (B revizyonunda mimar da B2'yi değiştirecek -> ÇATIŞMA!)
  // 3) A1 kolonuna DS donatı kilidi koyuyor (mimar A1'e dokunmayacak -> KORUNUR!)
  // 4) Perdeye PG1 grup çekirdek kimliği atıyor
  // 5) Manuel ek bir kiriş ekliyor (dwgProvenance: null -> ASLA SİLİNMEZ!)
  const bus = new CommandBus(builtA.document);

  const a1b1Beam = bus
    .getDocument()
    .graph.beams.find(
      (b) =>
        Math.abs(Math.min(b.start.x, b.end.x) - 0) < 0.1 &&
        Math.abs(Math.max(b.start.x, b.end.x) - 5.0) < 0.1 &&
        Math.abs(b.start.y - 0) < 0.1 &&
        Math.abs(b.end.y - 0) < 0.1,
    );
  assert.ok(a1b1Beam, "A1-B1 kirişi bulunmalıdır.");

  const b2Col = bus
    .getDocument()
    .graph.columns.find((c) => Math.abs(c.position.x - 5.0) < 0.1 && Math.abs(c.position.y - 4.0) < 0.1);
  assert.ok(b2Col, "B2 kolonu bulunmalıdır.");

  const a1Col = bus
    .getDocument()
    .graph.columns.find((c) => Math.abs(c.position.x - 0) < 0.1 && Math.abs(c.position.y - 0) < 0.1);
  assert.ok(a1Col, "A1 kolonu bulunmalıdır.");

  const wall = bus.getDocument().graph.shearWalls[0]!;
  assert.ok(wall, "Perde bulunmalıdır.");

  const modifiedBeam: BeamEntityV2 = {
    ...a1b1Beam,
    bM: 0.3,
    hM: 0.6,
    rebarLockDS: { mode: "locked", lockedAtRevision: 1, manualBarsSummary: "3Ø16 üst + 3Ø14 alt" },
  };
  const modifiedB2: ColumnEntityV2 = {
    ...b2Col,
    bM: 0.5,
    hM: 0.6,
    rotationRad: Math.PI / 6,
    eccentricityXM: 0.08,
  };
  const modifiedA1: ColumnEntityV2 = {
    ...a1Col,
    rebarLockDS: { mode: "locked", lockedAtRevision: 1, manualBarsSummary: "8Ø16" },
  };
  const modifiedWall: ShearWallEntityV2 = {
    ...wall,
    groupCoreId: "PG1",
  };
  const manualEngineerBeam: BeamEntityV2 = {
    id: "beam-manual-eng-1",
    nativeId: null,
    kind: "beam",
    role: "secondary",
    name: "K-MANUEL-1",
    floorId: builtA.document.graph.floors[0]!.id,
    materialId: "mat-c25",
    layer: "Kiriş",
    start: { x: 0, y: 2.0 },
    end: { x: 2.5, y: 2.0 },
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

  bus.applyCommand({
    type: "BatchCommands",
    label: "Mühendis manuel revizyonları",
    commands: [
      { type: "UpsertEntity", entity: modifiedBeam },
      { type: "UpsertEntity", entity: modifiedB2 },
      { type: "UpsertEntity", entity: modifiedA1 },
      { type: "UpsertEntity", entity: modifiedWall },
      { type: "UpsertEntity", entity: manualEngineerBeam },
    ],
  });

  const engineerModel = bus.getDocument();

  // Revizyon B:
  // - Mimar C aksını 10.0 -> 10.50 m kaydırdı (mühendis C aksına dokunmadı -> temiz güncellenmeli!)
  // - Mimar B2 kolonunu 0.40x0.40 -> 0.45x0.45 büyüttü (mühendis 0.50x0.60 yapmıştı -> ÇATIŞMA, mühendis korunmalı!)
  // - Mimar N3: A1-B1 kirişini saplama noktasında ikiye bölüp 2. parçayı ters çizdi -> Mühendisin 30x60 tek parça kirişi + DS + tekil 10580 yükü korunmalı!
  // - Mimar (2.5, 6.0) noktasına yeni bir kolon ekledi -> temiz eklenmeli!
  const dxfB = createArchitecturalDxfFixture({
    insunits: 5,
    axisCX: 10.5,
    colA1SizeM: { b: 0.4, h: 0.4 },
    colB2SizeM: { b: 0.45, h: 0.45 },
    splitAndReverseBottomLeftBeam: true,
    extraColumnAt: { x: 2.5, y: 6.0, b: 0.35, h: 0.35, handle: "COL_NEW_B" },
  });

  const merge1 = mergeArchitecturalRevision(engineerModel, builtA.snapshot, dxfB, {
    revisionTag: "rev-B",
  });

  // 1) Mühendisin A1-B1 kirişi 30x60 + DS kilidi korunmuş ve bölünmemiş olmalı!
  const beamAfter = merge1.document.graph.beams.find((b) => b.id === a1b1Beam.id);
  assert.ok(beamAfter, "A1-B1 kirişi kimliğini korumalıdır.");
  assert.equal(beamAfter.bM, 0.3, "Mühendisin 30 cm kiriş genişliği korunmalıdır.");
  assert.equal(beamAfter.hM, 0.6, "Mühendisin 60 cm kiriş yüksekliği korunmalıdır.");
  assert.equal(beamAfter.rebarLockDS.mode, "locked", "Kiriş DS kilidi korunmalıdır.");
  assert.ok(beamAfter.wallLoadSpec !== null, "Dış duvar 10580 yükü korunmalıdır.");
  // N3: Aynı causeId'den kesinlikle tek kiriş bulunmalı (çift yük veya bölünme yok!)
  const matchingBeamsOnBottomLeft = merge1.document.graph.beams.filter(
    (b) =>
      Math.abs(b.start.y) < 0.1 &&
      Math.abs(b.end.y) < 0.1 &&
      Math.min(b.start.x, b.end.x) >= -0.1 &&
      Math.max(b.start.x, b.end.x) <= 5.1,
  );
  assert.equal(
    matchingBeamsOnBottomLeft.length,
    1,
    "N3: Bölünmüş/ters çizilmiş mimari kiriş tek parça mühendis kirişini bölmemelidir.",
  );

  // 2) B2 kolonu çatışması raporlanmalı ve mühendisin 0.50x0.60 + dönüklüğü korunmalı!
  const b2After = merge1.document.graph.columns.find((c) => c.id === b2Col.id);
  assert.ok(b2After);
  assert.equal(b2After.bM, 0.5);
  assert.equal(b2After.hM, 0.6);
  assert.ok(Math.abs(b2After.rotationRad - Math.PI / 6) < 1e-6);
  assert.ok(
    merge1.conflicts.some(
      (c) => c.entityId === b2Col.id && c.resolution === "kept-engineer" && (c.field === "bM" || c.field === "hM"),
    ),
    "Hem mimar hem mühendis tarafından değiştirilen B2 kolonu için açık kept-engineer çatışması üretilmelidir.",
  );

  // 3) A1 DS kilidi, PG1 perde grubu ve manuel kiriş korunmalı
  const a1After = merge1.document.graph.columns.find((c) => c.id === a1Col.id);
  assert.equal(a1After?.rebarLockDS.mode, "locked");
  const wallAfter = merge1.document.graph.shearWalls.find((w) => w.id === wall.id);
  assert.equal(wallAfter?.groupCoreId, "PG1");
  assert.ok(
    merge1.document.graph.beams.some((b) => b.id === "beam-manual-eng-1"),
    "Mühendisin elle eklediği kiriş asla silinmemelidir.",
  );

  // 4) Mimar C aksını 10.0 -> 10.50 kaydırdı (mühendis dokunmadı -> güncellenmeli!)
  const axisC = merge1.document.graph.axes.find((a) => a.name === "C");
  assert.ok(axisC && Math.abs(axisC.start.x - 10.5) < 1e-3, "C aksı 10.50 m'ye güncellenmelidir.");
  assert.ok(merge1.updated > 0, "Mimarın dokunduğu değişmemiş alanlar güncellenmiş olmalıdır.");
  assert.ok(merge1.added > 0, "Mimarın yeni eklediği kolon belgeye eklenmiş olmalıdır.");

  // 5) N3 ÇİFT-IMPORT IDEMPOTENCY: Aynı dxfB metni 2. kez birleştirildiğinde
  //    added=0, updated=0, conflicts=0, 0 çoğalma ve BİREBİR ÖZDEŞ physicsHash & documentHash!
  const hashesAfterFirst = computeDocumentHashes(merge1.document);
  const merge2 = mergeArchitecturalRevision(merge1.document, merge1.nextSnapshot, dxfB, {
    revisionTag: "rev-B",
  });
  const hashesAfterSecond = computeDocumentHashes(merge2.document);

  assert.equal(merge2.added, 0, "N3: 2. importta added === 0 olmalıdır.");
  assert.equal(merge2.updated, 0, "N3: 2. importta updated === 0 olmalıdır.");
  assert.equal(merge2.conflicts.length, 0, "N3: 2. importta conflicts === 0 olmalıdır.");
  assert.equal(merge2.idempotentNoOp, true);
  assert.equal(merge2.document.graph.columns.length, merge1.document.graph.columns.length);
  assert.equal(merge2.document.graph.beams.length, merge1.document.graph.beams.length);
  assert.equal(merge2.document.graph.slabs.length, merge1.document.graph.slabs.length);
  assert.equal(
    hashesAfterSecond.physicsHash,
    hashesAfterFirst.physicsHash,
    "N3: 2. import sonrası physicsHash birebir özdeş olmalıdır.",
  );
  assert.equal(
    hashesAfterSecond.documentHash,
    hashesAfterFirst.documentHash,
    "N3: 2. import sonrası documentHash birebir özdeş olmalıdır.",
  );
});

// ---------------------------------------------------------------------------
// 4. Uçtan Uca .ide11 & .ide10 Derleme + Bağımsız Doğrulayıcı (verifyCompiledIdeBytes)
// ---------------------------------------------------------------------------

test("e2e compile: 2 katlı mimari DXF -> HsyncadDocumentV2 -> compileDocumentToIde11 & compileDocumentToIde10 -> verifyCompiledIdeBytes.ok === true", () => {
  const dxfFull = createArchitecturalDxfFixture({
    insunits: 5,
    includeSpecialColumns: true,
    includeWallOpenings: true,
    includeShaftOpening: true,
    includeStair: true,
  });

  const builtFull = buildDraftDocumentFromDxf(dxfFull, {
    documentId: "doc-e2e-2kat",
    projectName: "Iki Katli Mimari Taslak",
    floors: [
      { name: "Zemin Kat", heightM: 3.0 },
      { name: "1. Normal Kat", heightM: 3.0 },
    ],
    siteData: SAMPLE_SITE_DATA_LAYER3,
  });

  assert.equal(builtFull.layer3MissingFields.length, 0);
  assert.equal(builtFull.document.graph.floors.length, 2);

  // .ide11 (211280) — strictLossless: true (aks + rect/circle/L kolon + perde + kapı/pencere DIO + V-V/V-B 25x50 kiriş + 10580 + döşeme + Tip-13 şaft + merdiven + radye!)
  const ide11Res = compileDocumentToIde11(builtFull.document, { strictLossless: true });
  assert.equal(
    ide11Res.ok,
    true,
    `ide11 derleme hatası: ${ide11Res.diagnostics.map((d) => `${d.code}:${d.reason}`).join(" | ")}`,
  );
  assert.ok(ide11Res.bytes !== null && ide11Res.bytes.length > 0);
  const verify11 = verifyCompiledIdeBytes(ide11Res.bytes, {
    expectedFormat: "ide11",
    expectedIr: buildSemanticExportIR(builtFull.document),
    expectedSymbolTable: ide11Res.symbolTable,
  });
  assert.equal(
    verify11.ok,
    true,
    `ide11 bağımsız doğrulama hatası: ${verify11.issues.map((i) => `${i.code}:${i.message}`).join(" | ")}`,
  );
  assert.equal(verify11.floors.length, 2);

  // .ide10 (201091) — tam model dürüst kapılı (v10'da Tip-18 DIO & Tip-40 merdiven warning ile atlanır)
  const ide10Res = compileDocumentToIde10(builtFull.document, { strictLossless: false });
  assert.equal(
    ide10Res.ok,
    true,
    `ide10 derleme hatası: ${ide10Res.diagnostics.map((d) => `${d.code}:${d.reason}`).join(" | ")}`,
  );
  assert.ok(ide10Res.bytes !== null && ide10Res.bytes.length > 0);
  const verify10 = verifyCompiledIdeBytes(ide10Res.bytes, {
    expectedFormat: "ide10",
  });
  assert.equal(
    verify10.ok,
    true,
    `ide10 bağımsız doğrulama hatası: ${verify10.issues.map((i) => `${i.code}:${i.message}`).join(" | ")}`,
  );
  assert.equal(verify10.floors.length, 2);

  // .ide10 (201091) — strictLossless: true doğrulaması (v10'da tam kanıtlı kapsam: aks+kolon+perde+kiriş+döşeme+Tip-13 şaft+radye)
  const dxfV10Strict = createArchitecturalDxfFixture({
    insunits: 5,
    includeSpecialColumns: false,
    includeWallOpenings: false,
    includeShaftOpening: true,
    includeStair: false,
  });
  const builtV10Strict = buildDraftDocumentFromDxf(dxfV10Strict, {
    documentId: "doc-e2e-v10-strict",
    projectName: "Iki Katli V10 Strict",
    floors: [
      { name: "Zemin Kat", heightM: 3.0 },
      { name: "1. Normal Kat", heightM: 3.0 },
    ],
    siteData: SAMPLE_SITE_DATA_LAYER3,
  });
  const ide10StrictRes = compileDocumentToIde10(builtV10Strict.document, { strictLossless: true });
  assert.equal(
    ide10StrictRes.ok,
    true,
    `ide10 strict derleme hatası: ${ide10StrictRes.diagnostics.map((d) => `${d.code}:${d.reason}`).join(" | ")}`,
  );
  assert.ok(ide10StrictRes.bytes !== null);
  const verify10Strict = verifyCompiledIdeBytes(ide10StrictRes.bytes, {
    expectedFormat: "ide10",
    expectedIr: buildSemanticExportIR(builtV10Strict.document),
    expectedSymbolTable: ide10StrictRes.symbolTable,
  });
  assert.equal(
    verify10Strict.ok,
    true,
    `ide10 strict doğrulama hatası: ${verify10Strict.issues.map((i) => `${i.code}:${i.message}`).join(" | ")}`,
  );
});

// ---------------------------------------------------------------------------
// 5. Negatif & Sınır Vakaları (Boş DXF, $INSUNITS=0 mm/m Sezgisi, Doğrudan N3 & Silme Koruması)
// ---------------------------------------------------------------------------

test("edge-cases: boş DXF reddi, $INSUNITS=0 mm/m ölçek sezgisi, doğrudan A->A N3 idempotency ve mimar silme koruması", () => {
  assert.throws(() => parseDxfLite("   "), /boş olamaz/i);

  // $INSUNITS=0 mm ölçeği (x1000) -> "mm" önerisi + açık uyarı
  const dxfUnitlessMm = createArchitecturalDxfFixture({ insunits: 0, unitMultiplier: 1000 });
  const parsedMm = parseDxfLite(dxfUnitlessMm);
  assert.equal(parsedMm.unitResolution.resolvedUnit, "mm");
  assert.equal(parsedMm.unitResolution.scaleToMeter, 0.001);
  assert.ok(parsedMm.unitResolution.unitWarning !== null);

  // $INSUNITS=0 m ölçeği (x1) -> "m" önerisi + açık uyarı
  const dxfUnitlessM = createArchitecturalDxfFixture({ insunits: 0, unitMultiplier: 1 });
  const parsedM = parseDxfLite(dxfUnitlessM);
  assert.equal(parsedM.unitResolution.resolvedUnit, "m");
  assert.equal(parsedM.unitResolution.scaleToMeter, 1.0);
  assert.ok(parsedM.unitResolution.unitWarning !== null);

  // Doğrudan A -> A 2. kez import (2 katlı bina) => 0 fark, bit-özdeş physicsHash & documentHash!
  const dxf2Kat = createArchitecturalDxfFixture({ insunits: 5, includeSpecialColumns: true });
  const built2Kat = buildDraftDocumentFromDxf(dxf2Kat, {
    documentId: "doc-n3-direct",
    projectName: "N3 Dogrudan Idempotency",
    floors: [
      { name: "Zemin Kat", heightM: 3.0 },
      { name: "1. Normal Kat", heightM: 3.0 },
    ],
    siteData: SAMPLE_SITE_DATA_LAYER3,
  });
  const h1 = computeDocumentHashes(built2Kat.document);
  const repeat = mergeArchitecturalRevision(built2Kat.document, built2Kat.snapshot, dxf2Kat, {
    revisionTag: "rev-A",
  });
  const h2 = computeDocumentHashes(repeat.document);

  assert.equal(repeat.added, 0);
  assert.equal(repeat.updated, 0);
  assert.equal(repeat.conflicts.length, 0);
  assert.equal(repeat.idempotentNoOp, true);
  assert.equal(h2.physicsHash, h1.physicsHash);
  assert.equal(h2.documentHash, h1.documentHash);

  // Mimar B'de fazladan eklenen kolonu sonraki C revizyonunda çıkarsa bile mühendisin belgesinden sessizce silinmez!
  const dxfWithExtra = createArchitecturalDxfFixture({
    insunits: 5,
    extraColumnAt: { x: 2.5, y: 6.0, b: 0.35, h: 0.35, handle: "COL_TEMP_X" },
  });
  const builtExtra = buildDraftDocumentFromDxf(dxfWithExtra, {
    documentId: "doc-no-silent-delete",
    siteData: SAMPLE_SITE_DATA_LAYER3,
  });
  const dxfWithoutExtra = createArchitecturalDxfFixture({ insunits: 5 });
  const mergedWithout = mergeArchitecturalRevision(builtExtra.document, builtExtra.snapshot, dxfWithoutExtra, {
    revisionTag: "rev-C",
  });
  assert.ok(
    mergedWithout.removedByArchitectSkipped >= 1,
    "Mimarın kaldırdığı eleman sessizce silinmemeli ve removedByArchitectSkipped sayacına kaydedilmelidir.",
  );
  assert.equal(
    mergedWithout.document.graph.columns.length,
    builtExtra.document.graph.columns.length,
    "Mevcut kolon sayısı sessiz silme ile azaltılmamalıdır.",
  );
});

// ---------------------------------------------------------------------------
// 6. T-F7.1R: Döşeme boundaryElementIds + r2Ids İkili Referansları & Özel Kat ID Temizliği
// ---------------------------------------------------------------------------

test("T-F7.1R (P1): çıkarılan + 3-yollu birleştirilmiş tüm döşemelerde boundaryElementIds >= 3 ve derlenen .ide11/.ide10 r2Ids dolu", () => {
  const dxfRevA = createArchitecturalDxfFixture({
    insunits: 5,
    axisCX: 10.0,
    includeSpecialColumns: true,
    includeWallOpenings: true,
    includeShaftOpening: true,
    includeStair: true,
  });

  const draftA = buildDraftDocumentFromDxf(dxfRevA, {
    documentId: "doc-p1-boundary-check",
    projectName: "P1 Doseme Sinir Referans Testi",
    revisionTag: "rev-A",
    floors: [
      { name: "Zemin Kat", heightM: 3.1 },
      { name: "1. Normal Kat", heightM: 3.0 },
    ],
    siteData: SAMPLE_SITE_DATA_LAYER3,
  });

  assert.ok(draftA.document.graph.slabs.length >= 4, "2 katta en az 4 döşeme çıkarılmalıdır.");
  for (const slab of draftA.document.graph.slabs) {
    assert.ok(
      slab.boundaryElementIds.length >= 3,
      `İlk çıkarımda döşeme "${slab.name}" (${slab.id}) boundaryElementIds >= 3 olmalıdır (bulunan: ${slab.boundaryElementIds.length}).`,
    );
    const validFrameIds = new Set<string>([
      ...draftA.document.graph.beams.filter((b) => b.floorId === slab.floorId).map((b) => b.id),
      ...draftA.document.graph.shearWalls.filter((w) => w.floorId === slab.floorId).map((w) => w.id),
    ]);
    for (const bId of slab.boundaryElementIds) {
      assert.ok(
        validFrameIds.has(bId),
        `Döşeme "${slab.name}" sınır kimliği "${bId}" aynı kattaki geçerli bir kiriş/perdeye işaret etmelidir.`,
      );
    }
  }

  // Revizyon B (C aksı kaydırma + bölünmüş/ters kiriş) 3-yollu birleştirme
  const dxfRevB = createArchitecturalDxfFixture({
    insunits: 5,
    axisCX: 10.5,
    splitAndReverseBottomLeftBeam: true,
    includeSpecialColumns: true,
    includeWallOpenings: true,
    includeShaftOpening: true,
    includeStair: true,
  });

  const merge1 = mergeArchitecturalRevision(draftA.document, draftA.snapshot, dxfRevB, {
    revisionTag: "rev-B",
  });

  assert.equal(merge1.document.graph.slabs.length, draftA.document.graph.slabs.length);
  for (const slab of merge1.document.graph.slabs) {
    assert.ok(
      slab.boundaryElementIds.length >= 3,
      `3-yollu birleştirme sonrasında döşeme "${slab.name}" (${slab.id}) boundaryElementIds >= 3 olmalıdır.`,
    );
    const validFrameIds = new Set<string>([
      ...merge1.document.graph.beams.filter((b) => b.floorId === slab.floorId).map((b) => b.id),
      ...merge1.document.graph.shearWalls.filter((w) => w.floorId === slab.floorId).map((w) => w.id),
    ]);
    for (const bId of slab.boundaryElementIds) {
      assert.ok(
        validFrameIds.has(bId),
        `Birleştirme sonrası döşeme "${slab.name}" sınır kimliği "${bId}" güncel belge kiriş/perdesine işaret etmelidir.`,
      );
    }
  }

  // N3 Çift-import idempotency bozulmamalı
  const hashes1 = computeDocumentHashes(merge1.document);
  const merge2 = mergeArchitecturalRevision(merge1.document, merge1.nextSnapshot, dxfRevB, {
    revisionTag: "rev-B",
  });
  const hashes2 = computeDocumentHashes(merge2.document);
  assert.equal(merge2.added, 0);
  assert.equal(merge2.updated, 0);
  assert.equal(merge2.idempotentNoOp, true);
  assert.equal(hashes2.physicsHash, hashes1.physicsHash);
  assert.equal(hashes2.documentHash, hashes1.documentHash);

  // Eski/boş boundaryElementIds taşıyan bir döşeme de 3-yollu birleştirmede onarılmalı
  const docWithClearedBoundaries = structuredClone(merge2.document);
  for (const slab of docWithClearedBoundaries.graph.slabs) {
    slab.boundaryElementIds = [];
  }
  const repairedMerge = mergeArchitecturalRevision(docWithClearedBoundaries, merge2.nextSnapshot, dxfRevB, {
    revisionTag: "rev-B-repair",
  });
  for (const slab of repairedMerge.document.graph.slabs) {
    assert.ok(
      slab.boundaryElementIds.length >= 3,
      `Boş boundaryElementIds ile gelen döşeme "${slab.name}" 3-yollu birleştirmede onarılmalıdır.`,
    );
  }

  // .ide11 derleme + verifyCompiledIdeBytes + her kat döşemesinde r2Ids (refsList2) dolu kontrolü
  const ide11 = compileDocumentToIde11(merge2.document, { strictLossless: true });
  assert.equal(
    ide11.ok,
    true,
    `ide11 derleme hatası: ${ide11.diagnostics.map((d) => `${d.code}:${d.reason}`).join(" | ")}`,
  );
  assert.ok(ide11.bytes !== null);
  const verify11 = verifyCompiledIdeBytes(ide11.bytes, {
    expectedFormat: "ide11",
    expectedIr: buildSemanticExportIR(merge2.document),
    expectedSymbolTable: ide11.symbolTable,
  });
  assert.equal(verify11.ok, true, `ide11 doğrulama hatası: ${verify11.issues.map((i) => i.message).join(" | ")}`);

  const v11FloorSlabs = verify11.elements.filter(
    (el) => el.primitiveType === 7 && el.slabMeta?.slabKind === 1,
  );
  assert.equal(v11FloorSlabs.length, merge2.document.graph.slabs.length);
  const v11FrameNativeIds = new Set(
    verify11.elements.filter((el) => el.primitiveType === 5 || el.primitiveType === 17).map((el) => el.nativeId),
  );
  for (const el of v11FloorSlabs) {
    assert.ok(
      el.refsList2.length >= 3,
      `.ide11 kat döşemesi "${el.name}" r2Ids (refsList2) dolu olmalıdır (bulunan: ${el.refsList2.length}).`,
    );
    for (const refNativeId of el.refsList2) {
      assert.ok(
        v11FrameNativeIds.has(refNativeId),
        `.ide11 döşeme "${el.name}" r2Id (${refNativeId}) gerçek bir kiriş (prim=5) veya perde (prim=17) nativeId'si olmalıdır.`,
      );
    }
  }

  // .ide10 derleme + verifyCompiledIdeBytes + r2Ids dolu kontrolü
  const ide10 = compileDocumentToIde10(merge2.document, { strictLossless: false });
  assert.equal(
    ide10.ok,
    true,
    `ide10 derleme hatası: ${ide10.diagnostics.map((d) => `${d.code}:${d.reason}`).join(" | ")}`,
  );
  assert.ok(ide10.bytes !== null);
  const verify10 = verifyCompiledIdeBytes(ide10.bytes, { expectedFormat: "ide10" });
  assert.equal(verify10.ok, true, `ide10 doğrulama hatası: ${verify10.issues.map((i) => i.message).join(" | ")}`);

  const v10FloorSlabs = verify10.elements.filter(
    (el) => el.primitiveType === 7 && el.slabMeta?.slabKind === 1,
  );
  assert.equal(v10FloorSlabs.length, merge2.document.graph.slabs.length);
  const v10FrameNativeIds = new Set(
    verify10.elements.filter((el) => el.primitiveType === 5 || el.primitiveType === 17).map((el) => el.nativeId),
  );
  for (const el of v10FloorSlabs) {
    assert.ok(
      el.refsList2.length >= 3,
      `.ide10 kat döşemesi "${el.name}" r2Ids (refsList2) dolu olmalıdır (bulunan: ${el.refsList2.length}).`,
    );
    for (const refNativeId of el.refsList2) {
      assert.ok(
        v10FrameNativeIds.has(refNativeId),
        `.ide10 döşeme "${el.name}" r2Id (${refNativeId}) gerçek bir kiriş (prim=5) veya perde (prim=17) nativeId'si olmalıdır.`,
      );
    }
  }
});

test("T-F7.1R (P3): options.floors özel kat id listesiyle verildiğinde yetim floor-0 oluşmaz, tam options.floors.length kat üretilir", () => {
  const dxf = createArchitecturalDxfFixture({ insunits: 5 });
  const customFloors = [
    { id: "kat-zemin", name: "Zemin Kat", heightM: 3.2 },
    { id: "kat-1", name: "1. Normal Kat", heightM: 3.0 },
    { id: "kat-2", name: "2. Normal Kat", heightM: 2.9 },
  ] as const;

  const built = buildDraftDocumentFromDxf(dxf, {
    documentId: "doc-p3-custom-floor-ids",
    projectName: "Ozel Kat ID Testi",
    floors: customFloors,
    siteData: SAMPLE_SITE_DATA_LAYER3,
  });

  assert.equal(
    built.document.graph.floors.length,
    customFloors.length,
    `Tam ${customFloors.length} kat oluşturulmalıdır (yetim floor-0 olmamalı).`,
  );
  assert.deepEqual(
    built.document.graph.floors.map((f) => f.id),
    customFloors.map((f) => f.id),
  );
  assert.equal(
    built.document.graph.floors.some((f) => f.id === "floor-0"),
    false,
    "Özel kat id listesi varken varsayılan floor-0 katı yetim olarak kalmamalıdır.",
  );

  const allowedFloorIds = new Set<string>(customFloors.map((f) => f.id));
  for (const slab of built.document.graph.slabs) {
    assert.ok(allowedFloorIds.has(slab.floorId), `Döşeme floorId (${slab.floorId}) özel kat listesinde olmalıdır.`);
  }
  for (const fnd of built.document.graph.foundations) {
    assert.equal(fnd.floorId, "kat-zemin", "Radye temel en alt özel kata ('kat-zemin') bağlanmalıdır.");
  }
});
