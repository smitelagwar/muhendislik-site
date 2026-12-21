/**
 * TBDY 2018 Sihirbazı — 32 Düğümlü Kanonik Şema (KARAR-D08)
 *
 * `page_data_tdy2018.xml` ve `tdy2018.js` karar tablosunun sıfır `eval()`,
 * sıfır `any` ve sıfır CEF bağımlılıklı saf TypeScript karşılığıdır.
 */

export type TbdyWizardMode = "full" | "spectrum";

export type TbdySoilClass = "ZA" | "ZB" | "ZC" | "ZD" | "ZE" | "ZF";
export type TbdyDyhdLevel = "DD-1" | "DD-2" | "DD-3" | "DD-4";
export type TbdyBksClass = 1 | 2 | 3;
export type TbdyDtsClass = "1" | "1a" | "2" | "2a" | "3" | "3a" | "4" | "4a";
export type TbdyBysClass = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;

export type TbdyWizardPageType =
  | "list"
  | "table"
  | "map"
  | "dialog"
  | "selection"
  | "summary";

export type TbdyWizardNodeName =
  | "DYHD"
  | "YZSS"
  | "harita"
  | "BKS"
  | "DTS"
  | "HN"
  | "BYS"
  | "TABLE_3_4_A"
  | "TABLE_3_4_B"
  | "BUILDING_SYSTEM_TYPE"
  | "SLAB_TYPE"
  | "DIA_TYPE"
  | "SUNEKLIK"
  | "tmp_TABLE_4_1_A1"
  | "TABLE_4_1_A1_X"
  | "TABLE_4_1_A1_Y"
  | "tmp_TABLE_4_1_A2"
  | "TABLE_4_1_A2_X"
  | "TABLE_4_1_A2_Y"
  | "tmp_TABLE_4_1_A3"
  | "TABLE_4_1_A3_X"
  | "TABLE_4_1_A3_Y"
  | "tmp_TABLE_4_1_C1"
  | "TABLE_4_1_C1_X"
  | "TABLE_4_1_C1_Y"
  | "tmp_TABLE_4_1_C2"
  | "TABLE_4_1_C2_X"
  | "TABLE_4_1_C2_Y"
  | "tmp_TABLE_4_1_C3"
  | "TABLE_4_1_C3_X"
  | "TABLE_4_1_C3_Y"
  | "save";

export type TbdyVisibilityFuncName =
  | "table_3_4_BYS_ge_2"
  | "table_3_4_BYS_eq_1"
  | "alwaysHidden"
  | "SLAB_TYPE_visibility"
  | "betonarme_yuksek_suneklik"
  | "betonarme_karma_suneklik"
  | "betonarme_sinirli_suneklik"
  | "celik_yuksek_suneklik"
  | "celik_karma_suneklik"
  | "celik_sinirli_suneklik";

export type TbdyCellEnableFuncName =
  | "cellEnableFunc_DTS"
  | "cellEnableFunc_BYS"
  | "cellEnableFunc_TABLE_3_4_A"
  | "cellEnableFunc_TABLE_3_4_B"
  | "cellEnableFunc_TABLE_4_1_A1"
  | "cellEnableFunc_TABLE_4_1_A2"
  | "cellEnableFunc_TABLE_4_1_A3"
  | "cellEnableFunc_TABLE_4_1_C1"
  | "cellEnableFunc_TABLE_4_1_C2"
  | "cellEnableFunc_TABLE_4_1_C3";

export type TbdyCellUpdateFuncName =
  | "cellUpdateFunc_TABLE_4_1_A1"
  | "cellUpdateFunc_TABLE_4_1_A2"
  | "cellUpdateFunc_TABLE_4_1_C1"
  | "cellUpdateFunc_TABLE_4_1_C2";

export type TbdySelectionEnableFuncName =
  | "selectionEnableFunc_SlabTypeNervur"
  | "selectionEnableFunc_TamRijitDiyafram"
  | "selectionEnableFunc_YuksekSuneklik"
  | "selectionEnableFunc_KarmaSuneklik"
  | "selectionEnableFunc_SinirliSuneklik";

export interface TbdyWizardOptionSpec {
  readonly value: string;
  readonly expression: string;
  readonly title: string;
  readonly description?: string;
  readonly selectionEnableFunc?: TbdySelectionEnableFuncName;
  readonly selectionMessage?: string;
  readonly params?: Readonly<Record<string, number | string>>;
  /** Tablo 4.1 veya diğer tablo satırlarındaki ek sütunlar. */
  readonly columns?: readonly string[];
  readonly cellUpdateFunc?: TbdyCellUpdateFuncName;
}

export interface TbdyWizardNodeSpec {
  readonly index: number;
  readonly xmlId: number;
  readonly name: TbdyWizardNodeName;
  readonly title: string;
  readonly type: TbdyWizardPageType;
  readonly aim: string;
  readonly description?: string;
  readonly caption?: string;
  readonly infoScreen?: boolean;
  readonly autoSelect?: boolean;
  readonly isTemplate?: boolean;
  readonly implementsTemplate?: TbdyWizardNodeName;
  readonly visibilityCondition?: TbdyVisibilityFuncName;
  readonly columnEnableFunc?: TbdyCellEnableFuncName;
  readonly dirtyPages: readonly TbdyWizardNodeName[];
  readonly options?: readonly TbdyWizardOptionSpec[];
}

export const TBDY_SPECTRUM_WHITELIST: readonly TbdyWizardNodeName[] = [
  "DYHD",
  "YZSS",
  "harita",
  "save",
] as const;

