/**
 * Radye Temel Sistemi Yazıcısı (`writers/raft-foundation-writer.ts`):
 * - Radye Döşeme Kenarı (`IDE_RAFT_EDGE`, `prim=45`, `layer=1`) — hem `.ide11` hem `.ide10`!
 * - Radye Temel (`IDE_SLAB_ENTITY`, `prim=7`, `layer=66`, `p+246 = 2`) — hem `.ide11` hem `.ide10`!
 *   - KRİTİK SÖZLEŞME: `.ide10 (201091)` `4869 B` (`4865 B` `afterColor`) radye gövdesinde
 *     `Axis2` `@2371` (`relNameEnd + 2375`) konumundadır — ASLA `@1355`'e yazılmaz!
 *   - `h × 3` (v11) / `h × 1` (v10), `Axis1/Axis2 type = 4` (Radye Hesap Aksı),
 *     `koMult cid=1771` (`@p+2552` v11 / `@p+4579` v10).
 * - Tip-13 Radye Boşluğu (`prim=13`, `layer=66`): mevcut `buildSlabHole13Record` ile
 *   çift yönlü `RD01.r1Ids ↔ Hole.r2Ids = [RD01.nativeId]` tam uyumlu!
 */

import {
  EXACT_TF_TO_KN,
  type DesignAxisEntityV2,
  type HorizontalOpeningEntityV2,
  type Point2D,
  type RaftFoundationV2,
} from "../../document-v2";
import type { ElementSymbolEntry } from "../symbol-linker";
import {
  V10_RAFT_7_OFFSETS,
  V10_RAFT_EDGE_45_OFFSETS,
  loadV10FoundationTemplate,
} from "../templates/v10-foundation-templates";
import {
  V11_RAFT_7_OFFSETS,
  V11_RAFT_EDGE_45_OFFSETS,
  loadV11FoundationStairTemplate,
} from "../templates/v11-foundation-stair-templates";
import {
  NATIVE_ELEMENT_COLORS,
  buildNativeCommonRecord,
  computePointsBbox,
  writeEncodedOrPlainF64,
  type BoundingBox2D,
} from "./common-record";
import { computePolygonAreaM2 } from "./slab-43-writer";
import { buildSlabHole13Record } from "./slab-hole-13-writer";

const PRIMITIVE_RAFT_EDGE = 45;
const RAFT_EDGE_LAYER_ID = 1;
const PRIMITIVE_RAFT_SLAB = 7;
const RAFT_SLAB_LAYER_ID = 66;
const DEFAULT_CONCRETE_GAMMA_TF_M3 = 2.5;
const DEFAULT_RAFT_FINISH_TF_M2 = 0.15;
const DEFAULT_RAFT_LIVE_TF_M2 = 0.2;

export interface BuildRaftFoundationOptions {
  /** Beton birim hacim ağırlığı [tf/m³] (varsayılan `2.5`). */
  concreteGammaTfM3?: number;
  /** Kaplama sabit yükü [tf/m²] (varsayılan `0.15`). */
  finishLoadTfM2?: number;
  /** Hareketli yük [tf/m²] (varsayılan `0.20`). */
  liveLoadTfM2?: number;
  /** Kot farkı [m] (varsayılan `0.0`). */
  elevationOffsetM?: number;
  /** Yatak katsayısı çarpanı (`cid=1771`, varsayılan `1.0`). */
  koMultiplier?: number;
  /** Hareketli yük çarpanı (`cid=10303`, varsayılan `1.0`). */
  liveLoadFactor?: number;
  /** Çevreleyen `prim=45` Radye Kenarı `nativeId` listesi (`r2Ids`). */
  raftEdgeNativeIds?: readonly number[];
  /** Çocuk Tip-13 Radye Boşluğu `nativeId` listesi (`r1Ids`). */
  childHoleNativeIds?: readonly number[];
  /** Radyeye bağlı `DesignAxisEntityV2` listesi. */
  designAxes?: readonly DesignAxisEntityV2[];
}

