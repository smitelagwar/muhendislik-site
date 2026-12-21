/**
 * Tip 4 `IDE_COLUMN_ENTITY` Yazıcısı (`writers/column-4-writer.ts`).
 *
 * Gerçek ideCAD Tip-4 kolon grameri (0 PII, 0 donör koordinatı, 0 F9 analiz sonucu):
 * - Dikdörtgen kolon (`count=4`):
 *   - v11 (`211280`/`211220`): `2.822 B` gerçek kuyruk (`kacX@459`, `kacY@467`,
 *     `b1@475`, `b2@483`, 2B/3B yerleşim `@491..515` düz LE f64, etiket `@523..547` Blowfish f64,
 *     `topOffset@804`, 3 boş alt-akış, `angleDeg@1678`).
 *   - v10 (`201091`): `2.363 B` gerçek F9-temiz v10 kuyruğu (`kacX@459`, `kacY@467`,
 *     `b1@475`, `b2@483`, `@491..515` düz LE f64, etiket `@523..547` düz LE f64,
 *     `topOffset@796`, 3 boş `201091` alt-akış, R4 donatı `@1098`, `angleDeg@1558`).
 * - Dairesel kolon (`count=25`) ve Poligon kolon (`count=N`):
 *   - `hasLocalProfile@100 = 1`, `pre@104..128` = `r, r, D, D` (poligonda `b/2, h/2, b, h`),
 *   - `pre@136..160` (hem v10 hem v11'de düz LE `f64`!) = gerçek yerel centroid `(cx, cy)`,
 *   - `pre@168..192` (v10 düz / v11 Blowfish `f64`) = gerçek `bbox` etiket konumları,
 *   - ardından `count × 16 B` düz IEEE-754 `f64` yerel profil noktaları + `post`
 *     (3 boş alt-akış, v10'da R4 donatı `@233`, `angleDeg`).
 */

import type { Point2D } from "../../document-v2";
import type { SemanticColumnIR } from "../semantic-ir";
import type { ElementSymbolEntry } from "../symbol-linker";
import {
  V10_SUBSTREAM_MAGIC_OFFSETS,
  loadV10RecordTemplate,
} from "../templates/v10-record-templates";
import {
  V11_SUBSTREAM_MAGIC_OFFSETS,
  loadV11RecordTemplate,
} from "../templates/v11-record-templates";
import {
  NATIVE_ELEMENT_COLORS,
  buildNativeCommonRecord,
  computePointsBbox,
  concatUint8Arrays,
  writeEncodedOrPlainF64,
} from "./common-record";
import {
  V10_COL_CIRCLE_POST_REBAR_OFFSET,
  V10_COL_RECT_TAIL_REBAR_OFFSET,
  V11_COL_CIRCLE_POST_AFTER_LAST_SUB,
  V11_COL_RECT_TAIL_AFTER_LAST_SUB,
  patchV10ColumnRebarInTail,
  patchV11ColumnRebarInTail,
  type ResolvedColumnRebarSpec,
} from "./r4-rebar-writer";

const PRIMITIVE_COLUMN = 4;
/** Ghidra `140adba70` (`native-member-geometry.ts` L32): `afterColor + 12` üzerindeki `0x0200` biti native daire kolon bayrağıdır. */
const COLUMN_CIRCLE_FLAG_BIT = 0x0200;
/** Canlı kanıt (`faz9-grammar.json` `A2_3_v11ColumnR4`): `afterColor + 2` DS kilidi (`0x00` kilitsiz, `0x02` kilitli). */
const COLUMN_DS_LOCK_FLAG_LOCKED = 0x02;

function normalizeAngleDeg(rad: number): number {
  let deg = (rad * 180) / Math.PI;
  deg = ((deg % 360) + 360) % 360;
  if (Math.abs(deg) < 1e-9 || Math.abs(deg - 360) < 1e-9) return 0;
  return deg;
}

function patchSubstreamMagics(
  buf: Uint8Array,
  offsets: readonly number[],
  formatVersion: number,
): void {
  const view = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  for (const off of offsets) {
    view.setUint32(off, formatVersion, true);
  }
}

function computePointsCentroid(points: readonly Point2D[], fallback: Point2D): Point2D {
  if (points.length === 0) return { x: fallback.x, y: fallback.y };
  let cx = 0;
  let cy = 0;
  for (const pt of points) {
    cx += pt.x;
    cy += pt.y;
  }
  return { x: cx / points.length, y: cy / points.length };
}

