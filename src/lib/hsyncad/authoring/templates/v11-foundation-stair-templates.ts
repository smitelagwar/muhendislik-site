/**
 * Gömülü 0-PII / 0-F9 Gerçek ideCAD v11 (`211280`, Blowfish ECB) Faz 5 Şablonları:
 * - Radye Döşeme Kenarı (`raftEdge45Tail`, `prim=45, layer=1`, `1250 B` `afterColor`)
 * - Radye Temel (`raft7Tail`, `prim=7, layer=66, p+246=2`, `2838 B` `afterColor`)
 * - Sürekli Temel (`continuousFooting12Tail`, `prim=12, layer=1`, `1250 B` `afterColor`)
 * - Tekil Temel (`padFooting28Tail`, `prim=28, layer=66, >=211001`, `566 B` `afterColor`)
 * - Temel Bağ Kirişi (`tieBeam15Tail`, `prim=15, layer=103`, `1929 B` `afterColor`)
 * - Tip-40 Merdiven (`stair40Tail`, `prim=40, layer=1`, `6798 B` `afterColor` -> `M01` tam kayıt `6919 B`)
 * - Merdiven Hesap Aksı (`stairAxis472`, `472 B` aks kaydı, `cid=2298 @+431`)
 *
 * Kaynaklar:
 * - Canlı ideCAD Statik 11.28'de 0 hata + UI readback + 3B Katı Model ile soğuk açılışı
 *   kanıtlanmış `synth_v11_raft_hole_stair.ide11` (`SHA-256: 6280d2fde86c...`),
 *   `synth_v11_pad_cont_tie.ide11` (`SHA-256: 992cbe9e9ba8...`) ve
 *   `target4_stair_2323_support_axis/B_axis_edit.ide11trial` (472 B aks kaydı).
 * - 0 PII, 0 `C25 TEST`, 0 dolu F9 analiz akışı, 0 dangling donör nativeId.
 */

import { unzlibSync } from "three/addons/libs/fflate.module.js";
import { decodeBase64ToBytes } from "../backbone-loader";

export const V11_FOUNDATION_STAIR_TEMPLATE_SIZES = {
  raftEdge45Tail: 1250,
  raft7Tail: 2838,
  continuousFooting12Tail: 1250,
  padFooting28Tail: 566,
  tieBeam15Tail: 1929,
  stair40Tail: 6798,
  stairAxis472: 472,
} as const;

/** `v11.raftEdge45Tail` (`afterColor` başlangıcına göre) ofsetleri (`prim=45`). */
export const V11_RAFT_EDGE_45_OFFSETS = {
  /** Kenarın kendi `nativeId` kopyası (`ff*8@888/+950 + 13`). */
  selfNativeIdOffsets: [901, 963] as const,
  /** 3 adet boş 15 B stored-block alt-akış sürüm magic ofsetleri. */
  substreamMagicOffsets: [1080, 1139, 1198] as const,
} as const;

/** `v11.raft7Tail` (`afterColor = nameEnd + 4` başlangıcına göre) kanıtlı ofsetler (`prim=7, p+246=2`). */
export const V11_RAFT_7_OFFSETS = {
  /** `u32 slabKind`: `1 = Döşeme`, `2 = Radye Temel` (`relNameEnd +246`). */
  slabKind: 242,
  /** `u32 slabType`: `0 = Plak radye` (`relNameEnd +250`). */
  slabType: 246,
  /** `f64_bf areaM2` (`relNameEnd +258`). */
  areaM2: 254,
  /** `u32 sig43 = 43` (`relNameEnd +466`). */
  sig43: 462,
  /** `u32 tag36 = 36` (`relNameEnd +470`). */
  tag36: 466,
  /** `f64_bf deadTfM2` (`G_toplam`, `relNameEnd +501`). */
  deadTfM2: 497,
  /** `f64_bf finishTfM2` (`G_kaplama`, `relNameEnd +509`). */
  finishTfM2: 505,
  /** `f64_bf liveTfM2` (`Q`, `relNameEnd +517`). */
  liveTfM2: 513,
  /** `u8 customGFlag` (`relNameEnd +525`). */
  customGFlag: 521,
  /** `u8 customQFlag` (`relNameEnd +526`). */
  customQFlag: 522,
  /** `i32 gComboIdx` (`relNameEnd +527`). */
  gComboIdx: 523,
  /** `i32 qComboIdx` (`relNameEnd +531`). */
  qComboIdx: 527,
  /** `f64_bf feMeshWidthM` (`relNameEnd +647`). */
  feMeshWidthM: 643,
  /** `f64_bf liveLoadFactor` (`relNameEnd +659`). */
  liveLoadFactor: 655,
  /** Radye Hesap Aksı 1 (`axisType = 4`, `relNameEnd +748`). */
  axis1Start: 744,
  /** Radye Hesap Aksı 2 (`axisType = 4`, `relNameEnd +1359`). */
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
  /** `f64_bf koMultiplier` (`cid=1771`, `relNameEnd +2552`). */
  koMultiplier: 2548,
  /** Sehim sınırları (`360 / 240`, `relNameEnd +2731 / +2739`). */
  ln360: 2727,
  ln240: 2735,
} as const;

