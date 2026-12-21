import {
  CommandBus,
  EXACT_TF_TO_KN,
  applyOfficeProfile,
  createEmptyDocumentV2,
  knownFact,
  unknownFact,
  type AxisEntityV2,
  type BeamEntityV2,
  type ColumnEntityV2,
  type DesignAxisEntityV2,
  type DocumentCommandV2,
  type DwgProvenanceV2,
  type FloorV2,
  type HsyncadDocumentV2,
  type MemberAlignV2,
  type OfficeProfileId,
  type Point2D,
  type RaftFoundationV2,
  type WorldLockedFaceV2,
} from "../document-v2";
import {
  DEFAULT_BEAM_HEIGHT_M,
  DEFAULT_BEAM_WIDTH_M,
  DEFAULT_RAFT_AMPATMAN_M,
  DEFAULT_RAFT_MESH_TARGET_M,
  DEFAULT_RAFT_THICKNESS_M,
  DEFAULT_SLAB_THICKNESS_M,
  DEFAULT_STAIR_MAIN_BAR_DIA_MM,
  DEFAULT_STAIR_SMART_CONNECT_2323,
  DEFAULT_STAIR_THICKNESS_M,
  computePolygonSignedArea,
  isSimpleClosedPolygon,
  offsetSimplePolygonOutward,
  placeBeamsInStructuralOrder,
  placeOrResizeColumnWithLockedFace,
  placeRaftFoundationWithAmpatman,
  placeShearWallWithDetails,
  placeSlabOpeningTip13,
  placeSlabWithAutoCalcAxes,
  placeStairFromCatalogOrRoute,
  placeWallOpening,
  pointInPolygon,
  type BeamPlacementCandidate,
} from "../modeling";
import {
  parseDxfLite,
  type DxfCircleEntity,
  type DxfEntity,
  type DxfLineEntity,
  type DxfPolylineEntity,
  type DxfTextEntity,
  type DxfUnitName,
  type DxfUnitResolution,
  type ParsedDxfDocument,
} from "./dxf-lite-parser";

/**
 * ADR-040..060 Mimari DXF → Betonarme Taşıyıcı Aday & Taslak Belge Motoru
 *
 * - Medyan aks tespiti (`±0.015 m` / `1.5 cm` tolerans, `ADR-040`)
 * - Dikdörtgen, dairesel ve L/T/U poligon kolon çıkarımı + aks snap + sabit dünya yüzü (`ADR-041/057`)
 * - Perde (`lw/bw >= 4`, `0.20..0.45 m`) + kapı (`v=0` `bottomNotch_v0`) / pencere (`v>0` `interiorHole_vPos`) boşluğu
 * - `V-V → V-B` `25×50 cm` yüz hizalı kiriş sentezi + `N3` kolinear bölünmüş parça birleştirme + dış duvar `10580` yükü
 * - Kapalı döşeme (`15 cm`, otomatik X/Y hesap aksı), Tip-13 şaft boşluğu, merdiven (`15 cm Ø14`, `2323=false`) ve `+30 cm` ampatmanlı `55 cm` radye temel
 * - Katman-3 saha verisi yoksa açık `Layer3Missing` uyarısı (asla İstanbul varsayılanı yazmaz!)
 */

export const DEFAULT_AXIS_CLUSTER_TOLERANCE_M = 0.015;
export const DEFAULT_COLUMN_GRID_SNAP_TOLERANCE_M = 0.4;
export const DEFAULT_EXTERIOR_WALL_UNIT_WEIGHT_TF_M2 = 0.32;
export const DEFAULT_EXTERIOR_WALL_HEIGHT_M = 2.6;
export const DEFAULT_EXTERIOR_WALL_UNIT_WEIGHT_KN_M2 =
  DEFAULT_EXTERIOR_WALL_UNIT_WEIGHT_TF_M2 * EXACT_TF_TO_KN;

export type DwgIngestWarningCode =
  | "UnitAmbiguous"
  | "Layer3Missing"
  | "CandidateSkipped"
  | "WallOpeningUnmatched"
  | "BeamSegmentMerged";

export interface DwgIngestWarning {
  readonly code: DwgIngestWarningCode;
  readonly message: string;
  readonly details?: Record<string, unknown>;
}

export interface AxisCandidate {
  readonly provenanceKey: string;
  readonly name: string;
  readonly orientation: "horizontal" | "vertical";
  readonly coordinateM: number;
  readonly start: Point2D;
  readonly end: Point2D;
  readonly noiseSpreadM: number;
  readonly sourceHandles: readonly string[];
  readonly sourceLayer: string;
}

export interface ColumnCandidate {
  readonly provenanceKey: string;
  readonly name: string;
  readonly sectionKind: "rect" | "circle" | "polygon";
  readonly position: Point2D;
  readonly center: Point2D;
  readonly bM: number;
  readonly hM: number;
  readonly diameterM?: number;
  readonly polygonPointsM?: readonly Point2D[];
  readonly rotationRad: number;
  readonly eccentricityXM: number;
  readonly eccentricityYM: number;
  readonly snappedGridKey: string | null;
  readonly worldLockedFaces: ColumnEntityV2["worldLockedFaces"];
  readonly sourceHandle: string;
  readonly sourceLayer: string;
}

export interface ShearWallCandidate {
  readonly provenanceKey: string;
  readonly name: string;
  readonly start: Point2D;
  readonly end: Point2D;
  readonly thicknessM: number;
  readonly lengthM: number;
  readonly isSubasman: boolean;
  readonly align: MemberAlignV2;
  readonly worldLockedFace: WorldLockedFaceV2 | null;
  readonly sourceHandle: string;
  readonly sourceLayer: string;
}

export interface WallOpeningCandidate {
  readonly provenanceKey: string;
  readonly name: string;
  readonly hostWallProvenanceKey: string;
  readonly uOffsetM: number;
  readonly vBottomM: number;
  readonly widthM: number;
  readonly heightM: number;
  readonly boundaryKind: "bottomNotch_v0" | "interiorHole_vPos";
  readonly sourceHandle: string;
  readonly sourceLayer: string;
}

export interface BeamCandidate {
  readonly provenanceKey: string;
  readonly name: string;
  readonly role: "primary" | "secondary";
  readonly start: Point2D;
  readonly end: Point2D;
  readonly bM: number;
  readonly hM: number;
  readonly align: MemberAlignV2;
  readonly worldLockedFace: WorldLockedFaceV2 | null;
  readonly isExteriorWallLoaded: boolean;
  readonly wallLoadCauseId: string | null;
  readonly splitFromRef: string | null;
  readonly originalDirectionReversed: boolean;
  readonly sourceHandles: readonly string[];
  readonly sourceLayer: string;
}

export interface SlabCandidate {
  readonly provenanceKey: string;
  readonly name: string;
  readonly contour: readonly Point2D[];
  readonly thicknessM: number;
  readonly boundaryProvenanceKeys: readonly string[];
}

export interface SlabOpeningCandidate {
  readonly provenanceKey: string;
  readonly name: string;
  readonly hostSlabProvenanceKey: string;
  readonly polygonM: readonly Point2D[];
  readonly sourceHandle: string;
  readonly sourceLayer: string;
}

export interface StairCandidate {
  readonly provenanceKey: string;
  readonly name: string;
  readonly creationMode: "route" | "stmTemplate";
  readonly origin: Point2D;
  readonly routePolygonM: readonly Point2D[];
  readonly slabThicknessM: number;
  readonly mainBarDiaMm: number;
  readonly smartConnect2323: boolean;
  readonly sourceHandle: string;
  readonly sourceLayer: string;
}

export interface RaftCandidate {
  readonly provenanceKey: string;
  readonly name: string;
  readonly structuralOuterContour: readonly Point2D[];
  readonly ampatmanM: number;
  readonly thicknessM: number;
}

export interface ExtractedStructuralCandidates {
  readonly sourceSha256: string;
  readonly unitResolution: DxfUnitResolution;
  readonly axes: readonly AxisCandidate[];
  readonly columns: readonly ColumnCandidate[];
  readonly shearWalls: readonly ShearWallCandidate[];
  readonly wallOpenings: readonly WallOpeningCandidate[];
  readonly beams: readonly BeamCandidate[];
  readonly slabs: readonly SlabCandidate[];
  readonly slabOpenings: readonly SlabOpeningCandidate[];
  readonly stairs: readonly StairCandidate[];
  readonly raft: RaftCandidate | null;
  readonly warnings: readonly DwgIngestWarning[];
}

export interface ExtractCandidatesOptions {
  readonly overrideUnit?: DxfUnitName;
  readonly axisClusterToleranceM?: number;
  readonly columnGridSnapToleranceM?: number;
}

export interface DwgSiteDataLayer3 {
  readonly ss: number;
  readonly s1: number;
  readonly soilClass: "ZA" | "ZB" | "ZC" | "ZD" | "ZE" | "ZF";
  readonly qtKnM2: number;
  readonly koKnM3: number;
  readonly exposureClass: string;
  readonly bks?: 1 | 2 | 3;
  readonly rCoefficientX?: number;
  readonly rCoefficientY?: number;
  readonly dCoefficientX?: number;
  readonly dCoefficientY?: number;
  readonly liveLoadParticipationN?: number;
}

export interface DwgFloorSpec {
  readonly id?: string;
  readonly name: string;
  readonly heightM: number;
}

export interface BuildDraftFromDxfOptions extends ExtractCandidatesOptions {
  readonly documentId?: string;
  readonly projectName?: string;
  readonly revisionTag?: string;
  readonly floors?: readonly DwgFloorSpec[];
  readonly applyOfficeProfileId?: OfficeProfileId | null;
  /** Katman-3 saha verisi (verilmezse unknownFact bırakılır ve Layer3Missing uyarısı üretilir). */
  readonly siteData?: DwgSiteDataLayer3 | null;
}

export interface MergeableEntityBaseSnapshot {
  readonly entityId: string;
  readonly kind:
    | "axis"
    | "column"
    | "shearWall"
    | "beam"
    | "slab"
    | "opening"
    | "stair"
    | "foundation";
  readonly floorId: string;
  readonly fields: Readonly<Record<string, unknown>>;
}

export interface DwgImportSnapshot {
  readonly revisionTag: string;
  readonly sourceSha256: string;
  readonly unitResolution: DxfUnitResolution;
  readonly candidates: ExtractedStructuralCandidates;
  /** `floorId::provenanceKey` -> `entityId` eşlemesi */
  readonly entityProvenanceIndex: Readonly<Record<string, string>>;
  /** `floorId::provenanceKey` -> A_dwg taban fiziksel alan anlık görüntüsü */
  readonly baseEntityStates: Readonly<Record<string, MergeableEntityBaseSnapshot>>;
}

export interface BuildDraftFromDxfResult {
  readonly document: HsyncadDocumentV2;
  readonly snapshot: DwgImportSnapshot;
  readonly candidates: ExtractedStructuralCandidates;
  readonly warnings: readonly DwgIngestWarning[];
  readonly layer3MissingFields: readonly string[];
}

// ---------------------------------------------------------------------------
// Yardımcılar: Türkçe Katman Normalizasyonu & 2B Geometri
// ---------------------------------------------------------------------------

function normalizeZero(value: number): number {
  return Object.is(value, -0) ? 0 : value;
}

function round4(value: number): number {
  return normalizeZero(Number(value.toFixed(4)));
}

function round6(value: number): number {
  return normalizeZero(Number(value.toFixed(6)));
}

function normalizeLayerName(layer: string): string {
  return layer
    .trim()
    .replace(/[İIıi]/g, "I")
    .replace(/[Şş]/g, "S")
    .replace(/[Ğğ]/g, "G")
    .replace(/[Üü]/g, "U")
    .replace(/[Öö]/g, "O")
    .replace(/[Çç]/g, "C")
    .toUpperCase();
}

function matchesAnyToken(layer: string, tokens: readonly string[]): boolean {
  const norm = normalizeLayerName(layer);
  return tokens.some((t) => norm === t || norm.includes(t));
}

