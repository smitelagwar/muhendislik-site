/**
 * Tip-17 Perde (`IDE_PANEL_ENTITY`) Çift-Format Yazıcısı (`writers/wall-17-writer.ts`).
 *
 * Kanıtlı Faz 3 Grameri (`FAZ3-PERDE-VE-SOILCLASS-GRAMER.md` §2 & `faz3-grammar.json`):
 * - Ortak başlık (`buildNativeCommonRecord`):
 *   - `primitiveType = 17`, `points = [start, end]`, `layerId = 45`, `color = 1000000002`
 *   - `width = thicknessM` -> v11'de otomatik `3 × thicknessM`, v10'da `1 × thicknessM`!
 *   - `refsList0 = []` (`r0Len = 0` — 0 dangling düğüm referansı)
 *   - `relationsList1 = childDioNativeIds` (sahip olunan Tip-18 `IDE_DIO_ENTITY` boşluk ID'leri; `-33 B` before name)
 *   - `lateralOffset = resolveShearWallLateralOffsetM(wall)` (varsayılan merkez `thicknessM / 2`)
 *   - `bbox = computePointsBbox(computeLineFootprint(start, end, thicknessM, lateralOffset))`
 * - Kuyruk mutasyonları (hem v11 hem v10 kanıtlı):
 *   - 3 adet boş 4 B zlib alt-akışının `magic` alanı `formatVersion` ile damgalanır.
 *   - `isSubasman` (`cid=1418`): `ff8 + 8` (`u8`: `0 | 1`).
 *   - `widthRawCopy`: `ff8 + 15` (`f64`: **hem v11 hem v10'da `3 × thicknessM`**!).
 *   - `groupName` (`cid=10191`, ör. `"PG1"`): `ff8 + 105` (`cp1254_u32_nul`).
 *   - `4431` toprak/su yükü (`soilWaterLoad4431`):
 *     - v11 (`encoded=true`): `@+526` `u32 count` (`0 | 1`) + `52 B` yük kaydı (`+4 u32(11)`,
 *       `+8 u32(11)`, `+12 i32(-1)`, `+16 u8(0)`, `+17 u32(faceFlag)`, `+30 f64(topElevationM)`,
 *       `+38 f64(surchargeTfM2)`, `+46 u16(0)`, `+48 f64(waterLevelM)`) + `@+650` (`+52` sonrası `+702`)
 *       `f64_bf` etkin perde/kat yüksekliği (`W2b_pg_4431` & `p3_v11_p01_edited` round-trip kanıtlı).
 *     - v10 (`encoded=false`): `201091` için `loadType=11` toprak yükü struct boyutu kanıtlanmadığından
 *       v11 `52 B` kaydı ASLA v10'a kopyalanmaz (`@+522` daima `u32(0)` korunur; `obligation-guard.ts`
 *       `UNVERIFIED_V10_WALL_SOIL_LOAD_4431` ile raporlar).
 */

import {
  EXACT_TF_TO_KN,
  type ShearWallEntityV2,
  type SoilWaterLoad4431V2,
} from "../../document-v2";
import { encodeStrictCp1254NulString } from "../relocation-engine";
import { resolveShearWallLateralOffsetM } from "../semantic-ir";
import type { ElementSymbolEntry } from "../symbol-linker";
import {
  V10_PANEL_TAIL_OFFSETS,
  loadV10PanelTemplate,
} from "../templates/v10-panel-templates";
import {
  V11_PANEL_TAIL_OFFSETS,
  loadV11PanelTemplate,
} from "../templates/v11-panel-templates";
import {
  NATIVE_ELEMENT_COLORS,
  buildNativeCommonRecord,
  computeLineFootprint,
  computePointsBbox,
  concatUint8Arrays,
  writeEncodedOrPlainF64,
} from "./common-record";

const PRIMITIVE_SHEAR_WALL = 17;