export const TBDY_DYHD_OPTIONS: readonly TbdyWizardOptionSpec[] = [
  {
    value: "1",
    expression: "DD-1",
    title: "2.2.1. Deprem Yer Hareketi Düzeyi-1 (DD-1)",
    description:
      "50 yılda aşılma olasılığı %2, tekrarlanma periyodu 2475 yıl (en büyük deprem yer hareketi).",
  },
  {
    value: "2",
    expression: "DD-2",
    title: "2.2.2. Deprem Yer Hareketi Düzeyi-2 (DD-2)",
    description:
      "50 yılda aşılma olasılığı %10, tekrarlanma periyodu 475 yıl (standart tasarım deprem yer hareketi).",
  },
  {
    value: "3",
    expression: "DD-3",
    title: "2.2.3. Deprem Yer Hareketi Düzeyi-3 (DD-3)",
    description:
      "50 yılda aşılma olasılığı %50, tekrarlanma periyodu 72 yıl (sık deprem yer hareketi).",
  },
  {
    value: "4",
    expression: "DD-4",
    title: "2.2.4. Deprem Yer Hareketi Düzeyi-4 (DD-4)",
    description:
      "50 yılda aşılma olasılığı %68, tekrarlanma periyodu 43 yıl (servis deprem yer hareketi).",
  },
];

export const TBDY_YZSS_OPTIONS: readonly TbdyWizardOptionSpec[] = [
  {
    value: "1",
    expression: "ZA",
    title: "ZA — Sağlam, sert kayalar",
    columns: ["ZA", "Sağlam, sert kayalar", "> 1500", "-", "-"],
  },
  {
    value: "2",
    expression: "ZB",
    title: "ZB — Az ayrışmış, orta sağlam kayalar",
    columns: ["ZB", "Az ayrışmış, orta sağlam kayalar", "760 - 1500", "-", "-"],
  },
  {
    value: "3",
    expression: "ZC",
    title: "ZC — Çok sıkı kum, çakıl ve sert kil tabakaları veya ayrışmış kayalar",
    columns: [
      "ZC",
      "Çok sıkı kum, çakıl ve sert kil tabakaları veya ayrışmış, çok çatlaklı zayıf kayalar",
      "360 - 760",
      "> 50",
      "> 250",
    ],
  },
  {
    value: "4",
    expression: "ZD",
    title: "ZD — Orta sıkı - sıkı kum, çakıl veya çok katı kil tabakaları",
    columns: [
      "ZD",
      "Orta sıkı – sıkı kum, çakıl veya çok katı kil tabakaları",
      "180 - 360",
      "15 - 50",
      "70 - 250",
    ],
  },
  {
    value: "7",
    expression: "ZE",
    title: "ZE — Gevşek kum, çakıl veya yumuşak - katı kil tabakaları",
    selectionMessage: "Üst yapı etkileşimli çözüm seçilmiştir.",
    columns: [
      "ZE",
      "Gevşek kum, çakıl veya yumuşak – katı kil tabakaları",
      "< 180",
      "< 15",
      "< 70",
    ],
  },
  {
    value: "8",
    expression: "ZF",
    title: "ZF — Sahaya özel araştırma ve değerlendirme gerektiren zeminler",
    columns: ["ZF", "Sahaya özel araştırma ve değerlendirme gerektiren zeminler", "-", "-", "-"],
  },
];

export const TBDY_BKS_OPTIONS: readonly TbdyWizardOptionSpec[] = [
  {
    value: "1",
    expression: "BKS = 1",
    title: "BKS = 1 (I = 1.5)",
    description:
      "Deprem sonrası kullanımı gereken binalar (hastaneler, okullar, itfaiye, müzeler vb.).",
    params: { I: 1.5 },
    columns: ["BKS = 1", "Deprem sonrası kullanımı gereken binalar", "1.5"],
  },
  {
    value: "2",
    expression: "BKS = 2",
    title: "BKS = 2 (I = 1.2)",
    description:
      "İnsanların kısa süreli ve yoğun olarak bulunduğu binalar (AVM, spor tesisi, sinema, ibadethane vb.).",
    params: { I: 1.2 },
    columns: ["BKS = 2", "İnsanların kısa süreli ve yoğun bulunduğu binalar", "1.2"],
  },
  {
    value: "3",
    expression: "BKS = 3",
    title: "BKS = 3 (I = 1.0)",
    description: "Diğer binalar (konutlar, işyerleri, oteller, bina türü endüstri yapıları vb.).",
    params: { I: 1.0 },
    columns: ["BKS = 3", "Diğer binalar (konutlar, işyerleri, oteller)", "1.0"],
  },
];

export const TBDY_TABLE_4_1_A1_OPTIONS: readonly TbdyWizardOptionSpec[] = [
  {
    value: "10",
    expression: "R = 8, D = 3",
    title: "A11. Süneklik düzeyi yüksek betonarme çerçeveler",
    params: { R: 8, D: 3, code: "A11" },
    columns: ["A11", "Süneklik düzeyi yüksek moment aktaran betonarme çerçeveler", "8", "3", "BYS ≥ 3"],
    cellUpdateFunc: "cellUpdateFunc_TABLE_4_1_A1",
  },
  {
    value: "20",
    expression: "R = 7, D = 2.5",
    title: "A12. Süneklik düzeyi yüksek bağ kirişli (boşluklu) betonarme perdeler",
    params: { R: 7, D: 2.5, code: "A12" },
    columns: ["A12", "Süneklik düzeyi yüksek bağ kirişli (boşluklu) betonarme perdeler", "7", "2.5", "BYS ≥ 2"],
    cellUpdateFunc: "cellUpdateFunc_TABLE_4_1_A1",
  },
  {
    value: "30",
    expression: "R = 6, D = 2.5",
    title: "A13. Süneklik düzeyi yüksek boşluksuz betonarme perdeler",
    params: { R: 6, D: 2.5, code: "A13" },
    columns: ["A13", "Süneklik düzeyi yüksek boşluksuz betonarme perdeler", "6", "2.5", "BYS ≥ 2"],
    cellUpdateFunc: "cellUpdateFunc_TABLE_4_1_A1",
  },
  {
    value: "40",
    expression: "R = 8, D = 2.5",
    title: "A14. Süneklik düzeyi yüksek çerçeve + bağ kirişli (boşluklu) perdeler",
    params: { R: 8, D: 2.5, code: "A14" },
    columns: ["A14", "Süneklik düzeyi yüksek çerçeve + bağ kirişli (boşluklu) perdeler", "8", "2.5", "BYS ≥ 2"],
    cellUpdateFunc: "cellUpdateFunc_TABLE_4_1_A1",
  },
  {
    value: "50",
    expression: "R = 7, D = 2.5",
    title: "A15. Süneklik düzeyi yüksek çerçeve + boşluksuz perdeler",
    params: { R: 7, D: 2.5, code: "A15" },
    columns: ["A15", "Süneklik düzeyi yüksek çerçeve + boşluksuz betonarme perdeler", "7", "2.5", "BYS ≥ 2"],
    cellUpdateFunc: "cellUpdateFunc_TABLE_4_1_A1",
  },
  {
    value: "60",
    expression: "R = 3, D = 2",
    title: "A16. Çatı bağlantıları mafsallı, H ≤ 12 m tek katlı betonarme kolonlar",
    params: { R: 3, D: 2, code: "A16" },
    columns: ["A16", "Çatı düzeyi mafsallı, yüksekliği 12 m'yi geçmeyen tek katlı kolonlar", "3", "2", "-"],
  },
];

