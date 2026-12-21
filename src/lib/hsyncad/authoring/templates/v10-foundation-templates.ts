/**
 * Gömülü 0-PII / 0-F9 Gerçek ideCAD v10 (`201091`, düz IEEE-754 LE) Faz 5 Radye Şablonları:
 * - Radye Döşeme Kenarı (`raftEdge45Tail`, `prim=45, layer=1`, `1130 B` `afterColor`)
 *   - 3 adet `15 B` stored-block (`rawLen=4`, tamamı sıfır, `magic=201091`) boş alt-akış,
 *   - `a_blok` eski `nativeId` (`@793, @855`) sıfırlanmış (yazıcıda kenarın gerçek `nativeId`'si yazılır).
 * - Radye Temel (`raft7Tail`, `prim=7, layer=66, p+246=2`, `4865 B` `afterColor`)
 *   - KRİTİK SÖZLEŞME: `Axis1 @740 (relNameEnd+744)`, **`Axis2 @2371 (relNameEnd+2375)`**!
 *     4869 B v10 gövdesinde `Axis2` ASLA `@1355`'e yazılmaz!
 *
 * - Sürekli Temel (`continuousFooting12Tail`, `prim=12, layer=1`, `5545 B` `afterColor`, Faz 9 `fatih_yildirim` ST01 -> 0-PII / 0-F9)
 * - Tip-40 Merdiven (`stair40Tail`, `prim=40, layer=1`, `395650 B` `afterColor`, Faz 9 `B_BLOK_IDE10_94_REF` M131 kompakt U-tipi 2.60×2.20 m -> 0-PII / 0-F9)
 *
 * DÜRÜST v10 SINIRI:
 * - `.ide10 (201091)` 8/8 masaüstü korpusunda bulunmayan Tekil Temel (`prim=28 <211001`) ve
 *   Temel Bağ Kirişi (`prim=15`) bu dosyada yer almaz; v11 baytları ASLA v10'a kopyalanmaz
 *   (`obligation-guard.ts` açıkça bloklar).
 */

import { unzlibSync } from "three/addons/libs/fflate.module.js";
import { decodeBase64ToBytes } from "../backbone-loader";
import { V10_STAIR_40_TAIL_ZLIB_BASE64 } from "./v10-stair-40-data";

export const V10_FOUNDATION_TEMPLATE_SIZES = {
  raftEdge45Tail: 1130,
  raft7Tail: 4865,
  continuousFooting12Tail: 5545,
  stair40Tail: 395650,
} as const;

/** `v10.raftEdge45Tail` (`afterColor` başlangıcına göre) ofsetleri (`prim=45`). */
export const V10_RAFT_EDGE_45_OFFSETS = {
  /** Kenarın kendi `nativeId` kopyası (`ff*8@780/+842 + 13`). */
  selfNativeIdOffsets: [793, 855] as const,
  /** 3 adet boş 15 B stored-block alt-akış sürüm magic ofsetleri (`201091`). */
  substreamMagicOffsets: [972, 1027, 1082] as const,
} as const;

/** `v10.raft7Tail` (`afterColor = nameEnd + 4` başlangıcına göre) kanıtlı ofsetler (`prim=7, p+246=2`). */
export const V10_RAFT_7_OFFSETS = {
  /** `u32 slabKind`: `1 = Döşeme`, `2 = Radye Temel` (`relNameEnd +246`). */
  slabKind: 242,
  /** `u32 slabType`: `0 = Plak radye` (`relNameEnd +250`). */
  slabType: 246,
  /** `f64_le areaM2` (`relNameEnd +258`). */
  areaM2: 254,
  /** `u32 sig43 = 43` (`relNameEnd +466`). */
  sig43: 462,
  /** `f64_le deadTfM2` (`relNameEnd +497`). */
  deadTfM2: 493,
  /** `f64_le finishTfM2` (`relNameEnd +505`). */
  finishTfM2: 501,
  /** `f64_le liveTfM2` (`relNameEnd +513`). */
  liveTfM2: 509,
  /** `u8 customGFlag` (`relNameEnd +521`). */
  customGFlag: 517,
  /** `u8 customQFlag` (`relNameEnd +522`). */
  customQFlag: 518,
  /** `i32 gComboIdx` (`relNameEnd +523`). */
  gComboIdx: 519,
  /** `i32 qComboIdx` (`relNameEnd +527`). */
  qComboIdx: 523,
  /** `f64_le feMeshWidthM` (`relNameEnd +643`). */
  feMeshWidthM: 639,
  /** `f64_le liveLoadFactor` (`relNameEnd +655`). */
  liveLoadFactor: 651,
  /** Radye Hesap Aksı 1 (`axisType = 4`, `relNameEnd +744`). */
  axis1Start: 740,
  /** Radye Hesap Aksı 2 (`axisType = 4`, `relNameEnd +2375` — KRİTİK: ASLA @1355'e yazma!). */
  axis2Start: 2371,
  /** Hesap aksı içi göreli ofsetler (`axisStart +`). */
  axisRel: {
    type: 0,
    subType: 4,
    lineEqABDPlain: 8,
    endpointsPlain: 32,
    spanRatioFactor: 1452,
    workingWidthLeft: 1495,
    workingWidthRight: 1503,
  } as const,
  /** Gömülü boş 16 B alt-akış sürüm magic ofseti (`relNameEnd +4033`). */
  substreamMagic: 4029,
  /** `f64_le koMultiplier` (`ln360 @4754 - 179 = 4575`, `relNameEnd +4579`). */
  koMultiplier: 4575,
  /** Sehim sınırları (`360 / 240`, `relNameEnd +4758 / +4766`). */
  ln360: 4754,
  ln240: 4762,
} as const;