const LAYER_TOKENS = {
  axis: ["AKS", "GRID", "AXIS", "S-GRID", "A-GRID"],
  column: ["KOLON", "COL", "S-COLS", "S-COL", "BETONARME"],
  shearWall: ["PERDE", "PANEL", "S-WALL", "SUBASMAN", "SHEAR"],
  door: ["KAPI", "DOOR"],
  window: ["PENCERE", "WINDOW"],
  openingGeneric: ["OPENING"],
  beam: ["KIRIS", "BEAM", "S-BEAM"],
  exteriorWall: ["DIS_DUVAR", "EXT_WALL", "DISDUVAR", "DUVAR", "A-WALL"],
  shaft: ["SAFT", "BOSLUK", "ASANSOR", "SHAFT", "VOID", "SLAB_OPENING"],
  stair: ["MERDIVEN", "STAIR", "STAIRS"],
} as const;

function computeMedian(values: readonly number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 1) {
    return sorted[mid]!;
  }
  return (sorted[mid - 1]! + sorted[mid]!) / 2;
}

function computeBounds(pts: readonly Point2D[]): {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  cx: number;
  cy: number;
  width: number;
  height: number;
} {
  let minX = Number.POSITIVE_INFINITY;
  let maxX = Number.NEGATIVE_INFINITY;
  let minY = Number.POSITIVE_INFINITY;
  let maxY = Number.NEGATIVE_INFINITY;
  for (const p of pts) {
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.y > maxY) maxY = p.y;
  }
  return {
    minX,
    maxX,
    minY,
    maxY,
    cx: (minX + maxX) / 2,
    cy: (minY + maxY) / 2,
    width: maxX - minX,
    height: maxY - minY,
  };
}

function computeCentroid(pts: readonly Point2D[]): Point2D {
  if (pts.length === 0) return { x: 0, y: 0 };
  let sx = 0;
  let sy = 0;
  for (const p of pts) {
    sx += p.x;
    sy += p.y;
  }
  return { x: round6(sx / pts.length), y: round6(sy / pts.length) };
}

function canonicalOrderSegment(a: Point2D, b: Point2D): {
  start: Point2D;
  end: Point2D;
  reversed: boolean;
} {
  if (a.x < b.x - 1e-6 || (Math.abs(a.x - b.x) <= 1e-6 && a.y <= b.y)) {
    return { start: { x: round6(a.x), y: round6(a.y) }, end: { x: round6(b.x), y: round6(b.y) }, reversed: false };
  }
  return { start: { x: round6(b.x), y: round6(b.y) }, end: { x: round6(a.x), y: round6(a.y) }, reversed: true };
}

function pointToSegmentProjection(
  p: Point2D,
  a: Point2D,
  b: Point2D,
): { distance: number; t: number; sAlong: number; length: number } {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const length = Math.hypot(dx, dy);
  if (length < 1e-9) {
    return { distance: Math.hypot(p.x - a.x, p.y - a.y), t: 0, sAlong: 0, length: 0 };
  }
  const rawT = ((p.x - a.x) * dx + (p.y - a.y) * dy) / (length * length);
  const t = Math.max(0, Math.min(1, rawT));
  const projX = a.x + t * dx;
  const projY = a.y + t * dy;
  return {
    distance: Math.hypot(p.x - projX, p.y - projY),
    t,
    sAlong: rawT * length,
    length,
  };
}

interface OrientedRectFit {
  readonly isRectangle: boolean;
  readonly center: Point2D;
  readonly edge1Len: number;
  readonly edge2Len: number;
  readonly angleRad: number;
  readonly longAxisUnit: Point2D;
  readonly shortAxisUnit: Point2D;
  readonly longLen: number;
  readonly shortLen: number;
}

function analyzeFourVertexRectangle(vertices: readonly Point2D[]): OrientedRectFit | null {
  if (vertices.length !== 4) return null;
  const p0 = vertices[0]!;
  const p1 = vertices[1]!;
  const p2 = vertices[2]!;
  const p3 = vertices[3]!;

  const e0x = p1.x - p0.x;
  const e0y = p1.y - p0.y;
  const e1x = p2.x - p1.x;
  const e1y = p2.y - p1.y;
  const e2x = p3.x - p2.x;
  const e2y = p3.y - p2.y;
  const e3x = p0.x - p3.x;
  const e3y = p0.y - p3.y;

  const l0 = Math.hypot(e0x, e0y);
  const l1 = Math.hypot(e1x, e1y);
  const l2 = Math.hypot(e2x, e2y);
  const l3 = Math.hypot(e3x, e3y);

  if (l0 < 1e-4 || l1 < 1e-4 || l2 < 1e-4 || l3 < 1e-4) return null;

  const oppMatch = Math.abs(l0 - l2) <= Math.max(0.02, 0.05 * l0) && Math.abs(l1 - l3) <= Math.max(0.02, 0.05 * l1);
  const dot01 = Math.abs((e0x * e1x + e0y * e1y) / (l0 * l1));
  if (!oppMatch || dot01 > 0.08) {
    return null;
  }

  const center: Point2D = {
    x: round6((p0.x + p1.x + p2.x + p3.x) / 4),
    y: round6((p0.y + p1.y + p2.y + p3.y) / 4),
  };

  const e0IsLong = l0 >= l1;
  const longVec = e0IsLong ? { x: e0x / l0, y: e0y / l0 } : { x: e1x / l1, y: e1y / l1 };
  const shortVec = e0IsLong ? { x: e1x / l1, y: e1y / l1 } : { x: e0x / l0, y: e0y / l0 };

  // Kanonik açı [-PI/2, PI/2)
  let rawAngle = Math.atan2(e0y, e0x);
  while (rawAngle >= Math.PI / 2) rawAngle -= Math.PI;
  while (rawAngle < -Math.PI / 2) rawAngle += Math.PI;
  if (Math.abs(rawAngle) < 1e-4) rawAngle = 0;

  return {
    isRectangle: true,
    center,
    edge1Len: round6(l0),
    edge2Len: round6(l1),
    angleRad: round6(rawAngle),
    longAxisUnit: longVec,
    shortAxisUnit: shortVec,
    longLen: round6(Math.max(l0, l1)),
    shortLen: round6(Math.min(l0, l1)),
  };
}

function getLineSegmentsFromEntities(entities: readonly DxfEntity[]): Array<{
  start: Point2D;
  end: Point2D;
  handle: string;
  layer: string;
}> {
  const segs: Array<{ start: Point2D; end: Point2D; handle: string; layer: string }> = [];
  for (const ent of entities) {
    if (ent.kind === "LINE") {
      if (Math.hypot(ent.end.x - ent.start.x, ent.end.y - ent.start.y) > 1e-4) {
        segs.push({
          start: ent.start,
          end: ent.end,
          handle: ent.provenance.handle,
          layer: ent.layer,
        });
      }
    } else if ((ent.kind === "LWPOLYLINE" || ent.kind === "POLYLINE") && !ent.closed) {
      for (let i = 0; i + 1 < ent.vertices.length; i++) {
        const a = ent.vertices[i]!;
        const b = ent.vertices[i + 1]!;
        if (Math.hypot(b.x - a.x, b.y - a.y) > 1e-4) {
          segs.push({
            start: a,
            end: b,
            handle: `${ent.provenance.handle}#${i}`,
            layer: ent.layer,
          });
        }
      }
    }
  }
  return segs;
}

// ---------------------------------------------------------------------------
// 1. Medyan Aks Tespiti (ADR-040)
// ---------------------------------------------------------------------------

function extractMedianAxes(
  parsed: ParsedDxfDocument,
  clusterToleranceM: number,
): AxisCandidate[] {
  const axisLayerEntities = parsed.entities.filter((e) => matchesAnyToken(e.layer, LAYER_TOKENS.axis));
  let lineSegments = getLineSegmentsFromEntities(axisLayerEntities);

  // Aks katmanı boşsa çizimdeki en uzun yatay/düşey çizgilere düş
  if (lineSegments.length === 0) {
    const allSegs = getLineSegmentsFromEntities(parsed.entities);
    lineSegments = allSegs.filter((s) => Math.hypot(s.end.x - s.start.x, s.end.y - s.start.y) >= 3.0);
  }

  interface OrientedAxisLine {
    coord: number;
    spanMin: number;
    spanMax: number;
    handle: string;
    layer: string;
  }

  const verticalLines: OrientedAxisLine[] = [];
  const horizontalLines: OrientedAxisLine[] = [];

  for (const seg of lineSegments) {
    const dx = Math.abs(seg.end.x - seg.start.x);
    const dy = Math.abs(seg.end.y - seg.start.y);
    const len = Math.hypot(dx, dy);
    if (len < 0.5) continue;

    if (dx <= Math.max(clusterToleranceM, len * 0.015) && dy > dx * 5) {
      verticalLines.push({
        coord: (seg.start.x + seg.end.x) / 2,
        spanMin: Math.min(seg.start.y, seg.end.y),
        spanMax: Math.max(seg.start.y, seg.end.y),
        handle: seg.handle,
        layer: seg.layer,
      });
    } else if (dy <= Math.max(clusterToleranceM, len * 0.015) && dx > dy * 5) {
      horizontalLines.push({
        coord: (seg.start.y + seg.end.y) / 2,
        spanMin: Math.min(seg.start.x, seg.end.x),
        spanMax: Math.max(seg.start.x, seg.end.x),
        handle: seg.handle,
        layer: seg.layer,
      });
    }
  }

  const clusterLines = (
    items: readonly OrientedAxisLine[],
  ): Array<{
    coordinateM: number;
    spanMin: number;
    spanMax: number;
    noiseSpreadM: number;
    handles: string[];
    layer: string;
  }> => {
    const sorted = [...items].sort((a, b) => a.coord - b.coord);
    const clusters: OrientedAxisLine[][] = [];
    for (const item of sorted) {
      const currentCluster = clusters[clusters.length - 1];
      if (!currentCluster) {
        clusters.push([item]);
        continue;
      }
      const firstInCluster = currentCluster[0]!;
      const lastInCluster = currentCluster[currentCluster.length - 1]!;
      const stepDelta = item.coord - lastInCluster.coord;
      const totalSpread = item.coord - firstInCluster.coord;
      if (stepDelta <= clusterToleranceM + 1e-6 && totalSpread <= clusterToleranceM * 2 + 1e-6) {
        currentCluster.push(item);
      } else {
        clusters.push([item]);
      }
    }

    return clusters.map((group) => {
      const coords = group.map((g) => g.coord);
      const med = round4(computeMedian(coords));
      const minC = Math.min(...coords);
      const maxC = Math.max(...coords);
      return {
        coordinateM: med,
        spanMin: round6(Math.min(...group.map((g) => g.spanMin))),
        spanMax: round6(Math.max(...group.map((g) => g.spanMax))),
        noiseSpreadM: round6(maxC - minC),
        handles: group.map((g) => g.handle),
        layer: group[0]!.layer,
      };
    });
  };

  // Yakın aks etiketi (A..Z, 1..99) eşleştirme
  const labelTexts = parsed.entities.filter(
    (e): e is DxfTextEntity =>
      (e.kind === "TEXT" || e.kind === "MTEXT") &&
      /^(?:[A-Z]{1,2}|[1-9][0-9]?)$/.test(e.text.trim().toUpperCase()),
  );

  const usedTextHandles = new Set<string>();
  const findNearestAxisLabel = (
    orientation: "vertical" | "horizontal",
    coord: number,
    spanMin: number,
    spanMax: number,
    fallback: string,
  ): string => {
    let best: { text: string; handle: string; dist: number } | null = null;
    for (const txt of labelTexts) {
      if (usedTextHandles.has(txt.provenance.handle)) continue;
      const perpDist = orientation === "vertical" ? Math.abs(txt.position.x - coord) : Math.abs(txt.position.y - coord);
      if (perpDist > 0.65) continue;
      const along = orientation === "vertical" ? txt.position.y : txt.position.x;
      const endDist = Math.min(Math.abs(along - spanMin), Math.abs(along - spanMax));
      if (endDist > 2.5) continue;
      const totalDist = perpDist + endDist * 0.25;
      if (!best || totalDist < best.dist) {
        best = { text: txt.text.trim().toUpperCase(), handle: txt.provenance.handle, dist: totalDist };
      }
    }
    if (best) {
      usedTextHandles.add(best.handle);
      return best.text;
    }
    return fallback;
  };

  const axes: AxisCandidate[] = [];
  const vClusters = clusterLines(verticalLines);
  const hClusters = clusterLines(horizontalLines);

  const globalMinX =
    hClusters.length > 0
      ? Math.min(...hClusters.map((c) => c.spanMin))
      : vClusters.length > 0
        ? Math.min(...vClusters.map((c) => c.coordinateM)) - 1.0
        : 0;
  const globalMaxX =
    hClusters.length > 0
      ? Math.max(...hClusters.map((c) => c.spanMax))
      : vClusters.length > 0
        ? Math.max(...vClusters.map((c) => c.coordinateM)) + 1.0
        : 10;
  const globalMinY =
    vClusters.length > 0
      ? Math.min(...vClusters.map((c) => c.spanMin))
      : hClusters.length > 0
        ? Math.min(...hClusters.map((c) => c.coordinateM)) - 1.0
        : 0;
  const globalMaxY =
    vClusters.length > 0
      ? Math.max(...vClusters.map((c) => c.spanMax))
      : hClusters.length > 0
        ? Math.max(...hClusters.map((c) => c.coordinateM)) + 1.0
        : 8;

  for (let i = 0; i < vClusters.length; i++) {
    const cl = vClusters[i]!;
    const fallbackLabel = String.fromCharCode(65 + (i % 26));
    const name = findNearestAxisLabel("vertical", cl.coordinateM, cl.spanMin, cl.spanMax, fallbackLabel);
    axes.push({
      provenanceKey: `axis:vertical:${name}`,
      name,
      orientation: "vertical",
      coordinateM: cl.coordinateM,
      start: { x: cl.coordinateM, y: Math.min(cl.spanMin, globalMinY) },
      end: { x: cl.coordinateM, y: Math.max(cl.spanMax, globalMaxY) },
      noiseSpreadM: cl.noiseSpreadM,
      sourceHandles: cl.handles,
      sourceLayer: cl.layer,
    });
  }

  for (let i = 0; i < hClusters.length; i++) {
    const cl = hClusters[i]!;
    const fallbackLabel = String(i + 1);
    const name = findNearestAxisLabel("horizontal", cl.coordinateM, cl.spanMin, cl.spanMax, fallbackLabel);
    axes.push({
      provenanceKey: `axis:horizontal:${name}`,
      name,
      orientation: "horizontal",
      coordinateM: cl.coordinateM,
      start: { x: Math.min(cl.spanMin, globalMinX), y: cl.coordinateM },
      end: { x: Math.max(cl.spanMax, globalMaxX), y: cl.coordinateM },
      noiseSpreadM: cl.noiseSpreadM,
      sourceHandles: cl.handles,
      sourceLayer: cl.layer,
    });
  }

  return axes;
}

