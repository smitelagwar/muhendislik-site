/**
 * Tam `R1` Malzeme Yazıcısı (`writers/r1-material-writer.ts`).
 *
 * Kanıtlı Çapa ve Alan Sözleşmesi (`.ide10 201091` & `.ide11 211280`):
 * - Dinamik çapa (`OMURGA-SANITIZE-VE-GRAMER-RAPORU.md` §2a / `K-0A.2` KANIT):
 *   `TEMEL TASARIM ZARFI\0` -> `+100` (`u32 envelopeCount = n`) -> `+104 + n * 20 + 18` (`u32 matCount`).
 * - Kayıt başlığı: `[u32 nativeId][u32 kind][u8 0][u32 slen][CP1254 ad\0][sayısal blok]`.
 * - v10 (`encoded=false`, 112 B, `14 × f64` düz LE — `ide10-r1-material.ts` & `ide-r1-r5.ts` KANIT):
 *   - `+0`: `fck / TF_CM2_TO_MPA`
 *   - `+8`: `fyk / TF_CM2_TO_MPA` (ana boyuna donatı, ör. B420C -> 420 MPa)
 *   - `+16`: `fyk / TF_CM2_TO_MPA` (etriye/enine donatı `fywk`)
 *   - `+24`: `fctk / TF_CM2_TO_MPA` (TS 500: `0.35 * sqrt(fck)`)
 *   - `+32`: `k1` (`0.85`)
 *   - `+40`: `gammaS` (`1.15`)
 *   - `+48`: `gammaC` (`1.50`)
 *   - `+56`: `Ec / TF_M2_TO_MPA`
 *   - `+64`: `poisson (ν)` (`0.20`)
 *   - `+72`: `γ (unitWeightTfM3)` (`2.50 tf/m³`)
 * - v11 (`encoded=true`, 128 B, Blowfish ECB ızgarası + 4 `u32` ayırıcı korunur — `ide-r1-r5.ts` KANIT):
 *   - `+0`: `fck` (MPa)
 *   - `+12`: `fyk` (MPa)
 *   - `+24`: `fyk` (`fywk`, MPa)
 *   - `+36`: `fctk / TF_CM2_TO_MPA`
 *   - `+44`: `k1` (`0.85`)
 *   - `+52`: `gammaS` (`1.15`)
 *   - `+60`: `gammaC` (`1.50`)
 *   - `+68`: `Ec / TF_M2_TO_MPA`
 *   - `+76`: `poisson (ν)` (`0.20`)
 *   - `+84`: `γ (unitWeightTfM3)` (`2.50 tf/m³`)
 * - Kayma modülü `G = Ec / (2 * (1 + ν))` ideCAD tarafından `Ec` ve `ν`'den deterministik hesaplanır.
 * - ADR-045 Kilidi: `C25 B420C TEST` veya `γ ≈ 2.70 tf/m³` kesinlikle engellenir.
 */

import { encodeCp1254 } from "../../ide-import/cp1254";
import type { SemanticMaterialIR } from "../semantic-ir";
import { encodeStrictCp1254NulString, type BinarySplice } from "../relocation-engine";
import { writeEncodedOrPlainF64 } from "./common-record";

export const R1_TF_CM2_TO_MPA = 0.0980665;
export const R1_TF_M2_TO_MPA = 0.00980665;

export interface ResolvedR1ConcreteParams {
  name: string;
  fckMpa: number;
  fykMpa: number;
  fctkMpa: number;
  elasticModulusMpa: number;
  poisson: number;
  shearModulusMpa: number;
  unitWeightTfM3: number;
  k1Factor: number;
  gammaS: number;
  gammaC: number;
}

function findAscii(bytes: Uint8Array, needle: string, from = 0): number {
  const target = encodeCp1254(needle);
  const limit = bytes.length - target.length;
  outer: for (let i = Math.max(0, from); i <= limit; i++) {
    for (let j = 0; j < target.length; j++) {
      if (bytes[i + j] !== target[j]) continue outer;
    }
    return i;
  }
  return -1;
}

/** TS 500 karakteristik çekme dayanımı: `fctk = 0.35 * sqrt(fck)` (MPa). */
export function computeTs500FctkMpa(fckMpa: number): number {
  return Number((0.35 * Math.sqrt(Math.max(1, fckMpa))).toFixed(6));
}

