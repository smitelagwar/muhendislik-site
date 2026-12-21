/**
 * Gömülü 0-PII / 0-F9 Gerçek ideCAD v11 (`211280`, Blowfish ECB) Faz 4 Şablonları:
 * - Tip-43 Döşeme (`slabTail`, `2838 B` `afterColor`, tam gövde `2842 B`)
 * - Tip-13 Döşeme Boşluğu (`slabHoleTail`, `222 B` `afterColor`, 4-köşe `r0=0` tam kayıt `392 B`)
 * - `BAND` Bant Kiriş (`bandTail`, `175 B` `afterColor`, `"BAND02"` `r0=0` tam kayıt `315 B`)
 * - `10030` Çizgisel Döşeme Yükü (`lineLoadTail`, `49 B` `afterColor`, tam kayıt `183 B`)
 *
 * Kaynak:
 * - Canlı ideCAD Statik 11.28'de 0 hata diyalogu + 3B Katı Model boşluklu döşeme + UI readback ile
 *   soğuk açılışı kanıtlanmış `synth_v11_slab_hole_band.ide11` (`SHA-256: fbd596339b91...`).
 * - 0 PII, 0 `C25 TEST`, 0 dolu F9 analiz akışı (yalnız 16×0x00 boş stored-block alt-akış).
 */

import { unzlibSync } from "three/addons/libs/fflate.module.js";
import { decodeBase64ToBytes } from "../backbone-loader";

export const V11_SLAB_TEMPLATE_SIZES = {
  slabTail: 2838,
  slabHoleTail: 222,
  bandTail: 175,
  lineLoadTail: 49,
} as const;

/**
 * `v11SlabTail` (`afterColor = nameEnd + 4` başlangıcına göre) kanıtlı ofsetler.
 * `faz4-grammar.json` `relNameEnd` ofsetlerinin tam `-4 B` karşılığıdır.
 */
export const V11_SLAB_TAIL_OFFSETS = {
  /** `u32 slabType`: `0 = Plak`, `1 = Nervür`, `2 = Kaset` (`relNameEnd +250`). */
  slabType: 246,
  /** `f64_bf areaM2`: döşeme net alanı [m²] (`relNameEnd +258`). */
  areaM2: 254,
  /** `u32 sig43 = 43` (`relNameEnd +466`). */
  sig43: 462,
  /** `u32 v11Tag36 = 36` (`relNameEnd +470`). */
  tag36: 466,
  /** `f64_bf deadTfM2` (`G_toplam = h * γ_c + G_kap`, `relNameEnd +501`). */
  deadTfM2: 497,
  /** `f64_bf finishTfM2` (`G_kaplama`, `relNameEnd +509`). */
  finishTfM2: 505,
  /** `f64_bf liveTfM2` (`Q`, `relNameEnd +517`). */
  liveTfM2: 513,
  /** `u8 customGFlag` (`1 = Kullanıcı Tanımlı`, `relNameEnd +525`). */
  customGFlag: 521,
  /** `u8 customQFlag` (`0 = standart liste`, `1 = Kullanıcı Tanımlı`, `relNameEnd +526`). */
  customQFlag: 522,
  /** `i32 gComboIdx` (`-1 = Kullanıcı Tanımlı`, `relNameEnd +527`). */
  gComboIdx: 523,
  /** `i32 qComboIdx` (`0 = Çatı 0.15`, `7 = Konut 0.20`, `27 = Balkon 0.50`, `-1 = Özel`, `relNameEnd +531`). */
  qComboIdx: 527,
  /** Nervür diş boyutları `f64_bf × 4` (`D1, D2, W, H`, `relNameEnd +535..+559`). */
  nervurD1: 531,
  nervurD2: 539,
  nervurW: 547,
  nervurH: 555,
  /** Kaset diş boyutları `f64_bf × 7` (`D1x, D2x, D1y, D2y, Wx, Wy, H`, `relNameEnd +567..+615`). */
  kasetD1x: 563,
  kasetD2x: 571,
  kasetD1y: 579,
  kasetD2y: 587,
  kasetWx: 595,
  kasetWy: 603,
  kasetH: 611,
  /** Tipik diş indeksleri `i32 × 4` (`relNameEnd +631..+643`). */
  typicalRibIndices: 627,
  /** `f64_bf feMeshWidthM` (`cid=10300`, `relNameEnd +647`). */
  feMeshWidthM: 643,
  /** `f64_bf liveLoadFactor` (`cid=10303`, `relNameEnd +659`). */
  liveLoadFactor: 655,
  /** Hesap Aksı 1 başlangıcı (`611 B` blok, `relNameEnd +748`). */
  axis1Start: 744,
  /** Hesap Aksı 2 başlangıcı (`611 B` blok, `relNameEnd +1359`). */
  axis2Start: 1355,
  /** Hesap aksı içi göreli ofsetler (`axisStart +`). */
  axisRel: {
    type: 0,
    subType: 4,
    lineEqABDPlain: 8,
    endpointsPlain: 32,
    spanM: 308,
    spanRatioFactor: 432,
    workingWidthLeft: 475,
    workingWidthRight: 483,
  } as const,
  /** Gömülü boş 16 B stored-block alt-akış sürüm magic ofseti (`relNameEnd +1997`). */
  substreamMagic: 1993,
} as const;