/** `v11.continuousFooting12Tail` (`afterColor` başlangıcına göre) kanıtlı ofsetler (`prim=12`). */
export const V11_CONT_FOOTING_12_OFFSETS = {
  /** 6× `f64_bf` ampatman / H1 / H2 (`relNameEnd +41..+81`). */
  cantileversAndSteps6x: [37, 45, 53, 61, 69, 77] as const,
  /** `f64_bf heightM` (`cid=10110`, `relNameEnd +89`). */
  heightM: 85,
  /** `f64_bf bentAngleDeg` (`cid=10470`, `relNameEnd +97`). */
  bentAngleDeg: 93,
  /** `f64_bf stemWidthM` (`relNameEnd +193`). */
  stemWidthM: 189,
  /** 3 adet boş 15 B stored-block alt-akış sürüm magic ofsetleri. */
  substreamMagicOffsets: [1080, 1139, 1198] as const,
} as const;

/** `v11.padFooting28Tail` (`afterColor` başlangıcına göre) kanıtlı ofsetler (`prim=28, >=211001`). */
export const V11_PAD_FOOTING_28_OFFSETS = {
  /** RAW PLAIN `f64 cantileverX` (`relNameEnd +33`). */
  cantileverXPlain: 29,
  /** RAW PLAIN `f64 cantileverY` (`relNameEnd +41`). */
  cantileverYPlain: 37,
  /** RAW PLAIN `f64 Lx` (`cid=10030`, `relNameEnd +49`). */
  lxPlain: 45,
  /** RAW PLAIN `f64 Ly` (`cid=10020`, `relNameEnd +57`). */
  lyPlain: 53,
  /** RAW PLAIN `f64 × 8 pedestalTop4Pts` (`relNameEnd +78`). */
  pedestalTop4PtsPlain: 74,
  /** RAW PLAIN `f64 × 8 colCornersAndCenter` (`relNameEnd +142`). */
  colCornersAndCenterPlain: 138,
  /** `f64_bf frameOffsetM` (`relNameEnd +422`). */
  frameOffsetM: 418,
  /** `f64_bf edgeHeightM` (`cid=10070`, `relNameEnd +430`). */
  edgeHeightM: 426,
  /** `f64_bf colFaceHeightM` (`cid=10060`, `relNameEnd +438`). */
  colFaceHeightM: 434,
} as const;

/** `v11.tieBeam15Tail` (`afterColor` başlangıcına göre) kanıtlı ofsetler (`prim=15`). */
export const V11_TIE_BEAM_15_OFFSETS = {
  /** `f64_bf heightM` (`cid=10170`, `relNameEnd +266`). */
  heightM: 262,
  /** 3 adet boş 15 B stored-block alt-akış sürüm magic ofsetleri. */
  substreamMagicOffsets: [829, 888, 947] as const,
  /** `f64_bf ln360 / ln240` (`relNameEnd +1676 / +1684`). */
  ln360: 1672,
  ln240: 1680,
} as const;

/** `v11.stair40Tail` (`afterColor = start + 121` başlangıcına göre, 0 aks durumu) kanıtlı ofsetler (`prim=40`). */
export const V11_STAIR_40_OFFSETS = {
  /** `f64_bf thicknessM` (`THICK`, `start + 765` / `nameEnd + 648`). */
  thicknessM: 644,
  /** 12 kenar mesnetleme uzaklığı (`0.25 m`) ofsetleri (`start + 2642..3371`). */
  edgeSupportDistOffsets: [
    2521, 2587, 2653, 2719, 2785, 2851,
    2917, 2983, 3049, 3116, 3183, 3250,
  ] as const,
  /** Mesnet modu `u32` ofset farkı (`distOff - 8`: `0 = Yapı ile birlikte`, `1 = Yapıdan bağımsız`). */
  edgeSupportModeDelta: -8,
  /** Mesnet bağlantı bayrakları `u32` ofset farkı (`distOff - 4`). */
  edgeSupportFlagsDelta: -4,
  /** 3 alan (`KOL1 / SAHANLIK / KOL2`) FE ağ genişliği [m] (`start + 5036, 5373, 5699`). */
  areaFeMeshOffsets: [4915, 5252, 5578] as const,
  /** Alan hareketli yükü [kgf/m²] (`start + 5136`). */
  areaLiveLoadKgfM2: 5015,
  /** `u32 axisCount` (`start + 5911`; ardından `count × 472 B` aks dizisi eklenir). */
  axisCount: 5790,
  /** `axisCount + 4` sonrası sabit kuyruk başlangıcına göre `rotationDeg` ofseti (`5859 - 5794 = 65`). */
  rotationDegFromPostAxes: 65,
  /** `axisCount + 4` sonrası sabit kuyruk başlangıcına göre boş zlib alt-akış sürüm magic ofseti (`6746 - 5794 = 952`). */
  substreamMagicFromPostAxes: 952,
  /** `axisCount + 4` sonrası sabit kuyruk başlangıcına göre `cid=2323` ofseti (`6797 - 5794 = 1003`, yani `recordEnd - 1`). */
  smartConnect2323FromPostAxes: 1003,
} as const;