/** İzotropik kayma modülü: `G = Ec / (2 * (1 + ν))` (MPa). */
export function computeShearModulusMpa(elasticModulusMpa: number, poisson: number): number {
  return Number((elasticModulusMpa / (2 * (1 + poisson))).toFixed(6));
}

/** ADR-045 bozuk şablon malzemesi (`C25 B420C TEST` / `γ ≈ 2.70 tf/m³`) denetimi. */
export function isForbiddenCorruptedConcrete(mat: SemanticMaterialIR): boolean {
  if (mat.isCorruptedTemplate) return true;
  if (/\bC25\b.*\bTEST\b/i.test(mat.name)) return true;
  if (
    mat.kind === "concrete" &&
    mat.unitWeightTfM3 !== null &&
    Math.abs(mat.unitWeightTfM3 - 2.7) < 0.02
  ) {
    return true;
  }
  return false;
}

/**
 * Beton ve donatı çeliği (`B420C` / `B500C`) kayıtlarından R1 birincil beton parametrelerini çözer.
 */
export function resolveR1ConcreteParams(
  primaryConcrete: SemanticMaterialIR,
  primarySteel?: SemanticMaterialIR,
): ResolvedR1ConcreteParams {
  if (isForbiddenCorruptedConcrete(primaryConcrete)) {
    throw new Error(
      `R1 ADR-045 kilidi: bozuk şablon malzemesi ("${primaryConcrete.name}", γ=${primaryConcrete.unitWeightTfM3 ?? "?"} tf/m³) yazılamaz.`,
    );
  }
  const fckMpa = primaryConcrete.fckMpa ?? 25;
  const steelFyk =
    primarySteel && primarySteel.fykMpa !== null && primarySteel.fykMpa > 0
      ? primarySteel.fykMpa
      : primarySteel?.rebarGrade === "B500C"
        ? 500
        : 420;
  const fykMpa =
    primaryConcrete.fykMpa !== null && primaryConcrete.fykMpa > 0
      ? primaryConcrete.fykMpa
      : steelFyk;
  const fctkMpa = computeTs500FctkMpa(fckMpa);
  const elasticModulusMpa = primaryConcrete.elasticModulusMpa ?? 30000;
  const poisson = primaryConcrete.poisson ?? 0.2;
  const shearModulusMpa = computeShearModulusMpa(elasticModulusMpa, poisson);
  const unitWeightTfM3 = primaryConcrete.unitWeightTfM3 ?? 2.5;
  const k1Factor = primaryConcrete.k1Factor ?? 0.85;

  return {
    name: primaryConcrete.name,
    fckMpa,
    fykMpa,
    fctkMpa,
    elasticModulusMpa,
    poisson,
    shearModulusMpa,
    unitWeightTfM3,
    k1Factor,
    gammaS: 1.15,
    gammaC: 1.5,
  };
}

/**
 * Dinamik `R1` beton malzemesi yazıcısı (`mat[0]`).
 * Tüm kanıtlı beton/donatı sayısal alanlarını (`fck, fyk, fywk, fctk, k1, γs, γc, Ec, ν, γ`)
 * yerinde (`work`) yazar ve ad uzunluğu değişirse `BinarySplice` döndürür.
 */
