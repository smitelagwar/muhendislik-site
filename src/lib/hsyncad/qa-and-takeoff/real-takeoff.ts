import {
  canonicalJson,
  computeDocumentHashes,
  type BeamEndConnectionV2,
  type BeamEntityV2,
  type ColumnEntityV2,
  type ContinuousFoundationV2,
  type FloorV2,
  type HorizontalOpeningEntityV2,
  type HsyncadDocumentV2,
  type IsolatedFoundationV2,
  type Point2D,
  type ShearWallEntityV2,
  type ShearWallOpeningEntityV2,
  type SlabEntityV2,
  type WorldLockedFaceV2,
} from "../document-v2";

/**
 * Gerçek Net Metraj Motoru (`m³` Beton, `m²` Kalıp, `kg` & `kg/m³` Donatı, Opsiyonel `TL` Maliyet)
 *
 * Referans: `01-metraj-rapor-ayarlari.json` (ideCAD Metraj Rapor Ayarları kapsamı)
 * Özellikler:
 * - Kolon (dikdörtgen / daire / poligon), perde (v=0 kapı + v>0 pencere boşluk düşümü),
 *   kiriş (kolon/perde/ana kiriş düğüm noktası bindirme düşümü -> net açıklık),
 *   döşeme (plak/nervür/kaset/konsol/düşük + tip-13 boşluk düşümü),
 *   temeller (radye + tip-13 radye boşluğu, sürekli, tekil, bağ kirişi),
 *   bant kiriş ve merdiven (basamak + plak net hacmi).
 * - Donatı kaynağı: `analysisCache` + `physicsHash` eşleşen kesin F9 verisi varsa
 *   `"f9-dogrulanmis"`, değilse şeffaf `"on-tahmin"` etiketi ve Ø8/Ø10/Ø14 çap kırılımı.
 */

export type TakeoffElementCategory =
  | "slab"
  | "ribbedSlab"
  | "waffleSlab"
  | "bandBeam"
  | "beam"
  | "shearWall"
  | "column"
  | "raft"
  | "continuousFoundation"
  | "isolatedFoundation"
  | "tieBeam"
  | "stair";

export const TAKEOFF_CATEGORY_LABELS_TR: Readonly<Record<TakeoffElementCategory, string>> = {
  slab: "Döşemeler",
  ribbedSlab: "Nervürler",
  waffleSlab: "Kasetler",
  bandBeam: "Bant kirişler",
  beam: "Kirişler",
  shearWall: "Perdeler",
  column: "Kolonlar",
  raft: "Radyeler",
  continuousFoundation: "Sürekli temeller",
  isolatedFoundation: "Tekil temeller",
  tieBeam: "Bağ kirişleri",
  stair: "Merdivenler",
};

export type TakeoffRebarSource = "f9-dogrulanmis" | "on-tahmin";

export type TakeoffGroupingMode =
  | "byFloor"
  | "byElement"
  | "byFloorAndElement"
  | "byElementAndFloor"
  | "detailed";

export interface F9VerifiedRebarData {
  readonly physicsHash: string;
  /** Eleman ID -> { çapMm: ağırlıkKg } */
  readonly byElementId: Readonly<Record<string, Readonly<Record<number, number>>>>;
  /** Opsiyonel kategori bazlı kesin F9 donatı dağılımı ({ çapMm: ağırlıkKg }) */
  readonly byCategory?: Readonly<
    Partial<Record<TakeoffElementCategory, Readonly<Record<number, number>>>>
  >;
}

export interface TakeoffUnitPricesTl {
  readonly concretePerM3Tl: number;
  readonly formworkPerM2Tl: number;
  readonly rebarPerKgTl: number;
  /** İsteğe bağlı çap bazlı birim fiyat override (TL/kg) */
  readonly rebarByDiameterPerKgTl?: Readonly<Record<number, number>>;
}

export interface RealTakeoffOptions {
  /** Taze F9 analizinden gelen kesin donatı metrajı */
  f9VerifiedRebar?: F9VerifiedRebarData;
  /** İsteğe bağlı TL birim fiyatları */
  unitPricesTl?: TakeoffUnitPricesTl;
  /** Bant kiriş beton hacmi döşeme dışında ayrıca sayılsın mı? (Varsayılan: false — çift sayım önlenir) */
  includeBandBeamConcrete?: boolean;
  /** Nervür döşeme beton doluluk oranı (varsayılan: 0.55) */
  ribbedConcreteFillRatio?: number;
  /** Kaset döşeme beton doluluk oranı (varsayılan: 0.62) */
  waffleConcreteFillRatio?: number;
  /** Şablon merdivenlerde varsayılan kol genişliği (m, varsayılan: 1.20) */
  defaultStairWidthM?: number;
  /** Sürekli temel ampatman kanat/pabuç yüksekliği (m, varsayılan: 0.20; gövde yüksekliği ile sınırlanır) */
  continuousFootingWingHeightM?: number;
}

export interface TakeoffElementLine {
  readonly elementId: string;
  readonly name: string;
  readonly floorId: string;
  readonly floorName: string;
  readonly category: TakeoffElementCategory;
  readonly categoryLabelTr: string;
  readonly grossConcreteM3: number;
  readonly deductedOpeningVolumeM3: number;
  readonly deductedNodeOverlapVolumeM3: number;
  readonly concreteM3: number;
  readonly formworkM2: number;
  readonly rebarKg: number;
  readonly rebarRatioKgPerM3: number;
  readonly byDiameterKg: Readonly<Record<number, number>>;
  readonly rebarSource: TakeoffRebarSource;
}

export interface TakeoffAggregateRow {
  readonly key: string;
  readonly labelTr: string;
  readonly elementCount: number;
  readonly grossConcreteM3: number;
  readonly deductedOpeningVolumeM3: number;
  readonly deductedNodeOverlapVolumeM3: number;
  readonly concreteM3: number;
  readonly formworkM2: number;
  readonly rebarKg: number;
  readonly rebarRatioKgPerM3: number;
  readonly byDiameterKg: Readonly<Record<number, number>>;
}

export interface TakeoffCostSummaryTl {
  readonly concreteTl: number;
  readonly formworkTl: number;
  readonly rebarTl: number;
  readonly totalTl: number;
}

export interface RealTakeoffReport {
  readonly documentId: string;
  readonly documentName: string;
  readonly revision: number;
  readonly physicsHash: string;
  readonly rebarSource: TakeoffRebarSource;
  readonly rebarSourceLabelTr: string;
  readonly elements: readonly TakeoffElementLine[];
  readonly byFloor: readonly TakeoffAggregateRow[];
  readonly byCategory: readonly TakeoffAggregateRow[];
  /** Tüm elemanları (merdiven betonu dahil) içeren ham bina toplamı */
  readonly buildingTotal: TakeoffAggregateRow;
  /** ideCAD 11.28 Beton Metraj tablosu kapsamı (merdiven betonu hariç; donatı toplamı merdiveni içerir) */
  readonly idecadConcreteTableTotalM3: number;
  /** ideCAD 11.28 Kalıp Metraj tablosu kapsamı (merdiven kalıbı hariç) */
  readonly idecadFormworkTableTotalM2: number;
  /** Bina toplamına dahil edilip ideCAD Beton Metraj tablosundan hariç tutulan merdiven betonu [m³] */
  readonly stairConcreteExcludedFromIdecadTableM3: number;
  /** Kapsam ve merdiven şeffaflık açıklaması */
  readonly scopeNoteTr: string;
  readonly costSummaryTl: TakeoffCostSummaryTl | null;
}

export interface TakeoffReportFormatSettings {
  includeFormwork?: boolean;
  includeConcrete?: boolean;
  includeRebar?: boolean;
  includeTotal?: boolean;
  groupingMode?: TakeoffGroupingMode;
  includedCategories?: readonly TakeoffElementCategory[];
}

// ---------- Yardımcılar ----------

function round4(value: number): number {
  const r = Number(value.toFixed(4));
  return Object.is(r, -0) ? 0 : r;
}

function round2(value: number): number {
  const r = Number(value.toFixed(2));
  return Object.is(r, -0) ? 0 : r;
}

function sortById<T extends { id: string }>(items: readonly T[]): T[] {
  return [...items].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
}

function polygonArea(points: readonly Point2D[]): number {
  if (points.length < 3) {
    return 0;
  }
  let sum = 0;
  for (let i = 0; i < points.length; i++) {
    const a = points[i]!;
    const b = points[(i + 1) % points.length]!;
    sum += a.x * b.y - b.x * a.y;
  }
  return Math.abs(0.5 * sum);
}

function polygonPerimeter(points: readonly Point2D[]): number {
  if (points.length < 2) {
    return 0;
  }
  let p = 0;
  for (let i = 0; i < points.length; i++) {
    const a = points[i]!;
    const b = points[(i + 1) % points.length]!;
    p += Math.hypot(b.x - a.x, b.y - a.y);
  }
  return p;
}

interface BBox2D {
  readonly minX: number;
  readonly maxX: number;
  readonly minY: number;
  readonly maxY: number;
}

function computePolygonBBox(points: readonly Point2D[]): BBox2D | null {
  if (points.length < 3) {
    return null;
  }
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const p of points) {
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.y > maxY) maxY = p.y;
  }
  return { minX, maxX, minY, maxY };
}

function bboxesOverlap(a: BBox2D, b: BBox2D, eps = 1e-6): boolean {
  return (
    a.maxX >= b.minX - eps &&
    b.maxX >= a.minX - eps &&
    a.maxY >= b.minY - eps &&
    b.maxY >= a.minY - eps
  );
}

/**
 * Doğrusal bir elemanın (kiriş/perde) `worldLockedFace` tanımlıysa gerçek dünya yüzünden
 * çözülen merkez kaçıklığını (yerel sol normal yönünde), aksi halde `eccentricityM` değerini döndürür.
 */
function resolveLinearCenterEccentricityM(
  start: Point2D,
  end: Point2D,
  widthM: number,
  eccentricityM: number,
  worldLockedFace: WorldLockedFaceV2 | null,
): number {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const len = Math.hypot(dx, dy);
  if (len >= 1e-8 && worldLockedFace) {
    const nLx = -dy / len;
    const nLy = dx / len;
    const nwLen = Math.hypot(worldLockedFace.normalWorld.x, worldLockedFace.normalWorld.y);
    if (nwLen >= 1e-8) {
      const nwx = worldLockedFace.normalWorld.x / nwLen;
      const nwy = worldLockedFace.normalWorld.y / nwLen;
      const dotSign = nLx * nwx + nLy * nwy;
      const startProjWorld = start.x * nwx + start.y * nwy;
      const deltaWorld = worldLockedFace.offsetFromOriginM - startProjWorld;
      if (Math.abs(dotSign) > 0.5) {
        const lateralOffsetM = dotSign > 0 ? deltaWorld : widthM - deltaWorld;
        return lateralOffsetM - widthM / 2;
      }
    }
  }
  return Number.isFinite(eccentricityM) ? eccentricityM : 0;
}