/** `v11SlabHoleTail` (`afterColor` başlangıcına göre) kanıtlı ofsetler. */
export const V11_SLAB_HOLE_TAIL_OFFSETS = {
  /** `u32 sig13 = 13` (`relNameEnd +205`). */
  sig13: 201,
  /** `u8 active` (`0 | 1`). */
  rebarActive: 205,
  /** `u32 mode = 1`. */
  rebarMode: 206,
  /** `f64_bf diaM` (`0.012 = Ø12`). */
  rebarDiaM: 210,
  /** `u32 count` (`2`). */
  rebarCount: 218,
} as const;

/**
 * `v11BandTail` (`afterColor` başlangıcına göre) kanıtlı ofsetler.
 * DİKKAT: v11'de etriye aralığı (`+150`) etriye çapından (`+162`) ÖNCE gelir!
 */
export const V11_BAND_TAIL_OFFSETS = {
  textHeightM: 45,
  dimXM: 117,
  dimYM: 125,
  /** `u8 isInnerBand` (`0 = Dış Bant`, `1 = İç Bant`, `relNameEnd +137`). */
  isInnerBand: 133,
  /** `u32 rebarCount` (`relNameEnd +138`). */
  rebarCount: 134,
  /** `u32 mode = 1` (`relNameEnd +142`). */
  mode: 138,
  /** `f64_bf rebarDiaM` (`0.014 = Ø14`, `relNameEnd +146`). */
  rebarDiaM: 142,
  /** `f64_bf stirrupSpacingM` (`0.15 = 15 cm`, `relNameEnd +154` — ÇAPTAN ÖNCE!). */
  stirrupSpacingM: 150,
  /** `u32 isUStirrup` (`0 = Kapalı Etriye`, `1 = U Tipi Etriye`, `relNameEnd +162`). */
  isUStirrup: 158,
  /** `f64_bf stirrupDiaM` (`0.008 = Ø8`, `relNameEnd +166`). */
  stirrupDiaM: 162,
  /** `u32 rightContinuity` (`relNameEnd +175`). */
  rightContinuity: 171,
} as const;

/** `v11LineLoadTail` (`afterColor` başlangıcına göre) kanıtlı ofsetler (`kgf/m = tf/m × 1000`). */
export const V11_LINE_LOAD_TAIL_OFFSETS = {
  /** `f64_bf deadKgfPerM` (`cid=10030`, kayıt başından `+167`). */
  deadKgfPerM: 33,
  /** `f64_bf liveKgfPerM` (`cid=10040`, kayıt başından `+175`). */
  liveKgfPerM: 41,
} as const;

