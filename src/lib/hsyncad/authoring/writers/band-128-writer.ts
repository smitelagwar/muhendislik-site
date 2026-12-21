/**
 * `BAND` Bant Kiriş (`primitiveType = 128`, `layer = 69`, `Δ = 0` FEM)
 * Çift-Format Yazıcısı (`writers/band-128-writer.ts`).
 *
 * Kanıtlı Faz 4 Grameri (`FAZ4-DOSEME-BAND-YUK-GRAMER.md` §4 & `faz4-grammar.json`):
 * - `r0Len = 0` (`315 B` v11 / `279 B` v10 `"BAND02"` için)
 * - `width = band.bM` (`0.45 m` -> v11 `1.35`, v10 `0.45`)
 * - `lateralOffset = band.bM / 2` (merkez eksen hizası; `computeLineFootprint` ile tam bbox)
 * - DİKKAT (v11 donatı sırası):
 *   - `relNameEnd +146` (`tail +142`): `f64_bf rebarDiaM` (`0.014 = Ø14`)
 *   - `relNameEnd +154` (`tail +150`): `f64_bf stirrupSpacingM` (`0.15 = 15 cm` — ÇAPTAN ÖNCE!)
 *   - `relNameEnd +162` (`tail +158`): `u32 isUStirrup` (`0 = Kapalı`, `1 = U Tipi`)
 *   - `relNameEnd +166` (`tail +162`): `f64_bf stirrupDiaM` (`0.008 = Ø8`)
 * - v10 donatı sırası:
 *   - `relNameEnd +142` (`tail +138`): `u32 rebarDiaMm` (`14`)
 *   - `relNameEnd +146` (`tail +142`): `u32 stirrupDiaMm` (`8`)
 *   - `relNameEnd +150` (`tail +146`): `f64_le stirrupSpacingM` (`0.15`)
 */

import type { BandBeamEntityV2 } from "../../document-v2";
import type { ElementSymbolEntry } from "../symbol-linker";
import {
  V10_BAND_TAIL_OFFSETS,
  loadV10SlabTemplate,
} from "../templates/v10-slab-templates";
import {
  V11_BAND_TAIL_OFFSETS,
  loadV11SlabTemplate,
} from "../templates/v11-slab-templates";
import {
  NATIVE_ELEMENT_COLORS,
  buildNativeCommonRecord,
  computeLineFootprint,
  computePointsBbox,
  writeEncodedOrPlainF64,
} from "./common-record";

const PRIMITIVE_BAND_BEAM = 128;
const BAND_LAYER_ID = 69;

export interface BuildBand128Options {
  rebarCount?: number;
  rebarDiaMm?: number;
  stirrupDiaMm?: number;
  stirrupSpacingM?: number;
  rightContinuity?: boolean;
}

export function buildBand128Record(
  band: BandBeamEntityV2,
  symbol: ElementSymbolEntry,
  encoded: boolean,
  deterministicSeed: number,
  options: BuildBand128Options = {},
): Uint8Array {
  const lateralOffset = band.bM * 0.5;
  const footprint = computeLineFootprint(band.start, band.end, band.bM, lateralOffset);
  const bbox = computePointsBbox(footprint);

  const isInnerBand = band.bandType === "inner" ? 1 : 0;
  const isUStirrup = band.bandType === "uType" ? 1 : 0;
  const rebarCount = Math.max(1, Math.round(options.rebarCount ?? 5));
  const rebarDiaMm = Math.max(8, Math.round(options.rebarDiaMm ?? 14));
  const stirrupDiaMm = Math.max(6, Math.round(options.stirrupDiaMm ?? 8));
  const stirrupSpacingM = options.stirrupSpacingM ?? 0.15;
  const rightContinuity = options.rightContinuity === false ? 0 : 1;

  let tail: Uint8Array;
  if (encoded) {
    tail = loadV11SlabTemplate("bandTail");
    const view = new DataView(tail.buffer, tail.byteOffset, tail.byteLength);
    const o = V11_BAND_TAIL_OFFSETS;

    tail[o.isInnerBand] = isInnerBand;
    view.setUint32(o.rebarCount, rebarCount, true);
    view.setUint32(o.mode, 1, true);
    writeEncodedOrPlainF64(tail, view, o.rebarDiaM, rebarDiaMm / 1000, true);
    // DİKKAT: v11'de etriye aralığı (+150) etriye çapından (+162) ÖNCE gelir!
    writeEncodedOrPlainF64(tail, view, o.stirrupSpacingM, stirrupSpacingM, true);
    view.setUint32(o.isUStirrup, isUStirrup, true);
    writeEncodedOrPlainF64(tail, view, o.stirrupDiaM, stirrupDiaMm / 1000, true);
    view.setUint32(o.rightContinuity, rightContinuity, true);
  } else {
    tail = loadV10SlabTemplate("bandTail");
    const view = new DataView(tail.buffer, tail.byteOffset, tail.byteLength);
    const o = V10_BAND_TAIL_OFFSETS;

    tail[o.isInnerBand] = isInnerBand;
    view.setUint32(o.rebarCount, rebarCount, true);
    view.setUint32(o.rebarDiaMm, rebarDiaMm, true);
    view.setUint32(o.stirrupDiaMm, stirrupDiaMm, true);
    writeEncodedOrPlainF64(tail, view, o.stirrupSpacingM, stirrupSpacingM, false);
  }

  return buildNativeCommonRecord({
    primitiveType: PRIMITIVE_BAND_BEAM,
    points: [band.start, band.end],
    nativeId: symbol.nativeId,
    nativeZ: 0,
    width: band.bM,
    layerId: BAND_LAYER_ID,
    rotation: 0,
    lateralOffset,
    bbox,
    name: band.name,
    color: NATIVE_ELEMENT_COLORS.band,
    encoded,
    deterministicSeed,
    refsList0: [],
    relationsList1: [],
    refsList2: [],
    extraAttributes: tail,
  });
}