// ---------------------------------------------------------------------------
// 2. Kolon Adayları (Dikdörtgen, Dairesel, L/T/U Poligon + Aks Snap + Yüz Kilidi)
// ---------------------------------------------------------------------------

function extractColumnCandidates(
  parsed: ParsedDxfDocument,
  axes: readonly AxisCandidate[],
  snapToleranceM: number,
  warnings: DwgIngestWarning[],
): ColumnCandidate[] {
  const vAxes = axes.filter((a) => a.orientation === "vertical");
  const hAxes = axes.filter((a) => a.orientation === "horizontal");
  const vMin = vAxes.length > 0 ? Math.min(...vAxes.map((a) => a.coordinateM)) : 0;
  const vMax = vAxes.length > 0 ? Math.max(...vAxes.map((a) => a.coordinateM)) : 0;
  const hMin = hAxes.length > 0 ? Math.min(...hAxes.map((a) => a.coordinateM)) : 0;
  const hMax = hAxes.length > 0 ? Math.max(...hAxes.map((a) => a.coordinateM)) : 0;

  const findNearestGrid = (pt: Point2D): { gridPt: Point2D; gridKey: string } | null => {
    let bestV: AxisCandidate | null = null;
    let bestVDist = snapToleranceM + 1e-9;
    for (const v of vAxes) {
      const d = Math.abs(pt.x - v.coordinateM);
      if (d <= bestVDist) {
        bestVDist = d;
        bestV = v;
      }
    }
    let bestH: AxisCandidate | null = null;
    let bestHDist = snapToleranceM + 1e-9;
    for (const h of hAxes) {
      const d = Math.abs(pt.y - h.coordinateM);
      if (d <= bestHDist) {
        bestHDist = d;
        bestH = h;
      }
    }
    if (bestV && bestH) {
      return {
        gridPt: { x: bestV.coordinateM, y: bestH.coordinateM },
        gridKey: `${bestV.name}-${bestH.name}`,
      };
    }
    return null;
  };

  const buildLockedFaces = (center: Point2D, bM: number, hM: number): ColumnEntityV2["worldLockedFaces"] => {
    const alongB: WorldLockedFaceV2 | null =
      vAxes.length >= 2 && Math.abs(center.x - vMin) <= 0.6
        ? { normalWorld: { x: -1, y: 0 }, offsetFromOriginM: round6(-(center.x - bM / 2)) }
        : vAxes.length >= 2 && Math.abs(center.x - vMax) <= 0.6
          ? { normalWorld: { x: 1, y: 0 }, offsetFromOriginM: round6(center.x + bM / 2) }
          : null;

    const alongH: WorldLockedFaceV2 | null =
      hAxes.length >= 2 && Math.abs(center.y - hMin) <= 0.6
        ? { normalWorld: { x: 0, y: -1 }, offsetFromOriginM: round6(-(center.y - hM / 2)) }
        : hAxes.length >= 2 && Math.abs(center.y - hMax) <= 0.6
          ? { normalWorld: { x: 0, y: 1 }, offsetFromOriginM: round6(center.y + hM / 2) }
          : null;

    return alongB || alongH ? { alongB, alongH } : null;
  };

  const colEntities = parsed.entities.filter((e) => matchesAnyToken(e.layer, LAYER_TOKENS.column));
  const rawCols: Array<Omit<ColumnCandidate, "name" | "provenanceKey"> & { rawKeyHint: string | null }> = [];

  for (const ent of colEntities) {
    if (ent.kind === "CIRCLE") {
      const dia = round6(ent.radius * 2);
      if (dia < 0.29 || dia > 1.05) {
        warnings.push({
          code: "CandidateSkipped",
          message: `Kolon katmanındaki daire (${ent.provenance.handle}, Ø${dia} m) 0.30..1.00 m aralığı dışında olduğu için atlandı.`,
        });
        continue;
      }
      const snap = findNearestGrid(ent.center);
      const pos = snap ? snap.gridPt : ent.center;
      rawCols.push({
        sectionKind: "circle",
        position: pos,
        center: ent.center,
        bM: dia,
        hM: dia,
        diameterM: dia,
        rotationRad: 0,
        eccentricityXM: round6(ent.center.x - pos.x),
        eccentricityYM: round6(ent.center.y - pos.y),
        snappedGridKey: snap ? snap.gridKey : null,
        worldLockedFaces: buildLockedFaces(ent.center, dia, dia),
        sourceHandle: ent.provenance.handle,
        sourceLayer: ent.layer,
        rawKeyHint: snap ? `col:grid:${snap.gridKey}` : null,
      });
      continue;
    }

    if ((ent.kind === "LWPOLYLINE" || ent.kind === "POLYLINE") && ent.closed) {
      if (!isSimpleClosedPolygon(ent.vertices)) {
        continue;
      }
      const rectFit = analyzeFourVertexRectangle(ent.vertices);
      if (rectFit) {
        const ratio = rectFit.longLen / Math.max(rectFit.shortLen, 1e-6);
        if (rectFit.shortLen < 0.24 || rectFit.longLen > 1.25 || ratio >= 4.0) {
          continue;
        }
        const bounds = computeBounds(ent.vertices);
        const bM = Math.abs(rectFit.angleRad) < 1e-3 ? round6(bounds.width) : rectFit.edge1Len;
        const hM = Math.abs(rectFit.angleRad) < 1e-3 ? round6(bounds.height) : rectFit.edge2Len;
        const snap = findNearestGrid(rectFit.center);
        const pos = snap ? snap.gridPt : rectFit.center;
        rawCols.push({
          sectionKind: "rect",
          position: pos,
          center: rectFit.center,
          bM,
          hM,
          rotationRad: rectFit.angleRad,
          eccentricityXM: round6(rectFit.center.x - pos.x),
          eccentricityYM: round6(rectFit.center.y - pos.y),
          snappedGridKey: snap ? snap.gridKey : null,
          worldLockedFaces: buildLockedFaces(rectFit.center, bM, hM),
          sourceHandle: ent.provenance.handle,
          sourceLayer: ent.layer,
          rawKeyHint: snap ? `col:grid:${snap.gridKey}` : null,
        });
        continue;
      }

      // L / T / U poligon kolon (>= 5 köşe)
      if (ent.vertices.length >= 5) {
        const bounds = computeBounds(ent.vertices);
        if (
          bounds.width >= 0.24 &&
          bounds.height >= 0.24 &&
          bounds.width <= 2.2 &&
          bounds.height <= 2.2
        ) {
          const center = { x: round6(bounds.cx), y: round6(bounds.cy) };
          const localPts = ent.vertices.map((p) => ({
            x: round6(p.x - center.x),
            y: round6(p.y - center.y),
          }));
          const snap = findNearestGrid(center);
          const pos = snap ? snap.gridPt : center;
          rawCols.push({
            sectionKind: "polygon",
            position: pos,
            center,
            bM: round6(bounds.width),
            hM: round6(bounds.height),
            polygonPointsM: localPts,
            rotationRad: 0,
            eccentricityXM: round6(center.x - pos.x),
            eccentricityYM: round6(center.y - pos.y),
            snappedGridKey: snap ? snap.gridKey : null,
            worldLockedFaces: buildLockedFaces(center, round6(bounds.width), round6(bounds.height)),
            sourceHandle: ent.provenance.handle,
            sourceLayer: ent.layer,
            rawKeyHint: snap ? `col:grid:${snap.gridKey}` : null,
          });
        }
      }
    }
  }

  // Deterministik sıralama (Y artan, X artan) ve benzersiz provenanceKey
  rawCols.sort((a, b) => (Math.abs(a.center.y - b.center.y) > 0.05 ? a.center.y - b.center.y : a.center.x - b.center.x));

  const usedKeys = new Set<string>();
  return rawCols.map((item, idx) => {
    const baseKey = item.rawKeyHint ?? `col:handle:${item.sourceHandle}`;
    const provenanceKey = usedKeys.has(baseKey) ? `${baseKey}:${item.sourceHandle}` : baseKey;
    usedKeys.add(provenanceKey);
    const { rawKeyHint: _omit, ...rest } = item;
    return {
      ...rest,
      provenanceKey,
      name: `S${idx + 1}`,
    };
  });
}

// ---------------------------------------------------------------------------
// 3. Perde & Perde Boşluğu Adayları (ADR-057, v=0 kapı vs v>0 pencere)
// ---------------------------------------------------------------------------

function snapPointToGridKey(
  pt: Point2D,
  axes: readonly AxisCandidate[],
  tolM: number,
): string | null {
  const v = axes.find((a) => a.orientation === "vertical" && Math.abs(pt.x - a.coordinateM) <= tolM);
  const h = axes.find((a) => a.orientation === "horizontal" && Math.abs(pt.y - a.coordinateM) <= tolM);
  return v && h ? `${v.name}-${h.name}` : null;
}