/**
 * Kolonun 2B dünya ayak izi poligonunu (`rect` + `worldLockedFaces`, `circle` 25-gen, `polygon`) üretir.
 * Döşeme-kolon bindirme düşümünde (`F5-C2` / `T-F9.1`) kolon köşelerinin çift sayımını önler.
 */
function resolveColumnFootprintPolygonM(col: ColumnEntityV2): readonly Point2D[] | null {
  const cos = Math.cos(col.rotationRad);
  const sin = Math.sin(col.rotationRad);
  let cx = col.position.x + col.eccentricityXM;
  let cy = col.position.y + col.eccentricityYM;

  if (col.sectionKind === "circle") {
    const radius = (col.diameterM ?? col.bM) / 2;
    if (!Number.isFinite(radius) || radius <= 1e-6) {
      return null;
    }
    const segments = 25;
    return Array.from({ length: segments }, (_, i) => {
      const angle = col.rotationRad + (i * 2 * Math.PI) / segments;
      return {
        x: cx + radius * Math.cos(angle),
        y: cy + radius * Math.sin(angle),
      };
    });
  }

  if (col.sectionKind === "polygon" && col.polygonPointsM && col.polygonPointsM.length >= 3) {
    return col.polygonPointsM.map((pt) => ({
      x: cx + pt.x * cos - pt.y * sin,
      y: cy + pt.x * sin + pt.y * cos,
    }));
  }

  const halfB = col.bM / 2;
  const halfH = col.hM / 2;
  if (!Number.isFinite(halfB) || !Number.isFinite(halfH) || halfB <= 1e-6 || halfH <= 1e-6) {
    return null;
  }

  if (col.worldLockedFaces?.alongB) {
    const lock = col.worldLockedFaces.alongB;
    const nLen = Math.hypot(lock.normalWorld.x, lock.normalWorld.y);
    if (nLen >= 1e-8) {
      const nx = lock.normalWorld.x / nLen;
      const ny = lock.normalWorld.y / nLen;
      const projHalf = Math.abs(nx * cos + ny * sin) * halfB + Math.abs(-nx * sin + ny * cos) * halfH;
      const shift = lock.offsetFromOriginM - (cx * nx + cy * ny + projHalf);
      cx += nx * shift;
      cy += ny * shift;
    }
  }
  if (col.worldLockedFaces?.alongH) {
    const lock = col.worldLockedFaces.alongH;
    const nLen = Math.hypot(lock.normalWorld.x, lock.normalWorld.y);
    if (nLen >= 1e-8) {
      const nx = lock.normalWorld.x / nLen;
      const ny = lock.normalWorld.y / nLen;
      const projHalf = Math.abs(nx * cos + ny * sin) * halfB + Math.abs(-nx * sin + ny * cos) * halfH;
      const shift = lock.offsetFromOriginM - (cx * nx + cy * ny + projHalf);
      cx += nx * shift;
      cy += ny * shift;
    }
  }

  const localCorners: readonly Point2D[] = [
    { x: -halfB, y: -halfH },
    { x: halfB, y: -halfH },
    { x: halfB, y: halfH },
    { x: -halfB, y: halfH },
  ];
  return localCorners.map((pt) => ({
    x: cx + pt.x * cos - pt.y * sin,
    y: cy + pt.x * sin + pt.y * cos,
  }));
}

/**
 * Bir 2B poligonun `P(u) = origin + u * dir` doğrusu boyunca içinde kalan 1B `u` aralıklarını hesaplar.
 */
function scanPolygonUIntervalsAlongLine(
  poly: readonly Point2D[],
  origin: Point2D,
  dir: Point2D,
): Interval1D[] {
  const n = poly.length;
  if (n < 3) {
    return [];
  }
  const nx = -dir.y;
  const ny = dir.x;
  const us: number[] = [];

  for (let i = 0; i < n; i++) {
    const a = poly[i]!;
    const b = poly[(i + 1) % n]!;
    const va = (a.x - origin.x) * nx + (a.y - origin.y) * ny;
    const vb = (b.x - origin.x) * nx + (b.y - origin.y) * ny;
    const crosses = (va <= 0 && vb > 0) || (vb <= 0 && va > 0);
    if (!crosses) {
      continue;
    }
    const t = -va / (vb - va);
    const ix = a.x + t * (b.x - a.x);
    const iy = a.y + t * (b.y - a.y);
    us.push((ix - origin.x) * dir.x + (iy - origin.y) * dir.y);
  }

  if (us.length < 2) {
    return [];
  }
  us.sort((u, v) => u - v);
  const intervals: Interval1D[] = [];
  for (let i = 0; i + 1 < us.length; i += 2) {
    const lo = us[i]!;
    const hi = us[i + 1]!;
    if (hi - lo > 1e-9) {
      intervals.push([lo, hi]);
    }
  }
  return mergeIntervals1D(intervals);
}

interface WeightedInterval1D {
  readonly start: number;
  readonly end: number;
  readonly weight: number;
}

/**
 * Birden fazla ağırlıklı 1B aralığın (`[u0, u1], weight`) birleşiminde her alt segmentte
 * maksimum ağırlığı alarak toplam `∫ max(weight) du` integralini çift sayım olmadan hesaplar.
 */
function integrateMaxWeightedIntervals1D(segments: readonly WeightedInterval1D[]): number {
  if (segments.length === 0) {
    return 0;
  }
  const coords: number[] = [];
  for (const seg of segments) {
    if (seg.end > seg.start + 1e-9 && seg.weight > 1e-9) {
      coords.push(seg.start, seg.end);
    }
  }
  if (coords.length < 2) {
    return 0;
  }
  coords.sort((a, b) => a - b);
  const xs: number[] = [];
  for (const c of coords) {
    if (xs.length === 0 || c - xs[xs.length - 1]! > 1e-9) {
      xs.push(c);
    }
  }
  let area = 0;
  for (let i = 0; i + 1 < xs.length; i++) {
    const a = xs[i]!;
    const b = xs[i + 1]!;
    const mid = 0.5 * (a + b);
    let maxW = 0;
    for (const seg of segments) {
      if (seg.start <= mid && seg.end >= mid && seg.weight > maxW) {
        maxW = seg.weight;
      }
    }
    area += (b - a) * maxW;
  }
  return area;
}

function computeIntervalOverlapZ(topA: number, botA: number, topB: number, botB: number): number {
  return Math.max(0, Math.min(topA, topB) - Math.max(botA, botB));
}

/**
 * Kirişin net açıklığı boyunca sol ve sağ yan yüzlerine temas eden döşemelerin
 * düşey kesişim alanını (`m²`) hesaplar (`T-F9.1`).
 * - Dış kirişte yalnız döşemeli yan yüzden `t_slab`, iç kirişte her iki yüzden `t_slab` düşülür.
 * - Kısmi temas, merdiven boşluğu kenarı ve farklı kalınlıklı komşu döşemelerde çift düşüm yapmaz.
 * - Ters kirişte (`isInverted=true`) veya düşük döşemede gerçek Z-aralığı kesişimini kullanır.
 */
function computeBeamSideSlabFormworkDeductionM2(
  beam: BeamEntityV2,
  centerEccM: number,
  startDedM: number,
  endDedM: number,
  floorSlabs: readonly SlabEntityV2[],
  slabOpeningsByHost: ReadonlyMap<string, readonly HorizontalOpeningEntityV2[]>,
): number {
  if (floorSlabs.length === 0) {
    return 0;
  }
  const dx = beam.end.x - beam.start.x;
  const dy = beam.end.y - beam.start.y;
  const grossLenM = Math.hypot(dx, dy);
  const uStart = startDedM;
  const uEnd = grossLenM - endDedM;
  if (!Number.isFinite(grossLenM) || grossLenM <= 1e-6 || uEnd <= uStart + 1e-6) {
    return 0;
  }
  const dir: Point2D = { x: dx / grossLenM, y: dy / grossLenM };
  const nx = -dir.y;
  const ny = dir.x;

  const beamTopZ = beam.isInverted ? beam.topOffsetM + beam.hM : beam.topOffsetM;
  const beamBotZ = beam.isInverted ? beam.topOffsetM : beam.topOffsetM - beam.hM;
  const probeEpsM = 0.02;
  const netSpan: readonly Interval1D[] = [[uStart, uEnd]];

  let totalDedM2 = 0;
  const sideProbeOffsets: readonly number[] = [
    centerEccM + beam.bM * 0.5 + probeEpsM,
    centerEccM - beam.bM * 0.5 - probeEpsM,
  ];

  for (const sideOff of sideProbeOffsets) {
    const origin: Point2D = {
      x: beam.start.x + nx * sideOff,
      y: beam.start.y + ny * sideOff,
    };
    const weightedSegs: WeightedInterval1D[] = [];

    for (const slab of floorSlabs) {
      const slabTopZ = slab.topOffsetM;
      const slabBotZ = slab.topOffsetM - slab.thicknessM;
      const overlapZ = computeIntervalOverlapZ(beamTopZ, beamBotZ, slabTopZ, slabBotZ);
      if (overlapZ <= 1e-6) {
        continue;
      }

      let hitU = intersectIntervals1D(
        scanPolygonUIntervalsAlongLine(slab.contour, origin, dir),
        netSpan,
      );
      if (hitU.length === 0) {
        continue;
      }

      const ops = slabOpeningsByHost.get(slab.id);
      if (ops && ops.length > 0) {
        const holeRaw: Interval1D[] = [];
        for (const op of ops) {
          for (const seg of scanPolygonUIntervalsAlongLine(op.polygonM, origin, dir)) {
            holeRaw.push(seg);
          }
        }
        if (holeRaw.length > 0) {
          hitU = subtractIntervals1D(hitU, mergeIntervals1D(holeRaw));
        }
      }

      for (const [a, b] of hitU) {
        weightedSegs.push({ start: a, end: b, weight: overlapZ });
      }
    }

    totalDedM2 += integrateMaxWeightedIntervals1D(weightedSegs);
  }

  return totalDedM2;
}

