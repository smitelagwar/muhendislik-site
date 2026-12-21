/**
 * Tekil Temel (`IDE_SINGULAR_FOUNDATION_ENTITY`, `primitiveType = 28`, `layer = 66`, `>= 211001`)
 * v11 İkili Yazıcısı (`writers/pad-footing-28-writer.ts`).
 *
 * Kanıtlı Faz 5 Grameri (`FAZ5-TEMEL-MERDIVEN-GRAMER.md` §3.2 & `faz5-grammar.json`):
 * - `211001` sürüm eşiği: `encoded=false` veya `formatVersion < 211001` çağrısı kesin
 *   `UNVERIFIED_V10_PAD_FOOTING` hatası fırlatır!
 * - Kayıt uzunluğu (`T01`, 3 karakter ad, `r0=0, r2=[hostColumnNativeId]`): **`739 B`** (`173 B` başlık + `566 B` `afterColor`).
 * - Header: `prim=28, ptCount=4` (pabuç köşeleri), `layerId=66`, **`r2Ids = [hostColumnNativeId]`** (ZORUNLU!).
 * - Body (`afterColor`, `566 B`):
 *   - RAW PLAIN `f64`:
 *     - `@29, +37` (`relNameEnd +33, +41`): `cantileverX, cantileverY` (`(Lx - b_col)/2, (Ly - d_col)/2`)
 *     - `@45, +53` (`relNameEnd +49, +57`): `Lx, Ly` (`cid=10030 / 10020`)
 *     - `@74..+130` (`relNameEnd +78..+134`): `pedestalTop4Pts` (kolon + `frameOffsetM`)
 *     - `@138..+194` (`relNameEnd +142..+198`): `colCornersAndCenter` (kolon köşeleri + merkez)
 *   - Blowfish `f64`:
 *     - `@418` (`relNameEnd +422`): `frameOffsetM` (çerçeve uzaklığı, varsayılan `0.05 m`)
 *     - `@426` (`relNameEnd +430`): `edgeHeightM` (`cid=10070`, kenarda yükseklik)
 *     - `@434` (`relNameEnd +438`): `colFaceHeightM` (`cid=10060`, kolon yüzünde yükseklik `H`)
 */

import type { IsolatedFoundationV2, Point2D } from "../../document-v2";
import type { ElementSymbolEntry } from "../symbol-linker";
import {
  V11_PAD_FOOTING_28_OFFSETS,
  loadV11FoundationStairTemplate,
} from "../templates/v11-foundation-stair-templates";
import {
  NATIVE_ELEMENT_COLORS,
  buildNativeCommonRecord,
  computePointsBbox,
  writeEncodedOrPlainF64,
} from "./common-record";

const PRIMITIVE_PAD_FOOTING = 28;
const PAD_FOOTING_LAYER_ID = 66;
const PAD_FOOTING_MIN_VERSION = 211001;

export interface BuildPadFooting28Options {
  /** Sahip kolonun genişliği `b` [m] (konsol hesabı için; varsayılan `0.40`). */
  hostColumnBM?: number;
  /** Sahip kolonun yüksekliği `h` [m] (konsol hesabı için; varsayılan `0.40`). */
  hostColumnHM?: number;
  /** Çerçeve uzaklığı [m] (`p+422`, varsayılan `0.05`). */
  frameOffsetM?: number;
  /** Kenarda yükseklik [m] (`cid=10070`, `p+430`; varsayılan `footing.heightM`). */
  edgeHeightM?: number;
  /** Kolon kenarında yükseklik [m] (`cid=10060`, `p+438`; varsayılan `footing.heightM`). */
  colFaceHeightM?: number;
  /** Kot farkı [m] (varsayılan `0.0`). */
  topOffsetM?: number;
}

function buildRotatedRect4(
  cx: number,
  cy: number,
  hx: number,
  hy: number,
  rotRad: number,
): [Point2D, Point2D, Point2D, Point2D] {
  const cos = Math.cos(rotRad);
  const sin = Math.sin(rotRad);
  const rot = (lx: number, ly: number): Point2D => ({
    x: cx + lx * cos - ly * sin,
    y: cy + lx * sin + ly * cos,
  });
  // F4_pad_211001 sırası: (-hx, +hy), (+hx, +hy), (+hx, -hy), (-hx, -hy)
  return [
    rot(-hx, hy),
    rot(hx, hy),
    rot(hx, -hy),
    rot(-hx, -hy),
  ];
}

