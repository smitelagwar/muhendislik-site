/**
 * Tip-43 Döşeme (`IDE_SLAB_ENTITY`, `primitiveType = 7`, `layer = 66`, `p+466 = 43`)
 * Çift-Format Yazıcısı (`writers/slab-43-writer.ts`).
 *
 * Kanıtlı Faz 4 Grameri (`FAZ4-DOSEME-BAND-YUK-GRAMER.md` §2 & `faz4-grammar.json`):
 * - Ortak başlık (`buildNativeCommonRecord`):
 *   - `primitiveType = 7`, `points = slab.contour`, `layerId = 66`, `color = 999999995 (0x3b9ac9fb)`
 *   - `nativeZ = slab.topOffsetM` -> v11'de `2 × kotM`, v10'da `1 × kotM`
 *   - `width = slab.thicknessM` -> v11'de `3 × h`, v10'da `1 × h`
 *   - `refsList0 = []`, `relationsList1 = childHoleNativeIds` (çift yönlü Tip-13 boşluk bağı),
 *     `refsList2 = boundaryNativeIds` (çevreleyici sınır kiriş/perde ID'leri)
 * - Gövde (`afterColor`):
 *   - v11 (`2838 B` `afterColor`, tam gövde `2842 B`): `loadV11SlabTemplate("slabTail")`
 *   - v10 (`4865 B` `afterColor`, tam gövde `4869 B`): gerçek v10 `a_blok D31` (`loadV10SlabTemplate("slabTail")`)
 *     — ASLA v11 `2842 B`'den kısaltılarak türetilmez!
 *   - `slabType`: `0 = Plak/Konsol/Düşük`, `1 = Nervür`, `2 = Kaset`
 *   - Yük üçlüsü (`G_tot = h*γ_c + G_kap`, `G_kap`, `Q` [tf/m²]) + UI ComboBox bayrakları
 *     (`customGFlag`, `customQFlag`, `gComboIdx`, `qComboIdx`)
 *   - Nervür/Kaset diş boyutları (`D1, D2, W, H` ve `D1x..Wy, H`)
 *   - Hesap Aksları `Axis1` & `Axis2`: doğru denklemi `(a, b, d)` ve 4 uç nokta `(x, y)`
 *     HER İKİ SÜRÜMDE RAW plain IEEE-754 `f64` olarak yazılır!
 *   - Gömülü boş 16×0x00 alt-akış sürüm magic'i `formatVersion` ile damgalanır.
 */

import {
  EXACT_TF_TO_KN,
  type DesignAxisEntityV2,
  type Point2D,
  type SlabEntityV2,
} from "../../document-v2";
import type { ElementSymbolEntry } from "../symbol-linker";
import {
  V10_SLAB_TAIL_OFFSETS,
  loadV10SlabTemplate,
} from "../templates/v10-slab-templates";
import {
  V11_SLAB_TAIL_OFFSETS,
  loadV11SlabTemplate,
} from "../templates/v11-slab-templates";
import {
  NATIVE_ELEMENT_COLORS,
  buildNativeCommonRecord,
  computePointsBbox,
  writeEncodedOrPlainF64,
  type BoundingBox2D,
} from "./common-record";

const PRIMITIVE_SLAB = 7;
const SLAB_LAYER_ID = 66;
const DEFAULT_CONCRETE_GAMMA_TF_M3 = 2.5;

export interface SlabRibbedDimensions {
  d1M?: number;
  d2M?: number;
  wM?: number;
  hM?: number;
}

export interface SlabWaffleDimensions {
  d1xM?: number;
  d2xM?: number;
  d1yM?: number;
  d2yM?: number;
  wxM?: number;
  wyM?: number;
  hM?: number;
}