function extractShearWallsAndOpenings(
  parsed: ParsedDxfDocument,
  axes: readonly AxisCandidate[],
  warnings: DwgIngestWarning[],
): { shearWalls: ShearWallCandidate[]; wallOpenings: WallOpeningCandidate[] } {
  const wallEntities = parsed.entities.filter(
    (e): e is DxfPolylineEntity =>
      (e.kind === "LWPOLYLINE" || e.kind === "POLYLINE") &&
      e.closed &&
      matchesAnyToken(e.layer, LAYER_TOKENS.shearWall),
  );

  const vAxes = axes.filter((a) => a.orientation === "vertical");
  const hAxes = axes.filter((a) => a.orientation === "horizontal");
  const vMin = vAxes.length > 0 ? Math.min(...vAxes.map((a) => a.coordinateM)) : 0;
  const vMax = vAxes.length > 0 ? Math.max(...vAxes.map((a) => a.coordinateM)) : 0;
  const hMin = hAxes.length > 0 ? Math.min(...hAxes.map((a) => a.coordinateM)) : 0;
  const hMax = hAxes.length > 0 ? Math.max(...hAxes.map((a) => a.coordinateM)) : 0;

  const rawWalls: Array<Omit<ShearWallCandidate, "name" | "provenanceKey"> & { keyHint: string }> = [];

  for (const ent of wallEntities) {
    const rectFit = analyzeFourVertexRectangle(ent.vertices);
    if (!rectFit) continue;
    const bw = rectFit.shortLen;
    const lw = rectFit.longLen;
    if (bw < 0.19 || bw > 0.46 || lw / bw < 4.0 - 1e-6) {
      continue;
    }

    const halfL = lw / 2;
    const rawA: Point2D = {
      x: rectFit.center.x - rectFit.longAxisUnit.x * halfL,
      y: rectFit.center.y - rectFit.longAxisUnit.y * halfL,
    };
    const rawB: Point2D = {
      x: rectFit.center.x + rectFit.longAxisUnit.x * halfL,
      y: rectFit.center.y + rectFit.longAxisUnit.y * halfL,
    };
    const ordered = canonicalOrderSegment(rawA, rawB);

    const gA = snapPointToGridKey(ordered.start, axes, 0.45);
    const gB = snapPointToGridKey(ordered.end, axes, 0.45);
    const keyHint = gA && gB ? `wall:grid:${gA}--${gB}` : `wall:handle:${ent.provenance.handle}`;

    // Dış yüz sabit kilidi
    const isHoriz = Math.abs(ordered.end.y - ordered.start.y) <= 0.05;
    let worldLockedFace: WorldLockedFaceV2 | null = null;
    if (isHoriz && hAxes.length >= 2) {
      if (Math.abs(ordered.start.y - hMax) <= 0.5) {
        worldLockedFace = { normalWorld: { x: 0, y: 1 }, offsetFromOriginM: round6(ordered.start.y + bw / 2) };
      } else if (Math.abs(ordered.start.y - hMin) <= 0.5) {
        worldLockedFace = { normalWorld: { x: 0, y: -1 }, offsetFromOriginM: round6(-(ordered.start.y - bw / 2)) };
      }
    } else if (!isHoriz && vAxes.length >= 2) {
      if (Math.abs(ordered.start.x - vMax) <= 0.5) {
        worldLockedFace = { normalWorld: { x: 1, y: 0 }, offsetFromOriginM: round6(ordered.start.x + bw / 2) };
      } else if (Math.abs(ordered.start.x - vMin) <= 0.5) {
        worldLockedFace = { normalWorld: { x: -1, y: 0 }, offsetFromOriginM: round6(-(ordered.start.x - bw / 2)) };
      }
    }

    rawWalls.push({
      start: ordered.start,
      end: ordered.end,
      thicknessM: round6(bw),
      lengthM: round6(lw),
      isSubasman: matchesAnyToken(ent.layer, ["SUBASMAN"]),
      align: "center",
      worldLockedFace,
      sourceHandle: ent.provenance.handle,
      sourceLayer: ent.layer,
      keyHint,
    });
  }

  rawWalls.sort((a, b) => (Math.abs(a.start.y - b.start.y) > 0.05 ? a.start.y - b.start.y : a.start.x - b.start.x));
  const usedWallKeys = new Set<string>();
  const shearWalls: ShearWallCandidate[] = rawWalls.map((w, idx) => {
    const provenanceKey = usedWallKeys.has(w.keyHint) ? `${w.keyHint}:${w.sourceHandle}` : w.keyHint;
    usedWallKeys.add(provenanceKey);
    const { keyHint: _omit, ...rest } = w;
    return {
      ...rest,
      provenanceKey,
      name: `P${idx + 1}`,
    };
  });

  // Perde boşlukları (KAPI -> v=0 bottomNotch_v0, PENCERE -> v>0 interiorHole_vPos)
  const wallOpenings: WallOpeningCandidate[] = [];
  const openingEntities = parsed.entities.filter(
    (e) =>
      (e.kind === "LWPOLYLINE" || e.kind === "POLYLINE" || e.kind === "LINE") &&
      (matchesAnyToken(e.layer, LAYER_TOKENS.door) ||
        matchesAnyToken(e.layer, LAYER_TOKENS.window) ||
        matchesAnyToken(e.layer, LAYER_TOKENS.openingGeneric)),
  );

  let opCounter = 0;
  for (const ent of openingEntities) {
    let pts: readonly Point2D[];
    if (ent.kind === "LINE") {
      pts = [ent.start, ent.end];
    } else if (ent.kind === "LWPOLYLINE" || ent.kind === "POLYLINE") {
      pts = ent.vertices;
    } else {
      continue;
    }
    if (pts.length < 2) continue;

    const center = computeCentroid(pts);
    let bestWall: ShearWallCandidate | null = null;
    let bestDist = Number.POSITIVE_INFINITY;

    for (const wall of shearWalls) {
      const proj = pointToSegmentProjection(center, wall.start, wall.end);
      if (proj.distance <= wall.thicknessM / 2 + 0.35 && proj.distance < bestDist) {
        bestDist = proj.distance;
        bestWall = wall;
      }
    }

    if (!bestWall) {
      continue;
    }

    const dx = bestWall.end.x - bestWall.start.x;
    const dy = bestWall.end.y - bestWall.start.y;
    const len = bestWall.lengthM;
    const ux = dx / len;
    const uy = dy / len;

    const projections = pts.map((p) => (p.x - bestWall.start.x) * ux + (p.y - bestWall.start.y) * uy);
    const minU = Math.max(0.05, Math.min(...projections));
    const maxU = Math.min(len - 0.05, Math.max(...projections));
    const widthM = round6(maxU - minU);
    if (widthM < 0.3) {
      warnings.push({
        code: "WallOpeningUnmatched",
        message: `Perde boşluğu adayı (${ent.provenance.handle}) genişliği (${widthM} m) yetersiz olduğu için atlandı.`,
      });
      continue;
    }

    const isDoor = matchesAnyToken(ent.layer, LAYER_TOKENS.door);
    const boundaryKind: "bottomNotch_v0" | "interiorHole_vPos" = isDoor
      ? "bottomNotch_v0"
      : "interiorHole_vPos";
    const vBottomM = isDoor ? 0 : 0.9;
    const heightM = isDoor ? 2.1 : 1.2;

    opCounter += 1;
    wallOpenings.push({
      provenanceKey: `wallop:${bestWall.provenanceKey}:${boundaryKind}:${ent.provenance.handle}`,
      name: isDoor ? `KP${opCounter}` : `PN${opCounter}`,
      hostWallProvenanceKey: bestWall.provenanceKey,
      uOffsetM: round6(minU),
      vBottomM,
      widthM,
      heightM,
      boundaryKind,
      sourceHandle: ent.provenance.handle,
      sourceLayer: ent.layer,
    });
  }

  return { shearWalls, wallOpenings };
}

// ---------------------------------------------------------------------------
// 4. Kiriş Sentezi: N3 Kolinear Birleştirme + V-V → V-B (25×50) + Dış Duvar 10580
// ---------------------------------------------------------------------------

interface MergedBeamSegment {
  readonly start: Point2D;
  readonly end: Point2D;
  readonly handles: readonly string[];
  readonly layer: string;
  readonly splitFromRef: string | null;
  readonly originalDirectionReversed: boolean;
}

/**
 * N3 Kolinear Kiriş Parçası Birleştirici:
 * Mimar revizyon B'de ana kirişi saplama noktasında iki parçaya bölüp birini ters çizmişse,
 * kolinear ve uç uca değen parçaları tek sürekli kiriş segmenti olarak deterministik birleştirir.
 */
function mergeCollinearBeamSegments(
  rawSegments: ReadonlyArray<{ start: Point2D; end: Point2D; handle: string; layer: string }>,
  warnings: DwgIngestWarning[],
): MergedBeamSegment[] {
  interface WorkingSeg {
    start: Point2D;
    end: Point2D;
    ux: number;
    uy: number;
    handles: string[];
    layer: string;
    anyReversed: boolean;
  }

  const working: WorkingSeg[] = [];
  for (const seg of rawSegments) {
    const len = Math.hypot(seg.end.x - seg.start.x, seg.end.y - seg.start.y);
    if (len < 0.2) continue;
    const ordered = canonicalOrderSegment(seg.start, seg.end);
    const dx = ordered.end.x - ordered.start.x;
    const dy = ordered.end.y - ordered.start.y;
    const l = Math.hypot(dx, dy);
    working.push({
      start: ordered.start,
      end: ordered.end,
      ux: dx / l,
      uy: dy / l,
      handles: [seg.handle],
      layer: seg.layer,
      anyReversed: ordered.reversed,
    });
  }

  let merged = true;
  while (merged) {
    merged = false;
    outer: for (let i = 0; i < working.length; i++) {
      for (let j = i + 1; j < working.length; j++) {
        const a = working[i]!;
        const b = working[j]!;
        const dot = Math.abs(a.ux * b.ux + a.uy * b.uy);
        if (dot < 0.999) continue; // ~2.5 dereceden fazla açı farkı

        // Dik mesafe kontrolü
        const crossDist = Math.abs((b.start.x - a.start.x) * (-a.uy) + (b.start.y - a.start.y) * a.ux);
        if (crossDist > 0.05) continue;

        // Aynı doğru üzerindeki 1B aralıkları [0, lenA] ve [s0, s1]
        const lenA = Math.hypot(a.end.x - a.start.x, a.end.y - a.start.y);
        const sB0 = (b.start.x - a.start.x) * a.ux + (b.start.y - a.start.y) * a.uy;
        const sB1 = (b.end.x - a.start.x) * a.ux + (b.end.y - a.start.y) * a.uy;
        const minB = Math.min(sB0, sB1);
        const maxB = Math.max(sB0, sB1);

        // Bitişik veya örtüşen kontrol (boşluk <= 0.05 m)
        if (maxB < -0.05 || minB > lenA + 0.05) continue;

        const minAll = Math.min(0, minB);
        const maxAll = Math.max(lenA, maxB);
        const newStart: Point2D = {
          x: round6(a.start.x + minAll * a.ux),
          y: round6(a.start.y + minAll * a.uy),
        };
        const newEnd: Point2D = {
          x: round6(a.start.x + maxAll * a.ux),
          y: round6(a.start.y + maxAll * a.uy),
        };
        const ordered = canonicalOrderSegment(newStart, newEnd);
        const combinedHandles = [...a.handles, ...b.handles].sort();
        working[i] = {
          start: ordered.start,
          end: ordered.end,
          ux: a.ux,
          uy: a.uy,
          handles: combinedHandles,
          layer: a.layer,
          anyReversed: a.anyReversed || b.anyReversed,
        };
        working.splice(j, 1);
        merged = true;
        break outer;
      }
    }
  }

  return working.map((seg) => {
    const splitFromRef = seg.handles.length > 1 ? seg.handles.join("+") : null;
    if (splitFromRef) {
      warnings.push({
        code: "BeamSegmentMerged",
        message: `Bölünmüş kolinear kiriş parçaları (${splitFromRef}) tek parça çerçeve kirişi olarak birleştirildi (N3).`,
      });
    }
    return {
      start: seg.start,
      end: seg.end,
      handles: seg.handles,
      layer: seg.layer,
      splitFromRef,
      originalDirectionReversed: seg.anyReversed,
    };
  });
}

function segmentsCoincide(aStart: Point2D, aEnd: Point2D, bStart: Point2D, bEnd: Point2D, tolM = 0.2): boolean {
  const d1 = Math.hypot(aStart.x - bStart.x, aStart.y - bStart.y) + Math.hypot(aEnd.x - bEnd.x, aEnd.y - bEnd.y);
  const d2 = Math.hypot(aStart.x - bEnd.x, aStart.y - bEnd.y) + Math.hypot(aEnd.x - bStart.x, aEnd.y - bStart.y);
  return Math.min(d1, d2) <= tolM * 2;
}

