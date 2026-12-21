/**
 * Tip 6 `IDE_AXIS_ENTITY` Yazıcısı (`writers/axis-6-writer.ts`).
 *
 * Gerçek ideCAD Tip-6 aks grameri:
 * - Ortak geometri başlığı (`primType=6`, `count=2`, `points=[start, end]`, `rotation` derece,
 *   `bbox` ± `0.175 m` balon yarıçapı, `color=999999999`).
 * - Gömülü 0-PII gerçek `345 B` aks kuyruğu:
 *   - v11 (`encoded=true`): `S1_axes` (`480 B` toplam 1-harfli ad için).
 *   - v10 (`encoded=false`): canlı 11.28 doğrulanmış `test_v10_201091_axes_only.ide10`
 *     (`464 B` toplam 1-harfli ad için, düz IEEE-754 f64).
 */

import type { SemanticAxisIR } from "../semantic-ir";
import type { ElementSymbolEntry } from "../symbol-linker";
import { loadV10RecordTemplate } from "../templates/v10-record-templates";
import { loadV11RecordTemplate } from "../templates/v11-record-templates";
import {
  NATIVE_ELEMENT_COLORS,
  buildNativeCommonRecord,
  computePointsBbox,
} from "./common-record";

const PRIMITIVE_AXIS = 6;
const AXIS_BUBBLE_RADIUS_M = 0.175;

function computeAxisAngleDeg(dx: number, dy: number): number {
  if (Math.hypot(dx, dy) < 1e-9) return 0;
  let deg = (Math.atan2(dy, dx) * 180) / Math.PI;
  if (deg < 0) deg += 360;
  if (Math.abs(deg) < 1e-9 || Math.abs(deg - 360) < 1e-9) return 0;
  return deg;
}

export function buildAxis6Record(
  axis: SemanticAxisIR,
  symbol: ElementSymbolEntry,
  encoded: boolean,
  deterministicSeed: number,
): Uint8Array {
  const points = [axis.extendedStart, axis.extendedEnd];
  const bbox = computePointsBbox(points);
  bbox.minX -= AXIS_BUBBLE_RADIUS_M;
  bbox.minY -= AXIS_BUBBLE_RADIUS_M;
  bbox.maxX += AXIS_BUBBLE_RADIUS_M;
  bbox.maxY += AXIS_BUBBLE_RADIUS_M;

  const angleDeg = computeAxisAngleDeg(
    axis.extendedEnd.x - axis.extendedStart.x,
    axis.extendedEnd.y - axis.extendedStart.y,
  );

  // Gerçek 345 B ideCAD aks kuyruğu (v11 Blowfish / v10 düz IEEE-754)
  const tail = encoded
    ? loadV11RecordTemplate("axisTail")
    : loadV10RecordTemplate("axisTail");

  return buildNativeCommonRecord({
    primitiveType: PRIMITIVE_AXIS,
    points,
    nativeId: symbol.nativeId,
    nativeZ: 0,
    width: 0,
    layerId: symbol.layerId,
    rotation: angleDeg,
    lateralOffset: 0,
    bbox,
    name: axis.name,
    color: NATIVE_ELEMENT_COLORS.axis,
    encoded,
    deterministicSeed,
    extraAttributes: tail,
  });
}