export const TBDY_TABLE_4_1_A2_OPTIONS: readonly TbdyWizardOptionSpec[] = [
  {
    value: "10",
    expression: "R = 6, D = 2.5",
    title: "A21. Sınırlı çerçeve + yüksek sünek bağ kirişli (boşluklu) perdeler",
    params: { R: 6, D: 2.5, code: "A21" },
    columns: ["A21", "Sınırlı betonarme çerçeve + yüksek sünek bağ kirişli perdeler", "6", "2.5", "BYS ≥ 4"],
    cellUpdateFunc: "cellUpdateFunc_TABLE_4_1_A2",
  },
  {
    value: "20",
    expression: "R = 5, D = 2.5",
    title: "A22. Sınırlı çerçeve + yüksek sünek boşluksuz perdeler",
    params: { R: 5, D: 2.5, code: "A22" },
    columns: ["A22", "Sınırlı betonarme çerçeve + yüksek sünek boşluksuz perdeler", "5", "2.5", "BYS ≥ 4"],
    cellUpdateFunc: "cellUpdateFunc_TABLE_4_1_A2",
  },
  {
    value: "30",
    expression: "R = 6, D = 2.5",
    title: "A23. Sınırlı tek doğrultulu dişli döşemeli çerçeve + yüksek sünek bağ kirişli perdeler",
    params: { R: 6, D: 2.5, code: "A23" },
    columns: ["A23", "Sınırlı tek doğrultulu dişli döşemeli çerçeve + yüksek sünek bağ kirişli perdeler", "6", "2.5", "BYS ≥ 6"],
    cellUpdateFunc: "cellUpdateFunc_TABLE_4_1_A2",
  },
  {
    value: "40",
    expression: "R = 5, D = 2.5",
    title: "A24. Sınırlı tek doğrultulu dişli döşemeli çerçeve + yüksek sünek boşluksuz perdeler",
    params: { R: 5, D: 2.5, code: "A24" },
    columns: ["A24", "Sınırlı tek doğrultulu dişli döşemeli çerçeve + yüksek sünek boşluksuz perdeler", "5", "2.5", "BYS ≥ 6"],
    cellUpdateFunc: "cellUpdateFunc_TABLE_4_1_A2",
  },
];

export const TBDY_TABLE_4_1_A3_OPTIONS: readonly TbdyWizardOptionSpec[] = [
  {
    value: "10",
    expression: "R = 4, D = 2.5",
    title: "A31. Süneklik düzeyi sınırlı moment aktaran betonarme çerçeveler",
    params: { R: 4, D: 2.5, code: "A31" },
    columns: ["A31", "Süneklik düzeyi sınırlı moment aktaran betonarme çerçeveler", "4", "2.5", "BYS ≥ 7"],
  },
  {
    value: "20",
    expression: "R = 4, D = 2",
    title: "A32. Süneklik düzeyi sınırlı boşluksuz betonarme perdeler",
    params: { R: 4, D: 2, code: "A32" },
    columns: ["A32", "Süneklik düzeyi sınırlı boşluksuz betonarme perdeler", "4", "2", "BYS ≥ 6"],
  },
  {
    value: "30",
    expression: "R = 4, D = 2",
    title: "A33. Süneklik düzeyi sınırlı çerçeve + boşluksuz betonarme perdeler",
    params: { R: 4, D: 2, code: "A33" },
    columns: ["A33", "Süneklik düzeyi sınırlı çerçeve + boşluksuz betonarme perdeler", "4", "2", "BYS ≥ 6"],
  },
];

export const TBDY_TABLE_4_1_C1_OPTIONS: readonly TbdyWizardOptionSpec[] = [
  {
    value: "10",
    expression: "R = 8, D = 3",
    title: "C11. Süneklik düzeyi yüksek çelik çerçeveler",
    params: { R: 8, D: 3, code: "C11" },
    columns: ["C11", "Süneklik düzeyi yüksek moment aktaran çelik çerçeveler", "8", "3", "BYS ≥ 3"],
    cellUpdateFunc: "cellUpdateFunc_TABLE_4_1_C1",
  },
  {
    value: "20",
    expression: "R = 8, D = 2.5",
    title: "C12. Dışmerkez veya burkulması önlenmiş çaprazlı çelik çerçeveler",
    params: { R: 8, D: 2.5, code: "C12" },
    columns: ["C12", "Yüksek sünek dışmerkez / burkulması önlenmiş çaprazlı çelik çerçeveler", "8", "2.5", "BYS ≥ 2"],
    cellUpdateFunc: "cellUpdateFunc_TABLE_4_1_C1",
  },
  {
    value: "30",
    expression: "R = 5, D = 2",
    title: "C13. Süneklik düzeyi yüksek merkezi çaprazlı çelik çerçeveler",
    params: { R: 5, D: 2, code: "C13" },
    columns: ["C13", "Süneklik düzeyi yüksek merkezi çaprazlı çelik çerçeveler", "5", "2", "BYS ≥ 4"],
    cellUpdateFunc: "cellUpdateFunc_TABLE_4_1_C1",
  },
  {
    value: "40",
    expression: "R = 8, D = 3",
    title: "C14. Çelik çerçeve + dışmerkezi çaprazlı çelik çerçeveler",
    params: { R: 8, D: 3, code: "C14" },
    columns: ["C14", "Yüksek sünek çelik çerçeve + dışmerkezi çaprazlı çerçeveler", "8", "3", "BYS ≥ 2"],
    cellUpdateFunc: "cellUpdateFunc_TABLE_4_1_C1",
  },
  {
    value: "41",
    expression: "R = 8, D = 3",
    title: "C14. Çelik çerçeve + bağ kirişli betonarme perdeler",
    params: { R: 8, D: 3, code: "C14b" },
    columns: ["C14", "Yüksek sünek çelik çerçeve + bağ kirişli betonarme perdeler", "8", "3", "BYS ≥ 2"],
    cellUpdateFunc: "cellUpdateFunc_TABLE_4_1_C1",
  },
  {
    value: "50",
    expression: "R = 6, D = 2.5",
    title: "C15. Çelik çerçeve + merkezi çaprazlı çerçeve veya boşluksuz betonarme perdeler",
    params: { R: 6, D: 2.5, code: "C15" },
    columns: ["C15", "Yüksek sünek çelik çerçeve + merkezi çaprazlı / boşluksuz perdeler", "6", "2.5", "BYS ≥ 2"],
    cellUpdateFunc: "cellUpdateFunc_TABLE_4_1_C1",
  },
  {
    value: "60",
    expression: "R = 4, D = 2",
    title: "C16. Çatı bağlantıları mafsallı, H ≤ 12 m tek katlı çelik kolonlar",
    params: { R: 4, D: 2, code: "C16" },
    columns: ["C16", "Çatı düzeyi mafsallı, H ≤ 12 m tek katlı çelik kolonlar", "4", "2", "-"],
  },
];

