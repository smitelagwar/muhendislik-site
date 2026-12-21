/**
 * Gerçek ideCAD Kat Bloğu ve Konteyner Yazıcısı (`writers/floors-writer.ts`).
 *
 * - Uydurma `"FLRF"` bloğu ve yanlış `btz - 5` çapası KESİNLİKLE kullanılmaz!
 * - Taban kat (`floors[0]`): omurgadaki temel kat kaydı (`Zemin kat` / `ZEMİN KAT`) yerinde
 *   güncellenir ve kendi `layerEndSig + 17` (`u32 elemCount`) alanına eleman kayıtları yazılır.
 * - Ek katlar (`floors[N-1 .. 1]` — yukarıdan aşağıya!):
 *   - v11 (`211280`/`211220`): gömülü 0-PII `4.458 B` `S4` kat bloğu şablonundan türetilir.
 *   - v10 (`201091`): `backbone-v10` taban kat bloğunun (`6.590 B`) ham klonundan türetilir.
 *   - Her ek kat kendi CP1254 adı, kat indeksi, kot/yükseklik/görünüm sınırları, tavan başlığı
 *     ve kendi `layerEndSig + 17` (`[u32 elemCount][records...]`) bloğuyla taban katın tam
 *     önüne (`rel=0`) yerleştirilir.
 */

import { decodeCp1254 } from "../../ide-import/cp1254";
import { createIdeDataView } from "../../ide-import/numeric-codec";
import type { SemanticFloorIR } from "../semantic-ir";
import {
  applyRelocatedSplices,
  encodeStrictCp1254NulString,
  type BinarySplice,
} from "../relocation-engine";
import { loadV11RecordTemplate } from "../templates/v11-record-templates";
import {
  LAYER_END_SIGNATURE,
  concatUint8Arrays,
  findAllByteSequences,
  writeEncodedOrPlainF64,
  type BoundingBox2D,
} from "./common-record";

export interface BackboneFloorAnchor {
  nameLenOffset: number;
  nameOffset: number;
  nameByteLength: number;
  dataOffset: number;
  viewportTitleLenOffset: number | null;
  viewportTitleByteLength: number;
  /** Taban katın `layerEndSig` (`81 18 00 00 f7 8f 00 00 4f 00 00 00`) ofseti. */
  layerEndSigOffset: number;
  /** Taban katın `u32 elemCount` (`layerEndSig + 17`) ofseti. */
  elemCountOffset: number;
  /** Taban kat bloğunun `[u32 4]["T01\0"][0x00]` bitiş ofseti (v10 klonu için). */
  baseFloorBlockEndOffset: number;
}

const FLOOR_END_T01_MARKER = new Uint8Array([
  0x04, 0x00, 0x00, 0x00, 0x54, 0x30, 0x31, 0x00, 0x00,
]);

function readPrintableCp1254(
  bytes: Uint8Array,
  view: DataView,
  at: number,
): { text: string; slen: number } | null {
  if (at < 0 || at + 4 > bytes.length) return null;
  const slen = view.getUint32(at, true);
  if (slen < 1 || slen > 161 || at + 4 + slen > bytes.length || bytes[at + 3 + slen] !== 0) {
    return null;
  }
  for (let j = at + 4; j < at + 3 + slen; j++) {
    const b = bytes[j]!;
    if (b < 32 || b === 127 || b === 255) return null;
  }
  return { text: decodeCp1254(bytes.subarray(at + 4, at + 3 + slen)), slen };
}