export interface BuildSlab43Options {
  /** Beton birim hacim ağırlığı [tf/m³] (varsayılan `2.5`). */
  concreteGammaTfM3?: number;
  /** Döşemeye bağlı Tip-13 boşlukların `nativeId` listesi (`r1Ids`). */
  childHoleNativeIds?: readonly number[];
  /** Çevreleyici sınır kiriş/perde `nativeId` listesi (`r2Ids`). */
  boundaryNativeIds?: readonly number[];
  /** Döşemeye bağlı `DesignAxisEntityV2` listesi. */
  designAxes?: readonly DesignAxisEntityV2[];
  /** İsteğe bağlı nervür diş boyutları. */
  ribbedDimensions?: SlabRibbedDimensions;
  /** İsteğe bağlı kaset diş boyutları. */
  waffleDimensions?: SlabWaffleDimensions;
  /** İsteğe bağlı sonlu eleman genişliği [m] (`cid=10300`, varsayılan `0.40`). */
  feMeshWidthM?: number;
  /** Hareketli yük çarpanı (`cid=10303`, varsayılan `1.0`). */
  liveLoadFactor?: number;
}

interface ResolvedCalcAxis {
  type: 0 | 1 | 2 | 3;
  a: number;
  b: number;
  d: number;
  p0: Point2D;
  p1: Point2D;
  spanM: number;
  spanRatioFactor: number;
  workingWidthLeftM: number;
  workingWidthRightM: number;
}

/** Shoelace formülü ile poligon alanı [m²]. */
export function computePolygonAreaM2(points: readonly Point2D[]): number {
  if (points.length < 3) return 0;
  let sum = 0;
  for (let i = 0; i < points.length; i++) {
    const a = points[i]!;
    const b = points[(i + 1) % points.length]!;
    sum += a.x * b.y - b.x * a.y;
  }
  return Math.abs(sum) * 0.5;
}

export function resolveSlabTypeCode(system: SlabEntityV2["slabSystem"]): 0 | 1 | 2 {
  if (system === "ribbed") return 1;
  if (system === "waffle") return 2;
  return 0;
}

function resolveComboBoxQ(liveTfM2: number): { customQFlag: 0 | 1; qComboIdx: number } {
  if (Math.abs(liveTfM2 - 0.2) < 1e-4) {
    return { customQFlag: 0, qComboIdx: 7 }; // Konut, teras oda ve koridorlar (0.2 tf/m²)
  }
  if (Math.abs(liveTfM2 - 0.5) < 1e-4) {
    return { customQFlag: 0, qComboIdx: 27 }; // Balkon (0.5 tf/m²)
  }
  if (Math.abs(liveTfM2 - 0.15) < 1e-4) {
    return { customQFlag: 0, qComboIdx: 0 }; // Çatı (0.15 tf/m²)
  }
  return { customQFlag: 1, qComboIdx: -1 };
}

