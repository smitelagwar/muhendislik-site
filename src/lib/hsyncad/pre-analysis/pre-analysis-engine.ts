import {
  EXACT_TF_TO_KN,
  canonicalJson,
  computeDocumentHashes,
  type BandBeamEntityV2,
  type BeamEntityV2,
  type ColumnEntityV2,
  type ContinuousFoundationV2,
  type FloorV2,
  type HsyncadDocumentV2,
  type IsolatedFoundationV2,
  type Point2D,
  type RaftFoundationV2,
  type ShearWallEntityV2,
  type ShearWallOpeningEntityV2,
  type SlabEntityV2,
  type StairEntityV2,
  type TieBeamFoundationV2,
} from "../document-v2";
import { sha256BytesHex } from "../authoring/backbone-loader";
import {
  buildDeterministicSolveRequest,
  type DeterministicSolveRequestV1,
} from "../qa-and-takeoff/solve-request-builder";
import { computeSiteCoefficients, type TbdySoilClass } from "../tbdy-wizard";

/**
 * Faz 6 Hızlı 3B Ön Analiz Motoru (`pre-analysis-engine.ts`, ADR-055).
 *
 * - Saf izomorfik TypeScript (Node + Tarayıcı, `0 any`).
 * - `buildDeterministicSolveRequest(doc)` üzerinden çalışır:
 *   - `BAND` (`Δ=0`) rijitlik matrisinden kesin hariç tutulur.
 *   - Perde boşlukları `bottomNotch_v0` (kapı) ve `interiorHole_vPos` (pencere) olarak ayrıştırılır.
 *   - Katman-3 (`Ss, S1, soilClass, Fs, F1, R, D, BKS, ko, qt`) değerlerini kullanır.
 * - `< 50 ms` sürede kat ağırlığı, kütle/rijitlik merkezi, `ηbi` burulma düzensizliği,
 *   Rayleigh hakim periyotları (`Tx, Ty`), TBDY 2018 `Sae(T)/Ra(T)/Vt`, göreli kat ötelemesi ve
 *   eleman bazlı `ADR-055` (`YETERLI` / `UYARI` / `YETERSIZ`) 3B görselleştirme haritası üretir.
 */

export const FAST_3D_PRE_ANALYSIS_DISCLAIMER_TR =
  "Hızlı Ön Analiz — Resmi yönetmelik hesabı ve donatı tasarımı gerçek ideCAD F9 ile doğrulanmalıdır." as const;

export type ElementPreAnalysisStatus = "YETERLI" | "UYARI" | "YETERSIZ";

export const PRE_ANALYSIS_STATUS_COLORS_ADR055: Readonly<Record<ElementPreAnalysisStatus, string>> =
  {
    YETERLI: "#16a34a",
    UYARI: "#d97706",
    YETERSIZ: "#dc2626",
  };

export type PreAnalysisElementCategory =
  | "column"
  | "shearWall"
  | "beam"
  | "slab"
  | "raft"
  | "continuousFoundation"
  | "isolatedFoundation"
  | "tieBeam"
  | "stair"
  | "bandBeam";

export interface Fast3DPreAnalysisOptions {
  /** Uyarı eşiği (varsayılan: 0.85; `ratio > warningThreshold && ratio <= 1.0 -> UYARI`) */
  readonly warningThreshold?: number;
  /** Yetersizlik eşiği (varsayılan: 1.00; `ratio > failureThreshold -> YETERSIZ`) */
  readonly failureThreshold?: number;
  /** Göreli kat ötelemesi sınır oranı (`Δi / hi`, varsayılan TBDY 2018 gevrek derzsiz: 0.008) */
  readonly maxDriftRatioLimit?: number;
  /** TBDY 2018 A1 burulma düzensizliği uyarı eşiği (`ηbi`, varsayılan: 1.20) */
  readonly torsionEtaBiLimit?: number;
}

export interface FloorPreAnalysisSummary {
  readonly floorId: string;
  readonly floorName: string;
  readonly index: number;
  readonly elevationM: number;
  readonly heightM: number;
  readonly weightKn: number;
  readonly massTon: number;
  readonly massCenterM: Point2D;
  readonly stiffnessCenterM: Point2D;
  readonly lateralStiffnessXKnPerM: number;
  readonly lateralStiffnessYKnPerM: number;
  readonly torsionalStiffnessKnMPerRad: number;
  readonly eccentricityXM: number;
  readonly eccentricityYM: number;
  readonly etaBiX: number;
  readonly etaBiY: number;
  readonly etaBiMax: number;
  readonly torsionalIrregularityWarning: boolean;
  readonly storyForceXKn: number;
  readonly storyForceYKn: number;
  readonly storyShearXKn: number;
  readonly storyShearYKn: number;
  readonly driftXMm: number;
  readonly driftYMm: number;
  readonly driftRatioX: number;
  readonly driftRatioY: number;
  readonly driftLimitRatio: number;
  readonly driftExceeded: boolean;
}

export interface PreAnalysisSeismicSummary {
  readonly ss: number;
  readonly s1: number;
  readonly soilClass: TbdySoilClass;
  readonly fs: number;
  readonly f1: number;
  readonly sds: number;
  readonly sd1: number;
  readonly taSec: number;
  readonly tbSec: number;
  readonly tlSec: number;
  readonly bks: 1 | 2 | 3;
  readonly importanceI: number;
  readonly liveLoadParticipationN: number;
  readonly rCoefficientX: number;
  readonly rCoefficientY: number;
  readonly dCoefficientX: number;
  readonly dCoefficientY: number;
  readonly periodTxSec: number;
  readonly periodTySec: number;
  readonly saeTx: number;
  readonly saeTy: number;
  readonly raTx: number;
  readonly raTy: number;
  readonly totalWeightKn: number;
  readonly minBaseShearKn: number;
  readonly baseShearXKn: number;
  readonly baseShearYKn: number;
  readonly missingLayer3Fields: readonly string[];
}

export interface ElementPreAnalysisResult {
  readonly elementId: string;
  readonly name: string;
  readonly floorId: string;
  readonly floorName: string;
  readonly category: PreAnalysisElementCategory;
  readonly utilizationRatio: number;
  readonly status: ElementPreAnalysisStatus;
  readonly colorHex: string;
  readonly governingCheckTr: string;
  readonly reasonTr: string;
  readonly metrics: Readonly<Record<string, number>>;
}

export interface StatusMap3DEntry {
  readonly elementId: string;
  readonly status: ElementPreAnalysisStatus;
  readonly colorHex: string;
  readonly utilizationRatio: number;
  readonly labelTr: string;
}

export interface ShearWallOpeningPreAnalysisInfo {
  readonly wallId: string;
  readonly bottomNotchV0Count: number;
  readonly interiorHoleVPosCount: number;
  readonly stiffnessReductionFactor: number;
}

export interface Fast3DPreAnalysisReport {
  readonly documentId: string;
  readonly documentName: string;
  readonly revision: number;
  readonly physicsHash: string;
  readonly solveHash: string;
  readonly preAnalysisHash: string;
  readonly disclaimerTr: typeof FAST_3D_PRE_ANALYSIS_DISCLAIMER_TR;
  readonly solveBlocked: boolean;
  readonly solveBlockingReasons: readonly string[];
  readonly constructiveBandCount: number;
  readonly shearWallOpenings: readonly ShearWallOpeningPreAnalysisInfo[];
  readonly seismic: PreAnalysisSeismicSummary;
  readonly floors: readonly FloorPreAnalysisSummary[];
  readonly elements: readonly ElementPreAnalysisResult[];
  readonly statusMap3D: Readonly<Record<string, StatusMap3DEntry>>;
  readonly summaryCounts: {
    readonly total: number;
    readonly yeterli: number;
    readonly uyari: number;
    readonly yetersiz: number;
  };
  readonly warningsTr: readonly string[];
  readonly elapsedMs: number;
}

const GRAVITY_M_S2 = 9.80665;
const TL_SEC = 6.0;
const UTF8_ENCODER = new TextEncoder();

function round4(value: number): number {
  if (!Number.isFinite(value)) return 0;
  const r = Number(value.toFixed(4));
  return Object.is(r, -0) ? 0 : r;
}

function round3(value: number): number {
  if (!Number.isFinite(value)) return 0;
  const r = Number(value.toFixed(3));
  return Object.is(r, -0) ? 0 : r;
}

function sortById<T extends { id: string }>(items: readonly T[]): T[] {
  return [...items].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
}

function nowMs(): number {
  if (typeof globalThis.performance !== "undefined" && typeof globalThis.performance.now === "function") {
    return globalThis.performance.now();
  }
  return Date.now();
}

function polygonArea(points: readonly Point2D[]): number {
  if (points.length < 3) return 0;
  let sum = 0;
  for (let i = 0; i < points.length; i++) {
    const a = points[i]!;
    const b = points[(i + 1) % points.length]!;
    sum += a.x * b.y - b.x * a.y;
  }
  return Math.abs(0.5 * sum);
}

function polygonCentroid(points: readonly Point2D[]): Point2D {
  if (points.length === 0) return { x: 0, y: 0 };
  if (points.length < 3) {
    const sx = points.reduce((s, p) => s + p.x, 0) / points.length;
    const sy = points.reduce((s, p) => s + p.y, 0) / points.length;
    return { x: sx, y: sy };
  }
  let signedArea2 = 0;
  let cx = 0;
  let cy = 0;
  for (let i = 0; i < points.length; i++) {
    const a = points[i]!;
    const b = points[(i + 1) % points.length]!;
    const cross = a.x * b.y - b.x * a.y;
    signedArea2 += cross;
    cx += (a.x + b.x) * cross;
    cy += (a.y + b.y) * cross;
  }
  if (Math.abs(signedArea2) <= 1e-9) {
    const sx = points.reduce((s, p) => s + p.x, 0) / points.length;
    const sy = points.reduce((s, p) => s + p.y, 0) / points.length;
    return { x: sx, y: sy };
  }
  return { x: cx / (3 * signedArea2), y: cy / (3 * signedArea2) };
}

