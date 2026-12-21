/**
 * `prebody` & Proje Konteyneri / Kat Ön-Gövde Yazıcısı (`writers/prebody-writer.ts`).
 *
 * Kanıtlı Alanlar (`.ide10 201091` & `.ide11 211280`):
 * - Taşıyıcı başlığı proje adı (`@96`) ve kat-öncesi gövde proje adı (`[u32 13]["STATIK PROJE\0"]`).
 * - Gerçek proje konteyneri sayaçları:
 *   - `+23` (`activeFloorIdx = floors.length - 1`)
 *   - `+27` (`floorCount = floors.length`)
 *   - `nextNativeId`: v11'de `+2791`; v10'da `[u32 11]["CONTINUOUS\0"] - 33` (v10 `+2791` orijinal `256` korunur!).
 * - Kat üst kotu/yüksekliği (`elevationM`, `heightM`, `topElevationM = elevationM + heightM`),
 *   kat-bazlı HYK (`floor.dataOff + 32` v11 / `dataOff + 28` v10), rijit bodrum katı ordinalleri
 *   (`koOff + 156/+160` v11, `koOff + 151/+155` v10) ve asansör/makine dairesi ordinalı
 *   (`0x7ffffd78` sentinel, `[00 00 00 00 0a 00 00 00 03 00 00 00 01] + 13`, `faz9-grammar.json` KANIT).
 */

import { encodeCp1254 } from "../../ide-import/cp1254";
import type { IdeCarrierMetadata } from "../../ide-import/ide-binary-codec";
import type { SemanticFloorIR } from "../semantic-ir";
import { encodeStrictCp1254NulString, type BinarySplice } from "../relocation-engine";
import type { SymbolTable } from "../symbol-linker";

/** Asansör / makine dairesi yok sentinel değeri (`0x7ffffd78 = 2147483000`). */
export const ELEVATOR_MACHINE_ROOM_NONE_SENTINEL = 0x7ffffd78;

/** Hem v11 (`bb11@143549`) hem v10 (`bb10@141227`) omurgasında tekil 13-baytlık asansör ön-imzası. */
const ELEVATOR_ANCHOR_PREFIX = new Uint8Array([
  0x00, 0x00, 0x00, 0x00,
  0x0a, 0x00, 0x00, 0x00,
  0x03, 0x00, 0x00, 0x00,
  0x01,
]);

export interface ResolvedFloorRigidity {
  rigidFloorOrdinalX: number;
  rigidFloorOrdinalY: number;
}

export interface PrebodyPatchResult {
  splices: BinarySplice[];
  activeFloorIdx: number;
  floorCount: number;
  nextNativeId: number;
  nextNativeIdOffset: number;
}

function findAscii(bytes: Uint8Array, needle: string, from = 0, to = bytes.length): number {
  const target = encodeCp1254(needle);
  const limit = Math.min(bytes.length, to) - target.length;
  outer: for (let i = Math.max(0, from); i <= limit; i++) {
    for (let j = 0; j < target.length; j++) {
      if (bytes[i + j] !== target[j]) continue outer;
    }
    return i;
  }
  return -1;
}

/**
 * Kat listesinden proje-geneli X ve Y yönü rijit bodrum üst kat ordinalini (`0`-tabanlı, yoksa `-1`) çözer.
 * Canlı kanıt (`faz9-grammar.json` `A1_kayitKatVarsayim2`): yok=`[-1, -1]`, Zemin=`[0, 0]`, 1.Normal=`[1, 1]`.
 */
export function resolveFloorRigidityOrdinals(floors: readonly SemanticFloorIR[]): ResolvedFloorRigidity {
  let rigidFloorOrdinalX = -1;
  let rigidFloorOrdinalY = -1;
  for (let ordinal = 0; ordinal < floors.length; ordinal++) {
    const fl = floors[ordinal]!;
    if (fl.isRigidX) rigidFloorOrdinalX = ordinal;
    if (fl.isRigidY) rigidFloorOrdinalY = ordinal;
  }
  return { rigidFloorOrdinalX, rigidFloorOrdinalY };
}

/**
 * Asansör / makine dairesi işaretli katın 0-tabanlı ordinalini çözer (yoksa `null`).
 * Aynı kat rijit bodrum ise canlı ideCAD kuralı gereği asansör dairesi temizlenir.
 */
export function resolveElevatorMachineRoomOrdinal(
  floors: readonly SemanticFloorIR[],
): number | null {
  for (let ordinal = floors.length - 1; ordinal >= 0; ordinal--) {
    const fl = floors[ordinal]!;
    if (fl.isElevatorMachineRoom && !fl.isRigidX && !fl.isRigidY) {
      return ordinal;
    }
  }
  return null;
}

/**
 * Kat bloğu sonrasındaki proje-geneli asansör/makine dairesi `i32` alanını günceller
 * (`0x7ffffd78` = yok, aktifse ilgili katın 0-tabanlı `ordinal` değeri).
 */