export interface RaftEdgeSegment {
  start: Point2D;
  end: Point2D;
  edgeName: string;
  symbol: ElementSymbolEntry;
}

interface ResolvedRaftAxis {
  a: number;
  b: number;
  d: number;
  p0: Point2D;
  p1: Point2D;
  spanM: number;
  workingWidthLeftM: number;
  workingWidthRightM: number;
}

function normalizeRaftAxisLine(p0: Point2D, p1: Point2D): { a: number; b: number; d: number; len: number } {
  const dx = p1.x - p0.x;
  const dy = p1.y - p0.y;
  const len = Math.hypot(dx, dy);
  if (len < 1e-8) {
    return { a: 0, b: 1, d: -p0.y, len: 0 };
  }
  let a = -dy / len;
  let b = dx / len;
  if (Math.abs(a) < 1e-9) {
    a = 0;
    b = 1;
  } else if (Math.abs(b) < 1e-9) {
    a = 1;
    b = 0;
  } else if (a < 0) {
    a = -a;
    b = -b;
  }
  const d = -(a * p0.x + b * p0.y);
  return { a, b, d, len };
}

function buildResolvedRaftAxes(
  bbox: BoundingBox2D,
  designAxes: readonly DesignAxisEntityV2[],
): [ResolvedRaftAxis, ResolvedRaftAxis] {
  const lx = Math.max(0.1, bbox.maxX - bbox.minX);
  const ly = Math.max(0.1, bbox.maxY - bbox.minY);
  const midX = (bbox.minX + bbox.maxX) * 0.5;
  const midY = (bbox.minY + bbox.maxY) * 0.5;

  const pickEndpoints = (
    preferredDir: "x" | "y",
    fallbackP0: Point2D,
    fallbackP1: Point2D,
  ): { p0: Point2D; p1: Point2D } => {
    const found = designAxes.find(
      (ax) => ax.direction === preferredDir && ax.pointsM.length >= 2,
    );
    if (found) {
      const p0 = found.pointsM[0]!;
      const p1 = found.pointsM[found.pointsM.length - 1]!;
      if (Math.hypot(p1.x - p0.x, p1.y - p0.y) >= 0.01) {
        return { p0, p1 };
      }
    }
    return { p0: fallbackP0, p1: fallbackP1 };
  };

  const ep1 = pickEndpoints("x", { x: bbox.minX, y: midY }, { x: bbox.maxX, y: midY });
  const ep2 = pickEndpoints("y", { x: midX, y: bbox.minY }, { x: midX, y: bbox.maxY });
  const eq1 = normalizeRaftAxisLine(ep1.p0, ep1.p1);
  const eq2 = normalizeRaftAxisLine(ep2.p0, ep2.p1);

  return [
    {
      a: eq1.a,
      b: eq1.b,
      d: eq1.d,
      p0: ep1.p0,
      p1: ep1.p1,
      spanM: eq1.len > 0 ? eq1.len : lx,
      workingWidthLeftM: ly * 0.5,
      workingWidthRightM: ly * 0.5,
    },
    {
      a: eq2.a,
      b: eq2.b,
      d: eq2.d,
      p0: ep2.p0,
      p1: ep2.p1,
      spanM: eq2.len > 0 ? eq2.len : ly,
      workingWidthLeftM: lx * 0.5,
      workingWidthRightM: lx * 0.5,
    },
  ];
}

function writeRaftPlainAxisHeader(
  view: DataView,
  axisOffset: number,
  axis: ResolvedRaftAxis,
): void {
  // axisType = 4 (Radye Hesap Aksı), subType = 1
  view.setUint32(axisOffset + 0, 4, true);
  view.setUint32(axisOffset + 4, 1, true);
  view.setFloat64(axisOffset + 8, axis.a, true);
  view.setFloat64(axisOffset + 16, axis.b, true);
  view.setFloat64(axisOffset + 24, axis.d, true);

  const pts4: readonly Point2D[] = [axis.p0, axis.p1, axis.p0, axis.p1];
  for (let k = 0; k < 4; k++) {
    view.setFloat64(axisOffset + 32 + k * 16, pts4[k]!.x, true);
    view.setFloat64(axisOffset + 40 + k * 16, pts4[k]!.y, true);
  }
}