const V11_SLAB_TEMPLATES_B64 = {
  slabTail: `eNpjYGBoYGAQYIABDgYGBiMGBgZmBgaGV8KfVVQ3rFXbtjObwUFyQQY6zcAQrM7AwAhVzQjFMF0wmghjYFrpYQwjI9SnIFWHnIWf
Ldl0TRvkD5gKXGwGNAAyR3HvyX+N14T/oNN6aGonQCxlZGdgE3IsykzMYcANpCjQq83AwKACdRuEYJhR0ZFRO7nxfCgDA4MuSHqK
+zV75y3Nkht3v3Cx/iilPXufIqcNVyQjw/////+zgwzpejt/7YZfEjAa5qlDAr2P2+R27kKXx6UeXV8pAwNDKTTgQXb9/f//PzOS
fcjRxciIFIeMcP99sMfub0zxCT//14MwiM2EFGNf1CW7s2bMtYHpg8gxHZgxEwRW2jND+A5gqkHQAZ3PCOVjU48rZeKi/yMBUvXC
aEYs9lJLrGmV8v9PJ/edMTEGgc37mZDDgkEIHhaMyJ5nJJINiRZGXP7S1zrdbsptq4yZy+EsWLpZdESmtj95yoetW4P8TLmfpiAH
L3qywBYFCKMxATb1uNTAChVY0hKPLbnoKr52jwE49BgPQGl40jGC8s+eAQFBBxM0viGa+uGYxNbUvFxuLWY1GxY2sKSGEjY+QgOd
xExmLDs0oe7LwaRJx81bvqmpDmQSwwYYGRkDLJkZpBkgVXnFHEYBhvcYpjAIIBWlDAwMuThMewAmExnyUERNG53WLvZOFlZgSIG7
RwFWOsMEUsACoEaEi2Owh6uLEYM7WASsCFYhUFLDQZRSzaRihkRKsg4t1DBgpGI8AJFSodU4jEY24aztk/LX/1cl5IlyFYiuYrdH
bxPBxOHBCyZhJrFLXVGY1LOn6Osx8Vk+XydnkluMEPI7SkWPHEmgTDxhfc2xqTv2ZbsteH36of3X3zhiFMn5GPkKZ4MSCwMASG1L
qg==`,
  slabHoleTail: `eNpjYGBoYGAQYIABQQYGBiMGJMDCwMBgDAb/7WF0ehoIsDig83GJb9uZzeAguSADF80CtYsJSjMi8RmRxJmgmBmJD2PzgtSCFAte
Fl4n8Y3jHEgSAGINJdo=`,
  bandTail: `eNpjYGBoYIABJgYGNgYGBiO4ADcDA4Ozv1+Ip1+of2gwg/bsfYqcNlyR2gyoYAIjmGJkZ2ATcizKTMxhwA10GBgYFPee/Nd4TfjP
i9mJNx+9PtjIwArSzcDAsOp7Z2dH8ZJIyY27X7hYf5QCiZ21fVL++v+qBLACAJX/IfU=`,
  lineLoadTail: `eNpjYGBoYGAQYIABFQYGBiMYh5GBgcEqlCvucwsz576/xnldJTUNAFjeB7g=`,
} as const;

export type V11SlabTemplateKey = keyof typeof V11_SLAB_TEMPLATES_B64;

const cache: Partial<Record<V11SlabTemplateKey, Uint8Array>> = {};

export function loadV11SlabTemplate(key: V11SlabTemplateKey): Uint8Array {
  let cached = cache[key];
  if (!cached) {
    const raw = unzlibSync(decodeBase64ToBytes(V11_SLAB_TEMPLATES_B64[key]));
    const expected = V11_SLAB_TEMPLATE_SIZES[key];
    if (raw.byteLength !== expected) {
      throw new Error(
        `v11 döşeme/boşluk/BAND/yük şablonu boyutu uyuşmuyor (${key}): beklenen ${expected}, bulunan ${raw.byteLength}.`,
      );
    }
    cached = raw;
    cache[key] = cached;
  }
  return new Uint8Array(cached);
}