/** `v10.continuousFooting12Tail` (`5545 B` `afterColor`) kanıtlı ofsetler (`prim=12`, `faz9-grammar.json`). */
export const V10_CONT_FOOTING_12_OFFSETS = {
  /** 6× `f64_le` ampatman / H1 / H2 (`relNameEnd +41..+81`). */
  cantileversAndSteps6x: [37, 45, 53, 61, 69, 77] as const,
  /** `f64_le heightM` (`relNameEnd +89`). */
  heightM: 85,
  /** `f64_le bentAngleDeg` (`relNameEnd +97`). */
  bentAngleDeg: 93,
  /** `f64_le stemWidthM` (`relNameEnd +193`). */
  stemWidthM: 189,
  /** Kesit etiketi 1 (`"60/60"`, `u32(6) + 6 B = 10 B`). */
  sectionLabel1: 206,
  sectionLabel1ByteLen: 10,
  /** Kesit etiketi 2 (`"ST01 60/60"`, `u32(11) + 11 B = 15 B`, yazıcıda gerçek adla değiştirilir). */
  sectionLabel2: 312,
  sectionLabel2ByteLen: 15,
  /** 3 adet boş 15 B stored-block alt-akış sürüm magic ofsetleri (`201091`). */
  substreamMagicOffsets: [5387, 5442, 5497] as const,
} as const;

/** `v10.stair40Tail` (`395650 B` `afterColor`, `B_BLOK_IDE10_94_REF` M131 kompakt U-tipi) kanıtlı ofsetler (`prim=40`). */
export const V10_STAIR_40_OFFSETS = {
  /** `f64_le thicknessM` (`THICK\0` `@593` + `MERDİVEN KALINLIĞI\0` `@604` sonrası). */
  thicknessM: 627,
  /** `f64_le heightM` (`MERDİVEN YÜKSEKLİĞİ\0` `@643` sonrası, şablonda `3.00 m`). */
  heightM: 667,
  /** 10 adet kenar mesnet uzaklığı (`f64_le = 0.25 m`). */
  edgeSupportDistOffsets: [2955, 3022, 3066, 3110, 3154, 3198, 3265, 3331, 3379, 3423] as const,
  /** Kenar mesnet modu (`u8`, `distOff - 8`: `0 = Yapı ile birlikte`, `1 = Yapıdan bağımsız`; `distOff - 6..-3` bağlantı bayraklarını KORUR!). */
  edgeSupportModeDelta: -8,
  /** Alan FE ağ genişliği (`f64_le = 0.25 m`, `MERDVEN` kabuk alanı). */
  areaFeMeshOffsets: [4423] as const,
  /** Alan hareketli yükü (`f64_le kgf/m²`, `areaFeMesh + 100`). */
  areaLiveLoadKgfM2Offsets: [4523] as const,
  /** `f64_le rotationDeg` (`"Dörtgen kenarlı u tipi uzay merdiven\0"` `@381472` tam bitişi). */
  rotationDeg: 381513,
  /** Boş 15 B stored-block analiz alt-akışı sürüm magic ofseti (`201091`). */
  substreamMagic: 395595,
} as const;

const V10_FOUNDATION_TEMPLATES_B64 = {
  raftEdge45Tail: `eNpjYGBoYGBQYIABRgYGBiNkjhMDA8P+pOuLC2pNHAqe7ucDiT+YuocDRIefO/Pnf72eAwMaaJgBkV+wFEKbnD9z5oyPsgPMnIQH
5aJyTw0dNryCmJewAKyO8Z6R8f//9mYY8gyLIeaozZyZCpNzRDIXJgZ2MAM2FyY8KGdENhHmQm9j49kzJTUxbASZDre9D6JWxdp4
wt39fAhLYM4iBvz/////UJAbSeBD5g940mWFhgs4bJiQFDFCsgH+QEPRzUKqbgZuBgYGZ3+/EE+/UP/QYLDQlX///zOjxZmi5Iae
m2L7Q+CGw0xlB3EYGZoFmRn4GRjADqhgZGRh+A2xkwXihs0GaEmAvtoADWK1CA==`,
  raft7Tail: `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
PicmK/DH/zsa2/kPdUxPOA==`,
  continuousFooting12Tail: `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
527/BtB/bJ8=`,
  stair40Tail: V10_STAIR_40_TAIL_ZLIB_BASE64,
} as const;

export type V10FoundationTemplateKey = keyof typeof V10_FOUNDATION_TEMPLATES_B64;

const cache: Partial<Record<V10FoundationTemplateKey, Uint8Array>> = {};

export function loadV10FoundationTemplate(key: V10FoundationTemplateKey): Uint8Array {
  let cached = cache[key];
  if (!cached) {
    const raw = unzlibSync(decodeBase64ToBytes(V10_FOUNDATION_TEMPLATES_B64[key]));
    const expected = V10_FOUNDATION_TEMPLATE_SIZES[key];
    if (raw.byteLength !== expected) {
      throw new Error(
        `v10 radye temel şablonu boyutu uyuşmuyor (${key}): beklenen ${expected}, bulunan ${raw.byteLength}.`,
      );
    }
    cached = raw;
    cache[key] = cached;
  }
  return new Uint8Array(cached);
}