/**
 * Radye Döşeme Kenarı (`prim=45`, `layer=1`, `ptCount=2`) ikili kaydını oluşturur (v11 & v10).
 */
export function buildRaftEdge45Record(
  start: Point2D,
  end: Point2D,
  edgeName: string,
  symbol: ElementSymbolEntry,
  hostRaftNativeId: number,
  encoded: boolean,
  formatVersion: number,
  deterministicSeed: number,
): Uint8Array {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const len = Math.hypot(dx, dy);
  if (!Number.isFinite(len) || len < 1e-4) {
    throw new Error(`Radye kenarı ("${edgeName}") uzunluğu geçersiz (${len} m).`);
  }

  let rotDeg = (Math.atan2(dy, dx) * 180) / Math.PI;
  if (rotDeg < 0) rotDeg += 180;
  if (Math.abs(rotDeg - 180) < 1e-6) rotDeg = 0;

  let tail: Uint8Array;
  if (encoded) {
    tail = loadV11FoundationStairTemplate("raftEdge45Tail");
    const view = new DataView(tail.buffer, tail.byteOffset, tail.byteLength);
    for (const off of V11_RAFT_EDGE_45_OFFSETS.selfNativeIdOffsets) {
      view.setUint32(off, symbol.nativeId, true);
    }
    for (const off of V11_RAFT_EDGE_45_OFFSETS.substreamMagicOffsets) {
      view.setUint32(off, formatVersion, true);
    }
  } else {
    tail = loadV10FoundationTemplate("raftEdge45Tail");
    const view = new DataView(tail.buffer, tail.byteOffset, tail.byteLength);
    for (const off of V10_RAFT_EDGE_45_OFFSETS.selfNativeIdOffsets) {
      view.setUint32(off, symbol.nativeId, true);
    }
    for (const off of V10_RAFT_EDGE_45_OFFSETS.substreamMagicOffsets) {
      view.setUint32(off, formatVersion, true);
    }
  }

  return buildNativeCommonRecord({
    primitiveType: PRIMITIVE_RAFT_EDGE,
    points: [start, end],
    nativeId: symbol.nativeId,
    nativeZ: 0,
    width: 0,
    layerId: RAFT_EDGE_LAYER_ID,
    rotation: rotDeg,
    lateralOffset: 0,
    bbox: computePointsBbox([start, end]),
    name: edgeName,
    color: NATIVE_ELEMENT_COLORS.raftEdge,
    encoded,
    deterministicSeed,
    refsList0: [],
    relationsList1: [hostRaftNativeId],
    refsList2: [],
    extraAttributes: tail,
  });
}

/**
 * Radye Temel (`prim=7`, `layer=66`, `p+246 = 2`) ikili kaydını oluşturur (v11 & v10).
 */
