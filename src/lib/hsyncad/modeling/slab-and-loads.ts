import {
  knownFact,
  type BandBeamEntityV2,
  type BeamEntityV2,
  type CommandBus,
  type DesignAxisEntityV2,
  type DocumentCommandV2,
  type DwgProvenanceV2,
  type HorizontalOpeningEntityV2,
  type LoadEntityV2,
  type LoadRouteV2,
  type OpeningRebarSpecV2,
  type Point2D,
  type SlabEntityV2,
} from "../document-v2";

/**
 * Hsyncad Döşeme, Boşluk, Bant Kiriş, Hesap Aksı ve Tek-Rota Yük Motoru (Faz 4 / T-F4.2)
 *
 * - `placeSlabWithAutoCalcAxes`: Kapalı, kendini kesmeyen poligon doğrulaması, Plak (15 cm varsayılan) /
 *   Nervür / Kaset / Konsol parametreleri, 5-katmanlı `G/Q` (`ADR-045`) yük reçeteleri, otomatik X ve Y
 *   `DesignAxisEntityV2` üretimi, tek atomik `BatchCommands`.
 * - `placeSlabOpeningTip13`: Boşluk poligonunun tamamen sahip döşeme (`hostSlabId`) sınırları içinde
 *   olduğunu (`pointInPolygon` + kenar kesişimsiz) ve mevcut boşluklarla çakışmadığını doğrular;
 *   çift yönlü `hostSlabId ↔ openingIds` bağını ve varsayılan `2 Ø 12` kenar donatısını ekler.
 * - `placeBandBeamConstructive`: `BAND` bant kiriş yerleştirir (`45 cm` varsayılan),
 *   `femStiffnessContribution === 0` değişmezini zorunlu kılar ve normal kirişlerden kesin yalıtır.
 * - `assignPartitionWallLoadSingleRoute` & `switchPartitionWallLoadRoute`: Bir fiziksel bölme
 *   duvarının (`causeId`) yalnız TEK rotadan (`"DW"` | `"10580"` | `"10030"`) tanımlanmasını zorunlu
 *   kılar (`N5` çift yük koruması) ve atomik `BatchCommands` ile güvenli rota geçişi sağlar.
 */

export const DEFAULT_SLAB_THICKNESS_M = 0.15;
export const DEFAULT_BAND_BEAM_WIDTH_M = 0.45;
export const DEFAULT_BAND_BEAM_HEIGHT_M = 0.2;
export const DEFAULT_SLAB_OPENING_BAR_COUNT = 2;
export const DEFAULT_SLAB_OPENING_BAR_DIA_MM = 12;
export const DEFAULT_SLAB_OPENING_ANCHORAGE_M = 0.6;

const GEOM_EPS = 1e-9;

// ---------------------------------------------------------------------------
// 5-Katmanlı ADR-045 Döşeme G/Q Yük Reçeteleri
// ---------------------------------------------------------------------------

export type SlabLoadRecipeKey = "room" | "balcony" | "corridor" | "wetArea" | "roof" | "custom";

export interface SlabFinishLayerSpec {
  readonly name: string;
  readonly thicknessM: number;
  readonly unitWeightKnM3: number;
  readonly loadKnM2: number;
}

export interface SlabLoadRecipe5Layer {
  readonly key: Exclude<SlabLoadRecipeKey, "custom">;
  readonly label: string;
  readonly layers: readonly [
    SlabFinishLayerSpec,
    SlabFinishLayerSpec,
    SlabFinishLayerSpec,
    SlabFinishLayerSpec,
    SlabFinishLayerSpec,
  ];
  readonly deadFinishLoadKnM2: number;
  readonly liveLoadKnM2: number;
}

export const SLAB_LOAD_RECIPES_5LAYER: Readonly<
  Record<Exclude<SlabLoadRecipeKey, "custom">, SlabLoadRecipe5Layer>
> = {
  room: {
    key: "room",
    label: "Konut Oda / Salon (G=1,76 / Q=2,00 kN/m²)",
    layers: [
      { name: "Tavan alçı sıvası", thicknessM: 0.02, unitWeightKnM3: 20, loadKnM2: 0.4 },
      { name: "Tesviye şapı", thicknessM: 0.04, unitWeightKnM3: 22, loadKnM2: 0.88 },
      { name: "Ses / ısı yalıtım şiltesi", thicknessM: 0.01, unitWeightKnM3: 10, loadKnM2: 0.1 },
      { name: "Yapıştırıcı / altlık tabakası", thicknessM: 0.01, unitWeightKnM3: 20, loadKnM2: 0.2 },
      { name: "Laminat parke / seramik kaplama", thicknessM: 0.015, unitWeightKnM3: 12, loadKnM2: 0.18 },
    ],
    deadFinishLoadKnM2: 1.76,
    liveLoadKnM2: 2.0,
  },
  balcony: {
    key: "balcony",
    label: "Balkon (G=2,30 / Q=5,00 kN/m²)",
    layers: [
      { name: "Tavan dış cephe sıvası", thicknessM: 0.02, unitWeightKnM3: 20, loadKnM2: 0.4 },
      { name: "Eğim şapı", thicknessM: 0.05, unitWeightKnM3: 22, loadKnM2: 1.1 },
      { name: "Su yalıtım membranı", thicknessM: 0.01, unitWeightKnM3: 10, loadKnM2: 0.1 },
      { name: "Dış mekan yapıştırıcı harç", thicknessM: 0.015, unitWeightKnM3: 20, loadKnM2: 0.3 },
      { name: "Dış mekan granit / seramik", thicknessM: 0.02, unitWeightKnM3: 20, loadKnM2: 0.4 },
    ],
    deadFinishLoadKnM2: 2.3,
    liveLoadKnM2: 5.0,
  },
  corridor: {
    key: "corridor",
    label: "Koridor / Hol (G=2,00 / Q=3,50 kN/m²)",
    layers: [
      { name: "Tavan sıvası", thicknessM: 0.02, unitWeightKnM3: 20, loadKnM2: 0.4 },
      { name: "Tesviye şapı", thicknessM: 0.04, unitWeightKnM3: 22, loadKnM2: 0.88 },
      { name: "Akustik şilte", thicknessM: 0.01, unitWeightKnM3: 10, loadKnM2: 0.1 },
      { name: "Yapıştırma harcı", thicknessM: 0.0125, unitWeightKnM3: 20, loadKnM2: 0.25 },
      { name: "Granit / mermer kaplama", thicknessM: 0.015, unitWeightKnM3: 24.67, loadKnM2: 0.37 },
    ],
    deadFinishLoadKnM2: 2.0,
    liveLoadKnM2: 3.5,
  },
  wetArea: {
    key: "wetArea",
    label: "Islak Hacim — Banyo / WC (G=2,50 / Q=2,00 kN/m²)",
    layers: [
      { name: "Tavan sıvası", thicknessM: 0.02, unitWeightKnM3: 20, loadKnM2: 0.4 },
      { name: "Eğim / dolgu şapı", thicknessM: 0.06, unitWeightKnM3: 22, loadKnM2: 1.32 },
      { name: "Sürme su yalıtımı", thicknessM: 0.01, unitWeightKnM3: 10, loadKnM2: 0.1 },
      { name: "Suya dayanıklı yapıştırıcı", thicknessM: 0.014, unitWeightKnM3: 20, loadKnM2: 0.28 },
      { name: "Islak hacim seramik kaplama", thicknessM: 0.02, unitWeightKnM3: 20, loadKnM2: 0.4 },
    ],
    deadFinishLoadKnM2: 2.5,
    liveLoadKnM2: 2.0,
  },
  roof: {
    key: "roof",
    label: "Teras / Çatı (G=2,50 / Q=1,50 kN/m²)",
    layers: [
      { name: "Tavan sıvası", thicknessM: 0.02, unitWeightKnM3: 20, loadKnM2: 0.4 },
      { name: "Eğim betonu", thicknessM: 0.05, unitWeightKnM3: 22, loadKnM2: 1.1 },
      { name: "Isı yalıtımı (XPS)", thicknessM: 0.05, unitWeightKnM3: 2, loadKnM2: 0.1 },
      { name: "Çift kat bitümlü membran", thicknessM: 0.01, unitWeightKnM3: 15, loadKnM2: 0.15 },
      { name: "Koruyucu şap / çakıl balast", thicknessM: 0.035, unitWeightKnM3: 21.43, loadKnM2: 0.75 },
    ],
    deadFinishLoadKnM2: 2.5,
    liveLoadKnM2: 1.5,
  },
};

