/**
 * Tam `R3` Deprem / TBDY 2018 / Zemin Yazıcısı — Katman-3 Kilidi + Faz 3 `F3-C1` & `F3-C2`
 * (`writers/r3-seismic-writer.ts`).
 *
 * Kesin Çift-Kayıt + Soğuk Açılış Kanıtlı Ofsetler (`FAZ3-PERDE-VE-SOILCLASS-GRAMER.md` §1):
 * 1. Ön-kat bloğu (`exposureClass` CP1254 çapası; `v10`: `koAnchorDist = 542` [yedek `568`],
 *    `v11`: `koAnchorDist = 535` [yedek `561, 677`]):
 *    - `koOff - 73`: `eccentricity` (`f64`, varsayılan `0.05`)
 *    - `koOff - 65`: `R_x` (`f64`, X-yönü taşıyıcı sistem davranış katsayısı)
 *    - `koOff - 49`: `R_y` (`f64`, Y-yönü taşıyıcı sistem davranış katsayısı)
 *    - `koOff - 41`: `rSelectedRatio` (`f64`, `R` seçim oranı)
 *    - `koOff - 8`: `liveLoadParticipationN` (`f64`, HYK `n`)
 *    - `koOff + 0`: `ko` (`f64`, yatak katsayısı, `tf/m³`)
 *    - `koOff + 8`: `qt` (`f64`, zemin taşıma gücü, `tf/m²`)
 *    - `koOff + 34`: `importanceI` (`f64`, BKS -> Tablo 3.1 `I`: BKS=1→1.5, BKS=2→1.2, BKS=3→1.0)
 *    - `v11: koOff + 296` / `v10: koOff + 407`: `diaphragmMode` (`u8`: `0=Tam/rigid`, `1=Yarı/semiRigid`)
 *    - `v11: koOff + 317` / `v10: koOff + 424`: `BKS` (`u32`: `1 | 2 | 3`)
 *    - `v11: koOff + 334` / `v10: koOff + 441`: `D_x` (`f64`)
 *    - `v11: koOff + 342` / `v10: koOff + 449`: `D_y` (`f64`)
 *    - `exposureClass` (`"XO".."XA3"`, ör. `"XC2"`)
 * 2. Kuyruk spektrum bloğu (`[u32 5]["RSF1\0" | "DSF1\0"]`, `specEnd = specTagOff + 9`):
 *    - `specEnd - 9`: `spectrumId` (`"RSF1"` veya `"DSF1"`, sabit 9 B)
 *    - `specEnd + 24`: `soilClass` (`u32`: `ZA=1, ZB=2, ZC=3, ZD=4, ZE=5, ZF=6` — v10 & v11 ortak!)
 *    - 3 spektrum satırı (`stride = 80 B` v11 | `72 B` v10; Satır 0 = DD-2, Satır 1 = DD-2 kopya, Satır 2 = DD-3):
 *      - `rowBase = specEnd + 44 + rowIdx * stride`
 *      - `+0 SS`, `+8 S1`, `+24 SDS`, `+32 SD1`, `+40 FS`, `+48 F1` (`f64`)
 * 3. Kuyruk `G1` konum bloğu (`[u32 3]["G1\0"]`, `firstFloorOffset` sonrası, hem v10 hem v11'de DÜZ LE f64!):
 *    - `g1Off + 7`: `latitude` (verilmediyse omurganın İstanbul `41.062163` sızıntısını temizlemek için `0.0`)
 *    - `g1Off + 15`: `longitude` (verilmediyse omurganın İstanbul `28.974016` sızıntısını temizlemek için `0.0`)
 */

import { decodeCp1254, encodeCp1254 } from "../../ide-import/cp1254";
import { createIdeDataView } from "../../ide-import/numeric-codec";
import { computeSiteCoefficients, type TbdySoilClass } from "../../tbdy-wizard";
import type { SemanticProjectSeismicIR } from "../semantic-ir";
import { encodeStrictCp1254NulString, type BinarySplice } from "../relocation-engine";
import { writeEncodedOrPlainF64 } from "./common-record";

export const R3_VALID_EXPOSURE_CLASSES: ReadonlySet<string> = new Set([
  "XO", "X0",
  "XC1", "XC2", "XC3", "XC4",
  "XS1", "XS2", "XS3",
  "XD1", "XD2", "XD3",
  "XF1", "XF2", "XF3", "XF4",
  "XA1", "XA2", "XA3",
]);