export function patchR1PrimaryConcreteMaterial(
  work: Uint8Array,
  primaryConcrete: SemanticMaterialIR | undefined,
  encoded: boolean,
  primarySteel?: SemanticMaterialIR,
): BinarySplice[] {
  if (!primaryConcrete) return [];

  const resolved = resolveR1ConcreteParams(primaryConcrete, primarySteel);
  const rawView = new DataView(work.buffer, work.byteOffset, work.byteLength);
  const ztOffset = findAscii(work, "TEMEL TASARIM ZARFI\0");
  if (ztOffset < 0 || ztOffset + 104 > work.length) {
    throw new Error("R1 malzeme çapası bulunamadı: TEMEL TASARIM ZARFI\\0.");
  }

  const envelopeCount = rawView.getUint32(ztOffset + 100, true);
  if (envelopeCount < 1 || envelopeCount > 512) {
    throw new Error(`Geçersiz TEMEL TASARIM ZARFI giriş sayısı: ${envelopeCount}.`);
  }

  const countOffset = ztOffset + 104 + envelopeCount * 20 + 18;
  if (countOffset + 4 > work.length) {
    throw new Error(`R1 malzeme sayacı dosya sınırlarını aşıyor @${countOffset}.`);
  }
  const count = rawView.getUint32(countOffset, true);
  if (count < 1 || count > 64) {
    throw new Error(`Geçersiz R1 malzeme sayısı @zt+${countOffset - ztOffset}: ${count}.`);
  }

  // İlk malzeme kaydı (`mat[0]`: beton): [u32 nativeId][u32 kind][u8 0][u32 slen][ad\0][floats]
  const cur = countOffset + 4;
  const strFlag = work[cur + 8];
  const nameLenOffset = cur + 9;
  const oldSlen = rawView.getUint32(nameLenOffset, true);
  if (strFlag !== 0 || oldSlen < 2 || oldSlen > 128 || work[nameLenOffset + 4 + oldSlen - 1] !== 0) {
    throw new Error(`R1 mat[0] kayıt başlığı geçersiz @${cur}.`);
  }

  const floatsOffset = nameLenOffset + 4 + oldSlen;
  const requiredTail = encoded ? 128 : 112;
  if (floatsOffset + requiredTail > work.length) {
    throw new Error(`R1 mat[0] sayısal bloğu dosya sınırlarını aşıyor @${floatsOffset}.`);
  }

  if (!encoded) {
    // v10 (201091): 14 × düz LE f64 (`fck/fyk/fywk/fctk` tf/cm², `E` tf/m², `γ` tf/m³)
    writeEncodedOrPlainF64(work, rawView, floatsOffset + 0, resolved.fckMpa / R1_TF_CM2_TO_MPA, false);
    writeEncodedOrPlainF64(work, rawView, floatsOffset + 8, resolved.fykMpa / R1_TF_CM2_TO_MPA, false);
    writeEncodedOrPlainF64(work, rawView, floatsOffset + 16, resolved.fykMpa / R1_TF_CM2_TO_MPA, false);
    writeEncodedOrPlainF64(work, rawView, floatsOffset + 24, resolved.fctkMpa / R1_TF_CM2_TO_MPA, false);
    writeEncodedOrPlainF64(work, rawView, floatsOffset + 32, resolved.k1Factor, false);
    writeEncodedOrPlainF64(work, rawView, floatsOffset + 40, resolved.gammaS, false);
    writeEncodedOrPlainF64(work, rawView, floatsOffset + 48, resolved.gammaC, false);
    writeEncodedOrPlainF64(work, rawView, floatsOffset + 56, resolved.elasticModulusMpa / R1_TF_M2_TO_MPA, false);
    writeEncodedOrPlainF64(work, rawView, floatsOffset + 64, resolved.poisson, false);
    writeEncodedOrPlainF64(work, rawView, floatsOffset + 72, resolved.unitWeightTfM3, false);
  } else {
    // v11 (211280/211220): 128 B Blowfish ızgarası (`fck/fyk/fywk` MPa, `fctk` tf/cm², `E` tf/m², `γ` tf/m³)
    writeEncodedOrPlainF64(work, rawView, floatsOffset + 0, resolved.fckMpa, true);
    writeEncodedOrPlainF64(work, rawView, floatsOffset + 12, resolved.fykMpa, true);
    writeEncodedOrPlainF64(work, rawView, floatsOffset + 24, resolved.fykMpa, true);
    writeEncodedOrPlainF64(work, rawView, floatsOffset + 36, resolved.fctkMpa / R1_TF_CM2_TO_MPA, true);
    writeEncodedOrPlainF64(work, rawView, floatsOffset + 44, resolved.k1Factor, true);
    writeEncodedOrPlainF64(work, rawView, floatsOffset + 52, resolved.gammaS, true);
    writeEncodedOrPlainF64(work, rawView, floatsOffset + 60, resolved.gammaC, true);
    writeEncodedOrPlainF64(work, rawView, floatsOffset + 68, resolved.elasticModulusMpa / R1_TF_M2_TO_MPA, true);
    writeEncodedOrPlainF64(work, rawView, floatsOffset + 76, resolved.poisson, true);
    writeEncodedOrPlainF64(work, rawView, floatsOffset + 84, resolved.unitWeightTfM3, true);
  }

  const newName = encodeStrictCp1254NulString(resolved.name);
  return [
    {
      start: nameLenOffset,
      end: nameLenOffset + 4 + oldSlen,
      replacement: newName,
      label: `r1.mat[0].name:${resolved.name}`,
    },
  ];
}