function segmentCoveredBySegments(
  start: Point2D,
  end: Point2D,
  coverers: ReadonlyArray<{ start: Point2D; end: Point2D }>,
  tolM = 0.25,
): boolean {
  const mid: Point2D = { x: (start.x + end.x) / 2, y: (start.y + end.y) / 2 };
  const segDx = end.x - start.x;
  const segDy = end.y - start.y;
  const segLen = Math.hypot(segDx, segDy);
  if (segLen < 1e-6) return false;
  const ux = segDx / segLen;
  const uy = segDy / segLen;

  for (const cov of coverers) {
    const cDx = cov.end.x - cov.start.x;
    const cDy = cov.end.y - cov.start.y;
    const cLen = Math.hypot(cDx, cDy);
    if (cLen < 1e-6) continue;
    const dot = Math.abs((ux * cDx + uy * cDy) / cLen);
    if (dot < 0.98) continue;

    const projMid = pointToSegmentProjection(mid, cov.start, cov.end);
    if (projMid.distance <= tolM && projMid.t >= 0.05 && projMid.t <= 0.95) {
      return true;
    }
  }
  return false;
}

function synthesizeBeams(
  parsed: ParsedDxfDocument,
  axes: readonly AxisCandidate[],
  columns: readonly ColumnCandidate[],
  shearWalls: readonly ShearWallCandidate[],
  warnings: DwgIngestWarning[],
): BeamCandidate[] {
  const vAxes = axes.filter((a) => a.orientation === "vertical");
  const hAxes = axes.filter((a) => a.orientation === "horizontal");
  const vMin = vAxes.length > 0 ? Math.min(...vAxes.map((a) => a.coordinateM)) : 0;
  const vMax = vAxes.length > 0 ? Math.max(...vAxes.map((a) => a.coordinateM)) : 0;
  const hMin = hAxes.length > 0 ? Math.min(...hAxes.map((a) => a.coordinateM)) : 0;
  const hMax = hAxes.length > 0 ? Math.max(...hAxes.map((a) => a.coordinateM)) : 0;

  // DXF'teki KIRIS katmanı çizgileri (N3 kolinear birleştirmeli!)
  const rawBeamEntities = parsed.entities.filter((e) => matchesAnyToken(e.layer, LAYER_TOKENS.beam));
  const mergedDxfBeams = mergeCollinearBeamSegments(getLineSegmentsFromEntities(rawBeamEntities), warnings);

  // Dış duvar çizgileri
  const extWallEntities = parsed.entities.filter((e) => matchesAnyToken(e.layer, LAYER_TOKENS.exteriorWall));
  const extWallSegments = getLineSegmentsFromEntities(extWallEntities);

  const isOnExteriorPerimeter = (start: Point2D, end: Point2D): {
    isPerimeter: boolean;
    face: WorldLockedFaceV2 | null;
  } => {
    const isHoriz = Math.abs(end.y - start.y) <= 0.05;
    const isVert = Math.abs(end.x - start.x) <= 0.05;

    if (isHoriz && hAxes.length >= 2) {
      if (Math.abs(start.y - hMin) <= 0.15) {
        return {
          isPerimeter: true,
          face: {
            normalWorld: { x: 0, y: -1 },
            offsetFromOriginM: round6(-(start.y - DEFAULT_BEAM_WIDTH_M / 2)),
          },
        };
      }
      if (Math.abs(start.y - hMax) <= 0.15) {
        return {
          isPerimeter: true,
          face: {
            normalWorld: { x: 0, y: 1 },
            offsetFromOriginM: round6(start.y + DEFAULT_BEAM_WIDTH_M / 2),
          },
        };
      }
    }
    if (isVert && vAxes.length >= 2) {
      if (Math.abs(start.x - vMin) <= 0.15) {
        return {
          isPerimeter: true,
          face: {
            normalWorld: { x: -1, y: 0 },
            offsetFromOriginM: round6(-(start.x - DEFAULT_BEAM_WIDTH_M / 2)),
          },
        };
      }
      if (Math.abs(start.x - vMax) <= 0.15) {
        return {
          isPerimeter: true,
          face: {
            normalWorld: { x: 1, y: 0 },
            offsetFromOriginM: round6(start.x + DEFAULT_BEAM_WIDTH_M / 2),
          },
        };
      }
    }
    return { isPerimeter: false, face: null };
  };

  interface SupportNode {
    point: Point2D;
    nodeKey: string;
  }

  // Düşey taşıyıcı düğüm havuzu (kolon pozisyonları + perde uçları)
  const verticalNodes: SupportNode[] = [];
  for (const col of columns) {
    verticalNodes.push({
      point: col.position,
      nodeKey: col.snappedGridKey ?? col.provenanceKey,
    });
  }
  for (const wall of shearWalls) {
    const addIfNew = (pt: Point2D, suffix: string): void => {
      if (!verticalNodes.some((n) => Math.hypot(n.point.x - pt.x, n.point.y - pt.y) <= 0.35)) {
        const gKey = snapPointToGridKey(pt, axes, 0.45);
        verticalNodes.push({ point: pt, nodeKey: gKey ?? `${wall.provenanceKey}:${suffix}` });
      }
    };
    addIfNew(wall.start, "i");
    addIfNew(wall.end, "j");
  }

  const beams: BeamCandidate[] = [];
  const usedPrimaryKeys = new Set<string>();
  const matchedDxfBeamIndices = new Set<number>();

  // 1) V-V Birincil Çerçeve Kirişleri: yatay ve düşey akslar boyunca ardışık düşey taşıyıcı çiftleri
  const generateAxisBeams = (axis: AxisCandidate): void => {
    const onAxis = verticalNodes
      .filter((n) =>
        axis.orientation === "horizontal"
          ? Math.abs(n.point.y - axis.coordinateM) <= 0.25
          : Math.abs(n.point.x - axis.coordinateM) <= 0.25,
      )
      .sort((a, b) =>
        axis.orientation === "horizontal" ? a.point.x - b.point.x : a.point.y - b.point.y,
      );

    for (let i = 0; i + 1 < onAxis.length; i++) {
      const nA = onAxis[i]!;
      const nB = onAxis[i + 1]!;
      const ordered = canonicalOrderSegment(nA.point, nB.point);
      const span = Math.hypot(ordered.end.x - ordered.start.x, ordered.end.y - ordered.start.y);
      if (span < 0.6) continue;

      // Aynı aralıkta zaten perde varsa kiriş eklenmez
      if (segmentCoveredBySegments(ordered.start, ordered.end, shearWalls, 0.25)) {
        continue;
      }

      const sortedKeys = [nA.nodeKey, nB.nodeKey].sort();
      const provenanceKey = `beam:grid:${sortedKeys[0]}--${sortedKeys[1]}`;
      if (usedPrimaryKeys.has(provenanceKey)) continue;
      usedPrimaryKeys.add(provenanceKey);

      // Birleştirilmiş DXF KIRIS segmentiyle örtüşme izini bağla (N3!)
      let splitFromRef: string | null = null;
      let originalDirectionReversed = false;
      let sourceHandles: readonly string[] = [];
      let sourceLayer = "KIRIS";
      for (let di = 0; di < mergedDxfBeams.length; di++) {
        const dSeg = mergedDxfBeams[di]!;
        if (segmentsCoincide(ordered.start, ordered.end, dSeg.start, dSeg.end, 0.3)) {
          matchedDxfBeamIndices.add(di);
          splitFromRef = dSeg.splitFromRef;
          originalDirectionReversed = dSeg.originalDirectionReversed;
          sourceHandles = dSeg.handles;
          sourceLayer = dSeg.layer;
          break;
        }
      }

      const perim = isOnExteriorPerimeter(ordered.start, ordered.end);
      const hasExtWall =
        perim.isPerimeter || segmentCoveredBySegments(ordered.start, ordered.end, extWallSegments, 0.25);

      beams.push({
        provenanceKey,
        name: `K${beams.length + 1}`,
        role: "primary",
        start: ordered.start,
        end: ordered.end,
        bM: DEFAULT_BEAM_WIDTH_M,
        hM: DEFAULT_BEAM_HEIGHT_M,
        align: perim.face ? "topOrLeftFace" : "center",
        worldLockedFace: perim.face,
        isExteriorWallLoaded: hasExtWall,
        wallLoadCauseId: hasExtWall ? `dwg-10580:${provenanceKey}` : null,
        splitFromRef,
        originalDirectionReversed,
        sourceHandles,
        sourceLayer,
      });
    }
  };

  for (const ax of hAxes) generateAxisBeams(ax);
  for (const ax of vAxes) generateAxisBeams(ax);

  // 2) V-B İkincil Saplama Kirişleri: DXF KIRIS katmanında kalıp birincil kirişlere/düşeylere oturanlar
  const primaryAndWallSegments: ReadonlyArray<{ start: Point2D; end: Point2D }> = [
    ...beams,
    ...shearWalls,
  ];

  for (let di = 0; di < mergedDxfBeams.length; di++) {
    if (matchedDxfBeamIndices.has(di)) continue;
    const dSeg = mergedDxfBeams[di]!;
    if (segmentCoveredBySegments(dSeg.start, dSeg.end, primaryAndWallSegments, 0.25)) {
      continue;
    }

    const endpointSupported = (pt: Point2D): boolean => {
      if (verticalNodes.some((n) => Math.hypot(n.point.x - pt.x, n.point.y - pt.y) <= 0.35)) {
        return true;
      }
      return primaryAndWallSegments.some((s) => pointToSegmentProjection(pt, s.start, s.end).distance <= 0.25);
    };

    if (!endpointSupported(dSeg.start) || !endpointSupported(dSeg.end)) {
      continue;
    }

    const key =
      dSeg.handles.length > 0 && !dSeg.handles[0]!.startsWith("AUTO-")
        ? `beam:sec:${dSeg.handles[0]}`
        : `beam:sec:${dSeg.start.x.toFixed(2)},${dSeg.start.y.toFixed(2)}-${dSeg.end.x.toFixed(2)},${dSeg.end.y.toFixed(2)}`;

    const hasExtWall = segmentCoveredBySegments(dSeg.start, dSeg.end, extWallSegments, 0.25);
    beams.push({
      provenanceKey: key,
      name: `KS${beams.length + 1}`,
      role: "secondary",
      start: dSeg.start,
      end: dSeg.end,
      bM: DEFAULT_BEAM_WIDTH_M,
      hM: DEFAULT_BEAM_HEIGHT_M,
      align: "center",
      worldLockedFace: null,
      isExteriorWallLoaded: hasExtWall,
      wallLoadCauseId: hasExtWall ? `dwg-10580:${key}` : null,
      splitFromRef: dSeg.splitFromRef,
      originalDirectionReversed: dSeg.originalDirectionReversed,
      sourceHandles: dSeg.handles,
      sourceLayer: dSeg.layer,
    });
  }

  return beams;
}

// ---------------------------------------------------------------------------
// 5. Kapalı Döşeme, Tip-13 Şaft Boşluğu, Merdiven & Radye Sentezi
// ---------------------------------------------------------------------------

function extractStairs(parsed: ParsedDxfDocument): StairCandidate[] {
  const stairEntities = parsed.entities.filter(
    (e): e is DxfPolylineEntity =>
      (e.kind === "LWPOLYLINE" || e.kind === "POLYLINE") &&
      e.closed &&
      matchesAnyToken(e.layer, LAYER_TOKENS.stair),
  );

  const stairs: StairCandidate[] = [];
  for (let i = 0; i < stairEntities.length; i++) {
    const ent = stairEntities[i]!;
    if (!isSimpleClosedPolygon(ent.vertices)) continue;
    const area = Math.abs(computePolygonSignedArea(ent.vertices));
    if (area < 2.0) continue;
    const bounds = computeBounds(ent.vertices);
    stairs.push({
      provenanceKey: `stair:handle:${ent.provenance.handle}`,
      name: `MRD${i + 1}`,
      creationMode: "route",
      origin: { x: round6(bounds.minX), y: round6(bounds.minY) },
      routePolygonM: ent.vertices.map((p) => ({ x: round6(p.x), y: round6(p.y) })),
      slabThicknessM: DEFAULT_STAIR_THICKNESS_M,
      mainBarDiaMm: DEFAULT_STAIR_MAIN_BAR_DIA_MM,
      smartConnect2323: DEFAULT_STAIR_SMART_CONNECT_2323,
      sourceHandle: ent.provenance.handle,
      sourceLayer: ent.layer,
    });
  }
  return stairs;
}