export const R3_VALID_SPECTRUM_IDS: ReadonlySet<string> = new Set(["DSF1", "RSF1"]);

/** TBDY 2018 yerel zemin sınıfı -> ideCAD `specEnd + 24 (u32)` kesin enum eşlemesi. */
export const R3_SOIL_CLASS_TO_ENUM: Readonly<Record<TbdySoilClass, number>> = {
  ZA: 1,
  ZB: 2,
  ZC: 3,
  ZD: 4,
  ZE: 5,
  ZF: 6,
};

/** Omurgadaki varsayılan İstanbul / şablon R3 değerleri (sızıntı kontrol sabiti). */
export const R3_BACKBONE_TEMPLATE_DEFAULTS = {
  latitude: 41.062163,
  longitude: 28.974016,
  ss: 0.824,
  s1: 0.239,
  sds: 0.6592,
  sd1: 0.1912,
  koTfM3: 2500,
  qtTfM2: 42,
  exposureClass: "XO",
} as const;

export interface ResolvedR3Params {
  exposureClass: string | null;
  koTfM3: number | null;
  qtTfM2: number | null;
  rEntered: number | null;
  rCoefficientX: number | null;
  rCoefficientY: number | null;
  rSelectedRatio: number | null;
  dCoefficientX: number | null;
  dCoefficientY: number | null;
  bks: 1 | 2 | 3 | null;
  diaphragmMode: "rigid" | "semiRigid" | null;
  accidentalEccentricityRatio: number | null;
  soilClass: TbdySoilClass | null;
  liveLoadParticipationN: number | null;
  importanceI: number | null;
  spectrumId: "DSF1" | "RSF1" | null;
  ss: number | null;
  s1: number | null;
  sds: number | null;
  sd1: number | null;
  fs: number | null;
  f1: number | null;
  latitude: number;
  longitude: number;
}

function findBytes(bytes: Uint8Array, target: Uint8Array, from = 0): number {
  const limit = bytes.length - target.length;
  outer: for (let i = Math.max(0, from); i <= limit; i++) {
    for (let j = 0; j < target.length; j++) {
      if (bytes[i + j] !== target[j]) continue outer;
    }
    return i;
  }
  return -1;
}

/** TBDY 2018 Tablo 3.1: BKS (1|2|3) -> Bina Önem Katsayısı I. */
export function resolveImportanceIFromBks(bks: 1 | 2 | 3 | null): number | null {
  if (bks === 1) return 1.5;
  if (bks === 2) return 1.2;
  if (bks === 3) return 1.0;
  return null;
}

/**
 * `SemanticProjectSeismicIR` ve (varsa) ortak kat HYK değerinden yazılacak R3 değerlerini çözer.
 * - `soilClass`, `ss`, `s1` mevcutsa TBDY 2018 Tablo 2.1/2.2 ile `FS, F1` ve eksikse `SDS, SD1` hesaplar.
 * - `importanceI` verilmemiş ama `bks` varsa Tablo 3.1'den çözer.
 * - `rCoefficientY` verilmemiş ama `rEntered` (`R_x`) verilmişse `R_y = R_x` olarak eşitler.
 * - `latitude`/`longitude` verilmemişse omurganın İstanbul koordinatını (`41.062163, 28.974016`)
 *   temizlemek üzere `(0, 0)` döndürür.
 */