/** Omurgadaki taban kat kaydını ve kat-içi `layerEndSig + 17` eleman sayacını bulur. */
export function locateBackboneFloorAnchor(
  backboneBytes: Uint8Array,
  v11Schema: boolean,
): BackboneFloorAnchor {
  const buf = new ArrayBuffer(backboneBytes.byteLength);
  new Uint8Array(buf).set(backboneBytes);
  const encView = createIdeDataView(buf);
  const rawView = new DataView(buf);

  let found: {
    nameLenOffset: number;
    nameOffset: number;
    nameByteLength: number;
    dataOffset: number;
    name: string;
  } | null = null;

  for (let i = 24; i < backboneBytes.length - 120; i++) {
    const str = readPrintableCp1254(backboneBytes, rawView, i);
    if (!str || !str.text) continue;
    const at = i + 4;
    const data = at + str.slen;
    if (data + 110 >= backboneBytes.length) continue;
    const ordinal = rawView.getInt32(data + 16, true);
    const refA = rawView.getUint32(data + 20, true);
    const marker = rawView.getUint32(data + 24, true);
    const vp = data + (v11Schema ? 4 : 0);
    const viewScale = encView.getFloat64(vp + 28, true);
    const dupBoundsOk = [0, 1, 2, 3].every((j) => {
      const a = encView.getFloat64(vp + 36 + j * 16, true);
      const b = encView.getFloat64(vp + 44 + j * 16, true);
      return Number.isFinite(a) && Math.abs(a) <= 1e6 && a === b;
    });
    if (
      Math.abs(ordinal) <= 1000 &&
      refA !== 0 &&
      (marker === 0 || marker === 0xffffffff) &&
      Number.isFinite(viewScale) &&
      viewScale > 0 &&
      viewScale <= 1000 &&
      dupBoundsOk
    ) {
      const elev = encView.getFloat64(data, true);
      const height = encView.getFloat64(data + 8, true);
      if (
        Number.isFinite(elev) &&
        Math.abs(elev) <= 1e6 &&
        Number.isFinite(height) &&
        height >= 0.1 &&
        height <= 100
      ) {
        found = {
          nameLenOffset: i,
          nameOffset: at,
          nameByteLength: str.slen,
          dataOffset: data,
          name: str.text,
        };
        break;
      }
    }
  }

  if (!found) {
    throw new Error("Sanitize omurgada temel kat kaydı çapası bulunamadı.");
  }

  // Tavan görünüm başlığı ("ZEMİN KAT" veya "Zemin kat TAVANI,  3.00 KOTU")
  let viewportTitleLenOffset: number | null = null;
  let viewportTitleByteLength = 0;
  const searchEnd = Math.min(backboneBytes.length - 8, found.dataOffset + 1800);
  for (let p = found.dataOffset + 100; p < searchEnd; p++) {
    const str = readPrintableCp1254(backboneBytes, rawView, p);
    if (!str) continue;
    if (
      str.text === found.name ||
      (str.text.startsWith(`${found.name} TAVANI,`) && / KOTU$/.test(str.text))
    ) {
      viewportTitleLenOffset = p;
      viewportTitleByteLength = str.slen;
      break;
    }
  }

  // Gerçek kat içi eleman konteyneri: taban kat başlangıcı sonrasındaki ilk layerEndSig + 17
  const floorSigs = findAllByteSequences(
    backboneBytes,
    LAYER_END_SIGNATURE,
    found.dataOffset,
    found.dataOffset + 12_000,
  );
  if (floorSigs.length === 0) {
    throw new Error("Sanitize omurgada taban kat layerEndSig (eleman konteyneri) bulunamadı.");
  }
  const layerEndSigOffset = floorSigs[0]!;
  const elemCountOffset = layerEndSigOffset + 17;

  // Kat bitiş işareti: [u32 4]["T01\0"][0x00]
  const t01Matches = findAllByteSequences(
    backboneBytes,
    FLOOR_END_T01_MARKER,
    elemCountOffset,
    elemCountOffset + 8_000,
  );
  if (t01Matches.length === 0) {
    throw new Error("Sanitize omurgada taban kat bitiş işareti (T01) bulunamadı.");
  }
  const baseFloorBlockEndOffset = t01Matches[0]! + FLOOR_END_T01_MARKER.length;

  return {
    nameLenOffset: found.nameLenOffset,
    nameOffset: found.nameOffset,
    nameByteLength: found.nameByteLength,
    dataOffset: found.dataOffset,
    viewportTitleLenOffset,
    viewportTitleByteLength,
    layerEndSigOffset,
    elemCountOffset,
    baseFloorBlockEndOffset,
  };
}