/**
 * Perde yan yüzlerinden herhangi birine temas eden aynı kattaki döşemenin düşey kalınlık
 * düşümünü (`m`) hesaplar (`T-F9.1`).
 * - Perdeye temas eden döşeme varsa (P4 P03, P7 P1, K5 P1/P2) perde kalıp yüksekliği `H - t_slab` olur.
 * - Döşeme yoksa (P3 tamamı, P7 merdiven gözündeki P2) tam kat yüksekliği `H` korunur.
 */
function computeWallAdjacentSlabDeductionHeightM(
  wall: ShearWallEntityV2,
  centerEccM: number,
  wallHeightM: number,
  floorSlabs: readonly SlabEntityV2[],
  slabOpeningsByHost: ReadonlyMap<string, readonly HorizontalOpeningEntityV2[]>,
): number {
  if (floorSlabs.length === 0 || wallHeightM <= 1e-6) {
    return 0;
  }
  const dx = wall.end.x - wall.start.x;
  const dy = wall.end.y - wall.start.y;
  const lenM = Math.hypot(dx, dy);
  if (!Number.isFinite(lenM) || lenM <= 1e-6) {
    return 0;
  }
  const dir: Point2D = { x: dx / lenM, y: dy / lenM };
  const nx = -dir.y;
  const ny = dir.x;
  const wallTopZ = wall.topOffsetM;
  const wallBotZ = wall.topOffsetM - wallHeightM;
  const probeEpsM = 0.02;
  const wallSpan: readonly Interval1D[] = [[0, lenM]];
  const sideProbeOffsets: readonly number[] = [
    centerEccM + wall.thicknessM * 0.5 + probeEpsM,
    centerEccM - wall.thicknessM * 0.5 - probeEpsM,
  ];

  let maxOverlapZ = 0;
  for (const sideOff of sideProbeOffsets) {
    const origin: Point2D = {
      x: wall.start.x + nx * sideOff,
      y: wall.start.y + ny * sideOff,
    };
    for (const slab of floorSlabs) {
      const slabTopZ = slab.topOffsetM;
      const slabBotZ = slab.topOffsetM - slab.thicknessM;
      const overlapZ = computeIntervalOverlapZ(wallTopZ, wallBotZ, slabTopZ, slabBotZ);
      if (overlapZ <= maxOverlapZ + 1e-9) {
        continue;
      }
      let hitU = intersectIntervals1D(
        scanPolygonUIntervalsAlongLine(slab.contour, origin, dir),
        wallSpan,
      );
      if (hitU.length === 0) {
        continue;
      }
      const ops = slabOpeningsByHost.get(slab.id);
      if (ops && ops.length > 0) {
        const holeRaw: Interval1D[] = [];
        for (const op of ops) {
          for (const seg of scanPolygonUIntervalsAlongLine(op.polygonM, origin, dir)) {
            holeRaw.push(seg);
          }
        }
        if (holeRaw.length > 0) {
          hitU = subtractIntervals1D(hitU, mergeIntervals1D(holeRaw));
        }
      }
      let contactLenM = 0;
      for (const [a, b] of hitU) {
        contactLenM += b - a;
      }
      if (contactLenM > 0.05) {
        maxOverlapZ = overlapZ;
      }
    }
  }

  return Math.min(wallHeightM, maxOverlapZ);
}

/**
 * Doğrusal bir kiriş veya perdenin 2B ayak izi dikdörtgenini (düğüm düşümleri ve kaçıklık dahil) oluşturur.
 */
function buildLinearFootprintRect(
  start: Point2D,
  end: Point2D,
  widthM: number,
  eccentricityM: number,
  startDedM: number,
  endDedM: number,
): readonly Point2D[] | null {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const grossLen = Math.hypot(dx, dy);
  const netLen = grossLen - startDedM - endDedM;
  if (!Number.isFinite(grossLen) || grossLen <= 1e-6 || netLen <= 1e-6 || widthM <= 1e-6) {
    return null;
  }
  const tx = dx / grossLen;
  const ty = dy / grossLen;
  const nx = -ty;
  const ny = tx;

  const p0x = start.x + tx * startDedM;
  const p0y = start.y + ty * startDedM;
  const p1x = start.x + tx * (grossLen - endDedM);
  const p1y = start.y + ty * (grossLen - endDedM);

  const offLo = eccentricityM - widthM / 2;
  const offHi = eccentricityM + widthM / 2;

  return [
    { x: p0x + nx * offLo, y: p0y + ny * offLo },
    { x: p1x + nx * offLo, y: p1y + ny * offLo },
    { x: p1x + nx * offHi, y: p1y + ny * offHi },
    { x: p0x + nx * offHi, y: p0y + ny * offHi },
  ];
}

type Interval1D = readonly [number, number];

function mergeIntervals1D(raw: readonly Interval1D[]): Interval1D[] {
  if (raw.length === 0) {
    return [];
  }
  const sorted = [...raw]
    .filter(([a, b]) => b - a > 1e-12)
    .sort((u, v) => (u[0] !== v[0] ? u[0] - v[0] : u[1] - v[1]));
  if (sorted.length === 0) {
    return [];
  }
  const merged: Interval1D[] = [sorted[0]!];
  for (let i = 1; i < sorted.length; i++) {
    const cur = sorted[i]!;
    const last = merged[merged.length - 1]!;
    if (cur[0] <= last[1] + 1e-12) {
      merged[merged.length - 1] = [last[0], Math.max(last[1], cur[1])];
    } else {
      merged.push(cur);
    }
  }
  return merged;
}

function intersectIntervals1D(
  aList: readonly Interval1D[],
  bList: readonly Interval1D[],
): Interval1D[] {
  const out: Interval1D[] = [];
  let i = 0;
  let j = 0;
  while (i < aList.length && j < bList.length) {
    const a = aList[i]!;
    const b = bList[j]!;
    const lo = Math.max(a[0], b[0]);
    const hi = Math.min(a[1], b[1]);
    if (hi - lo > 1e-12) {
      out.push([lo, hi]);
    }
    if (a[1] < b[1]) {
      i++;
    } else {
      j++;
    }
  }
  return out;
}

function subtractIntervals1D(
  baseList: readonly Interval1D[],
  cutList: readonly Interval1D[],
): Interval1D[] {
  if (baseList.length === 0 || cutList.length === 0) {
    return [...baseList];
  }
  const out: Interval1D[] = [];
  for (const [b0, b1] of baseList) {
    let curStart = b0;
    for (const [c0, c1] of cutList) {
      if (c1 <= curStart + 1e-12) {
        continue;
      }
      if (c0 >= b1 - 1e-12) {
        break;
      }
      if (c0 > curStart + 1e-12) {
        out.push([curStart, c0]);
      }
      curStart = Math.max(curStart, c1);
      if (curStart >= b1 - 1e-12) {
        break;
      }
    }
    if (b1 > curStart + 1e-12) {
      out.push([curStart, b1]);
    }
  }
  return out;
}

function scanPolygonYIntervalsAtX(poly: readonly Point2D[], x: number): Interval1D[] {
  const ys: number[] = [];
  const n = poly.length;
  for (let i = 0; i < n; i++) {
    const a = poly[i]!;
    const b = poly[(i + 1) % n]!;
    const crosses = (a.x <= x && b.x > x) || (b.x <= x && a.x > x);
    if (!crosses) {
      continue;
    }
    const t = (x - a.x) / (b.x - a.x);
    ys.push(a.y + t * (b.y - a.y));
  }
  if (ys.length < 2) {
    return [];
  }
  ys.sort((u, v) => u - v);
  const intervals: Interval1D[] = [];
  for (let i = 0; i + 1 < ys.length; i += 2) {
    const lo = ys[i]!;
    const hi = ys[i + 1]!;
    if (hi - lo > 1e-12) {
      intervals.push([lo, hi]);
    }
  }
  return mergeIntervals1D(intervals);
}

function segmentIntersectionX(a1: Point2D, a2: Point2D, b1: Point2D, b2: Point2D): number | null {
  const dax = a2.x - a1.x;
  const day = a2.y - a1.y;
  const dbx = b2.x - b1.x;
  const dby = b2.y - b1.y;
  const denom = dax * dby - day * dbx;
  if (Math.abs(denom) <= 1e-12) {
    return null;
  }
  const dx = b1.x - a1.x;
  const dy = b1.y - a1.y;
  const t = (dx * dby - dy * dbx) / denom;
  const u = (dx * day - dy * dax) / denom;
  if (t >= -1e-9 && t <= 1 + 1e-9 && u >= -1e-9 && u <= 1 + 1e-9) {
    return a1.x + t * dax;
  }
  return null;
}

/**
 * Döşeme poligonunun aynı kattaki kiriş/perde 2B ayak izleriyle çakışan (ve Tip-13 boşluklar
 * dışında kalan) kesin 2B birleşim alanını X-süpürme çizgisiyle hesaplar (`F5-C2`).
 * - T/L/çapraz kiriş-perde kesişimlerinde çift düşüm yapmaz.
 * - Tip-13 döşeme boşluğu içinde kalan kısımları çift düşmez.
 */
