import {
  createShearWallOpeningV2,
  knownFact,
  type BeamEndConnectionV2,
  type BeamEntityV2,
  type ColumnEntityV2,
  type CommandBus,
  type DocumentCommandV2,
  type DwgProvenanceV2,
  type LoadEntityV2,
  type MemberAlignV2,
  type OpeningRebarSpecV2,
  type Point2D,
  type ShearWallEntityV2,
  type ShearWallOpeningEntityV2,
  type SoilWaterLoad4431V2,
  type WorldLockedFaceV2,
} from "../document-v2";

/**
 * Hsyncad Yapısal Modelleme Komut Motoru (Faz 3 / T-F3.2)
 *
 * - `placeBeamsInStructuralOrder`: V-V → V-B (ADR-057/059) deterministik çerçeve + saplama sırası,
 *   25×50 cm büro varsayılanı ve ters yönlü çizimde bile 0.0000 mm sabit dünya yüzü (`worldLockedFace`).
 * - `placeOrResizeColumnWithLockedFace` & `resizeColumnWithLockedFace`: Dikdörtgen, daire (25 nokta)
 *   ve poligon kolon yerleştirme + 0.0000 mm yüz kayması ile kesit büyütme/küçültme.
 * - `placeShearWallWithDetails`: Perde yerleştirme, `PG` grubu, TBDY 2018 `lw/bw >= 6` & başlık bölgesi
 *   (`max(lw/6, 2×bw)`), subasman/bodrum bayrakları ve tekil `causeId`'li `4431` toprak-su yükü.
 * - `placeWallOpening`: `v === 0` (`bottomNotch_v0`) vs `v > 0` (`interiorHole_vPos`) ayrımı,
 *   perde sınır taşması ve çakışma reddi (`N4`), boşluk donatısı ataması.
 */

export const DEFAULT_BEAM_WIDTH_M = 0.25;
export const DEFAULT_BEAM_HEIGHT_M = 0.5;
export const DEFAULT_CIRCLE_COLUMN_POINT_COUNT = 25;
export const DEFAULT_SNAP_TOLERANCE_M = 0.05;
const WATER_UNIT_WEIGHT_KN_M3 = 9.81;

function normalizeZero(value: number): number {
  return Object.is(value, -0) ? 0 : value;
}

function normalizeVector2D(v: Point2D, errorLabel: string): Point2D {
  const len = Math.hypot(v.x, v.y);
  if (!Number.isFinite(len) || len < 1e-9) {
    throw new Error(`${errorLabel}: normal vektörü sıfır veya geçersiz olamaz.`);
  }
  return { x: v.x / len, y: v.y / len };
}

function getLinearLocalLeftNormal(start: Point2D, end: Point2D): { nx: number; ny: number; length: number } {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const length = Math.hypot(dx, dy);
  if (!Number.isFinite(length) || length < 1e-9) {
    throw new Error("Doğrusal taşıyıcı elemanın uzunluğu sıfır olamaz.");
  }
  return { nx: -dy / length, ny: dx / length, length };
}

/**
 * Doğrusal bir elemanın (kiriş/perde) belirtilen dünya dış normali yönündeki yüz düzlemi
 * ofsetini (`dot(P_face, nWorldUnit)`) hesaplar.
 */
export function computeLinearMemberFaceOffsetM(
  start: Point2D,
  end: Point2D,
  eccentricityM: number,
  widthM: number,
  normalWorld: Point2D,
): number {
  const local = getLinearLocalLeftNormal(start, end);
  const nw = normalizeVector2D(normalWorld, "Sabit dünya yüzü");
  const centerX = start.x + eccentricityM * local.nx;
  const centerY = start.y + eccentricityM * local.ny;
  return normalizeZero(centerX * nw.x + centerY * nw.y + widthM / 2);
}

/**
 * Verilen dünya sabit yüzünü (`worldLockedFace`) çizim yönünden bağımsız (ileri veya ters yön!)
 * tam 0.0000 mm sapmayla sağlayan yerel kaçıklığı (`eccentricityM`) çözer.
 */
export function solveLinearEccentricityForWorldFace(
  start: Point2D,
  end: Point2D,
  widthM: number,
  face: WorldLockedFaceV2,
): number {
  const local = getLinearLocalLeftNormal(start, end);
  const nw = normalizeVector2D(face.normalWorld, "Sabit dünya yüzü");
  const denom = local.nx * nw.x + local.ny * nw.y;
  if (Math.abs(denom) < 1e-9) {
    throw new Error("Sabit dünya yüzü normali eleman eksenine dik değil; kaçıklık çözülemiyor.");
  }
  const startProj = start.x * nw.x + start.y * nw.y;
  const targetCenterProj = face.offsetFromOriginM - widthM / 2;
  return normalizeZero((targetCenterProj - startProj) / denom);
}

function resolveLinearAlignAndLockedFace(
  start: Point2D,
  end: Point2D,
  widthM: number,
  align: MemberAlignV2,
  explicitFace: WorldLockedFaceV2 | null | undefined,
  explicitEccentricityM: number | undefined,
): { eccentricityM: number; worldLockedFace: WorldLockedFaceV2 | null } {
  if (explicitFace) {
    const nw = normalizeVector2D(explicitFace.normalWorld, "Sabit dünya yüzü");
    const canonicalFace: WorldLockedFaceV2 = {
      normalWorld: nw,
      offsetFromOriginM: explicitFace.offsetFromOriginM,
    };
    return {
      eccentricityM: solveLinearEccentricityForWorldFace(start, end, widthM, canonicalFace),
      worldLockedFace: canonicalFace,
    };
  }

  if (align === "center") {
    return {
      eccentricityM: normalizeZero(explicitEccentricityM ?? 0),
      worldLockedFace: null,
    };
  }

  const local = getLinearLocalLeftNormal(start, end);
  if (align === "topOrLeftFace") {
    const offset = start.x * local.nx + start.y * local.ny;
    const face: WorldLockedFaceV2 = {
      normalWorld: { x: local.nx, y: local.ny },
      offsetFromOriginM: normalizeZero(offset),
    };
    return {
      eccentricityM: solveLinearEccentricityForWorldFace(start, end, widthM, face),
      worldLockedFace: face,
    };
  }

  // bottomOrRightFace: dış normal (-local.nx, -local.ny)
  const rightNormal: Point2D = { x: -local.nx, y: -local.ny };
  const offset = start.x * rightNormal.x + start.y * rightNormal.y;
  const face: WorldLockedFaceV2 = {
    normalWorld: rightNormal,
    offsetFromOriginM: normalizeZero(offset),
  };
  return {
    eccentricityM: solveLinearEccentricityForWorldFace(start, end, widthM, face),
    worldLockedFace: face,
  };
}

