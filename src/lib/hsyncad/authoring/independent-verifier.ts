/**
 * Bağımsız İkili Sınır Okuyucu ve Çapraz-Sürüm Doğrulayıcı (`independent-verifier.ts`).
 *
 * KESİN MİMARİ İZOLASYON (`KARAR-D02`):
 * - Bu dosya `writers/`, `templates/`, `compile-ide*` veya `relocation-engine`
 *   modüllerinden HİÇBİR ŞEY IMPORT ETMEZ!
 * - Ham bayt akışını sıfırdan bağımsız olarak yürür:
 *   1. Başlık / sürüm / kilit baytları / CRC32 (`verifyIdeHeaderChecksum`)
 *   2. Yasak uydurma `"FLRF"` bloğu reddi (`FORBIDDEN_FLRF_BLOCK`)
 *   3. Başlık sürümü ↔ gövde sürüm geçmişi ↔ substream magic tutarlılığı (`VERSION_SCHEMA_MISMATCH`)
 *   4. Gerçek ideCAD konteyner ve sayaç doğrulaması (`CONTAINER_COUNTER_MISMATCH`):
 *      - Gövde proje adı sonu `+6` (`activeFloorIdx`), `+10` (`floorCount`), `+2774` (`nextNativeId`)
 *      - Kat blokları içinde `layerEndSig = 81 18 00 00 f7 8f 00 00 4f 00 00 00` sayısı === `floorCount`
 *      - Her katın `layerEndSig + 17` (`elemCount`) değeri === o kattaki gerçek eleman sayısı
 *   5. CP1254 Türkçe dize bozulması (`?` ikamesi -> `CP1254_CORRUPTION`)
 *   6. Yasak şablon sızıntısı (`C25 TEST`, kullanıcı yolu vb.) ve F9 sonuç sızıntısı (= 0)
 *   7. Kat / Tavan Başlığı / Katman-Biçem / Eleman çapraz sembol bütünlüğü (N1 -> `SYMBOL_MISMATCH`)
 *   8. `parseIde10` geri okuma (0-elemanlı P0 sınırı dahil!)
 *   9. `v10 ↔ v11` anlamsal eşitlik (`O4`)
 */

import { decodeCp1254, encodeCp1254 } from "../ide-import/cp1254";
import { parseIde10 } from "../ide-import/index";
import {
  getIdeCarrierFormat,
  validateIdeCarrier,
  verifyIdeHeaderChecksum,
  type NativeIdeFormat,
} from "../ide-import/ide-binary-codec";
import { inflateIdeZlib } from "../ide-import/ide-zlib";
import {
  createIdeDataView,
  hasIdeEncodedNumbers,
  isIde11SchemaVersion,
} from "../ide-import/numeric-codec";
import {
  countNonEmptyF9ResultStreams,
  scanBackboneForbiddenLeaks,
  sha256BytesHex,
  type CompileTargetFormat,
} from "./backbone-loader";
import type { SemanticExportIR } from "./semantic-ir";
import type { SymbolTable } from "./symbol-linker";

export type VerificationIssueCode =
  | "CARRIER_INVALID"
  | "CHECKSUM_INVALID"
  | "FORMAT_MISMATCH"
  | "TRIAL_LOCK_PRESENT"
  | "FORBIDDEN_FLRF_BLOCK"
  | "VERSION_SCHEMA_MISMATCH"
  | "CONTAINER_COUNTER_MISMATCH"
  | "CP1254_CORRUPTION"
  | "FORBIDDEN_LEAK"
  | "R3_TEMPLATE_LEAK"
  | "F9_RESULT_LEAK"
  | "SYMBOL_MISMATCH"
  | "PARSE_IDE10_FAILED"
  | "SEMANTIC_MISMATCH";

export interface VerificationIssue {
  code: VerificationIssueCode;
  message: string;
  offset?: number;
}

export interface VerifiedFloor {
  name: string;
  nameOffset: number;
  elevation: number;
  height: number;
  ordinal: number;
  liveLoadParticipationN: number;
  viewportTitle: string | null;
  elemCountDeclared: number | null;
}

export interface VerifiedMaterial {
  nativeId: number;
  kind: "concrete" | "steel";
  name: string;
  fckMpa: number;
  fykMpa: number;
  fctkMpa: number;
  k1Factor: number;
  gammaS: number;
  gammaC: number;
  elasticModulusMpa: number;
  poisson: number;
  shearModulusMpa: number;
  unitWeightTfM3: number;
}

export interface VerifiedSpectrumRow {
  ss: number;
  s1: number;
  sds: number;
  sd1: number;
  fs: number;
  f1: number;
}

export interface VerifiedR3 {
  exposureClass: string | null;
  koTfM3: number | null;
  qtTfM2: number | null;
  liveLoadParticipationN: number | null;
  rEntered: number | null;
  rCoefficientX: number | null;
  rCoefficientY: number | null;
  rSelectedRatio: number | null;
  dCoefficientX: number | null;
  dCoefficientY: number | null;
  bks: 1 | 2 | 3 | null;
  diaphragmMode: "rigid" | "semiRigid" | null;
  eccentricity: number | null;
  importanceI: number | null;
  spectrumId: string | null;
  soilClass: "ZA" | "ZB" | "ZC" | "ZD" | "ZE" | "ZF" | null;
  ss: number | null;
  s1: number | null;
  sds: number | null;
  sd1: number | null;
  fs: number | null;
  f1: number | null;
  spectrumRows: VerifiedSpectrumRow[];
  latitude: number | null;
  longitude: number | null;
  rigidFloorOrdinalX: number | null;
  rigidFloorOrdinalY: number | null;
  elevatorMachineRoomOrdinal: number | null;
}

export interface VerifiedColumnMeta {
  sectionFlags: number;
  isCircleFlagSet: boolean;
  hasLocalProfile: boolean;
  polygonAreaM2: number;
  dsLockFlag: number;
}

export interface VerifiedWallSoilLoad4431 {
  topElevationM: number;
  surchargeTfM2: number;
  waterLevelM: number;
  /** Bonus F4-C2 (`cid=4437` "Su yükü ekle" checkbox): `loadCountOff + 46` (`u8`: `0 | 1`). */
  waterLoadEnabled: boolean;
}

export interface VerifiedWallMeta {
  isSubasman: boolean;
  groupName: string;
  widthRawCopy: number | null;
  soilLoadCount: number;
  soilLoad4431: VerifiedWallSoilLoad4431 | null;
  childDioIds: number[];
}

export interface VerifiedDioMeta {
  ownerNativeId: number | null;
  openingKind: "door_v0" | "window_vPos";
  sillElevationM: number;
  positionAlignMode: number | null;
  positionOffsetM: number | null;
  openingWidthM: number | null;
  openingHeightM: number | null;
  hostThicknessM: number | null;
}

export interface VerifiedSlabMeta {
  slabKind: 1 | 2;
  slabType: 0 | 1 | 2;
  areaM2: number;
  thicknessM: number;
  deadTfM2: number;
  finishTfM2: number;
  liveTfM2: number;
  customGFlag: number;
  customQFlag: number;
  gComboIdx: number;
  qComboIdx: number;
  childHoleIds: number[];
  raftEdgeIds: number[];
  axis1Type: number | null;
  axis2Type: number | null;
  koMultiplier: number | null;
}

export interface VerifiedRaftEdgeMeta {
  hostRaftNativeId: number | null;
}

export interface VerifiedContinuousFootingMeta {
  cantileversAndSteps6x: number[];
  heightM: number;
  bentAngleDeg: number;
  stemWidthM: number;
}

export interface VerifiedPadFootingMeta {
  hostColumnNativeId: number | null;
  cantileverX: number;
  cantileverY: number;
  lxM: number;
  lyM: number;
  frameOffsetM: number;
  edgeHeightM: number;
  colFaceHeightM: number;
}

export interface VerifiedTieBeamMeta {
  heightM: number;
}

export interface VerifiedStairMeta {
  thicknessM: number;
  supportModes12: number[];
  supportDistances12: number[];
  axisCount: number;
  axisOwnAreaFlags2298: number[];
  rotationDeg: number;
  smartConnect2323: boolean;
}

export interface VerifiedSlabHoleMeta {
  hostSlabNativeId: number | null;
  rebarActive: boolean;
  rebarDiaMm: number | null;
  rebarCount: number | null;
  innerPolygon: Array<{ x: number; y: number }>;
  innerPolygonAreaM2: number | null;
}

export interface VerifiedBandMeta {
  isInnerBand: boolean;
  rebarCount: number;
  rebarDiaMm: number;
  stirrupDiaMm: number;
  stirrupSpacingM: number;
  isUStirrup: boolean | null;
}

export interface VerifiedLinearLoadMeta {
  deadKgfPerM: number;
  liveKgfPerM: number;
}

export type VerifiedElementRebar =
  | {
      kind: "beam";
      topCount: number;
      topDiaMm: number;
      bottomCount: number;
      bottomDiaMm: number;
      stirrupDiaMm: number;
      stirrupSpacingCm: [number, number];
    }
  | {
      kind: "column";
      majorCount: number;
      minorCount: number;
      barDiaMm: number;
      stirrupDiaMm: number;
      stirrupSpacingCm: [number, number, number];
      crosstieDiaMm?: number;
    };

export interface VerifiedElement {
  nativeId: number;
  primitiveType: number;
  name: string;
  floorIndex: number;
  layerId: number;
  points: Array<{ x: number; y: number }>;
  width: number;
  height: number | null;
  nativeZ: number;
  rotation: number;
  lateralOffset: number;
  relations: number[];
  refsList2: number[];
  wallLoadKnPerM: number | null;
  rebar: VerifiedElementRebar | null;
  columnMeta: VerifiedColumnMeta | null;
  wallMeta: VerifiedWallMeta | null;
  dioMeta: VerifiedDioMeta | null;
  slabMeta: VerifiedSlabMeta | null;
  slabHoleMeta: VerifiedSlabHoleMeta | null;
  bandMeta: VerifiedBandMeta | null;
  linearLoadMeta: VerifiedLinearLoadMeta | null;
  raftEdgeMeta: VerifiedRaftEdgeMeta | null;
  continuousFootingMeta: VerifiedContinuousFootingMeta | null;
  padFootingMeta: VerifiedPadFootingMeta | null;
  tieBeamMeta: VerifiedTieBeamMeta | null;
  stairMeta: VerifiedStairMeta | null;
}

export interface VerifiedContainerCounters {
  activeFloorIdx: number | null;
  floorCount: number | null;
  nextNativeId: number | null;
  floorLayerSigCount: number;
  floorElemCounts: number[];
}

export interface IndependentVerifyOptions {
  expectedFormat?: CompileTargetFormat;
  expectedIr?: SemanticExportIR;
  expectedSymbolTable?: SymbolTable;
}

export interface IndependentVerifyReport {
  ok: boolean;
  sha256: string;
  byteLength: number;
  detectedFormat: NativeIdeFormat | null;
  formatVersion: number | null;
  encodedFlag: number | null;
  projectName: string | null;
  lockStudent: number | null;
  lockDemo: number | null;
  crcValid: boolean;
  f9ResultStreamCount: number;
  containerCounters: VerifiedContainerCounters;
  parseIde10Status: "parsed_ok" | "empty_zero_elements_ok" | "failed";
  floors: VerifiedFloor[];
  materials: VerifiedMaterial[];
  r3: VerifiedR3 | null;
  v11RebarPoolLists: number[][] | null;
  elements: VerifiedElement[];
  layerOrder: string[];
  issues: VerificationIssue[];
}

export interface CrossVersionEquivalenceReport {
  ok: boolean;
  floorCount: number;
  elementCount: number;
  mismatches: string[];
}

const LAYER_END_SIG_BYTES = [
  0x81, 0x18, 0x00, 0x00, 0xf7, 0x8f, 0x00, 0x00, 0x4f, 0x00, 0x00, 0x00,
] as const;

const FLRF_SIGNATURE_BYTES = [0x46, 0x4c, 0x52, 0x46] as const; // "FLRF"

const KNOWN_CARRIER_VERSIONS = new Set([201091, 201094, 211040, 211220, 211280]);

const EXPOSURE_CLASSES = new Set([
  "XO", "X0",
  "XC1", "XC2", "XC3", "XC4",
  "XS1", "XS2", "XS3",
  "XD1", "XD2", "XD3",
  "XF1", "XF2", "XF3", "XF4",
  "XA1", "XA2", "XA3",
]);

const KNOWN_STRUCTURAL_LAYERS = new Set([
  "Standart",
  "Eskiz",
  "Aks",
  "Arazi",
  "Aşık",
  "Bağ Kirişi",
  "Çatı",
  "Döşeme",
  "Döşeme Boşluğu",
  "Duvar",
  "Kiriş",
  "Kolon",
  "Perde",
  "S. Temel",
  "Tekil Temel",
  "Kuyu Temel",
]);

/** Gerçek ideCAD `S1..S4`, Faz 3, Faz 4 & Faz 5 doğrulamalı katman kimlikleri. */
const EXPECTED_LAYER_ID_BY_PRIMITIVE: Record<number, number> = {
  6: 1,
  4: 1,
  5: 103,
  17: 45,
  18: 95,
  7: 66,
  13: 66,
  128: 69,
  36: 1,
  45: 1,
  12: 1,
  28: 66,
  15: 103,
  40: 1,
};

const ENUM_TO_SOIL_CLASS: Readonly<Record<number, "ZA" | "ZB" | "ZC" | "ZD" | "ZE" | "ZF">> = {
  1: "ZA",
  2: "ZB",
  3: "ZC",
  4: "ZD",
  5: "ZE",
  6: "ZF",
};