function polygonBBoxDimensions(points: readonly Point2D[]): { lx: number; ly: number } {
  if (points.length === 0) return { lx: 0, ly: 0 };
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
  return { lx: Math.max(0, maxX - minX), ly: Math.max(0, maxY - minY) };
}

/**
 * TBDY 2018 Bölüm 2.3.4 elastik tasarım spektral ivme katsayısı `Sae(T)` [g].
 */
export function computeTbdyElasticSpectralAcceleration(
  periodSec: number,
  sds: number,
  sd1: number,
): number {
  const safeSds = Math.max(0, sds);
  const safeSd1 = Math.max(0, sd1);
  if (safeSds <= 1e-9 && safeSd1 <= 1e-9) return 0;
  const tb = safeSds > 1e-9 ? safeSd1 / safeSds : 0.5;
  const ta = 0.2 * tb;
  const t = Math.max(0, periodSec);

  if (ta > 1e-9 && t < ta) {
    return (0.4 + 0.6 * (t / ta)) * safeSds;
  }
  if (t <= tb) {
    return safeSds;
  }
  if (t <= TL_SEC) {
    return safeSd1 / Math.max(t, 1e-6);
  }
  return (safeSd1 * TL_SEC) / Math.max(t * t, 1e-6);
}

/**
 * TBDY 2018 Denk. 4.1 Deprem Yükü Azaltma Katsayısı `Ra(T)`.
 */
export function computeTbdyReductionFactorRa(
  periodSec: number,
  tbSec: number,
  rCoeff: number,
  dCoeff: number,
  importanceI: number,
): number {
  const safeI = Math.max(0.5, importanceI);
  const safeR = Math.max(1.0, rCoeff);
  const safeD = Math.max(1.0, dCoeff);
  const rOverI = Math.max(1.0, safeR / safeI);
  const t = Math.max(0, periodSec);

  if (tbSec <= 1e-6 || t > tbSec) {
    return rOverI;
  }
  return Math.max(1.0, safeD + (rOverI - safeD) * (t / tbSec));
}

function classifyUtilization(
  ratio: number,
  warningThreshold: number,
  failureThreshold: number,
): ElementPreAnalysisStatus {
  if (ratio > failureThreshold) return "YETERSIZ";
  if (ratio > warningThreshold) return "UYARI";
  return "YETERLI";
}

function resolveMaterialProps(doc: HsyncadDocumentV2): {
  fckMpa: number;
  fcdMpa: number;
  fctdMpa: number;
  ecKnM2: number;
  gcKnM2: number;
  gammaConcreteKnM3: number;
  fykMpa: number;
  fydMpa: number;
} {
  const conc = doc.graph.materials.find((m) => m.kind === "concrete");
  const steel = doc.graph.materials.find((m) => m.kind === "steel");

  const fckMpa = conc?.fckMpa.value ?? 25;
  const fcdMpa = fckMpa / 1.5;
  const fctkMpa = 0.35 * Math.sqrt(Math.max(1, fckMpa));
  const fctdMpa = fctkMpa / 1.5;
  const ecMpa = conc?.elasticModulusMpa.value ?? 30000;
  const poisson = conc?.poisson.value ?? 0.2;
  const ecKnM2 = ecMpa * 1000;
  const gcKnM2 = ecKnM2 / (2 * (1 + poisson));
  const gammaConcreteKnM3 =
    conc?.unitWeightKnM3.value ??
    (conc?.unitWeightTfM3.value !== null && conc?.unitWeightTfM3.value !== undefined
      ? conc.unitWeightTfM3.value * EXACT_TF_TO_KN
      : 2.5 * EXACT_TF_TO_KN);
  const fykMpa = steel?.fykMpa.value ?? 420;
  const fydMpa = fykMpa / 1.15;

  return { fckMpa, fcdMpa, fctdMpa, ecKnM2, gcKnM2, gammaConcreteKnM3, fykMpa, fydMpa };
}

/**
 * Ön analiz çıktısının zamanlamadan (`elapsedMs`) bağımsız deterministik SHA-256 özetini hesaplar.
 */
export function computePreAnalysisHash(
  report: Omit<Fast3DPreAnalysisReport, "preAnalysisHash" | "elapsedMs">,
): string {
  const encoded = UTF8_ENCODER.encode(canonicalJson(report));
  return sha256BytesHex(encoded);
}

interface FloorLateralMemberStiffness {
  readonly id: string;
  readonly kind: "column" | "shearWall";
  readonly x: number;
  readonly y: number;
  readonly kx: number;
  readonly ky: number;
}

/**
 * HsyncadDocumentV2 üzerinde deterministik, `< 50 ms` Hızlı 3B Ön Analiz Motorunu çalıştırır.
 */