// ---------------------------------------------------------------------------
// 2D Poligon Geometri Yardımcıları (Saf, Deterministik)
// ---------------------------------------------------------------------------

function normalizeZero(value: number): number {
  return Object.is(value, -0) ? 0 : value;
}

function cross2D(ax: number, ay: number, bx: number, by: number): number {
  return ax * by - ay * bx;
}

function orientation(a: Point2D, b: Point2D, c: Point2D): number {
  return cross2D(b.x - a.x, b.y - a.y, c.x - a.x, c.y - a.y);
}

function onSegment(a: Point2D, b: Point2D, p: Point2D): boolean {
  if (Math.abs(orientation(a, b, p)) > GEOM_EPS) {
    return false;
  }
  return (
    p.x >= Math.min(a.x, b.x) - GEOM_EPS &&
    p.x <= Math.max(a.x, b.x) + GEOM_EPS &&
    p.y >= Math.min(a.y, b.y) - GEOM_EPS &&
    p.y <= Math.max(a.y, b.y) + GEOM_EPS
  );
}

/** İki kapalı doğru parçasının kesişip kesişmediğini (uç temasları dahil) döndürür. */
export function segmentsIntersect(a1: Point2D, a2: Point2D, b1: Point2D, b2: Point2D): boolean {
  const o1 = orientation(a1, a2, b1);
  const o2 = orientation(a1, a2, b2);
  const o3 = orientation(b1, b2, a1);
  const o4 = orientation(b1, b2, a2);

  if (
    ((o1 > GEOM_EPS && o2 < -GEOM_EPS) || (o1 < -GEOM_EPS && o2 > GEOM_EPS)) &&
    ((o3 > GEOM_EPS && o4 < -GEOM_EPS) || (o3 < -GEOM_EPS && o4 > GEOM_EPS))
  ) {
    return true;
  }
  if (Math.abs(o1) <= GEOM_EPS && onSegment(a1, a2, b1)) return true;
  if (Math.abs(o2) <= GEOM_EPS && onSegment(a1, a2, b2)) return true;
  if (Math.abs(o3) <= GEOM_EPS && onSegment(b1, b2, a1)) return true;
  if (Math.abs(o4) <= GEOM_EPS && onSegment(b1, b2, a2)) return true;
  return false;
}

/** Poligonun işaretli alanını (m²) hesaplar. */
export function computePolygonSignedArea(polygon: readonly Point2D[]): number {
  if (polygon.length < 3) {
    return 0;
  }
  let twiceArea = 0;
  for (let i = 0; i < polygon.length; i++) {
    const cur = polygon[i]!;
    const next = polygon[(i + 1) % polygon.length]!;
    twiceArea += cur.x * next.y - next.x * cur.y;
  }
  return twiceArea / 2;
}

/**
 * Verilen noktalar dizisinin kapalı, kendini kesmeyen (simple) ve pozitif alanlı
 * bir 2B poligon oluşturup oluşturmadığını doğrular.
 */
export function isSimpleClosedPolygon(polygon: readonly Point2D[]): boolean {
  const n = polygon.length;
  if (n < 3) {
    return false;
  }

  for (let i = 0; i < n; i++) {
    const p = polygon[i]!;
    if (!Number.isFinite(p.x) || !Number.isFinite(p.y)) {
      return false;
    }
    const next = polygon[(i + 1) % n]!;
    if (Math.hypot(next.x - p.x, next.y - p.y) < 1e-6) {
      return false;
    }
  }

  if (Math.abs(computePolygonSignedArea(polygon)) < 1e-6) {
    return false;
  }

  // Ardışık olmayan kenar çiftleri kesinlikle kesişmemelidir
  for (let i = 0; i < n; i++) {
    const a1 = polygon[i]!;
    const a2 = polygon[(i + 1) % n]!;
    for (let j = i + 2; j < n; j++) {
      if (i === 0 && j === n - 1) {
        continue;
      }
      const b1 = polygon[j]!;
      const b2 = polygon[(j + 1) % n]!;
      if (segmentsIntersect(a1, a2, b1, b2)) {
        return false;
      }
    }
  }

  return true;
}

