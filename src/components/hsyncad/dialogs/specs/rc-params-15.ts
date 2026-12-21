import type { DialogRecordValues, DialogSpec, FieldSpec } from "../dialog-spec";

/**
 * Betonarme Tasarım Parametreleri — 15 Çekirdek + 2 Ek (Kubbe/Tonoz & Kuyu Temel) Kataloğu
 * Kaynaklar:
 * - `08-malzeme-donati-secimi-parametreler/04-param-01..13-*.json`
 * - `10-faz0-ek-tamamlama/03-genel-ayarlar-agaci/eksik-parametreler/02-param-kubbe-ve-tonoz.json`
 * - `10-faz0-ek-tamamlama/03-genel-ayarlar-agaci/eksik-parametreler/03-param-kuyu-temel.json`
 * - `10-faz0-ek-tamamlama/03-genel-ayarlar-agaci/eksik-parametreler/04-hasir-donatili-doseme.json`
 *
 * Tüm paspayı ve pursantaj varsayılanları gerçek ideCAD 11.28 + ADR-045 (TS 500 / TBDY 2018) değerleridir.
 */

export const RC_PARAMS_CORE_15_KEYS = [
  "general",
  "column",
  "beam",
  "shearWall",
  "slab",
  "ribbedWaffle",
  "isolatedFoundation",
  "continuousFoundation",
  "raft",
  "stair",
  "tieBeam",
  "retainingWall",
  "pile",
  "weldedMeshSlab",
  "coverExposure",
] as const;

export const RC_PARAMS_EXTRA_2_KEYS = ["domeVault", "caissonFoundation"] as const;

export type RcParamCore15Key = (typeof RC_PARAMS_CORE_15_KEYS)[number];
export type RcParamExtra2Key = (typeof RC_PARAMS_EXTRA_2_KEYS)[number];
export type RcParamCatalogKey = RcParamCore15Key | RcParamExtra2Key;

export interface RcParamAdr045Defaults {
  readonly coverM: number;
  readonly minRatioPct: number;
  readonly maxRatioPct: number;
  readonly minSpacingM: number;
  readonly maxSpacingM: number;
  readonly exposureClass: string;
  readonly extras: Readonly<DialogRecordValues>;
}

function cmField(
  id: string,
  label: string,
  controlId?: number,
  minSI = 0.01,
  maxSI = 0.6,
): FieldSpec {
  return {
    id,
    label,
    kind: "quantity",
    ...(controlId !== undefined ? { controlId } : {}),
    dimension: "length",
    unitLayer: "inputWork",
    resolveDisplayUnit: (u) => u.inputWork.section,
    decimals: 1,
    minSI,
    maxSI,
  };
}

function pctField(
  id: string,
  label: string,
  controlId?: number,
  min = 0,
  max = 10,
): FieldSpec {
  return {
    id,
    label,
    kind: "number",
    ...(controlId !== undefined ? { controlId } : {}),
    min,
    max,
    step: 0.05,
    unitSuffix: "%",
  };
}

function makeRcParamSpec(
  id: string,
  title: string,
  subtitle: string,
  fields: readonly FieldSpec[],
): DialogSpec {
  return {
    id: `rc-param-${id}`,
    title,
    subtitle,
    defaultSize: "md",
    supportsFavorites: false,
    tabs: [
      {
        id: "genel-ayarlar",
        label: "Genel Ayarlar",
        fields,
      },
    ],
  };
}