function computeExactSlabMemberOverlapAreaM2(
  slabContour: readonly Point2D[],
  candidateMemberRects: readonly (readonly Point2D[])[],
  holePolygons: readonly (readonly Point2D[])[],
): number {
  const slabBox = computePolygonBBox(slabContour);
  if (!slabBox || candidateMemberRects.length === 0) {
    return 0;
  }

  const relevantMembers: Array<readonly Point2D[]> = [];
  for (const rect of candidateMemberRects) {
    const box = computePolygonBBox(rect);
    if (box && bboxesOverlap(slabBox, box)) {
      relevantMembers.push(rect);
    }
  }
  if (relevantMembers.length === 0) {
    return 0;
  }

  const relevantHoles: Array<readonly Point2D[]> = [];
  for (const hole of holePolygons) {
    const box = computePolygonBBox(hole);
    if (box && bboxesOverlap(slabBox, box)) {
      relevantHoles.push(hole);
    }
  }

  // Tüm poligonların kenarlarını topla ve kesin X kırılma noktalarını çıkar
  const allPolys: Array<readonly Point2D[]> = [slabContour, ...relevantMembers, ...relevantHoles];
  const edges: Array<readonly [Point2D, Point2D]> = [];
  const rawXs: number[] = [];

  for (const poly of allPolys) {
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i]!;
      const b = poly[(i + 1) % poly.length]!;
      rawXs.push(a.x);
      edges.push([a, b]);
    }
  }

  for (let i = 0; i < edges.length; i++) {
    const [a1, a2] = edges[i]!;
    const aMinX = Math.min(a1.x, a2.x);
    const aMaxX = Math.max(a1.x, a2.x);
    for (let j = i + 1; j < edges.length; j++) {
      const [b1, b2] = edges[j]!;
      if (Math.max(b1.x, b2.x) < aMinX - 1e-9 || Math.min(b1.x, b2.x) > aMaxX + 1e-9) {
        continue;
      }
      const ix = segmentIntersectionX(a1, a2, b1, b2);
      if (ix !== null && ix >= slabBox.minX - 1e-9 && ix <= slabBox.maxX + 1e-9) {
        rawXs.push(ix);
      }
    }
  }

  rawXs.sort((u, v) => u - v);
  const xs: number[] = [];
  for (const x of rawXs) {
    if (x < slabBox.minX - 1e-9 || x > slabBox.maxX + 1e-9) {
      continue;
    }
    if (xs.length === 0 || x - xs[xs.length - 1]! > 1e-9) {
      xs.push(x);
    }
  }

  let totalOverlapAreaM2 = 0;
  for (let k = 0; k + 1 < xs.length; k++) {
    const x0 = xs[k]!;
    const x1 = xs[k + 1]!;
    const dx = x1 - x0;
    if (dx <= 1e-9) {
      continue;
    }
    const xMid = 0.5 * (x0 + x1);

    const slabY = scanPolygonYIntervalsAtX(slabContour, xMid);
    if (slabY.length === 0) {
      continue;
    }

    const memberYRaw: Interval1D[] = [];
    for (const m of relevantMembers) {
      const mY = scanPolygonYIntervalsAtX(m, xMid);
      for (const seg of mY) {
        memberYRaw.push(seg);
      }
    }
    if (memberYRaw.length === 0) {
      continue;
    }
    const memberY = mergeIntervals1D(memberYRaw);
    let overlapY = intersectIntervals1D(slabY, memberY);
    if (overlapY.length === 0) {
      continue;
    }

    if (relevantHoles.length > 0) {
      const holeYRaw: Interval1D[] = [];
      for (const h of relevantHoles) {
        const hY = scanPolygonYIntervalsAtX(h, xMid);
        for (const seg of hY) {
          holeYRaw.push(seg);
        }
      }
      if (holeYRaw.length > 0) {
        overlapY = subtractIntervals1D(overlapY, mergeIntervals1D(holeYRaw));
      }
    }

    let lenY = 0;
    for (const [lo, hi] of overlapY) {
      lenY += hi - lo;
    }
    totalOverlapAreaM2 += dx * lenY;
  }

  return totalOverlapAreaM2;
}

function addDiameterMap(
  target: Record<number, number>,
  source: Readonly<Record<number, number>>,
): void {
  for (const [diaStr, kg] of Object.entries(source)) {
    const dia = Number(diaStr);
    if (!Number.isFinite(dia) || !Number.isFinite(kg) || kg <= 0) {
      continue;
    }
    target[dia] = (target[dia] ?? 0) + kg;
  }
}

function finalizeDiameterMap(raw: Record<number, number>): Record<number, number> {
  const sortedKeys = Object.keys(raw)
    .map(Number)
    .filter((k) => Number.isFinite(k) && (raw[k] ?? 0) > 0)
    .sort((a, b) => a - b);
  const out: Record<number, number> = {};
  for (const k of sortedKeys) {
    out[k] = round4(raw[k]!);
  }
  return out;
}

function distributeRebarByProfile(
  totalKg: number,
  weights: readonly [number, number][],
): Record<number, number> {
  const out: Record<number, number> = {};
  if (totalKg <= 0) {
    return out;
  }
  for (const [dia, ratio] of weights) {
    if (ratio > 0) {
      out[dia] = (out[dia] ?? 0) + totalKg * ratio;
    }
  }
  return out;
}

/**
 * Eleman kategorisine göre TBDY 2018 / ADR-057 3-çap (Ø8/Ø10/Ø14) ön-tahmin donatı dağılımı.
 */
function estimateRebarKgByCategory(
  category: TakeoffElementCategory,
  basisVolumeM3: number,
  extraKg = 0,
  preferredMainDiaMm?: number,
): Record<number, number> {
  const mainDia = preferredMainDiaMm && preferredMainDiaMm > 0 ? preferredMainDiaMm : 14;
  switch (category) {
    case "column":
      return distributeRebarByProfile(basisVolumeM3 * 135 + extraKg, [
        [8, 0.28],
        [14, 0.72],
      ]);
    case "beam":
      return distributeRebarByProfile(basisVolumeM3 * 115 + extraKg, [
        [8, 0.25],
        [10, 0.15],
        [14, 0.6],
      ]);
    case "bandBeam":
      return distributeRebarByProfile(basisVolumeM3 * 95 + extraKg, [
        [8, 0.3],
        [10, 0.7],
      ]);
    case "shearWall":
      return distributeRebarByProfile(basisVolumeM3 * 105 + extraKg, [
        [8, 0.25],
        [10, 0.45],
        [14, 0.3],
      ]);
    case "slab":
      return distributeRebarByProfile(basisVolumeM3 * 78 + extraKg, [
        [8, 0.45],
        [10, 0.55],
      ]);
    case "ribbedSlab":
    case "waffleSlab":
      return distributeRebarByProfile(basisVolumeM3 * 92 + extraKg, [
        [8, 0.3],
        [10, 0.35],
        [14, 0.35],
      ]);
    case "raft":
      return distributeRebarByProfile(basisVolumeM3 * 95 + extraKg, [
        [10, 0.15],
        [14, 0.85],
      ]);
    case "continuousFoundation":
      return distributeRebarByProfile(basisVolumeM3 * 90 + extraKg, [
        [8, 0.25],
        [14, 0.75],
      ]);
    case "isolatedFoundation":
      return distributeRebarByProfile(basisVolumeM3 * 80 + extraKg, [
        [10, 0.25],
        [14, 0.75],
      ]);
    case "tieBeam":
      return distributeRebarByProfile(basisVolumeM3 * 95 + extraKg, [
        [8, 0.3],
        [14, 0.7],
      ]);
    case "stair":
      return distributeRebarByProfile(basisVolumeM3 * 100 + extraKg, [
        [10, 0.35],
        [mainDia, 0.65],
      ]);
  }
}

function computeBeamEndDeductionM(
  conn: BeamEndConnectionV2 | null,
  beamAngleRad: number,
  colById: ReadonlyMap<string, ColumnEntityV2>,
  beamById: ReadonlyMap<string, BeamEntityV2>,
  wallById: ReadonlyMap<string, ShearWallEntityV2>,
): number {
  if (!conn) {
    return 0;
  }
  if (conn.kind === "column") {
    const col = colById.get(conn.entityId);
    if (!col) return 0;
    if (col.sectionKind === "circle" && col.diameterM !== undefined) {
      return col.diameterM / 2;
    }
    const delta = beamAngleRad - col.rotationRad;
    return 0.5 * (Math.abs(Math.cos(delta)) * col.bM + Math.abs(Math.sin(delta)) * col.hM);
  }
  if (conn.kind === "wall") {
    const wall = wallById.get(conn.entityId);
    return wall ? wall.thicknessM / 2 : 0;
  }
  const hostBeam = beamById.get(conn.entityId);
  return hostBeam ? hostBeam.bM / 2 : 0;
}

/**
 * Yerel dikdörtgen `[minX, maxX] × [minY, maxY]` içindeki bir noktadan `dir=(vx, vy)`
 * birim doğrultusunda çıkarken katedilen pabuç bindirme mesafesini hesaplar (`F6-C1`).
 */
function computeRayExitDistanceFromBox(
  px: number,
  py: number,
  vx: number,
  vy: number,
  minX: number,
  maxX: number,
  minY: number,
  maxY: number,
  eps = 0.05,
): number {
  if (px < minX - eps || px > maxX + eps || py < minY - eps || py > maxY + eps) {
    return 0;
  }
  const clampedX = Math.max(minX, Math.min(maxX, px));
  const clampedY = Math.max(minY, Math.min(maxY, py));
  let tx = Infinity;
  let ty = Infinity;
  if (Math.abs(vx) > 1e-9) {
    const targetX = vx > 0 ? maxX : minX;
    tx = (targetX - clampedX) / vx;
  }
  if (Math.abs(vy) > 1e-9) {
    const targetY = vy > 0 ? maxY : minY;
    ty = (targetY - clampedY) / vy;
  }
  const exitDist = Math.min(tx, ty);
  return Number.isFinite(exitDist) && exitDist > 1e-6 ? exitDist : 0;
}

/**
 * Bağ kirişi (`BK`) ucunda kesişen tekil (`isolated`) veya sürekli (`continuous`)
 * temel pabucu bindirme boyunu hesaplar (`F6-C1`).
 */
function computeTieBeamEndFoundationDeductionM(
  endPoint: Point2D,
  inwardDir: Point2D,
  floorId: string,
  grossLenM: number,
  isolatedFootings: readonly IsolatedFoundationV2[],
  continuousFootings: readonly ContinuousFoundationV2[],
): number {
  let maxDedM = 0;

  for (const iso of isolatedFootings) {
    if (iso.floorId !== floorId) continue;
    const c = Math.cos(iso.rotationRad);
    const s = Math.sin(iso.rotationRad);
    const dx = endPoint.x - iso.position.x;
    const dy = endPoint.y - iso.position.y;
    const px = dx * c + dy * s;
    const py = -dx * s + dy * c;
    const vx = inwardDir.x * c + inwardDir.y * s;
    const vy = -inwardDir.x * s + inwardDir.y * c;
    const dist = computeRayExitDistanceFromBox(
      px,
      py,
      vx,
      vy,
      -iso.lxM * 0.5,
      iso.lxM * 0.5,
      -iso.lyM * 0.5,
      iso.lyM * 0.5,
    );
    if (dist > maxDedM) {
      maxDedM = dist;
    }
  }

  for (const cont of continuousFootings) {
    if (cont.floorId !== floorId) continue;
    const cdx = cont.end.x - cont.start.x;
    const cdy = cont.end.y - cont.start.y;
    const cLen = Math.hypot(cdx, cdy);
    if (cLen <= 1e-6) continue;
    const ux = cdx / cLen;
    const uy = cdy / cLen;
    // Paralel/çakışık eksenlerde yanlış düşümü engelle (bağ kirişi sürekli temele açılı/dik bağlanır)
    const crossSin = Math.abs(inwardDir.x * uy - inwardDir.y * ux);
    if (crossSin <= 0.15) continue;

    const dx = endPoint.x - cont.start.x;
    const dy = endPoint.y - cont.start.y;
    const px = dx * ux + dy * uy;
    const py = -dx * uy + dy * ux;
    const vx = inwardDir.x * ux + inwardDir.y * uy;
    const vy = -inwardDir.x * uy + inwardDir.y * ux;
    const ampL = Math.max(0, Number.isFinite(cont.ampatmanLeftM) ? cont.ampatmanLeftM : 0);
    const ampR = Math.max(0, Number.isFinite(cont.ampatmanRightM) ? cont.ampatmanRightM : 0);
    const ecc = Number.isFinite(cont.eccentricityM) ? cont.eccentricityM : 0;
    const minY = ecc - cont.widthM * 0.5 - ampR;
    const maxY = ecc + cont.widthM * 0.5 + ampL;

    const dist = computeRayExitDistanceFromBox(px, py, vx, vy, 0, cLen, minY, maxY);
    if (dist > maxDedM) {
      maxDedM = dist;
    }
  }

  return Math.min(grossLenM, maxDedM);
}