function projectPointToSegment(
  p: Point2D,
  a: Point2D,
  b: Point2D,
): { distance: number; t: number } {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lenSq = dx * dx + dy * dy;
  if (lenSq < 1e-12) {
    return { distance: Math.hypot(p.x - a.x, p.y - a.y), t: 0 };
  }
  const rawT = ((p.x - a.x) * dx + (p.y - a.y) * dy) / lenSq;
  const t = Math.max(0, Math.min(1, rawT));
  const projX = a.x + t * dx;
  const projY = a.y + t * dy;
  return { distance: Math.hypot(p.x - projX, p.y - projY), t };
}

function findVerticalSupportAtPoint(
  point: Point2D,
  floorId: string,
  columns: readonly ColumnEntityV2[],
  shearWalls: readonly ShearWallEntityV2[],
  toleranceM: number,
): BeamEndConnectionV2 | null {
  // 1. Önce kolonlar kontrol edilir
  for (const col of columns) {
    if (col.floorId !== floorId) continue;
    const cx = col.position.x + col.eccentricityXM;
    const cy = col.position.y + col.eccentricityYM;
    const halfMax = Math.max(col.bM, col.hM) / 2;
    const distToCenter = Math.hypot(point.x - cx, point.y - cy);
    const distToRef = Math.hypot(point.x - col.position.x, point.y - col.position.y);
    if (distToCenter <= halfMax + toleranceM || distToRef <= toleranceM) {
      return { kind: "column", entityId: col.id };
    }
  }

  // 2. Ardından perdeler kontrol edilir
  for (const wall of shearWalls) {
    if (wall.floorId !== floorId) continue;
    const proj = projectPointToSegment(point, wall.start, wall.end);
    if (proj.distance <= wall.thicknessM / 2 + toleranceM) {
      return { kind: "wall", entityId: wall.id, t: Number(proj.t.toFixed(6)) };
    }
  }

  return null;
}

function findBeamSupportAtPoint(
  point: Point2D,
  floorId: string,
  beams: readonly BeamEntityV2[],
  excludeBeamId: string,
  toleranceM: number,
): BeamEndConnectionV2 | null {
  let best: { entityId: string; t: number; distance: number } | null = null;
  for (const beam of beams) {
    if (beam.floorId !== floorId || beam.id === excludeBeamId) continue;
    const proj = projectPointToSegment(point, beam.start, beam.end);
    const maxDist = beam.bM / 2 + toleranceM;
    if (proj.distance <= maxDist) {
      if (!best || proj.distance < best.distance) {
        best = { entityId: beam.id, t: Number(proj.t.toFixed(6)), distance: proj.distance };
      }
    }
  }
  return best ? { kind: "beam", entityId: best.entityId, t: best.t } : null;
}

// ---------------------------------------------------------------------------
// 1. Kiriş Yerleşimi: V-V → V-B (ADR-057 / ADR-059)
// ---------------------------------------------------------------------------

export interface BeamPlacementCandidate {
  readonly id: string;
  readonly name: string;
  readonly floorId: string;
  readonly materialId?: string;
  readonly layer?: string;
  readonly start: Point2D;
  readonly end: Point2D;
  readonly bM?: number;
  readonly hM?: number;
  readonly align?: MemberAlignV2;
  readonly eccentricityM?: number;
  readonly worldLockedFace?: WorldLockedFaceV2 | null;
  readonly topOffsetM?: number;
  readonly endTopOffsetM?: number;
  readonly isCoupling?: boolean;
  readonly dwgProvenance?: DwgProvenanceV2 | null;
}

export interface BeamPlacementOptions {
  readonly snapToleranceM?: number;
  readonly allowFreeEnds?: boolean;
  readonly batchLabel?: string;
}

export interface BeamPlacementResult {
  readonly orderedBeams: readonly BeamEntityV2[];
  readonly primaryVVIds: readonly string[];
  readonly secondaryVBIds: readonly string[];
  readonly freeEndIds: readonly string[];
}

function buildBeamEntity(
  candidate: BeamPlacementCandidate,
  defaultMaterialId: string,
  role: BeamEntityV2["role"],
  startConn: BeamEndConnectionV2 | null,
  endConn: BeamEndConnectionV2 | null,
): BeamEntityV2 {
  const bM = candidate.bM ?? DEFAULT_BEAM_WIDTH_M;
  const hM = candidate.hM ?? DEFAULT_BEAM_HEIGHT_M;
  if (!Number.isFinite(bM) || bM <= 0 || !Number.isFinite(hM) || hM <= 0) {
    throw new Error(`Kiriş kesit boyutları pozitif olmalıdır (${candidate.name}).`);
  }
  const align: MemberAlignV2 = candidate.align ?? "center";
  const solvedFace = resolveLinearAlignAndLockedFace(
    candidate.start,
    candidate.end,
    bM,
    align,
    candidate.worldLockedFace,
    candidate.eccentricityM,
  );

  return {
    id: candidate.id,
    nativeId: null,
    kind: "beam",
    role,
    name: candidate.name,
    floorId: candidate.floorId,
    materialId: candidate.materialId ?? defaultMaterialId,
    layer: candidate.layer ?? "Kiriş",
    start: { ...candidate.start },
    end: { ...candidate.end },
    bM,
    hM,
    align,
    eccentricityM: solvedFace.eccentricityM,
    worldLockedFace: solvedFace.worldLockedFace,
    topOffsetM: candidate.topOffsetM ?? 0,
    endTopOffsetM: candidate.endTopOffsetM ?? candidate.topOffsetM ?? 0,
    curveSagittaM: 0,
    isInverted: false,
    connections: {
      start: startConn,
      end: endConn,
    },
    wallLoadSpec: null,
    rebarLockDS: { mode: "auto" },
    dwgProvenance: candidate.dwgProvenance ?? null,
  };
}