function synthesizeSlabsAndOpenings(
  parsed: ParsedDxfDocument,
  axes: readonly AxisCandidate[],
  beams: readonly BeamCandidate[],
  shearWalls: readonly ShearWallCandidate[],
  stairs: readonly StairCandidate[],
): { slabs: SlabCandidate[]; slabOpenings: SlabOpeningCandidate[] } {
  const vAxes = axes.filter((a) => a.orientation === "vertical").sort((a, b) => a.coordinateM - b.coordinateM);
  const hAxes = axes.filter((a) => a.orientation === "horizontal").sort((a, b) => a.coordinateM - b.coordinateM);

  const frameSegments: ReadonlyArray<{ start: Point2D; end: Point2D; provenanceKey: string }> = [
    ...beams.map((b) => ({ start: b.start, end: b.end, provenanceKey: b.provenanceKey })),
    ...shearWalls.map((w) => ({ start: w.start, end: w.end, provenanceKey: w.provenanceKey })),
  ];

  const findCoveringKey = (a: Point2D, b: Point2D): string | null => {
    const mid: Point2D = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy);
    if (len < 1e-6) return null;
    for (const seg of frameSegments) {
      const sdx = seg.end.x - seg.start.x;
      const sdy = seg.end.y - seg.start.y;
      const slen = Math.hypot(sdx, sdy);
      if (slen < 1e-6) continue;
      if (Math.abs((dx * sdx + dy * sdy) / (len * slen)) < 0.98) continue;
      const proj = pointToSegmentProjection(mid, seg.start, seg.end);
      if (proj.distance <= 0.25 && proj.t >= 0.02 && proj.t <= 0.98) {
        return seg.provenanceKey;
      }
    }
    return null;
  };

  const slabs: SlabCandidate[] = [];
  let slabIdx = 0;

  for (let j = 0; j + 1 < hAxes.length; j++) {
    for (let i = 0; i + 1 < vAxes.length; i++) {
      const vL = vAxes[i]!;
      const vR = vAxes[i + 1]!;
      const hB = hAxes[j]!;
      const hT = hAxes[j + 1]!;

      const p0: Point2D = { x: vL.coordinateM, y: hB.coordinateM };
      const p1: Point2D = { x: vR.coordinateM, y: hB.coordinateM };
      const p2: Point2D = { x: vR.coordinateM, y: hT.coordinateM };
      const p3: Point2D = { x: vL.coordinateM, y: hT.coordinateM };

      const botKey = findCoveringKey(p0, p1);
      const rightKey = findCoveringKey(p1, p2);
      const topKey = findCoveringKey(p2, p3);
      const leftKey = findCoveringKey(p3, p0);

      if (!botKey || !rightKey || !topKey || !leftKey) {
        continue;
      }

      const contour: Point2D[] = [p0, p1, p2, p3];
      const cellArea = Math.abs(computePolygonSignedArea(contour));

      // Bu göz bir merdiven kovası tarafından büyük ölçüde kaplanıyorsa döşeme yerleştirme
      const occupiedByStair = stairs.some((st) => {
        const stCenter = computeCentroid(st.routePolygonM);
        const stArea = Math.abs(computePolygonSignedArea(st.routePolygonM));
        return pointInPolygon(stCenter, contour, true) && stArea >= cellArea * 0.3;
      });
      if (occupiedByStair) {
        continue;
      }

      slabIdx += 1;
      slabs.push({
        provenanceKey: `slab:cell:${vL.name}-${vR.name}x${hB.name}-${hT.name}`,
        name: `D${slabIdx}`,
        contour,
        thicknessM: DEFAULT_SLAB_THICKNESS_M,
        boundaryProvenanceKeys: [botKey, rightKey, topKey, leftKey],
      });
    }
  }

  // Tip-13 Şaft / Döşeme Boşluğu çıkarımı
  const shaftEntities = parsed.entities.filter(
    (e): e is DxfPolylineEntity =>
      (e.kind === "LWPOLYLINE" || e.kind === "POLYLINE") &&
      e.closed &&
      matchesAnyToken(e.layer, LAYER_TOKENS.shaft),
  );

  const slabOpenings: SlabOpeningCandidate[] = [];
  let opIdx = 0;

  for (const ent of shaftEntities) {
    if (!isSimpleClosedPolygon(ent.vertices)) continue;
    const area = Math.abs(computePolygonSignedArea(ent.vertices));
    if (area < 0.04) continue;

    const hostSlab = slabs.find((sl) =>
      ent.vertices.every((v) => pointInPolygon(v, sl.contour, false)),
    );
    if (!hostSlab) continue;

    opIdx += 1;
    slabOpenings.push({
      provenanceKey: `slabop:${hostSlab.provenanceKey}:${ent.provenance.handle}`,
      name: `SB${opIdx}`,
      hostSlabProvenanceKey: hostSlab.provenanceKey,
      polygonM: ent.vertices.map((p) => ({ x: round6(p.x), y: round6(p.y) })),
      sourceHandle: ent.provenance.handle,
      sourceLayer: ent.layer,
    });
  }

  return { slabs, slabOpenings };
}

function synthesizeRaftCandidate(
  columns: readonly ColumnCandidate[],
  shearWalls: readonly ShearWallCandidate[],
): RaftCandidate | null {
  const envelopePoints: Point2D[] = [];
  for (const col of columns) {
    const cx = col.position.x + col.eccentricityXM;
    const cy = col.position.y + col.eccentricityYM;
    const hb = col.bM / 2;
    const hh = col.hM / 2;
    envelopePoints.push(
      { x: cx - hb, y: cy - hh },
      { x: cx + hb, y: cy - hh },
      { x: cx + hb, y: cy + hh },
      { x: cx - hb, y: cy + hh },
    );
  }
  for (const wall of shearWalls) {
    const halfT = wall.thicknessM / 2;
    envelopePoints.push(
      { x: wall.start.x - halfT, y: wall.start.y - halfT },
      { x: wall.start.x + halfT, y: wall.start.y + halfT },
      { x: wall.end.x - halfT, y: wall.end.y - halfT },
      { x: wall.end.x + halfT, y: wall.end.y + halfT },
    );
  }
  if (envelopePoints.length < 4) return null;

  const bounds = computeBounds(envelopePoints);
  if (bounds.width < 0.5 || bounds.height < 0.5) return null;

  return {
    provenanceKey: "raft:perimeter",
    name: "RD1",
    structuralOuterContour: [
      { x: round6(bounds.minX), y: round6(bounds.minY) },
      { x: round6(bounds.maxX), y: round6(bounds.minY) },
      { x: round6(bounds.maxX), y: round6(bounds.maxY) },
      { x: round6(bounds.minX), y: round6(bounds.maxY) },
    ],
    ampatmanM: DEFAULT_RAFT_AMPATMAN_M,
    thicknessM: DEFAULT_RAFT_THICKNESS_M,
  };
}

/**
 * Ayrıştırılmış veya ham ASCII DXF metninden `ADR-040..060` taşıyıcı sistem adaylarını çıkarır.
 */
export function extractStructuralCandidatesFromDxf(
  parsedOrText: ParsedDxfDocument | string,
  options: ExtractCandidatesOptions = {},
): ExtractedStructuralCandidates {
  const parsed =
    typeof parsedOrText === "string"
      ? parseDxfLite(parsedOrText, {
          ...(options.overrideUnit !== undefined ? { overrideUnit: options.overrideUnit } : {}),
        })
      : parsedOrText;

  const warnings: DwgIngestWarning[] = [];
  if (parsed.unitResolution.unitWarning) {
    warnings.push({
      code: "UnitAmbiguous",
      message: parsed.unitResolution.unitWarning,
      details: {
        headerInsunits: parsed.unitResolution.headerInsunits,
        suggestedUnit: parsed.unitResolution.suggestedUnit,
      },
    });
  }

  const axisTol = options.axisClusterToleranceM ?? DEFAULT_AXIS_CLUSTER_TOLERANCE_M;
  const colSnapTol = options.columnGridSnapToleranceM ?? DEFAULT_COLUMN_GRID_SNAP_TOLERANCE_M;

  const axes = extractMedianAxes(parsed, axisTol);
  const columns = extractColumnCandidates(parsed, axes, colSnapTol, warnings);
  const { shearWalls, wallOpenings } = extractShearWallsAndOpenings(parsed, axes, warnings);
  const beams = synthesizeBeams(parsed, axes, columns, shearWalls, warnings);
  const stairs = extractStairs(parsed);
  const { slabs, slabOpenings } = synthesizeSlabsAndOpenings(parsed, axes, beams, shearWalls, stairs);
  const raft = synthesizeRaftCandidate(columns, shearWalls);

  return {
    sourceSha256: parsed.sourceSha256,
    unitResolution: parsed.unitResolution,
    axes,
    columns,
    shearWalls,
    wallOpenings,
    beams,
    slabs,
    slabOpenings,
    stairs,
    raft,
    warnings,
  };
}

// ---------------------------------------------------------------------------
// 6. HsyncadDocumentV2 Taslak Belge İnşası (CommandBus + modeling/ + Katman-3 Koruması)
// ---------------------------------------------------------------------------

function makeProvenance(
  provenanceKey: string,
  handle: string | null,
  revisionTag: string,
  sourceLayer: string,
  options: { originalDirectionReversed?: boolean; splitFromRef?: string | null } = {},
): DwgProvenanceV2 {
  return {
    sourceEntityRef: provenanceKey,
    dwgHandle: handle,
    revisionTag,
    sourceLayer,
    originalDirectionReversed: options.originalDirectionReversed ?? false,
    splitFromRef: options.splitFromRef ?? null,
    engineerLockedFields: [],
  };
}

function buildRaftCalcAxesForUnknownSoil(
  raftId: string,
  raftName: string,
  floorId: string,
  contour: readonly Point2D[],
): DesignAxisEntityV2[] {
  const b = computeBounds(contour);
  return [
    {
      id: `${raftId}-ax-x`,
      nativeId: null,
      kind: "designAxis",
      ownerKind: "raft",
      hostId: raftId,
      floorId,
      name: `${raftName}-AX1`,
      direction: "x",
      axisIndex: 1,
      pointsM: [
        { x: round6(b.minX), y: round6(b.cy) },
        { x: round6(b.maxX), y: round6(b.cy) },
      ],
      rebarMode: "topAndBottom",
      dwgProvenance: null,
    },
    {
      id: `${raftId}-ax-y`,
      nativeId: null,
      kind: "designAxis",
      ownerKind: "raft",
      hostId: raftId,
      floorId,
      name: `${raftName}-AX2`,
      direction: "y",
      axisIndex: 2,
      pointsM: [
        { x: round6(b.cx), y: round6(b.minY) },
        { x: round6(b.cx), y: round6(b.maxY) },
      ],
      rebarMode: "topAndBottom",
      dwgProvenance: null,
    },
  ];
}

export interface SlabBoundaryFrameSegment {
  readonly id: string;
  readonly start: Point2D;
  readonly end: Point2D;
}

/**
 * Bir döşeme poligonunun kenar sırasıyla (`p[i] -> p[i+1]`) çakışan/sınır oluşturan
 * aynı kattaki tüm kiriş ve perde kimliklerini (`boundaryElementIds`) deterministik olarak çözer.
 */