export const ADR_045_RC_PARAM_DEFAULTS: Readonly<Record<RcParamCatalogKey, RcParamAdr045Defaults>> = {
  general: {
    coverM: 0.03,
    minRatioPct: 0.2,
    maxRatioPct: 4.0,
    minSpacingM: 0.025,
    maxSpacingM: 0.25,
    exposureClass: "XC2",
    extras: {
      minBarClearSpacingM: 0.025,
      allowedCombinationRange: 2,
      maxAdditionalBars: 4,
      minBentUpBottomLengthM: 1.0,
      continuousBeamAngleTolDeg: 10,
      continuousWallAngleTolDeg: 10,
      mergeShorterBars: true,
      maxBarLengthM: 12.0,
    },
  },
  column: {
    coverM: 0.04,
    minRatioPct: 1.0,
    maxRatioPct: 4.0,
    minSpacingM: 0.05,
    maxSpacingM: 0.2,
    exposureClass: "XC2",
    extras: {
      jacketMinRatioPct: 1.0,
      monolithicConcrete: false,
      roughenedSurface: true,
      applyStrongColumnCheck: true,
    },
  },
  beam: {
    coverM: 0.04,
    minRatioPct: 0.25,
    maxRatioPct: 2.0,
    minSpacingM: 0.05,
    maxSpacingM: 0.2,
    exposureClass: "XC2",
    extras: {
      minTensionRatioMode: "codeVariable",
      doubleStirrupMinWidthM: 0.4,
      ignoreCompatibilityTorsion: false,
      useFiberModel: true,
      checkBottomMinAtSupport: false,
      checkTopMinAtSpan: false,
    },
  },
  shearWall: {
    coverM: 0.04,
    minRatioPct: 0.25,
    maxRatioPct: 3.0,
    minSpacingM: 0.1,
    maxSpacingM: 0.25,
    exposureClass: "XC2",
    extras: {
      minTransverseSpacingM: 0.1,
      maxTransverseSpacingM: 0.25,
      minEndZoneRatioUpper: 0.001,
      minEndZoneRatioCritical: 0.002,
    },
  },
  slab: {
    coverM: 0.02,
    minRatioPct: 0.2,
    maxRatioPct: 2.0,
    minSpacingM: 0.05,
    maxSpacingM: 0.2,
    exposureClass: "XC2",
    extras: {
      minSecondaryRatioPct: 0.2,
      minDistributionRatioPct: 0.2,
      minDistributionOtherPct: 0.05,
      maxSpacingFactorD: 1.5,
    },
  },
  ribbedWaffle: {
    coverM: 0.03,
    minRatioPct: 0.3,
    maxRatioPct: 2.0,
    minSpacingM: 0.1,
    maxSpacingM: 0.2,
    exposureClass: "XC2",
    extras: {
      webBarMinHeightM: 0.6,
      doubleStirrupMinWidthM: 0.4,
      considerNeighborBeamForStirrupLength: false,
    },
  },
  isolatedFoundation: {
    coverM: 0.065,
    minRatioPct: 0.2,
    maxRatioPct: 2.0,
    minSpacingM: 0.1,
    maxSpacingM: 0.2,
    exposureClass: "XC2",
    extras: {
      useColumnMoments: true,
      useSeismicAxialForces: true,
    },
  },
  continuousFoundation: {
    coverM: 0.065,
    minRatioPct: 0.25,
    maxRatioPct: 2.0,
    minSpacingM: 0.1,
    maxSpacingM: 0.2,
    exposureClass: "XC2",
    extras: {
      minTensionRatioMode: "codeVariable",
      doubleStirrupMinWidthM: 0.4,
      stirrupConfinement: true,
      useSeismicLoads: true,
      ampatmanMinRatioPct: 0.2,
    },
  },
  raft: {
    coverM: 0.065,
    minRatioPct: 0.2,
    maxRatioPct: 2.0,
    minSpacingM: 0.05,
    maxSpacingM: 0.2,
    exposureClass: "XC2",
    extras: {
      minSecondaryRatioPct: 0.2,
      minDistributionRatioPct: 0.2,
      minDistributionOtherPct: 0.05,
      maxSpacingFactorD: 1.5,
    },
  },
  stair: {
    coverM: 0.03,
    minRatioPct: 0.25,
    maxRatioPct: 2.0,
    minSpacingM: 0.1,
    maxSpacingM: 0.2,
    exposureClass: "XC2",
    extras: {
      minSecondaryRatioPct: 0.25,
      minDistributionRatioPct: 0.25,
      minDistributionOtherPct: 0.05,
      maxSpacingFactorD: 1.5,
    },
  },
  tieBeam: {
    coverM: 0.045,
    minRatioPct: 0.3,
    maxRatioPct: 2.0,
    minSpacingM: 0.1,
    maxSpacingM: 0.2,
    exposureClass: "XC2",
    extras: {
      doubleStirrupMinWidthM: 0.4,
      webBarMinHeightM: 0.6,
      maxLongitudinalSpacingM: 0.25,
    },
  },
  retainingWall: {
    coverM: 0.065,
    minRatioPct: 0.2,
    maxRatioPct: 2.0,
    minSpacingM: 0.1,
    maxSpacingM: 0.2,
    exposureClass: "XC2",
    extras: {
      minTransverseRatioPct: 0.1,
      minTransverseSpacingM: 0.1,
      maxTransverseSpacingM: 0.3,
      minCompressionRatioPct: 0.15,
    },
  },
  pile: {
    coverM: 0.03,
    minRatioPct: 0.8,
    maxRatioPct: 4.0,
    minSpacingM: 0.1,
    maxSpacingM: 0.2,
    exposureClass: "XC2",
    extras: {
      bearingCapacityFactorNc: 9.0,
      safetyFactor: 2.5,
      endBearingPiles: false,
      frictionPiles: true,
    },
  },
  weldedMeshSlab: {
    coverM: 0.02,
    minRatioPct: 0.2,
    maxRatioPct: 2.0,
    minSpacingM: 0.1,
    maxSpacingM: 0.2,
    exposureClass: "XC2",
    extras: {
      meshStandard: "Q188/188",
      showAllStories: false,
      showSelectedSlabTopMesh: false,
      meshOverlapM: 0.3,
    },
  },
  coverExposure: {
    coverM: 0.03,
    minRatioPct: 0.2,
    maxRatioPct: 4.0,
    minSpacingM: 0.05,
    maxSpacingM: 0.2,
    exposureClass: "XC2",
    extras: {
      crackWidthLimitMm: 0.3,
      deflectionLimitRatio: 240,
      punchingCheckEnabled: true,
      ductilityLevel: "high",
    },
  },
  domeVault: {
    coverM: 0.03,
    minRatioPct: 1.0,
    maxRatioPct: 4.0,
    minSpacingM: 0.1,
    maxSpacingM: 0.2,
    exposureClass: "XC2",
    extras: {},
  },
  caissonFoundation: {
    coverM: 0.065,
    minRatioPct: 0.2,
    maxRatioPct: 2.0,
    minSpacingM: 0.1,
    maxSpacingM: 0.2,
    exposureClass: "XC2",
    extras: {
      minTransverseRatioPct: 0.1,
      minTransverseSpacingM: 0.1,
      maxTransverseSpacingM: 0.3,
      minCompressionRatioPct: 0.15,
      minCompressionSpacingM: 0.1,
      maxCompressionSpacingM: 0.3,
    },
  },
};