interface RawLineCalc {
  elementId: string;
  name: string;
  floorId: string;
  floorName: string;
  category: TakeoffElementCategory;
  grossConcreteM3: number;
  deductedOpeningVolumeM3: number;
  deductedNodeOverlapVolumeM3: number;
  concreteM3: number;
  formworkM2: number;
  rebarByDiaRaw: Record<number, number>;
  rebarSource: TakeoffRebarSource;
}

function aggregateRows(
  key: string,
  labelTr: string,
  lines: readonly RawLineCalc[],
): TakeoffAggregateRow {
  let grossConcreteM3 = 0;
  let deductedOpeningVolumeM3 = 0;
  let deductedNodeOverlapVolumeM3 = 0;
  let concreteM3 = 0;
  let formworkM2 = 0;
  const diaTotals: Record<number, number> = {};

  for (const line of lines) {
    grossConcreteM3 += line.grossConcreteM3;
    deductedOpeningVolumeM3 += line.deductedOpeningVolumeM3;
    deductedNodeOverlapVolumeM3 += line.deductedNodeOverlapVolumeM3;
    concreteM3 += line.concreteM3;
    formworkM2 += line.formworkM2;
    addDiameterMap(diaTotals, line.rebarByDiaRaw);
  }

  const rebarKg = Object.values(diaTotals).reduce((s, v) => s + v, 0);
  const rebarRatioKgPerM3 = concreteM3 > 1e-9 ? rebarKg / concreteM3 : 0;

  return {
    key,
    labelTr,
    elementCount: lines.length,
    grossConcreteM3: round4(grossConcreteM3),
    deductedOpeningVolumeM3: round4(deductedOpeningVolumeM3),
    deductedNodeOverlapVolumeM3: round4(deductedNodeOverlapVolumeM3),
    concreteM3: round4(concreteM3),
    formworkM2: round4(formworkM2),
    rebarKg: round4(rebarKg),
    rebarRatioKgPerM3: round2(rebarRatioKgPerM3),
    byDiameterKg: finalizeDiameterMap(diaTotals),
  };
}

/**
 * HsyncadDocumentV2 için gerçek net beton (m³), kalıp (m²) ve donatı (kg / kg/m³) metrajını hesaplar.
 */