/** `v11.stairAxis472` (`472 B` merdiven hesap aksı bloğu) içi ofsetler. */
export const V11_STAIR_AXIS_472_OFFSETS = {
  /** `u32 serial` (benzersiz aks numarası). */
  serial: 0,
  /** RAW PLAIN `f64 × 4` (`x0, y0, x1, y1` aks uç noktaları). */
  endpointsPlain: 12,
  /** `u8 cid=2298` (`Sadece kendi alanı için`: `0 | 1`). */
  ownAreaOnly2298: 431,
} as const;

const V11_FOUNDATION_STAIR_TEMPLATES_B64 = {
  raftEdge45Tail: `eNpjYGBoYGBQYIABLQYGBiMYx4WBgcGJgYFh285sBgfJBRmnb7/Z8F/K+xiM72C/vT27Pr0ExkencamHmf+OkQEZMPIz4AcgecW9
J/81XhP+44jkLhjNwMzAwBARgUs7IwMRAK/5UAC15v////9fCX9WUd2wVg3dGFxBAtIzFOTIpRmR/A4Lc/Tgo7cYNf2Ebhc2NowO
vZLgmuDnHQqjYeKsDAzgtAMCDEyoCRScRsESuACKbhZSdTNwMzAwOPv7hXj6hfqHBsPDCtlfIAP+bRGujMkQ2Qf3N8xUdpBiRsYA
S2ZwdgQ5oGIOIwvDb4idLBA3bDZAtRWse2C0AgAyVU90`,
  raft7Tail: `eNpjYGBoYGBQYIABcQYGBiMGBgZmBgaGV8KfVVQ3rFXbtjObwUFyQQY6zcBgr87AwAhVzQjFMF0wmghjYFrpYQwjE9SnIFWisQ2x
tmusl4P8AVOBi82ABSjuPfmv8ZrwH3RaD03dBEYwxcjOwCbkWJSZmMOAG0hRoFebgYFBBepzCMHQGxQjq+KwaV8oAwODLgMDw0vR
gy3xq1/oSG7c/cLF+qOU9ux9ipw2XJGMjP+hAKZjRkVHRu3kxvMwT8H4MHl0dejq0fWVMjAwlEIDHmTP3////4PY2l1v56/d8EsC
OboYGZHikBHuvw/22P2NKT7h5/96EAaxQTHOgmIOuj6mA7NmggCrA0QNkwNEXBmN/2A/PnlcKRMX/R8JkKoXRjNisZdaYkmPzRVi
J7/xYSAAGJE9z0gkGxItjKT6F2EIPN1E7mVO/yQgVObtIrlOVp2dFTl40Z2KLQoQRmMCbOpxqWFBS6pu4rElF12374FEsOCBfxAa
npQgtBCUL+KAzsemfrglsXzx1UuvzLi0aJAnMdEyln/8UU96m3INrCJrNDcMVBLDGTyMjAGWzAzSwIJPgIGBoWIOowDDewxTGASw
FIG4AhsDHDixSS4kN/o2MFAbkN2DEjUpYAEOBgYGF8dgD1cXIwZ3sAgjcm1JSQ3HyEBdk3BnKWKyDi3UMGCkYjwArhBWjcNoZBPO
2j4pf/1/VUKeKFeB6Cp2e/Q2EUwcHihgEmYSu9QVhUk9e4q+HhOf5fN1cia5xQghv2NNeIzQTDxhfc2xqTv2ZbsteH36of3X3zhi
FMn5GPGKs0GJhQEAYTomEg==`,
  continuousFooting12Tail: `eNpjYGBoYGBQYICAH/wCDAwMRlAegzMDA4MTAwOD9ux9ipw2XJHE0p3f2fInc//0me+sJKHyJGUzd37rk9qzMetmVHRk1E5uPK/G
gAomMIIpRnYGNiHHoszEHAbcQHLj7hcu1h+lHBkYGHqDYmRVHDbtk1l2pevzFrc6BmYGBoaICAZKzFe4uanBsiRtCsj8bTuzGRwk
F2TAzWdgZAWpgVpjr87A8Er4s4rqhrXoNsK1otP/////PxTkyKUZkfwODnM0/kCIUdNP6HZhY8Po0CsJrgl+3qEwGiYOSkP/oYCB
CcpBcjcyHxOg6GYhVTcDNyhf+/uFePqF+ocGw3WBMN/rtV/UUzs0QAb82yJcGZMhsg/ub5ip7CDFjIwBlswM/AwMYAdUzGFkYfgN
sZMF4obNBqi2gnUPjFYApCxSUA==`,
  padFooting28Tail: `eNpjYGBoYGBQYIABOQYGBiMYx8QYBB7b//sPAvftZ80EgZ/26Wkg8M0epo4RBCDMC/shtLADlG+PnS/ogKpe0AFi+Mn9YDuN4Xz7
s2dAQAguD+MzoAAhBzVUAYYJEBcxsjOwCTkWZSbmMOAGkht3v3Cx/igFchwl5ijc3NRgWZI2xR5JDOLulfbofAj9Eup/Uaj/XtrD
+M4MDAwg/GJ24s1Hrw82bjWo+JT6VD1lRkVHRu3kxvP26gwMr4Q/q6huWAt28rad2QwOkgsycNEgNcwgjyCpZcDCRwHcIEf4+4V4
+oX6hwYzwNQDAP+KfyY=`,
  tieBeam15Tail: `eNpjYGBoaGBQYAABR6Yf/MIMDAxGDAwMzAwMDK+EP6uoblirtm1nNoOD5IIMdJqBgZEBgpkZEGyYLhg9yIxhQNcHUiVuHSw+0Xri
S1cGBgZbBgaGFYkIE7CZgts0bKZjAdwMDAzO/n4hnn6h/qHBGHzJjbtfuFh/lHJG0zYBYhwjOwObkGNRZmIOA27gAHW79ux9ipw2
XJEvZifefPT6YCO6OpCa/1AAFwQFYUQEAyX2K9zc1GBZkjYF5A5YaBza+NqMP1RbFGQr1Aq+12u/qKd2aICs/7dFuDImQ2SfU3bw
l49zpsk23Djl+qhGQGxGRUdG7eTG8wRDm1Ia2f3IYYKujh0UCIyMAZbMDPwMDAwsDAwMFXMYWRh+Q0KQBRyoDJsNUEMEbNrAaCU2
AECK8QUOOfoGkxy5NCOS32GZBj3R0FuMkBvxxVvolQTXBD/vUBhNjD3Y3IMO4GrBqQ656GREGIxeioIS8oT1Ncem7tiX7bbg9emH
9l9/MzB8Zzz1RrjD5BStaEZMH+Ksc7AwIJkNHh4kMRhhIcGAYAIA3zRFtQ==`,
  stair40Tail: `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
IVYCdqB/AaH81Ws=`,
  stairAxis472: `eNozZ4AARgYGhju7Zi+3evLYHirUAOObGIMAswNIjRFUkkF6kvmRl8cq+kCCZ22flL/+vyoBm9i2ndkMDpILMkBiMDaxYswMDAws
DAwMqSFzT+nVcQXE/E9iPm7Y33Yo5lFwvUDIlttaCubK9zRX18cdEfXl36+15VFe0nOfhT+WfO9SOZrxfh86zXAXzYcwvjHUh+Y1
5nJ8P/+UPLbj/ZBgdz8+K3lN8jmLmwrTAlOsP29kajH7fb8i+rzVstf6fGuLD0f0vfgdKrl/3d5XysXZjuZBHx0e+XG35BvrnWVi
YGCwYGBgsGRgYACxuRgYGKQYUMEERkjAszOwCTkWZSbmMOAGintP/mu8JvyHERxPjEgy6Pz/////NwYyACUOlO0=`,
} as const;

export type V11FoundationStairTemplateKey = keyof typeof V11_FOUNDATION_STAIR_TEMPLATES_B64;

const cache: Partial<Record<V11FoundationStairTemplateKey, Uint8Array>> = {};

export function loadV11FoundationStairTemplate(key: V11FoundationStairTemplateKey): Uint8Array {
  let cached = cache[key];
  if (!cached) {
    const raw = unzlibSync(decodeBase64ToBytes(V11_FOUNDATION_STAIR_TEMPLATES_B64[key]));
    const expected = V11_FOUNDATION_STAIR_TEMPLATE_SIZES[key];
    if (raw.byteLength !== expected) {
      throw new Error(
        `v11 temel/merdiven şablonu boyutu uyuşmuyor (${key}): beklenen ${expected}, bulunan ${raw.byteLength}.`,
      );
    }
    cached = raw;
    cache[key] = cached;
  }
  return new Uint8Array(cached);
}
