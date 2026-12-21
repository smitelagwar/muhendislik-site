/**
 * Tip-13 Döşeme Boşluğu (`IDE_SLAB_HOLE_ENTITY`, `primitiveType = 13`, `layer = 66`)
 * Çift-Format Yazıcısı (`writers/slab-hole-13-writer.ts`).
 *
 * Kanıtlı Faz 4 + Faz 9 Grameri (`FAZ4-DOSEME-BAND-YUK-GRAMER.md` §3 & `T-F9-1-METRAJ-PARITE-RAPORU.md` §1.3):
 * - `r0Len = 0` (`392 B` v11 / `368 B` v10, 4 köşe; N >= 3 köşe için dinamik!)
 * - Ortak başlık poligon köşeleri: `opening.polygonM` (`+8 .. +8+16N`)
 * - Kuyruk iç kontur yapısı (`afterColor` başlangıcına göre, hem v11 hem v10):
 *   - `+0..+32` (`33 B`): Sabit şablon başlığı
 *   - `+33` (`u32`): İç kontur köşe sayısı `N = opening.polygonM.length`
 *   - `+37 .. +37+16N`: `N` adet `(x, y)` düz LE IEEE-754 `f64` gerçek boşluk köşesi [m]
 *   - `+37+16N .. +37+24N`: `N` adet köşe kotu (`0.0`, v11 `f64_bf` / v10 `f64_le`)
 *   - `+37+24N` (`u32`): Kenar sayısı `N`
 *   - `+41+24N .. +41+40N`: `N` adet `16 B` kapalı kenar (`[u32 0][u32 2][u32 i][u32 (i+1)%N]`)
 *   - `+41+40N`: `sig13` donatı kuyruğu (`N=4` iken `+201` = `relNameEnd + 205`):
 *     - v11 (`21 B`): `[u32 13][u8 active][u32 mode=1][f64_bf diaM][u32 count]`
 *     - v10 (`13 B`): `[u32 13][u8 active][u32 diaMm][u32 count]`
 * - Çift yönlü sahip bağı (ZORUNLU):
 *   - Sahip Tip-43 döşeme/radye: `r1Ids.push(hole.nativeId)`
 *   - Tip-13 boşluk: `r2Ids = [hostSlabNativeId]` (`r2Len = 1`)
 */

import type { HorizontalOpeningEntityV2 } from "../../document-v2";
import type { ElementSymbolEntry } from "../symbol-linker";
import { loadV10SlabTemplate } from "../templates/v10-slab-templates";
import { loadV11SlabTemplate } from "../templates/v11-slab-templates";
import {
  NATIVE_ELEMENT_COLORS,
  buildNativeCommonRecord,
  computePointsBbox,
  writeEncodedOrPlainF64,
} from "./common-record";

const PRIMITIVE_SLAB_HOLE = 13;
const SLAB_HOLE_LAYER_ID = 66;
const SLAB_HOLE_HEADER_PREFIX_BYTES = 33;

export function buildSlabHole13Record(
  opening: HorizontalOpeningEntityV2,
  symbol: ElementSymbolEntry,
  hostSlabNativeId: number,
  encoded: boolean,
  deterministicSeed: number,
): Uint8Array {
  if (opening.ownerKind !== "slab" && opening.ownerKind !== "raft") {
    throw new Error(`Tip-13 boşluk yazıcısı yalnızca slab veya raft boşlukları içindir (${opening.ownerKind}).`);
  }
  const poly = opening.polygonM;
  if (poly.length < 3) {
    throw new Error(`Tip-13 döşeme boşluğu ("${opening.name}") en az 3 poligon köşesi gerektirir.`);
  }

  const bbox = computePointsBbox(poly);
  const active = opening.openingRebar.enabled ? 1 : 0;
  const barDiaMm =
    Number.isFinite(opening.openingRebar.barDiameterMm) && opening.openingRebar.barDiameterMm >= 6
      ? Math.round(opening.openingRebar.barDiameterMm)
      : 12;
  const barCount =
    Number.isFinite(opening.openingRebar.barCountPerSide) && opening.openingRebar.barCountPerSide >= 1
      ? Math.round(opening.openingRebar.barCountPerSide)
      : 2;

  const baseTpl = encoded
    ? loadV11SlabTemplate("slabHoleTail")
    : loadV10SlabTemplate("slabHoleTail");
  const n = poly.length;
  const sig13Bytes = encoded ? 21 : 13;
  // 33 B başlık + 4 B vertexCount + 16*N (plain f64 xy) + 8*N (vertexZ) + 4 B edgeCount + 16*N (edges) + sig13
  const tailLen = SLAB_HOLE_HEADER_PREFIX_BYTES + 4 + n * 16 + n * 8 + 4 + n * 16 + sig13Bytes;
  const tail = new Uint8Array(tailLen);
  const view = new DataView(tail.buffer, tail.byteOffset, tail.byteLength);

  // 1. 33 B sabit başlık (şablondan 0-PII kopya)
  tail.set(baseTpl.subarray(0, SLAB_HOLE_HEADER_PREFIX_BYTES), 0);

  // 2. İç poligon köşeleri: hem v11 hem v10'da DÜZ LE IEEE-754 f64 (metre)
  let cur = SLAB_HOLE_HEADER_PREFIX_BYTES;
  view.setUint32(cur, n, true);
  cur += 4;
  for (let i = 0; i < n; i++) {
    const pt = poly[i]!;
    view.setFloat64(cur, pt.x, true);
    view.setFloat64(cur + 8, pt.y, true);
    cur += 16;
  }

  // 3. Köşe kotları (N × f64 = 0.0; v11 Blowfish, v10 düz LE)
  for (let i = 0; i < n; i++) {
    writeEncodedOrPlainF64(tail, view, cur, 0, encoded);
    cur += 8;
  }

  // 4. Kapalı kenar zinciri (`[u32 N]` + `N × [u32 0, u32 2, u32 i, u32 (i+1)%N]`)
  view.setUint32(cur, n, true);
  cur += 4;
  for (let i = 0; i < n; i++) {
    view.setUint32(cur + 0, 0, true);
    view.setUint32(cur + 4, 2, true);
    view.setUint32(cur + 8, i, true);
    view.setUint32(cur + 12, (i + 1) % n, true);
    cur += 16;
  }

  // 5. `sig13` boşluk donatı kuyruğu
  if (encoded) {
    view.setUint32(cur + 0, 13, true);
    tail[cur + 4] = active;
    view.setUint32(cur + 5, 1, true);
    writeEncodedOrPlainF64(tail, view, cur + 9, barDiaMm / 1000, true);
    view.setUint32(cur + 17, barCount, true);
  } else {
    view.setUint32(cur + 0, 13, true);
    tail[cur + 4] = active;
    view.setUint32(cur + 5, barDiaMm, true);
    view.setUint32(cur + 9, barCount, true);
  }

  return buildNativeCommonRecord({
    primitiveType: PRIMITIVE_SLAB_HOLE,
    points: poly,
    nativeId: symbol.nativeId,
    nativeZ: 0,
    width: 0,
    layerId: SLAB_HOLE_LAYER_ID,
    rotation: 0,
    lateralOffset: 0,
    bbox,
    name: "",
    color: NATIVE_ELEMENT_COLORS.slabHole,
    encoded,
    deterministicSeed,
    refsList0: [],
    relationsList1: [],
    refsList2: [hostSlabNativeId],
    extraAttributes: tail,
  });
}