/**
 * Bir noktanın poligon içinde olup olmadığını (ray-casting) test eder.
 * `includeBoundary === false` iken sınır kenarı üzerindeki noktalar dışarıda sayılır.
 */
export function pointInPolygon(
  point: Point2D,
  polygon: readonly Point2D[],
  includeBoundary = true,
): boolean {
  const n = polygon.length;
  if (n < 3) {
    return false;
  }
  for (let i = 0; i < n; i++) {
    const a = polygon[i]!;
    const b = polygon[(i + 1) % n]!;
    if (onSegment(a, b, point)) {
      return includeBoundary;
    }
  }

  let inside = false;
  for (let i = 0, j = n - 1; i < n; j = i++) {
    const xi = polygon[i]!.x;
    const yi = polygon[i]!.y;
    const xj = polygon[j]!.x;
    const yj = polygon[j]!.y;

    const crosses =
      yi > point.y !== yj > point.y &&
      point.x < ((xj - xi) * (point.y - yi)) / (yj - yi) + xi;
    if (crosses) {
      inside = !inside;
    }
  }
  return inside;
}

function pointToSegmentDistance(p: Point2D, a: Point2D, b: Point2D): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lenSq = dx * dx + dy * dy;
  if (lenSq < 1e-12) {
    return Math.hypot(p.x - a.x, p.y - a.y);
  }
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / lenSq));
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
}

function computePolygonClearanceM(innerPoly: readonly Point2D[], outerPoly: readonly Point2D[]): number {
  let minDist = Number.POSITIVE_INFINITY;
  for (const p of innerPoly) {
    for (let i = 0; i < outerPoly.length; i++) {
      const a = outerPoly[i]!;
      const b = outerPoly[(i + 1) % outerPoly.length]!;
      const d = pointToSegmentDistance(p, a, b);
      if (d < minDist) {
        minDist = d;
      }
    }
  }
  for (const p of outerPoly) {
    for (let i = 0; i < innerPoly.length; i++) {
      const a = innerPoly[i]!;
      const b = innerPoly[(i + 1) % innerPoly.length]!;
      const d = pointToSegmentDistance(p, a, b);
      if (d < minDist) {
        minDist = d;
      }
    }
  }
  return Number.isFinite(minDist) ? normalizeZero(minDist) : 0;
}

function polygonsOverlapOrIntersect(polyA: readonly Point2D[], polyB: readonly Point2D[]): boolean {
  for (let i = 0; i < polyA.length; i++) {
    const a1 = polyA[i]!;
    const a2 = polyA[(i + 1) % polyA.length]!;
    for (let j = 0; j < polyB.length; j++) {
      const b1 = polyB[j]!;
      const b2 = polyB[(j + 1) % polyB.length]!;
      if (segmentsIntersect(a1, a2, b1, b2)) {
        return true;
      }
    }
  }
  if (polyA.some((pt) => pointInPolygon(pt, polyB, true))) {
    return true;
  }
  if (polyB.some((pt) => pointInPolygon(pt, polyA, true))) {
    return true;
  }
  return false;
}

function computeHorizontalCrossSpan(
  polygon: readonly Point2D[],
  yCoord: number,
  fallbackMinX: number,
  fallbackMaxX: number,
): [Point2D, Point2D] {
  const xs: number[] = [];
  for (let i = 0; i < polygon.length; i++) {
    const a = polygon[i]!;
    const b = polygon[(i + 1) % polygon.length]!;
    if ((a.y <= yCoord && b.y > yCoord) || (b.y <= yCoord && a.y > yCoord)) {
      const ratio = (yCoord - a.y) / (b.y - a.y);
      xs.push(a.x + ratio * (b.x - a.x));
    }
  }
  if (xs.length >= 2) {
    xs.sort((u, v) => u - v);
    return [
      { x: normalizeZero(xs[0]!), y: normalizeZero(yCoord) },
      { x: normalizeZero(xs[xs.length - 1]!), y: normalizeZero(yCoord) },
    ];
  }
  return [
    { x: normalizeZero(fallbackMinX), y: normalizeZero(yCoord) },
    { x: normalizeZero(fallbackMaxX), y: normalizeZero(yCoord) },
  ];
}

function computeVerticalCrossSpan(
  polygon: readonly Point2D[],
  xCoord: number,
  fallbackMinY: number,
  fallbackMaxY: number,
): [Point2D, Point2D] {
  const ys: number[] = [];
  for (let i = 0; i < polygon.length; i++) {
    const a = polygon[i]!;
    const b = polygon[(i + 1) % polygon.length]!;
    if ((a.x <= xCoord && b.x > xCoord) || (b.x <= xCoord && a.x > xCoord)) {
      const ratio = (xCoord - a.x) / (b.x - a.x);
      ys.push(a.y + ratio * (b.y - a.y));
    }
  }
  if (ys.length >= 2) {
    ys.sort((u, v) => u - v);
    return [
      { x: normalizeZero(xCoord), y: normalizeZero(ys[0]!) },
      { x: normalizeZero(xCoord), y: normalizeZero(ys[ys.length - 1]!) },
    ];
  }
  return [
    { x: normalizeZero(xCoord), y: normalizeZero(fallbackMinY) },
    { x: normalizeZero(xCoord), y: normalizeZero(fallbackMaxY) },
  ];
}

// ---------------------------------------------------------------------------
// 1. Döşeme Yerleştirme & Otomatik X/Y Hesap Aksı Üretimi
// ---------------------------------------------------------------------------

export interface SlabRibParameters {
  readonly ribWidthM: number;
  readonly ribSpacingM: number;
  readonly ribHeightM: number;
  readonly ribSpacingYM?: number;
  readonly fillMaterial?: string;
}