export function patchElevatorMachineRoomOrdinal(
  work: Uint8Array,
  firstFloorOffset: number,
  elevatorOrdinal: number | null,
): number {
  const limit = work.byteLength - ELEVATOR_ANCHOR_PREFIX.byteLength - 4;
  let foundOff = -1;
  outer: for (let i = Math.max(88, firstFloorOffset); i <= limit; i++) {
    for (let j = 0; j < ELEVATOR_ANCHOR_PREFIX.byteLength; j++) {
      if (work[i + j] !== ELEVATOR_ANCHOR_PREFIX[j]) continue outer;
    }
    foundOff = i + ELEVATOR_ANCHOR_PREFIX.byteLength;
    break;
  }
  if (foundOff < 0) {
    throw new Error("Omurgada asansör/makine dairesi i32 çapası (0x7ffffd78) bulunamadı.");
  }
  const view = new DataView(work.buffer, work.byteOffset, work.byteLength);
  const value = elevatorOrdinal !== null ? elevatorOrdinal : ELEVATOR_MACHINE_ROOM_NONE_SENTINEL;
  view.setInt32(foundOff, value, true);
  return foundOff;
}

/**
 * Kat listesinde ortak bir HYK (`liveLoadParticipationN`) değeri tanımlıysa döndürür.
 * Katlar arası farklı HYK varsa ilk katın geçerli değerini proje özeti olarak döndürür;
 * her katın kendi HYK değeri doğrudan `floors-writer.ts` (`dataOff+32` v11 / `dataOff+28` v10) ile yazılır.
 */
export function resolveSharedFloorHyk(floors: readonly SemanticFloorIR[]): number | null {
  for (const f of floors) {
    if (f.liveLoadParticipationN !== null && Number.isFinite(f.liveLoadParticipationN)) {
      return f.liveLoadParticipationN;
    }
  }
  return null;
}

/**
 * Taşıyıcı/gövde proje adını, v11 `211220` sürüm geçmişini ve gerçek proje konteyner
 * sayaçlarını (`activeFloorIdx`, `floorCount`, `nextNativeId`) omurga üzerinde yamalar.
 */
export function patchPrebodyProjectAndCounters(
  work: Uint8Array,
  carrier: IdeCarrierMetadata,
  projectName: string,
  floorCount: number,
  firstFloorNameLenOffset: number,
  symbolTable: SymbolTable,
  v11Schema: boolean,
  formatVersion: number,
): PrebodyPatchResult {
  const workView = new DataView(work.buffer, work.byteOffset, work.byteLength);
  const splices: BinarySplice[] = [];

  // 1. v11 211220 varyantında gövde içi sürüm geçmişindeki son kayıt damgasını eşitle
  if (v11Schema && formatVersion !== carrier.formatVersion) {
    const previewLenOff = 112 + carrier.projectNameByteLength;
    const previewEnd = previewLenOff + 4 + workView.getUint32(previewLenOff, true);
    const histLimit = Math.min(work.byteLength - 4, previewEnd + 2048);
    for (let p = previewEnd; p <= histLimit; p += 1) {
      if (workView.getUint32(p, true) === carrier.formatVersion) {
        workView.setUint32(p, formatVersion, true);
      }
    }
  }

  // 2. Başlık proje adı (@96)
  const newProjectNameBytes = encodeStrictCp1254NulString(projectName);
  splices.push({
    start: 96,
    end: 100 + carrier.projectNameByteLength,
    replacement: newProjectNameBytes,
    label: "header.projectName",
  });

  // 3. Gövde proje adı `[u32 13]["STATIK PROJE\0"]` ve gerçek kat/ID sayaçları
  const bodyProjMarker = findAscii(work, "STATIK PROJE\0", 120, firstFloorNameLenOffset);
  if (bodyProjMarker < 4 || workView.getUint32(bodyProjMarker - 4, true) !== 13) {
    throw new Error("Sanitize omurgada gövde STATIK PROJE çapası bulunamadı.");
  }
  const projectCountersBase = bodyProjMarker - 4;

  let nextNativeIdOffset: number;
  if (v11Schema) {
    nextNativeIdOffset = projectCountersBase + 2791;
  } else {
    // v10 (201091): +2791 alanı 256 (0x100) korur; gerçek nextNativeId CONTINUOUS - 33 konumundadır!
    const contStrOff = findAscii(work, "CONTINUOUS\0", bodyProjMarker + 13, firstFloorNameLenOffset);
    if (contStrOff < 37 || workView.getUint32(contStrOff - 4, true) !== 11) {
      throw new Error("v10 omurgada CONTINUOUS proje sayaç çapası bulunamadı.");
    }
    nextNativeIdOffset = contStrOff - 4 - 33;
  }

  let maxAllocatedNativeId = workView.getUint32(nextNativeIdOffset, true);
  for (const sym of symbolTable.elementsById.values()) {
    if (sym.nativeId > maxAllocatedNativeId) maxAllocatedNativeId = sym.nativeId;
  }

  const activeFloorIdx = Math.max(0, floorCount - 1);
  const nextNativeId = maxAllocatedNativeId + 2;
  workView.setUint32(projectCountersBase + 23, activeFloorIdx, true);
  workView.setUint32(projectCountersBase + 27, floorCount, true);
  workView.setUint32(nextNativeIdOffset, nextNativeId, true);

  splices.push({
    start: projectCountersBase,
    end: bodyProjMarker + 13,
    replacement: newProjectNameBytes,
    label: "body.projectName",
  });

  return {
    splices,
    activeFloorIdx,
    floorCount,
    nextNativeId,
    nextNativeIdOffset,
  };
}