function normalizeLineEq(p0: Point2D, p1: Point2D): { a: number; b: number; d: number; len: number } {
  const dx = p1.x - p0.x;
  const dy = p1.y - p0.y;
  const len = Math.hypot(dx, dy);
  if (len < 1e-8) {
    return { a: 0, b: 1, d: -p0.y, len: 0 };
  }
  let a = -dy / len;
  let b = dx / len;
  // Deterministik işaret normalizasyonu (b > 0 veya a > 0)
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

function buildResolvedCalcAxes(
  slab: SlabEntityV2,
  bbox: BoundingBox2D,
  designAxes: readonly DesignAxisEntityV2[],
): [ResolvedCalcAxis, ResolvedCalcAxis] {
  const lx = Math.max(0.1, bbox.maxX - bbox.minX);
  const ly = Math.max(0.1, bbox.maxY - bbox.minY);
  const midX = (bbox.minX + bbox.maxX) * 0.5;
  const midY = (bbox.minY + bbox.maxY) * 0.5;

  const isCantilever =
    slab.slabSystem === "cantilever" ||
    designAxes.some((ax) => ax.rebarMode === "cantilever");
  const isRibbedOrWaffle = slab.slabSystem === "ribbed" || slab.slabSystem === "waffle";

  const axis1Type: 0 | 1 | 2 | 3 = isCantilever ? 2 : isRibbedOrWaffle ? 1 : 0;
  const axis2Type: 0 | 1 | 2 | 3 = isCantilever ? 3 : isRibbedOrWaffle ? 1 : 0;
  const spanRatioFactor = isCantilever ? 10 : isRibbedOrWaffle ? 18 : 30;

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

  const eq1 = normalizeLineEq(ep1.p0, ep1.p1);
  const eq2 = normalizeLineEq(ep2.p0, ep2.p1);

  const ax1: ResolvedCalcAxis = {
    type: axis1Type,
    a: eq1.a,
    b: eq1.b,
    d: eq1.d,
    p0: ep1.p0,
    p1: ep1.p1,
    spanM: eq1.len > 0 ? eq1.len : lx,
    spanRatioFactor,
    workingWidthLeftM: ly * 0.5,
    workingWidthRightM: ly * 0.5,
  };
  const ax2: ResolvedCalcAxis = {
    type: axis2Type,
    a: eq2.a,
    b: eq2.b,
    d: eq2.d,
    p0: ep2.p0,
    p1: ep2.p1,
    spanM: eq2.len > 0 ? eq2.len : ly,
    spanRatioFactor,
    workingWidthLeftM: lx * 0.5,
    workingWidthRightM: lx * 0.5,
  };
  return [ax1, ax2];
}

function writePlainAxisHeader(
  view: DataView,
  axisOffset: number,
  axis: ResolvedCalcAxis,
): void {
  view.setUint32(axisOffset + 0, axis.type, true);
  // Doğru denklemi (a, b, d) ve 4 uç nokta HER İKİ SÜRÜMDE RAW plain IEEE-754 f64!
  view.setFloat64(axisOffset + 8, axis.a, true);
  view.setFloat64(axisOffset + 16, axis.b, true);
  view.setFloat64(axisOffset + 24, axis.d, true);

  const pts4: readonly Point2D[] = [axis.p0, axis.p1, axis.p0, axis.p1];
  for (let k = 0; k < 4; k++) {
    view.setFloat64(axisOffset + 32 + k * 16, pts4[k]!.x, true);
    view.setFloat64(axisOffset + 40 + k * 16, pts4[k]!.y, true);
  }
}

export function buildSlab43Record(
  slab: SlabEntityV2,
  symbol: ElementSymbolEntry,
  encoded: boolean,
  formatVersion: number,
  deterministicSeed: number,
  options: BuildSlab43Options = {},
): Uint8Array {
  const points = slab.contour;
  if (points.length < 3) {
    throw new Error(`Tip-43 döşeme ("${slab.name}") en az 3 poligon köşesi gerektirir.`);
  }

  const bbox = computePointsBbox(points);
  const areaM2 = Math.max(1e-4, computePolygonAreaM2(points));
  const slabType = resolveSlabTypeCode(slab.slabSystem);
  const gammaC = options.concreteGammaTfM3 ?? DEFAULT_CONCRETE_GAMMA_TF_M3;

  const finishTfM2 =
    slab.deadFinishLoadKnM2.state === "known" && Number.isFinite(slab.deadFinishLoadKnM2.value)
      ? Math.max(0, slab.deadFinishLoadKnM2.value / EXACT_TF_TO_KN)
      : 0.15;
  const liveTfM2 =
    slab.liveLoadKnM2.state === "known" && Number.isFinite(slab.liveLoadKnM2.value)
      ? Math.max(0, slab.liveLoadKnM2.value / EXACT_TF_TO_KN)
      : 0.2;
  const deadTfM2 = slab.thicknessM * gammaC + finishTfM2;

  const customGFlag = 1;
  const gComboIdx = -1;
  const { customQFlag, qComboIdx } = resolveComboBoxQ(liveTfM2);

  const [axis1, axis2] = buildResolvedCalcAxes(slab, bbox, options.designAxes ?? []);
  const feMeshWidthM = options.feMeshWidthM ?? 0.4;
  const liveLoadFactor = options.liveLoadFactor ?? 1.0;

  let tail: Uint8Array;
  if (encoded) {
    tail = loadV11SlabTemplate("slabTail");
    const view = new DataView(tail.buffer, tail.byteOffset, tail.byteLength);
    const o = V11_SLAB_TAIL_OFFSETS;

    view.setUint32(o.slabType, slabType, true);
    writeEncodedOrPlainF64(tail, view, o.areaM2, areaM2, true);
    view.setUint32(o.sig43, 43, true);
    view.setUint32(o.tag36, 36, true);

    writeEncodedOrPlainF64(tail, view, o.deadTfM2, deadTfM2, true);
    writeEncodedOrPlainF64(tail, view, o.finishTfM2, finishTfM2, true);
    writeEncodedOrPlainF64(tail, view, o.liveTfM2, liveTfM2, true);
    tail[o.customGFlag] = customGFlag;
    tail[o.customQFlag] = customQFlag;
    view.setInt32(o.gComboIdx, gComboIdx, true);
    view.setInt32(o.qComboIdx, qComboIdx, true);

    if (slabType === 1) {
      const rib = options.ribbedDimensions ?? {};
      writeEncodedOrPlainF64(tail, view, o.nervurD1, rib.d1M ?? 0.4, true);
      writeEncodedOrPlainF64(tail, view, o.nervurD2, rib.d2M ?? 0.4, true);
      writeEncodedOrPlainF64(tail, view, o.nervurW, rib.wM ?? 0.12, true);
      writeEncodedOrPlainF64(tail, view, o.nervurH, rib.hM ?? Math.max(0.32, slab.thicknessM), true);
    } else if (slabType === 2) {
      const waf = options.waffleDimensions ?? {};
      writeEncodedOrPlainF64(tail, view, o.kasetD1x, waf.d1xM ?? 0.4, true);
      writeEncodedOrPlainF64(tail, view, o.kasetD2x, waf.d2xM ?? 0.4, true);
      writeEncodedOrPlainF64(tail, view, o.kasetD1y, waf.d1yM ?? 0.4, true);
      writeEncodedOrPlainF64(tail, view, o.kasetD2y, waf.d2yM ?? 0.4, true);
      writeEncodedOrPlainF64(tail, view, o.kasetWx, waf.wxM ?? 0.12, true);
      writeEncodedOrPlainF64(tail, view, o.kasetWy, waf.wyM ?? 0.12, true);
      writeEncodedOrPlainF64(tail, view, o.kasetH, waf.hM ?? Math.max(0.32, slab.thicknessM), true);
    }

    writeEncodedOrPlainF64(tail, view, o.feMeshWidthM, feMeshWidthM, true);
    writeEncodedOrPlainF64(tail, view, o.liveLoadFactor, liveLoadFactor, true);

    for (const [axOff, ax] of [
      [o.axis1Start, axis1] as const,
      [o.axis2Start, axis2] as const,
    ]) {
      writePlainAxisHeader(view, axOff, ax);
      writeEncodedOrPlainF64(tail, view, axOff + o.axisRel.spanM, ax.spanM, true);
      writeEncodedOrPlainF64(tail, view, axOff + o.axisRel.spanRatioFactor, ax.spanRatioFactor, true);
      writeEncodedOrPlainF64(tail, view, axOff + o.axisRel.workingWidthLeft, ax.workingWidthLeftM, true);
      writeEncodedOrPlainF64(tail, view, axOff + o.axisRel.workingWidthRight, ax.workingWidthRightM, true);
    }

    view.setUint32(o.substreamMagic, formatVersion, true);
  } else {
    // KRİTİK SÖZLEŞME: gerçek v10 a_blok D31 şablonu (4865 B afterColor / 4869 B body)
    tail = loadV10SlabTemplate("slabTail");
    const view = new DataView(tail.buffer, tail.byteOffset, tail.byteLength);
    const o = V10_SLAB_TAIL_OFFSETS;

    view.setUint32(o.slabType, slabType, true);
    writeEncodedOrPlainF64(tail, view, o.areaM2, areaM2, false);
    view.setUint32(o.sig43, 43, true);

    writeEncodedOrPlainF64(tail, view, o.deadTfM2, deadTfM2, false);
    writeEncodedOrPlainF64(tail, view, o.finishTfM2, finishTfM2, false);
    writeEncodedOrPlainF64(tail, view, o.liveTfM2, liveTfM2, false);
    tail[o.customGFlag] = customGFlag;
    tail[o.customQFlag] = customQFlag;
    view.setInt32(o.gComboIdx, gComboIdx, true);
    view.setInt32(o.qComboIdx, qComboIdx, true);

    if (slabType === 1) {
      const rib = options.ribbedDimensions ?? {};
      writeEncodedOrPlainF64(tail, view, o.nervurD1, rib.d1M ?? 0.4, false);
      writeEncodedOrPlainF64(tail, view, o.nervurD2, rib.d2M ?? 0.4, false);
      writeEncodedOrPlainF64(tail, view, o.nervurW, rib.wM ?? 0.12, false);
      writeEncodedOrPlainF64(tail, view, o.nervurH, rib.hM ?? Math.max(0.32, slab.thicknessM), false);
    } else if (slabType === 2) {
      const waf = options.waffleDimensions ?? {};
      writeEncodedOrPlainF64(tail, view, o.kasetD1x, waf.d1xM ?? 0.4, false);
      writeEncodedOrPlainF64(tail, view, o.kasetD2x, waf.d2xM ?? 0.4, false);
      writeEncodedOrPlainF64(tail, view, o.kasetD1y, waf.d1yM ?? 0.4, false);
      writeEncodedOrPlainF64(tail, view, o.kasetD2y, waf.d2yM ?? 0.4, false);
      writeEncodedOrPlainF64(tail, view, o.kasetWx, waf.wxM ?? 0.12, false);
      writeEncodedOrPlainF64(tail, view, o.kasetWy, waf.wyM ?? 0.12, false);
      writeEncodedOrPlainF64(tail, view, o.kasetH, waf.hM ?? Math.max(0.32, slab.thicknessM), false);
    }

    writeEncodedOrPlainF64(tail, view, o.feMeshWidthM, feMeshWidthM, false);
    writeEncodedOrPlainF64(tail, view, o.liveLoadFactor, liveLoadFactor, false);

    for (const [axOff, ax] of [
      [o.axis1Start, axis1] as const,
      [o.axis2Start, axis2] as const,
    ]) {
      writePlainAxisHeader(view, axOff, ax);
      writeEncodedOrPlainF64(tail, view, axOff + o.axisRel.spanRatioFactor, ax.spanRatioFactor, false);
      writeEncodedOrPlainF64(tail, view, axOff + o.axisRel.workingWidthLeft, ax.workingWidthLeftM, false);
      writeEncodedOrPlainF64(tail, view, axOff + o.axisRel.workingWidthRight, ax.workingWidthRightM, false);
    }

    view.setUint32(o.substreamMagic, formatVersion, true);
  }

  return buildNativeCommonRecord({
    primitiveType: PRIMITIVE_SLAB,
    points,
    nativeId: symbol.nativeId,
    nativeZ: slab.topOffsetM,
    width: slab.thicknessM,
    layerId: SLAB_LAYER_ID,
    rotation: 0,
    lateralOffset: 0,
    bbox,
    name: slab.name,
    color: NATIVE_ELEMENT_COLORS.slab,
    encoded,
    deterministicSeed,
    refsList0: [],
    relationsList1: options.childHoleNativeIds ?? [],
    refsList2: options.boundaryNativeIds ?? [],
    extraAttributes: tail,
  });
}