export interface PlaceSlabInput {
  readonly id: string;
  readonly name: string;
  readonly floorId: string;
  readonly materialId?: string;
  readonly layer?: string;
  readonly slabSystem?: SlabEntityV2["slabSystem"];
  readonly contour: readonly Point2D[];
  readonly boundaryElementIds?: readonly string[];
  readonly thicknessM?: number;
  readonly topOffsetM?: number;
  readonly cantileverEdges?: readonly number[];
  readonly loadRecipeKey?: SlabLoadRecipeKey;
  readonly deadFinishLoadKnM2?: number;
  readonly liveLoadKnM2?: number;
  readonly ribParams?: SlabRibParameters;
  readonly autoGenerateCalcAxes?: boolean;
  readonly calcAxisRebarMode?: DesignAxisEntityV2["rebarMode"];
  readonly dwgProvenance?: DwgProvenanceV2 | null;
}

export interface PlaceSlabResult {
  readonly slab: SlabEntityV2;
  readonly calcAxes: readonly DesignAxisEntityV2[];
  readonly areaM2: number;
  readonly appliedRecipeKey: SlabLoadRecipeKey;
}

function validateRibParameters(
  slabSystem: SlabEntityV2["slabSystem"],
  thicknessM: number,
  ribParams: SlabRibParameters | undefined,
  slabName: string,
): void {
  if (slabSystem !== "ribbed" && slabSystem !== "waffle") {
    return;
  }
  if (!ribParams) {
    return;
  }
  if (!Number.isFinite(ribParams.ribWidthM) || ribParams.ribWidthM <= 0) {
    throw new Error(`Nervür/kaset diş genişliği pozitif olmalıdır (${slabName}).`);
  }
  if (!Number.isFinite(ribParams.ribSpacingM) || ribParams.ribSpacingM <= 0) {
    throw new Error(`Nervür/kaset diş aralığı pozitif olmalıdır (${slabName}).`);
  }
  if (!Number.isFinite(ribParams.ribHeightM) || ribParams.ribHeightM < thicknessM) {
    throw new Error(
      `Nervür/kaset diş yüksekliği (${ribParams.ribHeightM} m) plak kalınlığından (${thicknessM} m) küçük olamaz (${slabName}).`,
    );
  }
  if (
    slabSystem === "waffle" &&
    ribParams.ribSpacingYM !== undefined &&
    (!Number.isFinite(ribParams.ribSpacingYM) || ribParams.ribSpacingYM <= 0)
  ) {
    throw new Error(`Kaset Y yönü diş aralığı pozitif olmalıdır (${slabName}).`);
  }
}

/**
 * Kapalı ve kendini kesmeyen poligon doğrulamasıyla döşeme yerleştirir; 5-katmanlı
 * `ADR-045` G/Q yüklerini atar ve varsayılan olarak otomatik X ile Y betonarme hesap
 * akslarını tek atomik `BatchCommands` içinde `CommandBus` üzerinden belgeye işler.
 */
export function placeSlabWithAutoCalcAxes(
  bus: CommandBus,
  input: PlaceSlabInput,
): PlaceSlabResult {
  if (!input.name.trim()) {
    throw new Error("Döşeme adı boş bırakılamaz.");
  }
  if (input.contour.length < 3) {
    throw new Error(`Döşeme poligonu en az 3 köşeye sahip olmalıdır (${input.name}).`);
  }
  if (!isSimpleClosedPolygon(input.contour)) {
    throw new Error(
      `Döşeme konturu kendini kesmeyen basit kapalı poligon olmalıdır (${input.name}).`,
    );
  }

  const slabSystem: SlabEntityV2["slabSystem"] = input.slabSystem ?? "plate";
  const thicknessM = input.thicknessM ?? DEFAULT_SLAB_THICKNESS_M;
  if (!Number.isFinite(thicknessM) || thicknessM <= 0) {
    throw new Error(`Döşeme kalınlığı pozitif olmalıdır (${input.name}).`);
  }

  validateRibParameters(slabSystem, thicknessM, input.ribParams, input.name);

  const cantileverEdges = [...(input.cantileverEdges ?? [])];
  for (const edgeIdx of cantileverEdges) {
    if (!Number.isInteger(edgeIdx) || edgeIdx < 0 || edgeIdx >= input.contour.length) {
      throw new Error(
        `Geçersiz konsol kenar indeksi (${edgeIdx}): 0..${input.contour.length - 1} aralığında olmalıdır (${input.name}).`,
      );
    }
  }
  if (slabSystem === "cantilever" && cantileverEdges.length === 0) {
    throw new Error(`Konsol döşemede en az bir konsol kenar indeksi tanımlanmalıdır (${input.name}).`);
  }

  const recipeKey: SlabLoadRecipeKey = input.loadRecipeKey ?? "room";
  let deadKnM2: number;
  let liveKnM2: number;
  const evidenceRefs: string[] = [];

  if (recipeKey === "custom") {
    deadKnM2 = input.deadFinishLoadKnM2 ?? 1.5;
    liveKnM2 = input.liveLoadKnM2 ?? 2.0;
    evidenceRefs.push("slab-load:custom");
  } else {
    const recipe = SLAB_LOAD_RECIPES_5LAYER[recipeKey];
    deadKnM2 = input.deadFinishLoadKnM2 ?? recipe.deadFinishLoadKnM2;
    liveKnM2 = input.liveLoadKnM2 ?? recipe.liveLoadKnM2;
    evidenceRefs.push(`adr-045:5layer:${recipeKey}`);
  }

  if (!Number.isFinite(deadKnM2) || deadKnM2 < 0 || !Number.isFinite(liveKnM2) || liveKnM2 < 0) {
    throw new Error(`Döşeme G ve Q yük değerleri negatif olamaz (${input.name}).`);
  }

  const doc = bus.getWorkingDraft();
  const defaultMaterialId =
    doc.graph.materials.find((m) => m.kind === "concrete")?.id ?? "mat-c25";

  const contourCopy = input.contour.map((p) => ({ x: normalizeZero(p.x), y: normalizeZero(p.y) }));
  const areaM2 = Math.abs(computePolygonSignedArea(contourCopy));

  let minX = Number.POSITIVE_INFINITY;
  let maxX = Number.NEGATIVE_INFINITY;
  let minY = Number.POSITIVE_INFINITY;
  let maxY = Number.NEGATIVE_INFINITY;
  for (const p of contourCopy) {
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.y > maxY) maxY = p.y;
  }
  const midX = (minX + maxX) / 2;
  const midY = (minY + maxY) / 2;

  const autoAxesEnabled = input.autoGenerateCalcAxes ?? true;
  const rebarMode: DesignAxisEntityV2["rebarMode"] =
    input.calcAxisRebarMode ?? (slabSystem === "cantilever" ? "cantilever" : "topAndBottom");

  const calcAxes: DesignAxisEntityV2[] = [];
  if (autoAxesEnabled) {
    const xSpan = computeHorizontalCrossSpan(contourCopy, midY, minX, maxX);
    const ySpan = computeVerticalCrossSpan(contourCopy, midX, minY, maxY);

    calcAxes.push(
      {
        id: `${input.id}-calc-x`,
        nativeId: null,
        kind: "designAxis",
        ownerKind: "slab",
        hostId: input.id,
        floorId: input.floorId,
        name: `${input.name}-AX1`,
        direction: "x",
        axisIndex: 1,
        pointsM: [xSpan[0], xSpan[1]],
        rebarMode,
        dwgProvenance: null,
      },
      {
        id: `${input.id}-calc-y`,
        nativeId: null,
        kind: "designAxis",
        ownerKind: "slab",
        hostId: input.id,
        floorId: input.floorId,
        name: `${input.name}-AY1`,
        direction: "y",
        axisIndex: 2,
        pointsM: [ySpan[0], ySpan[1]],
        rebarMode,
        dwgProvenance: null,
      },
    );
  }

  const slab: SlabEntityV2 = {
    id: input.id,
    nativeId: null,
    kind: "slab",
    slabSystem,
    name: input.name,
    floorId: input.floorId,
    materialId: input.materialId ?? defaultMaterialId,
    layer: input.layer ?? "Döşeme",
    contour: contourCopy,
    boundaryElementIds: [...(input.boundaryElementIds ?? [])],
    thicknessM,
    topOffsetM: input.topOffsetM ?? 0,
    cantileverEdges,
    deadFinishLoadKnM2: knownFact(deadKnM2, "user", "accepted", evidenceRefs),
    liveLoadKnM2: knownFact(liveKnM2, "user", "accepted", evidenceRefs),
    designAxisIds: calcAxes.map((a) => a.id),
    openingIds: [],
    rebarLockDS: { mode: "auto" },
    dwgProvenance: input.dwgProvenance ?? null,
  };

  const commands: DocumentCommandV2[] = [
    { type: "UpsertEntity", entity: slab },
    ...calcAxes.map((axis): DocumentCommandV2 => ({ type: "UpsertEntity", entity: axis })),
  ];

  bus.applyCommand({
    type: "BatchCommands",
    label: `Döşeme yerleşimi ve otomatik hesap aksları (${slab.name})`,
    commands,
  });

  const committedDoc = bus.getWorkingDraft();
  const committedSlab = committedDoc.graph.slabs.find((s) => s.id === slab.id)!;
  const committedAxes = calcAxes.map(
    (ax) => committedDoc.graph.designAxes.find((d) => d.id === ax.id)!,
  );

  return {
    slab: committedSlab,
    calcAxes: committedAxes,
    areaM2,
    appliedRecipeKey: recipeKey,
  };
}