export function formatFloorCeilingTitle(floor: SemanticFloorIR): string {
  const topElev = floor.elevationM + floor.heightM;
  const sign = topElev >= 0 ? "+" : "";
  return `${floor.name} TAVANI, ${sign}${topElev.toFixed(2)} KOTU`;
}

function writeFloorViewportBounds(
  target: Uint8Array,
  view: DataView,
  vpOffset: number,
  bounds: BoundingBox2D,
  encoded: boolean,
  floorHykN: number,
): void {
  // Faz 9 kanıtlı (`faz9-grammar.json` A1_kayitKatVarsayim2):
  // `vpOffset + 28` (= `dataOff + 32` v11 `f64_bf` / `dataOff + 28` v10 `f64_le`) kat-bazlı HYK (`n`) alanıdır!
  const safeHyk = Number.isFinite(floorHykN) && floorHykN > 0 && floorHykN <= 10 ? floorHykN : 0.3;
  writeEncodedOrPlainF64(target, view, vpOffset + 28, safeHyk, encoded);
  const minX = Math.min(bounds.minX - 5, -10);
  const maxX = Math.max(bounds.maxX + 5, minX + 20);
  const minY = Math.min(bounds.minY - 5, -10);
  const maxY = Math.max(bounds.maxY + 5, minY + 20);
  const vpCoords = [minX, minX, maxX, maxX, minY, minY, maxY, maxY];
  for (let i = 0; i < vpCoords.length; i++) {
    writeEncodedOrPlainF64(target, view, vpOffset + 36 + i * 8, vpCoords[i]!, encoded);
  }
}

/**
 * Omurgadaki taban kat (`floors[0]`) için yerinde sayısal güncellemeleri, ad/tavan başlığı
 * splice'larını ve `layerEndSig + 17` eleman dizisi splice'ını üretir.
 */
export function patchFirstFloorInBackbone(
  work: Uint8Array,
  anchor: BackboneFloorAnchor,
  floor: SemanticFloorIR,
  bounds: BoundingBox2D,
  encoded: boolean,
  v11Schema: boolean,
  elemCount: number,
  elementsPayload: Uint8Array,
  fallbackHykN = 0.3,
): BinarySplice[] {
  const view = new DataView(work.buffer, work.byteOffset, work.byteLength);
  const data = anchor.dataOffset;
  const vp = data + (v11Schema ? 4 : 0);

  writeEncodedOrPlainF64(work, view, data + 0, floor.elevationM, encoded);
  writeEncodedOrPlainF64(work, view, data + 8, floor.heightM, encoded);
  view.setInt32(data + 16, 0, true); // ordinal = 0 (en alt/taban kat)
  const floorHyk = floor.liveLoadParticipationN ?? fallbackHykN;
  writeFloorViewportBounds(work, view, vp, bounds, encoded, floorHyk);

  const splices: BinarySplice[] = [];

  // 1. Taban kat adı splice'ı (CP1254 sıkı kodlama)
  splices.push({
    start: anchor.nameLenOffset,
    end: anchor.nameLenOffset + 4 + anchor.nameByteLength,
    replacement: encodeStrictCp1254NulString(floor.name),
    label: `floor[0].name:${floor.id}`,
  });

  // 2. Taban kat tavan görünüm başlığı splice'ı
  if (anchor.viewportTitleLenOffset !== null) {
    splices.push({
      start: anchor.viewportTitleLenOffset,
      end: anchor.viewportTitleLenOffset + 4 + anchor.viewportTitleByteLength,
      replacement: encodeStrictCp1254NulString(formatFloorCeilingTitle(floor)),
      label: `floor[0].viewportTitle:${floor.id}`,
    });
  }

  // 3. Taban kat eleman sayacı + eleman kayıtları (`layerEndSig + 17`, 4 B -> [u32 count][records])
  const countBytes = new Uint8Array(4);
  new DataView(countBytes.buffer).setUint32(0, elemCount, true);
  splices.push({
    start: anchor.elemCountOffset,
    end: anchor.elemCountOffset + 4,
    replacement: concatUint8Arrays([countBytes, elementsPayload]),
    label: `floor[0].elements:${floor.id}`,
  });

  return splices;
}