export function computeRealTakeoff(
  doc: HsyncadDocumentV2,
  options: RealTakeoffOptions = {},
): RealTakeoffReport {
  const g = doc.graph;
  const hashes = computeDocumentHashes(doc);
  const includeBandConcrete = options.includeBandBeamConcrete ?? false;
  const ribbedFill = options.ribbedConcreteFillRatio ?? 0.55;
  const waffleFill = options.waffleConcreteFillRatio ?? 0.62;
  const defaultStairWidthM = options.defaultStairWidthM ?? 1.2;

  const isF9Fresh =
    options.f9VerifiedRebar !== undefined &&
    g.analysisCache.status === "valid" &&
    g.analysisCache.physicsHashAtSolve === hashes.physicsHash &&
    options.f9VerifiedRebar.physicsHash === hashes.physicsHash;

  const rebarSource: TakeoffRebarSource = isF9Fresh ? "f9-dogrulanmis" : "on-tahmin";

  const floorById = new Map<string, FloorV2>(g.floors.map((f) => [f.id, f]));
  const floorNameOf = (floorId: string): string => floorById.get(floorId)?.name ?? floorId;
  const colById = new Map(g.columns.map((c) => [c.id, c]));
  const beamById = new Map(g.beams.map((b) => [b.id, b]));
  const wallById = new Map(g.shearWalls.map((w) => [w.id, w]));

  const wallOpeningsByHost = new Map<string, ShearWallOpeningEntityV2[]>();
  const slabOpeningsByHost = new Map<string, HorizontalOpeningEntityV2[]>();
  const raftOpeningsByHost = new Map<string, HorizontalOpeningEntityV2[]>();

  for (const op of sortById(g.openings)) {
    if (op.ownerKind === "shearWall") {
      const list = wallOpeningsByHost.get(op.hostId) ?? [];
      list.push(op);
      wallOpeningsByHost.set(op.hostId, list);
    } else if (op.ownerKind === "slab") {
      const list = slabOpeningsByHost.get(op.hostId) ?? [];
      list.push(op);
      slabOpeningsByHost.set(op.hostId, list);
    } else {
      const list = raftOpeningsByHost.get(op.hostId) ?? [];
      list.push(op);
      raftOpeningsByHost.set(op.hostId, list);
    }
  }

  const resolveRebar = (
    elementId: string,
    category: TakeoffElementCategory,
    basisVolumeM3: number,
    extraKg = 0,
    preferredMainDiaMm?: number,
  ): Record<number, number> => {
    if (isF9Fresh && options.f9VerifiedRebar) {
      const verified = options.f9VerifiedRebar.byElementId[elementId];
      if (verified) {
        const copy: Record<number, number> = {};
        addDiameterMap(copy, verified);
        return copy;
      }
    }
    return estimateRebarKgByCategory(category, basisVolumeM3, extraKg, preferredMainDiaMm);
  };

  const rawLines: RawLineCalc[] = [];

  // Kat bazlı döşemeler (perde & kiriş yan kalıbı temas düşümü için)
  const slabsByFloor = new Map<string, SlabEntityV2[]>();
  for (const slab of sortById(g.slabs)) {
    const list = slabsByFloor.get(slab.floorId) ?? [];
    list.push(slab);
    slabsByFloor.set(slab.floorId, list);
  }

  // Kolonlara bağlanan kiriş uçlarının kesit alanı düşümü (T-F9.1: ideCAD kolon kalıp kuralı)
  const columnBeamEndFormworkDedM2 = new Map<string, number>();
  const addColumnBeamEndDeduction = (
    conn: BeamEndConnectionV2 | null,
    beam: BeamEntityV2,
  ): void => {
    if (!conn || conn.kind !== "column") {
      return;
    }
    const col = colById.get(conn.entityId);
    if (!col || col.floorId !== beam.floorId) {
      return;
    }
    const floor = floorById.get(col.floorId);
    const colHeightM = Math.max(
      0,
      col.heightOverrideM !== null
        ? col.heightOverrideM
        : (floor?.heightM ?? 3.0) + col.topOffsetM - col.baseOffsetM,
    );
    const colTopZ = col.topOffsetM;
    const colBotZ = col.topOffsetM - colHeightM;
    const beamTopZ = beam.isInverted ? beam.topOffsetM + beam.hM : beam.topOffsetM;
    const beamBotZ = beam.isInverted ? beam.topOffsetM : beam.topOffsetM - beam.hM;
    const effBeamH = computeIntervalOverlapZ(colTopZ, colBotZ, beamTopZ, beamBotZ);
    if (effBeamH <= 1e-6 || beam.bM <= 1e-6) {
      return;
    }
    columnBeamEndFormworkDedM2.set(
      col.id,
      (columnBeamEndFormworkDedM2.get(col.id) ?? 0) + beam.bM * effBeamH,
    );
  };
  for (const beam of sortById(g.beams)) {
    addColumnBeamEndDeduction(beam.connections.start, beam);
    addColumnBeamEndDeduction(beam.connections.end, beam);
  }

  // Kat bazında döşeme ile çakışabilecek kolon, perde ve net kiriş 2B ayak izleri (F5-C2 / T-F9.1)
  const floorOverlapMemberRects = new Map<string, Array<readonly Point2D[]>>();
  const pushFloorMemberRect = (floorId: string, rect: readonly Point2D[] | null): void => {
    if (!rect) {
      return;
    }
    const list = floorOverlapMemberRects.get(floorId) ?? [];
    list.push(rect);
    floorOverlapMemberRects.set(floorId, list);
  };

  // 1) Kolonlar (dikdörtgen / daire / poligon + birleşen kiriş ucu kalıp düşümü)
  for (const col of sortById(g.columns)) {
    const floor = floorById.get(col.floorId);
    const heightM = Math.max(
      0,
      col.heightOverrideM !== null
        ? col.heightOverrideM
        : (floor?.heightM ?? 3.0) + col.topOffsetM - col.baseOffsetM,
    );
    let areaM2 = 0;
    let perimeterM = 0;
    if (col.sectionKind === "circle") {
      const d = col.diameterM ?? col.bM;
      areaM2 = Math.PI * (d / 2) * (d / 2);
      perimeterM = Math.PI * d;
    } else if (col.sectionKind === "polygon" && col.polygonPointsM && col.polygonPointsM.length >= 3) {
      areaM2 = polygonArea(col.polygonPointsM);
      perimeterM = polygonPerimeter(col.polygonPointsM);
    } else {
      areaM2 = col.bM * col.hM;
      perimeterM = 2 * (col.bM + col.hM);
    }
    pushFloorMemberRect(col.floorId, resolveColumnFootprintPolygonM(col));

    const vol = areaM2 * heightM;
    const beamEndDedM2 = columnBeamEndFormworkDedM2.get(col.id) ?? 0;
    const form = Math.max(0, perimeterM * heightM - beamEndDedM2);
    rawLines.push({
      elementId: col.id,
      name: col.name,
      floorId: col.floorId,
      floorName: floorNameOf(col.floorId),
      category: "column",
      grossConcreteM3: vol,
      deductedOpeningVolumeM3: 0,
      deductedNodeOverlapVolumeM3: 0,
      concreteM3: vol,
      formworkM2: form,
      rebarByDiaRaw: resolveRebar(col.id, "column", vol),
      rebarSource,
    });
  }

  // 2) Perdeler (kapı v=0 + pencere v>0 boşluk hacim düşümü; kalıp: brüt çevre × (H - komşu döşeme kalınlığı))
  for (const wall of sortById(g.shearWalls)) {
    const floor = floorById.get(wall.floorId);
    const lengthM = Math.hypot(wall.end.x - wall.start.x, wall.end.y - wall.start.y);
    const heightM = Math.max(
      0,
      wall.heightOverrideM !== null
        ? wall.heightOverrideM
        : (floor?.heightM ?? 3.0) + wall.topOffsetM - wall.baseOffsetM,
    );
    const wallCenterEccM = resolveLinearCenterEccentricityM(
      wall.start,
      wall.end,
      wall.thicknessM,
      wall.eccentricityM,
      wall.worldLockedFace,
    );
    pushFloorMemberRect(
      wall.floorId,
      buildLinearFootprintRect(wall.start, wall.end, wall.thicknessM, wallCenterEccM, 0, 0),
    );

    const grossFaceAreaM2 = lengthM * heightM;
    const grossVolM3 = grossFaceAreaM2 * wall.thicknessM;

    const ops = wallOpeningsByHost.get(wall.id) ?? [];
    let openingAreaM2 = 0;
    let openingExtraRebarKg = 0;

    for (const op of ops) {
      const u0 = Math.max(0, op.uOffsetM);
      const u1 = Math.min(lengthM, op.uOffsetM + op.widthM);
      const v0 = Math.max(0, op.vBottomM);
      const v1 = Math.min(heightM, op.vBottomM + op.heightM);
      const wEff = Math.max(0, u1 - u0);
      const hEff = Math.max(0, v1 - v0);
      openingAreaM2 += wEff * hEff;

      if (op.openingRebar.enabled && wEff > 0 && hEff > 0) {
        // Boşluk kenar + diyagonal takviye donatısı tahmini (kg)
        const diaM = op.openingRebar.barDiameterMm / 1000;
        const unitMassKgPerM = 7850 * Math.PI * (diaM / 2) * (diaM / 2);
        const sideBarsLenM =
          2 * op.openingRebar.barCountPerSide * (hEff + 2 * op.openingRebar.anchorageLengthM) +
          (op.vBottomM > 0 ? 2 : 1) *
            op.openingRebar.barCountPerSide *
            (wEff + 2 * op.openingRebar.anchorageLengthM);
        const diagLenM = op.openingRebar.diagonalBarsEnabled
          ? 4 * (1.2 + op.openingRebar.anchorageLengthM)
          : 0;
        openingExtraRebarKg += (sideBarsLenM + diagLenM) * unitMassKgPerM;
      }
    }

    const clampedOpeningAreaM2 = Math.min(grossFaceAreaM2, openingAreaM2);
    const deductedVolM3 = clampedOpeningAreaM2 * wall.thicknessM;
    const netVolM3 = Math.max(0, grossVolM3 - deductedVolM3);
    const adjacentSlabDedH = computeWallAdjacentSlabDeductionHeightM(
      wall,
      wallCenterEccM,
      heightM,
      slabsByFloor.get(wall.floorId) ?? [],
      slabOpeningsByHost,
    );
    const effectiveFormHeightM = Math.max(0, heightM - adjacentSlabDedH);
    const netFormworkM2 = 2 * (lengthM + wall.thicknessM) * effectiveFormHeightM;

    rawLines.push({
      elementId: wall.id,
      name: wall.name,
      floorId: wall.floorId,
      floorName: floorNameOf(wall.floorId),
      category: "shearWall",
      grossConcreteM3: grossVolM3,
      deductedOpeningVolumeM3: deductedVolM3,
      deductedNodeOverlapVolumeM3: 0,
      concreteM3: netVolM3,
      formworkM2: netFormworkM2,
      rebarByDiaRaw: resolveRebar(wall.id, "shearWall", netVolM3, openingExtraRebarKg),
      rebarSource,
    });
  }

  // 3) Kirişler (düğüm noktası bindirme düşümü -> net açıklık; yan kalıpta komşu döşeme kalınlığı düşümü)
  for (const beam of sortById(g.beams)) {
    const grossLenM = Math.hypot(beam.end.x - beam.start.x, beam.end.y - beam.start.y);
    const angle = Math.atan2(beam.end.y - beam.start.y, beam.end.x - beam.start.x);
    const startDed = computeBeamEndDeductionM(beam.connections.start, angle, colById, beamById, wallById);
    const endDed = computeBeamEndDeductionM(beam.connections.end, angle, colById, beamById, wallById);
    const netLenM = Math.max(0, grossLenM - startDed - endDed);
    const beamCenterEccM = resolveLinearCenterEccentricityM(
      beam.start,
      beam.end,
      beam.bM,
      beam.eccentricityM,
      beam.worldLockedFace,
    );

    pushFloorMemberRect(
      beam.floorId,
      buildLinearFootprintRect(beam.start, beam.end, beam.bM, beamCenterEccM, startDed, endDed),
    );

    const sectionAreaM2 = beam.bM * beam.hM;
    const grossVolM3 = sectionAreaM2 * grossLenM;
    const netVolM3 = sectionAreaM2 * netLenM;
    const deductedOverlapM3 = Math.max(0, grossVolM3 - netVolM3);
    const slabSideDedM2 = computeBeamSideSlabFormworkDeductionM2(
      beam,
      beamCenterEccM,
      startDed,
      endDed,
      slabsByFloor.get(beam.floorId) ?? [],
      slabOpeningsByHost,
    );
    const formworkM2 = Math.max(0, (beam.bM + 2 * beam.hM) * netLenM - slabSideDedM2);

    rawLines.push({
      elementId: beam.id,
      name: beam.name,
      floorId: beam.floorId,
      floorName: floorNameOf(beam.floorId),
      category: "beam",
      grossConcreteM3: grossVolM3,
      deductedOpeningVolumeM3: 0,
      deductedNodeOverlapVolumeM3: deductedOverlapM3,
      concreteM3: netVolM3,
      formworkM2,
      rebarByDiaRaw: resolveRebar(beam.id, "beam", netVolM3),
      rebarSource,
    });
  }

  // 4) Bant kirişler (BAND — döşeme içi donatı bandı; beton çift sayımı önlenir)
  for (const band of sortById(g.bandBeams)) {
    const lenM = Math.hypot(band.end.x - band.start.x, band.end.y - band.start.y);
    const nominalVolM3 = band.bM * band.hM * lenM;
    const concreteM3 = includeBandConcrete ? nominalVolM3 : 0;
    const formworkM2 = includeBandConcrete ? band.bM * lenM : 0;

    rawLines.push({
      elementId: band.id,
      name: band.name,
      floorId: band.floorId,
      floorName: floorNameOf(band.floorId),
      category: "bandBeam",
      grossConcreteM3: concreteM3,
      deductedOpeningVolumeM3: 0,
      deductedNodeOverlapVolumeM3: 0,
      concreteM3,
      formworkM2,
      rebarByDiaRaw: resolveRebar(band.id, "bandBeam", nominalVolM3),
      rebarSource,
    });
  }

  // 5) Döşemeler (plak / nervür / kaset / konsol / düşük + tip-13 boşluk + kiriş/perde bindirme düşümü)
  for (const slab of sortById(g.slabs)) {
    const category: TakeoffElementCategory =
      slab.slabSystem === "ribbed"
        ? "ribbedSlab"
        : slab.slabSystem === "waffle"
          ? "waffleSlab"
          : "slab";
    const fillRatio =
      slab.slabSystem === "ribbed"
        ? ribbedFill
        : slab.slabSystem === "waffle"
          ? waffleFill
          : 1.0;

    const grossAreaM2 = polygonArea(slab.contour);
    const ops = slabOpeningsByHost.get(slab.id) ?? [];
    let openingAreaM2 = 0;
    for (const op of ops) {
      openingAreaM2 += polygonArea(op.polygonM);
    }

    const clampedOpAreaM2 = Math.min(grossAreaM2, openingAreaM2);
    const areaAfterOpeningsM2 = Math.max(0, grossAreaM2 - clampedOpAreaM2);
    const rawOverlapAreaM2 = computeExactSlabMemberOverlapAreaM2(
      slab.contour,
      floorOverlapMemberRects.get(slab.floorId) ?? [],
      ops.map((op) => op.polygonM),
    );
    const clampedOverlapAreaM2 = Math.min(areaAfterOpeningsM2, rawOverlapAreaM2);
    const netAreaM2 = Math.max(0, areaAfterOpeningsM2 - clampedOverlapAreaM2);

    const grossVolM3 = grossAreaM2 * slab.thicknessM * fillRatio;
    const deductedOpVolM3 = clampedOpAreaM2 * slab.thicknessM * fillRatio;
    const deductedOverlapVolM3 = clampedOverlapAreaM2 * slab.thicknessM * fillRatio;
    const netVolM3 = netAreaM2 * slab.thicknessM * fillRatio;

    // Konsol serbest kenarlarının alın kalıbı (Tip-13 boşluk alın kalıbı ideCAD tablosunda yer almaz)
    let cantileverEdgeFormM2 = 0;
    for (const edgeIdx of slab.cantileverEdges) {
      if (edgeIdx >= 0 && edgeIdx < slab.contour.length) {
        const a = slab.contour[edgeIdx]!;
        const b = slab.contour[(edgeIdx + 1) % slab.contour.length]!;
        cantileverEdgeFormM2 += Math.hypot(b.x - a.x, b.y - a.y) * slab.thicknessM;
      }
    }
    const formworkM2 = netAreaM2 + cantileverEdgeFormM2;

    rawLines.push({
      elementId: slab.id,
      name: slab.name,
      floorId: slab.floorId,
      floorName: floorNameOf(slab.floorId),
      category,
      grossConcreteM3: grossVolM3,
      deductedOpeningVolumeM3: deductedOpVolM3,
      deductedNodeOverlapVolumeM3: deductedOverlapVolM3,
      concreteM3: netVolM3,
      formworkM2,
      rebarByDiaRaw: resolveRebar(slab.id, category, netVolM3),
      rebarSource,
    });
  }

  // 6) Temeller (Radye + boşluk düşümü, Sürekli + ampatman kanatları, Tekil, Bağ kirişi + pabuç bindirme düşümü)
  const isolatedFootings = sortById(g.foundations).filter(
    (f): f is IsolatedFoundationV2 => f.foundationKind === "isolated",
  );
  const continuousFootings = sortById(g.foundations).filter(
    (f): f is ContinuousFoundationV2 => f.foundationKind === "continuous",
  );
  const continuousWingDefaultM = options.continuousFootingWingHeightM ?? 0.2;

  for (const fnd of sortById(g.foundations)) {
    if (fnd.foundationKind === "raft") {
      const grossAreaM2 = polygonArea(fnd.contour);
      const outerPerimeterM = polygonPerimeter(fnd.contour);
      const ops = raftOpeningsByHost.get(fnd.id) ?? [];
      let openingAreaM2 = 0;
      for (const op of ops) {
        openingAreaM2 += polygonArea(op.polygonM);
      }
      const clampedOpAreaM2 = Math.min(grossAreaM2, openingAreaM2);
      const netAreaM2 = Math.max(0, grossAreaM2 - clampedOpAreaM2);
      const grossVolM3 = grossAreaM2 * fnd.thicknessM;
      const deductedOpVolM3 = clampedOpAreaM2 * fnd.thicknessM;
      const netVolM3 = netAreaM2 * fnd.thicknessM;
      // Radye kalıbı: yalnızca dış çevre yan kalıbı (alt kalıp ve boşluk iç kenarı eklenmez)
      const formworkM2 = outerPerimeterM * fnd.thicknessM;

      rawLines.push({
        elementId: fnd.id,
        name: fnd.name,
        floorId: fnd.floorId,
        floorName: floorNameOf(fnd.floorId),
        category: "raft",
        grossConcreteM3: grossVolM3,
        deductedOpeningVolumeM3: deductedOpVolM3,
        deductedNodeOverlapVolumeM3: 0,
        concreteM3: netVolM3,
        formworkM2,
        rebarByDiaRaw: resolveRebar(fnd.id, "raft", netVolM3),
        rebarSource,
      });
    } else if (fnd.foundationKind === "continuous") {
      const lenM = Math.hypot(fnd.end.x - fnd.start.x, fnd.end.y - fnd.start.y);
      const ampL = Math.max(0, Number.isFinite(fnd.ampatmanLeftM) ? fnd.ampatmanLeftM : 0);
      const ampR = Math.max(0, Number.isFinite(fnd.ampatmanRightM) ? fnd.ampatmanRightM : 0);
      const wingHeightM = Math.max(0, Math.min(continuousWingDefaultM, fnd.heightM));
      const stemVolM3 = fnd.widthM * fnd.heightM * lenM;
      const wingVolM3 = lenM * (ampL + ampR) * wingHeightM;
      const volM3 = stemVolM3 + wingVolM3;
      const wingFormworkM2 = ((ampL > 0 ? wingHeightM : 0) + (ampR > 0 ? wingHeightM : 0)) * lenM;
      const formworkM2 = 2 * fnd.heightM * lenM + wingFormworkM2;
      rawLines.push({
        elementId: fnd.id,
        name: fnd.name,
        floorId: fnd.floorId,
        floorName: floorNameOf(fnd.floorId),
        category: "continuousFoundation",
        grossConcreteM3: volM3,
        deductedOpeningVolumeM3: 0,
        deductedNodeOverlapVolumeM3: 0,
        concreteM3: volM3,
        formworkM2,
        rebarByDiaRaw: resolveRebar(fnd.id, "continuousFoundation", volM3),
        rebarSource,
      });
    } else if (fnd.foundationKind === "isolated") {
      const volM3 = fnd.lxM * fnd.lyM * fnd.heightM;
      const formworkM2 = 2 * (fnd.lxM + fnd.lyM) * fnd.heightM;
      rawLines.push({
        elementId: fnd.id,
        name: fnd.name,
        floorId: fnd.floorId,
        floorName: floorNameOf(fnd.floorId),
        category: "isolatedFoundation",
        grossConcreteM3: volM3,
        deductedOpeningVolumeM3: 0,
        deductedNodeOverlapVolumeM3: 0,
        concreteM3: volM3,
        formworkM2,
        rebarByDiaRaw: resolveRebar(fnd.id, "isolatedFoundation", volM3),
        rebarSource,
      });
    } else {
      const dx = fnd.end.x - fnd.start.x;
      const dy = fnd.end.y - fnd.start.y;
      const grossLenM = Math.hypot(dx, dy);
      let startDedM = 0;
      let endDedM = 0;
      if (grossLenM > 1e-6) {
        const ux = dx / grossLenM;
        const uy = dy / grossLenM;
        startDedM = computeTieBeamEndFoundationDeductionM(
          fnd.start,
          { x: ux, y: uy },
          fnd.floorId,
          grossLenM,
          isolatedFootings,
          continuousFootings,
        );
        endDedM = computeTieBeamEndFoundationDeductionM(
          fnd.end,
          { x: -ux, y: -uy },
          fnd.floorId,
          grossLenM,
          isolatedFootings,
          continuousFootings,
        );
      }
      const netLenM = Math.max(0, grossLenM - startDedM - endDedM);
      const grossVolM3 = fnd.bM * fnd.hM * grossLenM;
      const netVolM3 = fnd.bM * fnd.hM * netLenM;
      const deductedOverlapM3 = Math.max(0, grossVolM3 - netVolM3);
      const formworkM2 = 2 * fnd.hM * netLenM;
      rawLines.push({
        elementId: fnd.id,
        name: fnd.name,
        floorId: fnd.floorId,
        floorName: floorNameOf(fnd.floorId),
        category: "tieBeam",
        grossConcreteM3: grossVolM3,
        deductedOpeningVolumeM3: 0,
        deductedNodeOverlapVolumeM3: deductedOverlapM3,
        concreteM3: netVolM3,
        formworkM2,
        rebarByDiaRaw: resolveRebar(fnd.id, "tieBeam", netVolM3),
        rebarSource,
      });
    }
  }

  // 7) Merdivenler (plak + basamak üçgen prizmaları net hacmi)
  for (const st of sortById(g.stairs)) {
    let totalVolM3 = 0;
    let totalFormworkM2 = 0;

    if (st.areas.length > 0) {
      const widthM = defaultStairWidthM;
      for (const area of st.areas) {
        if (area.role === "flight") {
          const runM = area.riserCount * area.treadM;
          const riseTotalM = area.riserCount * area.riseM;
          const slopeM = Math.hypot(runM, riseTotalM);
          const slabVolM3 = slopeM * widthM * st.slabThicknessM;
          const stepsVolM3 = area.riserCount * 0.5 * area.riseM * area.treadM * widthM;
          totalVolM3 += slabVolM3 + stepsVolM3;
          totalFormworkM2 +=
            slopeM * widthM +
            2 * slopeM * st.slabThicknessM +
            area.riserCount * area.riseM * widthM;
        } else {
          const landingLenM = area.riserCount > 0 && area.treadM > 0 ? area.riserCount * area.treadM : widthM;
          const landingAreaM2 = landingLenM * widthM;
          totalVolM3 += landingAreaM2 * st.slabThicknessM;
          totalFormworkM2 += landingAreaM2 + 2 * (landingLenM + widthM) * st.slabThicknessM;
        }
      }
    } else if (st.routePolygonM && st.routePolygonM.length >= 3) {
      const areaM2 = polygonArea(st.routePolygonM);
      const perimM = polygonPerimeter(st.routePolygonM);
      totalVolM3 = areaM2 * st.slabThicknessM;
      totalFormworkM2 = areaM2 + perimM * st.slabThicknessM;
    }

    rawLines.push({
      elementId: st.id,
      name: st.name,
      floorId: st.floorId,
      floorName: floorNameOf(st.floorId),
      category: "stair",
      grossConcreteM3: totalVolM3,
      deductedOpeningVolumeM3: 0,
      deductedNodeOverlapVolumeM3: 0,
      concreteM3: totalVolM3,
      formworkM2: totalFormworkM2,
      rebarByDiaRaw: resolveRebar(st.id, "stair", totalVolM3, 0, st.mainBarDiaMm),
      rebarSource,
    });
  }

  // Taze F9 kategori/çap bazlı kesin donatı varsa eleman bazlı kaydı olmayan kategorilere oransal uygula
  if (isF9Fresh && options.f9VerifiedRebar?.byCategory) {
    const f9ByElement = options.f9VerifiedRebar.byElementId;
    for (const [catKey, diaMap] of Object.entries(options.f9VerifiedRebar.byCategory)) {
      if (!diaMap) continue;
      const targetLines = rawLines.filter(
        (line) => line.category === catKey && f9ByElement[line.elementId] === undefined,
      );
      if (targetLines.length === 0) continue;
      const totalWeight = targetLines.reduce((sum, l) => sum + Math.max(0, l.concreteM3), 0);
      for (const line of targetLines) {
        const share =
          totalWeight > 1e-9
            ? Math.max(0, line.concreteM3) / totalWeight
            : 1 / targetLines.length;
        const allocated: Record<number, number> = {};
        for (const [diaStr, kg] of Object.entries(diaMap)) {
          const dia = Number(diaStr);
          if (Number.isFinite(dia) && Number.isFinite(kg) && kg > 0) {
            allocated[dia] = kg * share;
          }
        }
        line.rebarByDiaRaw = allocated;
      }
    }
  }

  // Deterministik eleman satır listesi
  rawLines.sort((a, b) => {
    if (a.floorId !== b.floorId) return a.floorId < b.floorId ? -1 : 1;
    if (a.category !== b.category) return a.category < b.category ? -1 : 1;
    return a.elementId < b.elementId ? -1 : a.elementId > b.elementId ? 1 : 0;
  });

  const elements: TakeoffElementLine[] = rawLines.map((r) => {
    const rebarKg = Object.values(r.rebarByDiaRaw).reduce((s, v) => s + v, 0);
    const ratio = r.concreteM3 > 1e-9 ? rebarKg / r.concreteM3 : 0;
    return {
      elementId: r.elementId,
      name: r.name,
      floorId: r.floorId,
      floorName: r.floorName,
      category: r.category,
      categoryLabelTr: TAKEOFF_CATEGORY_LABELS_TR[r.category],
      grossConcreteM3: round4(r.grossConcreteM3),
      deductedOpeningVolumeM3: round4(r.deductedOpeningVolumeM3),
      deductedNodeOverlapVolumeM3: round4(r.deductedNodeOverlapVolumeM3),
      concreteM3: round4(r.concreteM3),
      formworkM2: round4(r.formworkM2),
      rebarKg: round4(rebarKg),
      rebarRatioKgPerM3: round2(ratio),
      byDiameterKg: finalizeDiameterMap(r.rebarByDiaRaw),
      rebarSource: r.rebarSource,
    };
  });

  // Kat bazlı özetler (kat indeksine göre deterministik sıralı)
  const sortedFloors = [...g.floors].sort((a, b) =>
    a.index !== b.index ? a.index - b.index : a.id < b.id ? -1 : 1,
  );
  const byFloor: TakeoffAggregateRow[] = [];
  const seenFloorIds = new Set<string>();
  for (const fl of sortedFloors) {
    const flLines = rawLines.filter((r) => r.floorId === fl.id);
    if (flLines.length > 0) {
      byFloor.push(aggregateRows(fl.id, fl.name, flLines));
      seenFloorIds.add(fl.id);
    }
  }
  for (const extraFloorId of [...new Set(rawLines.map((r) => r.floorId))].sort()) {
    if (!seenFloorIds.has(extraFloorId)) {
      const flLines = rawLines.filter((r) => r.floorId === extraFloorId);
      byFloor.push(aggregateRows(extraFloorId, floorNameOf(extraFloorId), flLines));
    }
  }

  // Eleman kategorisi bazlı özetler (ideCAD Metraj Raporu sırasıyla)
  const categoryOrder: readonly TakeoffElementCategory[] = [
    "slab",
    "ribbedSlab",
    "waffleSlab",
    "bandBeam",
    "beam",
    "shearWall",
    "column",
    "raft",
    "continuousFoundation",
    "isolatedFoundation",
    "tieBeam",
    "stair",
  ];
  const byCategory: TakeoffAggregateRow[] = [];
  for (const cat of categoryOrder) {
    const catLines = rawLines.filter((r) => r.category === cat);
    if (catLines.length > 0) {
      byCategory.push(aggregateRows(cat, TAKEOFF_CATEGORY_LABELS_TR[cat], catLines));
    }
  }

  const buildingTotal = aggregateRows("building-total", "Bina Toplamı", rawLines);
  const nonStairLines = rawLines.filter((r) => r.category !== "stair");
  const stairLines = rawLines.filter((r) => r.category === "stair");
  const idecadConcreteTableTotalM3 = round4(
    nonStairLines.reduce((sum, r) => sum + r.concreteM3, 0),
  );
  const idecadFormworkTableTotalM2 = round4(
    nonStairLines.reduce((sum, r) => sum + r.formworkM2, 0),
  );
  const stairConcreteExcludedFromIdecadTableM3 = round4(
    stairLines.reduce((sum, r) => sum + r.concreteM3, 0),
  );
  const scopeNoteTr =
    stairLines.length > 0
      ? "Bina toplamına merdiven betonu dahildir; ideCAD 11.28 Beton/Kalıp Metraj tablosu kapsamı (idecadConcreteTableTotalM3) merdiven betonunu hariç tutar, donatı toplamı merdiveni içerir."
      : "Modelde merdiven bulunmadığından bina toplamı ile ideCAD 11.28 Beton/Kalıp Metraj tablosu kapsamı özdeştir.";

  // Opsiyonel birim fiyat maliyet özeti (TL)
  let costSummaryTl: TakeoffCostSummaryTl | null = null;
  if (options.unitPricesTl) {
    const prices = options.unitPricesTl;
    const concreteTl = buildingTotal.concreteM3 * prices.concretePerM3Tl;
    const formworkTl = buildingTotal.formworkM2 * prices.formworkPerM2Tl;
    let rebarTl = 0;
    if (prices.rebarByDiameterPerKgTl) {
      for (const [diaStr, kg] of Object.entries(buildingTotal.byDiameterKg)) {
        const dia = Number(diaStr);
        const unitPrice = prices.rebarByDiameterPerKgTl[dia] ?? prices.rebarPerKgTl;
        rebarTl += kg * unitPrice;
      }
    } else {
      rebarTl = buildingTotal.rebarKg * prices.rebarPerKgTl;
    }
    const cRounded = round2(concreteTl);
    const fRounded = round2(formworkTl);
    const rRounded = round2(rebarTl);
    costSummaryTl = {
      concreteTl: cRounded,
      formworkTl: fRounded,
      rebarTl: rRounded,
      totalTl: round2(cRounded + fRounded + rRounded),
    };
  }

  return {
    documentId: doc.documentId,
    documentName: doc.name,
    revision: doc.revision,
    physicsHash: hashes.physicsHash,
    rebarSource,
    rebarSourceLabelTr:
      rebarSource === "f9-dogrulanmis"
        ? "F9 Doğrulanmış Kesin Donatı"
        : "Ön Tahmin (Resmi F9 Donatı Sonucu Değildir)",
    elements,
    byFloor,
    byCategory,
    buildingTotal,
    idecadConcreteTableTotalM3,
    idecadFormworkTableTotalM2,
    stairConcreteExcludedFromIdecadTableM3,
    scopeNoteTr,
    costSummaryTl,
  };
}

