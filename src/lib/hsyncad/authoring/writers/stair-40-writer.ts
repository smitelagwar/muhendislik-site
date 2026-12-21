/**
 * Tip-40 Merdiven (`IDE_STAIR_ENTITY`, `primitiveType = 40`, `layer = 1`)
 * Çift-Format (`v11` Blowfish ECB `>=211009` & `v10 201091` düz IEEE-754 LE) İkili Yazıcısı (`writers/stair-40-writer.ts`).
 *
 * Kanıtlı Faz 5 (v11) & Faz 9 (v10) Grameri:
 * - v11 (`encoded=true`): F9-temiz 0-PII şablon (`M01` 0 aks -> `6919 B`; `N` aks -> `6919 + N × 472 B`),
 *   `THICK @644`, 12 kenar mesnet, 3 alan FE ağı, `axisCount @5790`, `rotationDeg @postAxes+65`,
 *   `substreamMagic @postAxes+952`, `cid=2323 @recordEnd-1`.
 * - v10 (`encoded=false`, `faz9-grammar.json` + Faz 9C): F9-temiz 0-PII `395.650 B` `afterColor`
 *   (`B_BLOK_IDE10_94_REF` M131 kompakt U-tipi 2.60×2.20 m -> 201091), `THICK @627`, `heightM @667`,
 *   10 kenar mesnet (`@2955..3423`, `u8` mode `@dist-8` ile `dist-6..-3` döşeme/kiriş/perde/temel bağları korunur),
 *   alan FE ağı (`@4423`) ve hareketli yük (`@4523`), `rotationDeg @381513`, `substreamMagic @395595` (`formatVersion`).
 */

import {
  EXACT_TF_TO_KN,
  type DesignAxisEntityV2,
  type StairEntityV2,
} from "../../document-v2";
import type { ElementSymbolEntry } from "../symbol-linker";
import {
  V10_STAIR_40_OFFSETS,
  loadV10FoundationTemplate,
} from "../templates/v10-foundation-templates";
import {
  V11_STAIR_40_OFFSETS,
  V11_STAIR_AXIS_472_OFFSETS,
  loadV11FoundationStairTemplate,
} from "../templates/v11-foundation-stair-templates";
import {
  NATIVE_ELEMENT_COLORS,
  buildNativeCommonRecord,
  concatUint8Arrays,
  writeEncodedOrPlainF64,
  type BoundingBox2D,
} from "./common-record";

const PRIMITIVE_STAIR = 40;
const STAIR_LAYER_ID = 1;
const STAIR_MAX_DESIGN_AXES = 6;

export interface StairAxis472Override {
  /** Aks uç noktaları (`p0 -> p1`, merdiven yerel veya plan koordinatı [m]). */
  p0: { x: number; y: number };
  p1: { x: number; y: number };
  /** `cid=2298`: Sadece kendi alanı için (`false = 0`, `true = 1`). */
  ownAreaOnly2298?: boolean;
}

export interface BuildStair40Options {
  /** Üst/taban kot ofseti [m] (varsayılan `0.0`). */
  topOffsetM?: number;
  /** Kat yüksekliği [m] (`v10` M131 `MERDİVEN YÜKSEKLİĞİ @667` parametrik kot uyumu için). */
  floorHeightM?: number;
  /** Kenar mesnetleme uzaklığı [m] (varsayılan `0.25`). */
  supportDistanceM?: number;
  /** Alan FE ağ genişliği [m] (varsayılan `0.25`). */
  feMeshWidthM?: number;
  /** Merdivene bağlı `DesignAxisEntityV2` listesi (en çok 6 aks). */
  designAxes?: readonly DesignAxisEntityV2[];
  /** Doğrudan aks özelleştirmeleri (ör. `ownAreaOnly2298` test/üretim ayarı). */
  axisOverrides?: readonly StairAxis472Override[];
}

function buildStairBbox(
  originX: number,
  originY: number,
  rotRad: number,
  encoded: boolean,
): BoundingBox2D {
  // v11 M01 yerel zarfı: [-1.70..1.20] x [-0.12..3.16]
  // v10 M131 kompakt U-tipi yerel zarfı (W=1.20, L1=1.00, L2=0.20, L3=1.20 + korkuluk): [-2.70..0.10] x [-0.10..2.30]
  const corners: ReadonlyArray<readonly [number, number]> = encoded
    ? [
        [-1.7, -0.12],
        [1.2, -0.12],
        [1.2, 3.16],
        [-1.7, 3.16],
        [0, 0],
      ]
    : [
        [-2.7, -0.1],
        [0.1, -0.1],
        [0.1, 2.3],
        [-2.7, 2.3],
        [0, 0],
      ];
  const cos = Math.cos(rotRad);
  const sin = Math.sin(rotRad);
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const [lx, ly] of corners) {
    const wx = originX + lx * cos - ly * sin;
    const wy = originY + lx * sin + ly * cos;
    if (wx < minX) minX = wx;
    if (wy < minY) minY = wy;
    if (wx > maxX) maxX = wx;
    if (wy > maxY) maxY = wy;
  }
  return { minX, minY, maxX, maxY };
}