/**
 * Verilen kiriş adaylarını yapısal öncelik sırasıyla (`V-V → V-B`, ADR-057/059) deterministik
 * olarak sıralar ve `CommandBus` üzerinden tek atomik `BatchCommands` ile ekler:
 * 1. Önce iki ucu da düşey taşıyıcıya (`column` veya `wall`) oturan birincil çerçeve kirişleri (`V-V`).
 * 2. Ardından en az bir ucu kirişe oturan saplama kirişler (`V-B`, topolojik bağımlılık sırasıyla).
 */
export function placeBeamsInStructuralOrder(
  bus: CommandBus,
  candidates: readonly BeamPlacementCandidate[],
  options: BeamPlacementOptions = {},
): BeamPlacementResult {
  if (candidates.length === 0) {
    return { orderedBeams: [], primaryVVIds: [], secondaryVBIds: [], freeEndIds: [] };
  }

  const toleranceM = options.snapToleranceM ?? DEFAULT_SNAP_TOLERANCE_M;
  const allowFreeEnds = options.allowFreeEnds ?? false;
  const doc = bus.getWorkingDraft();
  const defaultMaterialId =
    doc.graph.materials.find((m) => m.kind === "concrete")?.id ?? "mat-c25";

  const existingBeams: BeamEntityV2[] = [...doc.graph.beams];
  const orderedBeams: BeamEntityV2[] = [];
  const primaryVVIds: string[] = [];
  const secondaryVBIds: string[] = [];
  const freeEndIds: string[] = [];

  const remaining: BeamPlacementCandidate[] = [];

  // Faz 1: İki ucu da düşey taşıyıcıya (kolon/perde) oturan V-V birincil kirişler
  for (const cand of candidates) {
    const startVert = findVerticalSupportAtPoint(
      cand.start,
      cand.floorId,
      doc.graph.columns,
      doc.graph.shearWalls,
      toleranceM,
    );
    const endVert = findVerticalSupportAtPoint(
      cand.end,
      cand.floorId,
      doc.graph.columns,
      doc.graph.shearWalls,
      toleranceM,
    );

    if (startVert && endVert) {
      const role: BeamEntityV2["role"] =
        cand.isCoupling && startVert.kind === "wall" && endVert.kind === "wall"
          ? "coupling"
          : "primary";
      const beam = buildBeamEntity(cand, defaultMaterialId, role, startVert, endVert);
      orderedBeams.push(beam);
      existingBeams.push(beam);
      primaryVVIds.push(beam.id);
    } else {
      remaining.push(cand);
    }
  }

  // Faz 2: En az bir ucu kirişe oturan V-B saplama kirişler (zincirli saplamalar için iteratif)
  let pending = remaining;
  while (pending.length > 0) {
    const nextPending: BeamPlacementCandidate[] = [];
    let progress = false;

    for (const cand of pending) {
      const startVert = findVerticalSupportAtPoint(
        cand.start,
        cand.floorId,
        doc.graph.columns,
        doc.graph.shearWalls,
        toleranceM,
      );
      const endVert = findVerticalSupportAtPoint(
        cand.end,
        cand.floorId,
        doc.graph.columns,
        doc.graph.shearWalls,
        toleranceM,
      );
      const startConn =
        startVert ??
        findBeamSupportAtPoint(cand.start, cand.floorId, existingBeams, cand.id, toleranceM);
      const endConn =
        endVert ??
        findBeamSupportAtPoint(cand.end, cand.floorId, existingBeams, cand.id, toleranceM);

      if (startConn && endConn) {
        const beam = buildBeamEntity(cand, defaultMaterialId, "secondary", startConn, endConn);
        orderedBeams.push(beam);
        existingBeams.push(beam);
        secondaryVBIds.push(beam.id);
        progress = true;
      } else {
        nextPending.push(cand);
      }
    }

    pending = nextPending;
    if (!progress) {
      break;
    }
  }

  // Çözümsüz (boşta uçlu) adaylar
  if (pending.length > 0) {
    if (!allowFreeEnds) {
      const names = pending.map((c) => c.name).join(", ");
      throw new Error(
        `Mesnetlenmemiş kiriş ucu tespit edildi (taşıyıcı kolon, perde veya birincil kiriş bulunamadı): ${names}.`,
      );
    }
    for (const cand of pending) {
      const startConn =
        findVerticalSupportAtPoint(cand.start, cand.floorId, doc.graph.columns, doc.graph.shearWalls, toleranceM) ??
        findBeamSupportAtPoint(cand.start, cand.floorId, existingBeams, cand.id, toleranceM);
      const endConn =
        findVerticalSupportAtPoint(cand.end, cand.floorId, doc.graph.columns, doc.graph.shearWalls, toleranceM) ??
        findBeamSupportAtPoint(cand.end, cand.floorId, existingBeams, cand.id, toleranceM);
      const beam = buildBeamEntity(cand, defaultMaterialId, "secondary", startConn, endConn);
      orderedBeams.push(beam);
      existingBeams.push(beam);
      freeEndIds.push(beam.id);
    }
  }

  const commands: DocumentCommandV2[] = orderedBeams.map((entity) => ({
    type: "UpsertEntity",
    entity,
  }));

  bus.applyCommand({
    type: "BatchCommands",
    label: options.batchLabel ?? "Çerçeve kiriş yerleşimi (V-V → V-B)",
    commands,
  });

  return {
    orderedBeams,
    primaryVVIds,
    secondaryVBIds,
    freeEndIds,
  };
}