export function serializeTakeoffCanonical(report: RealTakeoffReport): string {
  return canonicalJson(report);
}

function formatDiameterBreakdownTr(byDia: Readonly<Record<number, number>>): string {
  const entries = Object.entries(byDia)
    .map(([d, kg]) => [Number(d), kg] as const)
    .sort((a, b) => a[0] - b[0]);
  if (entries.length === 0) {
    return "-";
  }
  return entries.map(([d, kg]) => `Ø${d}: ${kg.toFixed(1)} kg`).join(", ");
}

/**
 * `01-metraj-rapor-ayarlari.json` kapsamıyla uyumlu deterministik Türkçe metraj raporu üretir.
 */
export function formatTakeoffReportTr(
  report: RealTakeoffReport,
  settings: TakeoffReportFormatSettings = {},
): string {
  const includeConcrete = settings.includeConcrete ?? true;
  const includeFormwork = settings.includeFormwork ?? true;
  const includeRebar = settings.includeRebar ?? true;
  const includeTotal = settings.includeTotal ?? true;
  const groupingMode = settings.groupingMode ?? "byElement";
  const categoryFilter = settings.includedCategories ? new Set(settings.includedCategories) : null;

  const formatMetrics = (row: TakeoffAggregateRow): string => {
    const parts: string[] = [];
    if (includeConcrete) parts.push(`Beton: ${row.concreteM3.toFixed(3)} m³`);
    if (includeFormwork) parts.push(`Kalıp: ${row.formworkM2.toFixed(2)} m²`);
    if (includeRebar) {
      parts.push(
        `Donatı: ${row.rebarKg.toFixed(1)} kg (${row.rebarRatioKgPerM3.toFixed(1)} kg/m³) [${formatDiameterBreakdownTr(row.byDiameterKg)}]`,
      );
    }
    return parts.join(" | ");
  };

  const lines: string[] = [
    `=== HSYNCAD GERÇEK NET METRAJ RAPORU ===`,
    `Proje: ${report.documentName} (rev=${report.revision})`,
    `Donatı Kaynağı: ${report.rebarSourceLabelTr}`,
    `Gruplama: ${groupingMode}`,
    ``,
  ];

  if (groupingMode === "byFloor" || groupingMode === "byFloorAndElement") {
    lines.push(`[Kat Bazlı Metraj]`);
    for (const fl of report.byFloor) {
      lines.push(`- ${fl.labelTr} (${fl.elementCount} eleman): ${formatMetrics(fl)}`);
    }
    lines.push(``);
  }

  if (groupingMode !== "byFloor") {
    lines.push(`[Eleman Tipi Bazlı Metraj]`);
    for (const cat of report.byCategory) {
      if (categoryFilter && !categoryFilter.has(cat.key as TakeoffElementCategory)) {
        continue;
      }
      lines.push(`- ${cat.labelTr} (${cat.elementCount} eleman): ${formatMetrics(cat)}`);
    }
    lines.push(``);
  }

  if (groupingMode === "detailed") {
    lines.push(`[Detaylı Eleman Metrajı]`);
    for (const el of report.elements) {
      if (categoryFilter && !categoryFilter.has(el.category)) {
        continue;
      }
      lines.push(
        `  * ${el.floorName} / ${el.name} (${el.categoryLabelTr}): Beton=${el.concreteM3.toFixed(3)} m³, Kalıp=${el.formworkM2.toFixed(2)} m², Donatı=${el.rebarKg.toFixed(1)} kg`,
      );
    }
    lines.push(``);
  }

  if (includeTotal) {
    lines.push(`[Bina Genel Toplamı]`);
    lines.push(
      `Toplam (${report.buildingTotal.elementCount} eleman): ${formatMetrics(report.buildingTotal)}`,
    );
    if (report.stairConcreteExcludedFromIdecadTableM3 > 0) {
      lines.push(
        `ideCAD Beton Tablosu Kapsamı (Merdiven hariç): Beton: ${report.idecadConcreteTableTotalM3.toFixed(3)} m³ | Kalıp: ${report.idecadFormworkTableTotalM2.toFixed(2)} m² (Merdiven betonu ayrı: ${report.stairConcreteExcludedFromIdecadTableM3.toFixed(3)} m³; donatı toplamına merdiven dahildir)`,
      );
    }
    if (report.buildingTotal.deductedOpeningVolumeM3 > 0 || report.buildingTotal.deductedNodeOverlapVolumeM3 > 0) {
      lines.push(
        `Düşümler: Boşluk hacmi=${report.buildingTotal.deductedOpeningVolumeM3.toFixed(3)} m³, Düğüm/Pabuç bindirmesi=${report.buildingTotal.deductedNodeOverlapVolumeM3.toFixed(3)} m³`,
      );
    }
  }

  if (report.costSummaryTl) {
    lines.push(``);
    lines.push(`[Maliyet Özeti (TL)]`);
    lines.push(
      `Beton: ${report.costSummaryTl.concreteTl.toFixed(2)} TL | Kalıp: ${report.costSummaryTl.formworkTl.toFixed(2)} TL | Donatı: ${report.costSummaryTl.rebarTl.toFixed(2)} TL | TOPLAM: ${report.costSummaryTl.totalTl.toFixed(2)} TL`,
    );
  }

  return lines.join("\n");
}