export function resolveR3Params(
  seismic: SemanticProjectSeismicIR,
  sharedFloorHykN: number | null = null,
): ResolvedR3Params {
  let sds = seismic.sds;
  let sd1 = seismic.sd1;
  let fs: number | null = null;
  let f1: number | null = null;

  if (seismic.ss !== null && seismic.s1 !== null && seismic.soilClass !== null) {
    const site = computeSiteCoefficients(seismic.soilClass, seismic.ss, seismic.s1);
    fs = site.fs;
    f1 = site.f1;
    if (sds === null) sds = site.sds;
    if (sd1 === null) sd1 = site.sd1;
  } else if (
    seismic.ss !== null && seismic.ss > 0 && sds !== null &&
    seismic.s1 !== null && seismic.s1 > 0 && sd1 !== null
  ) {
    fs = Number((sds / seismic.ss).toFixed(4));
    f1 = Number((sd1 / seismic.s1).toFixed(4));
  }

  const importanceI = seismic.importanceI ?? resolveImportanceIFromBks(seismic.bks);
  const liveLoadParticipationN = seismic.liveLoadParticipationN ?? sharedFloorHykN;
  const spectrumId =
    seismic.spectrumId && R3_VALID_SPECTRUM_IDS.has(seismic.spectrumId)
      ? (seismic.spectrumId as "DSF1" | "RSF1")
      : null;

  const rCoefficientX = seismic.rEntered;
  const rCoefficientY = seismic.rCoefficientY ?? seismic.rEntered;

  return {
    exposureClass:
      seismic.exposureClass && R3_VALID_EXPOSURE_CLASSES.has(seismic.exposureClass)
        ? seismic.exposureClass
        : null,
    koTfM3: seismic.koTfM3,
    qtTfM2: seismic.qtTfM2,
    rEntered: rCoefficientX,
    rCoefficientX,
    rCoefficientY,
    rSelectedRatio: seismic.rSelectedRatio,
    dCoefficientX: seismic.dCoefficientX,
    dCoefficientY: seismic.dCoefficientY,
    bks: seismic.bks,
    diaphragmMode: seismic.diaphragmMode,
    accidentalEccentricityRatio: seismic.accidentalEccentricityRatio,
    soilClass: seismic.soilClass,
    liveLoadParticipationN,
    importanceI,
    spectrumId,
    ss: seismic.ss,
    s1: seismic.s1,
    sds,
    sd1,
    fs,
    f1,
    latitude: seismic.latitude !== null && Number.isFinite(seismic.latitude) ? seismic.latitude : 0,
    longitude: seismic.longitude !== null && Number.isFinite(seismic.longitude) ? seismic.longitude : 0,
  };
}

/**
 * `R3` ön-kat (`ecc, R_x, R_y, rRatio, n, ko, qt, I, diaphragm, BKS, D_x, D_y, exposure`) ve
 * kuyruk (`RSF1/DSF1` `soilClass` + 3 spektrum satırı `SS/S1/SDS/SD1/FS/F1` + `G1` `lat/lon`) yazıcısı.
 *
 * v10 (`encoded=false`) için birincil `koAnchorDist = 542` (yedek `568`),
 * v11 (`encoded=true`) için birincil `koAnchorDist = 535` (yedek `561, 677`) kullanır.
 */