export const TBDY_TABLE_4_1_C2_OPTIONS: readonly TbdyWizardOptionSpec[] = [
  {
    value: "10",
    expression: "R = 6, D = 2.5",
    title: "C21. Sınırlı çelik çerçeve + yüksek sünek dışmerkez çelik çerçeveler",
    params: { R: 6, D: 2.5, code: "C21" },
    columns: ["C21", "Sınırlı çelik çerçeve + yüksek sünek dışmerkez çelik çerçeveler", "6", "2.5", "BYS ≥ 4"],
    cellUpdateFunc: "cellUpdateFunc_TABLE_4_1_C2",
  },
  {
    value: "11",
    expression: "R = 6, D = 2.5",
    title: "C21. Sınırlı çelik çerçeve + yüksek sünek bağ kirişli betonarme perdeler",
    params: { R: 6, D: 2.5, code: "C21b" },
    columns: ["C21", "Sınırlı çelik çerçeve + yüksek sünek bağ kirişli betonarme perdeler", "6", "2.5", "BYS ≥ 4"],
    cellUpdateFunc: "cellUpdateFunc_TABLE_4_1_C2",
  },
  {
    value: "20",
    expression: "R = 5, D = 2",
    title: "C22. Sınırlı çelik çerçeve + yüksek sünek merkezi çapraz / boşluksuz perde",
    params: { R: 5, D: 2, code: "C22" },
    columns: ["C22", "Sınırlı çelik çerçeve + yüksek sünek merkezi çapraz / boşluksuz perde", "5", "2", "BYS ≥ 4"],
    cellUpdateFunc: "cellUpdateFunc_TABLE_4_1_C2",
  },
];

export const TBDY_TABLE_4_1_C3_OPTIONS: readonly TbdyWizardOptionSpec[] = [
  {
    value: "10",
    expression: "R = 4, D = 2.5",
    title: "C31. Süneklik düzeyi sınırlı çelik çerçeveler",
    params: { R: 4, D: 2.5, code: "C31" },
    columns: ["C31", "Süneklik düzeyi sınırlı moment aktaran çelik çerçeveler", "4", "2.5", "BYS ≥ 7"],
  },
  {
    value: "20",
    expression: "R = 3, D = 2",
    title: "C32. Süneklik düzeyi sınırlı merkezi çaprazlı çelik çerçeveler",
    params: { R: 3, D: 2, code: "C32" },
    columns: ["C32", "Süneklik düzeyi sınırlı merkezi çaprazlı çelik çerçeveler", "3", "2", "BYS = 8"],
  },
  {
    value: "30",
    expression: "R = 4, D = 2",
    title: "C33. Süneklik düzeyi sınırlı çelik çerçeve + merkezi çaprazlı çelik çerçeveler",
    params: { R: 4, D: 2, code: "C33" },
    columns: ["C33", "Süneklik düzeyi sınırlı çelik çerçeve + merkezi çaprazlı çerçeveler", "4", "2", "BYS ≥ 7"],
  },
];

/**
 * `page_data_tdy2018.xml` içindeki 32 düğümün birebir sıra ve tanımları.
 */