// ---------------------------------------------------------------------------
// 2. Kolon Yerleşimi & Sabit Dünya Yüzü ile Boyutlandırma
// ---------------------------------------------------------------------------

/**
 * Dairesel kolon kesitini belirtilen nokta sayısıyla (varsayılan 25, ideCAD 11.28)
 * yerel eksen poligonuna örnekler.
 */
export function generateCircleColumnPolygonM(
  diameterM: number,
  pointCount: number = DEFAULT_CIRCLE_COLUMN_POINT_COUNT,
): Point2D[] {
  if (!Number.isFinite(diameterM) || diameterM <= 0) {
    throw new Error(`Dairesel kolon çapı pozitif olmalıdır: ${diameterM}.`);
  }
  const safeCount = Math.trunc(pointCount);
  if (!Number.isFinite(safeCount) || safeCount < 8) {
    throw new Error(`Dairesel kolon nokta sayısı en az 8 olmalıdır: ${pointCount}.`);
  }
  const r = diameterM / 2;
  const pts: Point2D[] = [];
  for (let i = 0; i < safeCount; i++) {
    const theta = (2 * Math.PI * i) / safeCount;
    pts.push({
      x: normalizeZero(r * Math.cos(theta)),
      y: normalizeZero(r * Math.sin(theta)),
    });
  }
  return pts;
}

function computePolygonAreaAndBounds(points: readonly Point2D[]): {
  area: number;
  widthM: number;
  heightM: number;
} {
  if (points.length < 3) {
    throw new Error("Poligon kolon en az 3 köşe noktasına sahip olmalıdır.");
  }
  let twiceArea = 0;
  let minX = Number.POSITIVE_INFINITY;
  let maxX = Number.NEGATIVE_INFINITY;
  let minY = Number.POSITIVE_INFINITY;
  let maxY = Number.NEGATIVE_INFINITY;

  for (let i = 0; i < points.length; i++) {
    const cur = points[i]!;
    const next = points[(i + 1) % points.length]!;
    twiceArea += cur.x * next.y - next.x * cur.y;
    if (cur.x < minX) minX = cur.x;
    if (cur.x > maxX) maxX = cur.x;
    if (cur.y < minY) minY = cur.y;
    if (cur.y > maxY) maxY = cur.y;
  }

  const area = Math.abs(twiceArea) / 2;
  if (!Number.isFinite(area) || area < 1e-6) {
    throw new Error("Poligon kolon alanı sıfır veya dejenere olamaz.");
  }

  return {
    area,
    widthM: maxX - minX,
    heightM: maxY - minY,
  };
}

function solveColumnEccentricityForFaces(
  position: Point2D,
  bM: number,
  hM: number,
  initialEccXM: number,
  initialEccYM: number,
  faces: ColumnEntityV2["worldLockedFaces"],
): { eccentricityXM: number; eccentricityYM: number } {
  if (!faces || (!faces.alongB && !faces.alongH)) {
    return {
      eccentricityXM: normalizeZero(initialEccXM),
      eccentricityYM: normalizeZero(initialEccYM),
    };
  }

  let cx = position.x + initialEccXM;
  let cy = position.y + initialEccYM;

  if (faces.alongB && faces.alongH) {
    const nb = normalizeVector2D(faces.alongB.normalWorld, "Kolon sabit B yüzü");
    const nh = normalizeVector2D(faces.alongH.normalWorld, "Kolon sabit H yüzü");
    const rhsB = faces.alongB.offsetFromOriginM - bM / 2;
    const rhsH = faces.alongH.offsetFromOriginM - hM / 2;
    const det = nb.x * nh.y - nb.y * nh.x;
    if (Math.abs(det) < 1e-9) {
      throw new Error("Kolon sabit yüz normalleri doğrusal bağımsız olmalıdır.");
    }
    cx = (rhsB * nh.y - nb.y * rhsH) / det;
    cy = (nb.x * rhsH - rhsB * nh.x) / det;
  } else if (faces.alongB) {
    const nb = normalizeVector2D(faces.alongB.normalWorld, "Kolon sabit B yüzü");
    const curProj = cx * nb.x + cy * nb.y;
    const delta = faces.alongB.offsetFromOriginM - bM / 2 - curProj;
    cx += delta * nb.x;
    cy += delta * nb.y;
  } else if (faces.alongH) {
    const nh = normalizeVector2D(faces.alongH.normalWorld, "Kolon sabit H yüzü");
    const curProj = cx * nh.x + cy * nh.y;
    const delta = faces.alongH.offsetFromOriginM - hM / 2 - curProj;
    cx += delta * nh.x;
    cy += delta * nh.y;
  }

  return {
    eccentricityXM: normalizeZero(cx - position.x),
    eccentricityYM: normalizeZero(cy - position.y),
  };
}

export interface ColumnLockedFaceDriftReport {
  readonly alongBDriftMm: number;
  readonly alongHDriftMm: number;
  readonly maxDriftMm: number;
}

/**
 * Kolonun kilitli dünya yüzlerindeki (`worldLockedFaces`) sapmayı milimetre cinsinden ölçer.
 * Beklenen değişmez: `0.0000 mm` (`<= 1e-9 mm`).
 */
