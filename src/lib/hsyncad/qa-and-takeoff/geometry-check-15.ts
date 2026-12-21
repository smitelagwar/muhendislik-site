import type {
  BeamEndConnectionV2,
  BeamEntityV2,
  ColumnEntityV2,
  DesignAxisEntityV2,
  FloorV2,
  HorizontalOpeningEntityV2,
  HsyncadDocumentV2,
  MaterialV2,
  Point2D,
  RaftFoundationV2,
  ShearWallEntityV2,
  ShearWallOpeningEntityV2,
  SlabEntityV2,
} from "../document-v2";

/**
 * 15 Maddelik ideCAD Geometri Kontrolü Motoru (GK)
 *
 * Referans: `05-geometri-kontrolu-15-madde.json` (Kontrol Listesi — 15 gerçek ideCAD başlığı)
 * Saf TypeScript, sıfır `any`, Node + Tarayıcı tam izomorfik ve deterministik.
 */

export type GeometryCheckIndex =
  | 1
  | 2
  | 3
  | 4
  | 5
  | 6
  | 7
  | 8
  | 9
  | 10
  | 11
  | 12
  | 13
  | 14
  | 15;

export type GeometryCheckCode =
  | "GK_SHORT_OBJECT"
  | "GK_OVERLAPPING_OBJECTS"
  | "GK_COLUMN_BEAM_WALL_INTERSECTION"
  | "GK_VERTICAL_CONTINUITY"
  | "GK_DUPLICATE_OBJECT_NAME"
  | "GK_INVALID_SLAB_DESIGN_AXIS"
  | "GK_SLAB_ELEVATIONS"
  | "GK_UNSUPPORTED_BEAM"
  | "GK_SLOPED_SLAB"
  | "GK_RIBBED_WAFFLE_SLAB"
  | "GK_USER_DEFINED_STATIC_PROPERTIES"
  | "GK_INVALID_STATIC_MATERIAL"
  | "GK_SMALL_ANGLE_OBJECT"
  | "GK_CODE_DIMENSION_LIMITS"
  | "GK_INVALID_OPENINGS";

export type GeometryCheckSeverity = "error" | "warning";

export interface GeometryCheckRuleDefinition {
  readonly checkIndex: GeometryCheckIndex;
  readonly controlId: number;
  readonly code: GeometryCheckCode;
  readonly idecadLabel: string;
}

/**
 * `05-geometri-kontrolu-15-madde.json` diyalogundaki tam 15 ideCAD Geometri Kontrolü maddesi
 * (yukarıdan aşağıya ekran sırası ve gerçek `controlId` değerleriyle).
 */
export const GEOMETRY_CHECK_15_CATALOG: readonly GeometryCheckRuleDefinition[] = [
  { checkIndex: 1, controlId: 1021, code: "GK_SHORT_OBJECT", idecadLabel: "Kısa objeler" },
  { checkIndex: 2, controlId: 1033, code: "GK_OVERLAPPING_OBJECTS", idecadLabel: "Üst üste olan objeler" },
  { checkIndex: 3, controlId: 1023, code: "GK_COLUMN_BEAM_WALL_INTERSECTION", idecadLabel: "Kolon/kiriş-perde kesişimleri" },
  { checkIndex: 4, controlId: 1024, code: "GK_VERTICAL_CONTINUITY", idecadLabel: "Düşey süreklilik" },
  { checkIndex: 5, controlId: 1026, code: "GK_DUPLICATE_OBJECT_NAME", idecadLabel: "Aynı isimli objeler" },
  { checkIndex: 6, controlId: 1030, code: "GK_INVALID_SLAB_DESIGN_AXIS", idecadLabel: "Yetersiz ya da hatalı hesap aksı çizilmiş döşemeler" },
  { checkIndex: 7, controlId: 1031, code: "GK_SLAB_ELEVATIONS", idecadLabel: "Döşeme kotları" },
  { checkIndex: 8, controlId: 1032, code: "GK_UNSUPPORTED_BEAM", idecadLabel: "Mesnetsiz kirişler/aşıklar" },
  { checkIndex: 9, controlId: 1035, code: "GK_SLOPED_SLAB", idecadLabel: "Eğimli döşemeleri denetle" },
  { checkIndex: 10, controlId: 1040, code: "GK_RIBBED_WAFFLE_SLAB", idecadLabel: "Kaset ve nervür döşemeler" },
  { checkIndex: 11, controlId: 1036, code: "GK_USER_DEFINED_STATIC_PROPERTIES", idecadLabel: "Statik özellikleri kullanıcı tanımlı elemanlar" },
  { checkIndex: 12, controlId: 1037, code: "GK_INVALID_STATIC_MATERIAL", idecadLabel: "Statik malzemeleri hatalı objeler" },
  { checkIndex: 13, controlId: 1039, code: "GK_SMALL_ANGLE_OBJECT", idecadLabel: "Hatalı açıyla yerleştirilmiş olası objeler" },
  { checkIndex: 14, controlId: 1041, code: "GK_CODE_DIMENSION_LIMITS", idecadLabel: "Objelerin boyutlarını yönetmeliklere göre denetle" },
  { checkIndex: 15, controlId: 1027, code: "GK_INVALID_OPENINGS", idecadLabel: "Hatalı kapı/pencereler" },
] as const;

const RULE_BY_INDEX = new Map<GeometryCheckIndex, GeometryCheckRuleDefinition>(
  GEOMETRY_CHECK_15_CATALOG.map((r) => [r.checkIndex, r]),
);

export interface GeometryCheckThresholds {
  /** ideCAD varsayılan `controlId=1029`: "5 cm" = 0.05 m */
  minObjectLengthM: number;
  smallAngleToleranceDeg: number;
  overlapToleranceM: number;
  connectionToleranceM: number;
  continuityToleranceM: number;
  maxSlabElevationDiffM: number;
  maxSlabSlopeRatio: number;
  minSlabAreaM2: number;
  minColumnDimM: number;
  minCircleColumnDiaM: number;
  minBeamWidthM: number;
  minBeamHeightM: number;
  minWallThicknessM: number;
  minWallLengthRatio: number;
  minSlabThicknessM: number;
  minCantileverSlabThicknessM: number;
  minRibbedWaffleThicknessM: number;
  minRaftThicknessM: number;
  minStairThicknessM: number;
  minOpeningEdgeClearanceM: number;
  /** TBDY 2018 7.6.9: perde toplam boşluk alanı / perde brüt alanı üst sınırı (varsayılan: 0.20 = %20) */
  maxWallOpeningAreaRatio: number;
  /** TBDY 2018 7.6.9: tek boşluk genişliği / perde uzunluğu üst sınırı (varsayılan: 1/3) */
  maxWallOpeningWidthRatio: number;
}

export const DEFAULT_GEOMETRY_CHECK_THRESHOLDS: Readonly<GeometryCheckThresholds> = {
  minObjectLengthM: 0.05,
  smallAngleToleranceDeg: 2.0,
  overlapToleranceM: 0.02,
  connectionToleranceM: 0.05,
  continuityToleranceM: 0.15,
  maxSlabElevationDiffM: 0.3,
  maxSlabSlopeRatio: 0.45,
  minSlabAreaM2: 0.1,
  minColumnDimM: 0.3,
  minCircleColumnDiaM: 0.35,
  minBeamWidthM: 0.25,
  minBeamHeightM: 0.3,
  minWallThicknessM: 0.25,
  minWallLengthRatio: 6,
  minSlabThicknessM: 0.1,
  minCantileverSlabThicknessM: 0.12,
  minRibbedWaffleThicknessM: 0.25,
  minRaftThicknessM: 0.3,
  minStairThicknessM: 0.12,
  minOpeningEdgeClearanceM: 0.05,
  maxWallOpeningAreaRatio: 0.2,
  maxWallOpeningWidthRatio: 1 / 3,
};

export interface GeometryCheckOptions {
  enabledRules?: Partial<Record<GeometryCheckIndex, boolean>>;
  /** ideCAD `controlId=1034`: "Tüm katlarda uygula" (varsayılan: true) */
  applyAllFloors?: boolean;
  targetFloorId?: string;
  thresholds?: Partial<GeometryCheckThresholds>;
}

export interface GeometryCheckFinding {
  readonly checkIndex: GeometryCheckIndex;
  readonly controlId: number;
  readonly code: GeometryCheckCode;
  readonly idecadLabel: string;
  readonly severity: GeometryCheckSeverity;
  readonly storyId: string | null;
  readonly elementIds: readonly string[];
  readonly message: string;
  readonly suggestedFix: string;
}

export interface GeometryCheckReport {
  readonly passed: boolean;
  readonly errorCount: number;
  readonly warningCount: number;
  readonly checkedRules: number;
  readonly ruleCatalog: readonly GeometryCheckRuleDefinition[];
  readonly items: readonly GeometryCheckFinding[];
}

// ---------- Saf Geometrik Yardımcılar ----------

function segLength(a: Point2D, b: Point2D): number {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

function pointToSegmentDist(p: Point2D, a: Point2D, b: Point2D): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lenSq = dx * dx + dy * dy;
  if (lenSq <= 1e-12) {
    return Math.hypot(p.x - a.x, p.y - a.y);
  }
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / lenSq));
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
}