function buildStairAxis472Block(
  index: number,
  spec: StairAxis472Override,
): Uint8Array {
  const block = loadV11FoundationStairTemplate("stairAxis472");
  const view = new DataView(block.buffer, block.byteOffset, block.byteLength);
  const o = V11_STAIR_AXIS_472_OFFSETS;

  view.setUint32(o.serial, 55 + index * 3, true);
  // RAW PLAIN IEEE-754 f64 uç noktalar (`@12..43`)
  view.setFloat64(o.endpointsPlain + 0, spec.p0.x, true);
  view.setFloat64(o.endpointsPlain + 8, spec.p0.y, true);
  view.setFloat64(o.endpointsPlain + 16, spec.p1.x, true);
  view.setFloat64(o.endpointsPlain + 24, spec.p1.y, true);
  block[o.ownAreaOnly2298] = spec.ownAreaOnly2298 ? 1 : 0;

  return block;
}

export function buildStair40Record(
  stair: StairEntityV2,
  symbol: ElementSymbolEntry,
  encoded: boolean,
  formatVersion: number,
  deterministicSeed: number,
  options: BuildStair40Options = {},
): Uint8Array {
  if (!Number.isFinite(stair.slabThicknessM) || stair.slabThicknessM <= 0 || stair.slabThicknessM > 5) {
    throw new Error(`Tip-40 merdiven ("${stair.name}") kalınlığı geçersiz (${stair.slabThicknessM} m).`);
  }

  const defaultMode = stair.analysisMode === "independent" ? 1 : 0;
  const supportDistM =
    options.supportDistanceM !== undefined && options.supportDistanceM >= 0
      ? options.supportDistanceM
      : 0.25;
  const edgeSupportByIdx = new Map(stair.edgeSupports.map((es) => [es.edgeIndex, es]));
  const feMeshM = options.feMeshWidthM ?? 0.25;
  const firstKnownLive = stair.areas.find(
    (a) => a.liveLoadKnM2.state === "known" && Number.isFinite(a.liveLoadKnM2.value),
  );
  const rotRad = Number.isFinite(stair.rotationRad) ? stair.rotationRad : 0;
  const rotDeg = (rotRad * 180) / Math.PI;
  const bbox = buildStairBbox(stair.origin.x, stair.origin.y, rotRad, encoded);

  let fullTail: Uint8Array;

  if (encoded) {
    const baseTail = loadV11FoundationStairTemplate("stair40Tail");
    const o = V11_STAIR_40_OFFSETS;

    // 1. Ön gövde (`0 .. axisCount` = 5790 B) yamaları
    const preAxes = new Uint8Array(baseTail.subarray(0, o.axisCount));
    const preView = new DataView(preAxes.buffer, preAxes.byteOffset, preAxes.byteLength);

    // THICK kalınlık (`0.15 m`)
    writeEncodedOrPlainF64(preAxes, preView, o.thicknessM, stair.slabThicknessM, true);

    // 12 kenar mesnet (`u8 mode @dist-8`, `dist @dist = 0.25 m`; `dist-6..-3` döşeme/kiriş/perde/temel bağ bayrakları korunur!)
    for (let i = 0; i < o.edgeSupportDistOffsets.length; i++) {
      const distOff = o.edgeSupportDistOffsets[i]!;
      const override = edgeSupportByIdx.get(i);
      const mode = override
        ? override.condition === "free"
          ? 1
          : 0
        : defaultMode;
      preAxes[distOff + o.edgeSupportModeDelta] = mode & 0xff;
      writeEncodedOrPlainF64(preAxes, preView, distOff, supportDistM, true);
    }

    // 3 alan FE ağ genişliği ve hareketli yük (`kgf/m²`)
    for (const feOff of o.areaFeMeshOffsets) {
      writeEncodedOrPlainF64(preAxes, preView, feOff, feMeshM, true);
    }
    if (firstKnownLive && firstKnownLive.liveLoadKnM2.state === "known") {
      const liveKgfM2 = Math.max(0, (firstKnownLive.liveLoadKnM2.value / EXACT_TF_TO_KN) * 1000);
      writeEncodedOrPlainF64(preAxes, preView, o.areaLiveLoadKgfM2, liveKgfM2, true);
    }

    // 2. Hesap aksları (`[u32 count][count × 472 B]`, en çok 6 aks)
    const resolvedAxisSpecs: StairAxis472Override[] = [];
    if (options.axisOverrides && options.axisOverrides.length > 0) {
      for (const item of options.axisOverrides.slice(0, STAIR_MAX_DESIGN_AXES)) {
        resolvedAxisSpecs.push(item);
      }
    } else if (options.designAxes && options.designAxes.length > 0) {
      const sortedAxes = [...options.designAxes]
        .sort((a, b) => a.axisIndex - b.axisIndex)
        .slice(0, STAIR_MAX_DESIGN_AXES);
      for (const ax of sortedAxes) {
        const p0 = ax.pointsM[0] ?? { x: 0, y: 0 };
        const p1 = ax.pointsM[ax.pointsM.length - 1] ?? { x: 1, y: 0 };
        resolvedAxisSpecs.push({
          p0,
          p1,
          ownAreaOnly2298: ax.rebarMode === "cantilever",
        });
      }
    }

    const axisCountBuf = new Uint8Array(4);
    new DataView(axisCountBuf.buffer).setUint32(0, resolvedAxisSpecs.length, true);
    const axisChunks = resolvedAxisSpecs.map((spec, idx) => buildStairAxis472Block(idx, spec));

    // 3. Kuyruk (`axisCount + 4 .. end` = 1004 B): `rotationDeg`, `substreamMagic`, `cid=2323 @recordEnd-1`
    const postAxes = new Uint8Array(baseTail.subarray(o.axisCount + 4));
    const postView = new DataView(postAxes.buffer, postAxes.byteOffset, postAxes.byteLength);

    writeEncodedOrPlainF64(postAxes, postView, o.rotationDegFromPostAxes, rotDeg, true);
    postView.setUint32(o.substreamMagicFromPostAxes, formatVersion, true);
    postAxes[o.smartConnect2323FromPostAxes] = stair.smartConnect2323 ? 1 : 0;

    fullTail = concatUint8Arrays([preAxes, axisCountBuf, ...axisChunks, postAxes]);
  } else {
    // v10 (`201091`) yerel F9-temiz 0-PII 395.650 B kompakt U-tipi (`B_BLOK M131`) merdiven kuyruğu
    const tail = loadV10FoundationTemplate("stair40Tail");
    const view = new DataView(tail.buffer, tail.byteOffset, tail.byteLength);
    const o = V10_STAIR_40_OFFSETS;

    writeEncodedOrPlainF64(tail, view, o.thicknessM, stair.slabThicknessM, false);
    if (
      options.floorHeightM !== undefined &&
      Number.isFinite(options.floorHeightM) &&
      options.floorHeightM > 0.5 &&
      options.floorHeightM <= 10
    ) {
      writeEncodedOrPlainF64(tail, view, o.heightM, options.floorHeightM, false);
    }

    // 10 kenar mesnet (`u8 mode @dist-8`; `dist-6..-3 = 01 01 01 01` döşeme/kiriş/perde/temel bağ bayrakları korunur!)
    for (let i = 0; i < o.edgeSupportDistOffsets.length; i++) {
      const distOff = o.edgeSupportDistOffsets[i]!;
      const override = edgeSupportByIdx.get(i);
      const mode = override
        ? override.condition === "free"
          ? 1
          : 0
        : defaultMode;
      tail[distOff + o.edgeSupportModeDelta] = mode & 0xff;
      writeEncodedOrPlainF64(tail, view, distOff, supportDistM, false);
    }

    for (const feOff of o.areaFeMeshOffsets) {
      writeEncodedOrPlainF64(tail, view, feOff, feMeshM, false);
    }
    if (firstKnownLive && firstKnownLive.liveLoadKnM2.state === "known") {
      const liveKgfM2 = Math.max(0, (firstKnownLive.liveLoadKnM2.value / EXACT_TF_TO_KN) * 1000);
      for (const liveOff of o.areaLiveLoadKgfM2Offsets) {
        writeEncodedOrPlainF64(tail, view, liveOff, liveKgfM2, false);
      }
    }

    writeEncodedOrPlainF64(tail, view, o.rotationDeg, rotDeg, false);
    view.setUint32(o.substreamMagic, formatVersion, true);
    fullTail = tail;
  }

  return buildNativeCommonRecord({
    primitiveType: PRIMITIVE_STAIR,
    points: [stair.origin],
    nativeId: symbol.nativeId,
    nativeZ: options.topOffsetM ?? 0,
    width: 0,
    layerId: STAIR_LAYER_ID,
    rotation: 0,
    lateralOffset: 0,
    bbox,
    name: stair.name,
    color: NATIVE_ELEMENT_COLORS.stair,
    encoded,
    deterministicSeed,
    refsList0: [],
    relationsList1: [],
    refsList2: [],
    extraAttributes: fullTail,
  });
}