// ---------------------------------------------------------------------------
// 2. Döşeme Boşluğu Yerleştirme (Tip 13 — İçeride, Kesişimsiz, 2 Ø 12)
// ---------------------------------------------------------------------------

export interface PlaceSlabOpeningInput {
  readonly id: string;
  readonly name: string;
  readonly floorId: string;
  readonly hostSlabId: string;
  readonly polygonM: readonly Point2D[];
  readonly affectsPunchingPerimeter?: boolean;
  readonly minRequiredEdgeClearanceM?: number;
  readonly openingRebar?: Partial<OpeningRebarSpecV2>;
  readonly dwgProvenance?: DwgProvenanceV2 | null;
}

export interface PlaceSlabOpeningResult {
  readonly opening: HorizontalOpeningEntityV2;
  readonly hostSlabOpeningIds: readonly string[];
}

/**
 * Döşeme boşluğu yerleştirir (`Tip 13`):
 * - Boşluk poligonunun tüm köşeleri ve kenar orta noktaları sahip döşeme sınırları içinde olmalı,
 * - Boşluk kenarları döşeme sınırını kesmemeli / dışarı taşmamalı,
 * - Aynı döşemedeki mevcut boşluklarla çakışmamalı,
 * - Varsayılan `2 Ø 12` kenar ilave donatısı ve çift yönlü `hostSlabId ↔ openingIds` bağı sağlanır.
 */