export function resolveSlabBoundaryElementIds(
  contour: readonly Point2D[],
  frameSegments: readonly SlabBoundaryFrameSegment[],
  options: {
    readonly boundaryProvenanceKeys?: readonly string[];
    readonly provenanceKeyToEntityId?: ReadonlyMap<string, string>;
    readonly perpToleranceM?: number;
    readonly minParallelCos?: number;
  } = {},
): string[] {
  const perpTol = options.perpToleranceM ?? 0.25;
  const minCos = options.minParallelCos ?? 0.98;
  const result: string[] = [];
  const seen = new Set<string>();

  const pushUnique = (id: string): void => {
    if (!seen.has(id)) {
      seen.add(id);
      result.push(id);
    }
  };

  const n = contour.length;
  for (let i = 0; i < n; i++) {
    const a = contour[i]!;
    const b = contour[(i + 1) % n]!;
    const edx = b.x - a.x;
    const edy = b.y - a.y;
    const edgeLen = Math.hypot(edx, edy);
    if (edgeLen < 1e-6) continue;

    const ux = edx / edgeLen;
    const uy = edy / edgeLen;
    const minOverlap = Math.min(0.25, edgeLen * 0.2);

    const edgeMatches: Array<{ id: string; startProj: number; perpDist: number }> = [];

    for (const seg of frameSegments) {
      const sdx = seg.end.x - seg.start.x;
      const sdy = seg.end.y - seg.start.y;
      const segLen = Math.hypot(sdx, sdy);
      if (segLen < 1e-6) continue;

      const cosAngle = Math.abs((edx * sdx + edy * sdy) / (edgeLen * segLen));
      if (cosAngle < minCos) continue;

      const p0 = (seg.start.x - a.x) * ux + (seg.start.y - a.y) * uy;
      const p1 = (seg.end.x - a.x) * ux + (seg.end.y - a.y) * uy;
      const segMin = Math.min(p0, p1);
      const segMax = Math.max(p0, p1);
      const ovStart = Math.max(0, segMin);
      const ovEnd = Math.min(edgeLen, segMax);
      const overlapLen = ovEnd - ovStart;
      if (overlapLen < minOverlap) continue;

      const ovMidOnEdge = (ovStart + ovEnd) / 2;
      const segT =
        Math.abs(p1 - p0) > 1e-9 ? Math.max(0, Math.min(1, (ovMidOnEdge - p0) / (p1 - p0))) : 0.5;
      const sampleX = seg.start.x + segT * sdx;
      const sampleY = seg.start.y + segT * sdy;
      const perpDist = Math.abs((sampleX - a.x) * uy - (sampleY - a.y) * ux);
      if (perpDist > perpTol) continue;

      edgeMatches.push({ id: seg.id, startProj: ovStart, perpDist });
    }

    if (edgeMatches.length > 0) {
      edgeMatches.sort((m1, m2) =>
        Math.abs(m1.startProj - m2.startProj) > 1e-4
          ? m1.startProj - m2.startProj
          : m1.perpDist !== m2.perpDist
            ? m1.perpDist - m2.perpDist
            : m1.id < m2.id
              ? -1
              : m1.id > m2.id
                ? 1
                : 0,
      );
      for (const m of edgeMatches) {
        pushUnique(m.id);
      }
    } else {
      const provKey = options.boundaryProvenanceKeys?.[i];
      if (provKey && options.provenanceKeyToEntityId) {
        const resolvedId = options.provenanceKeyToEntityId.get(provKey);
        if (resolvedId) {
          pushUnique(resolvedId);
        }
      }
    }
  }

  return result;
}

export function extractMergeableFieldsFromEntity(
  entity:
    | AxisEntityV2
    | ColumnEntityV2
    | BeamEntityV2
    | import("../document-v2").ShearWallEntityV2
    | import("../document-v2").SlabEntityV2
    | import("../document-v2").OpeningEntityV2
    | import("../document-v2").StairEntityV2
    | import("../document-v2").FoundationEntityV2,
): Record<string, unknown> {
  switch (entity.kind) {
    case "axis":
      return {
        start: entity.start,
        end: entity.end,
        orientation: entity.orientation,
      };
    case "column":
      return {
        sectionKind: entity.sectionKind,
        position: entity.position,
        bM: entity.bM,
        hM: entity.hM,
        diameterM: entity.diameterM ?? null,
        polygonPointsM: entity.polygonPointsM ?? null,
        rotationRad: entity.rotationRad,
        eccentricityXM: entity.eccentricityXM,
        eccentricityYM: entity.eccentricityYM,
        worldLockedFaces: entity.worldLockedFaces,
      };
    case "shearWall":
      return {
        start: entity.start,
        end: entity.end,
        thicknessM: entity.thicknessM,
        worldLockedFace: entity.worldLockedFace,
        isSubasman: entity.isSubasman,
      };
    case "beam":
      return {
        role: entity.role,
        start: entity.start,
        end: entity.end,
        bM: entity.bM,
        hM: entity.hM,
        align: entity.align,
        worldLockedFace: entity.worldLockedFace,
      };
    case "slab":
      return {
        contour: entity.contour,
        thicknessM: entity.thicknessM,
      };
    case "opening":
      if (entity.ownerKind === "shearWall") {
        return {
          uOffsetM: entity.uOffsetM,
          vBottomM: entity.vBottomM,
          widthM: entity.widthM,
          heightM: entity.heightM,
          boundaryKind: entity.boundaryKind,
        };
      }
      return {
        polygonM: entity.polygonM,
      };
    case "stair":
      return {
        origin: entity.origin,
        routePolygonM: entity.routePolygonM,
        slabThicknessM: entity.slabThicknessM,
        mainBarDiaMm: entity.mainBarDiaMm,
        smartConnect2323: entity.smartConnect2323,
      };
    case "foundation":
      if (entity.foundationKind === "raft") {
        return {
          contour: entity.contour,
          thicknessM: entity.thicknessM,
          ampatmanM: entity.ampatmanM,
        };
      }
      return {};
  }
}

/**
 * Ham ASCII DXF metninden `CommandBus` ve `modeling/` motorlarıyla düzenlenebilir,
 * eksiksiz bir `HsyncadDocumentV2` taslak belgesi + `DwgImportSnapshot` parmak izi oluşturur.
 *
 * Katman-3 saha verisi (`options.siteData`) verilmediğinde İstanbul varsayılanı ASLA
 * yazılmaz; ilgili alanlar `unknownFact` bırakılır ve açık `Layer3Missing` uyarısı üretilir.
 */