function polygonSignedArea(points: readonly Point2D[]): number {
  if (points.length < 3) {
    return 0;
  }
  let sum = 0;
  for (let i = 0; i < points.length; i++) {
    const p1 = points[i]!;
    const p2 = points[(i + 1) % points.length]!;
    sum += p1.x * p2.y - p2.x * p1.y;
  }
  return 0.5 * sum;
}

function polygonArea(points: readonly Point2D[]): number {
  return Math.abs(polygonSignedArea(points));
}

function polygonCentroid(points: readonly Point2D[]): Point2D {
  if (points.length === 0) {
    return { x: 0, y: 0 };
  }
  let sx = 0;
  let sy = 0;
  for (const p of points) {
    sx += p.x;
    sy += p.y;
  }
  return { x: sx / points.length, y: sy / points.length };
}

function orientation2D(a: Point2D, b: Point2D, c: Point2D): number {
  return (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
}

function segmentsProperlyIntersect(a: Point2D, b: Point2D, c: Point2D, d: Point2D): boolean {
  const o1 = orientation2D(a, b, c);
  const o2 = orientation2D(a, b, d);
  const o3 = orientation2D(c, d, a);
  const o4 = orientation2D(c, d, b);
  const eps = 1e-9;
  return (
    ((o1 > eps && o2 < -eps) || (o1 < -eps && o2 > eps)) &&
    ((o3 > eps && o4 < -eps) || (o3 < -eps && o4 > eps))
  );
}

function isPolygonSelfIntersecting(points: readonly Point2D[]): boolean {
  const n = points.length;
  if (n < 4) {
    return false;
  }
  for (let i = 0; i < n; i++) {
    const a1 = points[i]!;
    const a2 = points[(i + 1) % n]!;
    for (let j = i + 2; j < n; j++) {
      if (i === 0 && j === n - 1) {
        continue;
      }
      const b1 = points[j]!;
      const b2 = points[(j + 1) % n]!;
      if (segmentsProperlyIntersect(a1, a2, b1, b2)) {
        return true;
      }
    }
  }
  return false;
}

/**
 * Nokta poligon içinde veya sınırında mı (ray-casting + kenar toleransı).
 */
export function isPointInsideOrOnPolygon(
  p: Point2D,
  polygon: readonly Point2D[],
  eps = 1e-5,
): boolean {
  const n = polygon.length;
  if (n < 3) {
    return false;
  }
  for (let i = 0; i < n; i++) {
    const a = polygon[i]!;
    const b = polygon[(i + 1) % n]!;
    if (pointToSegmentDist(p, a, b) <= eps) {
      return true;
    }
  }
  let inside = false;
  for (let i = 0, j = n - 1; i < n; j = i++) {
    const pi = polygon[i]!;
    const pj = polygon[j]!;
    const intersect =
      pi.y > p.y !== pj.y > p.y &&
      p.x < ((pj.x - pi.x) * (p.y - pi.y)) / (pj.y - pi.y) + pi.x;
    if (intersect) {
      inside = !inside;
    }
  }
  return inside;
}

function collinearOverlapLength(
  a1: Point2D,
  a2: Point2D,
  b1: Point2D,
  b2: Point2D,
  tolM: number,
): number {
  const lenA = segLength(a1, a2);
  const lenB = segLength(b1, b2);
  if (lenA <= 1e-9 || lenB <= 1e-9) {
    return 0;
  }
  const ux = (a2.x - a1.x) / lenA;
  const uy = (a2.y - a1.y) / lenA;
  const vx = (b2.x - b1.x) / lenB;
  const vy = (b2.y - b1.y) / lenB;

  // Paralellik kontrolü: |cross| <= sin(1.5°) ≈ 0.026
  const cross = Math.abs(ux * vy - uy * vx);
  if (cross > 0.026) {
    return 0;
  }

  // Dik uzaklık kontrolü
  const perp1 = Math.abs((b1.x - a1.x) * uy - (b1.y - a1.y) * ux);
  const perp2 = Math.abs((b2.x - a1.x) * uy - (b2.y - a1.y) * ux);
  if (Math.max(perp1, perp2) > tolM) {
    return 0;
  }

  // İzdüşüm aralığı örtüşmesi
  const tB1 = (b1.x - a1.x) * ux + (b1.y - a1.y) * uy;
  const tB2 = (b2.x - a1.x) * ux + (b2.y - a1.y) * uy;
  const minB = Math.min(tB1, tB2);
  const maxB = Math.max(tB1, tB2);
  const overlapStart = Math.max(0, minB);
  const overlapEnd = Math.min(lenA, maxB);
  return Math.max(0, overlapEnd - overlapStart);
}

/**
 * Bir açının (radyan) en yakın ortogonal eksenden (0°, 90°, 180°, 270°) derece cinsinden sapmasını döndürür.
 */
function orthogonalAngleDeviationDeg(angleRad: number): number {
  const rawDeg = ((angleRad * 180) / Math.PI) % 90;
  const normalized = rawDeg < 0 ? rawDeg + 90 : rawDeg;
  return Math.min(normalized, 90 - normalized);
}

function getColumnReachM(col: ColumnEntityV2): number {
  if (col.sectionKind === "circle" && col.diameterM !== undefined) {
    return col.diameterM / 2;
  }
  return Math.hypot(col.bM / 2, col.hM / 2);
}

function getColumnAreaM2(col: ColumnEntityV2): number {
  if (col.sectionKind === "circle") {
    const d = col.diameterM ?? col.bM;
    return Math.PI * (d / 2) * (d / 2);
  }
  if (col.sectionKind === "polygon" && col.polygonPointsM && col.polygonPointsM.length >= 3) {
    return polygonArea(col.polygonPointsM);
  }
  return col.bM * col.hM;
}

function getWallEffectiveHeightM(wall: ShearWallEntityV2, floor: FloorV2 | undefined): number {
  if (wall.heightOverrideM !== null) {
    return wall.heightOverrideM;
  }
  return (floor?.heightM ?? 3.0) + wall.topOffsetM - wall.baseOffsetM;
}

function sortById<T extends { id: string }>(items: readonly T[]): T[] {
  return [...items].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
}

/**
 * HsyncadDocumentV2 üzerinde 15 maddelik ideCAD Geometri Kontrolünü çalıştırır.
 */
export function runGeometryCheck15(
  doc: HsyncadDocumentV2,
  options: GeometryCheckOptions = {},
): GeometryCheckReport {
  const thresholds: GeometryCheckThresholds = {
    ...DEFAULT_GEOMETRY_CHECK_THRESHOLDS,
    ...options.thresholds,
  };
  const applyAllFloors = options.applyAllFloors ?? true;
  const targetFloorId = options.targetFloorId;

  const isRuleEnabled = (index: GeometryCheckIndex): boolean =>
    options.enabledRules?.[index] ?? true;

  const isFloorInScope = (floorId: string | null): boolean => {
    if (applyAllFloors || !targetFloorId) {
      return true;
    }
    return floorId === targetFloorId;
  };

  let checkedRules = 0;
  for (const rule of GEOMETRY_CHECK_15_CATALOG) {
    if (isRuleEnabled(rule.checkIndex)) {
      checkedRules += 1;
    }
  }

  const findings: GeometryCheckFinding[] = [];
  const pushFinding = (
    checkIndex: GeometryCheckIndex,
    severity: GeometryCheckSeverity,
    storyId: string | null,
    elementIds: readonly string[],
    message: string,
    suggestedFix: string,
  ): void => {
    if (!isRuleEnabled(checkIndex) || !isFloorInScope(storyId)) {
      return;
    }
    const rule = RULE_BY_INDEX.get(checkIndex)!;
    const sortedIds = [...new Set(elementIds)].sort();
    findings.push({
      checkIndex: rule.checkIndex,
      controlId: rule.controlId,
      code: rule.code,
      idecadLabel: rule.idecadLabel,
      severity,
      storyId,
      elementIds: sortedIds,
      message,
      suggestedFix,
    });
  };

  const g = doc.graph;
  const floorById = new Map(g.floors.map((f) => [f.id, f]));
  const materialById = new Map<string, MaterialV2>(g.materials.map((m) => [m.id, m]));
  const colById = new Map(g.columns.map((c) => [c.id, c]));
  const beamById = new Map(g.beams.map((b) => [b.id, b]));
  const wallById = new Map(g.shearWalls.map((w) => [w.id, w]));
  const slabById = new Map(g.slabs.map((s) => [s.id, s]));
  const raftById = new Map<string, RaftFoundationV2>();
  for (const fnd of g.foundations) {
    if (fnd.foundationKind === "raft") {
      raftById.set(fnd.id, fnd);
    }
  }
  const designAxisById = new Map(g.designAxes.map((d) => [d.id, d]));

  // =========================================================================
  // GK-1 (1021): Kısa objeler
  // =========================================================================
  if (isRuleEnabled(1)) {
    const checkLinearShort = (
      id: string,
      name: string,
      kindTr: string,
      floorId: string,
      start: Point2D,
      end: Point2D,
    ): void => {
      const len = segLength(start, end);
      if (len < thresholds.minObjectLengthM) {
        pushFinding(
          1,
          "error",
          floorId,
          [id],
          `${kindTr} "${name}" uzunluğu (${(len * 100).toFixed(1)} cm) minimum obje uzunluğu (${(thresholds.minObjectLengthM * 100).toFixed(1)} cm) altındadır.`,
          `Kısa elemanı silin veya uç düğümlerini komşu taşıyıcıya birleştirin.`,
        );
      }
    };

    for (const b of sortById(g.beams)) {
      checkLinearShort(b.id, b.name, "Kiriş", b.floorId, b.start, b.end);
    }
    for (const bb of sortById(g.bandBeams)) {
      checkLinearShort(bb.id, bb.name, "Bant kiriş", bb.floorId, bb.start, bb.end);
    }
    for (const w of sortById(g.shearWalls)) {
      checkLinearShort(w.id, w.name, "Perde", w.floorId, w.start, w.end);
    }
    for (const pw of sortById(g.partitionWalls)) {
      checkLinearShort(pw.id, pw.name, "Bölme duvarı", pw.floorId, pw.start, pw.end);
    }
    for (const ax of sortById(g.axes)) {
      checkLinearShort(ax.id, ax.name, "Aks", ax.floorId, ax.start, ax.end);
    }
    for (const fnd of sortById(g.foundations)) {
      if (fnd.foundationKind === "continuous" || fnd.foundationKind === "tieBeam") {
        checkLinearShort(
          fnd.id,
          fnd.name,
          fnd.foundationKind === "continuous" ? "Sürekli temel" : "Temel bağ kirişi",
          fnd.floorId,
          fnd.start,
          fnd.end,
        );
      }
    }
    for (const s of sortById(g.slabs)) {
      for (let i = 0; i < s.contour.length; i++) {
        const len = segLength(s.contour[i]!, s.contour[(i + 1) % s.contour.length]!);
        if (len < thresholds.minObjectLengthM) {
          pushFinding(
            1,
            "error",
            s.floorId,
            [s.id],
            `Döşeme "${s.name}" konturunun ${i + 1}. kenarı (${(len * 100).toFixed(1)} cm) minimum obje uzunluğu altındadır.`,
            `Döşeme köşe noktalarındaki mikro kırığı temizleyin.`,
          );
          break;
        }
      }
    }
  }

  // =========================================================================
  // GK-2 (1033): Üst üste olan objeler
  // =========================================================================
  if (isRuleEnabled(2)) {
    const cols = sortById(g.columns);
    for (let i = 0; i < cols.length; i++) {
      for (let j = i + 1; j < cols.length; j++) {
        const a = cols[i]!;
        const b = cols[j]!;
        if (a.floorId !== b.floorId) {
          continue;
        }
        const dist = segLength(a.position, b.position);
        const minClear = 0.5 * (Math.min(a.bM, a.hM) + Math.min(b.bM, b.hM)) - thresholds.overlapToleranceM;
        if (dist <= thresholds.overlapToleranceM || dist < Math.max(0, minClear)) {
          pushFinding(
            2,
            "error",
            a.floorId,
            [a.id, b.id],
            `Kolonlar "${a.name}" ve "${b.name}" aynı katta üst üste/çakışık yerleşmiştir (merkez mesafesi ${(dist * 100).toFixed(1)} cm).`,
            `Çakışan kolonlardan birini silin veya kaçıklık/konum bilgisini düzeltin.`,
          );
        }
      }
    }

    const beams = sortById(g.beams);
    for (let i = 0; i < beams.length; i++) {
      for (let j = i + 1; j < beams.length; j++) {
        const a = beams[i]!;
        const b = beams[j]!;
        if (a.floorId !== b.floorId) {
          continue;
        }
        const overlap = collinearOverlapLength(a.start, a.end, b.start, b.end, thresholds.overlapToleranceM);
        if (overlap > thresholds.overlapToleranceM) {
          pushFinding(
            2,
            "error",
            a.floorId,
            [a.id, b.id],
            `Kirişler "${a.name}" ve "${b.name}" aynı eksende ${(overlap * 100).toFixed(1)} cm boyunca üst üste binmektedir.`,
            `Üst üste binen kirişlerden fazlalığı kaldırın veya düğüm noktalarını ayırın.`,
          );
        }
      }
    }

    const walls = sortById(g.shearWalls);
    for (let i = 0; i < walls.length; i++) {
      for (let j = i + 1; j < walls.length; j++) {
        const a = walls[i]!;
        const b = walls[j]!;
        if (a.floorId !== b.floorId) {
          continue;
        }
        const overlap = collinearOverlapLength(a.start, a.end, b.start, b.end, thresholds.overlapToleranceM);
        if (overlap > thresholds.overlapToleranceM) {
          pushFinding(
            2,
            "error",
            a.floorId,
            [a.id, b.id],
            `Perdeler "${a.name}" ve "${b.name}" ${(overlap * 100).toFixed(1)} cm boyunca üst üste çakışmaktadır.`,
            `Üst üste binen perde parçasını temizleyin veya tek perde olarak birleştirin.`,
          );
        }
      }
    }

    const slabs = sortById(g.slabs);
    for (let i = 0; i < slabs.length; i++) {
      for (let j = i + 1; j < slabs.length; j++) {
        const a = slabs[i]!;
        const b = slabs[j]!;
        if (a.floorId !== b.floorId || a.contour.length < 3 || b.contour.length < 3) {
          continue;
        }
        const centA = polygonCentroid(a.contour);
        const centB = polygonCentroid(b.contour);
        if (
          isPointInsideOrOnPolygon(centA, b.contour, 1e-4) ||
          isPointInsideOrOnPolygon(centB, a.contour, 1e-4)
        ) {
          pushFinding(
            2,
            "error",
            a.floorId,
            [a.id, b.id],
            `Döşemeler "${a.name}" ve "${b.name}" aynı katta üst üste çakışmaktadır.`,
            `Çakışan döşeme konturlarını ayırın veya fazlalık döşemeyi silin.`,
          );
        }
      }
    }
  }

  // =========================================================================
  // GK-3 (1023): Kolon/kiriş-perde kesişimleri
  // =========================================================================
  if (isRuleEnabled(3)) {
    const verifyBeamEnd = (
      beam: BeamEntityV2,
      endLabel: "başlangıç" | "bitiş",
      endPt: Point2D,
      conn: BeamEndConnectionV2 | null,
    ): void => {
      if (!conn) {
        return;
      }
      if (conn.kind === "column") {
        const col = colById.get(conn.entityId);
        if (!col) {
          pushFinding(
            3,
            "error",
            beam.floorId,
            [beam.id],
            `Kiriş "${beam.name}" ${endLabel} bağlantısı var olmayan kolona ("${conn.entityId}") işaret ediyor.`,
            `Kiriş ${endLabel} düğümünü geçerli bir kolona yeniden bağlayın.`,
          );
          return;
        }
        if (col.floorId !== beam.floorId) {
          pushFinding(
            3,
            "error",
            beam.floorId,
            [beam.id, col.id],
            `Kiriş "${beam.name}" farklı kattaki "${col.name}" kolonuna bağlanmıştır.`,
            `Kirişi aynı kattaki taşıyıcı kolona bağlayın.`,
          );
          return;
        }
        const dist = segLength(endPt, col.position);
        const maxAllowed = getColumnReachM(col) + thresholds.connectionToleranceM;
        if (dist > maxAllowed) {
          pushFinding(
            3,
            "error",
            beam.floorId,
            [beam.id, col.id],
            `Kiriş "${beam.name}" ${endLabel} ucu bağlı olduğu "${col.name}" kolonundan ${(dist * 100).toFixed(1)} cm kopuk kalmıştır.`,
            `Kiriş ucunu kolon düğüm noktasına veya yüzüne oturtun.`,
          );
        }
      } else if (conn.kind === "wall") {
        const wall = wallById.get(conn.entityId);
        if (!wall || wall.floorId !== beam.floorId) {
          pushFinding(
            3,
            "error",
            beam.floorId,
            wall ? [beam.id, wall.id] : [beam.id],
            `Kiriş "${beam.name}" ${endLabel} bağlantısı geçersiz/farklı kat perdesine ("${conn.entityId}") işaret ediyor.`,
            `Kiriş ucunu aynı kattaki geçerli perdeye bağlayın.`,
          );
          return;
        }
        const dist = pointToSegmentDist(endPt, wall.start, wall.end);
        const maxAllowed = wall.thicknessM / 2 + thresholds.connectionToleranceM;
        if (dist > maxAllowed) {
          pushFinding(
            3,
            "error",
            beam.floorId,
            [beam.id, wall.id],
            `Kiriş "${beam.name}" ${endLabel} ucu bağlı olduğu "${wall.name}" perdesine temas etmiyor (mesafe ${(dist * 100).toFixed(1)} cm).`,
            `Kiriş ucunu perde düğümüne veya aksına uzatın.`,
          );
        }
      } else {
        const hostBeam = beamById.get(conn.entityId);
        if (!hostBeam || hostBeam.floorId !== beam.floorId || hostBeam.id === beam.id) {
          pushFinding(
            3,
            "error",
            beam.floorId,
            hostBeam ? [beam.id, hostBeam.id] : [beam.id],
            `Kiriş "${beam.name}" ${endLabel} saplama bağlantısı geçersiz kirişe ("${conn.entityId}") işaret ediyor.`,
            `Saplama kiriş ucunu aynı kattaki ana kiriş gövdesine bağlayın.`,
          );
          return;
        }
        const dist = pointToSegmentDist(endPt, hostBeam.start, hostBeam.end);
        const maxAllowed = hostBeam.bM / 2 + thresholds.connectionToleranceM;
        if (dist > maxAllowed) {
          pushFinding(
            3,
            "error",
            beam.floorId,
            [beam.id, hostBeam.id],
            `Saplama kiriş "${beam.name}" ${endLabel} ucu ana kiriş "${hostBeam.name}" ekseninden ${(dist * 100).toFixed(1)} cm kopuktur.`,
            `Saplama kiriş ucunu ana kiriş aksına oturtun.`,
          );
        }
      }
    };

    for (const beam of sortById(g.beams)) {
      verifyBeamEnd(beam, "başlangıç", beam.start, beam.connections.start);
      verifyBeamEnd(beam, "bitiş", beam.end, beam.connections.end);
    }

    // Kolon-perde hatalı kesişim denetimi
    for (const col of sortById(g.columns)) {
      for (const wall of sortById(g.shearWalls)) {
        if (col.floorId !== wall.floorId) {
          continue;
        }
        const distToSeg = pointToSegmentDist(col.position, wall.start, wall.end);
        const distStart = segLength(col.position, wall.start);
        const distEnd = segLength(col.position, wall.end);
        const colHalf = Math.min(col.bM, col.hM) / 2;
        // Perde uç başlığına temas normal olabilir, ancak perde iç gövdesinin içine gömülen kolon hatalı kesişimdir
        if (
          distToSeg < wall.thicknessM / 2 + colHalf - thresholds.overlapToleranceM &&
          distStart > colHalf + thresholds.overlapToleranceM &&
          distEnd > colHalf + thresholds.overlapToleranceM
        ) {
          pushFinding(
            3,
            "warning",
            col.floorId,
            [col.id, wall.id],
            `Kolon "${col.name}" ile perde "${wall.name}" gövde içinde kesişmektedir.`,
            `Kolon-perde birleşimini perde ucuna taşıyın veya perdeyi bölün.`,
          );
        }
      }
    }
  }

  // =========================================================================
  // GK-4 (1024): Düşey süreklilik
  // =========================================================================
  if (isRuleEnabled(4) && g.floors.length > 1) {
    const sortedFloors = [...g.floors].sort((a, b) =>
      a.index !== b.index ? a.index - b.index : a.elevationM - b.elevationM,
    );
    const prevFloorById = new Map<string, FloorV2>();
    for (let i = 1; i < sortedFloors.length; i++) {
      prevFloorById.set(sortedFloors[i]!.id, sortedFloors[i - 1]!);
    }

    for (const col of sortById(g.columns)) {
      const prevFloor = prevFloorById.get(col.floorId);
      if (!prevFloor) {
        continue;
      }
      const lowerCols = g.columns.filter((c) => c.floorId === prevFloor.id);
      const lowerWalls = g.shearWalls.filter((w) => w.floorId === prevFloor.id);

      const supportedByCol = lowerCols.some(
        (lc) =>
          segLength(col.position, lc.position) <=
          thresholds.continuityToleranceM + Math.max(getColumnReachM(col), getColumnReachM(lc)),
      );
      const supportedByWall = lowerWalls.some(
        (lw) =>
          pointToSegmentDist(col.position, lw.start, lw.end) <=
          thresholds.continuityToleranceM + lw.thicknessM / 2 + getColumnReachM(col),
      );

      if (!supportedByCol && !supportedByWall) {
        pushFinding(
          4,
          "error",
          col.floorId,
          [col.id],
          `Kolon "${col.name}" alt kattaki ("${prevFloor.name}") herhangi bir kolon veya perde üzerine oturmuyor (düşey süreksizlik).`,
          `Alt katta aynı eksende taşıyıcı kolon/perde oluşturun veya kolon konumunu hizalayın.`,
        );
      }
    }

    for (const wall of sortById(g.shearWalls)) {
      const prevFloor = prevFloorById.get(wall.floorId);
      if (!prevFloor) {
        continue;
      }
      const lowerWalls = g.shearWalls.filter((w) => w.floorId === prevFloor.id);
      const lowerCols = g.columns.filter((c) => c.floorId === prevFloor.id);
      const wallMid: Point2D = {
        x: (wall.start.x + wall.end.x) / 2,
        y: (wall.start.y + wall.end.y) / 2,
      };
      const supportedByLowerWall = lowerWalls.some(
        (lw) =>
          collinearOverlapLength(
            wall.start,
            wall.end,
            lw.start,
            lw.end,
            thresholds.continuityToleranceM + wall.thicknessM,
          ) > thresholds.minObjectLengthM ||
          pointToSegmentDist(wallMid, lw.start, lw.end) <= thresholds.continuityToleranceM + lw.thicknessM,
      );
      const supportedByBothEndCols =
        lowerCols.some((c) => segLength(wall.start, c.position) <= thresholds.continuityToleranceM + getColumnReachM(c)) &&
        lowerCols.some((c) => segLength(wall.end, c.position) <= thresholds.continuityToleranceM + getColumnReachM(c));

      if (!supportedByLowerWall && !supportedByBothEndCols) {
        pushFinding(
          4,
          "error",
          wall.floorId,
          [wall.id],
          `Perde "${wall.name}" alt katta ("${prevFloor.name}") süreklilik sağlamıyor (altta taşıyıcı perde yok).`,
          `TBDY 2018 gereği perdeyi temele kadar kesintisiz indiriniz.`,
        );
      }
    }
  }

  // =========================================================================
  // GK-5 (1026): Aynı isimli objeler
  // =========================================================================
  if (isRuleEnabled(5)) {
    const namesByFloor = new Map<string, Map<string, string[]>>();
    const registerName = (floorId: string, name: string, id: string): void => {
      const clean = name.trim();
      if (!clean) {
        return;
      }
      let floorMap = namesByFloor.get(floorId);
      if (!floorMap) {
        floorMap = new Map<string, string[]>();
        namesByFloor.set(floorId, floorMap);
      }
      const list = floorMap.get(clean) ?? [];
      list.push(id);
      floorMap.set(clean, list);
    };

    for (const c of sortById(g.columns)) registerName(c.floorId, c.name, c.id);
    for (const b of sortById(g.beams)) registerName(b.floorId, b.name, b.id);
    for (const bb of sortById(g.bandBeams)) registerName(bb.floorId, bb.name, bb.id);
    for (const w of sortById(g.shearWalls)) registerName(w.floorId, w.name, w.id);
    for (const s of sortById(g.slabs)) registerName(s.floorId, s.name, s.id);
    for (const f of sortById(g.foundations)) registerName(f.floorId, f.name, f.id);
    for (const st of sortById(g.stairs)) registerName(st.floorId, st.name, st.id);
    for (const ax of sortById(g.axes)) registerName(ax.floorId, ax.name, ax.id);
    for (const op of sortById(g.openings)) registerName(op.floorId, op.name, op.id);

    for (const [floorId, floorMap] of namesByFloor.entries()) {
      for (const [name, ids] of floorMap.entries()) {
        if (ids.length > 1) {
          pushFinding(
            5,
            "error",
            floorId,
            ids,
            `Aynı katta "${name}" adını taşıyan ${ids.length} adet obje tespit edildi (${ids.join(", ")}).`,
            `"Objeleri Otomatik Adlandır" komutuyla benzersiz etiket atayın.`,
          );
        }
      }
    }
  }

  // =========================================================================
  // GK-6 (1030): Yetersiz ya da hatalı hesap aksı çizilmiş döşemeler
  // =========================================================================
  if (isRuleEnabled(6)) {
    const axesByHost = new Map<string, DesignAxisEntityV2[]>();
    for (const da of sortById(g.designAxes)) {
      const list = axesByHost.get(da.hostId) ?? [];
      list.push(da);
      axesByHost.set(da.hostId, list);

      // Aks geometrisi kontrolü
      let totalLen = 0;
      for (let i = 1; i < da.pointsM.length; i++) {
        totalLen += segLength(da.pointsM[i - 1]!, da.pointsM[i]!);
      }
      if (da.pointsM.length < 2 || totalLen < thresholds.minObjectLengthM) {
        pushFinding(
          6,
          "error",
          da.floorId,
          [da.id, da.hostId],
          `Hesap aksı "${da.name}" geçersiz veya çok kısa (${(totalLen * 100).toFixed(1)} cm).`,
          `Hesap aksını en az 2 geçerli nokta ile yeniden çizin.`,
        );
      }
    }

    const checkHostAxes = (
      hostId: string,
      hostName: string,
      hostKindTr: string,
      floorId: string,
      declaredAxisIds: readonly string[],
      requireTwoDirections: boolean,
    ): void => {
      for (const daId of declaredAxisIds) {
        if (!designAxisById.has(daId)) {
          pushFinding(
            6,
            "error",
            floorId,
            [hostId],
            `${hostKindTr} "${hostName}" var olmayan hesap aksına ("${daId}") referans veriyor.`,
            `Bozuk hesap aksı referansını temizleyip yeniden oluşturun.`,
          );
        }
      }
      const linkedAxes = axesByHost.get(hostId) ?? [];
      if (linkedAxes.length === 0) {
        pushFinding(
          6,
          "error",
          floorId,
          [hostId],
          `${hostKindTr} "${hostName}" için hiç betonarme hesap aksı çizilmemiştir.`,
          `X ve Y doğrultularında en az iki betonarme hesap aksı tanımlayın.`,
        );
        return;
      }
      if (requireTwoDirections) {
        const dirs = new Set(linkedAxes.map((a) => a.direction));
        const hasTwoOrthogonal = (dirs.has("x") && dirs.has("y")) || linkedAxes.length >= 2 && dirs.has("custom");
        if (!hasTwoOrthogonal) {
          pushFinding(
            6,
            "warning",
            floorId,
            [hostId, ...linkedAxes.map((a) => a.id)],
            `${hostKindTr} "${hostName}" üzerinde yalnızca tek yönlü hesap aksı mevcut (X ve Y eksenlerinden biri eksik).`,
            `Eksik doğrultudaki betonarme hesap aksını ekleyin.`,
          );
        }
      }
    };

    for (const s of sortById(g.slabs)) {
      checkHostAxes(s.id, s.name, "Döşeme", s.floorId, s.designAxisIds, s.slabSystem !== "ribbed");
    }
    for (const r of sortById([...raftById.values()])) {
      checkHostAxes(r.id, r.name, "Radye temel", r.floorId, r.designAxisIds, true);
    }
    for (const st of sortById(g.stairs)) {
      if (st.designAxisIds.length > 6) {
        pushFinding(
          6,
          "error",
          st.floorId,
          [st.id],
          `Merdiven "${st.name}" üzerinde ${st.designAxisIds.length} adet hesap aksı tanımlı (ideCAD üst sınırı 6'dır).`,
          `Merdiven hesap aksı sayısını en fazla 6 olacak şekilde azaltın.`,
        );
      }
    }
  }

  // =========================================================================
  // GK-7 (1031): Döşeme kotları (ve kapalı kontur kontrolü)
  // =========================================================================
  if (isRuleEnabled(7)) {
    for (const s of sortById(g.slabs)) {
      const area = polygonArea(s.contour);
      if (s.contour.length < 3 || isPolygonSelfIntersecting(s.contour) || area < thresholds.minSlabAreaM2) {
        pushFinding(
          7,
          "error",
          s.floorId,
          [s.id],
          `Döşeme "${s.name}" kapalı ve geçerli bir alan oluşturmuyor (köşe=${s.contour.length}, alan=${area.toFixed(3)} m²).`,
          `Döşeme kenarlarını kendini kesmeyen kapalı bir poligon olarak düzeltin.`,
        );
      }

      const floor = floorById.get(s.floorId);
      const maxExtremeOffset = (floor?.heightM ?? 3.0) * 0.5;
      if (Math.abs(s.topOffsetM) > maxExtremeOffset) {
        pushFinding(
          7,
          "error",
          s.floorId,
          [s.id],
          `Döşeme "${s.name}" üst kot ofseti (${(s.topOffsetM * 100).toFixed(1)} cm) kat yüksekliğine göre aşırı sapmıştır.`,
          `Döşeme kotunu kat düzlemine uygun değere çekin.`,
        );
      } else if (Math.abs(s.topOffsetM) > thresholds.maxSlabElevationDiffM) {
        pushFinding(
          7,
          "warning",
          s.floorId,
          [s.id],
          `Döşeme "${s.name}" üst kot ofseti (${(s.topOffsetM * 100).toFixed(1)} cm) eşik değeri (${(thresholds.maxSlabElevationDiffM * 100).toFixed(1)} cm) aşmaktadır.`,
          `Döşeme kotu ile çevre kiriş üst kotlarının uyumlu olduğunu doğrulayın.`,
        );
      }

      if (s.slabSystem === "dropped" && s.topOffsetM >= 0) {
        pushFinding(
          7,
          "warning",
          s.floorId,
          [s.id],
          `Düşük döşeme "${s.name}" için negatif kot (topOffsetM < 0) beklenirken ${s.topOffsetM.toFixed(3)} m girilmiştir.`,
          `Düşük döşeme üst kotunu negatif bir değer (örn. -0.10 m) olarak tanımlayın.`,
        );
      }

      for (const bndId of s.boundaryElementIds) {
        const bBeam = beamById.get(bndId);
        const bWall = wallById.get(bndId);
        if (!bBeam && !bWall) {
          pushFinding(
            7,
            "error",
            s.floorId,
            [s.id],
            `Döşeme "${s.name}" sınır listesinde var olmayan eleman ("${bndId}") bulunmaktadır.`,
            `Döşeme sınır elemanlarını güncelleyin.`,
          );
          continue;
        }
        if (bBeam) {
          const avgBeamTop = (bBeam.topOffsetM + bBeam.endTopOffsetM) / 2;
          const diff = Math.abs(s.topOffsetM - avgBeamTop);
          if (diff > thresholds.maxSlabElevationDiffM) {
            pushFinding(
              7,
              "warning",
              s.floorId,
              [s.id, bBeam.id],
              `Döşeme "${s.name}" kotu ile sınır kirişi "${bBeam.name}" kotu arasında ${(diff * 100).toFixed(1)} cm fark vardır.`,
              `Kiriş veya döşeme üst kotunu hizalayın.`,
            );
          }
        }
      }
    }
  }

  // =========================================================================
  // GK-8 (1032): Mesnetsiz kirişler/aşıklar
  // =========================================================================
  if (isRuleEnabled(8)) {
    for (const beam of sortById(g.beams)) {
      const hasStart = beam.connections.start !== null;
      const hasEnd = beam.connections.end !== null;

      if (!hasStart && !hasEnd) {
        pushFinding(
          8,
          "error",
          beam.floorId,
          [beam.id],
          `Kiriş "${beam.name}" her iki ucundan da mesnetsiz (tamamen boşta) kalmıştır.`,
          `Kiriş uçlarını kolon, perde veya ana kiriş mesnetlerine bağlayın.`,
        );
      } else if (!hasStart || !hasEnd) {
        const freeEndLabel = !hasStart ? "başlangıç" : "bitiş";
        if (beam.role === "secondary" || beam.role === "coupling") {
          pushFinding(
            8,
            "error",
            beam.floorId,
            [beam.id],
            `${beam.role === "secondary" ? "Saplama" : "Bağ"} kiriş "${beam.name}" ${freeEndLabel} ucu boşta kalmıştır.`,
            `Boşta kalan ucu karşı taşıyıcı kiriş, kolon veya perdeye bağlayın.`,
          );
        } else {
          pushFinding(
            8,
            "warning",
            beam.floorId,
            [beam.id],
            `Ana kiriş "${beam.name}" ${freeEndLabel} ucu serbesttir (konsol kiriş değilse mesnet eksiktir).`,
            `Konsol değilse serbest ucu taşıyıcı elemana bağlayın; konsol ise detayını doğrulayın.`,
          );
        }
      }
    }
  }

  // =========================================================================
  // GK-9 (1035): Eğimli döşemeleri denetle
  // =========================================================================
  if (isRuleEnabled(9)) {
    for (const beam of sortById(g.beams)) {
      const dz = Math.abs(beam.topOffsetM - beam.endTopOffsetM);
      if (dz <= 1e-4) {
        continue;
      }
      const len = segLength(beam.start, beam.end);
      const slope = len > 1e-6 ? dz / len : Infinity;
      if (slope > thresholds.maxSlabSlopeRatio) {
        pushFinding(
          9,
          "error",
          beam.floorId,
          [beam.id],
          `Eğimli kiriş "${beam.name}" eğim oranı (${(slope * 100).toFixed(1)}%) izin verilen üst sınırı (${(thresholds.maxSlabSlopeRatio * 100).toFixed(0)}%) aşmaktadır.`,
          `Kiriş uç kotlarını düzeltin.`,
        );
      }
    }

    for (const s of sortById(g.slabs)) {
      for (const bndId of s.boundaryElementIds) {
        const bBeam = beamById.get(bndId);
        if (!bBeam) {
          continue;
        }
        const dz = Math.abs(bBeam.topOffsetM - bBeam.endTopOffsetM);
        if (dz > 1e-4) {
          const maxDiff = Math.max(
            Math.abs(s.topOffsetM - bBeam.topOffsetM),
            Math.abs(s.topOffsetM - bBeam.endTopOffsetM),
          );
          if (maxDiff > thresholds.maxSlabElevationDiffM) {
            pushFinding(
              9,
              "warning",
              s.floorId,
              [s.id, bBeam.id],
              `Döşeme "${s.name}" eğimli sınır kirişi "${bBeam.name}" ile kot uyuşmazlığı taşıyor (maks. fark ${(maxDiff * 100).toFixed(1)} cm).`,
              `Eğimli döşeme kot düzlemini sınır kiriş uç kotlarıyla eşleştirin.`,
            );
          }
        }
      }
    }
  }

  // =========================================================================
  // GK-10 (1040): Kaset ve nervür döşemeler
  // =========================================================================
  if (isRuleEnabled(10)) {
    for (const s of sortById(g.slabs)) {
      if (s.slabSystem !== "ribbed" && s.slabSystem !== "waffle") {
        continue;
      }
      const sysTr = s.slabSystem === "ribbed" ? "Nervür" : "Kaset";
      if (s.thicknessM < thresholds.minRibbedWaffleThicknessM) {
        pushFinding(
          10,
          "error",
          s.floorId,
          [s.id],
          `${sysTr} döşeme "${s.name}" toplam yüksekliği (${(s.thicknessM * 100).toFixed(1)} cm) minimum sınır (${(thresholds.minRibbedWaffleThicknessM * 100).toFixed(1)} cm) altındadır.`,
          `TS 500/TBDY 2018 gereği nervür/kaset yüksekliğini en az ${(thresholds.minRibbedWaffleThicknessM * 100).toFixed(0)} cm yapın.`,
        );
      }
      if (s.boundaryElementIds.length < 3) {
        pushFinding(
          10,
          "warning",
          s.floorId,
          [s.id],
          `${sysTr} döşeme "${s.name}" çevresinde yeterli sınır taşıyıcı elemanı tanımlanmamıştır.`,
          `Dişlerin mesnetlendiği çevre kiriş/perdeleri sınır listesine ekleyin.`,
        );
      }
    }
  }

  // =========================================================================
  // GK-11 (1036): Statik özellikleri kullanıcı tanımlı elemanlar
  // =========================================================================
  if (isRuleEnabled(11)) {
    for (const col of sortById(g.columns)) {
      const reasons: string[] = [];
      if (col.heightOverrideM !== null) reasons.push("özel boy");
      if (col.leanXM !== 0 || col.leanYM !== 0) reasons.push("eğik kolon");
      if (col.support.stiffness !== null) reasons.push("yay mesnet");
      if (col.rebarLockDS.mode !== "auto") reasons.push(`DS=${col.rebarLockDS.mode}`);
      if (reasons.length > 0) {
        pushFinding(
          11,
          "warning",
          col.floorId,
          [col.id],
          `Kolon "${col.name}" kullanıcı tanımlı statik özellik içeriyor (${reasons.join(", ")}).`,
          `Bu özel atamaların güncel tasarım kararlarıyla uyumlu olduğunu doğrulayın.`,
        );
      }
    }
    for (const beam of sortById(g.beams)) {
      const reasons: string[] = [];
      if (beam.isInverted) reasons.push("ters kiriş");
      if (beam.curveSagittaM !== 0) reasons.push("eğrisel kiriş");
      if (beam.rebarLockDS.mode !== "auto") reasons.push(`DS=${beam.rebarLockDS.mode}`);
      if (reasons.length > 0) {
        pushFinding(
          11,
          "warning",
          beam.floorId,
          [beam.id],
          `Kiriş "${beam.name}" kullanıcı tanımlı statik özellik içeriyor (${reasons.join(", ")}).`,
          `Özel kiriş ayarlarını analiz öncesi gözden geçirin.`,
        );
      }
    }
    for (const wall of sortById(g.shearWalls)) {
      const reasons: string[] = [];
      if (wall.heightOverrideM !== null) reasons.push("özel boy");
      if (wall.rebarLockDS.mode !== "auto") reasons.push(`DS=${wall.rebarLockDS.mode}`);
      if (reasons.length > 0) {
        pushFinding(
          11,
          "warning",
          wall.floorId,
          [wall.id],
          `Perde "${wall.name}" kullanıcı tanımlı statik özellik içeriyor (${reasons.join(", ")}).`,
          `Özel perde ayarlarını doğrulayın.`,
        );
      }
    }
    for (const s of sortById(g.slabs)) {
      if (s.rebarLockDS.mode !== "auto") {
        pushFinding(
          11,
          "warning",
          s.floorId,
          [s.id],
          `Döşeme "${s.name}" üzerinde kullanıcı donatı kilidi aktif (DS=${s.rebarLockDS.mode}).`,
          `Geometri değiştiyse DS kilidini kontrol edin.`,
        );
      }
    }
    for (const fnd of sortById(g.foundations)) {
      if (fnd.rebarLockDS.mode !== "auto") {
        pushFinding(
          11,
          "warning",
          fnd.floorId,
          [fnd.id],
          `Temel "${fnd.name}" üzerinde kullanıcı donatı kilidi aktif (DS=${fnd.rebarLockDS.mode}).`,
          `Temel donatı kilidini tasarım sonrası teyit edin.`,
        );
      }
    }
    for (const st of sortById(g.stairs)) {
      if (st.rebarLockDS.mode !== "auto") {
        pushFinding(
          11,
          "warning",
          st.floorId,
          [st.id],
          `Merdiven "${st.name}" üzerinde kullanıcı donatı kilidi aktif (DS=${st.rebarLockDS.mode}).`,
          `Merdiven donatı kilidini teyit edin.`,
        );
      }
    }
  }

  // =========================================================================
  // GK-12 (1037): Statik malzemeleri hatalı objeler
  // =========================================================================
  if (isRuleEnabled(12)) {
    const checkConcreteMaterial = (
      id: string,
      name: string,
      kindTr: string,
      floorId: string,
      materialId: string,
    ): void => {
      const mat = materialById.get(materialId);
      if (!mat) {
        pushFinding(
          12,
          "error",
          floorId,
          [id],
          `${kindTr} "${name}" var olmayan bir malzemeye ("${materialId}") bağlıdır.`,
          `Elemana geçerli bir katalog beton malzemesi (örn. C25/30) atayın.`,
        );
        return;
      }
      if (mat.kind !== "concrete") {
        pushFinding(
          12,
          "error",
          floorId,
          [id],
          `${kindTr} "${name}" betonarme eleman olmasına rağmen beton dışı malzeme ("${mat.name}") taşımaktadır.`,
          `Betonarme elemana beton sınıfı atayın.`,
        );
        return;
      }
      if (
        mat.isCorruptedTemplate ||
        mat.fckMpa.state !== "known" ||
        mat.fckMpa.value <= 0 ||
        mat.elasticModulusMpa.state !== "known" ||
        mat.elasticModulusMpa.value <= 0 ||
        mat.unitWeightKnM3.state !== "known" ||
        mat.unitWeightKnM3.value <= 0 ||
        mat.poisson.state !== "known" ||
        mat.poisson.value <= 0 ||
        mat.poisson.value >= 0.5
      ) {
        pushFinding(
          12,
          "error",
          floorId,
          [id],
          `${kindTr} "${name}" fiziksel değerleri geçersiz veya bozuk şablon malzemesi ("${mat.name}") kullanmaktadır.`,
          `Bozuk/eksik malzemeyi standart katalog beton malzemesiyle değiştirin.`,
        );
      }
    };

    for (const c of sortById(g.columns)) checkConcreteMaterial(c.id, c.name, "Kolon", c.floorId, c.materialId);
    for (const b of sortById(g.beams)) checkConcreteMaterial(b.id, b.name, "Kiriş", b.floorId, b.materialId);
    for (const bb of sortById(g.bandBeams)) checkConcreteMaterial(bb.id, bb.name, "Bant kiriş", bb.floorId, bb.materialId);
    for (const w of sortById(g.shearWalls)) checkConcreteMaterial(w.id, w.name, "Perde", w.floorId, w.materialId);
    for (const s of sortById(g.slabs)) checkConcreteMaterial(s.id, s.name, "Döşeme", s.floorId, s.materialId);
    for (const f of sortById(g.foundations)) checkConcreteMaterial(f.id, f.name, "Temel", f.floorId, f.materialId);
    for (const st of sortById(g.stairs)) checkConcreteMaterial(st.id, st.name, "Merdiven", st.floorId, st.materialId);
  }

  // =========================================================================
  // GK-13 (1039): Hatalı açıyla yerleştirilmiş olası objeler
  // =========================================================================
  if (isRuleEnabled(13)) {
    const checkAngle = (
      id: string,
      name: string,
      kindTr: string,
      floorId: string,
      angleRad: number,
    ): void => {
      const devDeg = orthogonalAngleDeviationDeg(angleRad);
      if (devDeg > 1e-4 && devDeg <= thresholds.smallAngleToleranceDeg) {
        pushFinding(
          13,
          "warning",
          floorId,
          [id],
          `${kindTr} "${name}" ortogonal eksenden ${devDeg.toFixed(2)}° küçük açıyla sapmıştır (eşik: ≤${thresholds.smallAngleToleranceDeg.toFixed(1)}°).`,
          `İstenmeyen eğiklik varsa elemanı 0°/90° eksenine hizalayın.`,
        );
      }
    };

    for (const b of sortById(g.beams)) {
      if (segLength(b.start, b.end) >= thresholds.minObjectLengthM) {
        checkAngle(b.id, b.name, "Kiriş", b.floorId, Math.atan2(b.end.y - b.start.y, b.end.x - b.start.x));
      }
    }
    for (const bb of sortById(g.bandBeams)) {
      if (segLength(bb.start, bb.end) >= thresholds.minObjectLengthM) {
        checkAngle(bb.id, bb.name, "Bant kiriş", bb.floorId, Math.atan2(bb.end.y - bb.start.y, bb.end.x - bb.start.x));
      }
    }
    for (const w of sortById(g.shearWalls)) {
      if (segLength(w.start, w.end) >= thresholds.minObjectLengthM) {
        checkAngle(w.id, w.name, "Perde", w.floorId, Math.atan2(w.end.y - w.start.y, w.end.x - w.start.x));
      }
    }
    for (const ax of sortById(g.axes)) {
      if (ax.geometryKind === "line" && segLength(ax.start, ax.end) >= thresholds.minObjectLengthM) {
        checkAngle(ax.id, ax.name, "Aks", ax.floorId, Math.atan2(ax.end.y - ax.start.y, ax.end.x - ax.start.x));
      }
    }
    for (const col of sortById(g.columns)) {
      checkAngle(col.id, col.name, "Kolon", col.floorId, col.rotationRad);
    }
    for (const fnd of sortById(g.foundations)) {
      if (fnd.foundationKind === "continuous" || fnd.foundationKind === "tieBeam") {
        if (segLength(fnd.start, fnd.end) >= thresholds.minObjectLengthM) {
          checkAngle(
            fnd.id,
            fnd.name,
            fnd.foundationKind === "continuous" ? "Sürekli temel" : "Bağ kirişi",
            fnd.floorId,
            Math.atan2(fnd.end.y - fnd.start.y, fnd.end.x - fnd.start.x),
          );
        }
      }
    }
  }

  // =========================================================================
  // GK-14 (1041): Objelerin boyutlarını yönetmeliklere göre denetle
  // =========================================================================
  if (isRuleEnabled(14)) {
    for (const col of sortById(g.columns)) {
      if (col.sectionKind === "circle") {
        const dia = col.diameterM ?? col.bM;
        if (dia < thresholds.minCircleColumnDiaM) {
          pushFinding(
            14,
            "error",
            col.floorId,
            [col.id],
            `Dairesel kolon "${col.name}" çapı (${(dia * 100).toFixed(0)} cm) TBDY 2018 minimum çapı (${(thresholds.minCircleColumnDiaM * 100).toFixed(0)} cm) altındadır.`,
            `Kolon çapını en az ${(thresholds.minCircleColumnDiaM * 100).toFixed(0)} cm yapın.`,
          );
        }
      } else if (col.sectionKind === "rect") {
        const minSide = Math.min(col.bM, col.hM);
        const maxSide = Math.max(col.bM, col.hM);
        if (minSide < thresholds.minColumnDimM) {
          pushFinding(
            14,
            "error",
            col.floorId,
            [col.id],
            `Kolon "${col.name}" kısa kenarı (${(minSide * 100).toFixed(0)} cm) TBDY 2018 sınırı (${(thresholds.minColumnDimM * 100).toFixed(0)} cm) altındadır.`,
            `Kolon kesitini en az ${(thresholds.minColumnDimM * 100).toFixed(0)}×${(thresholds.minColumnDimM * 100).toFixed(0)} cm olacak şekilde büyütün.`,
          );
        } else if (minSide > 0 && maxSide / minSide > thresholds.minWallLengthRatio) {
          pushFinding(
            14,
            "warning",
            col.floorId,
            [col.id],
            `Kolon "${col.name}" uzun/kısa kenar oranı (${(maxSide / minSide).toFixed(1)}) 6 sınırını aştığı için perde olarak modellenmelidir.`,
            `Elemanı kolon yerine perde (Panel) olarak tanımlayın.`,
          );
        }
      } else {
        const area = getColumnAreaM2(col);
        const minArea = thresholds.minColumnDimM * thresholds.minColumnDimM;
        if (area < minArea) {
          pushFinding(
            14,
            "error",
            col.floorId,
            [col.id],
            `Poligon kolon "${col.name}" kesit alanı (${area.toFixed(3)} m²) minimum kolon alanı (${minArea.toFixed(3)} m²) altındadır.`,
            `Poligon kolon kesit boyutlarını büyütün.`,
          );
        }
      }
    }

    for (const beam of sortById(g.beams)) {
      if (beam.bM < thresholds.minBeamWidthM || beam.hM < thresholds.minBeamHeightM) {
        pushFinding(
          14,
          "error",
          beam.floorId,
          [beam.id],
          `Kiriş "${beam.name}" kesiti (${(beam.bM * 100).toFixed(0)}×${(beam.hM * 100).toFixed(0)} cm) yönetmelik minimumları (${(thresholds.minBeamWidthM * 100).toFixed(0)}×${(thresholds.minBeamHeightM * 100).toFixed(0)} cm) altındadır.`,
          `Kiriş kesitini en az büro standardı 25×50 cm olarak güncelleyin.`,
        );
      }
    }

    for (const wall of sortById(g.shearWalls)) {
      const len = segLength(wall.start, wall.end);
      if (!wall.isSubasman && wall.thicknessM < thresholds.minWallThicknessM) {
        pushFinding(
          14,
          "error",
          wall.floorId,
          [wall.id],
          `Perde "${wall.name}" kalınlığı (${(wall.thicknessM * 100).toFixed(0)} cm) TBDY 2018 minimum kalınlığı (${(thresholds.minWallThicknessM * 100).toFixed(0)} cm) altındadır.`,
          `Perde kalınlığını en az ${(thresholds.minWallThicknessM * 100).toFixed(0)} cm yapın.`,
        );
      }
      if (!wall.isShortHeadWall && !wall.isSubasman && wall.thicknessM > 0 && len / wall.thicknessM < thresholds.minWallLengthRatio) {
        pushFinding(
          14,
          "warning",
          wall.floorId,
          [wall.id],
          `Perde "${wall.name}" boy/kalınlık oranı (${(len / wall.thicknessM).toFixed(2)}) ${thresholds.minWallLengthRatio} altındadır.`,
          `Kısa başlık perdesi değilse perde boyunu uzatın veya kolon olarak tanımlayın.`,
        );
      }
    }

    for (const s of sortById(g.slabs)) {
      const minThick =
        s.slabSystem === "cantilever"
          ? thresholds.minCantileverSlabThicknessM
          : thresholds.minSlabThicknessM;
      if (s.thicknessM < minThick) {
        pushFinding(
          14,
          "error",
          s.floorId,
          [s.id],
          `Döşeme "${s.name}" kalınlığı (${(s.thicknessM * 100).toFixed(0)} cm) minimum yönetmelik kalınlığı (${(minThick * 100).toFixed(0)} cm) altındadır.`,
          `Döşeme kalınlığını en az ${(minThick * 100).toFixed(0)} cm yapın.`,
        );
      }
    }

    for (const r of sortById([...raftById.values()])) {
      if (r.thicknessM < thresholds.minRaftThicknessM) {
        pushFinding(
          14,
          "error",
          r.floorId,
          [r.id],
          `Radye temel "${r.name}" kalınlığı (${(r.thicknessM * 100).toFixed(0)} cm) minimum radye kalınlığı (${(thresholds.minRaftThicknessM * 100).toFixed(0)} cm) altındadır.`,
          `Radye kalınlığını en az ${(thresholds.minRaftThicknessM * 100).toFixed(0)} cm olarak artırın.`,
        );
      }
    }

    for (const st of sortById(g.stairs)) {
      if (st.slabThicknessM < thresholds.minStairThicknessM) {
        pushFinding(
          14,
          "error",
          st.floorId,
          [st.id],
          `Merdiven "${st.name}" plak kalınlığı (${(st.slabThicknessM * 100).toFixed(0)} cm) minimum sınır (${(thresholds.minStairThicknessM * 100).toFixed(0)} cm) altındadır.`,
          `Merdiven plak kalınlığını büro standardı 15 cm olarak güncelleyin.`,
        );
      }
    }
  }

  // =========================================================================
  // GK-15 (1027): Hatalı kapı/pencereler (Perde v=0/v>0 + Tip-13 Döşeme/Radye Boşlukları)
  // =========================================================================
  if (isRuleEnabled(15)) {
    const wallOpeningsByHost = new Map<string, ShearWallOpeningEntityV2[]>();

    for (const op of sortById(g.openings)) {
      if (op.ownerKind === "shearWall") {
        const wall = wallById.get(op.hostId);
        if (!wall || wall.floorId !== op.floorId) {
          pushFinding(
            15,
            "error",
            op.floorId,
            wall ? [op.id, wall.id] : [op.id],
            `Perde boşluğu "${op.name}" geçersiz veya farklı kattaki perdeye ("${op.hostId}") bağlıdır.`,
            `Boşluğu aynı kattaki geçerli bir perdeye bağlayın veya silin.`,
          );
          continue;
        }
        const list = wallOpeningsByHost.get(wall.id) ?? [];
        list.push(op);
        wallOpeningsByHost.set(wall.id, list);

        // N4: v=0 kapı sınır çentiği vs v>0 pencere iç halkası tutarlılığı
        const vBot: number = op.vBottomM;
        if (vBot === 0 && (op.boundaryKind !== "bottomNotch_v0" || op.contourSplitMode !== "boundaryNotch")) {
          pushFinding(
            15,
            "error",
            op.floorId,
            [op.id, wall.id],
            `Perde kapı boşluğu "${op.name}" (v=0) boundaryNotch / bottomNotch_v0 olarak tanımlı değildir.`,
            `Alt kotu 0 olan boşluğu sınır çentiği (bottomNotch_v0) olarak düzeltin.`,
          );
        } else if (vBot > 0 && (op.boundaryKind !== "interiorHole_vPos" || op.contourSplitMode !== "interiorLoop")) {
          pushFinding(
            15,
            "error",
            op.floorId,
            [op.id, wall.id],
            `Perde pencere boşluğu "${op.name}" (v=${vBot.toFixed(3)} m > 0) interiorHole_vPos / interiorLoop olarak tanımlı değildir.`,
            `Pozitif alt kotlu boşluğu iç halka (interiorHole_vPos) olarak düzeltin.`,
          );
        }

        const wallLen = segLength(wall.start, wall.end);
        const wallH = getWallEffectiveHeightM(wall, floorById.get(wall.floorId));
        if (
          op.uOffsetM < -1e-6 ||
          op.uOffsetM + op.widthM > wallLen + 1e-6 ||
          vBot < -1e-6 ||
          vBot + op.heightM > wallH + 1e-6
        ) {
          pushFinding(
            15,
            "error",
            op.floorId,
            [op.id, wall.id],
            `Perde boşluğu "${op.name}" sahip perde "${wall.name}" sınırlarının (L=${wallLen.toFixed(2)} m, H=${wallH.toFixed(2)} m) dışına taşmaktadır.`,
            `Boşluğun uOffset/vBottom veya genişlik/yükseklik değerlerini perde sınırları içine çekin.`,
          );
        }
      } else {
        const horizOp: HorizontalOpeningEntityV2 = op;
        const hostContour: Point2D[] | null =
          horizOp.ownerKind === "slab"
            ? (slabById.get(horizOp.hostId)?.contour ?? null)
            : (raftById.get(horizOp.hostId)?.contour ?? null);
        const hostFloorId =
          horizOp.ownerKind === "slab"
            ? slabById.get(horizOp.hostId)?.floorId
            : raftById.get(horizOp.hostId)?.floorId;

        if (!hostContour || hostFloorId !== horizOp.floorId) {
          pushFinding(
            15,
            "error",
            horizOp.floorId,
            [horizOp.id],
            `Tip-13 ${horizOp.ownerKind === "slab" ? "döşeme" : "radye"} boşluğu "${horizOp.name}" geçersiz veya farklı kattaki sahibe ("${horizOp.hostId}") bağlıdır.`,
            `Boşluğu geçerli bir döşeme/radye objesine bağlayın veya kaldırın.`,
          );
          continue;
        }

        const opArea = polygonArea(horizOp.polygonM);
        if (horizOp.polygonM.length < 3 || opArea <= 1e-6 || isPolygonSelfIntersecting(horizOp.polygonM)) {
          pushFinding(
            15,
            "error",
            horizOp.floorId,
            [horizOp.id, horizOp.hostId],
            `Tip-13 boşluk "${horizOp.name}" geçerli bir kapalı poligon oluşturmamaktadır.`,
            `Boşluk konturunu en az 3 köşeli geçerli bir poligon olarak çizin.`,
          );
          continue;
        }

        const outsideVertex = horizOp.polygonM.some((pt) => !isPointInsideOrOnPolygon(pt, hostContour, 1e-4));
        if (outsideVertex) {
          pushFinding(
            15,
            "error",
            horizOp.floorId,
            [horizOp.id, horizOp.hostId],
            `Tip-13 boşluk "${horizOp.name}" sahip ${horizOp.ownerKind === "slab" ? "döşeme" : "radye"} konturunun dışına taşmaktadır.`,
            `Boşluk köşelerini sahip eleman sınırları içine taşıyın.`,
          );
        }

        if (horizOp.minEdgeClearanceM < thresholds.minOpeningEdgeClearanceM) {
          pushFinding(
            15,
            "warning",
            horizOp.floorId,
            [horizOp.id, horizOp.hostId],
            `Tip-13 boşluk "${horizOp.name}" kenar açıklığı (${(horizOp.minEdgeClearanceM * 100).toFixed(1)} cm) minimum ${(thresholds.minOpeningEdgeClearanceM * 100).toFixed(0)} cm sınırının altındadır.`,
            `Boşluk kenarını taşıyıcı yüzden en az 5 cm içeri çekin.`,
          );
        }
      }
    }

    // Aynı perde içindeki boşlukların birbiriyle çakışması ve TBDY 2018 7.6.9 boşluk oranı denetimi
    for (const [wallId, ops] of wallOpeningsByHost.entries()) {
      for (let i = 0; i < ops.length; i++) {
        for (let j = i + 1; j < ops.length; j++) {
          const a = ops[i]!;
          const b = ops[j]!;
          const overlapU = a.uOffsetM < b.uOffsetM + b.widthM - 1e-6 && b.uOffsetM < a.uOffsetM + a.widthM - 1e-6;
          const overlapV = a.vBottomM < b.vBottomM + b.heightM - 1e-6 && b.vBottomM < a.vBottomM + a.heightM - 1e-6;
          if (overlapU && overlapV) {
            pushFinding(
              15,
              "error",
              a.floorId,
              [a.id, b.id, wallId],
              `Perde boşlukları "${a.name}" ve "${b.name}" aynı perde içinde üst üste çakışmaktadır.`,
              `Çakışan kapı/pencere boşluklarının konum veya boyutlarını ayırın.`,
            );
          }
        }
      }

      // TBDY 2018 7.6.9: Perde boşlukları toplam alanı <= %20 brüt perde alanı ve boşluk genişliği <= lw / 3
      const wall = wallById.get(wallId);
      if (!wall || ops.length === 0) {
        continue;
      }
      const wallLen = segLength(wall.start, wall.end);
      const wallH = getWallEffectiveHeightM(wall, floorById.get(wall.floorId));
      const grossAreaM2 = wallLen * wallH;

      if (grossAreaM2 > 1e-9) {
        let totalOpeningAreaM2 = 0;
        for (const op of ops) {
          totalOpeningAreaM2 += Math.max(0, op.widthM) * Math.max(0, op.heightM);
        }
        const areaRatio = totalOpeningAreaM2 / grossAreaM2;
        if (areaRatio > thresholds.maxWallOpeningAreaRatio + 1e-6) {
          pushFinding(
            15,
            "warning",
            wall.floorId,
            [wall.id, ...ops.map((o) => o.id)],
            `Perde "${wall.name}" üzerindeki boşlukların toplam alanı (${totalOpeningAreaM2.toFixed(2)} m²), perde brüt alanının (${grossAreaM2.toFixed(2)} m²) %${(areaRatio * 100).toFixed(1)} oranına ulaşarak TBDY 2018 7.6.9 %${(thresholds.maxWallOpeningAreaRatio * 100).toFixed(0)} sınırını aşmaktadır.`,
            `TBDY 2018 7.6.9 gereğince perde boşluk boyutlarını küçültün veya perdeyi bağ kirişli perde olarak bölün.`,
          );
        }
      }

      if (wallLen > 1e-9) {
        for (const op of ops) {
          const widthRatio = op.widthM / wallLen;
          if (widthRatio > thresholds.maxWallOpeningWidthRatio + 1e-6) {
            pushFinding(
              15,
              "warning",
              wall.floorId,
              [wall.id, op.id],
              `Perde "${wall.name}" üzerindeki "${op.name}" boşluğu genişliği (${op.widthM.toFixed(2)} m), perde uzunluğunun (${wallLen.toFixed(2)} m) 1/3 sınırını (%${(widthRatio * 100).toFixed(1)} > %${(thresholds.maxWallOpeningWidthRatio * 100).toFixed(1)}) aşmaktadır (TBDY 2018 7.6.9).`,
              `TBDY 2018 7.6.9 uyarınca boşluk genişliğini perde uzunluğunun 1/3'ü (<= ${(wallLen * thresholds.maxWallOpeningWidthRatio).toFixed(2)} m) altında tutun veya perdeyi iki ayrı perde + bağ kirişi olarak modelleyin.`,
            );
          }
        }
      }
    }
  }

  // Deterministik sıralama
  findings.sort((a, b) => {
    if (a.checkIndex !== b.checkIndex) return a.checkIndex - b.checkIndex;
    if (a.severity !== b.severity) return a.severity === "error" ? -1 : 1;
    const sa = a.storyId ?? "";
    const sb = b.storyId ?? "";
    if (sa !== sb) return sa < sb ? -1 : 1;
    const ea = a.elementIds[0] ?? "";
    const eb = b.elementIds[0] ?? "";
    if (ea !== eb) return ea < eb ? -1 : 1;
    return a.message < b.message ? -1 : a.message > b.message ? 1 : 0;
  });

  const errorCount = findings.filter((f) => f.severity === "error").length;
  const warningCount = findings.filter((f) => f.severity === "warning").length;

  return {
    passed: errorCount === 0,
    errorCount,
    warningCount,
    checkedRules,
    ruleCatalog: GEOMETRY_CHECK_15_CATALOG,
    items: findings,
  };
}