export function measureColumnLockedFaceDriftMm(column: ColumnEntityV2): ColumnLockedFaceDriftReport {
  const faces = column.worldLockedFaces;
  if (!faces) {
    return { alongBDriftMm: 0, alongHDriftMm: 0, maxDriftMm: 0 };
  }

  const cx = column.position.x + column.eccentricityXM;
  const cy = column.position.y + column.eccentricityYM;
  let alongBDriftMm = 0;
  let alongHDriftMm = 0;

  if (faces.alongB) {
    const nb = normalizeVector2D(faces.alongB.normalWorld, "Kolon sabit B yüzü");
    const actualOffset = cx * nb.x + cy * nb.y + column.bM / 2;
    alongBDriftMm = Math.abs(actualOffset - faces.alongB.offsetFromOriginM) * 1000;
  }
  if (faces.alongH) {
    const nh = normalizeVector2D(faces.alongH.normalWorld, "Kolon sabit H yüzü");
    const actualOffset = cx * nh.x + cy * nh.y + column.hM / 2;
    alongHDriftMm = Math.abs(actualOffset - faces.alongH.offsetFromOriginM) * 1000;
  }

  return {
    alongBDriftMm,
    alongHDriftMm,
    maxDriftMm: Math.max(alongBDriftMm, alongHDriftMm),
  };
}

export interface PlaceColumnInput {
  readonly id: string;
  readonly name: string;
  readonly floorId: string;
  readonly materialId?: string;
  readonly layer?: string;
  readonly sectionKind: "rect" | "circle" | "polygon";
  readonly position: Point2D;
  readonly bM?: number;
  readonly hM?: number;
  readonly diameterM?: number;
  readonly circlePointCount?: number;
  readonly polygonPointsM?: readonly Point2D[];
  readonly rotationRad?: number;
  readonly anchorMode?: ColumnEntityV2["anchorMode"];
  readonly eccentricityXM?: number;
  readonly eccentricityYM?: number;
  readonly worldLockedFaces?: ColumnEntityV2["worldLockedFaces"];
  readonly baseOffsetM?: number;
  readonly topOffsetM?: number;
  readonly heightOverrideM?: number | null;
  readonly leanXM?: number;
  readonly leanYM?: number;
  readonly dwgProvenance?: DwgProvenanceV2 | null;
}

export interface ColumnPlacementResult {
  readonly column: ColumnEntityV2;
  readonly maxFaceDriftMm: number;
}

export interface ResizeColumnWithLockedFaceInput {
  readonly entityId: string;
  readonly nextBM?: number;
  readonly nextHM?: number;
  readonly nextDiameterM?: number;
  readonly nextCirclePointCount?: number;
}

/**
 * Dikdörtgen, dairesel (25 nokta) veya poligon kolon yerleştirir (veya mevcut ID için
 * sabit yüzü koruyarak boyutlandırır). `worldLockedFaces` tanımlıysa 0.0000 mm yüz kayması sağlar.
 */
export function placeOrResizeColumnWithLockedFace(
  bus: CommandBus,
  input: PlaceColumnInput,
): ColumnPlacementResult {
  const doc = bus.getWorkingDraft();
  const existing = doc.graph.columns.find((c) => c.id === input.id);
  if (existing && existing.sectionKind === input.sectionKind) {
    return resizeColumnWithLockedFace(bus, {
      entityId: input.id,
      ...(input.bM !== undefined ? { nextBM: input.bM } : {}),
      ...(input.hM !== undefined ? { nextHM: input.hM } : {}),
      ...(input.diameterM !== undefined ? { nextDiameterM: input.diameterM } : {}),
      ...(input.circlePointCount !== undefined
        ? { nextCirclePointCount: input.circlePointCount }
        : {}),
    });
  }

  const defaultMaterialId =
    doc.graph.materials.find((m) => m.kind === "concrete")?.id ?? "mat-c25";

  let bM: number;
  let hM: number;
  let diameterM: number | undefined;
  let polygonPointsM: Point2D[] | undefined;

  if (input.sectionKind === "rect") {
    bM = input.bM ?? 0.3;
    hM = input.hM ?? 0.6;
    if (!Number.isFinite(bM) || bM <= 0 || !Number.isFinite(hM) || hM <= 0) {
      throw new Error(`Dikdörtgen kolon kesit boyutları pozitif olmalıdır (${input.name}).`);
    }
  } else if (input.sectionKind === "circle") {
    diameterM = input.diameterM ?? input.bM ?? 0.5;
    const count = input.circlePointCount ?? DEFAULT_CIRCLE_COLUMN_POINT_COUNT;
    polygonPointsM = generateCircleColumnPolygonM(diameterM, count);
    bM = diameterM;
    hM = diameterM;
  } else {
    const pts = input.polygonPointsM ?? [];
    const bounds = computePolygonAreaAndBounds(pts);
    polygonPointsM = pts.map((p) => ({ x: p.x, y: p.y }));
    bM = bounds.widthM;
    hM = bounds.heightM;
  }

  const normalizedFaces: ColumnEntityV2["worldLockedFaces"] = input.worldLockedFaces
    ? {
        alongB: input.worldLockedFaces.alongB
          ? {
              normalWorld: normalizeVector2D(
                input.worldLockedFaces.alongB.normalWorld,
                "Kolon sabit B yüzü",
              ),
              offsetFromOriginM: input.worldLockedFaces.alongB.offsetFromOriginM,
            }
          : null,
        alongH: input.worldLockedFaces.alongH
          ? {
              normalWorld: normalizeVector2D(
                input.worldLockedFaces.alongH.normalWorld,
                "Kolon sabit H yüzü",
              ),
              offsetFromOriginM: input.worldLockedFaces.alongH.offsetFromOriginM,
            }
          : null,
      }
    : null;

  const solvedEcc = solveColumnEccentricityForFaces(
    input.position,
    bM,
    hM,
    input.eccentricityXM ?? 0,
    input.eccentricityYM ?? 0,
    normalizedFaces,
  );

  const column: ColumnEntityV2 = {
    id: input.id,
    nativeId: null,
    kind: "column",
    name: input.name,
    floorId: input.floorId,
    materialId: input.materialId ?? defaultMaterialId,
    layer: input.layer ?? "Kolon",
    sectionKind: input.sectionKind,
    position: { ...input.position },
    bM,
    hM,
    ...(diameterM !== undefined ? { diameterM } : {}),
    ...(polygonPointsM !== undefined ? { polygonPointsM } : {}),
    rotationRad: input.rotationRad ?? 0,
    anchorMode:
      input.anchorMode ??
      (normalizedFaces?.alongB && normalizedFaces?.alongH
        ? "corner"
        : normalizedFaces?.alongB || normalizedFaces?.alongH
          ? "edge"
          : "center"),
    eccentricityXM: solvedEcc.eccentricityXM,
    eccentricityYM: solvedEcc.eccentricityYM,
    worldLockedFaces: normalizedFaces,
    baseOffsetM: input.baseOffsetM ?? 0,
    topOffsetM: input.topOffsetM ?? 0,
    heightOverrideM: input.heightOverrideM ?? null,
    leanXM: input.leanXM ?? 0,
    leanYM: input.leanYM ?? 0,
    support: {
      restrained: [true, true, true, true, true, true],
      stiffness: null,
    },
    rebarLockDS: { mode: "auto" },
    dwgProvenance: input.dwgProvenance ?? null,
  };

  bus.applyCommand({ type: "UpsertEntity", entity: column });
  const committed = bus.getDocument().graph.columns.find((c) => c.id === column.id)!;
  const drift = measureColumnLockedFaceDriftMm(committed);

  return {
    column: committed,
    maxFaceDriftMm: drift.maxDriftMm,
  };
}

