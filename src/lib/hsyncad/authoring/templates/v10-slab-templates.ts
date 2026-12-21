/**
 * Gömülü 0-PII / 0-F9 Gerçek ideCAD v10 (`201091`, düz IEEE-754 LE) Faz 4 Şablonları:
 * - Tip-43 Döşeme (`slabTail`, `4865 B` `afterColor`, tam gövde `4869 B`, 4-köşe tam kayıt `5034 B`)
 * - Tip-13 Döşeme Boşluğu (`slabHoleTail`, `214 B` `afterColor`, 4-köşe `r0=0` tam kayıt `368 B`)
 * - `BAND` Bant Kiriş (`bandTail`, `155 B` `afterColor`, `"BAND02"` `r0=0` tam kayıt `279 B`)
 *
 * KRİTİK SÖZLEŞME:
 * - `.ide10 (201091)` Tip-43 gövdesi ASLA v11 `2842 B`'den kısaltılarak türetilmez;
 *   doğrudan canlı ideCAD 11.28'de 0 hata + 3B Katı Model + UI readback ile soğuk açılışı
 *   kanıtlanmış gerçek v10 `a_blok D31` (`synth_v10_slab.ide10`, `SHA-256: afc82bca4d55...`,
 *   `subStreamVer=201091`, `rawLen=16` tamamı sıfır boş alt-akış) taban alınmıştır.
 * - `10030` Çizgisel Döşeme Yükü (`lineLoadTail`, `prim=36, layer=1`, `49 B` `afterColor`, tam kayıt `167 B`,
 *   Faz 9 `a_blok_orig.ide10` -> 0-PII / 0-F9, canlı ideCAD 11.28 soğuk açılışı 0 hatayla kanıtlandı).
 */

import { unzlibSync } from "three/addons/libs/fflate.module.js";
import { decodeBase64ToBytes } from "../backbone-loader";

export const V10_SLAB_TEMPLATE_SIZES = {
  slabTail: 4865,
  slabHoleTail: 214,
  bandTail: 155,
  lineLoadTail: 49,
} as const;

/**
 * `v10SlabTail` (`afterColor = nameEnd + 4` başlangıcına göre) kanıtlı ofsetler.
 * v10'da `tag36` bulunmadığından `sig43` (`+462`) sonrası tüm alanlar v11'e göre `-4 B` konumdadır.
 */
export const V10_SLAB_TAIL_OFFSETS = {
  /** `u32 slabType`: `0 = Plak`, `1 = Nervür`, `2 = Kaset` (`relNameEnd +250`). */
  slabType: 246,
  /** `f64_le areaM2`: döşeme net alanı [m²] (`relNameEnd +258`). */
  areaM2: 254,
  /** `u32 sig43 = 43` (`relNameEnd +466`). */
  sig43: 462,
  /** `f64_le deadTfM2` (`G_toplam`, `relNameEnd +497`). */
  deadTfM2: 493,
  /** `f64_le finishTfM2` (`G_kaplama`, `relNameEnd +505`). */
  finishTfM2: 501,
  /** `f64_le liveTfM2` (`Q`, `relNameEnd +513`). */
  liveTfM2: 509,
  /** `u8 customGFlag` (`1 = Kullanıcı Tanımlı`, `relNameEnd +521`). */
  customGFlag: 517,
  /** `u8 customQFlag` (`0 = standart`, `1 = Kullanıcı Tanımlı`, `relNameEnd +522`). */
  customQFlag: 518,
  /** `i32 gComboIdx` (`-1 = Kullanıcı Tanımlı`, `relNameEnd +523`). */
  gComboIdx: 519,
  /** `i32 qComboIdx` (`0 = Çatı 0.15`, `7 = Konut 0.20`, `27 = Balkon 0.50`, `-1 = Özel`, `relNameEnd +527`). */
  qComboIdx: 523,
  /** Nervür diş boyutları `f64_le × 4` (`D1, D2, W, H`, `relNameEnd +531..+555`). */
  nervurD1: 527,
  nervurD2: 535,
  nervurW: 543,
  nervurH: 551,
  /** Kaset diş boyutları `f64_le × 7` (`D1x, D2x, D1y, D2y, Wx, Wy, H`, `relNameEnd +563..+611`). */
  kasetD1x: 559,
  kasetD2x: 567,
  kasetD1y: 575,
  kasetD2y: 583,
  kasetWx: 591,
  kasetWy: 599,
  kasetH: 607,
  /** Tipik diş indeksleri `i32 × 4` (`relNameEnd +627..+639`). */
  typicalRibIndices: 623,
  /** `f64_le feMeshWidthM` (`relNameEnd +643`). */
  feMeshWidthM: 639,
  /** `f64_le liveLoadFactor` (`relNameEnd +655`). */
  liveLoadFactor: 651,
  /** Hesap Aksı 1 başlangıcı (`a_blok D31` `1631 B` blok, `relNameEnd +744`). */
  axis1Start: 740,
  /** Hesap Aksı 2 başlangıcı (`a_blok D31` `1631 B` blok, `relNameEnd +2375`). */
  axis2Start: 2371,
  /** v10 `a_blok D31` hesap aksı içi göreli ofsetler (`axisStart +`). */
  axisRel: {
    type: 0,
    subType: 4,
    lineEqABDPlain: 8,
    endpointsPlain: 32,
    spanRatioFactor: 1452,
    workingWidthLeft: 1495,
    workingWidthRight: 1503,
  } as const,
  /** Gömülü boş 16×0x00 alt-akış sürüm magic ofseti (`relNameEnd +4033`). */
  substreamMagic: 4029,
} as const;