export function patchR3PreFloorAndSpectrum(
  work: Uint8Array,
  firstFloorOffset: number,
  seismic: SemanticProjectSeismicIR,
  encoded: boolean,
  sharedFloorHykN: number | null = null,
  rigidFloors?: { rigidFloorOrdinalX: number; rigidFloorOrdinalY: number },
): BinarySplice[] {
  const resolved = resolveR3Params(seismic, sharedFloorHykN);
  const buf = new ArrayBuffer(work.byteLength);
  new Uint8Array(buf).set(work);
  const encView = createIdeDataView(buf);
  const rawView = new DataView(work.buffer, work.byteOffset, work.byteLength);
  const splices: BinarySplice[] = [];

  // 1. Ön-kat R3 çapası (`XO/XC2` dizesi)
  const koDistances = encoded ? [535, 561, 677] : [542, 568];
  const preLimit = Math.min(work.length - 8, firstFloorOffset);
  let r3PreFound = false;
  for (let at = 88; at + 8 < preLimit; at++) {
    const slen = rawView.getUint32(at, true);
    if (slen < 3 || slen > 4 || at + 4 + slen > preLimit || work[at + 3 + slen] !== 0) continue;
    const text = decodeCp1254(work.subarray(at + 4, at + 3 + slen));
    if (!R3_VALID_EXPOSURE_CLASSES.has(text)) continue;

    for (const dist of koDistances) {
      const koOff = at + 4 - dist;
      if (koOff < 80) continue;
      const curKo = encView.getFloat64(koOff, true);
      const curN = encView.getFloat64(koOff - 8, true);
      const curQt = encView.getFloat64(koOff + 8, true);
      const curImp = encView.getFloat64(koOff + 34, true);
      if (
        Number.isFinite(curKo) && curKo >= 100 && curKo <= 500_000 &&
        Number.isFinite(curN) && curN >= 0.1 && curN <= 1.0 &&
        Number.isFinite(curQt) && curQt >= 1 && curQt <= 1_000 &&
        Number.isFinite(curImp) && curImp >= 0.5 && curImp <= 2.5
      ) {
        if (resolved.accidentalEccentricityRatio !== null && Number.isFinite(resolved.accidentalEccentricityRatio)) {
          writeEncodedOrPlainF64(work, rawView, koOff - 73, resolved.accidentalEccentricityRatio, encoded);
        }
        if (resolved.rCoefficientX !== null && Number.isFinite(resolved.rCoefficientX)) {
          writeEncodedOrPlainF64(work, rawView, koOff - 65, resolved.rCoefficientX, encoded);
        }
        if (resolved.rCoefficientY !== null && Number.isFinite(resolved.rCoefficientY)) {
          writeEncodedOrPlainF64(work, rawView, koOff - 49, resolved.rCoefficientY, encoded);
        }
        if (resolved.rSelectedRatio !== null && Number.isFinite(resolved.rSelectedRatio)) {
          writeEncodedOrPlainF64(work, rawView, koOff - 41, resolved.rSelectedRatio, encoded);
        }
        if (resolved.liveLoadParticipationN !== null && Number.isFinite(resolved.liveLoadParticipationN)) {
          writeEncodedOrPlainF64(work, rawView, koOff - 8, resolved.liveLoadParticipationN, encoded);
        }
        if (resolved.koTfM3 !== null && Number.isFinite(resolved.koTfM3)) {
          writeEncodedOrPlainF64(work, rawView, koOff, resolved.koTfM3, encoded);
        }
        if (resolved.qtTfM2 !== null && Number.isFinite(resolved.qtTfM2)) {
          writeEncodedOrPlainF64(work, rawView, koOff + 8, resolved.qtTfM2, encoded);
        }
        if (resolved.importanceI !== null && Number.isFinite(resolved.importanceI)) {
          writeEncodedOrPlainF64(work, rawView, koOff + 34, resolved.importanceI, encoded);
        }

        // Faz 9 (`faz9-grammar.json` A1_kayitKatVarsayim2): Rijit bodrum katı ordinalleri (2 × i32 LE)
        // v11: koOff + 156 (X), koOff + 160 (Y) | v10: koOff + 151 (X), koOff + 155 (Y)
        const rigidXOff = koOff + (encoded ? 156 : 151);
        const rigidYOff = koOff + (encoded ? 160 : 155);
        if (rigidYOff + 4 <= preLimit) {
          const rx = rigidFloors ? rigidFloors.rigidFloorOrdinalX : -1;
          const ry = rigidFloors ? rigidFloors.rigidFloorOrdinalY : -1;
          rawView.setInt32(rigidXOff, rx, true);
          rawView.setInt32(rigidYOff, ry, true);
        }

        // F3-C2: Diyafram, BKS, D_x, D_y (v11 vs v10 kesin kanıtlı ofsetler)
        const diaphragmOff = koOff + (encoded ? 296 : 407);
        const bksOff = koOff + (encoded ? 317 : 424);
        const dxOff = koOff + (encoded ? 334 : 441);
        const dyOff = koOff + (encoded ? 342 : 449);

        if (resolved.diaphragmMode !== null && diaphragmOff < preLimit) {
          work[diaphragmOff] = resolved.diaphragmMode === "semiRigid" ? 1 : 0;
        }
        if (resolved.bks !== null && bksOff + 4 <= preLimit) {
          rawView.setUint32(bksOff, resolved.bks, true);
        }
        if (resolved.dCoefficientX !== null && Number.isFinite(resolved.dCoefficientX) && dxOff + 8 <= preLimit) {
          writeEncodedOrPlainF64(work, rawView, dxOff, resolved.dCoefficientX, encoded);
        }
        if (resolved.dCoefficientY !== null && Number.isFinite(resolved.dCoefficientY) && dyOff + 8 <= preLimit) {
          writeEncodedOrPlainF64(work, rawView, dyOff, resolved.dCoefficientY, encoded);
        }

        if (resolved.exposureClass !== null) {
          const newExp = encodeStrictCp1254NulString(resolved.exposureClass);
          splices.push({
            start: at,
            end: at + 4 + slen,
            replacement: newExp,
            label: `r3.exposureClass:${resolved.exposureClass}`,
          });
        }
        r3PreFound = true;
        break;
      }
    }
    if (r3PreFound) break;
  }

  if (!r3PreFound) {
    throw new Error("R3 ön-kat deprem/zemin çapası (exposureClass/ko) omurgada bulunamadı.");
  }

  // 2. Kuyruk spektrum (`[u32 5]["RSF1\0" | "DSF1\0"]`) — F3-C1 soilClass + 3 spektrum satırı
  const rsfNeedle = new Uint8Array([5, 0, 0, 0, ...encodeCp1254("RSF1\0")]);
  const dsfNeedle = new Uint8Array([5, 0, 0, 0, ...encodeCp1254("DSF1\0")]);
  let specTagOff = findBytes(work, rsfNeedle, firstFloorOffset);
  if (specTagOff < 0) specTagOff = findBytes(work, dsfNeedle, firstFloorOffset);
  if (specTagOff >= 0) {
    const specEnd = specTagOff + 9;
    const stride = encoded ? 80 : 72;

    if (resolved.spectrumId !== null) {
      work.set(encodeCp1254(`${resolved.spectrumId}\0`), specTagOff + 4);
    }

    // F3-C1: soilClass enum (ZA=1..ZF=6) -> specEnd + 24 (u32, v10 & v11 ortak)
    if (resolved.soilClass !== null && specEnd + 28 <= work.length) {
      rawView.setUint32(specEnd + 24, R3_SOIL_CLASS_TO_ENUM[resolved.soilClass], true);
    }

    // Satır 0 (DD-2 birincil) & Satır 1 (DD-2 tasarım kopyası)
    for (let rowIdx = 0; rowIdx < 2; rowIdx++) {
      const rowBase = specEnd + 44 + rowIdx * stride;
      if (rowBase + 56 > work.length) break;
      if (resolved.ss !== null && Number.isFinite(resolved.ss)) {
        writeEncodedOrPlainF64(work, rawView, rowBase + 0, resolved.ss, encoded);
      }
      if (resolved.s1 !== null && Number.isFinite(resolved.s1)) {
        writeEncodedOrPlainF64(work, rawView, rowBase + 8, resolved.s1, encoded);
      }
      if (resolved.sds !== null && Number.isFinite(resolved.sds)) {
        writeEncodedOrPlainF64(work, rawView, rowBase + 24, resolved.sds, encoded);
      }
      if (resolved.sd1 !== null && Number.isFinite(resolved.sd1)) {
        writeEncodedOrPlainF64(work, rawView, rowBase + 32, resolved.sd1, encoded);
      }
      if (resolved.fs !== null && Number.isFinite(resolved.fs)) {
        writeEncodedOrPlainF64(work, rawView, rowBase + 40, resolved.fs, encoded);
      }
      if (resolved.f1 !== null && Number.isFinite(resolved.f1)) {
        writeEncodedOrPlainF64(work, rawView, rowBase + 48, resolved.f1, encoded);
      }
    }

    // Satır 2 (DD-3): Mevcut DD-3 (SS, S1) değerleri üzerinden soilClass'a uygun FS, F1, SDS, SD1 güncelle
    const row2Base = specEnd + 44 + 2 * stride;
    if (resolved.soilClass !== null && row2Base + 56 <= work.length) {
      const ssDd3 = encView.getFloat64(row2Base + 0, true);
      const s1Dd3 = encView.getFloat64(row2Base + 8, true);
      if (Number.isFinite(ssDd3) && ssDd3 >= 0 && ssDd3 <= 20 && Number.isFinite(s1Dd3) && s1Dd3 >= 0 && s1Dd3 <= 20) {
        const dd3Site = computeSiteCoefficients(resolved.soilClass, ssDd3, s1Dd3);
        writeEncodedOrPlainF64(work, rawView, row2Base + 24, dd3Site.sds, encoded);
        writeEncodedOrPlainF64(work, rawView, row2Base + 32, dd3Site.sd1, encoded);
        writeEncodedOrPlainF64(work, rawView, row2Base + 40, dd3Site.fs, encoded);
        writeEncodedOrPlainF64(work, rawView, row2Base + 48, dd3Site.f1, encoded);
      }
    }
  }

  // 3. Kuyruk G1 enlem/boylam (`[u32 3]["G1\0"]` — hem v10 hem v11'de DÜZ LE f64, İstanbul sızıntısı sıfırlanır!)
  const g1Needle = new Uint8Array([3, 0, 0, 0, 0x47, 0x31, 0x00]);
  const g1Off = findBytes(work, g1Needle, firstFloorOffset);
  if (g1Off >= 0 && g1Off + 23 <= work.length) {
    rawView.setFloat64(g1Off + 7, resolved.latitude, true);
    rawView.setFloat64(g1Off + 15, resolved.longitude, true);
  }

  return splices;
}