/**
 * Mevcut kolonu sabit dünya yüzlerini (`worldLockedFaces`) 0.0000 mm sapmayla koruyarak
 * büyütür veya küçültür. Dairesel kolonda 25-noktalı kesit poligonunu da günceller.
 */
export function resizeColumnWithLockedFace(
  bus: CommandBus,
  input: ResizeColumnWithLockedFaceInput,
): ColumnPlacementResult {
  const existing = bus.getDocument().graph.columns.find((c) => c.id === input.entityId);
  if (!existing) {
    throw new Error(`Boyutlandırılacak kolon bulunamadı: ${input.entityId}.`);
  }

  if (existing.sectionKind === "circle") {
    const nextDia = input.nextDiameterM ?? input.nextBM ?? existing.diameterM ?? existing.bM;
    const count =
      input.nextCirclePointCount ??
      existing.polygonPointsM?.length ??
      DEFAULT_CIRCLE_COLUMN_POINT_COUNT;
    const nextPoly = generateCircleColumnPolygonM(nextDia, count);

    bus.applyCommand({
      type: "BatchCommands",
      label: `Daire kolon boyutlandırma (${existing.name})`,
      commands: [
        {
          type: "ResizeWithLockedFace",
          targetKind: "column",
          entityId: existing.id,
          nextBM: nextDia,
          nextHM: nextDia,
        },
        {
          type: "ApplyMixedPatch",
          targetKind: "column",
          targetIds: [existing.id],
          patch: { diameterM: nextDia, polygonPointsM: nextPoly },
        },
      ],
    });
  } else {
    bus.applyCommand({
      type: "ResizeWithLockedFace",
      targetKind: "column",
      entityId: existing.id,
      ...(input.nextBM !== undefined ? { nextBM: input.nextBM } : {}),
      ...(input.nextHM !== undefined ? { nextHM: input.nextHM } : {}),
    });
  }

  const updated = bus.getDocument().graph.columns.find((c) => c.id === existing.id)!;
  const drift = measureColumnLockedFaceDriftMm(updated);
  return {
    column: updated,
    maxFaceDriftMm: drift.maxDriftMm,
  };
}

// ---------------------------------------------------------------------------
// 3. Perde Yerleşimi: PG Grubu, TBDY 2018 Oran/Kısa Başlık, Subasman, 4431 Yükü
// ---------------------------------------------------------------------------

export interface ShearWallTbdyCheck {
  readonly lengthM: number;
  readonly thicknessM: number;
  readonly aspectRatio: number;
  readonly meetsWallRatio6: boolean;
  readonly requiredEndZoneLengthM: number;
  readonly criticalEndZoneLengthM: number;
  readonly isShortHeadCompliant: boolean;
  readonly subasmanExempt: boolean;
}

export interface PlaceShearWallInput {
  readonly id: string;
  readonly name: string;
  readonly floorId: string;
  readonly materialId?: string;
  readonly layer?: string;
  readonly start: Point2D;
  readonly end: Point2D;
  readonly thicknessM: number;
  readonly heightOverrideM?: number | null;
  readonly baseOffsetM?: number;
  readonly topOffsetM?: number;
  readonly align?: MemberAlignV2;
  readonly eccentricityM?: number;
  readonly worldLockedFace?: WorldLockedFaceV2 | null;
  readonly groupCoreId?: string | null;
  readonly isShortHeadWall?: boolean;
  readonly isSubasman?: boolean;
  readonly isBasementPerimeter?: boolean;
  readonly soilWaterLoad4431?: SoilWaterLoad4431V2 | null;
  readonly soilWaterLoadCauseId?: string;
  readonly dwgProvenance?: DwgProvenanceV2 | null;
}

export interface PlaceShearWallResult {
  readonly wall: ShearWallEntityV2;
  readonly tbdyCheck: ShearWallTbdyCheck;
  readonly groupMemberIds: readonly string[];
  readonly soilLoadEntity: LoadEntityV2 | null;
}