function formatCmValue(meters: number): string {
  return String(Number((meters * 100).toFixed(5)));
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

/**
 * `4431` Toprak / Su Yükü listesini (`u32 count` + `52 B` kayıt) kodlar.
 * - `load === null` -> `4 B` (`00 00 00 00`)
 * - `load !== null` -> `56 B` (`u32(1)` + `52 B` kayıt, `W2b_pg_4431` birebir düzeni)
 */
export function buildWallSoilLoad4431Chunk(
  load: SoilWaterLoad4431V2 | null,
  encoded: boolean,
): Uint8Array {
  if (!load) {
    return new Uint8Array(4);
  }

  const out = new Uint8Array(56);
  const view = new DataView(out.buffer);
  const surchargeTfM2 =
    load.surchargeKnM2.state === "known" && Number.isFinite(load.surchargeKnM2.value)
      ? load.surchargeKnM2.value / EXACT_TF_TO_KN
      : 0;
  const waterLevelM =
    load.waterTableElevationM.state === "known" && Number.isFinite(load.waterTableElevationM.value)
      ? load.waterTableElevationM.value
      : 0;
  const topElevationM = Number.isFinite(load.globalTopElevationM) ? load.globalTopElevationM : 0;
  const faceFlag = load.side === "right" ? 0 : 1;

  view.setUint32(0, 1, true); // count = 1
  view.setUint32(4, 11, true); // loadTypeA = 11
  view.setUint32(8, 11, true); // loadTypeB = 11
  view.setInt32(12, -1, true); // sentinel = -1
  out[16] = 0; // activeFlag = 0
  view.setUint32(17, faceFlag, true); // faceFlag (1 = varsayılan yüz)
  // +21..+29: 9 sıfır bayt (W2b_pg_4431 kanıtlı dolgu)
  writeEncodedOrPlainF64(out, view, 30, topElevationM, encoded);
  writeEncodedOrPlainF64(out, view, 38, surchargeTfM2, encoded);
  // Bonus F4-C2 (`cid=4437` "Su yükü ekle" checkbox): loadCountOff + 46 (u8: 0 | 1), +47 = 0x00 pad
  out[46] = waterLevelM > 0 ? 1 : 0;
  out[47] = 0;
  writeEncodedOrPlainF64(out, view, 48, waterLevelM, encoded);

  return out;
}

export function buildWall17Record(
  wall: ShearWallEntityV2,
  symbol: ElementSymbolEntry,
  childDioNativeIds: readonly number[],
  encoded: boolean,
  formatVersion: number,
  deterministicSeed: number,
  floorHeightM?: number,
): Uint8Array {
  const lateralOffset = resolveShearWallLateralOffsetM(wall);
  const points = [wall.start, wall.end];
  const footprint = computeLineFootprint(wall.start, wall.end, wall.thicknessM, lateralOffset);
  const bbox = computePointsBbox(footprint);
  const groupName = wall.groupCoreId?.trim() ?? "";
  const groupNameBytes = encodeStrictCp1254NulString(groupName);
  // v10 (201091) için loadType=11 toprak yükü şeması kanıtsızdır; v11 52 B struct'ı ASLA v10'a yazılmaz!
  const soilLoadChunk = encoded
    ? buildWallSoilLoad4431Chunk(wall.soilWaterLoad4431, true)
    : new Uint8Array(4);

  let tailBytes: Uint8Array;

  if (encoded) {
    const tail = loadV11PanelTemplate("panelTail");
    const tailView = new DataView(tail.buffer, tail.byteOffset, tail.byteLength);

    patchSubstreamMagics(tail, V11_PANEL_TAIL_OFFSETS.substreamMagicOffsets, formatVersion);
    tail[V11_PANEL_TAIL_OFFSETS.subasmanFlag] = wall.isSubasman ? 1 : 0;
    writeEncodedOrPlainF64(tail, tailView, V11_PANEL_TAIL_OFFSETS.widthRawCopy, 3 * wall.thicknessM, true);
    if (wall.soilWaterLoad4431 !== null && floorHeightM !== undefined && Number.isFinite(floorHeightM) && floorHeightM > 0) {
      writeEncodedOrPlainF64(tail, tailView, V11_PANEL_TAIL_OFFSETS.soilEffectiveHeight, floorHeightM, true);
    }

    tailBytes = concatUint8Arrays([
      tail.subarray(0, V11_PANEL_TAIL_OFFSETS.soilLoadCount),
      soilLoadChunk,
      tail.subarray(V11_PANEL_TAIL_OFFSETS.soilLoadCount + 4, V11_PANEL_TAIL_OFFSETS.groupName),
      groupNameBytes,
      tail.subarray(
        V11_PANEL_TAIL_OFFSETS.groupName + V11_PANEL_TAIL_OFFSETS.groupNameEmptyByteLen,
      ),
    ]);
  } else {
    const tail = loadV10PanelTemplate("panelTail");
    const tailView = new DataView(tail.buffer, tail.byteOffset, tail.byteLength);

    patchSubstreamMagics(tail, V10_PANEL_TAIL_OFFSETS.substreamMagicOffsets, formatVersion);
    tail[V10_PANEL_TAIL_OFFSETS.subasmanFlag] = wall.isSubasman ? 1 : 0;
    // Hem v10 hem v11'de ff8+15 ikincil genişlik kopyası 3 × thicknessM'dir!
    writeEncodedOrPlainF64(tail, tailView, V10_PANEL_TAIL_OFFSETS.widthRawCopy, 3 * wall.thicknessM, false);

    const wallLengthM = Math.hypot(wall.end.x - wall.start.x, wall.end.y - wall.start.y);
    const sectionLabel = `${formatCmValue(wall.thicknessM)}/${formatCmValue(wallLengthM)}`;
    const sectionLabel1Bytes = encodeStrictCp1254NulString(sectionLabel);
    const sectionLabel2Bytes = encodeStrictCp1254NulString(`${wall.name} ${sectionLabel}`);

    tailBytes = concatUint8Arrays([
      tail.subarray(0, V10_PANEL_TAIL_OFFSETS.soilLoadCount),
      soilLoadChunk,
      tail.subarray(V10_PANEL_TAIL_OFFSETS.soilLoadCount + 4, V10_PANEL_TAIL_OFFSETS.sectionLabel1),
      sectionLabel1Bytes,
      tail.subarray(
        V10_PANEL_TAIL_OFFSETS.sectionLabel1 + V10_PANEL_TAIL_OFFSETS.sectionLabel1ByteLen,
        V10_PANEL_TAIL_OFFSETS.sectionLabel2,
      ),
      sectionLabel2Bytes,
      tail.subarray(
        V10_PANEL_TAIL_OFFSETS.sectionLabel2 + V10_PANEL_TAIL_OFFSETS.sectionLabel2ByteLen,
        V10_PANEL_TAIL_OFFSETS.groupName,
      ),
      groupNameBytes,
      tail.subarray(
        V10_PANEL_TAIL_OFFSETS.groupName + V10_PANEL_TAIL_OFFSETS.groupNameEmptyByteLen,
      ),
    ]);
  }

  return buildNativeCommonRecord({
    primitiveType: PRIMITIVE_SHEAR_WALL,
    points,
    nativeId: symbol.nativeId,
    nativeZ: wall.baseOffsetM,
    width: wall.thicknessM,
    layerId: 45,
    rotation: 0,
    lateralOffset,
    bbox,
    name: wall.name,
    color: NATIVE_ELEMENT_COLORS.wall,
    encoded,
    deterministicSeed,
    refsList0: [],
    relationsList1: childDioNativeIds,
    refsList2: [],
    extraAttributes: tailBytes,
  });
}