export const TBDY_WIZARD_NODES: readonly TbdyWizardNodeSpec[] = [
  {
    index: 0,
    xmlId: 3,
    name: "DYHD",
    title: "Deprem Düzeyi",
    type: "list",
    aim: "Aşağıdaki deprem yer hareketi düzeylerinden birini seçiniz.",
    dirtyPages: ["harita", "TABLE_3_4_A", "TABLE_3_4_B"],
    options: TBDY_DYHD_OPTIONS,
  },
  {
    index: 1,
    xmlId: 4,
    name: "YZSS",
    title: "Zemin Sınıfı",
    type: "table",
    aim: "Aşağıdaki yerel zemin sınıflarından birini seçiniz.",
    caption: "Tablo 16.1 – Yerel Zemin Sınıfları",
    dirtyPages: ["harita"],
    options: TBDY_YZSS_OPTIONS,
  },
  {
    index: 2,
    xmlId: 6,
    name: "harita",
    title: "Tasarım Spektrumları",
    type: "map",
    aim: "Yapı koordinatlarını veya AFAD TDTH spektral ivme katsayılarını (Ss, S1) giriniz.",
    dirtyPages: [],
  },
  {
    index: 3,
    xmlId: 4,
    name: "BKS",
    title: "Bina Kullanım Sınıfı",
    type: "table",
    aim: "Bina kullanım amacını seçiniz.",
    caption: "Tablo 3.1 – Bina Kullanım Sınıfları ve Bina Önem Katsayıları",
    dirtyPages: ["DTS"],
    options: TBDY_BKS_OPTIONS,
  },
  {
    index: 4,
    xmlId: 4,
    name: "DTS",
    title: "Deprem Tasarım Sınıfı",
    type: "table",
    aim: "Sds ve BKS değerlerine göre Deprem Tasarım Sınıfı (DTS) otomatik belirlenir.",
    caption: "Tablo 3.2 - Deprem Tasarım Sınıfları (DTS)",
    infoScreen: true,
    autoSelect: true,
    columnEnableFunc: "cellEnableFunc_DTS",
    dirtyPages: [],
    options: [
      { value: "4", expression: "DTS = 4", title: "Sds < 0.33", columns: ["Sds < 0.33", "DTS = 4a", "DTS = 4"] },
      { value: "3", expression: "DTS = 3", title: "0.33 ≤ Sds < 0.50", columns: ["0.33 ≤ Sds < 0.50", "DTS = 3a", "DTS = 3"] },
      { value: "2", expression: "DTS = 2", title: "0.50 ≤ Sds < 0.75", columns: ["0.50 ≤ Sds < 0.75", "DTS = 2a", "DTS = 2"] },
      { value: "1", expression: "DTS = 1", title: "0.75 ≤ Sds", columns: ["0.75 ≤ Sds", "DTS = 1a", "DTS = 1"] },
    ],
  },
  {
    index: 5,
    xmlId: 4,
    name: "HN",
    title: "Kat Kotları",
    type: "dialog",
    aim: "Kat kotlarını ve toplam bina yüksekliğini (HN) tanımlayınız.",
    dirtyPages: [],
  },
  {
    index: 6,
    xmlId: 4,
    name: "BYS",
    title: "Bina Yükseklik Sınıfı",
    type: "table",
    aim: "DTS ve bina toplam yüksekliğine (HN) göre Bina Yükseklik Sınıfı (BYS) otomatik belirlenir.",
    caption: "Tablo 3.3 – Bina Yükseklik Sınıfları ve Yükseklik Aralıkları [m]",
    infoScreen: true,
    autoSelect: true,
    columnEnableFunc: "cellEnableFunc_BYS",
    dirtyPages: [],
    options: [
      { value: "1", expression: "BYS = 1", title: "BYS = 1", columns: ["BYS = 1", "HN > 70", "HN > 91", "HN > 105"] },
      { value: "2", expression: "BYS = 2", title: "BYS = 2", columns: ["BYS = 2", "56 < HN ≤ 70", "70 < HN ≤ 91", "91 < HN ≤ 105"] },
      { value: "3", expression: "BYS = 3", title: "BYS = 3", columns: ["BYS = 3", "42 < HN ≤ 56", "56 < HN ≤ 70", "56 < HN ≤ 91"] },
      { value: "4", expression: "BYS = 4", title: "BYS = 4", columns: ["BYS = 4", "28 < HN ≤ 42", "42 < HN ≤ 56", "42 < HN ≤ 56"] },
      { value: "5", expression: "BYS = 5", title: "BYS = 5", columns: ["BYS = 5", "17.5 < HN ≤ 28", "28 < HN ≤ 42", "28 < HN ≤ 42"] },
      { value: "6", expression: "BYS = 6", title: "BYS = 6", columns: ["BYS = 6", "10.5 < HN ≤ 17.5", "17.5 < HN ≤ 28", "17.5 < HN ≤ 28"] },
      { value: "7", expression: "BYS = 7", title: "BYS = 7", columns: ["BYS = 7", "7 < HN ≤ 10.5", "10.5 < HN ≤ 17.5", "10.5 < HN ≤ 17.5"] },
      { value: "8", expression: "BYS = 8", title: "BYS = 8", columns: ["BYS = 8", "HN ≤ 7", "HN ≤ 10.5", "HN ≤ 10.5"] },
    ],
  },
  {
    index: 7,
    xmlId: 4,
    name: "TABLE_3_4_A",
    title: "Performans Hedefi",
    type: "table",
    aim: "Tablo 3.4(a) — BYS ≥ 2 binalar için performans hedefi ve değerlendirme yaklaşımı.",
    caption: "Tablo 3.4(a) – Yeni Yapılacak Binalar (Yüksek Binalar Dışında - BYS ≥ 2)",
    infoScreen: true,
    autoSelect: true,
    visibilityCondition: "table_3_4_BYS_ge_2",
    columnEnableFunc: "cellEnableFunc_TABLE_3_4_A",
    dirtyPages: [],
    options: [
      { value: "3", expression: "DD-3", title: "DD-3", columns: ["DD-3", "-", "-", "SH", "ŞGDT"] },
      { value: "2", expression: "DD-2", title: "DD-2", columns: ["DD-2", "KH", "DGT", "KH", "DGT (3,4)"] },
      { value: "1", expression: "DD-1", title: "DD-1", columns: ["DD-1", "-", "-", "KH", "ŞGDT"] },
    ],
  },
  {
    index: 8,
    xmlId: 4,
    name: "TABLE_3_4_B",
    title: "Performans Hedefi",
    type: "table",
    aim: "Tablo 3.4(b) — Yüksek Binalar (BYS = 1) için performans hedefi ve değerlendirme yaklaşımı.",
    caption: "Tablo 3.4(b) – Yeni Yapılacak veya Mevcut Yüksek Binalar (BYS = 1)",
    infoScreen: true,
    autoSelect: true,
    visibilityCondition: "table_3_4_BYS_eq_1",
    columnEnableFunc: "cellEnableFunc_TABLE_3_4_B",
    dirtyPages: [],
    options: [
      { value: "4", expression: "DD-4", title: "DD-4", columns: ["DD-4", "KK", "DGT", "-", "-"] },
      { value: "3", expression: "DD-3", title: "DD-3", columns: ["DD-3", "-", "-", "SH", "ŞGDT"] },
      { value: "2", expression: "DD-2", title: "DD-2", columns: ["DD-2", "KH", "DGT (3)", "KH", "DGT (3,4)"] },
      { value: "1", expression: "DD-1", title: "DD-1", columns: ["DD-1", "GÖ", "ŞGDT", "KH", "ŞGDT"] },
    ],
  },
  {
    index: 9,
    xmlId: 0,
    name: "BUILDING_SYSTEM_TYPE",
    title: "Taşıyıcı Sistem",
    type: "selection",
    aim: "Taşıyıcı sistem tipini seçiniz.",
    dirtyPages: ["SLAB_TYPE", "DIA_TYPE"],
    options: [
      { value: "1", expression: "Betonarme", title: "Betonarme" },
      { value: "2", expression: "Çelik", title: "Çelik" },
      { value: "3", expression: "Betonarme & Çelik", title: "Betonarme & Çelik" },
    ],
  },
  {
    index: 10,
    xmlId: 1,
    name: "SLAB_TYPE",
    title: "Döşeme Tipi",
    type: "selection",
    aim: "Betonarme yapıda kullanılan döşeme tipini seçiniz.",
    visibilityCondition: "SLAB_TYPE_visibility",
    dirtyPages: [
      "DIA_TYPE",
      "TABLE_4_1_A1_X",
      "TABLE_4_1_A1_Y",
      "TABLE_4_1_A2_X",
      "TABLE_4_1_A2_Y",
      "SUNEKLIK",
    ],
    options: [
      { value: "1", expression: "Kirişli veya Kaset Döşemeler", title: "Kirişli veya Kaset Döşemeler" },
      {
        value: "2",
        expression: "Tek Doğrultulu Dişli Döşemeler (Nervür)",
        title: "Tek Doğrultulu Dişli Döşemeler (Nervür)",
        selectionEnableFunc: "selectionEnableFunc_SlabTypeNervur",
      },
      { value: "3", expression: "Kirişsiz Döşeme (Mantar)", title: "Kirişsiz Döşeme (Mantar)" },
    ],
  },
  {
    index: 11,
    xmlId: 1,
    name: "DIA_TYPE",
    title: "Diyafram Tipi",
    type: "selection",
    aim: "Rijit diyafram modelleme yöntemini seçiniz.",
    dirtyPages: [],
    options: [
      {
        value: "0",
        expression: "Yarı Rijit Diyafram",
        title: "Yarı Rijit Diyafram (Döşemeler ile birlikte analiz modeli)",
      },
      {
        value: "1",
        expression: "Tam Rijit Diyafram",
        title: "Tam Rijit Diyafram (Matematiksel rijit diyafram modeli)",
        selectionEnableFunc: "selectionEnableFunc_TamRijitDiyafram",
      },
    ],
  },
  {
    index: 12,
    xmlId: 2,
    name: "SUNEKLIK",
    title: "Süneklik Düzeyi",
    type: "selection",
    aim: "Yapı süneklik düzeyini seçiniz.",
    dirtyPages: [],
    options: [
      {
        value: "1",
        expression: "Yüksek",
        title: "YÜKSEK",
        selectionEnableFunc: "selectionEnableFunc_YuksekSuneklik",
      },
      {
        value: "2",
        expression: "Karma",
        title: "KARMA",
        selectionEnableFunc: "selectionEnableFunc_KarmaSuneklik",
      },
      {
        value: "0",
        expression: "Sınırlı",
        title: "SINIRLI",
        selectionEnableFunc: "selectionEnableFunc_SinirliSuneklik",
      },
    ],
  },
  {
    index: 13,
    xmlId: 4,
    name: "tmp_TABLE_4_1_A1",
    title: "R Katsayısı - X",
    type: "table",
    aim: "X yönünde kullanılan taşıyıcı sistem tipini seçiniz.",
    caption: "Tablo 4.1 A1 – Süneklik Düzeyi Yüksek Betonarme Taşıyıcı Sistemler",
    isTemplate: true,
    visibilityCondition: "alwaysHidden",
    columnEnableFunc: "cellEnableFunc_TABLE_4_1_A1",
    dirtyPages: [],
    options: TBDY_TABLE_4_1_A1_OPTIONS,
  },
  {
    index: 14,
    xmlId: 4,
    name: "TABLE_4_1_A1_X",
    title: "R Katsayısı - X",
    type: "table",
    aim: "X yönünde kullanılan taşıyıcı sistem tipini seçiniz.",
    caption: "Tablo 4.1 A1 – Süneklik Düzeyi Yüksek Betonarme Taşıyıcı Sistemler (X Yönü)",
    implementsTemplate: "tmp_TABLE_4_1_A1",
    visibilityCondition: "betonarme_yuksek_suneklik",
    columnEnableFunc: "cellEnableFunc_TABLE_4_1_A1",
    dirtyPages: [],
    options: TBDY_TABLE_4_1_A1_OPTIONS,
  },
  {
    index: 15,
    xmlId: 4,
    name: "TABLE_4_1_A1_Y",
    title: "R Katsayısı - Y",
    type: "table",
    aim: "Y yönünde kullanılan taşıyıcı sistem tipini seçiniz.",
    caption: "Tablo 4.1 A1 – Süneklik Düzeyi Yüksek Betonarme Taşıyıcı Sistemler (Y Yönü)",
    implementsTemplate: "tmp_TABLE_4_1_A1",
    visibilityCondition: "betonarme_yuksek_suneklik",
    columnEnableFunc: "cellEnableFunc_TABLE_4_1_A1",
    dirtyPages: [],
    options: TBDY_TABLE_4_1_A1_OPTIONS,
  },
  {
    index: 16,
    xmlId: 4,
    name: "tmp_TABLE_4_1_A2",
    title: "R Katsayısı - Y",
    type: "table",
    aim: "X yönünde kullanılan taşıyıcı sistem tipini seçiniz.",
    caption: "Tablo 4.1 A2 – Süneklik Düzeyi Karma Betonarme Taşıyıcı Sistemler",
    isTemplate: true,
    visibilityCondition: "alwaysHidden",
    columnEnableFunc: "cellEnableFunc_TABLE_4_1_A2",
    dirtyPages: [],
    options: TBDY_TABLE_4_1_A2_OPTIONS,
  },
  {
    index: 17,
    xmlId: 4,
    name: "TABLE_4_1_A2_X",
    title: "R Katsayısı - X",
    type: "table",
    aim: "X yönünde kullanılan taşıyıcı sistem tipini seçiniz.",
    caption: "Tablo 4.1 A2 – Süneklik Düzeyi Karma Betonarme Taşıyıcı Sistemler (X Yönü)",
    implementsTemplate: "tmp_TABLE_4_1_A2",
    visibilityCondition: "betonarme_karma_suneklik",
    columnEnableFunc: "cellEnableFunc_TABLE_4_1_A2",
    dirtyPages: [],
    options: TBDY_TABLE_4_1_A2_OPTIONS,
  },
  {
    index: 18,
    xmlId: 4,
    name: "TABLE_4_1_A2_Y",
    title: "R Katsayısı - Y",
    type: "table",
    aim: "Y yönünde kullanılan taşıyıcı sistem tipini seçiniz.",
    caption: "Tablo 4.1 A2 – Süneklik Düzeyi Karma Betonarme Taşıyıcı Sistemler (Y Yönü)",
    implementsTemplate: "tmp_TABLE_4_1_A2",
    visibilityCondition: "betonarme_karma_suneklik",
    columnEnableFunc: "cellEnableFunc_TABLE_4_1_A2",
    dirtyPages: [],
    options: TBDY_TABLE_4_1_A2_OPTIONS,
  },
  {
    index: 19,
    xmlId: 4,
    name: "tmp_TABLE_4_1_A3",
    title: "R Katsayısı - X",
    type: "table",
    aim: "X yönünde taşıyıcı sistem tipini seçiniz.",
    caption: "Tablo 4.1 A3 – Süneklik Düzeyi Sınırlı Betonarme Taşıyıcı Sistemler",
    isTemplate: true,
    visibilityCondition: "alwaysHidden",
    columnEnableFunc: "cellEnableFunc_TABLE_4_1_A3",
    dirtyPages: [],
    options: TBDY_TABLE_4_1_A3_OPTIONS,
  },
  {
    index: 20,
    xmlId: 4,
    name: "TABLE_4_1_A3_X",
    title: "R Katsayısı - X",
    type: "table",
    aim: "X yönünde taşıyıcı sistem tipini seçiniz.",
    caption: "Tablo 4.1 A3 – Süneklik Düzeyi Sınırlı Betonarme Taşıyıcı Sistemler (X Yönü)",
    implementsTemplate: "tmp_TABLE_4_1_A3",
    visibilityCondition: "betonarme_sinirli_suneklik",
    columnEnableFunc: "cellEnableFunc_TABLE_4_1_A3",
    dirtyPages: [],
    options: TBDY_TABLE_4_1_A3_OPTIONS,
  },
  {
    index: 21,
    xmlId: 4,
    name: "TABLE_4_1_A3_Y",
    title: "R Katsayısı - Y",
    type: "table",
    aim: "Y yönünde taşıyıcı sistem tipini seçiniz.",
    caption: "Tablo 4.1 A3 – Süneklik Düzeyi Sınırlı Betonarme Taşıyıcı Sistemler (Y Yönü)",
    implementsTemplate: "tmp_TABLE_4_1_A3",
    visibilityCondition: "betonarme_sinirli_suneklik",
    columnEnableFunc: "cellEnableFunc_TABLE_4_1_A3",
    dirtyPages: [],
    options: TBDY_TABLE_4_1_A3_OPTIONS,
  },
  {
    index: 22,
    xmlId: 4,
    name: "tmp_TABLE_4_1_C1",
    title: "R Katsayısı - X",
    type: "table",
    aim: "X yönünde kullanılan taşıyıcı sistem tipini seçiniz.",
    caption: "Tablo 4.1 C1 – Süneklik Düzeyi Yüksek Çelik Taşıyıcı Sistemler",
    isTemplate: true,
    visibilityCondition: "alwaysHidden",
    columnEnableFunc: "cellEnableFunc_TABLE_4_1_C1",
    dirtyPages: [],
    options: TBDY_TABLE_4_1_C1_OPTIONS,
  },
  {
    index: 23,
    xmlId: 4,
    name: "TABLE_4_1_C1_X",
    title: "R Katsayısı - X",
    type: "table",
    aim: "X yönünde kullanılan taşıyıcı sistem tipini seçiniz.",
    caption: "Tablo 4.1 C1 – Süneklik Düzeyi Yüksek Çelik Taşıyıcı Sistemler (X Yönü)",
    implementsTemplate: "tmp_TABLE_4_1_C1",
    visibilityCondition: "celik_yuksek_suneklik",
    columnEnableFunc: "cellEnableFunc_TABLE_4_1_C1",
    dirtyPages: [],
    options: TBDY_TABLE_4_1_C1_OPTIONS,
  },
  {
    index: 24,
    xmlId: 4,
    name: "TABLE_4_1_C1_Y",
    title: "R Katsayısı - Y",
    type: "table",
    aim: "Y yönünde kullanılan taşıyıcı sistem tipini seçiniz.",
    caption: "Tablo 4.1 C1 – Süneklik Düzeyi Yüksek Çelik Taşıyıcı Sistemler (Y Yönü)",
    implementsTemplate: "tmp_TABLE_4_1_C1",
    visibilityCondition: "celik_yuksek_suneklik",
    columnEnableFunc: "cellEnableFunc_TABLE_4_1_C1",
    dirtyPages: [],
    options: TBDY_TABLE_4_1_C1_OPTIONS,
  },
  {
    index: 25,
    xmlId: 4,
    name: "tmp_TABLE_4_1_C2",
    title: "R Katsayısı - X",
    type: "table",
    aim: "X yönünde kullanılan taşıyıcı sistem tipini seçiniz.",
    caption: "Tablo 4.1 C2 – Süneklik Düzeyi Karma Çelik Taşıyıcı Sistemler",
    isTemplate: true,
    visibilityCondition: "alwaysHidden",
    columnEnableFunc: "cellEnableFunc_TABLE_4_1_C2",
    dirtyPages: [],
    options: TBDY_TABLE_4_1_C2_OPTIONS,
  },
  {
    index: 26,
    xmlId: 4,
    name: "TABLE_4_1_C2_X",
    title: "R Katsayısı - X",
    type: "table",
    aim: "X yönünde kullanılan taşıyıcı sistem tipini seçiniz.",
    caption: "Tablo 4.1 C2 – Süneklik Düzeyi Karma Çelik Taşıyıcı Sistemler (X Yönü)",
    implementsTemplate: "tmp_TABLE_4_1_C2",
    visibilityCondition: "celik_karma_suneklik",
    columnEnableFunc: "cellEnableFunc_TABLE_4_1_C2",
    dirtyPages: [],
    options: TBDY_TABLE_4_1_C2_OPTIONS,
  },
  {
    index: 27,
    xmlId: 4,
    name: "TABLE_4_1_C2_Y",
    title: "R Katsayısı - Y",
    type: "table",
    aim: "Y yönünde kullanılan taşıyıcı sistem tipini seçiniz.",
    caption: "Tablo 4.1 C2 – Süneklik Düzeyi Karma Çelik Taşıyıcı Sistemler (Y Yönü)",
    implementsTemplate: "tmp_TABLE_4_1_C2",
    visibilityCondition: "celik_karma_suneklik",
    columnEnableFunc: "cellEnableFunc_TABLE_4_1_C2",
    dirtyPages: [],
    options: TBDY_TABLE_4_1_C2_OPTIONS,
  },
  {
    index: 28,
    xmlId: 4,
    name: "tmp_TABLE_4_1_C3",
    title: "R Katsayısı - X",
    type: "table",
    aim: "X yönünde taşıyıcı tipini seçiniz.",
    caption: "Tablo 4.1 C3 – Süneklik Düzeyi Sınırlı Çelik Taşıyıcı Sistemler",
    isTemplate: true,
    visibilityCondition: "alwaysHidden",
    columnEnableFunc: "cellEnableFunc_TABLE_4_1_C3",
    dirtyPages: [],
    options: TBDY_TABLE_4_1_C3_OPTIONS,
  },
  {
    index: 29,
    xmlId: 4,
    name: "TABLE_4_1_C3_X",
    title: "R Katsayısı - X",
    type: "table",
    aim: "X yönünde taşıyıcı tipini seçiniz.",
    caption: "Tablo 4.1 C3 – Süneklik Düzeyi Sınırlı Çelik Taşıyıcı Sistemler (X Yönü)",
    implementsTemplate: "tmp_TABLE_4_1_C3",
    visibilityCondition: "celik_sinirli_suneklik",
    columnEnableFunc: "cellEnableFunc_TABLE_4_1_C3",
    dirtyPages: [],
    options: TBDY_TABLE_4_1_C3_OPTIONS,
  },
  {
    index: 30,
    xmlId: 4,
    name: "TABLE_4_1_C3_Y",
    title: "R Katsayısı - Y",
    type: "table",
    aim: "Y yönünde taşıyıcı tipini seçiniz.",
    caption: "Tablo 4.1 C3 – Süneklik Düzeyi Sınırlı Çelik Taşıyıcı Sistemler (Y Yönü)",
    implementsTemplate: "tmp_TABLE_4_1_C3",
    visibilityCondition: "celik_sinirli_suneklik",
    columnEnableFunc: "cellEnableFunc_TABLE_4_1_C3",
    dirtyPages: [],
    options: TBDY_TABLE_4_1_C3_OPTIONS,
  },
  {
    index: 31,
    xmlId: 6,
    name: "save",
    title: "Sonuç",
    type: "summary",
    aim: "Belirlediğiniz TBDY 2018 parametrelerini projeye uygulamak için Kaydet'e tıklayınız.",
    dirtyPages: [],
  },
];