export function placeSlabOpeningTip13(
  bus: CommandBus,
  input: PlaceSlabOpeningInput,
): PlaceSlabOpeningResult {
  const doc = bus.getWorkingDraft();
  const hostSlab = doc.graph.slabs.find((s) => s.id === input.hostSlabId);
  if (!hostSlab) {
    throw new Error(`Döşeme boşluğu için sahip döşeme bulunamadı: ${input.hostSlabId}.`);
  }
  if (!isSimpleClosedPolygon(input.polygonM)) {
    throw new Error(
      `Döşeme boşluğu kendini kesmeyen basit kapalı poligon olmalıdır (${input.name}).`,
    );
  }

  const openingPoly = input.polygonM.map((p) => ({
    x: normalizeZero(p.x),
    y: normalizeZero(p.y),
  }));

  // 1. Tüm köşeler sahip döşeme poligonu içinde (strict interior) olmalı
  for (const pt of openingPoly) {
    if (!pointInPolygon(pt, hostSlab.contour, false)) {
      throw new Error(
        `Döşeme boşluğu (${input.name}) sahip döşeme (${hostSlab.name}) sınırları içinde kalmalıdır; taşan köşe: (${pt.x}, ${pt.y}).`,
      );
    }
  }

  // 2. Boşluk kenarları döşeme dış sınırını kesmemeli ve kenar orta noktaları içeride olmalı
  for (let i = 0; i < openingPoly.length; i++) {
    const o1 = openingPoly[i]!;
    const o2 = openingPoly[(i + 1) % openingPoly.length]!;
    const mid: Point2D = { x: (o1.x + o2.x) / 2, y: (o1.y + o2.y) / 2 };
    if (!pointInPolygon(mid, hostSlab.contour, false)) {
      throw new Error(
        `Döşeme boşluğu (${input.name}) kenarı sahip döşeme (${hostSlab.name}) sınırlarının dışından geçemez.`,
      );
    }
    for (let j = 0; j < hostSlab.contour.length; j++) {
      const s1 = hostSlab.contour[j]!;
      const s2 = hostSlab.contour[(j + 1) % hostSlab.contour.length]!;
      if (segmentsIntersect(o1, o2, s1, s2)) {
        throw new Error(
          `Döşeme boşluğu (${input.name}) kenarı sahip döşeme (${hostSlab.name}) sınır kenarını kesemez.`,
        );
      }
    }
  }

  // 3. Minimum kenar mesafesi kontrolü
  const minEdgeClearanceM = computePolygonClearanceM(openingPoly, hostSlab.contour);
  if (
    input.minRequiredEdgeClearanceM !== undefined &&
    minEdgeClearanceM < input.minRequiredEdgeClearanceM - 1e-9
  ) {
    throw new Error(
      `Döşeme boşluğu (${input.name}) kenar mesafesi (${minEdgeClearanceM.toFixed(3)} m) minimum gerekenden (${input.minRequiredEdgeClearanceM} m) küçük.`,
    );
  }

  // 4. Aynı döşemede mevcut boşluklarla çakışma kontrolü
  const siblingOpenings = doc.graph.openings.filter(
    (op): op is HorizontalOpeningEntityV2 =>
      op.ownerKind === "slab" && op.hostId === hostSlab.id && op.id !== input.id,
  );
  for (const existing of siblingOpenings) {
    if (polygonsOverlapOrIntersect(openingPoly, existing.polygonM)) {
      throw new Error(
        `Döşeme boşluğu (${input.name}) mevcut boşluk (${existing.name}) ile çakışıyor.`,
      );
    }
  }

  const openingRebar: OpeningRebarSpecV2 = {
    enabled: input.openingRebar?.enabled ?? true,
    barDiameterMm: input.openingRebar?.barDiameterMm ?? DEFAULT_SLAB_OPENING_BAR_DIA_MM,
    barCountPerSide: input.openingRebar?.barCountPerSide ?? DEFAULT_SLAB_OPENING_BAR_COUNT,
    anchorageLengthM: input.openingRebar?.anchorageLengthM ?? DEFAULT_SLAB_OPENING_ANCHORAGE_M,
    diagonalBarsEnabled: input.openingRebar?.diagonalBarsEnabled ?? false,
  };

  const opening: HorizontalOpeningEntityV2 = {
    id: input.id,
    nativeId: null,
    kind: "opening",
    ownerKind: "slab",
    name: input.name,
    floorId: input.floorId,
    hostId: hostSlab.id,
    polygonM: openingPoly,
    minEdgeClearanceM,
    affectsPunchingPerimeter: input.affectsPunchingPerimeter ?? false,
    openingRebar,
    dwgProvenance: input.dwgProvenance ?? null,
  };

  bus.applyCommand({ type: "UpsertEntity", entity: opening });

  const afterDoc = bus.getWorkingDraft();
  const committedOpening = afterDoc.graph.openings.find(
    (op): op is HorizontalOpeningEntityV2 => op.id === opening.id && op.ownerKind === "slab",
  )!;
  const updatedSlab = afterDoc.graph.slabs.find((s) => s.id === hostSlab.id)!;

  return {
    opening: committedOpening,
    hostSlabOpeningIds: [...updatedSlab.openingIds],
  };
}

// ---------------------------------------------------------------------------
// 3. Bant Kiriş (BAND) — Konstrüktif, FEM Rijitlik Katkısız (Δ = 0)
// ---------------------------------------------------------------------------

export interface PlaceBandBeamInput {
  readonly id: string;
  readonly name: string;
  readonly floorId: string;
  readonly materialId?: string;
  readonly layer?: string;
  readonly bandType?: BandBeamEntityV2["bandType"];
  readonly start: Point2D;
  readonly end: Point2D;
  readonly bM?: number;
  readonly hM?: number;
  readonly femStiffnessContribution?: 0;
  readonly dwgProvenance?: DwgProvenanceV2 | null;
}

/**
 * Konstrüktif `BAND` bant kiriş yerleştirir (`45 cm` varsayılan).
 * `femStiffnessContribution === 0` değişmezini zorunlu kılar ve normal kiriş/çerçeve
 * listesinden (`doc.graph.beams`) kesin olarak yalıtır.
 */
export function placeBandBeamConstructive(
  bus: CommandBus,
  input: PlaceBandBeamInput,
): BandBeamEntityV2 {
  const doc = bus.getWorkingDraft();
  if (doc.graph.beams.some((b) => b.id === input.id)) {
    throw new Error(
      `Bant kiriş kimliği ("${input.id}") mevcut bir normal kirişle çakışıyor; BAND elemanları normal kiriş listesinden kesin yalıtılır.`,
    );
  }

  const lengthM = Math.hypot(input.end.x - input.start.x, input.end.y - input.start.y);
  if (!Number.isFinite(lengthM) || lengthM < 1e-6) {
    throw new Error(`Bant kiriş uzunluğu pozitif olmalıdır (${input.name}).`);
  }

  const bM = input.bM ?? DEFAULT_BAND_BEAM_WIDTH_M;
  const hM = input.hM ?? DEFAULT_BAND_BEAM_HEIGHT_M;
  if (!Number.isFinite(bM) || bM <= 0 || !Number.isFinite(hM) || hM <= 0) {
    throw new Error(`Bant kiriş kesit boyutları pozitif olmalıdır (${input.name}).`);
  }

  const stiffnessValue: number = input.femStiffnessContribution ?? 0;
  if (stiffnessValue !== 0) {
    throw new Error(
      `Bant kiriş (BAND) FEM rijitlik katkısı kesinlikle 0 olmalıdır; verilen: ${stiffnessValue}.`,
    );
  }

  const defaultMaterialId =
    doc.graph.materials.find((m) => m.kind === "concrete")?.id ?? "mat-c25";

  const band: BandBeamEntityV2 = {
    id: input.id,
    nativeId: null,
    kind: "band",
    bandType: input.bandType ?? "outer",
    name: input.name,
    floorId: input.floorId,
    materialId: input.materialId ?? defaultMaterialId,
    layer: input.layer ?? "Bant Kiriş",
    start: { x: normalizeZero(input.start.x), y: normalizeZero(input.start.y) },
    end: { x: normalizeZero(input.end.x), y: normalizeZero(input.end.y) },
    bM,
    hM,
    femStiffnessContribution: 0,
    rebarLockDS: { mode: "auto" },
    dwgProvenance: input.dwgProvenance ?? null,
  };

  bus.applyCommand({ type: "UpsertEntity", entity: band });
  return bus.getWorkingDraft().graph.bandBeams.find((b) => b.id === band.id)!;
}