export const RC_PARAMS_15_CATALOG: Readonly<Record<RcParamCatalogKey, DialogSpec>> = {
  general: makeRcParamSpec(
    "general",
    "Genel Betonarme Ayarları",
    "04-param-01-genel-betonarme.json · ADR-045 varsayılanları",
    [
      cmField("minBarClearSpacingM", "Minimum donatı aralığı", undefined, 0.015, 0.1),
      {
        id: "allowedCombinationRange",
        label: "Donatı seçimi için izin verilen kombinasyon aralığı",
        kind: "number",
        min: 1,
        max: 10,
        step: 1,
      },
      {
        id: "maxAdditionalBars",
        label: "Maksimum ilave donatı sayısı",
        kind: "number",
        min: 1,
        max: 12,
        step: 1,
      },
      cmField("minBentUpBottomLengthM", "Minimum pilye alt kalan", undefined, 0.2, 3.0),
      {
        id: "continuousBeamAngleTolDeg",
        label: "Aradaki açı farkı küçük kirişleri sürekli kabul et (0–30°)",
        kind: "number",
        min: 0,
        max: 30,
        unitSuffix: "°",
      },
      {
        id: "continuousWallAngleTolDeg",
        label: "Aradaki açı farkı küçük perdeleri sürekli kabul et (0–30°)",
        kind: "number",
        min: 0,
        max: 30,
        unitSuffix: "°",
      },
      {
        id: "mergeShorterBars",
        label: "Daha kısa donatıları birleştir",
        kind: "checkbox",
      },
      cmField("maxBarLengthM", "Azami boy donatı uzunluğu", undefined, 6.0, 18.0),
    ],
  ),

  column: makeRcParamSpec(
    "column",
    "Kolon Parametreleri",
    "04-param-02-kolon.json · Paspayı 4 cm, %1–%4 pursantaj",
    [
      cmField("coverM", "Beton örtüsü (boyuna donatı merkezine)", 1742),
      pctField("minRatioPct", "Min. pursantaj"),
      pctField("maxRatioPct", "Maks. pursantaj"),
      cmField("minSpacingM", "Min. etriye aralığı"),
      cmField("maxSpacingM", "Maks. etriye aralığı"),
      pctField("jacketMinRatioPct", "Mantolama pursantajı"),
      { id: "monolithicConcrete", label: "Birdöküm beton (monolitik)", kind: "checkbox" },
      { id: "roughenedSurface", label: "Pürüzlendirilmiş yüzey", kind: "checkbox" },
      { id: "applyStrongColumnCheck", label: "TBDY 2018 7.3.5 Güçlü Kolon Kontrolü", kind: "checkbox" },
    ],
  ),

  beam: makeRcParamSpec(
    "beam",
    "Kiriş Parametreleri",
    "04-param-03-kiris.json · Paspayı 4 cm, lif (fiber) modeli & çift etriye min B=40 cm",
    [
      cmField("coverM", "Beton örtüsü (boyuna donatı merkezine)", 1742),
      {
        id: "minTensionRatioMode",
        label: "Min. çekme pursantajı",
        kind: "select",
        options: [
          { value: "codeVariable", label: "Yönetmelik değeri (değişken · 0.8·fctd/fyd)" },
          { value: "fixedUser", label: "Kullanıcı tanımlı sabit oran" },
        ],
      },
      pctField("maxRatioPct", "Maksimum pursantaj"),
      cmField("doubleStirrupMinWidthM", "Çift etriye için min. B", undefined, 0.25, 1.0),
      {
        id: "ignoreCompatibilityTorsion",
        label: "Uygunluk burulmasında kirişlerin burulma rijitliğini ihmal et",
        kind: "checkbox",
      },
      {
        id: "useFiberModel",
        label: "Gereken donatıyı fiber modeli kullanarak hesapla",
        kind: "checkbox",
      },
      {
        id: "checkBottomMinAtSupport",
        label: "Mesnette altta minimum çekme pursantajını kontrol et",
        kind: "checkbox",
      },
      {
        id: "checkTopMinAtSpan",
        label: "Açıklıkta üstte minimum çekme pursantajını kontrol et",
        kind: "checkbox",
      },
    ],
  ),

  shearWall: makeRcParamSpec(
    "shearWall",
    "Perde Parametreleri",
    "04-param-04-perde.json · Paspayı 4 cm, %0.25–%3 pursantaj, başlık bölgesi",
    [
      cmField("coverM", "Beton örtüsü (boyuna donatı merkezine)", 1742),
      pctField("minRatioPct", "Min. pursantaj (boyuna/enine)"),
      pctField("maxRatioPct", "Maks. pursantaj"),
      cmField("minTransverseSpacingM", "Min. enine donatı aralığı"),
      cmField("maxTransverseSpacingM", "Maks. enine donatı aralığı"),
      cmField("minSpacingM", "Min. boyuna donatı aralığı"),
      cmField("maxSpacingM", "Maks. boyuna donatı aralığı"),
      {
        id: "minEndZoneRatioUpper",
        label: "Min. başlık donatı oranı (üst katlar)",
        kind: "number",
        min: 0.0005,
        max: 0.02,
        step: 0.0005,
      },
      {
        id: "minEndZoneRatioCritical",
        label: "Min. başlık donatı oranı (kritik perde yüksekliği)",
        kind: "number",
        min: 0.001,
        max: 0.04,
        step: 0.0005,
      },
    ],
  ),

  slab: makeRcParamSpec(
    "slab",
    "Döşeme Parametreleri",
    "04-param-05-doseme.json · Paspayı 2 cm, %0.20 min çekme, maks 20 cm / 1.5·d",
    [
      cmField("coverM", "Beton örtüsü (boyuna donatı merkezine)", 1742),
      pctField("minRatioPct", "Min. asal çekme pursantajı"),
      pctField("minSecondaryRatioPct", "Min. diğer çekme pursantajı"),
      pctField("minDistributionRatioPct", "Min. hurdi pursantajı"),
      pctField("minDistributionOtherPct", "Min. hurdi diğer pursantajı"),
      cmField("minSpacingM", "Min. donatı aralığı"),
      cmField("maxSpacingM", "Maks. donatı aralığı"),
      {
        id: "maxSpacingFactorD",
        label: "Maks. donatı aralığı (× d)",
        kind: "number",
        min: 1.0,
        max: 3.0,
        step: 0.1,
      },
    ],
  ),

  ribbedWaffle: makeRcParamSpec(
    "ribbedWaffle",
    "Nervür-Kaset Parametreleri",
    "04-param-06-nervur-kaset.json · Paspayı 3 cm, gövde H=60 cm",
    [
      cmField("coverM", "Beton örtüsü (boyuna donatı merkezine)", 1742),
      pctField("minRatioPct", "Min. çekme pursantajı"),
      pctField("maxRatioPct", "Maksimum pursantaj"),
      cmField("webBarMinHeightM", "Gövde demiri için H", undefined, 0.3, 1.5),
      cmField("minSpacingM", "Min. etriye aralığı"),
      cmField("maxSpacingM", "Maks. etriye aralığı"),
      cmField("doubleStirrupMinWidthM", "Çift etriye için min. B", undefined, 0.25, 1.0),
      {
        id: "considerNeighborBeamForStirrupLength",
        label: "Etriye boyunun belirlenmesinde komşu kiriş donatılarını dikkate al",
        kind: "checkbox",
      },
    ],
  ),

  isolatedFoundation: makeRcParamSpec(
    "isolatedFoundation",
    "Tekil Temel Parametreleri",
    "04-param-07-tekil-temel.json · Paspayı 6.5 cm, %0.20 min pursantaj",
    [
      cmField("coverM", "Beton örtüsü (boyuna donatı merkezine)", 1742),
      pctField("minRatioPct", "Min. pursantaj"),
      cmField("minSpacingM", "Min. donatı aralığı"),
      cmField("maxSpacingM", "Maks. donatı aralığı"),
      { id: "useColumnMoments", label: "Hesapta kolon momentlerini kullan", kind: "checkbox" },
      { id: "useSeismicAxialForces", label: "Hesapta deprem normal kuvvetlerini kullan", kind: "checkbox" },
    ],
  ),

  continuousFoundation: makeRcParamSpec(
    "continuousFoundation",
    "Sürekli Temel Parametreleri",
    "04-param-08-surekli-temel.json · Paspayı 6.5 cm, ampatman %0.20",
    [
      cmField("coverM", "Beton örtüsü (boyuna donatı merkezine)", 1742),
      {
        id: "minTensionRatioMode",
        label: "Min. çekme pursantajı",
        kind: "select",
        options: [
          { value: "codeVariable", label: "Yönetmelik değeri (değişken)" },
          { value: "fixedUser", label: "Kullanıcı tanımlı sabit oran" },
        ],
      },
      cmField("minSpacingM", "Min. etriye aralığı"),
      cmField("maxSpacingM", "Maks. etriye aralığı"),
      cmField("doubleStirrupMinWidthM", "Çift etriye için min. B", undefined, 0.25, 1.0),
      { id: "stirrupConfinement", label: "Etriye sıklaştırması", kind: "checkbox" },
      { id: "useSeismicLoads", label: "Hesapta deprem yüklemelerini kullan", kind: "checkbox" },
      pctField("ampatmanMinRatioPct", "Ampatman min. donatı pursantajı"),
    ],
  ),

  raft: makeRcParamSpec(
    "raft",
    "Radye Döşemesi Parametreleri",
    "04-param-09-radye-dosemesi.json · Paspayı 6.5 cm, %0.20 asal/diğer",
    [
      cmField("coverM", "Beton örtüsü (boyuna donatı merkezine)", 1742),
      pctField("minRatioPct", "Min. asal çekme pursantajı"),
      pctField("minSecondaryRatioPct", "Min. diğer çekme pursantajı"),
      pctField("minDistributionRatioPct", "Min. hurdi pursantajı"),
      pctField("minDistributionOtherPct", "Min. hurdi diğer pursantajı"),
      cmField("minSpacingM", "Min. donatı aralığı"),
      cmField("maxSpacingM", "Maks. donatı aralığı"),
      {
        id: "maxSpacingFactorD",
        label: "Maks. donatı aralığı (× d)",
        kind: "number",
        min: 1.0,
        max: 3.0,
        step: 0.1,
      },
    ],
  ),

  stair: makeRcParamSpec(
    "stair",
    "Merdiven Parametreleri",
    "04-param-10-merdiven.json · Paspayı 3 cm, %0.25 çekme pursantajı",
    [
      cmField("coverM", "Beton örtüsü (boyuna donatı merkezine)", 1742),
      pctField("minRatioPct", "Min. asal çekme pursantajı"),
      pctField("minSecondaryRatioPct", "Min. diğer çekme pursantajı"),
      pctField("minDistributionRatioPct", "Min. hurdi pursantajı"),
      pctField("minDistributionOtherPct", "Min. hurdi diğer pursantajı"),
      cmField("minSpacingM", "Min. donatı aralığı"),
      cmField("maxSpacingM", "Maks. donatı aralığı"),
      {
        id: "maxSpacingFactorD",
        label: "Maks. donatı aralığı (× d)",
        kind: "number",
        min: 1.0,
        max: 3.0,
        step: 0.1,
      },
    ],
  ),

  tieBeam: makeRcParamSpec(
    "tieBeam",
    "Temel Bağ Kirişi Parametreleri",
    "04-param-11-temel-bag-kirisi.json · Paspayı 4.5 cm, %0.30 min pursantaj",
    [
      cmField("coverM", "Beton örtüsü (boyuna donatı merkezine)", 1742),
      pctField("minRatioPct", "Min. çekme pursantajı"),
      pctField("maxRatioPct", "Maksimum pursantaj"),
      cmField("doubleStirrupMinWidthM", "Çift etriye için min. B", undefined, 0.25, 1.0),
      cmField("webBarMinHeightM", "Gövde demiri için H", undefined, 0.3, 1.5),
      cmField("minSpacingM", "Etriye min. aralığı"),
      cmField("maxSpacingM", "Etriye maks. aralığı"),
      cmField("maxLongitudinalSpacingM", "Maksimum üst/alt düz donatı aralığı"),
    ],
  ),

  retainingWall: makeRcParamSpec(
    "retainingWall",
    "İstinat Duvarı Parametreleri",
    "04-param-12-istinat-duvari.json · Paspayı 6.5 cm, çekme %0.20 / enine %0.10",
    [
      cmField("coverM", "Beton örtüsü (boyuna donatı merkezine)", 1742),
      pctField("minRatioPct", "Min. çekme donatısı pursantajı"),
      cmField("minSpacingM", "Min. çekme donatısı aralığı"),
      cmField("maxSpacingM", "Maks. çekme donatısı aralığı"),
      pctField("minTransverseRatioPct", "Min. enine donatı pursantajı"),
      cmField("minTransverseSpacingM", "Min. enine donatı aralığı"),
      cmField("maxTransverseSpacingM", "Maks. enine donatı aralığı"),
      pctField("minCompressionRatioPct", "Min. basınç donatısı pursantajı"),
    ],
  ),

  pile: makeRcParamSpec(
    "pile",
    "Kazık Parametreleri",
    "04-param-13-kazik.json · Paspayı 3 cm, %0.80–%4.0, Nc=9, Fs=2.5",
    [
      cmField("coverM", "Beton örtüsü (boyuna donatı merkezine)", 1742),
      pctField("minRatioPct", "Min. pursantaj"),
      pctField("maxRatioPct", "Maks. pursantaj"),
      {
        id: "bearingCapacityFactorNc",
        label: "Taşıma kapasitesi katsayısı (Nc)",
        kind: "number",
        min: 1,
        max: 20,
        step: 0.5,
      },
      {
        id: "safetyFactor",
        label: "Güvenlik katsayısı",
        kind: "number",
        min: 1,
        max: 5,
        step: 0.1,
      },
      { id: "endBearingPiles", label: "Uç kazıkları", kind: "checkbox" },
      { id: "frictionPiles", label: "Sürtünme kazıkları", kind: "checkbox" },
    ],
  ),

  weldedMeshSlab: makeRcParamSpec(
    "weldedMeshSlab",
    "Hasır Donatı Ayarları (Hasır Donatılı Döşeme)",
    "04-hasir-donatili-doseme.json & ağaç #45 · Q/R tipi hasır donatı parametreleri",
    [
      cmField("coverM", "Beton örtüsü (hasır merkezine)", 1742),
      {
        id: "meshStandard",
        label: "Varsayılan Hasır Donatı Tipi",
        kind: "select",
        options: [
          { value: "Q131/131", label: "Q131/131 (Ø5 / 150×150 mm)" },
          { value: "Q188/188", label: "Q188/188 (Ø6 / 150×150 mm)" },
          { value: "Q221/221", label: "Q221/221 (Ø6.5 / 150×150 mm)" },
          { value: "Q257/257", label: "Q257/257 (Ø7 / 150×150 mm)" },
          { value: "Q335/335", label: "Q335/335 (Ø8 / 150×150 mm)" },
        ],
      },
      cmField("meshOverlapM", "Hasır bindirme boyu", undefined, 0.15, 1.0),
      { id: "showAllStories", label: "Tüm katlar", kind: "checkbox", controlId: 3497 },
      {
        id: "showSelectedSlabTopMesh",
        label: "Seçili döşemenin üst hasır donatılarını göster",
        kind: "checkbox",
        controlId: 3498,
      },
    ],
  ),

  coverExposure: makeRcParamSpec(
    "coverExposure",
    "Çevresel Etki, Zımbalama ve Çatlak/Sehim Parametreleri",
    "ADR-045 TS 500 & TS EN 206 · XC2 paspayı, çatlak genişliği ve zımbalama sınırları",
    [
      cmField("coverM", "Genel beton örtüsü (XC2)", 1742),
      {
        id: "exposureClass",
        label: "Çevresel etki sınıfı",
        kind: "select",
        options: [
          { value: "X0", label: "X0 — Kuru / risksiz" },
          { value: "XC1", label: "XC1 — Kuru veya sürekli ıslak" },
          { value: "XC2", label: "XC2 — Islak, nadiren kuru (Büro/Temel Standardı)" },
          { value: "XC3", label: "XC3 — Orta derecede nemli" },
          { value: "XC4", label: "XC4 — Çevrimsel ıslak-kuru" },
        ],
      },
      {
        id: "crackWidthLimitMm",
        label: "Azami izin verilen çatlak genişliği (wk)",
        kind: "number",
        min: 0.1,
        max: 0.5,
        step: 0.05,
        unitSuffix: "mm",
      },
      {
        id: "deflectionLimitRatio",
        label: "Sehim sınırı (L / n)",
        kind: "number",
        min: 150,
        max: 500,
        step: 10,
      },
      { id: "punchingCheckEnabled", label: "Döşeme ve temel zımbalama kontrolünü aktif tut", kind: "checkbox" },
      {
        id: "ductilityLevel",
        label: "TBDY 2018 Süneklik Düzeyi",
        kind: "select",
        options: [
          { value: "high", label: "Süneklik Düzeyi Yüksek" },
          { value: "mixed", label: "Süneklik Düzeyi Karma" },
          { value: "limited", label: "Süneklik Düzeyi Sınırlı" },
        ],
      },
    ],
  ),

  // +2 Ek Atlas Diyaloğu: Kubbe/Tonoz & Kuyu Temel
  domeVault: makeRcParamSpec(
    "domeVault",
    "Kubbe ve Tonoz Parametreleri",
    "02-param-kubbe-ve-tonoz.json · Paspayı 3 cm, min %1.0, aralık 10–20 cm",
    [
      cmField("coverM", "Beton örtüsü (boyuna donatı merkezine)", 1742),
      pctField("minRatioPct", "Min. pursantaj", 1710),
      cmField("minSpacingM", "Min. donatı aralığı", 1711),
      cmField("maxSpacingM", "Maks. donatı aralığı", 1712),
    ],
  ),

  caissonFoundation: makeRcParamSpec(
    "caissonFoundation",
    "Kuyu Temel Parametreleri",
    "03-param-kuyu-temel.json · Paspayı 6.5 cm, çekme %0.20 / enine %0.10 / basınç %0.15",
    [
      cmField("coverM", "Beton örtüsü (boyuna donatı merkezine)", 1742),
      pctField("minRatioPct", "Min. çekme donatısı pursantajı", 1748),
      cmField("minSpacingM", "Min. çekme donatısı aralığı", 1754),
      cmField("maxSpacingM", "Maks. çekme donatısı aralığı", 1749),
      pctField("minTransverseRatioPct", "Min. enine donatı pursantajı", 1750),
      cmField("minTransverseSpacingM", "Min. enine donatı aralığı", 1755),
      cmField("maxTransverseSpacingM", "Maks. enine donatı aralığı", 1751),
      pctField("minCompressionRatioPct", "Min. basınç donatısı pursantajı", 1752),
      cmField("minCompressionSpacingM", "Min. basınç donatısı aralığı", 1756),
      cmField("maxCompressionSpacingM", "Maks. basınç donatısı aralığı", 1753),
    ],
  ),
};

export function getRcParamDefaultRecord(key: RcParamCatalogKey): DialogRecordValues {
  const def = ADR_045_RC_PARAM_DEFAULTS[key];
  return {
    coverM: def.coverM,
    minRatioPct: def.minRatioPct,
    maxRatioPct: def.maxRatioPct,
    minSpacingM: def.minSpacingM,
    maxSpacingM: def.maxSpacingM,
    exposureClass: def.exposureClass,
    ...def.extras,
  };
}