export function buildPadFooting28Record(
  footing: IsolatedFoundationV2,
  symbol: ElementSymbolEntry,
  hostColumnNativeId: number,
  encoded: boolean,
  formatVersion: number,
  deterministicSeed: number,
  options: BuildPadFooting28Options = {},
): Uint8Array {
  if (!encoded || formatVersion < PAD_FOOTING_MIN_VERSION) {
    throw new Error(
      `UNVERIFIED_V10_PAD_FOOTING: Tekil temel (prim=28) yalnızca >=${PAD_FOOTING_MIN_VERSION} (encoded=1) için kanıtlandı (verilen encoded=${encoded}, formatVersion=${formatVersion}).`,
    );
  }
  if (!Number.isInteger(hostColumnNativeId) || hostColumnNativeId <= 0) {
    throw new Error(
      `Tekil temel ("${footing.name}") geçerli bir sahip kolon nativeId'si (r2Ids[0]) gerektirir (verilen: ${hostColumnNativeId}).`,
    );
  }
  if (!Number.isFinite(footing.lxM) || footing.lxM <= 0 || !Number.isFinite(footing.lyM) || footing.lyM <= 0) {
    throw new Error(`Tekil temel ("${footing.name}") pabuç boyutları geçersiz (${footing.lxM} × ${footing.lyM} m).`);
  }
  if (!Number.isFinite(footing.heightM) || footing.heightM <= 0) {
    throw new Error(`Tekil temel ("${footing.name}") yüksekliği geçersiz (${footing.heightM} m).`);
  }

  const cx = footing.position.x;
  const cy = footing.position.y;
  const rotRad = Number.isFinite(footing.rotationRad) ? footing.rotationRad : 0;
  const colBM = options.hostColumnBM !== undefined && options.hostColumnBM > 0 ? options.hostColumnBM : 0.4;
  const colHM = options.hostColumnHM !== undefined && options.hostColumnHM > 0 ? options.hostColumnHM : 0.4;
  const frameOffsetM = options.frameOffsetM !== undefined && options.frameOffsetM >= 0 ? options.frameOffsetM : 0.05;
  const colFaceHeightM = options.colFaceHeightM ?? footing.heightM;
  const edgeHeightM = options.edgeHeightM ?? footing.heightM;

  const cantileverX = Math.max(0, (footing.lxM - colBM) * 0.5);
  const cantileverY = Math.max(0, (footing.lyM - colHM) * 0.5);

  const footingPolygon = buildRotatedRect4(cx, cy, footing.lxM * 0.5, footing.lyM * 0.5, rotRad);
  const pedestalTop = buildRotatedRect4(
    cx,
    cy,
    colBM * 0.5 + frameOffsetM,
    colHM * 0.5 + frameOffsetM,
    rotRad,
  );
  const colCorners = buildRotatedRect4(cx, cy, colBM * 0.5, colHM * 0.5, rotRad);

  const tail = loadV11FoundationStairTemplate("padFooting28Tail");
  const view = new DataView(tail.buffer, tail.byteOffset, tail.byteLength);
  const o = V11_PAD_FOOTING_28_OFFSETS;

  // RAW PLAIN IEEE-754 f64 (Blowfish uygulanmaz!)
  view.setFloat64(o.cantileverXPlain, cantileverX, true);
  view.setFloat64(o.cantileverYPlain, cantileverY, true);
  view.setFloat64(o.lxPlain, footing.lxM, true);
  view.setFloat64(o.lyPlain, footing.lyM, true);

  for (let i = 0; i < 4; i++) {
    view.setFloat64(o.pedestalTop4PtsPlain + i * 16, pedestalTop[i]!.x, true);
    view.setFloat64(o.pedestalTop4PtsPlain + i * 16 + 8, pedestalTop[i]!.y, true);
  }
  for (let i = 0; i < 4; i++) {
    view.setFloat64(o.colCornersAndCenterPlain + i * 16, colCorners[i]!.x, true);
    view.setFloat64(o.colCornersAndCenterPlain + i * 16 + 8, colCorners[i]!.y, true);
  }

  // Blowfish ECB f64
  writeEncodedOrPlainF64(tail, view, o.frameOffsetM, frameOffsetM, true);
  writeEncodedOrPlainF64(tail, view, o.edgeHeightM, edgeHeightM, true);
  writeEncodedOrPlainF64(tail, view, o.colFaceHeightM, colFaceHeightM, true);

  return buildNativeCommonRecord({
    primitiveType: PRIMITIVE_PAD_FOOTING,
    points: footingPolygon,
    nativeId: symbol.nativeId,
    nativeZ: options.topOffsetM ?? 0,
    width: 0,
    layerId: PAD_FOOTING_LAYER_ID,
    rotation: (rotRad * 180) / Math.PI,
    lateralOffset: 0,
    bbox: computePointsBbox(footingPolygon),
    name: footing.name,
    color: NATIVE_ELEMENT_COLORS.padFooting,
    encoded: true,
    deterministicSeed,
    refsList0: [],
    relationsList1: [],
    refsList2: [hostColumnNativeId],
    extraAttributes: tail,
  });
}