/** Daire / poligon yerel profil noktaları daima düz IEEE-754 `f64` olarak yazılır (v11'de dahi!). */
function encodeLocalProfilePlainF64(points: readonly Point2D[], centroid: Point2D): Uint8Array {
  const out = new Uint8Array(points.length * 16);
  const view = new DataView(out.buffer);
  for (let i = 0; i < points.length; i++) {
    const pt = points[i]!;
    view.setFloat64(i * 16, pt.x - centroid.x, true);
    view.setFloat64(i * 16 + 8, pt.y - centroid.y, true);
  }
  return out;
}

export function buildColumn4Record(
  col: SemanticColumnIR,
  symbol: ElementSymbolEntry,
  _materialName: string,
  encoded: boolean,
  formatVersion: number,
  deterministicSeed: number,
  columnRebar?: ResolvedColumnRebarSpec,
): Uint8Array {
  const points = col.footprintPoints;
  const bbox = computePointsBbox(points);
  const angleDeg = normalizeAngleDeg(col.rotationRad);

  let tail: Uint8Array;

  if (col.sectionKind === "rect" && points.length === 4) {
    // Dikdörtgen kolon kuyruğu
    tail = encoded
      ? loadV11RecordTemplate("colRectTail")
      : loadV10RecordTemplate("colRectTail");
    const view = new DataView(tail.buffer, tail.byteOffset, tail.byteLength);

    // Kaçıklık ve kesit boyutları (ortalanmışken kacX=b/2, kacY=h/2 -> readNativeMemberTopOffset uyumlu!)
    const kacX = col.bM / 2 + col.eccentricityXM;
    const kacY = col.hM / 2 + col.eccentricityYM;
    writeEncodedOrPlainF64(tail, view, 459, kacX, encoded);
    writeEncodedOrPlainF64(tail, view, 467, kacY, encoded);
    writeEncodedOrPlainF64(tail, view, 475, col.bM, encoded);
    writeEncodedOrPlainF64(tail, view, 483, col.hM, encoded);

    // F2-C1: Hem v10 hem v11'de 2B/3B yerleşim düğümü (@491..515 düz LE f64) ve etiket konumları (@523..547)
    view.setFloat64(491, col.position.x, true);
    view.setFloat64(499, col.position.y, true);
    view.setFloat64(507, col.position.x, true);
    view.setFloat64(515, col.position.y, true);
    writeEncodedOrPlainF64(tail, view, 523, bbox.minX - 0.05, encoded);
    writeEncodedOrPlainF64(tail, view, 531, bbox.maxY + 0.05, encoded);
    writeEncodedOrPlainF64(tail, view, 539, bbox.maxX + 0.05, encoded);
    writeEncodedOrPlainF64(tail, view, 547, bbox.maxY + 0.05, encoded);

    tail[2] = col.rebarLockDS.mode === "locked" ? COLUMN_DS_LOCK_FLAG_LOCKED : 0x00;
    if (encoded) {
      writeEncodedOrPlainF64(tail, view, 804, col.topOffsetM, true);
      writeEncodedOrPlainF64(tail, view, 1678, angleDeg, true);
      patchSubstreamMagics(tail, V11_SUBSTREAM_MAGIC_OFFSETS.colRectTail, formatVersion);
      if (columnRebar) {
        patchV11ColumnRebarInTail(tail, V11_COL_RECT_TAIL_AFTER_LAST_SUB, columnRebar, false);
      }
    } else {
      writeEncodedOrPlainF64(tail, view, 796, col.topOffsetM, false);
      writeEncodedOrPlainF64(tail, view, 1558, angleDeg, false);
      patchSubstreamMagics(tail, V10_SUBSTREAM_MAGIC_OFFSETS.colRectTail, formatVersion);
      if (columnRebar) {
        patchV10ColumnRebarInTail(tail, V10_COL_RECT_TAIL_REBAR_OFFSET, columnRebar);
      }
    }
  } else {
    // Dairesel (count=25) veya Poligon (count=N) kolon kuyruğu
    const pre = encoded
      ? loadV11RecordTemplate("colCirclePre")
      : loadV10RecordTemplate("colCirclePre");
    const post = encoded
      ? loadV11RecordTemplate("colCirclePost")
      : loadV10RecordTemplate("colCirclePost");
    const preView = new DataView(pre.buffer, pre.byteOffset, pre.byteLength);
    const postView = new DataView(post.buffer, post.byteOffset, post.byteLength);

    // Hem v10 hem v11: yerel profil etkin bayrağı (`@100 = 1`)
    preView.setUint32(100, 1, true);

    if (col.sectionKind === "circle") {
      // Dairesel kolon: 0x0200 native daire ailesi bayrağı açık (`0x07e0`)
      preView.setUint32(12, preView.getUint32(12, true) | COLUMN_CIRCLE_FLAG_BIT, true);
      const diameter = col.diameterM ?? col.bM;
      const radius = diameter / 2;
      writeEncodedOrPlainF64(pre, preView, 104, radius, encoded);
      writeEncodedOrPlainF64(pre, preView, 112, radius, encoded);
      writeEncodedOrPlainF64(pre, preView, 120, diameter, encoded);
      writeEncodedOrPlainF64(pre, preView, 128, diameter, encoded);
    } else {
      // Serbest poligon kolon (örn. L-poligon S8): 0x0200 daire bayrağı KESİNLİKLE temizlenir (`0x07e0 -> 0x05e0`)!
      // Aksi halde ideCAD poligon köşelerinden ortalama yarıçap türetip D=xx dairesel alan hesaplar.
      preView.setUint32(12, preView.getUint32(12, true) & ~COLUMN_CIRCLE_FLAG_BIT, true);
      const bw = Math.max(col.bM, bbox.maxX - bbox.minX);
      const bh = Math.max(col.hM, bbox.maxY - bbox.minY);
      writeEncodedOrPlainF64(pre, preView, 104, bw / 2, encoded);
      writeEncodedOrPlainF64(pre, preView, 112, bh / 2, encoded);
      writeEncodedOrPlainF64(pre, preView, 120, bw, encoded);
      writeEncodedOrPlainF64(pre, preView, 128, bh, encoded);
    }

    // F2-C1: Hem v10 hem v11'de gerçek yerel centroid `(cx, cy)` (@136..160 düz LE f64) ve etiket konumları (@168..192)
    const centroid = computePointsCentroid(points, col.position);
    preView.setFloat64(136, centroid.x, true);
    preView.setFloat64(144, centroid.y, true);
    preView.setFloat64(152, centroid.x, true);
    preView.setFloat64(160, centroid.y, true);
    writeEncodedOrPlainF64(pre, preView, 168, bbox.minX - 0.05, encoded);
    writeEncodedOrPlainF64(pre, preView, 176, bbox.maxY + 0.05, encoded);
    writeEncodedOrPlainF64(pre, preView, 184, bbox.maxX + 0.05, encoded);
    writeEncodedOrPlainF64(pre, preView, 192, bbox.maxY + 0.05, encoded);

    pre[2] = col.rebarLockDS.mode === "locked" ? COLUMN_DS_LOCK_FLAG_LOCKED : 0x00;
    if (encoded) {
      writeEncodedOrPlainF64(pre, preView, 449, col.topOffsetM, true);
      writeEncodedOrPlainF64(post, postView, 805, angleDeg, true);
      patchSubstreamMagics(post, V11_SUBSTREAM_MAGIC_OFFSETS.colCirclePost, formatVersion);
      if (columnRebar) {
        patchV11ColumnRebarInTail(
          post,
          V11_COL_CIRCLE_POST_AFTER_LAST_SUB,
          columnRebar,
          col.sectionKind === "circle",
        );
      }
    } else {
      writeEncodedOrPlainF64(pre, preView, 441, col.topOffsetM, false);
      writeEncodedOrPlainF64(post, postView, 693, angleDeg, false);
      patchSubstreamMagics(post, V10_SUBSTREAM_MAGIC_OFFSETS.colCirclePost, formatVersion);
      if (columnRebar) {
        patchV10ColumnRebarInTail(post, V10_COL_CIRCLE_POST_REBAR_OFFSET, columnRebar);
      }
    }

    const localPoly = encodeLocalProfilePlainF64(points, centroid);
    tail = concatUint8Arrays([pre, localPoly, post]);
  }

  return buildNativeCommonRecord({
    primitiveType: PRIMITIVE_COLUMN,
    points,
    nativeId: symbol.nativeId,
    nativeZ: col.baseOffsetM,
    width: 0, // Gerçek ideCAD kolon ortak başlığında width=0; b1/b2 kuyrukta saklanır
    layerId: symbol.layerId,
    rotation: angleDeg,
    lateralOffset: 0,
    bbox,
    name: col.name,
    color: NATIVE_ELEMENT_COLORS.column,
    encoded,
    deterministicSeed,
    extraAttributes: tail,
  });
}