export const TBDY_NODE_BY_NAME: Readonly<Record<TbdyWizardNodeName, TbdyWizardNodeSpec>> =
  TBDY_WIZARD_NODES.reduce(
    (acc, node) => {
      acc[node.name] = node;
      return acc;
    },
    {} as Record<TbdyWizardNodeName, TbdyWizardNodeSpec>,
  );

export interface TbdyWizardPageSelection {
  readonly id: string;
  readonly expression: string;
  readonly scenario?: string;
  readonly params?: Readonly<Record<string, number | string>>;
}

export interface TbdyMapParameters {
  readonly latitude: number;
  readonly longitude: number;
  readonly ss: number;
  readonly s1: number;
  readonly fs?: number;
  readonly f1?: number;
  readonly sds?: number;
  readonly sd1?: number;
  readonly pga?: number;
  readonly pgv?: number;
  readonly sdsDd2?: number;
  readonly sd1Dd2?: number;
}

export interface TbdyWizardState {
  readonly mode: TbdyWizardMode;
  readonly currentPageName: TbdyWizardNodeName;
  readonly selections: Readonly<Partial<Record<TbdyWizardNodeName, TbdyWizardPageSelection>>>;
  readonly keptCoordinates: { readonly latitude: number; readonly longitude: number } | null;
}