/**
 * Gerçek ideCAD ek kat bloğu üretir (`ordinal >= 1`).
 *
 * - v11 (`v11Schema=true`): gömülü `4.458 B` `S4` kat şablonu klonlanır.
 * - v10 (`v11Schema=false`): `backbone-v10` ham taban kat bloğu (`6.590 B`) klonlanır.
 * - Her ikisinde de kat adı, kat indeksi, kot/yükseklik, `ordinal`, `floorUid`, görünüm
 *   sınırları, tavan başlığı ve kat-içi `layerEndSig + 17` eleman sayacı + kayıtları yazılır.
 */
export function buildAdditionalFloorBlock(
  floor: SemanticFloorIR,
  ordinal: number,
  bounds: BoundingBox2D,
  encoded: boolean,
  v11Schema: boolean,
  baseFloorTemplateV10: Uint8Array | null,
  elemCount: number,
  elementsPayload: Uint8Array,
  fallbackHykN = 0.3,
): Uint8Array {
  const block = v11Schema
    ? loadV11RecordTemplate("extraFloorBlock")
    : new Uint8Array(baseFloorTemplateV10 ?? new Uint8Array(0));

  if (block.byteLength < 3500) {
    throw new Error("Ek kat bloğu şablonu eksik veya bozuk.");
  }

  const view = new DataView(block.buffer, block.byteOffset, block.byteLength);
  const origNameLen = view.getUint32(0, true);
  const data = 4 + origNameLen;
  const vp = data + (v11Schema ? 4 : 0);

  // Sayısal alanlar (sabit ofset)
  writeEncodedOrPlainF64(block, view, data + 0, floor.elevationM, encoded);
  writeEncodedOrPlainF64(block, view, data + 8, floor.heightM, encoded);
  view.setInt32(data + 16, ordinal, true);
  view.setUint32(data + 20, 1100 + ordinal, true); // benzersiz sıfır-dışı floorUid
  view.setUint32(data + 24, 0xffffffff, true);
  if (v11Schema) {
    view.setUint32(data + 28, 0xffffffff, true); // V-211150 markerB
  }
  const floorHyk = floor.liveLoadParticipationN ?? fallbackHykN;
  writeFloorViewportBounds(block, view, vp, bounds, encoded, floorHyk);

  // Şablon içi sabit ofsetler (v11 4.458 B / v10 6.590 B)
  const indexStrOff = v11Schema ? 937 : 523;
  const indexStrLen = view.getUint32(indexStrOff, true);
  const titleStrOff = v11Schema ? 1399 : 953;
  const titleStrLen = view.getUint32(titleStrOff, true);

  const sigs = findAllByteSequences(block, LAYER_END_SIGNATURE, data);
  if (sigs.length === 0) {
    throw new Error("Ek kat şablonunda layerEndSig bulunamadı.");
  }
  const elemCountOff = sigs[0]! + 17;

  const countBytes = new Uint8Array(4);
  new DataView(countBytes.buffer).setUint32(0, elemCount, true);

  const splices: BinarySplice[] = [
    {
      start: 0,
      end: 4 + origNameLen,
      replacement: encodeStrictCp1254NulString(floor.name),
      label: `extraFloor[${ordinal}].name`,
    },
    {
      start: indexStrOff,
      end: indexStrOff + 4 + indexStrLen,
      replacement: encodeStrictCp1254NulString(String(ordinal)),
      label: `extraFloor[${ordinal}].index`,
    },
    {
      start: titleStrOff,
      end: titleStrOff + 4 + titleStrLen,
      replacement: encodeStrictCp1254NulString(formatFloorCeilingTitle(floor)),
      label: `extraFloor[${ordinal}].viewportTitle`,
    },
    {
      start: elemCountOff,
      end: elemCountOff + 4,
      replacement: concatUint8Arrays([countBytes, elementsPayload]),
      label: `extraFloor[${ordinal}].elements`,
    },
  ];

  const { bytes } = applyRelocatedSplices(block, splices);
  return bytes;
}