function findBytesIndependent(
  bytes: Uint8Array,
  pattern: readonly number[],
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

function findAsciiIndependent(bytes: Uint8Array, needle: string, from = 0, to = bytes.length): number {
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

function readCp1254StringIndependent(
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

function hasUnexpectedQuestionMark(actual: string, expected?: string): boolean {
  if (!actual.includes("?")) return false;
  if (expected !== undefined && expected.includes("?")) return false;
  return true;
}

/**
 * Gövdedeki sürüm geçmişi tablosunu (`previewEnd .. previewEnd + 2048`) ve tüm zlib
 * alt-akışlarının `magic` alanlarını bağımsız okuyarak başlık sürümüyle karşılaştırır.
 */
function verifyVersionSchemaConsistency(
  bytes: Uint8Array,
  rawView: DataView,
  formatVersion: number,
  projectNameByteLength: number,
  issues: VerificationIssue[],
): void {
  const previewLenOff = 112 + projectNameByteLength;
  if (previewLenOff + 4 <= bytes.length) {
    const previewEnd = previewLenOff + 4 + rawView.getUint32(previewLenOff, true);
    const scanEnd = Math.min(bytes.length - 4, previewEnd + 2048);
    let maxBodyHistoryVersion: number | null = null;
    for (let p = previewEnd; p <= scanEnd; p++) {
      const val = rawView.getUint32(p, true);
      if (KNOWN_CARRIER_VERSIONS.has(val)) {
        if (maxBodyHistoryVersion === null || val > maxBodyHistoryVersion) {
          maxBodyHistoryVersion = val;
        }
      }
    }
    if (maxBodyHistoryVersion !== null && maxBodyHistoryVersion !== formatVersion) {
      issues.push({
        code: "VERSION_SCHEMA_MISMATCH",
        message: `Başlık sürümü (${formatVersion}) ile gövde sürüm geçmişindeki en yüksek şema sürümü (${maxBodyHistoryVersion}) uyuşmuyor.`,
        offset: 74,
      });
    }
  }

  // Tüm geçerli zlib alt-akışlarının `magic` değerini başlık sürümüyle karşılaştır
  let pos = 88;
  while (pos + 16 <= bytes.length) {
    if (
      bytes[pos + 12] === 0x78 &&
      (bytes[pos + 13] === 0x9c || bytes[pos + 13] === 0xda || bytes[pos + 13] === 0x01)
    ) {
      const magic = rawView.getUint32(pos, true);
      const compLen = rawView.getUint32(pos + 4, true);
      const rawLen = rawView.getUint32(pos + 8, true);
      const end = pos + 12 + compLen;
      if (magic >= 160000 && magic <= 250000 && compLen >= 8 && rawLen >= 1 && end <= bytes.length) {
        try {
          inflateIdeZlib(bytes.subarray(pos + 12, end), rawLen);
          if (magic !== formatVersion) {
            issues.push({
              code: "VERSION_SCHEMA_MISMATCH",
              message: `Zlib alt-akış sürüm sihirli sayısı (${magic}) dosya başlık sürümüyle (${formatVersion}) uyuşmuyor.`,
              offset: pos,
            });
          }
          pos = end;
          continue;
        } catch {
          // Geçerli zlib değilse kayarak devam et
        }
      }
    }
    pos++;
  }
}

function scanFloorsIndependent(
  bytes: Uint8Array,
  encView: DataView,
  rawView: DataView,
  v11Schema: boolean,
): VerifiedFloor[] {
  const floors: VerifiedFloor[] = [];

  for (let i = 24; i < bytes.length - 120; i++) {
    const str = readCp1254StringIndependent(bytes, rawView, i);
    if (!str || !str.text) continue;
    const at = i + 4;
    const data = at + str.slen;
    if (data + 110 >= bytes.length) continue;

    const ordinal = rawView.getInt32(data + 16, true);
    const refA = rawView.getUint32(data + 20, true);
    const marker = rawView.getUint32(data + 24, true);
    const vp = data + (v11Schema ? 4 : 0);
    const viewScale = encView.getFloat64(vp + 28, true);

    if (
      Math.abs(ordinal) > 1000 ||
      refA === 0 ||
      (marker !== 0 && marker !== 0xffffffff) ||
      !Number.isFinite(viewScale) ||
      viewScale <= 0 ||
      viewScale > 1000
    ) {
      continue;
    }

    const dupBoundsOk = [0, 1, 2, 3].every((j) => {
      const a = encView.getFloat64(vp + 36 + j * 16, true);
      const b = encView.getFloat64(vp + 44 + j * 16, true);
      return Number.isFinite(a) && Math.abs(a) <= 1e6 && a === b;
    });
    if (!dupBoundsOk) continue;

    const elevation = encView.getFloat64(data, true);
    const height = encView.getFloat64(data + 8, true);
    if (
      !Number.isFinite(elevation) ||
      Math.abs(elevation) > 1e6 ||
      !Number.isFinite(height) ||
      height < 0.1 ||
      height > 100
    ) {
      continue;
    }

    // Tavan görünüm başlığını bağımsız tara (`data + 100 .. data + 1800`)
    let viewportTitle: string | null = null;
    const titleEnd = Math.min(bytes.length - 8, data + 1800);
    for (let p = data + 100; p < titleEnd; p++) {
      const candidate = readCp1254StringIndependent(bytes, rawView, p);
      if (!candidate) continue;
      if (/ TAVANI, .* KOTU$/.test(candidate.text)) {
        viewportTitle = candidate.text;
        break;
      }
      if (candidate.text === str.text) {
        viewportTitle = candidate.text;
        break;
      }
    }

    floors.push({
      name: str.text,
      nameOffset: at,
      elevation,
      height,
      ordinal,
      liveLoadParticipationN: viewScale,
      viewportTitle,
      elemCountDeclared: null,
    });
    i = data + 100;
  }

  return floors;
}

const ELEVATOR_ANCHOR_PREFIX_INDEPENDENT = [
  0x00, 0x00, 0x00, 0x00,
  0x0a, 0x00, 0x00, 0x00,
  0x03, 0x00, 0x00, 0x00,
  0x01,
] as const;

const ELEVATOR_NONE_SENTINEL_INDEPENDENT = 0x7ffffd78;

function computePolygonAreaIndependent(points: ReadonlyArray<{ x: number; y: number }>): number {
  if (points.length < 3) return 0;
  let twiceArea = 0;
  for (let i = 0; i < points.length; i++) {
    const a = points[i]!;
    const b = points[(i + 1) % points.length]!;
    twiceArea += a.x * b.y - b.x * a.y;
  }
  return Math.abs(twiceArea) * 0.5;
}

const V11_POOL_DIA_SET_INDEPENDENT = new Set([6, 8, 10, 12, 14, 16, 18, 20, 22, 24, 25, 26, 28, 30, 32, 36, 40, 50]);

/** `v11` gövdesindeki 58 değişken uzunluklu `RebarColumnList` listesini yazıcıdan bağımsız okur. */
function scanV11RebarPoolListsIndependent(
  bytes: Uint8Array,
  encView: DataView,
  rawView: DataView,
  firstFloorOffset: number,
): number[][] | null {
  const limit = Math.min(bytes.length, firstFloorOffset);
  const tryReadEntry = (off: number): { diaMm: number; nextOff: number } | null => {
    if (off + 19 > limit) return null;
    if (rawView.getUint32(off, true) !== 1 || bytes[off + 12] !== 0) return null;
    const diaM = encView.getFloat64(off + 4, true);
    if (!Number.isFinite(diaM) || diaM < 0.005 || diaM > 0.06) return null;
    const diaMm = Math.round(diaM * 1000);
    if (Math.abs(diaM * 1000 - diaMm) > 1e-5 || !V11_POOL_DIA_SET_INDEPENDENT.has(diaMm)) return null;
    const slen = rawView.getUint32(off + 13, true);
    if (slen < 2 || slen > 6 || off + 17 + slen > limit || bytes[off + 16 + slen] !== 0) return null;
    const label = decodeCp1254(bytes.subarray(off + 17, off + 16 + slen));
    if (label !== String(diaMm)) return null;
    return { diaMm, nextOff: off + 17 + slen };
  };

  const lists: number[][] = [];
  let p = 60_000;
  while (p + 23 <= limit) {
    const cnt = rawView.getUint32(p, true);
    if (cnt >= 1 && cnt <= 24) {
      let cur = p + 4;
      const dias: number[] = [];
      let ok = true;
      for (let k = 0; k < cnt; k++) {
        const ent = tryReadEntry(cur);
        if (!ent) {
          ok = false;
          break;
        }
        dias.push(ent.diaMm);
        cur = ent.nextOff;
      }
      if (ok) {
        lists.push(dias);
        p = cur;
        continue;
      }
    }
    p++;
  }
  return lists.length > 0 ? lists : null;
}

function scanLayerOrderIndependent(
  bytes: Uint8Array,
  rawView: DataView,
  startOffset: number,
): string[] {
  const order: string[] = [];
  const seen = new Set<string>();
  const limit = Math.min(bytes.length - 8, startOffset + 12_000);
  for (let i = Math.max(88, startOffset); i < limit; i++) {
    const str = readCp1254StringIndependent(bytes, rawView, i);
    if (!str) continue;
    if (KNOWN_STRUCTURAL_LAYERS.has(str.text) && !seen.has(str.text)) {
      seen.add(str.text);
      order.push(str.text);
      i += 3 + str.slen;
    }
  }
  return order;
}

const REBAR_DIA_SET_INDEPENDENT = new Set([8, 10, 12, 14, 16, 18, 20, 22, 25, 28, 32]);
const STIRRUP_DIA_SET_INDEPENDENT = new Set([6, 8, 10, 12]);

function scanR1Independent(
  bytes: Uint8Array,
  encView: DataView,
  rawView: DataView,
  encoded: boolean,
): VerifiedMaterial[] {
  const zt = findAsciiIndependent(bytes, "TEMEL TASARIM ZARFI\0");
  if (zt < 0 || zt + 104 > bytes.length) return [];
  const n = rawView.getUint32(zt + 100, true);
  if (n < 1 || n > 512) return [];
  const countOff = zt + 104 + n * 20 + 18;
  if (countOff + 4 > bytes.length) return [];
  const count = rawView.getUint32(countOff, true);
  if (count < 1 || count > 64) return [];

  const TF_CM2_TO_MPA = 0.0980665;
  const TF_M2_TO_MPA = 0.00980665;
  const out: VerifiedMaterial[] = [];
  let cur = countOff + 4;
  for (let i = 0; i < count; i++) {
    if (cur + 13 > bytes.length) break;
    const nativeId = rawView.getUint32(cur, true);
    const kindRaw = rawView.getUint32(cur + 4, true);
    const strFlag = bytes[cur + 8];
    const nameStr = readCp1254StringIndependent(bytes, rawView, cur + 9);
    if (strFlag !== 0 || !nameStr) break;
    const floatsOff = cur + 13 + nameStr.slen;
    if (floatsOff + (encoded ? 128 : 112) > bytes.length) break;

    let fckMpa: number;
    let fykMpa: number;
    let fctkMpa: number;
    let k1Factor: number;
    let gammaS: number;
    let gammaC: number;
    let elasticModulusMpa: number;
    let poisson: number;
    let unitWeightTfM3: number;

    if (encoded) {
      fckMpa = encView.getFloat64(floatsOff + 0, true);
      fykMpa = encView.getFloat64(floatsOff + 12, true);
      fctkMpa = encView.getFloat64(floatsOff + 36, true) * TF_CM2_TO_MPA;
      k1Factor = encView.getFloat64(floatsOff + 44, true);
      gammaS = encView.getFloat64(floatsOff + 52, true);
      gammaC = encView.getFloat64(floatsOff + 60, true);
      elasticModulusMpa = encView.getFloat64(floatsOff + 68, true) * TF_M2_TO_MPA;
      poisson = encView.getFloat64(floatsOff + 76, true);
      unitWeightTfM3 = encView.getFloat64(floatsOff + 84, true);
    } else {
      fckMpa = rawView.getFloat64(floatsOff + 0, true) * TF_CM2_TO_MPA;
      fykMpa = rawView.getFloat64(floatsOff + 8, true) * TF_CM2_TO_MPA;
      fctkMpa = rawView.getFloat64(floatsOff + 24, true) * TF_CM2_TO_MPA;
      k1Factor = rawView.getFloat64(floatsOff + 32, true);
      gammaS = rawView.getFloat64(floatsOff + 40, true);
      gammaC = rawView.getFloat64(floatsOff + 48, true);
      elasticModulusMpa = rawView.getFloat64(floatsOff + 56, true) * TF_M2_TO_MPA;
      poisson = rawView.getFloat64(floatsOff + 64, true);
      unitWeightTfM3 = rawView.getFloat64(floatsOff + 72, true);
    }

    const shearModulusMpa =
      Number.isFinite(elasticModulusMpa) && Number.isFinite(poisson) && poisson > -0.99
        ? elasticModulusMpa / (2 * (1 + poisson))
        : 0;

    out.push({
      nativeId,
      kind: kindRaw === 1 ? "steel" : "concrete",
      name: nameStr.text,
      fckMpa,
      fykMpa,
      fctkMpa,
      k1Factor,
      gammaS,
      gammaC,
      elasticModulusMpa,
      poisson,
      shearModulusMpa,
      unitWeightTfM3,
    });
    cur = floatsOff + (encoded ? 128 : 112);
  }
  return out;
}

function scanR3Independent(
  bytes: Uint8Array,
  encView: DataView,
  rawView: DataView,
  firstFloorOffset: number,
  encoded: boolean,
): VerifiedR3 | null {
  let exposureClass: string | null = null;
  let koTfM3: number | null = null;
  let qtTfM2: number | null = null;
  let liveLoadParticipationN: number | null = null;
  let rCoefficientX: number | null = null;
  let rCoefficientY: number | null = null;
  let rSelectedRatio: number | null = null;
  let dCoefficientX: number | null = null;
  let dCoefficientY: number | null = null;
  let bks: 1 | 2 | 3 | null = null;
  let diaphragmMode: "rigid" | "semiRigid" | null = null;
  let eccentricity: number | null = null;
  let importanceI: number | null = null;
  let rigidFloorOrdinalX: number | null = null;
  let rigidFloorOrdinalY: number | null = null;
  let elevatorMachineRoomOrdinal: number | null = null;

  const koDistances = encoded ? [535, 561, 677] : [542, 568];
  const preLimit = Math.min(bytes.length - 8, firstFloorOffset);
  for (let at = 88; at + 8 < preLimit; at++) {
    const slen = rawView.getUint32(at, true);
    if (slen < 3 || slen > 4 || at + 4 + slen > preLimit || bytes[at + 3 + slen] !== 0) continue;
    const text = decodeCp1254(bytes.subarray(at + 4, at + 3 + slen));
    if (!EXPOSURE_CLASSES.has(text)) continue;

    let matched = false;
    for (const dist of koDistances) {
      const koOff = at + 4 - dist;
      if (koOff < 80) continue;
      const ko = encView.getFloat64(koOff, true);
      const n = encView.getFloat64(koOff - 8, true);
      const qt = encView.getFloat64(koOff + 8, true);
      const imp = encView.getFloat64(koOff + 34, true);
      const ecc = encView.getFloat64(koOff - 73, true);
      const rx = encView.getFloat64(koOff - 65, true);
      const ry = encView.getFloat64(koOff - 49, true);
      const rRatio = encView.getFloat64(koOff - 41, true);
      if (
        Number.isFinite(ko) && ko >= 100 && ko <= 500_000 &&
        Number.isFinite(n) && n >= 0.1 && n <= 1.0 &&
        Number.isFinite(qt) && qt >= 1 && qt <= 1_000 &&
        Number.isFinite(imp) && imp >= 0.5 && imp <= 2.5
      ) {
        exposureClass = text;
        koTfM3 = ko;
        qtTfM2 = qt;
        liveLoadParticipationN = n;
        eccentricity = Number.isFinite(ecc) && ecc >= 0 && ecc <= 1 ? ecc : null;
        rCoefficientX = Number.isFinite(rx) && rx > 0 && rx <= 50 ? rx : null;
        rCoefficientY = Number.isFinite(ry) && ry > 0 && ry <= 50 ? ry : null;
        rSelectedRatio = Number.isFinite(rRatio) ? rRatio : null;
        importanceI = imp;

        const rigidXOff = koOff + (encoded ? 156 : 151);
        const rigidYOff = koOff + (encoded ? 160 : 155);
        if (rigidYOff + 4 <= preLimit) {
          const rxRaw = rawView.getInt32(rigidXOff, true);
          const ryRaw = rawView.getInt32(rigidYOff, true);
          if (rxRaw >= -1 && rxRaw <= 1000) rigidFloorOrdinalX = rxRaw;
          if (ryRaw >= -1 && ryRaw <= 1000) rigidFloorOrdinalY = ryRaw;
        }

        const diaOff = koOff + (encoded ? 296 : 407);
        const bksOff = koOff + (encoded ? 317 : 424);
        const dxOff = koOff + (encoded ? 334 : 441);
        const dyOff = koOff + (encoded ? 342 : 449);
        if (diaOff < preLimit) {
          const diaByte = bytes[diaOff];
          if (diaByte === 0) diaphragmMode = "rigid";
          else if (diaByte === 1) diaphragmMode = "semiRigid";
        }
        if (bksOff + 4 <= preLimit) {
          const bksRaw = rawView.getUint32(bksOff, true);
          if (bksRaw === 1 || bksRaw === 2 || bksRaw === 3) {
            bks = bksRaw;
          }
        }
        if (dxOff + 8 <= preLimit) {
          const dx = encView.getFloat64(dxOff, true);
          if (Number.isFinite(dx) && dx > 0 && dx <= 20) dCoefficientX = dx;
        }
        if (dyOff + 8 <= preLimit) {
          const dy = encView.getFloat64(dyOff, true);
          if (Number.isFinite(dy) && dy > 0 && dy <= 20) dCoefficientY = dy;
        }

        matched = true;
        break;
      }
    }
    if (matched) break;
  }

  // Kuyruk spektrum (DSF1 / RSF1) + soilClass (specEnd+24) + 3 satır (v11 stride=80 / v10 stride=72)
  let spectrumId: string | null = null;
  let soilClass: VerifiedR3["soilClass"] = null;
  let ss: number | null = null;
  let s1: number | null = null;
  let sds: number | null = null;
  let sd1: number | null = null;
  let fs: number | null = null;
  let f1: number | null = null;
  const spectrumRows: VerifiedSpectrumRow[] = [];

  const stride = encoded ? 80 : 72;
  for (const tag of ["DSF1\0", "RSF1\0"] as const) {
    const tagOff = findAsciiIndependent(bytes, tag, Math.max(0, firstFloorOffset));
    if (tagOff >= 4 && rawView.getUint32(tagOff - 4, true) === 5) {
      const specEnd = tagOff + 5;
      if (specEnd + 100 <= bytes.length) {
        const candSs = encView.getFloat64(specEnd + 44, true);
        const candS1 = encView.getFloat64(specEnd + 52, true);
        const candSds = encView.getFloat64(specEnd + 68, true);
        const candSd1 = encView.getFloat64(specEnd + 76, true);
        if (
          Number.isFinite(candSs) && candSs >= 0 && candSs <= 20 &&
          Number.isFinite(candS1) && candS1 >= 0 && candS1 <= 20 &&
          Number.isFinite(candSds) && candSds >= 0 && candSds <= 20 &&
          Number.isFinite(candSd1) && candSd1 >= 0 && candSd1 <= 20
        ) {
          spectrumId = tag.slice(0, 4);
          const soilRaw = rawView.getUint32(specEnd + 24, true);
          soilClass = ENUM_TO_SOIL_CLASS[soilRaw] ?? null;

          for (let r = 0; r < 3; r++) {
            const base = specEnd + 44 + r * stride;
            if (base + 56 > bytes.length) break;
            const rSs = encView.getFloat64(base + 0, true);
            const rS1 = encView.getFloat64(base + 8, true);
            const rSds = encView.getFloat64(base + 24, true);
            const rSd1 = encView.getFloat64(base + 32, true);
            const rFs = encView.getFloat64(base + 40, true);
            const rF1 = encView.getFloat64(base + 48, true);
            if ([rSs, rS1, rSds, rSd1, rFs, rF1].every((v) => Number.isFinite(v) && v >= 0 && v <= 50)) {
              spectrumRows.push({ ss: rSs, s1: rS1, sds: rSds, sd1: rSd1, fs: rFs, f1: rF1 });
            }
          }

          ss = candSs;
          s1 = candS1;
          sds = candSds;
          sd1 = candSd1;
          fs = spectrumRows[0]?.fs ?? null;
          f1 = spectrumRows[0]?.f1 ?? null;
          break;
        }
      }
    }
  }

  // Kuyruk G1 enlem/boylam (`[u32 3]["G1\0"]`, hem v10 hem v11'de DÜZ LE f64)
  let latitude: number | null = null;
  let longitude: number | null = null;
  const g1Matches = findBytesIndependent(
    bytes,
    [0x03, 0x00, 0x00, 0x00, 0x47, 0x31, 0x00],
    Math.max(0, firstFloorOffset),
  );
  if (g1Matches.length > 0) {
    const g1Off = g1Matches[0]!;
    if (g1Off + 23 <= bytes.length) {
      const lat = rawView.getFloat64(g1Off + 7, true);
      const lon = rawView.getFloat64(g1Off + 15, true);
      if (Number.isFinite(lat) && Math.abs(lat) <= 90 && Number.isFinite(lon) && Math.abs(lon) <= 180) {
        latitude = lat;
        longitude = lon;
      }
    }
  }

  // Katlar sonrası proje-geneli Asansör/Makine Dairesi i32 (0x7ffffd78 = yok, aksi halde kat ordinal)
  const elevHits = findBytesIndependent(
    bytes,
    ELEVATOR_ANCHOR_PREFIX_INDEPENDENT,
    Math.max(88, firstFloorOffset),
  );
  if (elevHits.length > 0) {
    const valOff = elevHits[0]! + ELEVATOR_ANCHOR_PREFIX_INDEPENDENT.length;
    if (valOff + 4 <= bytes.length) {
      const rawVal = rawView.getInt32(valOff, true);
      if (rawVal === ELEVATOR_NONE_SENTINEL_INDEPENDENT) {
        elevatorMachineRoomOrdinal = null;
      } else if (rawVal >= -100 && rawVal <= 1000) {
        elevatorMachineRoomOrdinal = rawVal;
      }
    }
  }

  if (exposureClass === null && spectrumId === null && latitude === null) {
    return null;
  }

  return {
    exposureClass,
    koTfM3,
    qtTfM2,
    liveLoadParticipationN,
    rEntered: rCoefficientX,
    rCoefficientX,
    rCoefficientY,
    rSelectedRatio,
    dCoefficientX,
    dCoefficientY,
    bks,
    diaphragmMode,
    eccentricity,
    importanceI,
    spectrumId,
    soilClass,
    ss,
    s1,
    sds,
    sd1,
    fs,
    f1,
    spectrumRows,
    latitude,
    longitude,
    rigidFloorOrdinalX,
    rigidFloorOrdinalY,
    elevatorMachineRoomOrdinal,
  };
}

/** Eleman kaydı içindeki zlib alt-akışlarının bitiş ofsetini bağımsız bulur (tüm sürüm magic'leri). */
function findLastElementSubstreamEndIndependent(
  bytes: Uint8Array,
  rawView: DataView,
  start: number,
  end: number,
): number | null {
  let pos = Math.max(0, start);
  const limit = Math.min(bytes.length, end);
  let lastEnd: number | null = null;
  while (pos + 16 <= limit) {
    if (
      bytes[pos + 12] === 0x78 &&
      (bytes[pos + 13] === 0x9c || bytes[pos + 13] === 0xda || bytes[pos + 13] === 0x01)
    ) {
      const magic = rawView.getUint32(pos, true);
      const compLen = rawView.getUint32(pos + 4, true);
      const rawLen = rawView.getUint32(pos + 8, true);
      const streamEnd = pos + 12 + compLen;
      if (magic >= 160_000 && magic <= 250_000 && compLen >= 8 && rawLen >= 1 && streamEnd <= limit) {
        try {
          inflateIdeZlib(bytes.subarray(pos + 12, streamEnd), rawLen);
          lastEnd = streamEnd;
          pos = streamEnd;
          continue;
        } catch {
          // Geçerli zlib değilse devam et
        }
      }
    }
    pos++;
  }
  return lastEnd;
}

/** Eleman kaydı içinde alt-akış sonrası kanıtlı R4 donatı bloğunu bağımsız okur. */
function scanElementRebarIndependent(
  bytes: Uint8Array,
  encView: DataView,
  rawView: DataView,
  primitiveType: number,
  attrStart: number,
  recordLimit: number,
  encoded: boolean,
): VerifiedElementRebar | null {
  if (primitiveType !== 4 && primitiveType !== 5) return null;
  const lastStreamEnd = findLastElementSubstreamEndIndependent(
    bytes,
    rawView,
    attrStart,
    Math.min(recordLimit, attrStart + 4096),
  );
  if (lastStreamEnd === null) return null;

  if (primitiveType === 5) {
    if (!encoded) {
      // v10 kiriş R4: p-4==0 && p-8==0 ardından topDia, topCount, ..., botDia, botCount, ..., stDia, sp0, sp1
      const scanEnd = Math.min(recordLimit - 92, lastStreamEnd + 700);
      for (let p = lastStreamEnd + 32; p <= scanEnd; p++) {
        if (rawView.getInt32(p - 4, true) !== 0 || rawView.getInt32(p - 8, true) !== 0) continue;
        const topDia = rawView.getInt32(p, true);
        const topCount = rawView.getInt32(p + 4, true);
        const botDia = rawView.getInt32(p + 20, true);
        const botCount = rawView.getInt32(p + 24, true);
        const stDia = rawView.getInt32(p + 80, true);
        const sp0 = rawView.getInt32(p + 84, true);
        const sp1 = rawView.getInt32(p + 88, true);
        if (
          REBAR_DIA_SET_INDEPENDENT.has(topDia) &&
          REBAR_DIA_SET_INDEPENDENT.has(botDia) &&
          topCount >= 1 && topCount <= 24 &&
          botCount >= 1 && botCount <= 24 &&
          STIRRUP_DIA_SET_INDEPENDENT.has(stDia) &&
          sp0 >= 4 && sp0 <= 40 &&
          sp1 >= 4 && sp1 <= 40
        ) {
          return {
            kind: "beam",
            topCount,
            topDiaMm: topDia,
            bottomCount: botCount,
            bottomDiaMm: botDia,
            stirrupDiaMm: stDia,
            stirrupSpacingCm: [sp0, sp1],
          };
        }
      }
      return null;
    }

    // v11 kiriş R4: u32@p===1, BF(topDia m), u32 topCount, u32===1, ..., u32===1, BF(botDia m), u32 botCount, ..., BF(stDia m), BF(sp0 m), BF(sp1 m)
    const diaMm = (v: number) => Math.round(v * 1000);
    const spCm = (v: number) => Math.round(v * 100);
    const isDiaM = (v: number) =>
      Number.isFinite(v) && Math.abs(v * 1000 - Math.round(v * 1000)) < 1e-6 && REBAR_DIA_SET_INDEPENDENT.has(diaMm(v));
    const isStDiaM = (v: number) =>
      Number.isFinite(v) && Math.abs(v * 1000 - Math.round(v * 1000)) < 1e-6 && STIRRUP_DIA_SET_INDEPENDENT.has(diaMm(v));
    const isSpM = (v: number) =>
      Number.isFinite(v) && Math.abs(v * 100 - Math.round(v * 100)) < 1e-6 && spCm(v) >= 4 && spCm(v) <= 40;

    const scanEnd = Math.min(recordLimit - 164, lastStreamEnd + 700);
    for (let p = lastStreamEnd + 32; p <= scanEnd; p++) {
      if (rawView.getUint32(p, true) !== 1) continue;
      if (rawView.getUint32(p + 16, true) !== 1 || rawView.getUint32(p + 36, true) !== 1) continue;
      const topDia = encView.getFloat64(p + 4, true);
      if (!isDiaM(topDia)) continue;
      const topCount = rawView.getUint32(p + 12, true);
      if (topCount < 1 || topCount > 24) continue;
      const botDia = encView.getFloat64(p + 40, true);
      if (!isDiaM(botDia)) continue;
      const botCount = rawView.getUint32(p + 48, true);
      if (botCount < 1 || botCount > 24) continue;
      const stDia = encView.getFloat64(p + 140, true);
      if (!isStDiaM(stDia)) continue;
      const sp0 = encView.getFloat64(p + 148, true);
      const sp1 = encView.getFloat64(p + 156, true);
      if (!isSpM(sp0) || !isSpM(sp1)) continue;
      return {
        kind: "beam",
        topCount,
        topDiaMm: diaMm(topDia),
        bottomCount: botCount,
        bottomDiaMm: diaMm(botDia),
        stirrupDiaMm: diaMm(stDia),
        stirrupSpacingCm: [spCm(sp0), spCm(sp1)],
      };
    }
    return null;
  }

  // Kolon R4: hem v10 (36 B = 9×i32) hem v11 (`faz9-grammar.json` A2_3_v11ColumnR4: afterLastSub +85..+177)
  if (!encoded) {
    const scanEnd = Math.min(recordLimit - 36, lastStreamEnd + 220);
    for (let p = lastStreamEnd + 32; p <= scanEnd; p++) {
      const barDia = rawView.getInt32(p, true);
      const majorCount = rawView.getInt32(p + 4, true);
      const barDia2 = rawView.getInt32(p + 8, true);
      const minorCount = rawView.getInt32(p + 12, true);
      const stDia = rawView.getInt32(p + 16, true);
      const sp0 = rawView.getInt32(p + 20, true);
      const stDia2 = rawView.getInt32(p + 24, true);
      const sp1 = rawView.getInt32(p + 28, true);
      const sp2 = rawView.getInt32(p + 32, true);
      if (
        REBAR_DIA_SET_INDEPENDENT.has(barDia) &&
        barDia === barDia2 &&
        majorCount >= 1 && majorCount <= 40 &&
        minorCount >= 1 && minorCount <= 40 &&
        STIRRUP_DIA_SET_INDEPENDENT.has(stDia) &&
        stDia === stDia2 &&
        sp0 >= 4 && sp0 <= 40 &&
        sp1 >= 4 && sp1 <= 40 &&
        sp2 >= 4 && sp2 <= 40
      ) {
        return {
          kind: "column",
          majorCount,
          minorCount,
          barDiaMm: barDia,
          stirrupDiaMm: stDia,
          stirrupSpacingCm: [sp0, sp1, sp2],
        };
      }
    }
    return null;
  }

  // v11 Kolon R4: afterLastSub + 85 == -1, +89/+105/+121 == 1, +93 majorDiaM, +101 majorCount,
  // +109 minorDiaM, +117 minorCount, +125 stirrupDiaM, +133/+141/+149/+157 spacings, +177 crosstieDiaM
  if (lastStreamEnd + 185 <= recordLimit) {
    const sent = rawView.getInt32(lastStreamEnd + 85, true);
    const majType = rawView.getUint32(lastStreamEnd + 89, true);
    const minType = rawView.getUint32(lastStreamEnd + 105, true);
    const stType = rawView.getUint32(lastStreamEnd + 121, true);
    if (sent === -1 && majType === 1 && minType === 1 && stType === 1) {
      const majDiaM = encView.getFloat64(lastStreamEnd + 93, true);
      const majCnt = rawView.getUint32(lastStreamEnd + 101, true);
      const minDiaM = encView.getFloat64(lastStreamEnd + 109, true);
      const minCnt = rawView.getUint32(lastStreamEnd + 117, true);
      const stDiaM = encView.getFloat64(lastStreamEnd + 125, true);
      const spMidM = encView.getFloat64(lastStreamEnd + 133, true);
      const spTightM = encView.getFloat64(lastStreamEnd + 141, true);
      const spJoinM = encView.getFloat64(lastStreamEnd + 149, true);
      const crossDiaM = encView.getFloat64(lastStreamEnd + 177, true);

      const barDiaMm = Math.round(majDiaM * 1000);
      const stDiaMm = Math.round(stDiaM * 1000);
      const spMidCm = Math.round(spMidM * 100);
      const spTightCm = Math.round(spTightM * 100);
      const spJoinCm = Math.round(spJoinM * 100);
      const crossDiaMm = Math.round(crossDiaM * 1000);
      if (
        Number.isFinite(majDiaM) &&
        V11_POOL_DIA_SET_INDEPENDENT.has(barDiaMm) &&
        majCnt >= 1 && majCnt <= 2000 &&
        Number.isFinite(minDiaM) && minDiaM >= 0 && minDiaM <= 0.1 &&
        minCnt <= 2000 &&
        Number.isFinite(stDiaM) &&
        STIRRUP_DIA_SET_INDEPENDENT.has(stDiaMm) &&
        spMidCm >= 4 && spMidCm <= 40 &&
        spTightCm >= 4 && spTightCm <= 40 &&
        spJoinCm >= 4 && spJoinCm <= 40
      ) {
        return {
          kind: "column",
          majorCount: majCnt,
          minorCount: minCnt,
          barDiaMm,
          stirrupDiaMm: stDiaMm,
          stirrupSpacingCm: [spMidCm, spTightCm, spJoinCm],
          ...(STIRRUP_DIA_SET_INDEPENDENT.has(crossDiaMm) ? { crosstieDiaMm: crossDiaMm } : {}),
        };
      }
    }
  }
  return null;
}

/** Tip-4 Kolon (`IDE_COLUMN_ENTITY`) kesit bayrağını (`afterColor + 12`, Ghidra `140adba70` `0x200`) ve alanını bağımsız okur. */
function scanColumn4MetaIndependent(
  bytes: Uint8Array,
  rawView: DataView,
  afterColor: number,
  recordLimit: number,
  points: ReadonlyArray<{ x: number; y: number }>,
): VerifiedColumnMeta | null {
  if (afterColor + 104 > Math.min(bytes.length, recordLimit)) return null;
  const dsLockFlag = bytes[afterColor + 2] ?? 0;
  const sectionFlags = rawView.getUint32(afterColor + 12, true);
  const surfaceBlockCount = rawView.getUint32(afterColor + 24, true);
  const hasLocalProfile =
    surfaceBlockCount === 1 &&
    afterColor + 104 <= recordLimit &&
    rawView.getUint32(afterColor + 100, true) === 1;
  return {
    sectionFlags,
    isCircleFlagSet: (sectionFlags & 0x200) !== 0,
    hasLocalProfile,
    polygonAreaM2: computePolygonAreaIndependent(points),
    dsLockFlag,
  };
}

const FF8_SENTINEL_BYTES = [0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff] as const;

/** Tip-17 Perde (`IDE_PANEL_ENTITY`) kuyruğundan `subasman`, `widthRawCopy`, `groupName` ve `4431` yükünü bağımsız okur. */
function scanWall17MetaIndependent(
  bytes: Uint8Array,
  encView: DataView,
  rawView: DataView,
  afterColor: number,
  recordLimit: number,
  relations: readonly number[],
): VerifiedWallMeta {
  let soilLoadCount = 0;
  let soilLoad4431: VerifiedWallSoilLoad4431 | null = null;
  let isSubasman = false;
  let widthRawCopy: number | null = null;
  let groupName = "";

  // 1. 4431 toprak/su yükü listesi (`afterColor + 505..545` içindeki ff*8 sonrası u32 count + 52 B)
  const loadFf8Hits = findBytesIndependent(
    bytes,
    FF8_SENTINEL_BYTES,
    afterColor + 505,
    Math.min(recordLimit, afterColor + 545),
  );
  if (loadFf8Hits.length > 0) {
    const listOff = loadFf8Hits[0]! + 8;
    if (listOff + 4 <= recordLimit) {
      const cnt = rawView.getUint32(listOff, true);
      if (cnt <= 16) {
        soilLoadCount = cnt;
        if (cnt >= 1 && listOff + 56 <= recordLimit) {
          const topElevationM = encView.getFloat64(listOff + 30, true);
          const surchargeTfM2 = encView.getFloat64(listOff + 38, true);
          const waterLoadEnabled = bytes[listOff + 46] === 1;
          const waterLevelM = encView.getFloat64(listOff + 48, true);
          if (
            Number.isFinite(topElevationM) && Math.abs(topElevationM) <= 1e4 &&
            Number.isFinite(surchargeTfM2) && surchargeTfM2 >= 0 && surchargeTfM2 <= 1e4 &&
            Number.isFinite(waterLevelM) && Math.abs(waterLevelM) <= 1e4
          ) {
            soilLoad4431 = { topElevationM, surchargeTfM2, waterLevelM, waterLoadEnabled };
          }
        }
      }
    }
  }

  // 2. Subasman (`ff8+8`), 3× kalınlık kopyası (`ff8+15`) ve Perde Grubu (`ff8+105`)
  const bodyFf8Hits = findBytesIndependent(
    bytes,
    FF8_SENTINEL_BYTES,
    afterColor + 1000,
    Math.min(recordLimit, afterColor + 4500),
  );
  for (const ff8 of bodyFf8Hits) {
    if (ff8 + 115 > recordLimit) continue;
    // Ortak v10/v11 bağımsız imza: `ff*8 | u8 subasman | 00 00 02 00 00 00 | f64(3*t)`
    const flag = bytes[ff8 + 8];
    if (
      (flag === 0 || flag === 1) &&
      bytes[ff8 + 9] === 0 &&
      bytes[ff8 + 10] === 0 &&
      bytes[ff8 + 11] === 2 &&
      bytes[ff8 + 12] === 0 &&
      bytes[ff8 + 13] === 0 &&
      bytes[ff8 + 14] === 0
    ) {
      const wCopy = encView.getFloat64(ff8 + 15, true);
      const grp = readCp1254StringIndependent(bytes, rawView, ff8 + 105);
      if (Number.isFinite(wCopy) && wCopy > 0 && wCopy <= 30 && grp !== null) {
        isSubasman = flag === 1;
        widthRawCopy = wCopy;
        groupName = grp.text;
        break;
      }
    }
  }

  return {
    isSubasman,
    groupName,
    widthRawCopy,
    soilLoadCount,
    soilLoad4431,
    childDioIds: [...relations],
  };
}

/** Tip-18 Perde Boşluğu (`IDE_DIO_ENTITY`) kuyruğunu bağımsız okur (`.\DIO\default.dio` @ end-391 çapası). */
function scanDio18MetaIndependent(
  bytes: Uint8Array,
  encView: DataView,
  rawView: DataView,
  afterColor: number,
  recordLimit: number,
  nativeZ: number,
  refsList2: readonly number[],
): VerifiedDioMeta {
  const ownerNativeId = refsList2.length > 0 ? refsList2[0]! : null;
  const openingKind: VerifiedDioMeta["openingKind"] =
    Math.abs(nativeZ) <= 1e-6 ? "door_v0" : "window_vPos";

  let positionAlignMode: number | null = null;
  let positionOffsetM: number | null = null;
  let openingWidthM: number | null = null;
  let openingHeightM: number | null = null;
  let hostThicknessM: number | null = null;

  const anchorStrOff = findAsciiIndependent(
    bytes,
    ".\\DIO\\default.dio\0",
    afterColor,
    Math.min(recordLimit, afterColor + 45_000),
  );
  if (anchorStrOff >= 4 && rawView.getUint32(anchorStrOff - 4, true) === 18) {
    // Yapısal çapa: `.\DIO\default.dio\0` (u32 len=18 @ base) konumuna göre
    // hem v11 (end-391) hem v10 (end-278) için positionOffset/alignMode/width/height/thickness göreli ofsetleri özdeş
    // (-145 / -137 / -133 / -125 / -93)!
    const base = anchorStrOff - 4;
    if (base - 145 >= afterColor && base - 85 <= bytes.length) {
      const posOff = encView.getFloat64(base - 145, true);
      const alignMode = rawView.getUint32(base - 137, true);
      const w = encView.getFloat64(base - 133, true);
      const h = encView.getFloat64(base - 125, true);
      const t = encView.getFloat64(base - 93, true);
      if (Number.isFinite(posOff) && Math.abs(posOff) <= 200) positionOffsetM = posOff;
      if (alignMode <= 4) positionAlignMode = alignMode;
      if (Number.isFinite(w) && w > 0 && w <= 50) openingWidthM = w;
      if (Number.isFinite(h) && h > 0 && h <= 50) openingHeightM = h;
      if (Number.isFinite(t) && t > 0 && t <= 10) hostThicknessM = t;
    }
  }

  return {
    ownerNativeId,
    openingKind,
    sillElevationM: nativeZ,
    positionAlignMode,
    positionOffsetM,
    openingWidthM,
    openingHeightM,
    hostThicknessM,
  };
}

/** Tip-43 Döşeme / Radye (`IDE_SLAB_ENTITY`, `prim=7`, `p+246 = 1 | 2`) gövdesini bağımsız okur. */
function scanSlab43MetaIndependent(
  bytes: Uint8Array,
  encView: DataView,
  rawView: DataView,
  nameEnd: number,
  recordLimit: number,
  thicknessM: number,
  encoded: boolean,
  relations: readonly number[],
  refsList2: readonly number[],
): VerifiedSlabMeta | null {
  const shift = encoded ? 4 : 0;
  if (nameEnd + 536 + shift > Math.min(bytes.length, recordLimit)) return null;
  if (rawView.getUint32(nameEnd + 466, true) !== 43) return null;
  if (encoded && rawView.getUint32(nameEnd + 470, true) !== 36) return null;

  const slabKindRaw = rawView.getUint32(nameEnd + 246, true);
  const slabKind: 1 | 2 = slabKindRaw === 2 ? 2 : 1;
  const slabTypeRaw = rawView.getUint32(nameEnd + 250, true);
  if (slabTypeRaw !== 0 && slabTypeRaw !== 1 && slabTypeRaw !== 2) return null;
  const areaM2 = encView.getFloat64(nameEnd + 258, true);
  const deadTfM2 = encView.getFloat64(nameEnd + 497 + shift, true);
  const finishTfM2 = encView.getFloat64(nameEnd + 505 + shift, true);
  const liveTfM2 = encView.getFloat64(nameEnd + 513 + shift, true);
  if (![areaM2, deadTfM2, finishTfM2, liveTfM2].every((v) => Number.isFinite(v) && v >= 0 && v <= 1e5)) {
    return null;
  }

  const customGFlag = bytes[nameEnd + 521 + shift] ?? 0;
  const customQFlag = bytes[nameEnd + 522 + shift] ?? 0;
  const gComboIdx = rawView.getInt32(nameEnd + 523 + shift, true);
  const qComboIdx = rawView.getInt32(nameEnd + 527 + shift, true);

  let axis1Type: number | null = null;
  let axis2Type: number | null = null;
  const ax1Off = nameEnd + 744 + shift;
  const boundEnd = Math.min(bytes.length, recordLimit);
  if (ax1Off + 96 <= boundEnd) {
    const a1 = rawView.getFloat64(ax1Off + 8, true);
    const b1 = rawView.getFloat64(ax1Off + 16, true);
    if (Number.isFinite(a1) && Number.isFinite(b1) && Math.abs(a1 * a1 + b1 * b1 - 1) < 1e-6) {
      axis1Type = rawView.getUint32(ax1Off, true);
      if (encoded) {
        const ax2Off = nameEnd + 1359;
        if (ax2Off + 96 <= boundEnd) {
          const a2 = rawView.getFloat64(ax2Off + 8, true);
          const b2 = rawView.getFloat64(ax2Off + 16, true);
          if (Number.isFinite(a2) && Number.isFinite(b2) && Math.abs(a2 * a2 + b2 * b2 - 1) < 1e-6) {
            axis2Type = rawView.getUint32(ax2Off, true);
          }
        }
      } else {
        // v10'da Axis2 ortogonal normalize düz f64 denklemiyle bağımsız taranır (`a_blok D31`: +2375)
        const scanEnd = Math.min(boundEnd - 88, nameEnd + 3900);
        for (let eqOff = nameEnd + 950; eqOff <= scanEnd; eqOff++) {
          const a2 = rawView.getFloat64(eqOff, true);
          const b2 = rawView.getFloat64(eqOff + 8, true);
          const d2 = rawView.getFloat64(eqOff + 16, true);
          if (
            Number.isFinite(a2) &&
            Number.isFinite(b2) &&
            Number.isFinite(d2) &&
            Math.abs(a2 * a2 + b2 * b2 - 1) < 1e-6 &&
            Math.abs(a1 * a2 + b1 * b2) < 1e-6
          ) {
            const x0 = rawView.getFloat64(eqOff + 24, true);
            const y0 = rawView.getFloat64(eqOff + 32, true);
            const x1 = rawView.getFloat64(eqOff + 40, true);
            const y1 = rawView.getFloat64(eqOff + 48, true);
            if (
              [x0, y0, x1, y1].every((v) => Number.isFinite(v) && Math.abs(v) <= 1e6) &&
              Math.hypot(x1 - x0, y1 - y0) >= 0.01 &&
              Math.abs(a2 * x0 + b2 * y0 + d2) < 1e-5 &&
              Math.abs(a2 * x1 + b2 * y1 + d2) < 1e-5
            ) {
              axis2Type = rawView.getUint32(eqOff - 8, true);
              break;
            }
          }
        }
      }
    }
  }

  let koMultiplier: number | null = null;
  if (encoded) {
    if (nameEnd + 2560 <= boundEnd) {
      const k = encView.getFloat64(nameEnd + 2552, true);
      if (Number.isFinite(k) && k > 0 && k <= 1000) koMultiplier = k;
    }
  } else {
    // v10: 360.0 / 240.0 sehim sınırları çiftinden -179 B geri giderek koMultiplier oku
    const scanStart = nameEnd + 4000;
    const scanStop = Math.min(boundEnd - 16, nameEnd + 5000);
    for (let o = scanStart; o <= scanStop; o++) {
      if (
        Math.abs(rawView.getFloat64(o, true) - 360.0) < 1e-6 &&
        Math.abs(rawView.getFloat64(o + 8, true) - 240.0) < 1e-6 &&
        o - 179 >= nameEnd
      ) {
        const k = rawView.getFloat64(o - 179, true);
        if (Number.isFinite(k) && k > 0 && k <= 1000) koMultiplier = k;
        break;
      }
    }
  }

  return {
    slabKind,
    slabType: slabTypeRaw,
    areaM2,
    thicknessM,
    deadTfM2,
    finishTfM2,
    liveTfM2,
    customGFlag,
    customQFlag,
    gComboIdx,
    qComboIdx,
    childHoleIds: [...relations],
    raftEdgeIds: slabKind === 2 ? [...refsList2] : [],
    axis1Type,
    axis2Type,
    koMultiplier,
  };
}

/** Tip-13 Döşeme Boşluğu (`IDE_SLAB_HOLE_ENTITY`, `prim=13`) kuyruğunu ve iç kontur köşelerini bağımsız okur. */
function scanSlabHole13MetaIndependent(
  bytes: Uint8Array,
  encView: DataView,
  rawView: DataView,
  nameEnd: number,
  recordLimit: number,
  encoded: boolean,
  refsList2: readonly number[],
): VerifiedSlabHoleMeta {
  const hostSlabNativeId = refsList2.length > 0 ? refsList2[0]! : null;
  const boundEnd = Math.min(bytes.length, recordLimit);
  const afterColor = nameEnd + 4;
  const innerPolygon: Array<{ x: number; y: number }> = [];
  let innerPolygonAreaM2: number | null = null;
  let sig13Off = nameEnd + 205;

  // İç poligon köşeleri: afterColor + 33 = u32 N, ardından N × 16 B düz LE f64 (x, y)
  if (afterColor + 37 <= boundEnd) {
    const n = rawView.getUint32(afterColor + 33, true);
    const dynamicSig13Off = afterColor + 41 + n * 40;
    if (n >= 3 && n <= 1024 && dynamicSig13Off + (encoded ? 21 : 13) <= boundEnd) {
      let validPoly = true;
      for (let i = 0; i < n; i++) {
        const px = rawView.getFloat64(afterColor + 37 + i * 16, true);
        const py = rawView.getFloat64(afterColor + 37 + i * 16 + 8, true);
        if (!Number.isFinite(px) || !Number.isFinite(py) || Math.abs(px) > 1e6 || Math.abs(py) > 1e6) {
          validPoly = false;
          break;
        }
        innerPolygon.push({ x: px, y: py });
      }
      if (validPoly && rawView.getUint32(dynamicSig13Off, true) === 13) {
        innerPolygonAreaM2 = computePolygonAreaIndependent(innerPolygon);
        sig13Off = dynamicSig13Off;
      } else {
        innerPolygon.length = 0;
      }
    }
  }

  const needed = encoded ? 21 : 13;
  if (sig13Off + needed <= boundEnd && rawView.getUint32(sig13Off, true) === 13) {
    const rebarActive = bytes[sig13Off + 4] === 1;
    if (encoded) {
      const diaM = encView.getFloat64(sig13Off + 9, true);
      const rebarCount = rawView.getUint32(sig13Off + 17, true);
      return {
        hostSlabNativeId,
        rebarActive,
        rebarDiaMm: Number.isFinite(diaM) && diaM > 0 && diaM < 0.2 ? Math.round(diaM * 1000) : null,
        rebarCount: rebarCount <= 100 ? rebarCount : null,
        innerPolygon,
        innerPolygonAreaM2,
      };
    }
    const rebarDiaMm = rawView.getUint32(sig13Off + 5, true);
    const rebarCount = rawView.getUint32(sig13Off + 9, true);
    return {
      hostSlabNativeId,
      rebarActive,
      rebarDiaMm: rebarDiaMm > 0 && rebarDiaMm <= 100 ? rebarDiaMm : null,
      rebarCount: rebarCount <= 100 ? rebarCount : null,
      innerPolygon,
      innerPolygonAreaM2,
    };
  }
  return {
    hostSlabNativeId,
    rebarActive: false,
    rebarDiaMm: null,
    rebarCount: null,
    innerPolygon,
    innerPolygonAreaM2,
  };
}

/** `BAND` Bant Kiriş (`prim=128`) kuyruğunu bağımsız okur. */
function scanBand128MetaIndependent(
  bytes: Uint8Array,
  encView: DataView,
  rawView: DataView,
  nameEnd: number,
  recordLimit: number,
  encoded: boolean,
): VerifiedBandMeta | null {
  const minBodyLen = encoded ? 179 : 159;
  if (nameEnd + minBodyLen > Math.min(bytes.length, recordLimit)) return null;
  const isInnerBand = bytes[nameEnd + 137] === 1;
  const rebarCount = rawView.getUint32(nameEnd + 138, true);
  if (encoded) {
    const rebarDiaM = encView.getFloat64(nameEnd + 146, true);
    const stirrupSpacingM = encView.getFloat64(nameEnd + 154, true);
    const isUStirrup = rawView.getUint32(nameEnd + 162, true) === 1;
    const stirrupDiaM = encView.getFloat64(nameEnd + 166, true);
    if (![rebarDiaM, stirrupSpacingM, stirrupDiaM].every((v) => Number.isFinite(v) && v > 0 && v < 2)) {
      return null;
    }
    return {
      isInnerBand,
      rebarCount,
      rebarDiaMm: Math.round(rebarDiaM * 1000),
      stirrupDiaMm: Math.round(stirrupDiaM * 1000),
      stirrupSpacingM,
      isUStirrup,
    };
  }
  const rebarDiaMm = rawView.getUint32(nameEnd + 142, true);
  const stirrupDiaMm = rawView.getUint32(nameEnd + 146, true);
  const stirrupSpacingM = encView.getFloat64(nameEnd + 150, true);
  if (!Number.isFinite(stirrupSpacingM) || stirrupSpacingM <= 0 || stirrupSpacingM > 2) return null;
  return {
    isInnerBand,
    rebarCount,
    rebarDiaMm,
    stirrupDiaMm,
    stirrupSpacingM,
    isUStirrup: null,
  };
}

/** `10030` Çizgisel Döşeme Yükü (`prim=36`, v11 `kgf/m`) kuyruğunu bağımsız okur. */
function scanLinearLoad36MetaIndependent(
  bytes: Uint8Array,
  encView: DataView,
  rawView: DataView,
  nameEnd: number,
  recordLimit: number,
): VerifiedLinearLoadMeta | null {
  if (nameEnd + 53 > Math.min(bytes.length, recordLimit)) return null;
  if (rawView.getUint32(nameEnd + 20, true) !== 36) return null;
  const deadKgfPerM = encView.getFloat64(nameEnd + 37, true);
  const liveKgfPerM = encView.getFloat64(nameEnd + 45, true);
  if (!Number.isFinite(deadKgfPerM) || !Number.isFinite(liveKgfPerM)) return null;
  if (deadKgfPerM < 0 || deadKgfPerM > 1e8 || liveKgfPerM < 0 || liveKgfPerM > 1e8) return null;
  return { deadKgfPerM, liveKgfPerM };
}

/** Sürekli Temel (`prim=12`, v11) gövdesini bağımsız okur. */
function scanContinuousFooting12MetaIndependent(
  bytes: Uint8Array,
  encView: DataView,
  nameEnd: number,
  recordLimit: number,
): VerifiedContinuousFootingMeta | null {
  if (nameEnd + 201 > Math.min(bytes.length, recordLimit)) return null;
  const cantileversAndSteps6x: number[] = [];
  for (const rel of [41, 49, 57, 65, 73, 81]) {
    const v = encView.getFloat64(nameEnd + rel, true);
    if (!Number.isFinite(v) || v < 0 || v > 50) return null;
    cantileversAndSteps6x.push(v);
  }
  const heightM = encView.getFloat64(nameEnd + 89, true);
  const bentAngleDeg = encView.getFloat64(nameEnd + 97, true);
  const stemWidthM = encView.getFloat64(nameEnd + 193, true);
  if (
    !Number.isFinite(heightM) || heightM <= 0 || heightM > 50 ||
    !Number.isFinite(bentAngleDeg) || bentAngleDeg < 0 || bentAngleDeg > 180 ||
    !Number.isFinite(stemWidthM) || stemWidthM <= 0 || stemWidthM > 50
  ) {
    return null;
  }
  return { cantileversAndSteps6x, heightM, bentAngleDeg, stemWidthM };
}

/** Tekil Temel (`prim=28`, v11 `>=211001`) gövdesini bağımsız okur. */
function scanPadFooting28MetaIndependent(
  bytes: Uint8Array,
  encView: DataView,
  rawView: DataView,
  nameEnd: number,
  recordLimit: number,
  refsList2: readonly number[],
): VerifiedPadFootingMeta | null {
  if (nameEnd + 446 > Math.min(bytes.length, recordLimit)) return null;
  const hostColumnNativeId = refsList2.length > 0 ? refsList2[0]! : null;
  // RAW PLAIN f64 (Blowfish uygulanmaz!)
  const cantileverX = rawView.getFloat64(nameEnd + 33, true);
  const cantileverY = rawView.getFloat64(nameEnd + 41, true);
  const lxM = rawView.getFloat64(nameEnd + 49, true);
  const lyM = rawView.getFloat64(nameEnd + 57, true);
  // Blowfish f64
  const frameOffsetM = encView.getFloat64(nameEnd + 422, true);
  const edgeHeightM = encView.getFloat64(nameEnd + 430, true);
  const colFaceHeightM = encView.getFloat64(nameEnd + 438, true);
  if (
    ![cantileverX, cantileverY, lxM, lyM, frameOffsetM, edgeHeightM, colFaceHeightM].every(
      (v) => Number.isFinite(v) && v >= 0 && v <= 100,
    ) ||
    lxM <= 0 ||
    lyM <= 0
  ) {
    return null;
  }
  return {
    hostColumnNativeId,
    cantileverX,
    cantileverY,
    lxM,
    lyM,
    frameOffsetM,
    edgeHeightM,
    colFaceHeightM,
  };
}

/** Temel Bağ Kirişi (`prim=15`, v11) gövdesini bağımsız okur. */
function scanTieBeam15MetaIndependent(
  bytes: Uint8Array,
  encView: DataView,
  nameEnd: number,
  recordLimit: number,
): VerifiedTieBeamMeta | null {
  if (nameEnd + 274 > Math.min(bytes.length, recordLimit)) return null;
  const heightM = encView.getFloat64(nameEnd + 266, true);
  if (!Number.isFinite(heightM) || heightM <= 0 || heightM > 50) return null;
  return { heightM };
}

/** Tip-40 Merdiven (`prim=40`, v11 `>=211009` & v10 `201091`) gövdesini bağımsız okur. */
function scanStair40MetaIndependent(
  bytes: Uint8Array,
  encView: DataView,
  rawView: DataView,
  nameEnd: number,
  recordLimit: number,
  encoded: boolean,
): VerifiedStairMeta | null {
  const boundEnd = Math.min(bytes.length, recordLimit);
  if (!encoded) {
    // v10 (`201091`): `afterColor = nameEnd + 4`; `THICK\0` + `MERDİVEN KALINLIĞI\0` sonrası `thicknessM`
    // (`B_BLOK M131` @+627; legacy `suheyla M01` @+611), 10 kenar mesnet (`u8` mode `@dOff-8`),
    // `rotationDeg` `"merdiven\0"` dizesi bitiminde.
    const afterColor = nameEnd + 4;
    if (afterColor + 3571 > boundEnd) return null;

    const isM131Layout =
      rawView.getUint32(afterColor + 593, true) === 6 &&
      findAsciiIndependent(bytes, "THICK\0", afterColor + 597, Math.min(boundEnd, afterColor + 604)) === afterColor + 597;
    const thicknessOff = isM131Layout ? afterColor + 627 : afterColor + 611;
    const thicknessM = encView.getFloat64(thicknessOff, true);
    if (!Number.isFinite(thicknessM) || thicknessM <= 0 || thicknessM > 5) return null;

    const v10DistOffsets = isM131Layout
      ? [2955, 3022, 3066, 3110, 3154, 3198, 3265, 3331, 3379, 3423]
      : [2968, 3034, 3100, 3166, 3232, 3298, 3364, 3430, 3496, 3563];
    const supportModes12: number[] = [];
    const supportDistances12: number[] = [];
    for (const rel of v10DistOffsets) {
      const dOff = afterColor + rel;
      if (dOff + 8 > boundEnd) return null;
      supportModes12.push(bytes[dOff - 8] ?? 0);
      supportDistances12.push(encView.getFloat64(dOff, true));
    }

    const descAnchor = findAsciiIndependent(bytes, "merdiven\0", afterColor, boundEnd);
    if (descAnchor < 0) return null;
    const rotOff = descAnchor + 9;
    if (rotOff + 8 > boundEnd) return null;
    const rotationDeg = encView.getFloat64(rotOff, true);
    if (!Number.isFinite(rotationDeg) || Math.abs(rotationDeg) > 3600) return null;

    return {
      thicknessM,
      supportModes12,
      supportDistances12,
      axisCount: 0,
      axisOwnAreaFlags2298: [],
      rotationDeg,
      smartConnect2323: false,
    };
  }

  // `nameEnd + 5794` = axisCount, ardından `axisCount * 472` + 1004 B kuyruk
  if (nameEnd + 5798 > boundEnd) return null;
  const thicknessM = encView.getFloat64(nameEnd + 648, true);
  if (!Number.isFinite(thicknessM) || thicknessM <= 0 || thicknessM > 5) return null;

  const distRelOffsets = [2525, 2591, 2657, 2723, 2789, 2855, 2921, 2987, 3053, 3120, 3187, 3254];
  const supportModes12: number[] = [];
  const supportDistances12: number[] = [];
  for (const rel of distRelOffsets) {
    const dOff = nameEnd + rel;
    if (dOff + 8 > boundEnd) return null;
    supportModes12.push(bytes[dOff - 8] ?? 0);
    supportDistances12.push(encView.getFloat64(dOff, true));
  }

  const axisCountOff = nameEnd + 5794;
  const axisCount = rawView.getUint32(axisCountOff, true);
  if (axisCount > 32) return null;

  const axesStart = axisCountOff + 4;
  const postAxesStart = axesStart + axisCount * 472;
  if (postAxesStart + 1004 > boundEnd) return null;

  const axisOwnAreaFlags2298: number[] = [];
  for (let i = 0; i < axisCount; i++) {
    axisOwnAreaFlags2298.push(bytes[axesStart + i * 472 + 431] ?? 0);
  }

  const rotationDeg = encView.getFloat64(postAxesStart + 65, true);
  if (!Number.isFinite(rotationDeg) || Math.abs(rotationDeg) > 3600) return null;

  const smartByte = bytes[postAxesStart + 1003];
  if (smartByte !== 0 && smartByte !== 1) return null;

  return {
    thicknessM,
    supportModes12,
    supportDistances12,
    axisCount,
    axisOwnAreaFlags2298,
    rotationDeg,
    smartConnect2323: smartByte === 1,
  };
}

function scanElementsIndependent(
  bytes: Uint8Array,
  encView: DataView,
  rawView: DataView,
  floorsInFileOrder: readonly VerifiedFloor[],
  encoded: boolean,
): VerifiedElement[] {
  if (floorsInFileOrder.length === 0) return [];
  const firstFloorOff = floorsInFileOrder[0]!.nameOffset;
  const padLen = encoded ? 16 : 0;
  const out: VerifiedElement[] = [];
  const seenGeom = new Set<number>();

  // Önce tüm eleman ad/renk/bbox adaylarını bağımsız tara
  const candidates: Array<{
    nameOffset: number;
    name: string;
    nameByteLength: number;
    bbox: [number, number, number, number];
  }> = [];
  for (let i = firstFloorOff; i < bytes.length - 24; i++) {
    const str = readCp1254StringIndependent(bytes, rawView, i);
    if (!str) continue;
    const at = i + 4;
    if (at < 21 || at + str.slen + 4 > bytes.length) continue;
    const color = rawView.getUint32(at + str.slen, true);
    if (color < 999999000 || color > 1000001000) continue;
    const b0 = rawView.getFloat32(at - 21, true);
    const b1 = rawView.getFloat32(at - 17, true);
    const b2 = rawView.getFloat32(at - 13, true);
    const b3 = rawView.getFloat32(at - 9, true);
    if (![b0, b1, b2, b3].every((v) => Number.isFinite(v) && Math.abs(v) <= 1e6)) continue;
    if (b2 < b0 - 0.0001 || b3 < b1 - 0.0001) continue;
    candidates.push({
      nameOffset: at,
      name: str.text,
      nameByteLength: str.slen,
      bbox: [b0, b1, b2, b3],
    });
  }

  for (let ci = 0; ci < candidates.length; ci++) {
    const c = candidates[ci]!;
    const nextCandidateLimit =
      ci + 1 < candidates.length ? Math.max(c.nameOffset + 64, candidates[ci + 1]!.nameOffset - 40) : bytes.length;
    const bboxOff = c.nameOffset - 21;
    const minOff = Math.max(firstFloorOff, c.nameOffset - 16384);
    for (let p = bboxOff - (36 + padLen); p >= minOff; p--) {
      if (seenGeom.has(p)) continue;
      const primitiveType = rawView.getUint32(p, true);
      const count = rawView.getUint32(p + 4, true);
      if (
        primitiveType < 1 ||
        primitiveType > 200 ||
        count < 1 ||
        (count === 1 && primitiveType !== 40) ||
        count > 2048
      ) {
        continue;
      }
      // Boş adlı kayıtlar yalnızca Tip-13 (döşeme boşluğu) ve Tip-36 (10030 çizgisel yük) olabilir
      if (!c.name && primitiveType !== 13 && primitiveType !== 36) continue;
      const tail = p + 8 + count * 16;
      if (tail + 36 + padLen > bboxOff) continue;

      const nativeId = rawView.getUint32(tail, true);
      const nativeZ = encView.getFloat64(tail + 4, true) * (encoded ? 0.5 : 1);
      const width = encView.getFloat64(tail + 12, true) * (encoded ? 1 / 3 : 1);
      const layerId = rawView.getUint32(tail + 20, true);
      if (
        nativeId === 0 ||
        !Number.isFinite(nativeZ) || Math.abs(nativeZ) > 1e6 ||
        !Number.isFinite(width) || width < 0 || width > 1000 ||
        layerId > 100000
      ) {
        continue;
      }

      let cur = tail + 24;
      let valid = true;
      let rotation = 0;
      const relations: number[] = [];
      const refsList2: number[] = [];
      for (let list = 0; list < 3; list++) {
        if (cur + 4 > bboxOff) {
          valid = false;
          break;
        }
        const len = rawView.getUint32(cur, true);
        cur += 4;
        if (len > 4096 || cur + len * 4 > bboxOff) {
          valid = false;
          break;
        }
        if (list === 1) {
          for (let j = 0; j < len; j++) relations.push(rawView.getUint32(cur + j * 4, true));
        } else if (list === 2) {
          for (let j = 0; j < len; j++) refsList2.push(rawView.getUint32(cur + j * 4, true));
        }
        cur += len * 4;
        if (list === 0) {
          cur += padLen;
          if (cur + 8 > bboxOff) {
            valid = false;
            break;
          }
          rotation = encView.getFloat64(cur, true);
          cur += 8;
        }
      }
      if (!valid || cur + 8 !== bboxOff || !Number.isFinite(rotation)) continue;
      const lateralOffset = encView.getFloat64(cur, true);
      if (!Number.isFinite(lateralOffset) || Math.abs(lateralOffset) > 1000) continue;

      const tol = Math.max(0.0005, ...c.bbox.map((v) => Math.abs(v) * 2e-6));
      const points: Array<{ x: number; y: number }> = [];
      for (let j = 0; j < count; j++) {
        const x = encView.getFloat64(p + 8 + j * 16, true);
        const y = encView.getFloat64(p + 16 + j * 16, true);
        if (
          !Number.isFinite(x) || !Number.isFinite(y) ||
          x < c.bbox[0] - tol || x > c.bbox[2] + tol ||
          y < c.bbox[1] - tol || y > c.bbox[3] + tol
        ) {
          valid = false;
          break;
        }
        points.push({ x, y });
      }
      if (!valid) continue;

      seenGeom.add(p);

      // Elemanın ait olduğu dosya kat bloğunu bul ve onun gerçek `ordinal`'ını kullan!
      let ownerFloor = floorsInFileOrder[0]!;
      for (let fi = 0; fi < floorsInFileOrder.length; fi++) {
        if (c.nameOffset >= floorsInFileOrder[fi]!.nameOffset) {
          ownerFloor = floorsInFileOrder[fi]!;
        }
      }
      const floorIndex = ownerFloor.ordinal;

      // Kiriş yüksekliği ve native duvar yükü (`afterStr2: wallLoadCustom, catalogId, wallHeight`)
      let height: number | null = null;
      let wallLoadKnPerM: number | null = null;
      const attrBase = c.nameOffset + c.nameByteLength;
      if (primitiveType === 5 && attrBase + 322 <= bytes.length && rawView.getUint32(attrBase + 262, true) === 1) {
        const hCand = encView.getFloat64(attrBase + 266, true);
        if (Number.isFinite(hCand) && hCand > 0.01 && hCand <= 100) {
          height = hCand;
        }
        // Native kiriş kesit/ad etiketleri (`"25/50"` + 92 B + `"K101 25/50"`) sonrasından duvar yükü oku
        const afterColor = attrBase + 4;
        const labelScanEnd = Math.min(bytes.length - 30, afterColor + 720);
        for (let q = afterColor + 500; q < labelScanEnd; q++) {
          const secStr = readCp1254StringIndependent(bytes, rawView, q);
          if (!secStr || !/^\d+(?:[.,]\d+)?\/\d+(?:[.,]\d+)?$/.test(secStr.text)) continue;
          const str2Off = q + 4 + secStr.slen + 92;
          const fullStr = readCp1254StringIndependent(bytes, rawView, str2Off);
          if (!fullStr) continue;
          const wallBase = str2Off + 4 + fullStr.slen;
          if (wallBase + 20 <= bytes.length) {
            const unitWeightTfM2 = encView.getFloat64(wallBase, true);
            const wallHeightM = encView.getFloat64(wallBase + 12, true);
            if (
              Number.isFinite(unitWeightTfM2) &&
              unitWeightTfM2 > 0 &&
              unitWeightTfM2 < 100 &&
              Number.isFinite(wallHeightM) &&
              wallHeightM > 0 &&
              wallHeightM < 100
            ) {
              wallLoadKnPerM = Number((unitWeightTfM2 * 10 * wallHeightM).toFixed(6));
            }
          }
          break;
        }
      }

      const rebar = scanElementRebarIndependent(
        bytes,
        encView,
        rawView,
        primitiveType,
        attrBase + 4,
        nextCandidateLimit,
        encoded,
      );

      const columnMeta =
        primitiveType === 4
          ? scanColumn4MetaIndependent(bytes, rawView, attrBase + 4, nextCandidateLimit, points)
          : null;

      const wallMeta =
        primitiveType === 17
          ? scanWall17MetaIndependent(bytes, encView, rawView, attrBase + 4, nextCandidateLimit, relations)
          : null;

      const dioMeta =
        primitiveType === 18
          ? scanDio18MetaIndependent(bytes, encView, rawView, attrBase + 4, nextCandidateLimit, nativeZ, refsList2)
          : null;

      const slabMeta =
        primitiveType === 7
          ? scanSlab43MetaIndependent(
              bytes,
              encView,
              rawView,
              attrBase,
              nextCandidateLimit,
              width,
              encoded,
              relations,
              refsList2,
            )
          : null;

      const slabHoleMeta =
        primitiveType === 13
          ? scanSlabHole13MetaIndependent(bytes, encView, rawView, attrBase, nextCandidateLimit, encoded, refsList2)
          : null;

      const bandMeta =
        primitiveType === 128
          ? scanBand128MetaIndependent(bytes, encView, rawView, attrBase, nextCandidateLimit, encoded)
          : null;

      const linearLoadMeta =
        primitiveType === 36
          ? scanLinearLoad36MetaIndependent(bytes, encView, rawView, attrBase, nextCandidateLimit)
          : null;

      const raftEdgeMeta =
        primitiveType === 45
          ? { hostRaftNativeId: relations.length > 0 ? relations[0]! : null }
          : null;

      const continuousFootingMeta =
        primitiveType === 12
          ? scanContinuousFooting12MetaIndependent(bytes, encView, attrBase, nextCandidateLimit)
          : null;

      const padFootingMeta =
        primitiveType === 28 && encoded
          ? scanPadFooting28MetaIndependent(bytes, encView, rawView, attrBase, nextCandidateLimit, refsList2)
          : null;

      const tieBeamMeta =
        primitiveType === 15 && encoded
          ? scanTieBeam15MetaIndependent(bytes, encView, attrBase, nextCandidateLimit)
          : null;

      const stairMeta =
        primitiveType === 40
          ? scanStair40MetaIndependent(bytes, encView, rawView, attrBase, nextCandidateLimit, encoded)
          : null;

      if (primitiveType === 12 && continuousFootingMeta) height = continuousFootingMeta.heightM;
      if (primitiveType === 15 && tieBeamMeta) height = tieBeamMeta.heightM;
      if (primitiveType === 28 && padFootingMeta) height = padFootingMeta.colFaceHeightM;

      out.push({
        nativeId,
        primitiveType,
        name: c.name,
        floorIndex,
        layerId,
        points,
        width,
        height,
        nativeZ,
        rotation,
        lateralOffset,
        relations,
        refsList2,
        wallLoadKnPerM,
        rebar,
        columnMeta,
        wallMeta,
        dioMeta,
        slabMeta,
        slabHoleMeta,
        bandMeta,
        linearLoadMeta,
        raftEdgeMeta,
        continuousFootingMeta,
        padFootingMeta,
        tieBeamMeta,
        stairMeta,
      });
      break;
    }
  }

  return out;
}

/**
 * Derlenmiş `.ide10` veya `.ide11` baytlarını yazıcıdan tamamen bağımsız olarak doğrular.
 */
export function verifyCompiledIdeBytes(
  bytes: Uint8Array,
  options: IndependentVerifyOptions = {},
): IndependentVerifyReport {
  const issues: VerificationIssue[] = [];
  const sha256 = sha256BytesHex(bytes);
  const emptyCounters: VerifiedContainerCounters = {
    activeFloorIdx: null,
    floorCount: null,
    nextNativeId: null,
    floorLayerSigCount: 0,
    floorElemCounts: [],
  };

  const crc = verifyIdeHeaderChecksum(bytes);
  if (!crc.valid) {
    issues.push({
      code: "CHECKSUM_INVALID",
      message: `CRC32 başlık sağlama toplamı geçersiz (kayıtlı 0x${crc.stored.toString(16)}, hesaplanan 0x${crc.computed.toString(16)}).`,
      offset: 83,
    });
  }

  let detectedFormat: NativeIdeFormat | null = null;
  let formatVersion: number | null = null;
  let encodedFlag: number | null = null;
  let projectName: string | null = null;
  let projectNameByteLength = 0;
  let lockStudent: number | null = null;
  let lockDemo: number | null = null;

  try {
    const carrier = validateIdeCarrier(bytes);
    formatVersion = carrier.formatVersion;
    encodedFlag = carrier.encodedFlag;
    projectName = carrier.projectName;
    projectNameByteLength = carrier.projectNameByteLength;
    detectedFormat = getIdeCarrierFormat(bytes, carrier);

    if (options.expectedFormat && detectedFormat !== options.expectedFormat) {
      issues.push({
        code: "FORMAT_MISMATCH",
        message: `Beklenen biçim ${options.expectedFormat}, başlıktan okunan ${detectedFormat}.`,
      });
    }

    if (detectedFormat === "ide11trial") {
      issues.push({
        code: "TRIAL_LOCK_PRESENT",
        message: "Çıktı dosyası deneme/öğrenci kilidi taşıyor (ide11trial).",
      });
    }

    if (formatVersion >= 211016) {
      const rawView = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
      const previewLenOff = 112 + carrier.projectNameByteLength;
      const previewEnd = previewLenOff + 4 + rawView.getUint32(previewLenOff, true);
      if (previewEnd + 34 <= bytes.length && rawView.getUint32(previewEnd + 30, true) === 0x5ce) {
        lockStudent = bytes[previewEnd + 28] ?? null;
        lockDemo = bytes[previewEnd + 29] ?? null;
        if (lockStudent !== 0 || lockDemo !== 0) {
          issues.push({
            code: "TRIAL_LOCK_PRESENT",
            message: `Ticari kilit baytları sıfır değil (student=${lockStudent}, demo=${lockDemo}).`,
            offset: previewEnd + 28,
          });
        }
      }
    }

    if (hasUnexpectedQuestionMark(projectName, options.expectedIr?.projectName)) {
      issues.push({
        code: "CP1254_CORRUPTION",
        message: `Proje adında CP1254 '?' ikame bozulması tespit edildi: "${projectName}".`,
        offset: 100,
      });
    }
  } catch (err) {
    issues.push({
      code: "CARRIER_INVALID",
      message: err instanceof Error ? err.message : String(err),
    });
    return {
      ok: false,
      sha256,
      byteLength: bytes.byteLength,
      detectedFormat,
      formatVersion,
      encodedFlag,
      projectName,
      lockStudent,
      lockDemo,
      crcValid: crc.valid,
      f9ResultStreamCount: 0,
      containerCounters: emptyCounters,
      parseIde10Status: "failed",
      floors: [],
      materials: [],
      r3: null,
      v11RebarPoolLists: null,
      elements: [],
      layerOrder: [],
      issues,
    };
  }

  // 1. KESİN RET: Uydurma `"FLRF"` (`46 4c 52 46`) bloğu kontrolü
  const flrfMatches = findBytesIndependent(bytes, FLRF_SIGNATURE_BYTES, 88);
  if (flrfMatches.length > 0) {
    issues.push({
      code: "FORBIDDEN_FLRF_BLOCK",
      message: `Dosyada ideCAD akışını çökerten yasak "FLRF" bloğu tespit edildi (${flrfMatches.length} adet, ilk @${flrfMatches[0]}).`,
      offset: flrfMatches[0],
    });
  }

  // Yasak sızıntılar ve F9 sonuç sızıntısı = 0
  const leaks = scanBackboneForbiddenLeaks(bytes);
  for (const leak of leaks) {
    issues.push({
      code: "FORBIDDEN_LEAK",
      message: `Yasak şablon sızıntısı (${leak.rule}): "${leak.text}".`,
      offset: leak.offset,
    });
  }

  const f9ResultStreamCount = countNonEmptyF9ResultStreams(bytes);
  if (f9ResultStreamCount > 0) {
    issues.push({
      code: "F9_RESULT_LEAK",
      message: `Dosyada ${f9ResultStreamCount} adet dolu F9 analiz sonuç akışı bulundu (0 olmalı).`,
    });
  }

  // Bağımsız ham bayt yürüyüşü
  const buf = new ArrayBuffer(bytes.byteLength);
  new Uint8Array(buf).set(bytes);
  const encoded = hasIdeEncodedNumbers(buf);
  const v11Schema = isIde11SchemaVersion(buf);
  const encView = createIdeDataView(buf);
  const rawView = new DataView(buf);

  // 2. KESİN RET: Başlık sürümü ↔ gövde/substream sürümü tutarlılık denetimi
  verifyVersionSchemaConsistency(bytes, rawView, formatVersion, projectNameByteLength, issues);

  const floorsInFileOrder = scanFloorsIndependent(bytes, encView, rawView, v11Schema);
  const materials = scanR1Independent(bytes, encView, rawView, encoded);
  const firstFloorOffset = floorsInFileOrder.length > 0 ? floorsInFileOrder[0]!.nameOffset : bytes.length;
  const r3 = floorsInFileOrder.length > 0 ? scanR3Independent(bytes, encView, rawView, firstFloorOffset, encoded) : null;
  const v11RebarPoolLists =
    encoded && floorsInFileOrder.length > 0
      ? scanV11RebarPoolListsIndependent(bytes, encView, rawView, firstFloorOffset)
      : null;
  const elements = scanElementsIndependent(bytes, encView, rawView, floorsInFileOrder, encoded);
  const layerOrder =
    floorsInFileOrder.length > 0 ? scanLayerOrderIndependent(bytes, rawView, firstFloorOffset) : [];

  // 3. KESİN RET: Gerçek ideCAD konteyner ve sayaç doğrulaması (`floorCount`, `layerEndSig`, `elemCount`)
  const containerCounters: VerifiedContainerCounters = {
    activeFloorIdx: null,
    floorCount: null,
    nextNativeId: null,
    floorLayerSigCount: 0,
    floorElemCounts: [],
  };

  if (projectName !== null && floorsInFileOrder.length > 0) {
    // Gövdedeki `[u32 len][projectName\0]` (120..firstFloorOffset aralığında)
    const projNul = `${projectName}\0`;
    const bodyProjStrOff = findAsciiIndependent(bytes, projNul, 120, firstFloorOffset);
    if (bodyProjStrOff >= 4 && rawView.getUint32(bodyProjStrOff - 4, true) === projectNameByteLength) {
      const projEnd = bodyProjStrOff + projectNameByteLength;
      if (projEnd + 2778 <= bytes.length) {
        containerCounters.activeFloorIdx = rawView.getUint32(projEnd + 6, true);
        containerCounters.floorCount = rawView.getUint32(projEnd + 10, true);

        let nextIdOff = projEnd + 2774;
        if (v11Schema) {
          containerCounters.nextNativeId = rawView.getUint32(nextIdOff, true);
        } else {
          // v10 (201091): projEnd + 2774 alanı nextNativeId DEĞİLDİR (bb10'da 256 korunur);
          // gerçek v10 nextNativeId `[u32 11]["CONTINUOUS\0"] - 33` konumundadır.
          const contStrOff = findAsciiIndependent(bytes, "CONTINUOUS\0", projEnd, firstFloorOffset);
          if (contStrOff >= 37 && rawView.getUint32(contStrOff - 4, true) === 11) {
            nextIdOff = contStrOff - 4 - 33;
            containerCounters.nextNativeId = rawView.getUint32(nextIdOff, true);
            if (contStrOff - 4 - projEnd >= 3600) {
              const v10Guard256 = rawView.getUint32(projEnd + 2774, true);
              if (v10Guard256 !== 256) {
                issues.push({
                  code: "CONTAINER_COUNTER_MISMATCH",
                  message: `v10 (201091) projEnd+2774 alanı bozulmuş: beklenen 256, bulunan ${v10Guard256} (V10-RC1).`,
                  offset: projEnd + 2774,
                });
              }
            }
          } else {
            issues.push({
              code: "CONTAINER_COUNTER_MISMATCH",
              message: "v10 gövdesinde CONTINUOUS proje sayaç çapası bulunamadı.",
              offset: projEnd,
            });
          }
        }

        if (containerCounters.floorCount !== floorsInFileOrder.length) {
          issues.push({
            code: "CONTAINER_COUNTER_MISMATCH",
            message: `Proje konteyneri floorCount (${containerCounters.floorCount}) gövdedeki kat sayısıyla (${floorsInFileOrder.length}) uyuşmuyor.`,
            offset: projEnd + 10,
          });
        }
        if (
          containerCounters.activeFloorIdx >= containerCounters.floorCount &&
          containerCounters.floorCount > 0
        ) {
          issues.push({
            code: "CONTAINER_COUNTER_MISMATCH",
            message: `activeFloorIdx (${containerCounters.activeFloorIdx}) floorCount (${containerCounters.floorCount}) sınırını aşıyor.`,
            offset: projEnd + 6,
          });
        }
        let maxElId = 0;
        for (const el of elements) {
          if (el.nativeId > maxElId) maxElId = el.nativeId;
        }
        if (
          maxElId > 0 &&
          containerCounters.nextNativeId !== null &&
          containerCounters.nextNativeId <= maxElId
        ) {
          issues.push({
            code: "CONTAINER_COUNTER_MISMATCH",
            message: `nextNativeId (${containerCounters.nextNativeId}) en yüksek eleman nativeId'sinden (${maxElId}) büyük değil.`,
            offset: nextIdOff,
          });
        }
      } else {
        issues.push({
          code: "CONTAINER_COUNTER_MISMATCH",
          message: "Gövde proje sayaç bloğu (+2774) dosya sınırlarını aşıyor.",
        });
      }
    } else {
      issues.push({
        code: "CONTAINER_COUNTER_MISMATCH",
        message: `Gövdede proje adı konteyner çapası ("[u32 len][${projectName}\\0]") bulunamadı.`,
      });
    }

    // Kat içi `layerEndSig` sayısı ve her katın `layerEndSig + 17` (`elemCount`) eşleşmesi
    const allFloorSigs = findBytesIndependent(bytes, LAYER_END_SIG_BYTES, firstFloorOffset);
    containerCounters.floorLayerSigCount = allFloorSigs.length;
    if (allFloorSigs.length !== floorsInFileOrder.length) {
      issues.push({
        code: "CONTAINER_COUNTER_MISMATCH",
        message: `Gövdedeki kat içi layerEndSig sayısı (${allFloorSigs.length}) kat sayısıyla (${floorsInFileOrder.length}) uyuşmuyor.`,
      });
    }

    let sumDeclaredElems = 0;
    for (let fi = 0; fi < floorsInFileOrder.length; fi++) {
      const fl = floorsInFileOrder[fi]!;
      const rangeStart = fl.nameOffset;
      const rangeEnd = fi + 1 < floorsInFileOrder.length ? floorsInFileOrder[fi + 1]!.nameOffset : bytes.length;
      const sigsInFloor = findBytesIndependent(bytes, LAYER_END_SIG_BYTES, rangeStart, rangeEnd);
      if (sigsInFloor.length !== 1) {
        issues.push({
          code: "CONTAINER_COUNTER_MISMATCH",
          message: `Kat "${fl.name}" (ordinal=${fl.ordinal}) içinde tam 1 adet layerEndSig beklenirken ${sigsInFloor.length} adet bulundu.`,
          offset: rangeStart,
        });
        continue;
      }
      const elemCountOff = sigsInFloor[0]! + 17;
      if (elemCountOff + 4 > rangeEnd) {
        issues.push({
          code: "CONTAINER_COUNTER_MISMATCH",
          message: `Kat "${fl.name}" elemCount ofseti (@${elemCountOff}) kat sınırını aşıyor.`,
          offset: elemCountOff,
        });
        continue;
      }
      const declaredCount = rawView.getUint32(elemCountOff, true);
      fl.elemCountDeclared = declaredCount;
      containerCounters.floorElemCounts.push(declaredCount);
      sumDeclaredElems += declaredCount;

      const actualFloorElems = elements.filter((e) => e.floorIndex === fl.ordinal).length;
      if (declaredCount !== actualFloorElems) {
        issues.push({
          code: "CONTAINER_COUNTER_MISMATCH",
          message: `Kat "${fl.name}" (ordinal=${fl.ordinal}) layerEndSig+17 elemCount (${declaredCount}) okunan eleman sayısıyla (${actualFloorElems}) uyuşmuyor.`,
          offset: elemCountOff,
        });
      }
    }

    if (sumDeclaredElems !== elements.length) {
      issues.push({
        code: "CONTAINER_COUNTER_MISMATCH",
        message: `Kat elemCount toplamı (${sumDeclaredElems}) toplam eleman sayısıyla (${elements.length}) uyuşmuyor.`,
      });
    }
  }

  // Dosya sırası (yukarıdan aşağıya: ordinal = N-1..0, kotlar azalan) doğrulaması
  for (let k = 0; k < floorsInFileOrder.length; k++) {
    const fl = floorsInFileOrder[k]!;
    const expectedFileOrdinal = floorsInFileOrder.length - 1 - k;
    if (fl.ordinal !== expectedFileOrdinal) {
      issues.push({
        code: "SYMBOL_MISMATCH",
        message: `Dosya sırası[${k}] katı ("${fl.name}") ordinal=${fl.ordinal}, beklenen yukarıdan-aşağıya sıra ${expectedFileOrdinal} ile uyuşmuyor.`,
        offset: fl.nameOffset,
      });
    }
    if (k > 0 && fl.elevation > floorsInFileOrder[k - 1]!.elevation + 1e-6) {
      issues.push({
        code: "SYMBOL_MISMATCH",
        message: `Dosya sırası[${k}] kat kotu (${fl.elevation}) üstündeki kat kotundan (${floorsInFileOrder[k - 1]!.elevation}) yüksek.`,
        offset: fl.nameOffset,
      });
    }
  }

  // Dışarıya döndürülen `floors` dizisi aşağıdan yukarıya (ordinal = 0, 1, ...) normalize edilir
  const floors = [...floorsInFileOrder].sort((a, b) => a.ordinal - b.ordinal);

  // CP1254 Türkçe bozulma kontrolü (katlar, malzemeler, elemanlar)
  for (let i = 0; i < floors.length; i++) {
    const fl = floors[i]!;
    const expName = options.expectedIr?.floors[i]?.name;
    if (hasUnexpectedQuestionMark(fl.name, expName)) {
      issues.push({
        code: "CP1254_CORRUPTION",
        message: `Kat[${i}] adında CP1254 '?' bozulması: "${fl.name}".`,
        offset: fl.nameOffset,
      });
    }
  }
  for (const m of materials) {
    if (hasUnexpectedQuestionMark(m.name)) {
      issues.push({
        code: "CP1254_CORRUPTION",
        message: `R1 malzeme adında CP1254 '?' bozulması: "${m.name}".`,
      });
    }
  }
  for (const el of elements) {
    if (hasUnexpectedQuestionMark(el.name)) {
      issues.push({
        code: "CP1254_CORRUPTION",
        message: `Eleman adında CP1254 '?' bozulması: "${el.name}".`,
      });
    }
  }

  // N1 KÖR SEMBOL BÜTÜNLÜĞÜ (expectedSymbolTable olmadan da çalışır!)
  for (let i = 0; i < floors.length; i++) {
    const fl = floors[i]!;
    if (fl.ordinal !== i) {
      issues.push({
        code: "SYMBOL_MISMATCH",
        message: `Kat[${i}] ("${fl.name}") ordinal=${fl.ordinal} beklenen sıra ${i} ile uyuşmuyor.`,
        offset: fl.nameOffset,
      });
    }
    if (fl.viewportTitle !== null) {
      const titleMatches =
        fl.viewportTitle === fl.name || fl.viewportTitle.startsWith(`${fl.name} TAVANI,`);
      if (!titleMatches) {
        issues.push({
          code: "SYMBOL_MISMATCH",
          message: `Kat[${i}] adı ("${fl.name}") tavan görünüm başlığı ("${fl.viewportTitle}") ile çelişiyor (N1 kat takası tespit edildi).`,
          offset: fl.nameOffset,
        });
      }
    }
    if (i > 0 && fl.elevation < floors[i - 1]!.elevation - 1e-6) {
      issues.push({
        code: "SYMBOL_MISMATCH",
        message: `Kat[${i}] kotu (${fl.elevation}) önceki kat kotundan (${floors[i - 1]!.elevation}) düşük.`,
        offset: fl.nameOffset,
      });
    }
  }

  // Katman / biçem tablosu alfabetik/kanonik bütünlüğü (Kiriş <-> Kolon takası yakalanır)
  const kirisIdx = layerOrder.indexOf("Kiriş");
  const kolonIdx = layerOrder.indexOf("Kolon");
  if (kirisIdx >= 0 && kolonIdx >= 0 && kirisIdx > kolonIdx) {
    issues.push({
      code: "SYMBOL_MISMATCH",
      message: `Katman biçem sırası bozulmuş: "Kolon" (${kolonIdx}), "Kiriş" (${kirisIdx}) önüne geçmiş (N1 biçem takası tespit edildi).`,
    });
  }

  // Eleman türü <-> layerId, relations nativeId ve Tip-17 ↔ Tip-18 çift yönlü bağ tutarlılığı
  const elementsByNativeId = new Map(elements.map((e) => [e.nativeId, e]));
  for (const el of elements) {
    const expectedLayerId = EXPECTED_LAYER_ID_BY_PRIMITIVE[el.primitiveType];
    if (expectedLayerId !== undefined && el.layerId !== expectedLayerId) {
      issues.push({
        code: "SYMBOL_MISMATCH",
        message: `Eleman "${el.name}" (tip ${el.primitiveType}) katman kimliği ${el.layerId}, beklenen ${expectedLayerId} ile uyuşmuyor.`,
      });
    }
    for (const relId of el.relations) {
      if (!elementsByNativeId.has(relId)) {
        issues.push({
          code: "SYMBOL_MISMATCH",
          message: `Eleman "${el.name}" ilişkili nativeId=${relId} hedefi modelde bulunamadı.`,
        });
      }
    }
    // Tip-17 Perde -> Tip-18 Boşluk çocuk referans kontrolü
    if (el.primitiveType === 17 && el.wallMeta) {
      for (const childId of el.wallMeta.childDioIds) {
        const child = elementsByNativeId.get(childId);
        if (!child || child.primitiveType !== 18) {
          issues.push({
            code: "SYMBOL_MISMATCH",
            message: `Perde "${el.name}" (nativeId=${el.nativeId}) refList içindeki childId=${childId} geçerli bir Tip-18 DIO boşluğu değil.`,
          });
        } else if (child.dioMeta?.ownerNativeId !== el.nativeId) {
          issues.push({
            code: "SYMBOL_MISMATCH",
            message: `Perde "${el.name}" <-> Boşluk "${child.name}" çift yönlü bağ kırık: DIO ownerNativeId=${child.dioMeta?.ownerNativeId} != wall.nativeId=${el.nativeId}.`,
          });
        }
      }
    }
    // Tip-18 Boşluk -> Tip-17 Perde sahip referans kontrolü
    if (el.primitiveType === 18) {
      const ownerId = el.dioMeta?.ownerNativeId ?? null;
      const owner = ownerId !== null ? elementsByNativeId.get(ownerId) : undefined;
      if (!owner || owner.primitiveType !== 17) {
        issues.push({
          code: "SYMBOL_MISMATCH",
          message: `Perde boşluğu "${el.name}" (nativeId=${el.nativeId}) sahip ownerNativeId=${ownerId} geçerli bir Tip-17 perdeye bağlanmıyor.`,
        });
      } else if (!owner.relations.includes(el.nativeId)) {
        issues.push({
          code: "SYMBOL_MISMATCH",
          message: `Perde boşluğu "${el.name}" (nativeId=${el.nativeId}) sahip perde "${owner.name}" (nativeId=${owner.nativeId}) refList listesinde bulunmuyor (çift yönlü bağ eksik).`,
        });
      } else if (
        el.dioMeta &&
        owner.points.length >= 2 &&
        el.points.length >= 2 &&
        el.dioMeta.positionAlignMode !== null &&
        el.dioMeta.positionOffsetM !== null
      ) {
        // Kuyruk konum ofseti (base - 145) & hizalama modu (base - 137) ↔ ortak başlık perde konumu tutarlılığı
        const wp0 = owner.points[0]!;
        const wp1 = owner.points[1]!;
        const wallLen = Math.hypot(wp1.x - wp0.x, wp1.y - wp0.y);
        if (wallLen > 1e-6) {
          const ux = (wp1.x - wp0.x) / wallLen;
          const uy = (wp1.y - wp0.y) / wallLen;
          const u1 = (el.points[0]!.x - wp0.x) * ux + (el.points[0]!.y - wp0.y) * uy;
          const u2 = (el.points[1]!.x - wp0.x) * ux + (el.points[1]!.y - wp0.y) * uy;
          const uMin = Math.min(u1, u2);
          const uMax = Math.max(u1, u2);
          const expectedPosOff =
            el.dioMeta.positionAlignMode === 0
              ? uMin
              : el.dioMeta.positionAlignMode === 1
                ? wallLen - uMax
                : el.dioMeta.positionAlignMode === 2
                  ? (uMin + uMax) / 2 - wallLen / 2
                  : null;
          if (
            expectedPosOff === null ||
            Math.abs(el.dioMeta.positionOffsetM - expectedPosOff) > 1e-4
          ) {
            issues.push({
              code: "SEMANTIC_MISMATCH",
              message: `Perde boşluğu "${el.name}" (nativeId=${el.nativeId}) kuyruk konum ofseti (mode=${el.dioMeta.positionAlignMode}, offset=${el.dioMeta.positionOffsetM.toFixed(4)} m) sahip perde "${owner.name}" başlık konumuyla uyuşmuyor (beklenen=${expectedPosOff?.toFixed(4) ?? "bilinmiyor"} m).`,
            });
          }
        }
      }
    }
    // Tip-43 Döşeme -> Tip-13 Boşluk çocuk referans kontrolü
    if (el.primitiveType === 7 && el.slabMeta) {
      for (const holeId of el.slabMeta.childHoleIds) {
        const child = elementsByNativeId.get(holeId);
        if (!child || child.primitiveType !== 13) {
          issues.push({
            code: "SYMBOL_MISMATCH",
            message: `Döşeme "${el.name}" (nativeId=${el.nativeId}) r1Ids içindeki holeId=${holeId} geçerli bir Tip-13 döşeme boşluğu değil.`,
          });
        } else if (child.slabHoleMeta?.hostSlabNativeId !== el.nativeId) {
          issues.push({
            code: "SYMBOL_MISMATCH",
            message: `Döşeme "${el.name}" <-> Tip-13 Boşluk (nativeId=${child.nativeId}) çift yönlü bağ kırık: hole.r2Ids[0]=${child.slabHoleMeta?.hostSlabNativeId} != slab.nativeId=${el.nativeId}.`,
          });
        }
      }
    }
    // Tip-13 Boşluk -> Tip-43 Döşeme / Radye sahip referans & iç kontur alan tutarlılığı kontrolü
    if (el.primitiveType === 13) {
      const hostId = el.slabHoleMeta?.hostSlabNativeId ?? null;
      const host = hostId !== null ? elementsByNativeId.get(hostId) : undefined;
      if (!host || host.primitiveType !== 7) {
        issues.push({
          code: "SYMBOL_MISMATCH",
          message: `Döşeme/radye boşluğu (nativeId=${el.nativeId}) r2Ids[0]=${hostId} geçerli bir Tip-43 döşeme/radyeye bağlanmıyor.`,
        });
      } else if (!host.relations.includes(el.nativeId)) {
        issues.push({
          code: "SYMBOL_MISMATCH",
          message: `Döşeme/radye boşluğu (nativeId=${el.nativeId}) sahip eleman "${host.name}" (nativeId=${host.nativeId}) r1Ids listesinde bulunmuyor (çift yönlü bağ eksik).`,
        });
      }
      if (el.slabHoleMeta) {
        const headerArea = computePolygonAreaIndependent(el.points);
        const innerArea = el.slabHoleMeta.innerPolygonAreaM2;
        if (
          innerArea === null ||
          el.slabHoleMeta.innerPolygon.length !== el.points.length ||
          Math.abs(innerArea - headerArea) > 1e-4
        ) {
          issues.push({
            code: "SEMANTIC_MISMATCH",
            message: `Tip-13 boşluk (nativeId=${el.nativeId}) iç kontur alanı (${innerArea}) ortak başlık poligon alanıyla (${headerArea.toFixed(4)} m²) eşleşmiyor.`,
          });
        }
      }
    }
    // Radye Kenarı (prim=45) <-> Radye Temel (prim=7, slabKind=2) çift yönlü bağ kontrolü
    if (el.primitiveType === 45) {
      const hostRaftId = el.raftEdgeMeta?.hostRaftNativeId ?? null;
      const hostRaft = hostRaftId !== null ? elementsByNativeId.get(hostRaftId) : undefined;
      if (!hostRaft || hostRaft.primitiveType !== 7 || hostRaft.slabMeta?.slabKind !== 2) {
        issues.push({
          code: "SYMBOL_MISMATCH",
          message: `Radye kenarı "${el.name}" (nativeId=${el.nativeId}) r1Ids[0]=${hostRaftId} geçerli bir Radye Temele (prim=7, slabKind=2) bağlanmıyor.`,
        });
      } else if (!hostRaft.refsList2.includes(el.nativeId)) {
        issues.push({
          code: "SYMBOL_MISMATCH",
          message: `Radye kenarı "${el.name}" (nativeId=${el.nativeId}) sahip radye "${hostRaft.name}" r2Ids listesinde bulunmuyor.`,
        });
      }
    }
    if (el.primitiveType === 7 && el.slabMeta?.slabKind === 2) {
      for (const edgeId of el.slabMeta.raftEdgeIds) {
        const edge = elementsByNativeId.get(edgeId);
        if (!edge || edge.primitiveType !== 45) {
          issues.push({
            code: "SYMBOL_MISMATCH",
            message: `Radye "${el.name}" (nativeId=${el.nativeId}) r2Ids içindeki edgeId=${edgeId} geçerli bir prim=45 Radye Kenarı değil.`,
          });
        } else if (!edge.relations.includes(el.nativeId)) {
          issues.push({
            code: "SYMBOL_MISMATCH",
            message: `Radye "${el.name}" <-> Radye Kenarı "${edge.name}" çift yönlü bağ kırık: edge.r1Ids içinde ${el.nativeId} yok.`,
          });
        }
      }
    }
    // Tekil Temel (prim=28) -> Sahip Kolon (prim=4) r2Ids[0] bağ kontrolü (ZORUNLU!)
    if (el.primitiveType === 28) {
      const hostColId = el.padFootingMeta?.hostColumnNativeId ?? (el.refsList2.length > 0 ? el.refsList2[0]! : null);
      const hostCol = hostColId !== null ? elementsByNativeId.get(hostColId) : undefined;
      if (!hostCol || hostCol.primitiveType !== 4) {
        issues.push({
          code: "SYMBOL_MISMATCH",
          message: `Tekil temel "${el.name}" (nativeId=${el.nativeId}) r2Ids[0]=${hostColId} geçerli bir Tip-4 kolona bağlanmıyor.`,
        });
      }
    }
  }

  // R1 ADR-045 bozuk malzeme (γ ≈ 2.70 / C25 TEST) ve expectedIr çapraz denetimi
  for (const m of materials) {
    if (m.kind === "concrete" && (/\bC25\b.*\bTEST\b/i.test(m.name) || Math.abs(m.unitWeightTfM3 - 2.7) < 0.02)) {
      issues.push({
        code: "FORBIDDEN_LEAK",
        message: `R1 bozuk şablon malzemesi tespit edildi: "${m.name}" (γ=${m.unitWeightTfM3} tf/m³).`,
      });
    }
  }

  // expectedIr ile beklenen kat, R1, R3 (İstanbul/şablon sızıntısı yok!) ve kat-bazlı eleman sayısı denetimi
  if (options.expectedIr) {
    const ir = options.expectedIr;
    const expConcrete = ir.materials.find((m) => m.kind === "concrete");
    const actConcrete = materials.find((m) => m.kind === "concrete");
    if (expConcrete && actConcrete) {
      if (actConcrete.name !== expConcrete.name) {
        issues.push({
          code: "SEMANTIC_MISMATCH",
          message: `R1 beton adı uyuşmuyor: beklenen "${expConcrete.name}", okunan "${actConcrete.name}".`,
        });
      }
      if (expConcrete.unitWeightTfM3 !== null && Math.abs(actConcrete.unitWeightTfM3 - expConcrete.unitWeightTfM3) > 1e-4) {
        issues.push({
          code: "SEMANTIC_MISMATCH",
          message: `R1 beton birim ağırlığı γ uyuşmuyor: beklenen ${expConcrete.unitWeightTfM3}, okunan ${actConcrete.unitWeightTfM3}.`,
        });
      }
      if (expConcrete.fckMpa !== null && Math.abs(actConcrete.fckMpa - expConcrete.fckMpa) > 1e-2) {
        issues.push({
          code: "SEMANTIC_MISMATCH",
          message: `R1 fck uyuşmuyor: beklenen ${expConcrete.fckMpa}, okunan ${actConcrete.fckMpa}.`,
        });
      }
    }

    if (r3) {
      const ps = ir.projectSeismic;
      if (ps.koTfM3 !== null && (r3.koTfM3 === null || Math.abs(r3.koTfM3 - ps.koTfM3) > 1e-2)) {
        issues.push({
          code: "SEMANTIC_MISMATCH",
          message: `R3 ko uyuşmuyor: beklenen ${ps.koTfM3}, okunan ${r3.koTfM3}.`,
        });
      }
      if (ps.qtTfM2 !== null && (r3.qtTfM2 === null || Math.abs(r3.qtTfM2 - ps.qtTfM2) > 1e-2)) {
        issues.push({
          code: "SEMANTIC_MISMATCH",
          message: `R3 qt uyuşmuyor: beklenen ${ps.qtTfM2}, okunan ${r3.qtTfM2}.`,
        });
      }
      if (ps.ss !== null && (r3.ss === null || Math.abs(r3.ss - ps.ss) > 1e-4)) {
        issues.push({
          code: "SEMANTIC_MISMATCH",
          message: `R3 Ss uyuşmuyor: beklenen ${ps.ss}, okunan ${r3.ss}.`,
        });
      }
      if (ps.s1 !== null && (r3.s1 === null || Math.abs(r3.s1 - ps.s1) > 1e-4)) {
        issues.push({
          code: "SEMANTIC_MISMATCH",
          message: `R3 S1 uyuşmuyor: beklenen ${ps.s1}, okunan ${r3.s1}.`,
        });
      }
      if (ps.exposureClass !== null && r3.exposureClass !== ps.exposureClass) {
        issues.push({
          code: "SEMANTIC_MISMATCH",
          message: `R3 exposureClass uyuşmuyor: beklenen "${ps.exposureClass}", okunan "${r3.exposureClass}".`,
        });
      }
      if (ps.soilClass !== null && r3.soilClass !== ps.soilClass) {
        issues.push({
          code: "SEMANTIC_MISMATCH",
          message: `R3 soilClass uyuşmuyor: beklenen "${ps.soilClass}", okunan "${r3.soilClass}".`,
        });
      }
      if (ps.rEntered !== null && (r3.rCoefficientX === null || Math.abs(r3.rCoefficientX - ps.rEntered) > 1e-4)) {
        issues.push({
          code: "SEMANTIC_MISMATCH",
          message: `R3 R_x uyuşmuyor: beklenen ${ps.rEntered}, okunan ${r3.rCoefficientX}.`,
        });
      }
      const expectedRy = ps.rCoefficientY ?? ps.rEntered;
      if (expectedRy !== null && (r3.rCoefficientY === null || Math.abs(r3.rCoefficientY - expectedRy) > 1e-4)) {
        issues.push({
          code: "SEMANTIC_MISMATCH",
          message: `R3 R_y uyuşmuyor: beklenen ${expectedRy}, okunan ${r3.rCoefficientY}.`,
        });
      }
      if (ps.dCoefficientX !== null && (r3.dCoefficientX === null || Math.abs(r3.dCoefficientX - ps.dCoefficientX) > 1e-4)) {
        issues.push({
          code: "SEMANTIC_MISMATCH",
          message: `R3 D_x uyuşmuyor: beklenen ${ps.dCoefficientX}, okunan ${r3.dCoefficientX}.`,
        });
      }
      if (ps.dCoefficientY !== null && (r3.dCoefficientY === null || Math.abs(r3.dCoefficientY - ps.dCoefficientY) > 1e-4)) {
        issues.push({
          code: "SEMANTIC_MISMATCH",
          message: `R3 D_y uyuşmuyor: beklenen ${ps.dCoefficientY}, okunan ${r3.dCoefficientY}.`,
        });
      }
      if (ps.bks !== null && r3.bks !== ps.bks) {
        issues.push({
          code: "SEMANTIC_MISMATCH",
          message: `R3 BKS uyuşmuyor: beklenen ${ps.bks}, okunan ${r3.bks}.`,
        });
      }
      if (ps.diaphragmMode !== null && r3.diaphragmMode !== ps.diaphragmMode) {
        issues.push({
          code: "SEMANTIC_MISMATCH",
          message: `R3 diyafram modu uyuşmuyor: beklenen "${ps.diaphragmMode}", okunan "${r3.diaphragmMode}".`,
        });
      }
      // Faz 9: Rijit bodrum katları ve asansör/makine dairesi ordinal denetimi
      let expRigidX = -1;
      let expRigidY = -1;
      let expElevOrd: number | null = null;
      for (let fi = 0; fi < ir.floors.length; fi++) {
        const fl = ir.floors[fi]!;
        if (fl.isRigidX) expRigidX = fi;
        if (fl.isRigidY) expRigidY = fi;
      }
      for (let fi = ir.floors.length - 1; fi >= 0; fi--) {
        const fl = ir.floors[fi]!;
        if (fl.isElevatorMachineRoom && !fl.isRigidX && !fl.isRigidY) {
          expElevOrd = fi;
          break;
        }
      }
      if (r3.rigidFloorOrdinalX !== null && r3.rigidFloorOrdinalX !== expRigidX) {
        issues.push({
          code: "SEMANTIC_MISMATCH",
          message: `R3 rigidFloorOrdinalX uyuşmuyor: beklenen ${expRigidX}, okunan ${r3.rigidFloorOrdinalX}.`,
        });
      }
      if (r3.rigidFloorOrdinalY !== null && r3.rigidFloorOrdinalY !== expRigidY) {
        issues.push({
          code: "SEMANTIC_MISMATCH",
          message: `R3 rigidFloorOrdinalY uyuşmuyor: beklenen ${expRigidY}, okunan ${r3.rigidFloorOrdinalY}.`,
        });
      }
      if (r3.elevatorMachineRoomOrdinal !== expElevOrd) {
        issues.push({
          code: "SEMANTIC_MISMATCH",
          message: `Asansör/makine dairesi ordinalı uyuşmuyor: beklenen ${expElevOrd}, okunan ${r3.elevatorMachineRoomOrdinal}.`,
        });
      }
      // İstanbul / şablon koordinat sızıntısı denetimi (`41.062163, 28.974016`)
      const userSpecifiedIstanbul =
        ps.latitude !== null &&
        ps.longitude !== null &&
        Math.abs(ps.latitude - 41.062163) < 1e-4 &&
        Math.abs(ps.longitude - 28.974016) < 1e-4;
      if (
        !userSpecifiedIstanbul &&
        r3.latitude !== null &&
        r3.longitude !== null &&
        Math.abs(r3.latitude - 41.062163) < 1e-4 &&
        Math.abs(r3.longitude - 28.974016) < 1e-4
      ) {
        issues.push({
          code: "R3_TEMPLATE_LEAK",
          message: `R3 G1 alanında omurganın İstanbul şablon koordinatı (41.062163, 28.974016) sızıntısı tespit edildi.`,
        });
      }
    }

    if (floors.length !== ir.floors.length) {
      issues.push({
        code: "SEMANTIC_MISMATCH",
        message: `Beklenen kat sayısı (${ir.floors.length}) ile okunan kat sayısı (${floors.length}) uyuşmuyor.`,
      });
    } else {
      for (let i = 0; i < ir.floors.length; i++) {
        const expFl = ir.floors[i]!;
        const actFl = floors[i]!;
        const floorRafts = ir.foundations.filter(
          (f): f is Extract<typeof f, { foundationKind: "raft" }> =>
            f.foundationKind === "raft" && f.floorId === expFl.id,
        );
        const floorRaftEdgeCount = floorRafts.reduce(
          (acc, f) => acc + (f.contour.length >= 3 ? f.contour.length : 0),
          0,
        );
        const expCount =
          ir.axes.filter((a) => a.floorId === expFl.id && a.geometryKind === "line").length +
          ir.columns.filter((c) => c.floorId === expFl.id).length +
          ir.beams.filter((b) => b.floorId === expFl.id && Math.abs(b.curveSagittaM) <= 1e-6).length +
          ir.shearWalls.filter((w) => w.floorId === expFl.id).length +
          ir.openings.filter((o) => o.ownerKind === "shearWall" && o.floorId === expFl.id).length +
          ir.slabs.filter((s) => s.floorId === expFl.id).length +
          ir.openings.filter((o) => o.ownerKind === "slab" && o.floorId === expFl.id).length +
          ir.bandBeams.filter((b) => b.floorId === expFl.id).length +
          ir.linearLoads10030.filter((l) => l.floorId === expFl.id).length +
          floorRafts.length +
          floorRaftEdgeCount +
          ir.openings.filter((o) => o.ownerKind === "raft" && o.floorId === expFl.id).length +
          ir.foundations.filter((f) => f.foundationKind === "continuous" && f.floorId === expFl.id).length +
          (encoded
            ? ir.foundations.filter(
                (f) => (f.foundationKind === "isolated" || f.foundationKind === "tieBeam") && f.floorId === expFl.id,
              ).length
            : 0) +
          ir.stairs.filter((s) => s.floorId === expFl.id).length;
        if (actFl.elemCountDeclared !== null && actFl.elemCountDeclared !== expCount) {
          issues.push({
            code: "CONTAINER_COUNTER_MISMATCH",
            message: `Kat[${i}] ("${expFl.name}") beklenen eleman sayısı ${expCount}, layerEndSig+17 sayacı ${actFl.elemCountDeclared}.`,
          });
        }
        // Faz 9: Kat-bazlı HYK geri okuma doğrulaması (`dataOff+32` v11 / `dataOff+28` v10)
        if (expFl.liveLoadParticipationN !== null && Math.abs(actFl.liveLoadParticipationN - expFl.liveLoadParticipationN) > 1e-4) {
          issues.push({
            code: "SEMANTIC_MISMATCH",
            message: `Kat[${i}] ("${expFl.name}") HYK uyuşmuyor: beklenen ${expFl.liveLoadParticipationN}, okunan ${actFl.liveLoadParticipationN}.`,
          });
        }
      }
    }

    // Faz 9: Poligon vs daire kolon 0x200 bayrak doğrulaması & Tip-13 boşluk alan doğrulaması
    const floorOrdinalById = new Map(ir.floors.map((f, idx) => [f.id, idx]));
    for (const expCol of ir.columns) {
      const expOrd = floorOrdinalById.get(expCol.floorId);
      const actCol = elements.find(
        (e) => e.primitiveType === 4 && e.name === expCol.name && e.floorIndex === expOrd,
      );
      if (!actCol?.columnMeta) continue;
      if (expCol.sectionKind === "polygon" && actCol.columnMeta.isCircleFlagSet) {
        issues.push({
          code: "SEMANTIC_MISMATCH",
          message: `Poligon kolon "${expCol.name}" üzerinde 0x200 çember bayrağı açık bırakılmış (flags=0x${actCol.columnMeta.sectionFlags.toString(16)}).`,
        });
      }
      if (expCol.sectionKind === "circle" && !actCol.columnMeta.isCircleFlagSet) {
        issues.push({
          code: "SEMANTIC_MISMATCH",
          message: `Dairesel kolon "${expCol.name}" üzerinde 0x200 çember bayrağı kapalı (flags=0x${actCol.columnMeta.sectionFlags.toString(16)}).`,
        });
      }
    }
    const expHorizOpenings = ir.openings.filter(
      (o): o is Extract<typeof o, { ownerKind: "slab" | "raft" }> =>
        o.ownerKind === "slab" || o.ownerKind === "raft",
    );
    const actHoles = elements.filter((e) => e.primitiveType === 13);
    for (const expOp of expHorizOpenings) {
      const expArea = computePolygonAreaIndependent(expOp.polygonM);
      const expOrd = floorOrdinalById.get(expOp.floorId);
      const matchedHole = actHoles.find(
        (h) =>
          h.floorIndex === expOrd &&
          h.slabHoleMeta?.innerPolygonAreaM2 !== null &&
          h.slabHoleMeta?.innerPolygonAreaM2 !== undefined &&
          Math.abs(h.slabHoleMeta.innerPolygonAreaM2 - expArea) <= 1e-4,
      );
      if (!matchedHole) {
        issues.push({
          code: "SEMANTIC_MISMATCH",
          message: `Tip-13 boşluk ("${expOp.name}") için beklenen ${expArea.toFixed(4)} m² iç poligon alanı çıktıda doğrulanamadı.`,
        });
      }
    }
  }

  // N1 SEMBOL TABLOSU ÇAPRAZ DOĞRULAMASI (verildiyse)
  if (options.expectedSymbolTable) {
    const sym = options.expectedSymbolTable;
    const expectedFloors = [...sym.floorsById.values()].sort((a, b) => a.ordinal - b.ordinal);
    if (expectedFloors.length !== floors.length) {
      issues.push({
        code: "SYMBOL_MISMATCH",
        message: `Kat sayısı uyuşmuyor: beklenen ${expectedFloors.length}, okunan ${floors.length}.`,
      });
    } else {
      for (let i = 0; i < expectedFloors.length; i++) {
        const exp = expectedFloors[i]!;
        const act = floors[i]!;
        if (exp.name !== act.name || Math.abs(exp.elevationM - act.elevation) > 1e-5) {
          issues.push({
            code: "SYMBOL_MISMATCH",
            message: `Kat[${i}] sembol uyuşmazlığı: beklenen ("${exp.name}", kot=${exp.elevationM}), okunan ("${act.name}", kot=${act.elevation}).`,
          });
        }
      }
    }

    if (sym.canonicalLayerOrder.length > 0 && layerOrder.length > 0) {
      const common = sym.canonicalLayerOrder.filter((name) => layerOrder.includes(name));
      const actualCommon = layerOrder.filter((name) => common.includes(name));
      for (let i = 0; i < Math.min(common.length, actualCommon.length); i++) {
        if (common[i] !== actualCommon[i]) {
          issues.push({
            code: "SYMBOL_MISMATCH",
            message: `Biçem/katman sembol sırası uyuşmuyor @${i}: beklenen "${common[i]}", okunan "${actualCommon[i]}".`,
          });
          break;
        }
      }
    }

    for (const el of elements) {
      const logical = sym.nativeIdToLogicalId.get(el.nativeId);
      if (!logical) {
        issues.push({
          code: "SYMBOL_MISMATCH",
          message: `Okunan nativeId=${el.nativeId} ("${el.name}") sembol tablosunda kayıtlı değil.`,
        });
        continue;
      }
      const logicalId = logical.slice(logical.indexOf(":") + 1);
      const expectedEl = sym.elementsById.get(logicalId);
      if (expectedEl) {
        if (
          expectedEl.name !== el.name ||
          expectedEl.floorOrdinal !== el.floorIndex ||
          expectedEl.primitiveType !== el.primitiveType
        ) {
          issues.push({
            code: "SYMBOL_MISMATCH",
            message: `Eleman sembol uyuşmazlığı (nativeId=${el.nativeId}): beklenen (${expectedEl.name}, kat=${expectedEl.floorOrdinal}, tip=${expectedEl.primitiveType}), okunan (${el.name}, kat=${el.floorIndex}, tip=${el.primitiveType}).`,
          });
        }
      }
    }
  }

  // `parseIde10` GERİ OKUMA DOĞRULAMASI (0-elemanlı P0 sınırı dahil!)
  let parseIde10Status: IndependentVerifyReport["parseIde10Status"] = "failed";
  const ext = detectedFormat === "ide11" ? "ide11" : "ide10";
  try {
    const parsed = parseIde10(buf, `verify.${ext}`);
    parseIde10Status = "parsed_ok";
    if (parsed.floors.length !== floors.length) {
      issues.push({
        code: "PARSE_IDE10_FAILED",
        message: `parseIde10 kat sayısı (${parsed.floors.length}) bağımsız taramayla (${floors.length}) uyuşmuyor.`,
      });
    }
    const parseIde10ExpectedCount = elements.filter(
      (e) =>
        e.primitiveType !== 13 &&
        e.primitiveType !== 36 &&
        e.primitiveType !== 12 &&
        e.primitiveType !== 28 &&
        e.primitiveType !== 15,
    ).length;
    const dioCount = elements.filter((e) => e.primitiveType === 18).length;
    const slabHoleCount = elements.filter((e) => e.primitiveType === 13).length;
    const contCount = elements.filter((e) => e.primitiveType === 12).length;
    const padCount = elements.filter((e) => e.primitiveType === 28).length;
    const tieCount = elements.filter((e) => e.primitiveType === 15).length;
    const stairCount = elements.filter((e) => e.primitiveType === 40).length;
    if (parsed.elements.length !== parseIde10ExpectedCount) {
      issues.push({
        code: "PARSE_IDE10_FAILED",
        message: `parseIde10 eleman sayısı (${parsed.elements.length}) bağımsız taramayla (${parseIde10ExpectedCount}) uyuşmuyor.`,
      });
    }
    if (dioCount > 0) {
      const parsedDioCount = parsed.elements.filter((e) => e.primitiveType === 18 && e.type === "wallOpening").length;
      const unsupportedDioCount = parsed.coverage.unsupportedTypes["Tür 18"] ?? 0;
      if (parsedDioCount !== dioCount || unsupportedDioCount !== 0) {
        issues.push({
          code: "PARSE_IDE10_FAILED",
          message: `parseIde10 Tip-18 (DIO) kayıt sayısı (çözülen=${parsedDioCount}, desteklenmeyen=${unsupportedDioCount}) bağımsız taramayla (${dioCount}) uyuşmuyor.`,
        });
      }
    }
    if (slabHoleCount > 0 && parsed.coverage.holeRecords !== slabHoleCount) {
      issues.push({
        code: "PARSE_IDE10_FAILED",
        message: `parseIde10 Tip-13 döşeme/radye boşluğu sayısı (${parsed.coverage.holeRecords}) bağımsız taramayla (${slabHoleCount}) uyuşmuyor.`,
      });
    }
    if (contCount > 0 && (parsed.coverage.unsupportedTypes["Tür 12"] ?? 0) !== contCount) {
      issues.push({
        code: "PARSE_IDE10_FAILED",
        message: `parseIde10 Tip-12 sürekli temel kayıt sayısı (${parsed.coverage.unsupportedTypes["Tür 12"] ?? 0}) bağımsız taramayla (${contCount}) uyuşmuyor.`,
      });
    }
    if (padCount > 0 && (parsed.coverage.unsupportedTypes["Tür 28"] ?? 0) !== padCount) {
      issues.push({
        code: "PARSE_IDE10_FAILED",
        message: `parseIde10 Tip-28 tekil temel kayıt sayısı (${parsed.coverage.unsupportedTypes["Tür 28"] ?? 0}) bağımsız taramayla (${padCount}) uyuşmuyor.`,
      });
    }
    if (tieCount > 0 && (parsed.coverage.unsupportedTypes["Tür 15"] ?? 0) !== tieCount) {
      issues.push({
        code: "PARSE_IDE10_FAILED",
        message: `parseIde10 Tip-15 bağ kirişi kayıt sayısı (${parsed.coverage.unsupportedTypes["Tür 15"] ?? 0}) bağımsız taramayla (${tieCount}) uyuşmuyor.`,
      });
    }
    if (stairCount > 0) {
      const parsedStairCount = parsed.elements.filter((e) => e.primitiveType === 40 && e.type === "stair").length;
      const unsupportedStairCount = parsed.coverage.unsupportedTypes["Merdiven analiz ağı çözümlenemedi"] ?? 0;
      if (parsedStairCount !== stairCount || unsupportedStairCount !== 0) {
        issues.push({
          code: "PARSE_IDE10_FAILED",
          message: `parseIde10 Tip-40 merdiven kayıt sayısı (çözülen=${parsedStairCount}, desteklenmeyen=${unsupportedStairCount}) bağımsız taramayla (${stairCount}) uyuşmuyor.`,
        });
      }
    }
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    const parseIde10ExpectedCountOnErr = elements.filter(
      (e) =>
        e.primitiveType !== 13 &&
        e.primitiveType !== 36 &&
        e.primitiveType !== 12 &&
        e.primitiveType !== 28 &&
        e.primitiveType !== 15,
    ).length;
    if (
      parseIde10ExpectedCountOnErr === 0 &&
      floors.length > 0 &&
      msg.includes("doğrulanmış taşıyıcı eleman geometrisi okunamadı")
    ) {
      parseIde10Status = "empty_zero_elements_ok";
    } else {
      parseIde10Status = "failed";
      issues.push({
        code: "PARSE_IDE10_FAILED",
        message: `parseIde10 geri okuma başarısız: ${msg}`,
      });
    }
  }

  return {
    ok: issues.length === 0,
    sha256,
    byteLength: bytes.byteLength,
    detectedFormat,
    formatVersion,
    encodedFlag,
    projectName,
    lockStudent,
    lockDemo,
    crcValid: crc.valid,
    f9ResultStreamCount,
    containerCounters,
    parseIde10Status,
    floors,
    materials,
    r3,
    v11RebarPoolLists,
    elements,
    layerOrder,
    issues,
  };
}

/**
 * O4 Çapraz-Sürüm Anlamsal Eşitlik Doğrulayıcısı (`.ide10` ↔ `.ide11`).
 */
export function verifyCrossVersionEquivalence(
  v10Bytes: Uint8Array,
  v11Bytes: Uint8Array,
): CrossVersionEquivalenceReport {
  const rep10 = verifyCompiledIdeBytes(v10Bytes, { expectedFormat: "ide10" });
  const rep11 = verifyCompiledIdeBytes(v11Bytes, { expectedFormat: "ide11" });
  const mismatches: string[] = [];

  if (!rep10.ok) {
    mismatches.push(`v10 bağımsız doğrulama başarısız: ${rep10.issues.map((i) => `${i.code}:${i.message}`).join(" | ")}`);
  }
  if (!rep11.ok) {
    mismatches.push(`v11 bağımsız doğrulama başarısız: ${rep11.issues.map((i) => `${i.code}:${i.message}`).join(" | ")}`);
  }
  if (rep10.projectName !== rep11.projectName) {
    mismatches.push(`Proje adı farklı: v10="${rep10.projectName}" vs v11="${rep11.projectName}".`);
  }
  if (rep10.floors.length !== rep11.floors.length) {
    mismatches.push(`Kat sayısı farklı: v10=${rep10.floors.length} vs v11=${rep11.floors.length}.`);
  } else {
    for (let i = 0; i < rep10.floors.length; i++) {
      const f10 = rep10.floors[i]!;
      const f11 = rep11.floors[i]!;
      if (
        f10.name !== f11.name ||
        Math.abs(f10.elevation - f11.elevation) > 1e-5 ||
        Math.abs(f10.height - f11.height) > 1e-5 ||
        Math.abs(f10.liveLoadParticipationN - f11.liveLoadParticipationN) > 1e-5
      ) {
        mismatches.push(`Kat[${i}] farklı: v10=(${f10.name},${f10.elevation},${f10.height},HYK=${f10.liveLoadParticipationN}) vs v11=(${f11.name},${f11.elevation},${f11.height},HYK=${f11.liveLoadParticipationN}).`);
      }
    }
  }

  // R1 karşılaştırması
  if (rep10.materials.length > 0 && rep11.materials.length > 0) {
    const m10 = rep10.materials[0]!;
    const m11 = rep11.materials[0]!;
    if (
      m10.name !== m11.name ||
      Math.abs(m10.fckMpa - m11.fckMpa) > 1e-3 ||
      Math.abs(m10.fykMpa - m11.fykMpa) > 1e-2 ||
      Math.abs(m10.fctkMpa - m11.fctkMpa) > 1e-3 ||
      Math.abs(m10.elasticModulusMpa - m11.elasticModulusMpa) > 1.0 ||
      Math.abs(m10.unitWeightTfM3 - m11.unitWeightTfM3) > 1e-5
    ) {
      mismatches.push(`R1 mat[0] farklı: v10=(${m10.name},fck=${m10.fckMpa},fyk=${m10.fykMpa},Ec=${m10.elasticModulusMpa},γ=${m10.unitWeightTfM3}) vs v11=(${m11.name},fck=${m11.fckMpa},fyk=${m11.fykMpa},Ec=${m11.elasticModulusMpa},γ=${m11.unitWeightTfM3}).`);
    }
  }

  // R3 karşılaştırması (ön-kat + kuyruk spektrum + F3-C1 soilClass/3 satır + F3-C2 R_x/R_y/D_x/D_y/BKS/diyafram + G1)
  if (rep10.r3 && rep11.r3) {
    if (
      rep10.r3.exposureClass !== rep11.r3.exposureClass ||
      rep10.r3.spectrumId !== rep11.r3.spectrumId ||
      rep10.r3.soilClass !== rep11.r3.soilClass ||
      rep10.r3.bks !== rep11.r3.bks ||
      rep10.r3.diaphragmMode !== rep11.r3.diaphragmMode ||
      rep10.r3.rigidFloorOrdinalX !== rep11.r3.rigidFloorOrdinalX ||
      rep10.r3.rigidFloorOrdinalY !== rep11.r3.rigidFloorOrdinalY ||
      rep10.r3.elevatorMachineRoomOrdinal !== rep11.r3.elevatorMachineRoomOrdinal ||
      Math.abs((rep10.r3.koTfM3 ?? 0) - (rep11.r3.koTfM3 ?? 0)) > 1e-3 ||
      Math.abs((rep10.r3.qtTfM2 ?? 0) - (rep11.r3.qtTfM2 ?? 0)) > 1e-3 ||
      Math.abs((rep10.r3.eccentricity ?? 0) - (rep11.r3.eccentricity ?? 0)) > 1e-5 ||
      Math.abs((rep10.r3.rCoefficientX ?? 0) - (rep11.r3.rCoefficientX ?? 0)) > 1e-5 ||
      Math.abs((rep10.r3.rCoefficientY ?? 0) - (rep11.r3.rCoefficientY ?? 0)) > 1e-5 ||
      Math.abs((rep10.r3.dCoefficientX ?? 0) - (rep11.r3.dCoefficientX ?? 0)) > 1e-5 ||
      Math.abs((rep10.r3.dCoefficientY ?? 0) - (rep11.r3.dCoefficientY ?? 0)) > 1e-5 ||
      Math.abs((rep10.r3.ss ?? 0) - (rep11.r3.ss ?? 0)) > 1e-5 ||
      Math.abs((rep10.r3.s1 ?? 0) - (rep11.r3.s1 ?? 0)) > 1e-5 ||
      Math.abs((rep10.r3.sds ?? 0) - (rep11.r3.sds ?? 0)) > 1e-5 ||
      Math.abs((rep10.r3.sd1 ?? 0) - (rep11.r3.sd1 ?? 0)) > 1e-5 ||
      Math.abs((rep10.r3.fs ?? 0) - (rep11.r3.fs ?? 0)) > 1e-5 ||
      Math.abs((rep10.r3.f1 ?? 0) - (rep11.r3.f1 ?? 0)) > 1e-5 ||
      Math.abs((rep10.r3.latitude ?? 0) - (rep11.r3.latitude ?? 0)) > 1e-5 ||
      Math.abs((rep10.r3.longitude ?? 0) - (rep11.r3.longitude ?? 0)) > 1e-5
    ) {
      mismatches.push(`R3 farklı: v10=${JSON.stringify(rep10.r3)} vs v11=${JSON.stringify(rep11.r3)}.`);
    }
    if (rep10.r3.spectrumRows.length !== rep11.r3.spectrumRows.length) {
      mismatches.push(`R3 spektrum satır sayısı farklı: v10=${rep10.r3.spectrumRows.length} vs v11=${rep11.r3.spectrumRows.length}.`);
    } else {
      for (let ri = 0; ri < rep10.r3.spectrumRows.length; ri++) {
        const a = rep10.r3.spectrumRows[ri]!;
        const b = rep11.r3.spectrumRows[ri]!;
        if (
          Math.abs(a.ss - b.ss) > 1e-5 ||
          Math.abs(a.s1 - b.s1) > 1e-5 ||
          Math.abs(a.sds - b.sds) > 1e-5 ||
          Math.abs(a.sd1 - b.sd1) > 1e-5 ||
          Math.abs(a.fs - b.fs) > 1e-5 ||
          Math.abs(a.f1 - b.f1) > 1e-5
        ) {
          mismatches.push(`R3 spektrum satır[${ri}] farklı: v10=${JSON.stringify(a)} vs v11=${JSON.stringify(b)}.`);
        }
      }
    }
  }

  // Eleman karşılaştırması
  if (rep10.elements.length !== rep11.elements.length) {
    mismatches.push(`Eleman sayısı farklı: v10=${rep10.elements.length} vs v11=${rep11.elements.length}.`);
  } else {
    const map11 = new Map(rep11.elements.map((e) => [e.nativeId, e]));
    for (const e10 of rep10.elements) {
      const e11 = map11.get(e10.nativeId);
      if (!e11) {
        mismatches.push(`v11'de eksik eleman: nativeId=${e10.nativeId} ("${e10.name}").`);
        continue;
      }
      if (
        e10.name !== e11.name ||
        e10.primitiveType !== e11.primitiveType ||
        e10.floorIndex !== e11.floorIndex ||
        e10.layerId !== e11.layerId ||
        Math.abs(e10.width - e11.width) > 1e-5 ||
        Math.abs((e10.height ?? 0) - (e11.height ?? 0)) > 1e-5 ||
        Math.abs(e10.lateralOffset - e11.lateralOffset) > 1e-5 ||
        Math.abs(e10.rotation - e11.rotation) > 1e-5 ||
        Math.abs((e10.wallLoadKnPerM ?? 0) - (e11.wallLoadKnPerM ?? 0)) > 1e-5 ||
        e10.points.length !== e11.points.length ||
        e10.relations.join(",") !== e11.relations.join(",")
      ) {
        mismatches.push(`Eleman "${e10.name}" (nativeId=${e10.nativeId}) v10↔v11 değerleri uyuşmuyor.`);
        continue;
      }
      // Tip-17 Perde anlamsal eşitliği (subasman, PG, 4431 yük, widthRawCopy)
      if (e10.primitiveType === 17 && e10.wallMeta && e11.wallMeta) {
        if (
          e10.wallMeta.isSubasman !== e11.wallMeta.isSubasman ||
          e10.wallMeta.groupName !== e11.wallMeta.groupName ||
          e10.wallMeta.soilLoadCount !== e11.wallMeta.soilLoadCount ||
          Math.abs((e10.wallMeta.widthRawCopy ?? 0) - (e11.wallMeta.widthRawCopy ?? 0)) > 1e-5 ||
          Math.abs((e10.wallMeta.soilLoad4431?.topElevationM ?? 0) - (e11.wallMeta.soilLoad4431?.topElevationM ?? 0)) > 1e-5 ||
          Math.abs((e10.wallMeta.soilLoad4431?.surchargeTfM2 ?? 0) - (e11.wallMeta.soilLoad4431?.surchargeTfM2 ?? 0)) > 1e-5 ||
          Math.abs((e10.wallMeta.soilLoad4431?.waterLevelM ?? 0) - (e11.wallMeta.soilLoad4431?.waterLevelM ?? 0)) > 1e-5 ||
          (e10.wallMeta.soilLoad4431?.waterLoadEnabled ?? false) !== (e11.wallMeta.soilLoad4431?.waterLoadEnabled ?? false)
        ) {
          mismatches.push(`Perde "${e10.name}" wallMeta v10↔v11 farklı: v10=${JSON.stringify(e10.wallMeta)} vs v11=${JSON.stringify(e11.wallMeta)}.`);
        }
      }
      // Tip-43 Döşeme / Radye anlamsal eşitliği (slabKind, slabType, kalınlık, kot, G/Gkap/Q, ComboBox, r1Ids, r2Ids, koMult, hesap aksları)
      if (e10.primitiveType === 7 && e10.slabMeta && e11.slabMeta) {
        if (
          e10.slabMeta.slabKind !== e11.slabMeta.slabKind ||
          e10.slabMeta.slabType !== e11.slabMeta.slabType ||
          Math.abs(e10.slabMeta.thicknessM - e11.slabMeta.thicknessM) > 1e-5 ||
          Math.abs(e10.nativeZ - e11.nativeZ) > 1e-5 ||
          Math.abs(e10.slabMeta.areaM2 - e11.slabMeta.areaM2) > 1e-4 ||
          Math.abs(e10.slabMeta.deadTfM2 - e11.slabMeta.deadTfM2) > 1e-5 ||
          Math.abs(e10.slabMeta.finishTfM2 - e11.slabMeta.finishTfM2) > 1e-5 ||
          Math.abs(e10.slabMeta.liveTfM2 - e11.slabMeta.liveTfM2) > 1e-5 ||
          e10.slabMeta.customGFlag !== e11.slabMeta.customGFlag ||
          e10.slabMeta.customQFlag !== e11.slabMeta.customQFlag ||
          e10.slabMeta.gComboIdx !== e11.slabMeta.gComboIdx ||
          e10.slabMeta.qComboIdx !== e11.slabMeta.qComboIdx ||
          e10.slabMeta.axis1Type !== e11.slabMeta.axis1Type ||
          e10.slabMeta.axis2Type !== e11.slabMeta.axis2Type ||
          Math.abs((e10.slabMeta.koMultiplier ?? 1) - (e11.slabMeta.koMultiplier ?? 1)) > 1e-5 ||
          e10.slabMeta.childHoleIds.join(",") !== e11.slabMeta.childHoleIds.join(",") ||
          e10.slabMeta.raftEdgeIds.join(",") !== e11.slabMeta.raftEdgeIds.join(",")
        ) {
          mismatches.push(`Döşeme/Radye "${e10.name}" slabMeta v10↔v11 farklı: v10=${JSON.stringify(e10.slabMeta)} vs v11=${JSON.stringify(e11.slabMeta)}.`);
        }
      }
      // Radye Kenarı (prim=45) anlamsal eşitliği
      if (e10.primitiveType === 45 && e10.raftEdgeMeta && e11.raftEdgeMeta) {
        if (e10.raftEdgeMeta.hostRaftNativeId !== e11.raftEdgeMeta.hostRaftNativeId) {
          mismatches.push(`Radye kenarı "${e10.name}" hostRaftNativeId v10↔v11 farklı: v10=${e10.raftEdgeMeta.hostRaftNativeId} vs v11=${e11.raftEdgeMeta.hostRaftNativeId}.`);
        }
      }
      // Tip-13 Döşeme Boşluğu anlamsal eşitliği (hostSlabNativeId, donatı aktif/çap/adet, iç kontur alanı)
      if (e10.primitiveType === 13 && e10.slabHoleMeta && e11.slabHoleMeta) {
        if (
          e10.slabHoleMeta.hostSlabNativeId !== e11.slabHoleMeta.hostSlabNativeId ||
          e10.slabHoleMeta.rebarActive !== e11.slabHoleMeta.rebarActive ||
          e10.slabHoleMeta.rebarDiaMm !== e11.slabHoleMeta.rebarDiaMm ||
          e10.slabHoleMeta.rebarCount !== e11.slabHoleMeta.rebarCount ||
          Math.abs((e10.slabHoleMeta.innerPolygonAreaM2 ?? 0) - (e11.slabHoleMeta.innerPolygonAreaM2 ?? 0)) > 1e-4
        ) {
          mismatches.push(`Döşeme boşluğu (nativeId=${e10.nativeId}) slabHoleMeta v10↔v11 farklı: v10=${JSON.stringify(e10.slabHoleMeta)} vs v11=${JSON.stringify(e11.slabHoleMeta)}.`);
        }
      }
      // Tip-4 Kolon 0x200 çember bayrağı ve alan eşitliği
      if (e10.primitiveType === 4 && e10.columnMeta && e11.columnMeta) {
        if (
          e10.columnMeta.isCircleFlagSet !== e11.columnMeta.isCircleFlagSet ||
          Math.abs(e10.columnMeta.polygonAreaM2 - e11.columnMeta.polygonAreaM2) > 1e-4
        ) {
          mismatches.push(`Kolon "${e10.name}" columnMeta v10↔v11 farklı: v10=${JSON.stringify(e10.columnMeta)} vs v11=${JSON.stringify(e11.columnMeta)}.`);
        }
      }
      // BAND (prim=128) anlamsal eşitliği (isInnerBand, donatı adedi/çapı, etriye çapı/aralığı)
      if (e10.primitiveType === 128 && e10.bandMeta && e11.bandMeta) {
        if (
          e10.bandMeta.isInnerBand !== e11.bandMeta.isInnerBand ||
          e10.bandMeta.rebarCount !== e11.bandMeta.rebarCount ||
          e10.bandMeta.rebarDiaMm !== e11.bandMeta.rebarDiaMm ||
          e10.bandMeta.stirrupDiaMm !== e11.bandMeta.stirrupDiaMm ||
          Math.abs(e10.bandMeta.stirrupSpacingM - e11.bandMeta.stirrupSpacingM) > 1e-5
        ) {
          mismatches.push(`BAND "${e10.name}" bandMeta v10↔v11 farklı: v10=${JSON.stringify(e10.bandMeta)} vs v11=${JSON.stringify(e11.bandMeta)}.`);
        }
      }
      // Tip-18 Perde Boşluğu (DIO) anlamsal eşitliği (sahip bağı, kapı/pencere, alt kot, genişlik, yükseklik, duvar kalınlığı)
      if (e10.primitiveType === 18 && e10.dioMeta && e11.dioMeta) {
        if (
          e10.dioMeta.ownerNativeId !== e11.dioMeta.ownerNativeId ||
          e10.dioMeta.openingKind !== e11.dioMeta.openingKind ||
          e10.dioMeta.positionAlignMode !== e11.dioMeta.positionAlignMode ||
          Math.abs((e10.dioMeta.positionOffsetM ?? 0) - (e11.dioMeta.positionOffsetM ?? 0)) > 1e-5 ||
          Math.abs(e10.dioMeta.sillElevationM - e11.dioMeta.sillElevationM) > 1e-5 ||
          Math.abs((e10.dioMeta.openingWidthM ?? 0) - (e11.dioMeta.openingWidthM ?? 0)) > 1e-5 ||
          Math.abs((e10.dioMeta.openingHeightM ?? 0) - (e11.dioMeta.openingHeightM ?? 0)) > 1e-5 ||
          Math.abs((e10.dioMeta.hostThicknessM ?? 0) - (e11.dioMeta.hostThicknessM ?? 0)) > 1e-5
        ) {
          mismatches.push(`Perde boşluğu "${e10.name}" dioMeta v10↔v11 farklı: v10=${JSON.stringify(e10.dioMeta)} vs v11=${JSON.stringify(e11.dioMeta)}.`);
        }
      }
      // 10030 Çizgisel Döşeme Yükü (prim=36) anlamsal eşitliği (G/Q kgf/m)
      if (e10.primitiveType === 36 && e10.linearLoadMeta && e11.linearLoadMeta) {
        if (
          Math.abs(e10.linearLoadMeta.deadKgfPerM - e11.linearLoadMeta.deadKgfPerM) > 1e-4 ||
          Math.abs(e10.linearLoadMeta.liveKgfPerM - e11.linearLoadMeta.liveKgfPerM) > 1e-4
        ) {
          mismatches.push(`10030 çizgisel yük (nativeId=${e10.nativeId}) linearLoadMeta v10↔v11 farklı: v10=${JSON.stringify(e10.linearLoadMeta)} vs v11=${JSON.stringify(e11.linearLoadMeta)}.`);
        }
      }
      // Sürekli Temel (prim=12) anlamsal eşitliği (6× ampatman/H1/H2, yükseklik, pilye açısı, gövde genişliği)
      if (e10.primitiveType === 12 && e10.continuousFootingMeta && e11.continuousFootingMeta) {
        const cf10 = e10.continuousFootingMeta;
        const cf11 = e11.continuousFootingMeta;
        const stepsMatch =
          cf10.cantileversAndSteps6x.length === cf11.cantileversAndSteps6x.length &&
          cf10.cantileversAndSteps6x.every((v, idx) => Math.abs(v - cf11.cantileversAndSteps6x[idx]!) <= 1e-5);
        if (
          !stepsMatch ||
          Math.abs(cf10.heightM - cf11.heightM) > 1e-5 ||
          Math.abs(cf10.bentAngleDeg - cf11.bentAngleDeg) > 1e-5 ||
          Math.abs(cf10.stemWidthM - cf11.stemWidthM) > 1e-5
        ) {
          mismatches.push(`Sürekli temel "${e10.name}" continuousFootingMeta v10↔v11 farklı: v10=${JSON.stringify(cf10)} vs v11=${JSON.stringify(cf11)}.`);
        }
      }
      // Tip-40 Merdiven (prim=40) anlamsal eşitliği (kalınlık, dönüş açısı, ortak kenar mesnetleri)
      if (e10.primitiveType === 40 && e10.stairMeta && e11.stairMeta) {
        const st10 = e10.stairMeta;
        const st11 = e11.stairMeta;
        const sharedEdges = Math.min(st10.supportModes12.length, st11.supportModes12.length);
        let supportsOk = sharedEdges > 0;
        for (let ei = 0; ei < sharedEdges; ei++) {
          if (
            st10.supportModes12[ei] !== st11.supportModes12[ei] ||
            Math.abs(st10.supportDistances12[ei]! - st11.supportDistances12[ei]!) > 1e-5
          ) {
            supportsOk = false;
            break;
          }
        }
        if (
          !supportsOk ||
          Math.abs(st10.thicknessM - st11.thicknessM) > 1e-5 ||
          Math.abs(st10.rotationDeg - st11.rotationDeg) > 1e-4
        ) {
          mismatches.push(`Merdiven "${e10.name}" stairMeta v10↔v11 farklı: v10=${JSON.stringify(st10)} vs v11=${JSON.stringify(st11)}.`);
        }
      }
      // Kiriş R4 donatı eşitliği (hem v10 hem v11 kanıtlı!)
      if (e10.primitiveType === 5 && e10.rebar?.kind === "beam" && e11.rebar?.kind === "beam") {
        if (
          e10.rebar.topDiaMm !== e11.rebar.topDiaMm ||
          e10.rebar.topCount !== e11.rebar.topCount ||
          e10.rebar.bottomDiaMm !== e11.rebar.bottomDiaMm ||
          e10.rebar.bottomCount !== e11.rebar.bottomCount ||
          e10.rebar.stirrupDiaMm !== e11.rebar.stirrupDiaMm ||
          e10.rebar.stirrupSpacingCm[0] !== e11.rebar.stirrupSpacingCm[0] ||
          e10.rebar.stirrupSpacingCm[1] !== e11.rebar.stirrupSpacingCm[1]
        ) {
          mismatches.push(`Kiriş "${e10.name}" R4 donatısı v10↔v11 farklı: v10=${JSON.stringify(e10.rebar)} vs v11=${JSON.stringify(e11.rebar)}.`);
        }
      }
      for (let pi = 0; pi < e10.points.length; pi++) {
        const p10 = e10.points[pi]!;
        const p11 = e11.points[pi]!;
        if (Math.abs(p10.x - p11.x) > 1e-5 || Math.abs(p10.y - p11.y) > 1e-5) {
          mismatches.push(`Eleman "${e10.name}" nokta[${pi}] v10↔v11 farklı.`);
          break;
        }
      }
    }
  }

  return {
    ok: mismatches.length === 0,
    floorCount: rep10.floors.length,
    elementCount: rep10.elements.length,
    mismatches,
  };
}