export function runFast3DPreAnalysis(
  doc: HsyncadDocumentV2,
  options: Fast3DPreAnalysisOptions = {},
): Fast3DPreAnalysisReport {
  const tStart = nowMs();
  const warningThreshold = options.warningThreshold ?? 0.85;
  const failureThreshold = options.failureThreshold ?? 1.0;
  const driftLimitRatio = options.maxDriftRatioLimit ?? 0.008;
  const torsionEtaBiLimit = options.torsionEtaBiLimit ?? 1.2;

  const hashes = computeDocumentHashes(doc);
  const solveReq: DeterministicSolveRequestV1 = buildDeterministicSolveRequest(doc);
  const g = doc.graph;
  const mat = resolveMaterialProps(doc);
  const cracked = g.analysisSettings.tabs.general.crackedSectionStiffness.value ?? true;
  const colCrackFactor = cracked ? 0.7 : 1.0;
  const wallCrackFactor = cracked ? 0.5 : 1.0;

  // 1) Katman-3 Deprem & Zemin Parametreleri
  const tbdy = g.analysisSettings.tabs.tbdySeismic;
  const soilTab = g.analysisSettings.tabs.foundationSoil;
  const missingLayer3Fields: string[] = [];

  const soilClass: TbdySoilClass = tbdy.soilClass.value ?? soilTab.soilClass.value ?? "ZC";
  if (tbdy.soilClass.state !== "known") missingLayer3Fields.push("tbdySeismic.soilClass");

  const ss = tbdy.ss.value ?? 0.8;
  if (tbdy.ss.state !== "known") missingLayer3Fields.push("tbdySeismic.ss");

  const s1 = tbdy.s1.value ?? 0.22;
  if (tbdy.s1.state !== "known") missingLayer3Fields.push("tbdySeismic.s1");

  const siteCoeffs = computeSiteCoefficients(soilClass, Math.max(0, ss), Math.max(0, s1));
  const fs = siteCoeffs.fs;
  const f1 = siteCoeffs.f1;
  const sds = tbdy.sds.value !== null && tbdy.sds.value > 0 ? tbdy.sds.value : siteCoeffs.sds;
  const sd1 = tbdy.sd1.value !== null && tbdy.sd1.value > 0 ? tbdy.sd1.value : siteCoeffs.sd1;
  const tbSec = sds > 1e-6 ? sd1 / sds : 0.4;
  const taSec = 0.2 * tbSec;

  const bks: 1 | 2 | 3 = tbdy.bks.value ?? 3;
  if (tbdy.bks.state !== "known") missingLayer3Fields.push("tbdySeismic.bks");

  const importanceI =
    tbdy.importanceI.value ?? (bks === 1 ? 1.5 : bks === 2 ? 1.2 : 1.0);
  const liveN = tbdy.liveLoadParticipationN.value ?? 0.3;

  const rCoeffX = tbdy.rCoefficientX.value ?? 7.0;
  if (tbdy.rCoefficientX.state !== "known") missingLayer3Fields.push("tbdySeismic.rCoefficientX");
  const rCoeffY = tbdy.rCoefficientY.value ?? rCoeffX;
  if (tbdy.rCoefficientY.state !== "known") missingLayer3Fields.push("tbdySeismic.rCoefficientY");

  const dCoeffX = tbdy.dCoefficientX.value ?? 2.5;
  if (tbdy.dCoefficientX.state !== "known") missingLayer3Fields.push("tbdySeismic.dCoefficientX");
  const dCoeffY = tbdy.dCoefficientY.value ?? dCoeffX;
  if (tbdy.dCoefficientY.state !== "known") missingLayer3Fields.push("tbdySeismic.dCoefficientY");

  const globalQtKnM2 =
    soilTab.qtKnM2.value ?? soilTab.allowablePressureKnM2.value ?? 200;
  if (soilTab.qtKnM2.state !== "known" && soilTab.allowablePressureKnM2.state !== "known") {
    missingLayer3Fields.push("foundationSoil.qtKnM2");
  }

  // 2) Kat sıralaması (alttan üste) ve haritalar
  const sortedFloors: FloorV2[] = [...g.floors].sort((a, b) =>
    a.index !== b.index ? a.index - b.index : a.id < b.id ? -1 : 1,
  );
  const floorById = new Map<string, FloorV2>(sortedFloors.map((f) => [f.id, f]));
  const floorNameOf = (floorId: string): string => floorById.get(floorId)?.name ?? floorId;

  const wallOpeningsByHost = new Map<string, ShearWallOpeningEntityV2[]>();
  const slabOpeningAreaByHost = new Map<string, number>();
  const raftOpeningAreaByHost = new Map<string, number>();
  for (const op of sortById(g.openings)) {
    if (op.ownerKind === "shearWall") {
      const list = wallOpeningsByHost.get(op.hostId) ?? [];
      list.push(op);
      wallOpeningsByHost.set(op.hostId, list);
    } else if (op.ownerKind === "slab") {
      slabOpeningAreaByHost.set(
        op.hostId,
        (slabOpeningAreaByHost.get(op.hostId) ?? 0) + polygonArea(op.polygonM),
      );
    } else {
      raftOpeningAreaByHost.set(
        op.hostId,
        (raftOpeningAreaByHost.get(op.hostId) ?? 0) + polygonArea(op.polygonM),
      );
    }
  }

  // Perde boşluk ayrımı (`bottomNotch_v0` vs `interiorHole_vPos`)
  const wallStiffnessFactorById = new Map<string, number>();
  const wallNetAreaRatioById = new Map<string, number>();
  const shearWallOpenings: ShearWallOpeningPreAnalysisInfo[] = [];

  for (const detail of solveReq.shearWallOpeningDetails) {
    const wall = g.shearWalls.find((w) => w.id === detail.wallId);
    let reduction = 1.0;
    let netAreaRatio = 1.0;
    if (wall) {
      const floor = floorById.get(wall.floorId);
      const lenM = Math.hypot(wall.end.x - wall.start.x, wall.end.y - wall.start.y);
      const hM = Math.max(
        0.5,
        wall.heightOverrideM ?? (floor?.heightM ?? 3.0) + wall.topOffsetM - wall.baseOffsetM,
      );
      const grossArea = Math.max(1e-6, lenM * hM);
      const ops = wallOpeningsByHost.get(wall.id) ?? [];
      let notchArea = 0;
      let holeArea = 0;
      for (const op of ops) {
        const a = Math.max(0, op.widthM) * Math.max(0, op.heightM);
        if (op.boundaryKind === "bottomNotch_v0") notchArea += a;
        else holeArea += a;
      }
      netAreaRatio = Math.max(0.2, 1 - (notchArea + holeArea) / grossArea);
      // Taban kapı çentiği (v=0) kayma/eğilme sürekliliğini iç pencereden (v>0) daha belirgin azaltır
      const effOpeningPenalty = (1.35 * notchArea + 1.0 * holeArea) / grossArea;
      reduction = Math.max(0.15, 1 - effOpeningPenalty);
    }
    wallStiffnessFactorById.set(detail.wallId, reduction);
    wallNetAreaRatioById.set(detail.wallId, netAreaRatio);
    shearWallOpenings.push({
      wallId: detail.wallId,
      bottomNotchV0Count: detail.bottomNotch_v0.length,
      interiorHoleVPosCount: detail.interiorHole_vPos.length,
      stiffnessReductionFactor: round4(reduction),
    });
  }

  // Tek-rota yük defterinden ek çizgisel yük ağırlıklarını (10580, DW, 10030) topla
  const beamLineLoadGById = new Map<string, number>();
  const extraFloorMassPoints = new Map<
    string,
    Array<{ weightKn: number; x: number; y: number }>
  >();
  const pushFloorMass = (floorId: string, weightKn: number, x: number, y: number): void => {
    if (!Number.isFinite(weightKn) || weightKn <= 0) return;
    const list = extraFloorMassPoints.get(floorId) ?? [];
    list.push({ weightKn, x, y });
    extraFloorMassPoints.set(floorId, list);
  };

  const beamById = new Map<string, BeamEntityV2>(g.beams.map((b) => [b.id, b]));
  const slabById = new Map<string, SlabEntityV2>(g.slabs.map((s) => [s.id, s]));
  const pwById = new Map(g.partitionWalls.map((p) => [p.id, p]));
  const loadById = new Map(g.loads.map((l) => [l.id, l]));

  for (const sl of solveReq.loads) {
    const mag = sl.magnitudeSI ?? 0;
    if (mag <= 0) continue;
    const factor = sl.loadCase === "Q" ? liveN : sl.loadCase === "G" ? 1.0 : 0;
    if (factor <= 0) continue;

    if (sl.route === "10580") {
      const beam = beamById.get(sl.targetEntityId);
      if (beam) {
        const len = Math.hypot(beam.end.x - beam.start.x, beam.end.y - beam.start.y);
        beamLineLoadGById.set(beam.id, (beamLineLoadGById.get(beam.id) ?? 0) + mag);
        pushFloorMass(
          beam.floorId,
          mag * len * factor,
          0.5 * (beam.start.x + beam.end.x),
          0.5 * (beam.start.y + beam.end.y),
        );
      }
    } else if (sl.route === "dw_override" || (sl.route === "line" && pwById.has(sl.targetEntityId))) {
      const pw = pwById.get(sl.targetEntityId);
      if (pw) {
        const len = Math.hypot(pw.end.x - pw.start.x, pw.end.y - pw.start.y);
        pushFloorMass(
          pw.floorId,
          mag * len * factor,
          0.5 * (pw.start.x + pw.end.x),
          0.5 * (pw.start.y + pw.end.y),
        );
      }
    } else if (sl.route === "10030") {
      const rawLoad = loadById.get(sl.loadId);
      if (rawLoad && rawLoad.lineSegmentM) {
        const seg = rawLoad.lineSegmentM;
        const len = Math.hypot(seg.end.x - seg.start.x, seg.end.y - seg.start.y);
        pushFloorMass(
          rawLoad.floorId,
          mag * len * factor,
          0.5 * (seg.start.x + seg.end.x),
          0.5 * (seg.start.y + seg.end.y),
        );
      } else {
        const hostSlab = slabById.get(sl.targetEntityId);
        if (hostSlab) {
          const c = polygonCentroid(hostSlab.contour);
          const { lx, ly } = polygonBBoxDimensions(hostSlab.contour);
          pushFloorMass(hostSlab.floorId, mag * Math.max(1, 0.5 * (lx + ly)) * factor, c.x, c.y);
        }
      }
    } else if (sl.route === "point") {
      const rawLoad = loadById.get(sl.loadId);
      if (rawLoad) {
        const pt = rawLoad.pointM ?? { x: 0, y: 0 };
        pushFloorMass(rawLoad.floorId, mag * factor, pt.x, pt.y);
      }
    }
  }

  // 3) Kat bazlı ağırlık, kütle merkezi, yanal rijitlikler ve rijitlik merkezi
  interface FloorInternalCalc {
    floor: FloorV2;
    weightKn: number;
    massCenterM: Point2D;
    stiffnessCenterM: Point2D;
    kx: number;
    ky: number;
    kTheta: number;
    planLx: number;
    planLy: number;
    members: FloorLateralMemberStiffness[];
  }

  const floorCalcs: FloorInternalCalc[] = [];
  const columnGravityDesignLoadById = new Map<string, number>();
  const wallGravityDesignLoadById = new Map<string, number>();
  const memberStiffnessById = new Map<string, FloorLateralMemberStiffness>();

  for (const floor of sortedFloors) {
    const floorCols = sortById(g.columns).filter((c) => c.floorId === floor.id);
    const floorWalls = sortById(g.shearWalls).filter((w) => w.floorId === floor.id);
    const floorBeams = sortById(g.beams).filter((b) => b.floorId === floor.id);
    const floorSlabs = sortById(g.slabs).filter((s) => s.floorId === floor.id);
    const floorStairs = sortById(g.stairs).filter((st) => st.floorId === floor.id);

    let sumW = 0;
    let sumWx = 0;
    let sumWy = 0;
    const planPoints: Point2D[] = [];

    const addWeight = (wKn: number, x: number, y: number): void => {
      if (!Number.isFinite(wKn) || wKn <= 0) return;
      sumW += wKn;
      sumWx += wKn * x;
      sumWy += wKn * y;
      planPoints.push({ x, y });
    };

    // Döşeme ağırlıkları (kendi ağırlığı + G kaplama + n * Q)
    let floorSlabDesignLoadKn = 0;
    for (const slab of floorSlabs) {
      const grossA = polygonArea(slab.contour);
      const opA = slabOpeningAreaByHost.get(slab.id) ?? 0;
      const netA = Math.max(0, grossA - opA);
      const gSelf = slab.thicknessM * mat.gammaConcreteKnM3;
      const gFinish = slab.deadFinishLoadKnM2.value ?? 1.5;
      const qLive = slab.liveLoadKnM2.value ?? 2.0;
      const wSeismic = netA * (gSelf + gFinish + liveN * qLive);
      floorSlabDesignLoadKn += netA * (1.4 * (gSelf + gFinish) + 1.6 * qLive);
      const c = polygonCentroid(slab.contour);
      addWeight(wSeismic, c.x, c.y);
      for (const pt of slab.contour) planPoints.push(pt);
    }

    // Kiriş öz ağırlıkları (BAND kesinlikle hariç — sadece g.beams!)
    let floorBeamDesignLoadKn = 0;
    for (const beam of floorBeams) {
      const len = Math.hypot(beam.end.x - beam.start.x, beam.end.y - beam.start.y);
      const wSelf = beam.bM * beam.hM * len * mat.gammaConcreteKnM3;
      const extraWallG = (beamLineLoadGById.get(beam.id) ?? 0) * len;
      floorBeamDesignLoadKn += 1.4 * (wSelf + extraWallG);
      const mx = 0.5 * (beam.start.x + beam.end.x);
      const my = 0.5 * (beam.start.y + beam.end.y);
      addWeight(wSelf, mx, my);
      planPoints.push(beam.start, beam.end);
    }

    // Ek tek-rota çizgisel/noktasal yükler (10580, DW, 10030)
    for (const extra of extraFloorMassPoints.get(floor.id) ?? []) {
      addWeight(extra.weightKn, extra.x, extra.y);
    }

    // Merdiven ağırlığı (yapıyla birlikte analiz ediliyorsa)
    for (const st of floorStairs) {
      if (st.analysisMode === "withStructure") {
        let approxAreaM2 = 0;
        for (const area of st.areas) {
          approxAreaM2 +=
            area.role === "flight"
              ? Math.max(1, area.riserCount * area.treadM) * 1.2
              : 1.44;
        }
        if (approxAreaM2 <= 0 && st.routePolygonM && st.routePolygonM.length >= 3) {
          approxAreaM2 = polygonArea(st.routePolygonM);
        }
        const gSelf = st.slabThicknessM * mat.gammaConcreteKnM3;
        const wStair = approxAreaM2 * (gSelf + 1.5 + liveN * 3.5);
        addWeight(wStair, st.origin.x, st.origin.y);
      }
    }

    // Kolon öz ağırlığı + yanal rijitliği
    const members: FloorLateralMemberStiffness[] = [];
    for (const col of floorCols) {
      const hM = Math.max(
        0.5,
        col.heightOverrideM ?? floor.heightM + col.topOffsetM - col.baseOffsetM,
      );
      const areaM2 =
        col.sectionKind === "circle"
          ? Math.PI * Math.pow((col.diameterM ?? col.bM) * 0.5, 2)
          : col.bM * col.hM;
      const wCol = areaM2 * hM * mat.gammaConcreteKnM3;
      addWeight(wCol, col.position.x, col.position.y);
      planPoints.push(col.position);

      let iLocalX: number;
      let iLocalY: number;
      if (col.sectionKind === "circle") {
        const d = col.diameterM ?? col.bM;
        const iCirc = (Math.PI * Math.pow(d, 4)) / 64;
        iLocalX = iCirc;
        iLocalY = iCirc;
      } else {
        // X yönünde öteleme için bM derinlik, hM genişlik kabulü
        iLocalX = (col.hM * Math.pow(col.bM, 3)) / 12;
        iLocalY = (col.bM * Math.pow(col.hM, 3)) / 12;
      }
      const c2 = Math.cos(col.rotationRad) ** 2;
      const s2 = Math.sin(col.rotationRad) ** 2;
      const iEffX = (iLocalX * c2 + iLocalY * s2) * colCrackFactor;
      const iEffY = (iLocalY * c2 + iLocalX * s2) * colCrackFactor;
      // Çerçeve kolon etkin yanal rijitliği (kiriş esnekliği dikkate alınarak ~8*EI/H^3)
      const frameFactor = floorBeams.length > 0 ? 8.0 : 3.0;
      const kx = (frameFactor * mat.ecKnM2 * iEffX) / Math.pow(hM, 3);
      const ky = (frameFactor * mat.ecKnM2 * iEffY) / Math.pow(hM, 3);

      const entry: FloorLateralMemberStiffness = {
        id: col.id,
        kind: "column",
        x: col.position.x,
        y: col.position.y,
        kx,
        ky,
      };
      members.push(entry);
      memberStiffnessById.set(col.id, entry);
    }

    // Perde öz ağırlığı + yanal rijitliği (boşluk azaltımı uygulanmış)
    for (const wall of floorWalls) {
      const lenM = Math.hypot(wall.end.x - wall.start.x, wall.end.y - wall.start.y);
      const hM = Math.max(
        0.5,
        wall.heightOverrideM ?? floor.heightM + wall.topOffsetM - wall.baseOffsetM,
      );
      const netAreaRatio = wallNetAreaRatioById.get(wall.id) ?? 1.0;
      const stiffFactor = wallStiffnessFactorById.get(wall.id) ?? 1.0;
      const wWall = lenM * hM * wall.thicknessM * netAreaRatio * mat.gammaConcreteKnM3;
      const mx = 0.5 * (wall.start.x + wall.end.x);
      const my = 0.5 * (wall.start.y + wall.end.y);
      addWeight(wWall, mx, my);
      planPoints.push(wall.start, wall.end);

      const iInPlane = (wall.thicknessM * Math.pow(Math.max(0.2, lenM), 3)) / 12 * wallCrackFactor * stiffFactor;
      const aShear = wall.thicknessM * Math.max(0.2, lenM) * wallCrackFactor * netAreaRatio;
      const flexDisp = Math.pow(hM, 3) / Math.max(1e-6, 3 * mat.ecKnM2 * iInPlane);
      const shearDisp = (1.2 * hM) / Math.max(1e-6, mat.gcKnM2 * aShear);
      const kInPlane = 1 / Math.max(1e-12, flexDisp + shearDisp);
      const iOutPlane = (Math.max(0.2, lenM) * Math.pow(wall.thicknessM, 3)) / 12 * wallCrackFactor;
      const kOutPlane = (3 * mat.ecKnM2 * iOutPlane) / Math.pow(hM, 3);

      const angle = Math.atan2(wall.end.y - wall.start.y, wall.end.x - wall.start.x);
      const c2 = Math.cos(angle) ** 2;
      const s2 = Math.sin(angle) ** 2;
      const kx = kInPlane * c2 + kOutPlane * s2;
      const ky = kInPlane * s2 + kOutPlane * c2;

      const entry: FloorLateralMemberStiffness = {
        id: wall.id,
        kind: "shearWall",
        x: mx,
        y: my,
        kx,
        ky,
      };
      members.push(entry);
      memberStiffnessById.set(wall.id, entry);
    }

    // Düşey tasarım yükünü kat düşey taşıyıcılarına (kolon/perde) kesit alanı + konum ağırlığıyla dağıt
    const verticalFloorDesignLoad = floorSlabDesignLoadKn + floorBeamDesignLoadKn;
    const totalSupportArea =
      floorCols.reduce(
        (s, c) => s + (c.sectionKind === "circle" ? Math.PI * ((c.diameterM ?? c.bM) ** 2) / 4 : c.bM * c.hM),
        0,
      ) +
      floorWalls.reduce(
        (s, w) => s + Math.hypot(w.end.x - w.start.x, w.end.y - w.start.y) * w.thicknessM,
        0,
      );

    for (const col of floorCols) {
      const hM = Math.max(
        0.5,
        col.heightOverrideM ?? floor.heightM + col.topOffsetM - col.baseOffsetM,
      );
      const areaM2 =
        col.sectionKind === "circle"
          ? Math.PI * Math.pow((col.diameterM ?? col.bM) * 0.5, 2)
          : col.bM * col.hM;
      const share = totalSupportArea > 1e-6 ? areaM2 / totalSupportArea : 0;
      const ownDesign = 1.4 * areaM2 * hM * mat.gammaConcreteKnM3;
      columnGravityDesignLoadById.set(col.id, ownDesign + verticalFloorDesignLoad * share);
    }
    for (const wall of floorWalls) {
      const lenM = Math.hypot(wall.end.x - wall.start.x, wall.end.y - wall.start.y);
      const hM = Math.max(
        0.5,
        wall.heightOverrideM ?? floor.heightM + wall.topOffsetM - wall.baseOffsetM,
      );
      const areaM2 = lenM * wall.thicknessM;
      const share = totalSupportArea > 1e-6 ? areaM2 / totalSupportArea : 0;
      const ownDesign =
        1.4 * areaM2 * hM * (wallNetAreaRatioById.get(wall.id) ?? 1) * mat.gammaConcreteKnM3;
      wallGravityDesignLoadById.set(wall.id, ownDesign + verticalFloorDesignLoad * share);
    }

    const totalKx = members.reduce((s, m) => s + m.kx, 0);
    const totalKy = members.reduce((s, m) => s + m.ky, 0);

    const xm = sumW > 1e-6 ? sumWx / sumW : 0;
    const ym = sumW > 1e-6 ? sumWy / sumW : 0;
    const xr = totalKy > 1e-6 ? members.reduce((s, m) => s + m.ky * m.x, 0) / totalKy : xm;
    const yr = totalKx > 1e-6 ? members.reduce((s, m) => s + m.kx * m.y, 0) / totalKx : ym;
    const kTheta = members.reduce(
      (s, m) => s + m.kx * (m.y - yr) ** 2 + m.ky * (m.x - xr) ** 2,
      0,
    );

    const dims = polygonBBoxDimensions(planPoints);
    floorCalcs.push({
      floor,
      weightKn: sumW,
      massCenterM: { x: xm, y: ym },
      stiffnessCenterM: { x: xr, y: yr },
      kx: totalKx,
      ky: totalKy,
      kTheta,
      planLx: Math.max(1.0, dims.lx),
      planLy: Math.max(1.0, dims.ly),
      members,
    });
  }

  // Üst kat düşey yüklerini alt kat aynı (x,y) konumundaki kolon/perdelere birikimli aktar
  for (let fi = floorCalcs.length - 1; fi >= 1; fi--) {
    const upperFloorId = floorCalcs[fi]!.floor.id;
    const lowerFloorId = floorCalcs[fi - 1]!.floor.id;
    const upperCols = g.columns.filter((c) => c.floorId === upperFloorId);
    const lowerCols = g.columns.filter((c) => c.floorId === lowerFloorId);
    for (const uc of upperCols) {
      const uLoad = columnGravityDesignLoadById.get(uc.id) ?? 0;
      if (uLoad <= 0 || lowerCols.length === 0) continue;
      let nearest = lowerCols[0]!;
      let bestDist = Infinity;
      for (const lc of lowerCols) {
        const d = Math.hypot(lc.position.x - uc.position.x, lc.position.y - uc.position.y);
        if (d < bestDist) {
          bestDist = d;
          nearest = lc;
        }
      }
      if (bestDist <= 1.0) {
        columnGravityDesignLoadById.set(
          nearest.id,
          (columnGravityDesignLoadById.get(nearest.id) ?? 0) + uLoad,
        );
      }
    }

    const upperWalls = g.shearWalls.filter((w) => w.floorId === upperFloorId);
    const lowerWalls = g.shearWalls.filter((w) => w.floorId === lowerFloorId);
    for (const uw of upperWalls) {
      const uLoad = wallGravityDesignLoadById.get(uw.id) ?? 0;
      if (uLoad <= 0 || lowerWalls.length === 0) continue;
      const umx = 0.5 * (uw.start.x + uw.end.x);
      const umy = 0.5 * (uw.start.y + uw.end.y);
      let nearest = lowerWalls[0]!;
      let bestDist = Infinity;
      for (const lw of lowerWalls) {
        const lmx = 0.5 * (lw.start.x + lw.end.x);
        const lmy = 0.5 * (lw.start.y + lw.end.y);
        const d = Math.hypot(lmx - umx, lmy - umy);
        if (d < bestDist) {
          bestDist = d;
          nearest = lw;
        }
      }
      if (bestDist <= 1.5) {
        wallGravityDesignLoadById.set(
          nearest.id,
          (wallGravityDesignLoadById.get(nearest.id) ?? 0) + uLoad,
        );
      }
    }
  }

  // 4) Rayleigh Hakim Doğal Titreşim Periyotları `Tx`, `Ty` [s]
  const computeRayleighPeriod = (axis: "x" | "y"): number => {
    const n = floorCalcs.length;
    if (n === 0) return 0;
    const trialForces: number[] = [];
    for (let i = 0; i < n; i++) {
      const fc = floorCalcs[i]!;
      const zTop = fc.floor.elevationM + fc.floor.heightM;
      trialForces.push(fc.weightKn * Math.max(1.0, zTop));
    }
    const uList: number[] = new Array<number>(n).fill(0);
    let cumDisp = 0;
    for (let i = 0; i < n; i++) {
      let shear = 0;
      for (let j = i; j < n; j++) shear += trialForces[j]!;
      const k = axis === "x" ? floorCalcs[i]!.kx : floorCalcs[i]!.ky;
      if (k <= 1e-6) return 0;
      cumDisp += shear / k;
      uList[i] = cumDisp;
    }
    let num = 0;
    let den = 0;
    for (let i = 0; i < n; i++) {
      const w = floorCalcs[i]!.weightKn;
      const f = trialForces[i]!;
      const u = uList[i]!;
      num += w * u * u;
      den += f * u;
    }
    if (den <= 1e-12 || num <= 1e-12) return 0;
    return 2 * Math.PI * Math.sqrt(num / (GRAVITY_M_S2 * den));
  };

  const periodTxSec = computeRayleighPeriod("x");
  const periodTySec = computeRayleighPeriod("y");

  // 5) TBDY 2018 Spektrum & Eşdeğer Deprem Taban Kesme Kuvveti
  const totalWeightKn = floorCalcs.reduce((s, f) => s + f.weightKn, 0);
  const saeTx = periodTxSec > 0 ? computeTbdyElasticSpectralAcceleration(periodTxSec, sds, sd1) : sds;
  const saeTy = periodTySec > 0 ? computeTbdyElasticSpectralAcceleration(periodTySec, sds, sd1) : sds;
  const raTx = computeTbdyReductionFactorRa(periodTxSec, tbSec, rCoeffX, dCoeffX, importanceI);
  const raTy = computeTbdyReductionFactorRa(periodTySec, tbSec, rCoeffY, dCoeffY, importanceI);
  const minBaseShearKn = 0.04 * totalWeightKn * importanceI * sds;
  const baseShearXKn =
    totalWeightKn > 0 ? Math.max(minBaseShearKn, (totalWeightKn * saeTx) / raTx) : 0;
  const baseShearYKn =
    totalWeightKn > 0 ? Math.max(minBaseShearKn, (totalWeightKn * saeTy) / raTy) : 0;

  // Kat deprem kuvvetleri (TBDY 2018 Denk. 4.21-4.23) ve kat kesmeleri / ötelemeleri / burulma ηbi
  const nFloors = floorCalcs.length;
  const deltaFnX = 0.0075 * nFloors * baseShearXKn;
  const deltaFnY = 0.0075 * nFloors * baseShearYKn;
  const sumWH = floorCalcs.reduce(
    (s, fc) => s + fc.weightKn * Math.max(0.5, fc.floor.elevationM + fc.floor.heightM),
    0,
  );

  const storyForcesX: number[] = [];
  const storyForcesY: number[] = [];
  for (let i = 0; i < nFloors; i++) {
    const fc = floorCalcs[i]!;
    const hTop = Math.max(0.5, fc.floor.elevationM + fc.floor.heightM);
    const ratio = sumWH > 1e-6 ? (fc.weightKn * hTop) / sumWH : 0;
    const isTop = i === nFloors - 1;
    storyForcesX.push((baseShearXKn - deltaFnX) * ratio + (isTop ? deltaFnX : 0));
    storyForcesY.push((baseShearYKn - deltaFnY) * ratio + (isTop ? deltaFnY : 0));
  }

  const storyShearsX: number[] = new Array<number>(nFloors).fill(0);
  const storyShearsY: number[] = new Array<number>(nFloors).fill(0);
  let accX = 0;
  let accY = 0;
  for (let i = nFloors - 1; i >= 0; i--) {
    accX += storyForcesX[i]!;
    accY += storyForcesY[i]!;
    storyShearsX[i] = accX;
    storyShearsY[i] = accY;
  }

  const floorShearById = new Map<string, { vx: number; vy: number; kx: number; ky: number }>();
  const floorSummaries: FloorPreAnalysisSummary[] = [];
  const warningsTr: string[] = [];

  if (missingLayer3Fields.length > 0) {
    warningsTr.push(
      `Katman-3 saha/deprem alanlarından bazıları tanımlı değil (${missingLayer3Fields.join(", ")}); ön analiz güvenli varsayılan değerlerle yürütüldü.`,
    );
  }
  if (solveReq.blocked) {
    warningsTr.push(
      `SolveRequest çakışma uyarısı mevcut (${solveReq.blockingReasons.length} kayıt); ön analiz sonuçları bilgilendirme amaçlıdır.`,
    );
  }

  // Deprem devrilme momenti (temel zemin gerilmesi tahmini için)
  let overturningMomentXKnM = 0;
  let overturningMomentYKnM = 0;
  for (let i = 0; i < nFloors; i++) {
    const fc = floorCalcs[i]!;
    const hTop = Math.max(0.5, fc.floor.elevationM + fc.floor.heightM);
    overturningMomentXKnM += storyForcesX[i]! * hTop;
    overturningMomentYKnM += storyForcesY[i]! * hTop;
  }

  for (let i = 0; i < nFloors; i++) {
    const fc = floorCalcs[i]!;
    const vx = storyShearsX[i]!;
    const vy = storyShearsY[i]!;
    floorShearById.set(fc.floor.id, { vx, vy, kx: fc.kx, ky: fc.ky });

    const ex = fc.massCenterM.x - fc.stiffnessCenterM.x;
    const ey = fc.massCenterM.y - fc.stiffnessCenterM.y;

    const driftXM = fc.kx > 1e-6 ? vx / fc.kx : 0;
    const driftYM = fc.ky > 1e-6 ? vy / fc.ky : 0;
    // TBDY 2018 Denk. 4.33 etkin göreli öteleme yaklaşımı: λ * (R/I) * Δi / hi (λ≈0.45 tipik DD3/DD2 oranı)
    const lambdaApprox = 0.45;
    const driftRatioX =
      fc.floor.heightM > 1e-6
        ? (lambdaApprox * (rCoeffX / Math.max(0.5, importanceI)) * driftXM) / fc.floor.heightM
        : 0;
    const driftRatioY =
      fc.floor.heightM > 1e-6
        ? (lambdaApprox * (rCoeffY / Math.max(0.5, importanceI)) * driftYM) / fc.floor.heightM
        : 0;
    const driftExceeded = driftRatioX > driftLimitRatio || driftRatioY > driftLimitRatio;

    // TBDY 2018 A1 burulma düzensizliği katsayısı ηbi (gerçek + %5 ek dışmerkezlik)
    const computeEtaBi = (
      shear: number,
      kLat: number,
      eccPerp: number,
      planSpan: number,
    ): number => {
      if (kLat <= 1e-6 || shear <= 1e-6) return 1.0;
      const dAvg = shear / kLat;
      if (dAvg <= 1e-9) return 1.0;
      const eEff = Math.abs(eccPerp) + 0.05 * planSpan;
      if (fc.kTheta <= 1e-6) return 1.0;
      const theta = (shear * eEff) / fc.kTheta;
      const dMax = dAvg + theta * (planSpan * 0.5);
      return Math.min(3.0, Math.max(1.0, dMax / dAvg));
    };

    const etaBiX = computeEtaBi(vx, fc.kx, ey, fc.planLy);
    const etaBiY = computeEtaBi(vy, fc.ky, ex, fc.planLx);
    const etaBiMax = Math.max(etaBiX, etaBiY);
    const torsionalIrregularityWarning = etaBiMax > torsionEtaBiLimit;

    if (torsionalIrregularityWarning) {
      warningsTr.push(
        `${fc.floor.name}: TBDY 2018 A1 burulma düzensizliği ön uyarısı (ηbi=${etaBiMax.toFixed(2)} > ${torsionEtaBiLimit.toFixed(2)}, ex=${ex.toFixed(2)} m, ey=${ey.toFixed(2)} m).`,
      );
    }
    if (driftExceeded) {
      warningsTr.push(
        `${fc.floor.name}: Göreli kat ötelemesi sınır aşımı ön uyarısı (max=${Math.max(driftRatioX, driftRatioY).toFixed(4)} > ${driftLimitRatio.toFixed(4)}).`,
      );
    }

    floorSummaries.push({
      floorId: fc.floor.id,
      floorName: fc.floor.name,
      index: fc.floor.index,
      elevationM: round4(fc.floor.elevationM),
      heightM: round4(fc.floor.heightM),
      weightKn: round3(fc.weightKn),
      massTon: round3(fc.weightKn / GRAVITY_M_S2),
      massCenterM: { x: round4(fc.massCenterM.x), y: round4(fc.massCenterM.y) },
      stiffnessCenterM: { x: round4(fc.stiffnessCenterM.x), y: round4(fc.stiffnessCenterM.y) },
      lateralStiffnessXKnPerM: round3(fc.kx),
      lateralStiffnessYKnPerM: round3(fc.ky),
      torsionalStiffnessKnMPerRad: round3(fc.kTheta),
      eccentricityXM: round4(ex),
      eccentricityYM: round4(ey),
      etaBiX: round3(etaBiX),
      etaBiY: round3(etaBiY),
      etaBiMax: round3(etaBiMax),
      torsionalIrregularityWarning,
      storyForceXKn: round3(storyForcesX[i]!),
      storyForceYKn: round3(storyForcesY[i]!),
      storyShearXKn: round3(vx),
      storyShearYKn: round3(vy),
      driftXMm: round3(driftXM * 1000),
      driftYMm: round3(driftYM * 1000),
      driftRatioX: round4(driftRatioX),
      driftRatioY: round4(driftRatioY),
      driftLimitRatio,
      driftExceeded,
    });
  }

  // 6) Eleman Bazlı Ön Kullanım Oranları ve ADR-055 3B Durum Haritası
  const elementResults: ElementPreAnalysisResult[] = [];
  const pushElement = (
    el: { id: string; name: string; floorId: string },
    category: PreAnalysisElementCategory,
    utilizationRatio: number,
    governingCheckTr: string,
    reasonTr: string,
    metrics: Record<string, number>,
  ): void => {
    const cleanRatio = round4(Math.max(0, utilizationRatio));
    const status = classifyUtilization(cleanRatio, warningThreshold, failureThreshold);
    const roundedMetrics: Record<string, number> = {};
    for (const [k, v] of Object.entries(metrics)) {
      roundedMetrics[k] = round4(v);
    }
    elementResults.push({
      elementId: el.id,
      name: el.name,
      floorId: el.floorId,
      floorName: floorNameOf(el.floorId),
      category,
      utilizationRatio: cleanRatio,
      status,
      colorHex: PRE_ANALYSIS_STATUS_COLORS_ADR055[status],
      governingCheckTr,
      reasonTr,
      metrics: roundedMetrics,
    });
  };

  // 6a) Kolonlar: N/(0.40 * Ac * fck) + deprem kesme/eğilme ön kontrolü
  const colDemandMomentById = new Map<string, number>();
  for (const col of sortById(g.columns)) {
    const floor = floorById.get(col.floorId);
    const hM = Math.max(0.5, col.heightOverrideM ?? (floor?.heightM ?? 3.0) + col.topOffsetM - col.baseOffsetM);
    const acM2 =
      col.sectionKind === "circle"
        ? Math.PI * Math.pow((col.diameterM ?? col.bM) * 0.5, 2)
        : col.bM * col.hM;
    const ndKn = columnGravityDesignLoadById.get(col.id) ?? 0;
    const nMaxKn = 0.4 * acM2 * mat.fckMpa * 1000;
    const axialRatio = nMaxKn > 1e-6 ? ndKn / nMaxKn : 0;

    const fShear = floorShearById.get(col.floorId);
    const mStiff = memberStiffnessById.get(col.id);
    const vxCol = fShear && fShear.kx > 1e-6 && mStiff ? fShear.vx * (mStiff.kx / fShear.kx) : 0;
    const vyCol = fShear && fShear.ky > 1e-6 && mStiff ? fShear.vy * (mStiff.ky / fShear.ky) : 0;
    const vMaxCol = Math.hypot(vxCol, vyCol);
    const mDemandKnM = vMaxCol * (hM * 0.55);
    colDemandMomentById.set(col.id, mDemandKnM);

    const minDim = col.sectionKind === "circle" ? (col.diameterM ?? col.bM) : Math.min(col.bM, col.hM);
    const mCapKnM =
      (0.14 * acM2 * minDim * mat.fcdMpa + 0.012 * acM2 * mat.fydMpa * 0.42 * minDim) * 1000;
    const bendingRatio = mCapKnM > 1e-6 ? mDemandKnM / mCapKnM : 0;
    const combinedRatio = Math.max(axialRatio, 0.65 * axialRatio + bendingRatio);

    const checkTr =
      axialRatio >= combinedRatio - 1e-6
        ? "TBDY 2018 kolon eksenel yük sınırı N/(0.40·Ac·fck)"
        : "Kolon eksenel + deprem eğilme etkileşim ön kontrolü";
    const reasonTr =
      combinedRatio > failureThreshold
        ? `Kolon "${col.name}" ön kullanım oranı ${(combinedRatio * 100).toFixed(1)}% (> %100): kesit büyütülmesi veya ek perde önerilir (eksenel=${(axialRatio * 100).toFixed(1)}%, eğilme=${(bendingRatio * 100).toFixed(1)}%).`
        : combinedRatio > warningThreshold
          ? `Kolon "${col.name}" sınır bölgeye yakın (${(combinedRatio * 100).toFixed(1)}%): F9 detaylı kontrolü önerilir.`
          : `Kolon "${col.name}" ön kontrolü yeterli (${(combinedRatio * 100).toFixed(1)}%, eksenel=${(axialRatio * 100).toFixed(1)}%).`;

    pushElement(col, "column", combinedRatio, checkTr, reasonTr, {
      axialLoadKn: ndKn,
      axialLimitKn: nMaxKn,
      axialRatio,
      bendingMomentKnM: mDemandKnM,
      bendingCapacityKnM: mCapKnM,
      bendingRatio,
    });
  }

  // 6b) Perdeler: Eksenel + kesme ön kontrolü (boşluk düşümlü net kesit)
  for (const wall of sortById(g.shearWalls)) {
    const lenM = Math.hypot(wall.end.x - wall.start.x, wall.end.y - wall.start.y);
    const netRatio = wallNetAreaRatioById.get(wall.id) ?? 1.0;
    const acNetM2 = Math.max(1e-4, lenM * wall.thicknessM * netRatio);
    const ndKn = wallGravityDesignLoadById.get(wall.id) ?? 0;
    const nMaxKn = 0.35 * acNetM2 * mat.fckMpa * 1000;
    const axialRatio = nMaxKn > 1e-6 ? ndKn / nMaxKn : 0;

    const fShear = floorShearById.get(wall.floorId);
    const mStiff = memberStiffnessById.get(wall.id);
    const vxW = fShear && fShear.kx > 1e-6 && mStiff ? fShear.vx * (mStiff.kx / fShear.kx) : 0;
    const vyW = fShear && fShear.ky > 1e-6 && mStiff ? fShear.vy * (mStiff.ky / fShear.ky) : 0;
    const vDemandKn = Math.hypot(vxW, vyW);
    const vCapKn = (0.65 * mat.fctdMpa + 0.0025 * mat.fydMpa) * acNetM2 * 1000;
    const shearRatio = vCapKn > 1e-6 ? vDemandKn / vCapKn : 0;
    const ratio = Math.max(axialRatio, shearRatio);

    const checkTr =
      shearRatio >= axialRatio ? "Perde kesme dayanımı (Vr) ön kontrolü" : "Perde eksenel yük ön kontrolü";
    const reasonTr =
      ratio > failureThreshold
        ? `Perde "${wall.name}" ön kullanım oranı ${(ratio * 100).toFixed(1)}% (> %100): kalınlık veya perde boyu artışı önerilir (kesme=${(shearRatio * 100).toFixed(1)}%, eksenel=${(axialRatio * 100).toFixed(1)}%).`
        : ratio > warningThreshold
          ? `Perde "${wall.name}" sınır bölgeye yakın (${(ratio * 100).toFixed(1)}%): boşluk çevresi ve kesme donatısı F9'da incelenmelidir.`
          : `Perde "${wall.name}" ön kontrolü yeterli (${(ratio * 100).toFixed(1)}%, net kesit oranı=${(netRatio * 100).toFixed(0)}%).`;

    pushElement(wall, "shearWall", ratio, checkTr, reasonTr, {
      axialLoadKn: ndKn,
      axialLimitKn: nMaxKn,
      shearDemandKn: vDemandKn,
      shearCapacityKn: vCapKn,
      netSectionRatio: netRatio,
    });
  }

  // 6c) Kirişler: Açıklık momenti `wl²/10` + kesme ön kontrolü (BAND hariç!)
  for (const beam of sortById(g.beams)) {
    const grossLen = Math.hypot(beam.end.x - beam.start.x, beam.end.y - beam.start.y);
    const rigid = solveReq.rigidEndOffsets.find(
      (r) => r.memberKind === "beam" && r.memberEntityId === beam.id,
    );
    const netLen = Math.max(
      0.2,
      grossLen - (rigid?.startRigidZoneM ?? 0) - (rigid?.endRigidZoneM ?? 0),
    );
    const wSelfKnM = beam.bM * beam.hM * mat.gammaConcreteKnM3;
    const wWallKnM = beamLineLoadGById.get(beam.id) ?? 0;
    // Bitişik döşemelerden şerit yük katkısı (yaklaşık tributary genişlik)
    let tribAreaPerM = 0;
    let slabUnitLoadKnM2 = 0;
    for (const slab of g.slabs) {
      if (slab.floorId !== beam.floorId) continue;
      if (slab.boundaryElementIds.includes(beam.id)) {
        const dims = polygonBBoxDimensions(slab.contour);
        tribAreaPerM += Math.min(dims.lx, dims.ly) * 0.35;
        const gS = slab.thicknessM * mat.gammaConcreteKnM3 + (slab.deadFinishLoadKnM2.value ?? 1.5);
        const qS = slab.liveLoadKnM2.value ?? 2.0;
        slabUnitLoadKnM2 = Math.max(slabUnitLoadKnM2, 1.4 * gS + 1.6 * qS);
      }
    }
    const wDesignKnM = 1.4 * (wSelfKnM + wWallKnM) + tribAreaPerM * slabUnitLoadKnM2;
    const mDemandKnM = (wDesignKnM * netLen * netLen) / 10;
    const dM = Math.max(0.1, beam.hM - 0.04);
    const mCapKnM = 0.18 * beam.bM * dM * dM * mat.fcdMpa * 1000;
    const vDemandKn = 0.5 * wDesignKnM * netLen;
    const vCapKn = 0.22 * mat.fcdMpa * beam.bM * dM * 1000;
    const momentRatio = mCapKnM > 1e-6 ? mDemandKnM / mCapKnM : 0;
    const shearRatio = vCapKn > 1e-6 ? vDemandKn / vCapKn : 0;
    const ratio = Math.max(momentRatio, shearRatio);

    const checkTr =
      momentRatio >= shearRatio
        ? "Kiriş açıklık momenti (wl²/10) ön kontrolü"
        : "Kiriş kesme kuvveti ön kontrolü";
    const reasonTr =
      ratio > failureThreshold
        ? `Kiriş "${beam.name}" ön kullanım oranı ${(ratio * 100).toFixed(1)}% (> %100): kesit yüksekliği veya genişliği artırılmalıdır (Md=${mDemandKnM.toFixed(1)} kNm, Mcap=${mCapKnM.toFixed(1)} kNm).`
        : ratio > warningThreshold
          ? `Kiriş "${beam.name}" sınır bölgeye yakın (${(ratio * 100).toFixed(1)}%): donatı oranı F9'da doğrulanmalıdır.`
          : `Kiriş "${beam.name}" ön kontrolü yeterli (${(ratio * 100).toFixed(1)}%, Lnet=${netLen.toFixed(2)} m).`;

    pushElement(beam, "beam", ratio, checkTr, reasonTr, {
      netSpanM: netLen,
      lineLoadDesignKnM: wDesignKnM,
      bendingMomentKnM: mDemandKnM,
      momentCapacityKnM: mCapKnM,
      shearDemandKn: vDemandKn,
      shearCapacityKn: vCapKn,
    });
  }

  // 6d) Döşemeler: `L/h` sehim + eğilme ön kontrolü
  for (const slab of sortById(g.slabs)) {
    const dims = polygonBBoxDimensions(slab.contour);
    const lShort = Math.max(0.5, Math.min(dims.lx, dims.ly));
    const lLong = Math.max(lShort, Math.max(dims.lx, dims.ly));
    const aspectRatio = lLong / lShort;
    const isCantilever = slab.slabSystem === "cantilever" || slab.cantileverEdges.length > 0;
    const lhLimit = isCantilever ? 12 : aspectRatio <= 2.0 ? 30 : 25;
    const lhActual = slab.thicknessM > 1e-6 ? lShort / slab.thicknessM : 999;
    const deflectionRatio = lhActual / lhLimit;

    const gS = slab.thicknessM * mat.gammaConcreteKnM3 + (slab.deadFinishLoadKnM2.value ?? 1.5);
    const qS = slab.liveLoadKnM2.value ?? 2.0;
    const wDesignKnM2 = 1.4 * gS + 1.6 * qS;
    const mCoef = isCantilever ? 0.5 : aspectRatio <= 2.0 ? 1 / 18 : 1 / 10;
    const mDemandKnMPerM = wDesignKnM2 * lShort * lShort * mCoef;
    const dSlab = Math.max(0.05, slab.thicknessM - 0.025);
    const mCapKnMPerM = 0.14 * 1.0 * dSlab * dSlab * mat.fcdMpa * 1000;
    const bendingRatio = mCapKnMPerM > 1e-6 ? mDemandKnMPerM / mCapKnMPerM : 0;
    const ratio = Math.max(deflectionRatio, bendingRatio);

    const checkTr =
      deflectionRatio >= bendingRatio
        ? `Döşeme sehim (L/h <= ${lhLimit}) ön kontrolü`
        : "Döşeme eğilme momenti ön kontrolü";
    const reasonTr =
      ratio > failureThreshold
        ? `Döşeme "${slab.name}" ön kullanım oranı ${(ratio * 100).toFixed(1)}% (> %100): plak kalınlığı artırılmalıdır (L/h=${lhActual.toFixed(1)}, sınır=${lhLimit}).`
        : ratio > warningThreshold
          ? `Döşeme "${slab.name}" kalınlık/sehim sınırına yakın (${(ratio * 100).toFixed(1)}%, L/h=${lhActual.toFixed(1)}).`
          : `Döşeme "${slab.name}" ön kontrolü yeterli (${(ratio * 100).toFixed(1)}%, L/h=${lhActual.toFixed(1)}/${lhLimit}).`;

    pushElement(slab, "slab", ratio, checkTr, reasonTr, {
      shortSpanM: lShort,
      thicknessM: slab.thicknessM,
      spanToThicknessRatio: lhActual,
      spanToThicknessLimit: lhLimit,
      bendingMomentKnMPerM: mDemandKnMPerM,
      momentCapacityKnMPerM: mCapKnMPerM,
    });
  }

  // 6e) Temeller (Radye / Tekil / Sürekli / Bağ Kirişi): Zemin gerilmesi `σ_max <= qt`!
  const lowestFloorId = sortedFloors[0]?.id ?? "floor-0";
  const lowestCols = g.columns.filter((c) => c.floorId === lowestFloorId);
  const maxBaseColLoadKn = lowestCols.reduce(
    (m, c) => Math.max(m, columnGravityDesignLoadById.get(c.id) ?? 0),
    0,
  );

  for (const fnd of sortById(g.foundations)) {
    if (fnd.foundationKind === "raft") {
      const raft: RaftFoundationV2 = fnd;
      const grossA = polygonArea(raft.contour);
      const opA = raftOpeningAreaByHost.get(raft.id) ?? 0;
      const netA = Math.max(0.5, grossA - opA);
      const dims = polygonBBoxDimensions(raft.contour);
      const selfWeightKn = netA * raft.thicknessM * mat.gammaConcreteKnM3;
      const nTotalServiceKn = totalWeightKn + selfWeightKn;
      const wxM3 = (dims.ly * dims.lx * dims.lx) / 6;
      const wyM3 = (dims.lx * dims.ly * dims.ly) / 6;
      const sigmaAvg = nTotalServiceKn / netA;
      const sigmaEq =
        (wxM3 > 1e-6 ? overturningMomentXKnM / wxM3 : 0) +
        (wyM3 > 1e-6 ? overturningMomentYKnM / wyM3 : 0);
      const sigmaMax = sigmaAvg + sigmaEq;
      const qtKnM2 = raft.bearingCapacityQtKnM2.value ?? globalQtKnM2;
      const ratio = qtKnM2 > 1e-6 ? sigmaMax / qtKnM2 : 0;

      const reasonTr =
        ratio > failureThreshold
          ? `Radye "${raft.name}" maksimum zemin gerilmesi (${sigmaMax.toFixed(1)} kN/m²) zemin taşıma gücünü (${qtKnM2.toFixed(1)} kN/m²) aşıyor (${(ratio * 100).toFixed(1)}%).`
          : ratio > warningThreshold
            ? `Radye "${raft.name}" zemin gerilmesi taşıma gücü sınırına yakın (${sigmaMax.toFixed(1)} / ${qtKnM2.toFixed(1)} kN/m², ${(ratio * 100).toFixed(1)}%).`
            : `Radye "${raft.name}" zemin gerilmesi ön kontrolü yeterli (${sigmaMax.toFixed(1)} / ${qtKnM2.toFixed(1)} kN/m², ${(ratio * 100).toFixed(1)}%).`;

      pushElement(raft, "raft", ratio, "Radye temel zemin gerilmesi (σ_max <= qt)", reasonTr, {
        netAreaM2: netA,
        sigmaAvgKnM2: sigmaAvg,
        sigmaMaxKnM2: sigmaMax,
        allowableQtKnM2: qtKnM2,
      });
    } else if (fnd.foundationKind === "isolated") {
      const iso: IsolatedFoundationV2 = fnd;
      const areaM2 = Math.max(0.1, iso.lxM * iso.lyM);
      const selfWeightKn = areaM2 * iso.heightM * mat.gammaConcreteKnM3;
      const hostColDesignLoad = iso.columnId
        ? (columnGravityDesignLoadById.get(iso.columnId) ?? maxBaseColLoadKn)
        : maxBaseColLoadKn;
      const hostColServiceLoad = hostColDesignLoad / 1.45;
      const hostMomentKnM = iso.columnId ? (colDemandMomentById.get(iso.columnId) ?? 0) : 0;
      const wSecM3 = (iso.lyM * iso.lxM * iso.lxM) / 6;
      const sigmaMax = (hostColServiceLoad + selfWeightKn) / areaM2 + (wSecM3 > 1e-6 ? hostMomentKnM / wSecM3 : 0);
      const ratio = globalQtKnM2 > 1e-6 ? sigmaMax / globalQtKnM2 : 0;

      const reasonTr =
        ratio > failureThreshold
          ? `Tekil temel "${iso.name}" zemin gerilmesi (${sigmaMax.toFixed(1)} kN/m²) taşıma gücü qt=${globalQtKnM2.toFixed(1)} kN/m² sınırını aşıyor: pabuç boyutları büyütülmelidir.`
          : ratio > warningThreshold
            ? `Tekil temel "${iso.name}" zemin gerilmesi sınıra yakın (${sigmaMax.toFixed(1)} / ${globalQtKnM2.toFixed(1)} kN/m²).`
            : `Tekil temel "${iso.name}" zemin gerilmesi yeterli (${sigmaMax.toFixed(1)} / ${globalQtKnM2.toFixed(1)} kN/m²).`;

      pushElement(iso, "isolatedFoundation", ratio, "Tekil temel zemin gerilmesi (σ_max <= qt)", reasonTr, {
        footingAreaM2: areaM2,
        sigmaMaxKnM2: sigmaMax,
        allowableQtKnM2: globalQtKnM2,
      });
    } else if (fnd.foundationKind === "continuous") {
      const cont: ContinuousFoundationV2 = fnd;
      const lenM = Math.max(0.5, Math.hypot(cont.end.x - cont.start.x, cont.end.y - cont.start.y));
      const totalWidthM = cont.widthM + Math.max(0, cont.ampatmanLeftM) + Math.max(0, cont.ampatmanRightM);
      const baseAreaM2 = Math.max(0.2, lenM * totalWidthM);
      // Sürekli temel hattı üzerindeki kolonların servis yüklerini topla
      let lineLoadKn = 0;
      const dx = (cont.end.x - cont.start.x) / lenM;
      const dy = (cont.end.y - cont.start.y) / lenM;
      for (const col of lowestCols) {
        const px = col.position.x - cont.start.x;
        const py = col.position.y - cont.start.y;
        const proj = px * dx + py * dy;
        const perp = Math.abs(-px * dy + py * dx);
        if (proj >= -0.5 && proj <= lenM + 0.5 && perp <= totalWidthM * 0.75 + 0.3) {
          lineLoadKn += (columnGravityDesignLoadById.get(col.id) ?? 0) / 1.45;
        }
      }
      const selfWeightKn =
        (cont.widthM * cont.heightM + (cont.ampatmanLeftM + cont.ampatmanRightM) * Math.min(0.2, cont.heightM)) *
        lenM *
        mat.gammaConcreteKnM3;
      const sigmaAvg = (lineLoadKn + selfWeightKn) / baseAreaM2;
      const sigmaMax = sigmaAvg * 1.15;
      const ratio = globalQtKnM2 > 1e-6 ? sigmaMax / globalQtKnM2 : 0;

      const reasonTr =
        ratio > failureThreshold
          ? `Sürekli temel "${cont.name}" tahmini zemin gerilmesi (${sigmaMax.toFixed(1)} kN/m²) qt=${globalQtKnM2.toFixed(1)} kN/m² sınırını aşıyor.`
          : ratio > warningThreshold
            ? `Sürekli temel "${cont.name}" zemin gerilmesi sınıra yakın (${sigmaMax.toFixed(1)} / ${globalQtKnM2.toFixed(1)} kN/m²).`
            : `Sürekli temel "${cont.name}" zemin gerilmesi yeterli (${sigmaMax.toFixed(1)} / ${globalQtKnM2.toFixed(1)} kN/m²).`;

      pushElement(cont, "continuousFoundation", ratio, "Sürekli temel zemin gerilmesi (σ_max <= qt)", reasonTr, {
        baseAreaM2,
        sigmaMaxKnM2: sigmaMax,
        allowableQtKnM2: globalQtKnM2,
      });
    } else {
      const tie: TieBeamFoundationV2 = fnd;
      const tieForceKn = 0.1 * maxBaseColLoadKn;
      const tieCapKn = 0.25 * tie.bM * tie.hM * mat.fcdMpa * 1000;
      const axialRatio = tieCapKn > 1e-6 ? tieForceKn / tieCapKn : 0;
      const minDimRatio = Math.min(tie.bM, tie.hM) < 0.25 ? 1.1 : 0;
      const ratio = Math.max(axialRatio, minDimRatio);
      const reasonTr =
        ratio > failureThreshold
          ? `Bağ kirişi "${tie.name}" ön kontrolü yetersiz (minimum 25 cm kesit veya eksenel bağ kuvveti aşımı).`
          : `Bağ kirişi "${tie.name}" TBDY 2018 eksenel bağ kuvveti ön kontrolü yeterli (${(ratio * 100).toFixed(1)}%).`;

      pushElement(tie, "tieBeam", ratio, "TBDY 2018 temel bağ kirişi eksenel kuvvet ön kontrolü", reasonTr, {
        tieAxialForceKn: tieForceKn,
        tieAxialCapacityKn: tieCapKn,
      });
    }
  }

  // 6f) Merdivenler: Plak kalınlığı & açıklık/kalınlık ön kontrolü
  for (const st of sortById(g.stairs)) {
    let maxRunM = 2.5;
    for (const area of st.areas) {
      if (area.role === "flight") {
        const slope = Math.hypot(area.riserCount * area.treadM, area.riserCount * area.riseM);
        if (slope > maxRunM) maxRunM = slope;
      }
    }
    const lhRatio = st.slabThicknessM > 1e-6 ? maxRunM / st.slabThicknessM / 25 : 2.0;
    const minThickPenalty = st.slabThicknessM < 0.12 ? 1.25 : 0;
    const ratio = Math.max(lhRatio, minThickPenalty);
    const reasonTr =
      ratio > failureThreshold
        ? `Merdiven "${st.name}" plak kalınlığı (${(st.slabThicknessM * 100).toFixed(0)} cm) açıklık için yetersiz.`
        : `Merdiven "${st.name}" plak kalınlığı ve sehim ön kontrolü yeterli (${(ratio * 100).toFixed(1)}%).`;

    pushElement(st, "stair", ratio, "Merdiven plak kalınlığı ve L/h ön kontrolü", reasonTr, {
      maxFlightSlopeM: maxRunM,
      slabThicknessM: st.slabThicknessM,
    });
  }

  // 6g) Bant Kirişler (`BAND`): FEM rijitliği kesin 0 — şeffaf konstrüktif kayıt
  for (const band of sortById(g.bandBeams)) {
    const b: BandBeamEntityV2 = band;
    pushElement(
      b,
      "bandBeam",
      0,
      "Konstrüktif bant kiriş (BAND Δ=0, FEM rijitlik dışı)",
      `Bant kiriş "${b.name}" konstrüktif donatı bandıdır; FEM rijitlik matrisine katılmaz (Δ=0).`,
      { femStiffnessContribution: 0 },
    );
  }

  // Deterministik eleman sırası ve ADR-055 3B Durum Haritası
  elementResults.sort((a, b) => {
    if (a.floorId !== b.floorId) return a.floorId < b.floorId ? -1 : 1;
    if (a.category !== b.category) return a.category < b.category ? -1 : 1;
    return a.elementId < b.elementId ? -1 : a.elementId > b.elementId ? 1 : 0;
  });

  const statusMap3D: Record<string, StatusMap3DEntry> = {};
  let yeterli = 0;
  let uyari = 0;
  let yetersiz = 0;
  for (const el of elementResults) {
    if (el.status === "YETERLI") yeterli++;
    else if (el.status === "UYARI") uyari++;
    else yetersiz++;
    statusMap3D[el.elementId] = {
      elementId: el.elementId,
      status: el.status,
      colorHex: el.colorHex,
      utilizationRatio: el.utilizationRatio,
      labelTr: `${el.name}: ${el.status} (%${(el.utilizationRatio * 100).toFixed(0)})`,
    };
  }

  const seismicSummary: PreAnalysisSeismicSummary = {
    ss: round4(ss),
    s1: round4(s1),
    soilClass,
    fs: round4(fs),
    f1: round4(f1),
    sds: round4(sds),
    sd1: round4(sd1),
    taSec: round4(taSec),
    tbSec: round4(tbSec),
    tlSec: TL_SEC,
    bks,
    importanceI: round4(importanceI),
    liveLoadParticipationN: round4(liveN),
    rCoefficientX: round4(rCoeffX),
    rCoefficientY: round4(rCoeffY),
    dCoefficientX: round4(dCoeffX),
    dCoefficientY: round4(dCoeffY),
    periodTxSec: round4(periodTxSec),
    periodTySec: round4(periodTySec),
    saeTx: round4(saeTx),
    saeTy: round4(saeTy),
    raTx: round4(raTx),
    raTy: round4(raTy),
    totalWeightKn: round3(totalWeightKn),
    minBaseShearKn: round3(minBaseShearKn),
    baseShearXKn: round3(baseShearXKn),
    baseShearYKn: round3(baseShearYKn),
    missingLayer3Fields,
  };

  const deterministicCore: Omit<Fast3DPreAnalysisReport, "preAnalysisHash" | "elapsedMs"> = {
    documentId: doc.documentId,
    documentName: doc.name,
    revision: doc.revision,
    physicsHash: hashes.physicsHash,
    solveHash: hashes.solveHash,
    disclaimerTr: FAST_3D_PRE_ANALYSIS_DISCLAIMER_TR,
    solveBlocked: solveReq.blocked,
    solveBlockingReasons: solveReq.blockingReasons,
    constructiveBandCount: solveReq.constructiveBands.length,
    shearWallOpenings,
    seismic: seismicSummary,
    floors: floorSummaries,
    elements: elementResults,
    statusMap3D,
    summaryCounts: {
      total: elementResults.length,
      yeterli,
      uyari,
      yetersiz,
    },
    warningsTr,
  };

  const preAnalysisHash = computePreAnalysisHash(deterministicCore);
  const elapsedMs = round3(Math.max(0, nowMs() - tStart));

  return {
    ...deterministicCore,
    preAnalysisHash,
    elapsedMs,
  };
}