function computeSoilWaterBottomPressureKnM2(
  soil: SoilWaterLoad4431V2,
  wallBaseElevationM: number,
): number {
  const topElev = soil.globalTopElevationM;
  const totalDepth = Math.max(0, topElev - wallBaseElevationM);
  const k0 = soil.earthPressureCoeffK0.state === "known" ? soil.earthPressureCoeffK0.value : 0.5;
  const gammaDry =
    soil.drySoilUnitWeightKnM3.state === "known" ? soil.drySoilUnitWeightKnM3.value : 18;
  const gammaSat =
    soil.saturatedSoilUnitWeightKnM3.state === "known"
      ? soil.saturatedSoilUnitWeightKnM3.value
      : 20;
  const surcharge = soil.surchargeKnM2.state === "known" ? soil.surchargeKnM2.value : 0;

  let submergedDepth = 0;
  if (soil.waterTableElevationM.state === "known") {
    const waterTop = Math.min(topElev, soil.waterTableElevationM.value);
    submergedDepth = Math.max(0, waterTop - wallBaseElevationM);
  }
  const dryDepth = Math.max(0, totalDepth - submergedDepth);
  const effectiveGammaSub = Math.max(0, gammaSat - WATER_UNIT_WEIGHT_KN_M3);
  const earthPressure = k0 * (gammaDry * dryDepth + effectiveGammaSub * submergedDepth + surcharge);
  const waterPressure = WATER_UNIT_WEIGHT_KN_M3 * submergedDepth;
  return Number((earthPressure + waterPressure).toFixed(4));
}

/**
 * Perde yerleştirir; `PG` perde grubuna bağlar, TBDY 2018 `lw/bw >= 6` ve başlık bölgesi
 * (`max(lw/6, 2×bw)`) kontrolünü hesaplar, subasman/bodrum bayrağını işler ve tanımlıysa
 * tekil `causeId` anahtarlı `4431` toprak-su basıncı yükünü atomik olarak ekler.
 */
export function placeShearWallWithDetails(
  bus: CommandBus,
  input: PlaceShearWallInput,
): PlaceShearWallResult {
  const { length: lw } = getLinearLocalLeftNormal(input.start, input.end);
  const bw = input.thicknessM;
  if (!Number.isFinite(bw) || bw <= 0) {
    throw new Error(`Perde kalınlığı pozitif olmalıdır (${input.name}).`);
  }

  const doc = bus.getWorkingDraft();
  const defaultMaterialId =
    doc.graph.materials.find((m) => m.kind === "concrete")?.id ?? "mat-c25";
  const floor = doc.graph.floors.find((f) => f.id === input.floorId);

  const align: MemberAlignV2 = input.align ?? "center";
  const solvedFace = resolveLinearAlignAndLockedFace(
    input.start,
    input.end,
    bw,
    align,
    input.worldLockedFace,
    input.eccentricityM,
  );

  const normalizedGroupId =
    input.groupCoreId && input.groupCoreId.trim() ? input.groupCoreId.trim() : null;
  const isShortHeadWall = input.isShortHeadWall ?? false;
  const isSubasman = input.isSubasman ?? false;
  const isBasementPerimeter = input.isBasementPerimeter ?? false;

  const wall: ShearWallEntityV2 = {
    id: input.id,
    nativeId: null,
    kind: "shearWall",
    name: input.name,
    floorId: input.floorId,
    materialId: input.materialId ?? defaultMaterialId,
    layer: input.layer ?? "Perde",
    start: { ...input.start },
    end: { ...input.end },
    thicknessM: bw,
    heightOverrideM: input.heightOverrideM ?? null,
    baseOffsetM: input.baseOffsetM ?? 0,
    topOffsetM: input.topOffsetM ?? 0,
    align,
    eccentricityM: solvedFace.eccentricityM,
    worldLockedFace: solvedFace.worldLockedFace,
    groupCoreId: normalizedGroupId,
    isShortHeadWall,
    isSubasman,
    isBasementPerimeter,
    soilWaterLoad4431: input.soilWaterLoad4431 ? structuredClone(input.soilWaterLoad4431) : null,
    rebarLockDS: { mode: "auto" },
    dwgProvenance: input.dwgProvenance ?? null,
  };

  const commands: DocumentCommandV2[] = [{ type: "UpsertEntity", entity: wall }];
  let soilLoadEntity: LoadEntityV2 | null = null;

  if (input.soilWaterLoad4431) {
    const wallBaseElevM = (floor?.elevationM ?? 0) + wall.baseOffsetM;
    const basePressureKnM2 = computeSoilWaterBottomPressureKnM2(
      input.soilWaterLoad4431,
      wallBaseElevM,
    );
    const causeId = input.soilWaterLoadCauseId?.trim() || `soilWater4431:${wall.id}`;

    soilLoadEntity = {
      id: `load-4431-${wall.id}`,
      kind: "load",
      name: `${wall.name} Toprak/Su Yükü (4431)`,
      floorId: wall.floorId,
      route: "4431",
      causeId,
      loadCase: "H",
      targetEntityId: wall.id,
      magnitudeSI: knownFact(basePressureKnM2, "computed", "accepted", [`4431:${wall.id}`]),
      unitSI: "kN/m²",
      lineSegmentM: { start: { ...wall.start }, end: { ...wall.end } },
      elevationTopM: input.soilWaterLoad4431.globalTopElevationM,
    };
    commands.push({ type: "UpsertEntity", entity: soilLoadEntity });
  }

  if (commands.length === 1) {
    bus.applyCommand(commands[0]!);
  } else {
    bus.applyCommand({
      type: "BatchCommands",
      label: `Perde ve 4431 toprak/su yükü (${wall.name})`,
      commands,
    });
  }

  const afterDoc = bus.getDocument();
  const groupMemberIds = normalizedGroupId
    ? afterDoc.graph.shearWalls
        .filter((w) => w.groupCoreId === normalizedGroupId && w.floorId === wall.floorId)
        .map((w) => w.id)
    : [];

  const aspectRatio = Number((lw / bw).toFixed(6));
  const meetsWallRatio6 = aspectRatio >= 6 - 1e-9;
  const requiredEndZoneLengthM = Math.max(lw / 6, 2 * bw);
  const criticalEndZoneLengthM = Math.max(lw / 5, 2 * bw);

  return {
    wall: afterDoc.graph.shearWalls.find((w) => w.id === wall.id)!,
    tbdyCheck: {
      lengthM: lw,
      thicknessM: bw,
      aspectRatio,
      meetsWallRatio6,
      requiredEndZoneLengthM,
      criticalEndZoneLengthM,
      isShortHeadCompliant: isShortHeadWall && (normalizedGroupId !== null || aspectRatio >= 2),
      subasmanExempt: isSubasman,
    },
    groupMemberIds,
    soilLoadEntity,
  };
}