// ---------------------------------------------------------------------------
// 4. Tek-Rota Bölme Duvarı Yükü (N5 Çift Yük Koruması: DW | 10580 | 10030)
// ---------------------------------------------------------------------------

export type PartitionWallLoadRouteChoice = "DW" | "10580" | "10030";

interface PartitionWallLoadBaseInput {
  readonly causeId: string;
  readonly name: string;
  readonly floorId: string;
  readonly targetEntityId: string;
}

export interface PartitionWallLoadDWInput extends PartitionWallLoadBaseInput {
  readonly route: "DW";
  readonly areaLoadKnM2: number;
}

export interface PartitionWallLoad10580Input extends PartitionWallLoadBaseInput {
  readonly route: "10580";
  readonly wallHeightM: number;
  readonly unitWeightKnM2: number;
}

export interface PartitionWallLoad10030Input extends PartitionWallLoadBaseInput {
  readonly route: "10030";
  readonly lineLoadKnPerM: number;
  readonly lineSegmentM: { readonly start: Point2D; readonly end: Point2D };
}

export type PartitionWallLoadRoutePayload =
  | PartitionWallLoadDWInput
  | PartitionWallLoad10580Input
  | PartitionWallLoad10030Input;

export type AssignPartitionWallLoadInput = PartitionWallLoadRoutePayload & {
  readonly loadId: string;
};

export type SwitchPartitionWallLoadRouteInput = PartitionWallLoadRoutePayload & {
  readonly nextLoadId: string;
};

export interface PartitionWallLoadAssignmentResult {
  readonly route: PartitionWallLoadRouteChoice;
  readonly load: LoadEntityV2;
  readonly updatedBeamId: string | null;
}

export interface SwitchPartitionWallLoadRouteResult {
  readonly causeId: string;
  readonly previousRoute: PartitionWallLoadRouteChoice | null;
  readonly nextRoute: PartitionWallLoadRouteChoice;
  readonly removedLoadIds: readonly string[];
  readonly load: LoadEntityV2;
}

function mapDocRouteToChoice(route: LoadRouteV2): PartitionWallLoadRouteChoice | null {
  if (route === "dw_override") return "DW";
  if (route === "10580") return "10580";
  if (route === "10030") return "10030";
  return null;
}

function buildCommandsForPartitionRoute(
  doc: ReturnType<CommandBus["getWorkingDraft"]>,
  loadId: string,
  payload: PartitionWallLoadRoutePayload,
): {
  readonly load: LoadEntityV2;
  readonly extraCommands: readonly DocumentCommandV2[];
  readonly updatedBeamId: string | null;
} {
  if (!payload.causeId.trim()) {
    throw new Error("Bölme duvarı yükü için geçerli bir fiziksel neden kimliği (causeId) zorunludur.");
  }

  if (payload.route === "DW") {
    const slab = doc.graph.slabs.find((s) => s.id === payload.targetEntityId);
    if (!slab) {
      throw new Error(`DW bölme duvarı yükü için hedef döşeme bulunamadı: ${payload.targetEntityId}.`);
    }
    if (!Number.isFinite(payload.areaLoadKnM2) || payload.areaLoadKnM2 <= 0) {
      throw new Error(`DW yayılı bölme duvarı yükü pozitif olmalıdır (${payload.causeId}).`);
    }
    const load: LoadEntityV2 = {
      id: loadId,
      kind: "load",
      name: payload.name,
      floorId: payload.floorId,
      route: "dw_override",
      causeId: payload.causeId,
      loadCase: "G",
      targetEntityId: slab.id,
      magnitudeSI: knownFact(payload.areaLoadKnM2, "user", "accepted", ["partition-wall:DW"]),
      unitSI: "kN/m²",
    };
    return { load, extraCommands: [], updatedBeamId: null };
  }

  if (payload.route === "10580") {
    const beam = doc.graph.beams.find((b) => b.id === payload.targetEntityId);
    if (!beam) {
      throw new Error(`10580 duvar yükü için hedef kiriş bulunamadı: ${payload.targetEntityId}.`);
    }
    if (!Number.isFinite(payload.wallHeightM) || payload.wallHeightM <= 0) {
      throw new Error(`10580 duvar yüksekliği pozitif olmalıdır (${payload.causeId}).`);
    }
    if (!Number.isFinite(payload.unitWeightKnM2) || payload.unitWeightKnM2 <= 0) {
      throw new Error(`10580 duvar birim alan ağırlığı pozitif olmalıdır (${payload.causeId}).`);
    }
    const lineLoadKnPerM = payload.wallHeightM * payload.unitWeightKnM2;
    const load: LoadEntityV2 = {
      id: loadId,
      kind: "load",
      name: payload.name,
      floorId: payload.floorId,
      route: "10580",
      causeId: payload.causeId,
      loadCase: "G",
      targetEntityId: beam.id,
      magnitudeSI: knownFact(lineLoadKnPerM, "user", "accepted", ["partition-wall:10580"]),
      unitSI: "kN/m",
    };
    const updatedBeam: BeamEntityV2 = {
      ...beam,
      wallLoadSpec: {
        causeId: payload.causeId,
        wallHeightM: payload.wallHeightM,
        unitWeightKnM2: payload.unitWeightKnM2,
        lineLoadKnPerM,
      },
    };
    return {
      load,
      extraCommands: [{ type: "UpsertEntity", entity: updatedBeam }],
      updatedBeamId: beam.id,
    };
  }

  // route === "10030"
  const slab = doc.graph.slabs.find((s) => s.id === payload.targetEntityId);
  if (!slab) {
    throw new Error(`10030 çizgisel yükü için hedef döşeme bulunamadı: ${payload.targetEntityId}.`);
  }
  if (!Number.isFinite(payload.lineLoadKnPerM) || payload.lineLoadKnPerM <= 0) {
    throw new Error(`10030 çizgisel döşeme yükü pozitif olmalıdır (${payload.causeId}).`);
  }
  const segLen = Math.hypot(
    payload.lineSegmentM.end.x - payload.lineSegmentM.start.x,
    payload.lineSegmentM.end.y - payload.lineSegmentM.start.y,
  );
  if (!Number.isFinite(segLen) || segLen < 1e-6) {
    throw new Error(`10030 çizgisel döşeme yükü çizgi uzunluğu pozitif olmalıdır (${payload.causeId}).`);
  }
  const load: LoadEntityV2 = {
    id: loadId,
    kind: "load",
    name: payload.name,
    floorId: payload.floorId,
    route: "10030",
    causeId: payload.causeId,
    loadCase: "G",
    targetEntityId: slab.id,
    magnitudeSI: knownFact(payload.lineLoadKnPerM, "user", "accepted", ["partition-wall:10030"]),
    unitSI: "kN/m",
    lineSegmentM: {
      start: {
        x: normalizeZero(payload.lineSegmentM.start.x),
        y: normalizeZero(payload.lineSegmentM.start.y),
      },
      end: {
        x: normalizeZero(payload.lineSegmentM.end.x),
        y: normalizeZero(payload.lineSegmentM.end.y),
      },
    },
  };
  return { load, extraCommands: [], updatedBeamId: null };
}