export function buildRaftFoundationRecord(
  raft: RaftFoundationV2,
  symbol: ElementSymbolEntry,
  encoded: boolean,
  formatVersion: number,
  deterministicSeed: number,
  options: BuildRaftFoundationOptions = {},
): Uint8Array {
  const points = raft.contour;
  if (points.length < 3) {
    throw new Error(`Radye temel ("${raft.name}") en az 3 poligon köşesi gerektirir.`);
  }
  if (!Number.isFinite(raft.thicknessM) || raft.thicknessM <= 0 || raft.thicknessM > 10) {
    throw new Error(`Radye temel ("${raft.name}") kalınlığı geçersiz (${raft.thicknessM} m).`);
  }

  const bbox = computePointsBbox(points);
  const areaM2 = Math.max(1e-4, computePolygonAreaM2(points));
  const gammaC = options.concreteGammaTfM3 ?? DEFAULT_CONCRETE_GAMMA_TF_M3;
  const finishTfM2 = options.finishLoadTfM2 ?? DEFAULT_RAFT_FINISH_TF_M2;
  const liveTfM2 = options.liveLoadTfM2 ?? DEFAULT_RAFT_LIVE_TF_M2;
  const deadTfM2 = raft.thicknessM * gammaC + finishTfM2;
  const feMeshWidthM =
    Number.isFinite(raft.meshTargetM) && raft.meshTargetM >= 0.05 && raft.meshTargetM <= 10
      ? raft.meshTargetM
      : 0.4;
  const liveLoadFactor = options.liveLoadFactor ?? 1.0;
  const koMultiplier =
    options.koMultiplier !== undefined && Number.isFinite(options.koMultiplier) && options.koMultiplier > 0
      ? options.koMultiplier
      : 1.0;

  const [axis1, axis2] = buildResolvedRaftAxes(bbox, options.designAxes ?? []);

  let tail: Uint8Array;
  if (encoded) {
    tail = loadV11FoundationStairTemplate("raft7Tail");
    const view = new DataView(tail.buffer, tail.byteOffset, tail.byteLength);
    const o = V11_RAFT_7_OFFSETS;

    view.setUint32(o.slabKind, 2, true); // Radye kimliği = 2!
    view.setUint32(o.slabType, 0, true);
    writeEncodedOrPlainF64(tail, view, o.areaM2, areaM2, true);
    view.setUint32(o.sig43, 43, true);
    view.setUint32(o.tag36, 36, true);

    writeEncodedOrPlainF64(tail, view, o.deadTfM2, deadTfM2, true);
    writeEncodedOrPlainF64(tail, view, o.finishTfM2, finishTfM2, true);
    writeEncodedOrPlainF64(tail, view, o.liveTfM2, liveTfM2, true);
    tail[o.customGFlag] = 1;
    tail[o.customQFlag] = 1;
    view.setInt32(o.gComboIdx, -1, true);
    view.setInt32(o.qComboIdx, -1, true);

    writeEncodedOrPlainF64(tail, view, o.feMeshWidthM, feMeshWidthM, true);
    writeEncodedOrPlainF64(tail, view, o.liveLoadFactor, liveLoadFactor, true);

    for (const [axOff, ax] of [
      [o.axis1Start, axis1] as const,
      [o.axis2Start, axis2] as const,
    ]) {
      writeRaftPlainAxisHeader(view, axOff, ax);
      writeEncodedOrPlainF64(tail, view, axOff + o.axisRel.spanM, ax.spanM, true);
      writeEncodedOrPlainF64(tail, view, axOff + o.axisRel.workingWidthLeft, ax.workingWidthLeftM, true);
      writeEncodedOrPlainF64(tail, view, axOff + o.axisRel.workingWidthRight, ax.workingWidthRightM, true);
    }

    view.setUint32(o.substreamMagic, formatVersion, true);
    writeEncodedOrPlainF64(tail, view, o.koMultiplier, koMultiplier, true);
  } else {
    // KRİTİK SÖZLEŞME: v10 4865 B afterColor gövdesinde Axis2 @2371 (relNameEnd+2375) — ASLA @1355'e yazma!
    tail = loadV10FoundationTemplate("raft7Tail");
    const view = new DataView(tail.buffer, tail.byteOffset, tail.byteLength);
    const o = V10_RAFT_7_OFFSETS;

    view.setUint32(o.slabKind, 2, true); // Radye kimliği = 2!
    view.setUint32(o.slabType, 0, true);
    writeEncodedOrPlainF64(tail, view, o.areaM2, areaM2, false);
    view.setUint32(o.sig43, 43, true);

    writeEncodedOrPlainF64(tail, view, o.deadTfM2, deadTfM2, false);
    writeEncodedOrPlainF64(tail, view, o.finishTfM2, finishTfM2, false);
    writeEncodedOrPlainF64(tail, view, o.liveTfM2, liveTfM2, false);
    tail[o.customGFlag] = 1;
    tail[o.customQFlag] = 1;
    view.setInt32(o.gComboIdx, -1, true);
    view.setInt32(o.qComboIdx, -1, true);

    writeEncodedOrPlainF64(tail, view, o.feMeshWidthM, feMeshWidthM, false);
    writeEncodedOrPlainF64(tail, view, o.liveLoadFactor, liveLoadFactor, false);

    for (const [axOff, ax] of [
      [o.axis1Start, axis1] as const,
      [o.axis2Start, axis2] as const,
    ]) {
      writeRaftPlainAxisHeader(view, axOff, ax);
      writeEncodedOrPlainF64(tail, view, axOff + o.axisRel.workingWidthLeft, ax.workingWidthLeftM, false);
      writeEncodedOrPlainF64(tail, view, axOff + o.axisRel.workingWidthRight, ax.workingWidthRightM, false);
    }

    view.setUint32(o.substreamMagic, formatVersion, true);
    writeEncodedOrPlainF64(tail, view, o.koMultiplier, koMultiplier, false);
  }

  return buildNativeCommonRecord({
    primitiveType: PRIMITIVE_RAFT_SLAB,
    points,
    nativeId: symbol.nativeId,
    nativeZ: options.elevationOffsetM ?? 0,
    width: raft.thicknessM,
    layerId: RAFT_SLAB_LAYER_ID,
    rotation: 0,
    lateralOffset: 0,
    bbox,
    name: raft.name,
    color: NATIVE_ELEMENT_COLORS.raft,
    encoded,
    deterministicSeed,
    refsList0: [],
    relationsList1: options.childHoleNativeIds ?? [],
    refsList2: options.raftEdgeNativeIds ?? [],
    extraAttributes: tail,
  });
}