// ---------------------------------------------------------------------------
// 4. Perde Boşluğu Yerleşimi (v===0 bottomNotch_v0 vs v>0 interiorHole_vPos, N4)
// ---------------------------------------------------------------------------

export interface PlaceWallOpeningInput {
  readonly id: string;
  readonly name: string;
  readonly hostWallId: string;
  readonly uOffsetM: number;
  readonly vBottomM: number;
  readonly widthM: number;
  readonly heightM: number;
  readonly openingRebar?: Partial<OpeningRebarSpecV2>;
  readonly minClearanceM?: number;
  readonly dwgProvenance?: DwgProvenanceV2 | null;
}

function rectsOverlapWithClearance(
  a: { u0: number; u1: number; v0: number; v1: number },
  b: { u0: number; u1: number; v0: number; v1: number },
  clearanceM: number,
): boolean {
  const eps = 1e-9;
  const uSeparated = a.u1 + clearanceM <= b.u0 + eps || b.u1 + clearanceM <= a.u0 + eps;
  const vSeparated = a.v1 + clearanceM <= b.v0 + eps || b.v1 + clearanceM <= a.v0 + eps;
  return !uSeparated && !vSeparated;
}

/**
 * Perde sınırları içinde boşluk oluşturur:
 * - `vBottomM === 0` => kapı alt çentiği (`bottomNotch_v0` / `boundaryNotch`)
 * - `vBottomM > 0`   => pencere iç halkası (`interiorHole_vPos` / `interiorLoop`)
 * Perde dışına taşmayı veya aynı perdedeki mevcut bir boşlukla çakışmayı (`N4`) reddeder.
 */
export function placeWallOpening(
  bus: CommandBus,
  input: PlaceWallOpeningInput,
): ShearWallOpeningEntityV2 {
  const doc = bus.getWorkingDraft();
  const hostWall = doc.graph.shearWalls.find((w) => w.id === input.hostWallId);
  if (!hostWall) {
    throw new Error(`Perde boşluğu için sahip perde bulunamadı: ${input.hostWallId}.`);
  }

  const { length: wallLengthM } = getLinearLocalLeftNormal(hostWall.start, hostWall.end);
  const floor = doc.graph.floors.find((f) => f.id === hostWall.floorId);
  const wallHeightM = hostWall.heightOverrideM ?? floor?.heightM ?? 3.0;

  if (!Number.isFinite(input.uOffsetM) || input.uOffsetM < 0) {
    throw new Error(`Perde boşluğu yatay mesafesi (u) negatif olamaz (${input.name}).`);
  }
  if (!Number.isFinite(input.vBottomM) || input.vBottomM < 0) {
    throw new Error(`Perde boşluğu alt kotu (v) negatif olamaz (${input.name}).`);
  }
  if (!Number.isFinite(input.widthM) || input.widthM <= 0 || !Number.isFinite(input.heightM) || input.heightM <= 0) {
    throw new Error(`Perde boşluğu genişlik ve yüksekliği pozitif olmalıdır (${input.name}).`);
  }

  if (input.uOffsetM + input.widthM > wallLengthM + 1e-9) {
    throw new Error(
      `Perde boşluğu (${input.name}) perde yatay sınırlarını aşıyor: u+w = ${(input.uOffsetM + input.widthM).toFixed(3)} m > lw = ${wallLengthM.toFixed(3)} m.`,
    );
  }
  if (input.vBottomM + input.heightM > wallHeightM + 1e-9) {
    throw new Error(
      `Perde boşluğu (${input.name}) perde düşey yüksekliğini aşıyor: v+h = ${(input.vBottomM + input.heightM).toFixed(3)} m > H = ${wallHeightM.toFixed(3)} m.`,
    );
  }

  const clearanceM = input.minClearanceM ?? 0;
  const candidateRect = {
    u0: input.uOffsetM,
    u1: input.uOffsetM + input.widthM,
    v0: input.vBottomM,
    v1: input.vBottomM + input.heightM,
  };

  for (const existing of doc.graph.openings) {
    if (existing.ownerKind !== "shearWall" || existing.hostId !== hostWall.id || existing.id === input.id) {
      continue;
    }
    const existingRect = {
      u0: existing.uOffsetM,
      u1: existing.uOffsetM + existing.widthM,
      v0: existing.vBottomM,
      v1: existing.vBottomM + existing.heightM,
    };
    if (rectsOverlapWithClearance(candidateRect, existingRect, clearanceM)) {
      throw new Error(
        `Perde boşluğu çakışması (N4): "${input.name}" boşluğu aynı perdedeki "${existing.name}" boşluğu ile çakışıyor.`,
      );
    }
  }

  const opening = createShearWallOpeningV2({
    id: input.id,
    name: input.name,
    floorId: hostWall.floorId,
    hostId: hostWall.id,
    uOffsetM: input.uOffsetM,
    vBottomM: input.vBottomM,
    widthM: input.widthM,
    heightM: input.heightM,
    ...(input.openingRebar !== undefined ? { openingRebar: input.openingRebar } : {}),
    ...(input.dwgProvenance !== undefined ? { dwgProvenance: input.dwgProvenance } : {}),
  });

  bus.applyCommand({ type: "UpsertEntity", entity: opening });
  return opening;
}