/**
 * Bir fiziksel bölme duvarını (`causeId`) yalnız TEK rotadan (`"DW"` | `"10580"` | `"10030"`)
 * yükler. Aynı `causeId` belgede başka bir rotada zaten kayıtlıysa çift yüklemeyi (`N5`) reddeder.
 */
export function assignPartitionWallLoadSingleRoute(
  bus: CommandBus,
  input: AssignPartitionWallLoadInput,
): PartitionWallLoadAssignmentResult {
  const doc = bus.getWorkingDraft();
  if (!input.causeId.trim()) {
    throw new Error("Bölme duvarı yükü için geçerli bir fiziksel neden kimliği (causeId) zorunludur.");
  }

  const existingLoad = doc.graph.loads.find((l) => l.causeId === input.causeId);
  if (existingLoad) {
    throw new Error(
      `Çift yük koruması (N5): "${input.causeId}" fiziksel bölme duvarı zaten "${existingLoad.route}" rotasıyla ("${existingLoad.id}") tanımlı; ikinci rota (${input.route}) eklenemez.`,
    );
  }
  const existingBeamSpec = doc.graph.beams.find(
    (b) => b.wallLoadSpec?.causeId === input.causeId,
  );
  if (existingBeamSpec) {
    throw new Error(
      `Çift yük koruması (N5): "${input.causeId}" fiziksel bölme duvarı zaten "${existingBeamSpec.name}" kirişinde 10580 yükü olarak tanımlı.`,
    );
  }

  const built = buildCommandsForPartitionRoute(doc, input.loadId, input);
  const commands: DocumentCommandV2[] = [
    ...built.extraCommands,
    { type: "UpsertEntity", entity: built.load },
  ];

  bus.applyCommand({
    type: "BatchCommands",
    label: `Tek-rota bölme duvarı yükü (${input.route} · ${input.causeId})`,
    commands,
  });

  const committedLoad = bus.getWorkingDraft().graph.loads.find((l) => l.id === built.load.id)!;
  return {
    route: input.route,
    load: committedLoad,
    updatedBeamId: built.updatedBeamId,
  };
}

/**
 * Mevcut bir fiziksel bölme duvarı yükünün (`causeId`) rotasını (`DW` ↔ `10580` ↔ `10030`)
 * eski rota kayıtlarını ve kiriş `wallLoadSpec` bağını tamamen temizleyerek TEK atomik
 * `BatchCommands` içinde değiştirir.
 */
export function switchPartitionWallLoadRoute(
  bus: CommandBus,
  input: SwitchPartitionWallLoadRouteInput,
): SwitchPartitionWallLoadRouteResult {
  const doc = bus.getWorkingDraft();
  const built = buildCommandsForPartitionRoute(doc, input.nextLoadId, input);

  const existingLoads = doc.graph.loads.filter((l) => l.causeId === input.causeId);
  const previousRoute: PartitionWallLoadRouteChoice | null =
    existingLoads.length > 0 ? mapDocRouteToChoice(existingLoads[0]!.route) : null;

  const commands: DocumentCommandV2[] = [];

  // 1. Aynı causeId'ye bağlı eski yükleri kaldır
  for (const oldLoad of existingLoads) {
    commands.push({ type: "RemoveEntity", kind: "load", entityId: oldLoad.id });
  }

  // 2. Aynı causeId'yi taşıyan eski kirişlerin wallLoadSpec'ini temizle (yeni hedef kiriş hariç)
  for (const beam of doc.graph.beams) {
    if (beam.wallLoadSpec?.causeId === input.causeId && beam.id !== built.updatedBeamId) {
      const cleanedBeam: BeamEntityV2 = {
        ...beam,
        wallLoadSpec: null,
      };
      commands.push({ type: "UpsertEntity", entity: cleanedBeam });
    }
  }

  // 3. Yeni rota yükünü ve gerekiyorsa yeni kiriş wallLoadSpec'ini yaz
  commands.push(...built.extraCommands);
  commands.push({ type: "UpsertEntity", entity: built.load });

  bus.applyCommand({
    type: "BatchCommands",
    label: `Bölme duvarı yük rotası geçişi (${previousRoute ?? "yok"} → ${input.route} · ${input.causeId})`,
    commands,
  });

  const committedLoad = bus.getWorkingDraft().graph.loads.find((l) => l.id === built.load.id)!;
  return {
    causeId: input.causeId,
    previousRoute,
    nextRoute: input.route,
    removedLoadIds: existingLoads.map((l) => l.id),
    load: committedLoad,
  };
}