/**
 * Radye temel sisteminin tamamını (`N × prim=45` kenar + `1 × prim=7/p+246=2` radye +
 * `M × prim=13` radye boşluğu) tek çağrıda sırayla üretir.
 */
export function buildRaftSystemRecords(
  raft: RaftFoundationV2,
  raftSymbol: ElementSymbolEntry,
  edgeSegments: readonly RaftEdgeSegment[],
  hostedHoles: ReadonlyArray<{ opening: HorizontalOpeningEntityV2; symbol: ElementSymbolEntry }>,
  encoded: boolean,
  formatVersion: number,
  deterministicSeed: number,
  options: Omit<BuildRaftFoundationOptions, "raftEdgeNativeIds" | "childHoleNativeIds"> = {},
): Uint8Array[] {
  const out: Uint8Array[] = [];
  const edgeNativeIds = edgeSegments.map((e) => e.symbol.nativeId);
  const holeNativeIds = hostedHoles.map((h) => h.symbol.nativeId);

  for (const seg of edgeSegments) {
    out.push(
      buildRaftEdge45Record(
        seg.start,
        seg.end,
        seg.edgeName,
        seg.symbol,
        raftSymbol.nativeId,
        encoded,
        formatVersion,
        deterministicSeed,
      ),
    );
  }

  out.push(
    buildRaftFoundationRecord(raft, raftSymbol, encoded, formatVersion, deterministicSeed, {
      ...options,
      raftEdgeNativeIds: edgeNativeIds,
      childHoleNativeIds: holeNativeIds,
    }),
  );

  for (const h of hostedHoles) {
    out.push(
      buildSlabHole13Record(h.opening, h.symbol, raftSymbol.nativeId, encoded, deterministicSeed),
    );
  }

  return out;
}

/** Yatay radye poligonu için yatak katsayısı çarpanını (bilinen proje `ko` ile) hesaplar. */
export function resolveRaftKoMultiplier(
  raft: RaftFoundationV2,
  projectKoTfM3: number | null,
): number {
  if (
    raft.subgradeReactionKoKnM3.state === "known" &&
    Number.isFinite(raft.subgradeReactionKoKnM3.value) &&
    raft.subgradeReactionKoKnM3.value > 0 &&
    projectKoTfM3 !== null &&
    projectKoTfM3 > 0
  ) {
    const raftKoTfM3 = raft.subgradeReactionKoKnM3.value / EXACT_TF_TO_KN;
    const ratio = raftKoTfM3 / projectKoTfM3;
    if (Number.isFinite(ratio) && ratio > 0.01 && ratio < 100) {
      return Number(ratio.toFixed(6));
    }
  }
  return 1.0;
}
