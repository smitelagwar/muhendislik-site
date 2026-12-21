/**
 * Ortak İkili Geometri Kaydı Yazıcısı (`writers/common-record.ts`).
 *
 * Hem v10 (`encoded=false`, düz LE `f64`, OPAK-16B yok) hem v11
 * (`encoded=true`, alan bazlı Blowfish ECB `encodeIdeFloat64`, `nativeZ × 2`,
 * `width × 3`, deterministik 16B `OPAK-16B`) taşıyıcı sözleşmelerini birebir yazar.
 */

import type { Point2D } from "../../document-v2";
import { encodeIdeFloat64 } from "../../ide-import/numeric-codec";
import { encodeStrictCp1254NulString } from "../relocation-engine";

export interface BoundingBox2D {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

export interface NativeCommonRecordParams {
  primitiveType: number;
  points: readonly Point2D[];
  nativeId: number;
  nativeZ: number;
  width: number;
  layerId: number;
  rotation: number;
  lateralOffset: number;
  bbox: BoundingBox2D;
  name: string;
  color: number;
  encoded: boolean;
  deterministicSeed: number;
  refsList0?: readonly number[];
  relationsList1?: readonly number[];
  refsList2?: readonly number[];
  extraAttributes?: Uint8Array;
}

export const NATIVE_ELEMENT_COLORS = {
  axis: 999999999,
  column: 1000000004,
  beam: 1000000001,
  wall: 1000000002,
  wallOpening: 1000000003,
  slab: 999999995,
  slabHole: 1000000001,
  band: 1000000001,
  lineLoad: 1000000003,
  raftEdge: 999999996,
  raft: 999999995,
  continuousFooting: 999999996,
  padFooting: 1000000001,
  tieBeam: 1000000001,
  stair: 1000000003,
} as const;

/** Katman listesi bitiş imzası: her katın `+17 B` sonrası `u32 elemCount` sayacıdır. */
export const LAYER_END_SIGNATURE = new Uint8Array([
  0x81, 0x18, 0x00, 0x00, 0xf7, 0x8f, 0x00, 0x00, 0x4f, 0x00, 0x00, 0x00,
]);

export function findAllByteSequences(
  bytes: Uint8Array,
  pattern: Uint8Array,
  from = 0,
  to = bytes.length,
): number[] {
  const out: number[] = [];
  const limit = Math.min(bytes.length, to) - pattern.length;
  outer: for (let i = Math.max(0, from); i <= limit; i++) {
    for (let j = 0; j < pattern.length; j++) {
      if (bytes[i + j] !== pattern[j]) continue outer;
    }
    out.push(i);
  }
  return out;
}

export function writeEncodedOrPlainF64(
  target: Uint8Array,
  view: DataView,
  offset: number,
  value: number,
  encoded: boolean,
): void {
  if (encoded) {
    target.set(encodeIdeFloat64(value), offset);
  } else {
    view.setFloat64(offset, value, true);
  }
}

export function computePointsBbox(points: readonly Point2D[]): BoundingBox2D {
  if (points.length === 0) {
    return { minX: 0, minY: 0, maxX: 0, maxY: 0 };
  }
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const pt of points) {
    if (pt.x < minX) minX = pt.x;
    if (pt.y < minY) minY = pt.y;
    if (pt.x > maxX) maxX = pt.x;
    if (pt.y > maxY) maxY = pt.y;
  }
  return { minX, minY, maxX, maxY };
}

export function computeLineFootprint(
  start: Point2D,
  end: Point2D,
  width: number,
  lateralOffset: number,
): Point2D[] {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const len = Math.hypot(dx, dy);
  if (len < 1e-8 || width <= 0) return [start, end];
  const nx = -dy / len;
  const ny = dx / len;
  const left = lateralOffset;
  const right = left - width;
  return [
    { x: start.x + nx * right, y: start.y + ny * right },
    { x: end.x + nx * right, y: end.y + ny * right },
    { x: end.x + nx * left, y: end.y + ny * left },
    { x: start.x + nx * left, y: start.y + ny * left },
  ];
}

/** v11 OPAK-16B (`4 × u32`) için deterministik, tekrar üretilebilir değerler (O10). */
function deterministicOpaque16(seed: number, nativeId: number): [number, number, number, number] {
  let x = (seed ^ Math.imul(nativeId, 0x9e3779b1)) >>> 0;
  const next = (): number => {
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    return x >>> 0;
  };
  return [next(), next(), next(), next()];
}