/** `v10SlabHoleTail` (`afterColor` başlangıcına göre) kanıtlı ofsetler. */
export const V10_SLAB_HOLE_TAIL_OFFSETS = {
  /** `u32 sig13 = 13` (`relNameEnd +205`). */
  sig13: 201,
  /** `u8 active` (`0 | 1`). */
  rebarActive: 205,
  /** `u32 diaMm` (`14 = Ø14`). */
  rebarDiaMm: 206,
  /** `u32 count` (`2`). */
  rebarCount: 210,
} as const;

/** `v10BandTail` (`afterColor` başlangıcına göre) kanıtlı ofsetler. */
export const V10_BAND_TAIL_OFFSETS = {
  textHeightM: 45,
  dimXM: 117,
  dimYM: 125,
  /** `u8 isInnerBand` (`0 = Dış Bant`, `1 = İç Bant`, `relNameEnd +137`). */
  isInnerBand: 133,
  /** `u32 rebarCount` (`relNameEnd +138`). */
  rebarCount: 134,
  /** `u32 rebarDiaMm` (`14 = Ø14`, `relNameEnd +142`). */
  rebarDiaMm: 138,
  /** `u32 stirrupDiaMm` (`8 = Ø8`, `relNameEnd +146`). */
  stirrupDiaMm: 142,
  /** `f64_le stirrupSpacingM` (`0.20 = 20 cm`, `relNameEnd +150`). */
  stirrupSpacingM: 146,
} as const;

/** `v10LineLoadTail` (`49 B` `afterColor`, `prim=36`, `167 B` tam kayıt) kanıtlı ofsetler (`faz9-grammar.json`). */
export const V10_LINE_LOAD_TAIL_OFFSETS = {
  /** `f64_le deadKgfPerM` (`G` [kgf/m = tf/m × 1000], `afterColor +33`). */
  deadKgfPerM: 33,
  /** `f64_le liveKgfPerM` (`Q` [kgf/m = tf/m × 1000], `afterColor +41`). */
  liveKgfPerM: 41,
} as const;

const V10_SLAB_TEMPLATES_B64 = {
  slabTail: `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`,
  slabHoleTail: `eNpjYGBoYGAQYIABQQYGBiMGJMDCwMCw4gtDwd+VJg6s2R8Vy301HGD87IvhHXc3qzvcVjdZbBCLyYeph5gkhZNmgdrFBKUZkfiM
SOJMUMyMxIexeUFq+aCCABGnHfY=`,
  bandTail: `eNpjYGBoYEACbAwMDEZwHjcDA4Ozv1+Ip1+of2gww6yZIHDSXpsBFUxgBFOM7AxsQo5FmYk5DLiBDgMD1Jyd9hB6pT0DKwMDAx8D
AwMHXPKkPQMA0pYZMw==`,
  lineLoadTail: `eNpjYGBoYGAQYIABFQYGBiMYhxHGcKh3gDEBLjkB5w==`,
} as const;

export type V10SlabTemplateKey = keyof typeof V10_SLAB_TEMPLATES_B64;

const cache: Partial<Record<V10SlabTemplateKey, Uint8Array>> = {};

export function loadV10SlabTemplate(key: V10SlabTemplateKey): Uint8Array {
  let cached = cache[key];
  if (!cached) {
    const raw = unzlibSync(decodeBase64ToBytes(V10_SLAB_TEMPLATES_B64[key]));
    const expected = V10_SLAB_TEMPLATE_SIZES[key];
    if (raw.byteLength !== expected) {
      throw new Error(
        `v10 döşeme/boşluk/BAND şablonu boyutu uyuşmuyor (${key}): beklenen ${expected}, bulunan ${raw.byteLength}.`,
      );
    }
    cached = raw;
    cache[key] = cached;
  }
  return new Uint8Array(cached);
}