export function buildDraftDocumentFromDxf(
  dxfText: string,
  options: BuildDraftFromDxfOptions = {},
): BuildDraftFromDxfResult {
  const revisionTag = options.revisionTag ?? "rev-A";
  const candidates = extractStructuralCandidatesFromDxf(dxfText, options);
  const warnings: DwgIngestWarning[] = [...candidates.warnings];

  const floorSpecs: readonly DwgFloorSpec[] =
    options.floors && options.floors.length > 0
      ? options.floors
      : [{ id: "floor-0", name: "Zemin Kat", heightM: 3.0 }];

  const baseDoc = createEmptyDocumentV2({
    documentId: options.documentId ?? `dwg-draft-${candidates.sourceSha256.slice(0, 12)}`,
    name: options.projectName ?? "DWG Mimari Taslak",
    floorHeightM: floorSpecs[0]!.heightM,
  });
  baseDoc.provenance = {
    createdFrom: "dwg_ingest",
    adrVersion: "ADR-060",
  };

  // Büro profili (Katman 1–2; Katman 3'e asla dokunmaz!)
  const profileId = options.applyOfficeProfileId === undefined ? "akdagmadeni-adr057" : options.applyOfficeProfileId;
  const profiledDoc = profileId ? applyOfficeProfile(baseDoc, profileId).document : baseDoc;

  // Katman-3 saha verisi kontrolü
  const layer3MissingFields: string[] = [];
  if (options.siteData) {
    const s = options.siteData;
    const tbdy = profiledDoc.graph.analysisSettings.tabs.tbdySeismic;
    const soil = profiledDoc.graph.analysisSettings.tabs.foundationSoil;
    const ev = ["dwg-ingest:site-data-layer3"];

    tbdy.ss = knownFact(s.ss, "user", "accepted", ev);
    tbdy.s1 = knownFact(s.s1, "user", "accepted", ev);
    tbdy.soilClass = knownFact(s.soilClass, "user", "accepted", ev);
    tbdy.bks = knownFact(s.bks ?? 3, "user", "accepted", ev);
    tbdy.rCoefficientX = knownFact(s.rCoefficientX ?? 8, "user", "accepted", ev);
    tbdy.rCoefficientY = knownFact(s.rCoefficientY ?? 8, "user", "accepted", ev);
    tbdy.dCoefficientX = knownFact(s.dCoefficientX ?? 3, "user", "accepted", ev);
    tbdy.dCoefficientY = knownFact(s.dCoefficientY ?? 3, "user", "accepted", ev);
    tbdy.liveLoadParticipationN = knownFact(s.liveLoadParticipationN ?? 0.3, "user", "accepted", ev);

    soil.qtKnM2 = knownFact(s.qtKnM2, "user", "accepted", ev);
    soil.koKnM3 = knownFact(s.koKnM3, "user", "accepted", ev);
    soil.soilClass = knownFact(s.soilClass, "user", "accepted", ev);

    profiledDoc.graph.rcParameters.dialogs.coverExposure.exposureClass = knownFact(
      s.exposureClass,
      "user",
      "accepted",
      ev,
    );
  } else {
    layer3MissingFields.push(
      "tbdySeismic.ss",
      "tbdySeismic.s1",
      "tbdySeismic.soilClass",
      "foundationSoil.qtKnM2",
      "foundationSoil.koKnM3",
      "rcParameters.coverExposure.exposureClass",
    );
    warnings.push({
      code: "Layer3Missing",
      message:
        "Katman-3 saha ve deprem verileri (AFAD Ss/S1, zemin sınıfı, qt, ko, çevre etki sınıfı) mimari DXF'ten okunamaz. " +
        "İstanbul veya başka bir şablon varsayılanı yazılmadı; resmi analiz ve ihracat öncesi kullanıcı onayı gereklidir.",
      details: { missingFields: [...layer3MissingFields] },
    });
  }

  // createEmptyDocumentV2 varsayılan "floor-0" katı ile başlar;
  // özel kat kimlikleri verildiğinde yetim "floor-0" kalmaması için kat listesini sıfırdan inşa ediyoruz.
  profiledDoc.graph.floors = [];

  const bus = new CommandBus(profiledDoc);

  // Kat tanımları
  let currentElevation = 0;
  const resolvedFloors: FloorV2[] = [];
  const floorHyk = options.siteData?.liveLoadParticipationN ?? 0.3;

  for (let fi = 0; fi < floorSpecs.length; fi++) {
    const spec = floorSpecs[fi]!;
    const floor: FloorV2 = {
      id: spec.id ?? `floor-${fi}`,
      nativeId: null,
      name: spec.name,
      index: fi,
      elevationM: round6(currentElevation),
      heightM: spec.heightM,
      architecturalOffsetM: 0,
      isRigidX: false,
      isRigidY: false,
      isBasement: false,
      isElevatorMachineRoom: false,
      liveLoadParticipationN: knownFact(floorHyk, "document", "accepted"),
    };
    bus.applyCommand({ type: "UpsertFloor", floor });
    resolvedFloors.push(floor);
    currentElevation += spec.heightM;
  }

  const entityProvenanceIndex: Record<string, string> = {};
  const baseEntityStates: Record<string, MergeableEntityBaseSnapshot> = {};

  const recordSnapshot = (
    floorId: string,
    provenanceKey: string,
    entity: Parameters<typeof extractMergeableFieldsFromEntity>[0],
  ): void => {
    const compositeKey = `${floorId}::${provenanceKey}`;
    entityProvenanceIndex[compositeKey] = entity.id;
    baseEntityStates[compositeKey] = {
      entityId: entity.id,
      kind: entity.kind,
      floorId,
      fields: extractMergeableFieldsFromEntity(entity),
    };
  };

  // Her kat için tüm adayları CommandBus + modeling/ motorlarıyla yerleştir
  for (let fi = 0; fi < resolvedFloors.length; fi++) {
    const floor = resolvedFloors[fi]!;
    const fTag = `f${fi}`;

    // 1) Akslar
    const axisCommands: DocumentCommandV2[] = [];
    const createdAxes: Array<{ key: string; entity: AxisEntityV2 }> = [];
    for (let ai = 0; ai < candidates.axes.length; ai++) {
      const ax = candidates.axes[ai]!;
      const entity: AxisEntityV2 = {
        id: `axis-${fTag}-${ai + 1}`,
        nativeId: null,
        kind: "axis",
        name: ax.name,
        floorId: floor.id,
        layer: "Aks",
        geometryKind: "line",
        start: { ...ax.start },
        end: { ...ax.end },
        orientation: ax.orientation,
        labelSide: "both",
        extensionStartM: 0,
        extensionEndM: 0,
        isMinor: false,
        dwgProvenance: makeProvenance(ax.provenanceKey, ax.sourceHandles[0] ?? null, revisionTag, ax.sourceLayer),
      };
      axisCommands.push({ type: "UpsertEntity", entity });
      createdAxes.push({ key: ax.provenanceKey, entity });
    }
    if (axisCommands.length > 0) {
      bus.applyCommand({
        type: "BatchCommands",
        label: `DXF aks yerleşimi (${floor.name})`,
        commands: axisCommands,
      });
      for (const item of createdAxes) {
        recordSnapshot(floor.id, item.key, item.entity);
      }
    }

    // 2) Kolonlar
    for (let ci = 0; ci < candidates.columns.length; ci++) {
      const col = candidates.columns[ci]!;
      const placed = placeOrResizeColumnWithLockedFace(bus, {
        id: `col-${fTag}-${ci + 1}`,
        name: `${col.name}`,
        floorId: floor.id,
        sectionKind: col.sectionKind,
        position: col.position,
        bM: col.bM,
        hM: col.hM,
        ...(col.diameterM !== undefined ? { diameterM: col.diameterM } : {}),
        ...(col.polygonPointsM !== undefined ? { polygonPointsM: col.polygonPointsM } : {}),
        rotationRad: col.rotationRad,
        eccentricityXM: col.eccentricityXM,
        eccentricityYM: col.eccentricityYM,
        worldLockedFaces: col.worldLockedFaces,
        dwgProvenance: makeProvenance(col.provenanceKey, col.sourceHandle, revisionTag, col.sourceLayer),
      });
      recordSnapshot(floor.id, col.provenanceKey, placed.column);
    }

    // 3) Perdeler
    const wallIdByKey = new Map<string, string>();
    for (let wi = 0; wi < candidates.shearWalls.length; wi++) {
      const wall = candidates.shearWalls[wi]!;
      const placed = placeShearWallWithDetails(bus, {
        id: `wall-${fTag}-${wi + 1}`,
        name: wall.name,
        floorId: floor.id,
        start: wall.start,
        end: wall.end,
        thicknessM: wall.thicknessM,
        align: wall.align,
        worldLockedFace: wall.worldLockedFace,
        isSubasman: wall.isSubasman,
        dwgProvenance: makeProvenance(wall.provenanceKey, wall.sourceHandle, revisionTag, wall.sourceLayer),
      });
      wallIdByKey.set(wall.provenanceKey, placed.wall.id);
      recordSnapshot(floor.id, wall.provenanceKey, placed.wall);
    }

    // 4) Perde Boşlukları (kapı v=0 vs pencere v>0)
    for (let oi = 0; oi < candidates.wallOpenings.length; oi++) {
      const op = candidates.wallOpenings[oi]!;
      const hostWallId = wallIdByKey.get(op.hostWallProvenanceKey);
      if (!hostWallId) continue;
      const placed = placeWallOpening(bus, {
        id: `wop-${fTag}-${oi + 1}`,
        name: op.name,
        hostWallId,
        uOffsetM: op.uOffsetM,
        vBottomM: op.vBottomM,
        widthM: op.widthM,
        heightM: op.heightM,
        dwgProvenance: makeProvenance(op.provenanceKey, op.sourceHandle, revisionTag, op.sourceLayer),
      });
      recordSnapshot(floor.id, op.provenanceKey, placed);
    }

    // 5) Kirişler (V-V → V-B sırasıyla) + dış duvar 10580 wallLoadSpec
    const beamIdByKey = new Map<string, string>();
    const beamCandById = new Map<string, BeamCandidate>();
    const placementCands: BeamPlacementCandidate[] = candidates.beams.map((b, bi) => {
      const id = `beam-${fTag}-${bi + 1}`;
      beamCandById.set(id, b);
      return {
        id,
        name: b.name,
        floorId: floor.id,
        start: b.start,
        end: b.end,
        bM: b.bM,
        hM: b.hM,
        align: b.align,
        worldLockedFace: b.worldLockedFace,
        dwgProvenance: makeProvenance(b.provenanceKey, b.sourceHandles[0] ?? null, revisionTag, b.sourceLayer, {
          originalDirectionReversed: b.originalDirectionReversed,
          splitFromRef: b.splitFromRef,
        }),
      };
    });

    if (placementCands.length > 0) {
      const placedBeams = placeBeamsInStructuralOrder(bus, placementCands, {
        snapToleranceM: 0.35,
        allowFreeEnds: true,
        batchLabel: `DXF kiriş yerleşimi (${floor.name})`,
      });

      // Dış duvar üstü 10580 tuğla duvar yüklerini (0.32 tf/m² × 2.6 m, tekil causeId) beam.wallLoadSpec olarak işle
      const wallLoadCmds: DocumentCommandV2[] = [];
      for (const beam of placedBeams.orderedBeams) {
        const cand = beamCandById.get(beam.id)!;
        if (cand.isExteriorWallLoaded && cand.wallLoadCauseId) {
          const lineLoadKnPerM = round6(DEFAULT_EXTERIOR_WALL_UNIT_WEIGHT_KN_M2 * DEFAULT_EXTERIOR_WALL_HEIGHT_M);
          const loadedBeam: BeamEntityV2 = {
            ...beam,
            wallLoadSpec: {
              causeId: `${floor.id}:${cand.wallLoadCauseId}`,
              wallHeightM: DEFAULT_EXTERIOR_WALL_HEIGHT_M,
              unitWeightKnM2: round6(DEFAULT_EXTERIOR_WALL_UNIT_WEIGHT_KN_M2),
              lineLoadKnPerM,
            },
          };
          wallLoadCmds.push({ type: "UpsertEntity", entity: loadedBeam });
        }
      }
      if (wallLoadCmds.length > 0) {
        bus.applyCommand({
          type: "BatchCommands",
          label: `DXF dış duvar 10580 kiriş yükleri (${floor.name})`,
          commands: wallLoadCmds,
        });
      }

      const afterBeamsDoc = bus.getDocument();
      for (const [id, cand] of beamCandById.entries()) {
        const committed = afterBeamsDoc.graph.beams.find((b) => b.id === id);
        if (committed) {
          beamIdByKey.set(cand.provenanceKey, committed.id);
          recordSnapshot(floor.id, cand.provenanceKey, committed);
        }
      }
    }

    // 6) Kapalı Döşemeler (15 cm, otomatik X/Y hesap akslı + poligon kenar sırasıyla sınır kiriş/perde ID'leri)
    const docBeforeSlabs = bus.getDocument();
    const floorFrameSegments: SlabBoundaryFrameSegment[] = [
      ...docBeforeSlabs.graph.beams
        .filter((b) => b.floorId === floor.id)
        .map((b): SlabBoundaryFrameSegment => ({ id: b.id, start: b.start, end: b.end })),
      ...docBeforeSlabs.graph.shearWalls
        .filter((w) => w.floorId === floor.id)
        .map((w): SlabBoundaryFrameSegment => ({ id: w.id, start: w.start, end: w.end })),
    ];
    const floorFrameIdByKey = new Map<string, string>([
      ...wallIdByKey.entries(),
      ...beamIdByKey.entries(),
    ]);

    const slabIdByKey = new Map<string, string>();
    for (let si = 0; si < candidates.slabs.length; si++) {
      const sl = candidates.slabs[si]!;
      const boundaryElementIds = resolveSlabBoundaryElementIds(sl.contour, floorFrameSegments, {
        boundaryProvenanceKeys: sl.boundaryProvenanceKeys,
        provenanceKeyToEntityId: floorFrameIdByKey,
      });
      const placed = placeSlabWithAutoCalcAxes(bus, {
        id: `slab-${fTag}-${si + 1}`,
        name: sl.name,
        floorId: floor.id,
        contour: sl.contour,
        boundaryElementIds,
        thicknessM: sl.thicknessM,
        loadRecipeKey: "room",
        autoGenerateCalcAxes: true,
        dwgProvenance: makeProvenance(sl.provenanceKey, null, revisionTag, "Döşeme"),
      });
      slabIdByKey.set(sl.provenanceKey, placed.slab.id);
      recordSnapshot(floor.id, sl.provenanceKey, placed.slab);
    }

    // 7) Tip-13 Şaft / Döşeme Boşlukları
    for (let soi = 0; soi < candidates.slabOpenings.length; soi++) {
      const sop = candidates.slabOpenings[soi]!;
      const hostSlabId = slabIdByKey.get(sop.hostSlabProvenanceKey);
      if (!hostSlabId) continue;
      const placed = placeSlabOpeningTip13(bus, {
        id: `sop-${fTag}-${soi + 1}`,
        name: sop.name,
        floorId: floor.id,
        hostSlabId,
        polygonM: sop.polygonM,
        dwgProvenance: makeProvenance(sop.provenanceKey, sop.sourceHandle, revisionTag, sop.sourceLayer),
      });
      recordSnapshot(floor.id, sop.provenanceKey, placed.opening);
    }

    // 8) Merdivenler (15 cm Ø14, smartConnect2323=false)
    for (let sti = 0; sti < candidates.stairs.length; sti++) {
      const st = candidates.stairs[sti]!;
      const placed = placeStairFromCatalogOrRoute(bus, {
        id: `stair-${fTag}-${sti + 1}`,
        name: st.name,
        floorId: floor.id,
        creationMode: st.creationMode,
        origin: st.origin,
        routePolygonM: st.routePolygonM,
        slabThicknessM: st.slabThicknessM,
        mainBarDiaMm: st.mainBarDiaMm,
        smartConnect2323: st.smartConnect2323,
        totalHeightM: floor.heightM,
        dwgProvenance: makeProvenance(st.provenanceKey, st.sourceHandle, revisionTag, st.sourceLayer),
      });
      recordSnapshot(floor.id, st.provenanceKey, placed.stair);
    }
  }

  // 9) En Alt Katta (+30 cm ampatmanlı 55 cm) Radye Temel
  if (candidates.raft && resolvedFloors.length > 0) {
    const baseFloor = resolvedFloors[0]!;
    const raftCand = candidates.raft;
    const raftProv = makeProvenance(raftCand.provenanceKey, null, revisionTag, "Radye");

    if (options.siteData) {
      const placedRaft = placeRaftFoundationWithAmpatman(bus, {
        id: "raft-f0-1",
        name: raftCand.name,
        floorId: baseFloor.id,
        structuralOuterContour: raftCand.structuralOuterContour,
        ampatmanM: raftCand.ampatmanM,
        thicknessM: raftCand.thicknessM,
        subgradeReactionKoKnM3: options.siteData.koKnM3,
        bearingCapacityQtKnM2: options.siteData.qtKnM2,
        dwgProvenance: raftProv,
      });
      recordSnapshot(baseFloor.id, raftCand.provenanceKey, placedRaft.raft);
    } else {
      // Katman-3 saha verisi yoksa radye zemin değerleri unknownFact olarak bırakılır (sahte değer yazılmaz!)
      const offsetContour = offsetSimplePolygonOutward(raftCand.structuralOuterContour, raftCand.ampatmanM);
      const calcAxes = buildRaftCalcAxesForUnknownSoil("raft-f0-1", raftCand.name, baseFloor.id, offsetContour);
      const raftEntity: RaftFoundationV2 = {
        id: "raft-f0-1",
        nativeId: null,
        kind: "foundation",
        foundationKind: "raft",
        name: raftCand.name,
        floorId: baseFloor.id,
        materialId: "mat-c25",
        layer: "Radye",
        contour: offsetContour,
        thicknessM: raftCand.thicknessM,
        ampatmanM: raftCand.ampatmanM,
        meshTargetM: DEFAULT_RAFT_MESH_TARGET_M,
        momentAngleDeg: 0,
        subgradeReactionKoKnM3: unknownFact<number>("document"),
        bearingCapacityQtKnM2: unknownFact<number>("document"),
        isBeamSupported: false,
        designAxisIds: calcAxes.map((ax) => ax.id),
        openingIds: [],
        rebarLockDS: { mode: "auto" },
        dwgProvenance: raftProv,
      };
      bus.applyCommand({
        type: "BatchCommands",
        label: "DXF radye temel yerleşimi (Katman-3 zemin onayı bekliyor)",
        commands: [
          { type: "UpsertEntity", entity: raftEntity },
          ...calcAxes.map((axis): DocumentCommandV2 => ({ type: "UpsertEntity", entity: axis })),
        ],
      });
      recordSnapshot(baseFloor.id, raftCand.provenanceKey, raftEntity);
    }
  }

  const finalDoc = bus.getDocument();
  const snapshot: DwgImportSnapshot = {
    revisionTag,
    sourceSha256: candidates.sourceSha256,
    unitResolution: candidates.unitResolution,
    candidates,
    entityProvenanceIndex,
    baseEntityStates,
  };

  return {
    document: finalDoc,
    snapshot,
    candidates,
    warnings,
    layer3MissingFields,
  };
}