export function buildNativeCommonRecord(params: NativeCommonRecordParams): Uint8Array {
  const count = params.points.length;
  const list0 = params.refsList0 ?? [];
  const list1 = params.relationsList1 ?? [];
  const list2 = params.refsList2 ?? [];
  const pad16Len = params.encoded ? 16 : 0;
  const nameBytes = encodeStrictCp1254NulString(params.name);
  const extraLen = params.extraAttributes?.byteLength ?? 0;

  const geomSize =
    8 +
    count * 16 +
    24 + // nativeId(4) + nativeZ(8) + width(8) + layerId(4)
    4 + list0.length * 4 +
    pad16Len +
    8 + // rotation
    4 + list1.length * 4 +
    4 + list2.length * 4 +
    8; // lateralOffset

  const totalSize = geomSize + 16 + 1 + nameBytes.byteLength + 4 + extraLen;
  const out = new Uint8Array(totalSize);
  const view = new DataView(out.buffer);
  let off = 0;

  // 1. Tür kodu ve nokta sayısı
  view.setUint32(off, params.primitiveType, true);
  off += 4;
  view.setUint32(off, count, true);
  off += 4;

  // 2. Nokta çiftleri (v10 düz f64, v11 Blowfish f64)
  for (const pt of params.points) {
    writeEncodedOrPlainF64(out, view, off, pt.x, params.encoded);
    off += 8;
    writeEncodedOrPlainF64(out, view, off, pt.y, params.encoded);
    off += 8;
  }

  // 3. Kuyruk: nativeId, nativeZ (v11 ×2), width (v11 ×3), layerId
  view.setUint32(off, params.nativeId, true);
  off += 4;
  writeEncodedOrPlainF64(out, view, off, params.nativeZ * (params.encoded ? 2 : 1), params.encoded);
  off += 8;
  writeEncodedOrPlainF64(out, view, off, params.width * (params.encoded ? 3 : 1), params.encoded);
  off += 8;
  view.setUint32(off, params.layerId, true);
  off += 4;

  // 4. Referans listesi 0
  view.setUint32(off, list0.length, true);
  off += 4;
  for (const ref of list0) {
    view.setUint32(off, ref, true);
    off += 4;
  }

  // 5. v11 OPAK-16B (V-ENCODED kuralı)
  if (params.encoded) {
    const [o0, o1, o2, o3] = deterministicOpaque16(params.deterministicSeed, params.nativeId);
    view.setUint32(off, o0, true);
    view.setUint32(off + 4, o1, true);
    view.setUint32(off + 8, o2, true);
    view.setUint32(off + 12, o3, true);
    off += 16;
  }

  // 6. Rotasyon
  writeEncodedOrPlainF64(out, view, off, params.rotation, params.encoded);
  off += 8;

  // 7. Referans listesi 1 (ilişkiler: saplama/bağlantı nativeId'leri)
  view.setUint32(off, list1.length, true);
  off += 4;
  for (const ref of list1) {
    view.setUint32(off, ref, true);
    off += 4;
  }

  // 8. Referans listesi 2
  view.setUint32(off, list2.length, true);
  off += 4;
  for (const ref of list2) {
    view.setUint32(off, ref, true);
    off += 4;
  }

  // 9. Yanal ofset (lateralOffset)
  writeEncodedOrPlainF64(out, view, off, params.lateralOffset, params.encoded);
  off += 8;

  // 10. BBox (4 × düz f32 — OPAK-BBOX-F32: Blowfish uygulanmaz!)
  view.setFloat32(off, params.bbox.minX, true);
  view.setFloat32(off + 4, params.bbox.minY, true);
  view.setFloat32(off + 8, params.bbox.maxX, true);
  view.setFloat32(off + 12, params.bbox.maxY, true);
  off += 16;

  // 11. Dize bayrağı (0x00) + CP1254 ad
  out[off] = 0x00;
  off += 1;
  out.set(nameBytes, off);
  off += nameBytes.byteLength;

  // 12. Renk (u32 ~ 1,000,000,000)
  view.setUint32(off, params.color, true);
  off += 4;

  // 13. Ek öznitelikler
  if (params.extraAttributes && extraLen > 0) {
    out.set(params.extraAttributes, off);
  }

  return out;
}

export function concatUint8Arrays(chunks: readonly Uint8Array[]): Uint8Array {
  let total = 0;
  for (const c of chunks) total += c.byteLength;
  const out = new Uint8Array(total);
  let pos = 0;
  for (const c of chunks) {
    out.set(c, pos);
    pos += c.byteLength;
  }
  return out;
}