export interface TbdyWizardSelectionV2 {
  readonly mode: TbdyWizardMode;
  readonly dyhd: TbdyDyhdLevel | null;
  readonly soilClass: TbdySoilClass | null;
  readonly latitude: number | null;
  readonly longitude: number | null;
  readonly ss: number | null;
  readonly s1: number | null;
  readonly fs: number | null;
  readonly f1: number | null;
  readonly sds: number | null;
  readonly sd1: number | null;
  readonly bks: TbdyBksClass | null;
  readonly importanceI: number | null;
  readonly dts: TbdyDtsClass | null;
  readonly buildingHeightHnM: number | null;
  readonly bys: TbdyBysClass | null;
  readonly performanceScenario: string | null;
  readonly buildingSystemType: "concrete" | "steel" | "composite" | null;
  readonly slabType: "beamOrWaffle" | "ribbed" | "flatSlab" | null;
  readonly diaphragmMode: "semiRigid" | "rigid" | null;
  readonly ductilityLevel: "high" | "mixed" | "limited" | null;
  readonly systemCodeX: string | null;
  readonly systemCodeY: string | null;
  readonly rCoefficientX: number | null;
  readonly dCoefficientX: number | null;
  readonly rCoefficientY: number | null;
  readonly dCoefficientY: number | null;
  readonly completed: boolean;
}
