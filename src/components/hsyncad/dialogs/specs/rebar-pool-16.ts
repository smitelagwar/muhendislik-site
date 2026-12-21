import {
  knownFact,
  type RebarPoolTabKey,
  type RebarPoolTabV2,
  type RebarPoolV2,
} from "../../../../lib/hsyncad/document-v2";
import type {
  DialogRecordValues,
  DialogSelectOption,
  DialogSpec,
  DialogTabSpec,
  FieldSpec,
} from "../dialog-spec";

/**
 * Donatı Seçimi (Çap Havuzu) — 16 Sekmeli Gerçek Atlas Şeması
 * Kaynak: `08-malzeme-donati-secimi-parametreler/03-donati-secimi-16-sekme.json`
 *
 * - 16 sekmenin tamamı gerçek ideCAD 11.28 ListBox #103 sırasıyla tanımlıdır.
 * - 17 standart SI çapı (Ø8 .. Ø50) ve cm² kesit alanları Atlas tablosundan birebir alınmıştır.
 * - `buildAdr057RebarPoolPatch()` tek-tık saha 3-çap (Ø8 / Ø10 / Ø14) reçetesini üretir.
 */

export interface RebarDiameterCatalogEntry {
  readonly name: string;
  readonly diameterMm: number;
  readonly areaCm2: number;
  readonly standard: "SI";
}

export const SI_REBAR_DIAMETER_CATALOG: readonly RebarDiameterCatalogEntry[] = [
  { name: "8", diameterMm: 8, areaCm2: 0.502655, standard: "SI" },
  { name: "10", diameterMm: 10, areaCm2: 0.785398, standard: "SI" },
  { name: "12", diameterMm: 12, areaCm2: 1.130973, standard: "SI" },
  { name: "14", diameterMm: 14, areaCm2: 1.53938, standard: "SI" },
  { name: "16", diameterMm: 16, areaCm2: 2.010619, standard: "SI" },
  { name: "18", diameterMm: 18, areaCm2: 2.54469, standard: "SI" },
  { name: "20", diameterMm: 20, areaCm2: 3.141593, standard: "SI" },
  { name: "22", diameterMm: 22, areaCm2: 3.801327, standard: "SI" },
  { name: "24", diameterMm: 24, areaCm2: 4.523893, standard: "SI" },
  { name: "25", diameterMm: 25, areaCm2: 4.908739, standard: "SI" },
  { name: "26", diameterMm: 26, areaCm2: 5.309292, standard: "SI" },
  { name: "28", diameterMm: 28, areaCm2: 6.157522, standard: "SI" },
  { name: "30", diameterMm: 30, areaCm2: 7.068583, standard: "SI" },
  { name: "32", diameterMm: 32, areaCm2: 8.042477, standard: "SI" },
  { name: "36", diameterMm: 36, areaCm2: 10.17876, standard: "SI" },
  { name: "40", diameterMm: 40, areaCm2: 12.566371, standard: "SI" },
  { name: "50", diameterMm: 50, areaCm2: 19.634954, standard: "SI" },
];

export type RebarPoolAtlasTabId =
  | "donati-tipleri"
  | "kolon"
  | "kiris"
  | "perde"
  | "subasman-perdesi"
  | "doseme"
  | "nervur-kaset"
  | "surekli-temel"
  | "radye-temel"
  | "tekil-temel"
  | "temel-bag-kirisi"
  | "merdiven"
  | "kabuk"
  | "kazik"
  | "istinat-duvari"
  | "kuyu-temel";

export interface RebarPoolAtlasTabMeta {
  readonly id: RebarPoolAtlasTabId;
  readonly label: string;
  readonly documentTabKey: RebarPoolTabKey | null;
  readonly roleColumns: readonly string[];
  readonly defaultMainDiametersMm: readonly number[];
  readonly defaultStirrupDiaMm: number;
  readonly defaultMaxSpacingM: number;
}

export const REBAR_POOL_16_TABS_META: readonly RebarPoolAtlasTabMeta[] = [
  {
    id: "donati-tipleri",
    label: "Donatı Tipleri",
    documentTabKey: null,
    roleColumns: ["Donatı adı", "Çap [mm]", "Alan [cm²]", "Tip"],
    defaultMainDiametersMm: [8, 10, 12, 14, 16, 18, 20],
    defaultStirrupDiaMm: 8,
    defaultMaxSpacingM: 0.2,
  },
  {
    id: "kolon",
    label: "Kolon",
    documentTabKey: "column",
    roleColumns: ["Majör", "Minör", "Etriye"],
    defaultMainDiametersMm: [14, 16, 18, 20],
    defaultStirrupDiaMm: 8,
    defaultMaxSpacingM: 0.2,
  },
  {
    id: "kiris",
    label: "Kiriş",
    documentTabKey: "beam",
    roleColumns: ["Üst donatı", "Alt donatı", "Pilye", "İlave donatı", "Etriye", "Çapraz", "Çapraz etriye"],
    defaultMainDiametersMm: [12, 14, 16],
    defaultStirrupDiaMm: 8,
    defaultMaxSpacingM: 0.2,
  },
  {
    id: "perde",
    label: "Perde",
    documentTabKey: "shearWall",
    roleColumns: ["Boyuna", "Başlık düşey", "Etriye", "Başlık etriyesi"],
    defaultMainDiametersMm: [10, 12, 14, 16],
    defaultStirrupDiaMm: 8,
    defaultMaxSpacingM: 0.25,
  },
  {
    id: "subasman-perdesi",
    label: "Subasman Perdesi",
    documentTabKey: "couplingBeam",
    roleColumns: ["Boyuna", "Etriye"],
    defaultMainDiametersMm: [10, 12, 14],
    defaultStirrupDiaMm: 8,
    defaultMaxSpacingM: 0.25,
  },
  {
    id: "doseme",
    label: "Döşeme",
    documentTabKey: "slab",
    roleColumns: ["Üst donatı", "Alt donatı", "Pilye", "İlave donatı"],
    defaultMainDiametersMm: [8, 10, 12],
    defaultStirrupDiaMm: 8,
    defaultMaxSpacingM: 0.2,
  },
  {
    id: "nervur-kaset",
    label: "Nervür-Kaset",
    documentTabKey: "ribbedSlab",
    roleColumns: ["Üst donatı", "Alt donatı", "Pilye", "İlave donatı", "Etriye", "Dağıtma"],
    defaultMainDiametersMm: [10, 12, 14],
    defaultStirrupDiaMm: 8,
    defaultMaxSpacingM: 0.2,
  },
  {
    id: "surekli-temel",
    label: "Sürekli Temel",
    documentTabKey: "continuousFoundation",
    roleColumns: ["Üst donatı", "Alt donatı", "Pilye", "Gövde", "İlave donatı", "Etriye", "Ampatman"],
    defaultMainDiametersMm: [12, 14, 16],
    defaultStirrupDiaMm: 8,
    defaultMaxSpacingM: 0.2,
  },
  {
    id: "radye-temel",
    label: "Radye Temel",
    documentTabKey: "raft",
    roleColumns: ["Alt donatı", "Üst donatı", "Pilye", "İlave donatı"],
    defaultMainDiametersMm: [12, 14, 16, 18],
    defaultStirrupDiaMm: 10,
    defaultMaxSpacingM: 0.2,
  },
  {
    id: "tekil-temel",
    label: "Tekil Temel",
    documentTabKey: "isolatedFoundation",
    roleColumns: ["Donatı"],
    defaultMainDiametersMm: [12, 14, 16],
    defaultStirrupDiaMm: 8,
    defaultMaxSpacingM: 0.2,
  },
  {
    id: "temel-bag-kirisi",
    label: "Temel Bağ Kirişi",
    documentTabKey: "tieBeam",
    roleColumns: ["Üst donatı", "Alt donatı", "Pilye", "İlave donatı", "Etriye"],
    defaultMainDiametersMm: [12, 14],
    defaultStirrupDiaMm: 8,
    defaultMaxSpacingM: 0.2,
  },
  {
    id: "merdiven",
    label: "Merdiven",
    documentTabKey: "stair",
    roleColumns: ["Üst donatı", "Alt donatı", "İlave donatı"],
    defaultMainDiametersMm: [10, 12, 14],
    defaultStirrupDiaMm: 8,
    defaultMaxSpacingM: 0.2,
  },
  {
    id: "kabuk",
    label: "Kabuk",
    documentTabKey: "bandBeam",
    roleColumns: ["Donatı"],
    defaultMainDiametersMm: [10, 12, 14],
    defaultStirrupDiaMm: 8,
    defaultMaxSpacingM: 0.2,
  },
  {
    id: "kazik",
    label: "Kazık",
    documentTabKey: "pile",
    roleColumns: ["Boyuna", "Spiral"],
    defaultMainDiametersMm: [14, 16, 18, 20],
    defaultStirrupDiaMm: 10,
    defaultMaxSpacingM: 0.15,
  },
  {
    id: "istinat-duvari",
    label: "İstinat Duvarı",
    documentTabKey: "retainingWall",
    roleColumns: ["Taban diş en.", "Taban diş etr", "Konsol düşey", "Enine", "Papuç üstü", "Papuç altı"],
    defaultMainDiametersMm: [12, 14, 16],
    defaultStirrupDiaMm: 8,
    defaultMaxSpacingM: 0.2,
  },
  {
    id: "kuyu-temel",
    label: "Kuyu Temel",
    documentTabKey: "openingRebar",
    roleColumns: ["Temel", "Konsollar", "Enine"],
    defaultMainDiametersMm: [12, 14],
    defaultStirrupDiaMm: 8,
    defaultMaxSpacingM: 0.2,
  },
];

const STIRRUP_DIA_OPTIONS: readonly DialogSelectOption[] = [
  { value: "8", label: "Ø8" },
  { value: "10", label: "Ø10" },
  { value: "12", label: "Ø12" },
];

const STANDARD_SET_OPTIONS: readonly DialogSelectOption[] = [
  { value: "SI", label: "SI Donatıları (Ø8–Ø50, Türkiye / Avrupa)" },
  { value: "US_METRIC", label: "US Metrik Donatıları" },
  { value: "US", label: "US Donatıları (#3–#18)" },
  { value: "CA", label: "Kanada Donatıları" },
  { value: "AU", label: "Avustralya Donatıları" },
];

function buildMemberRebarTab(meta: RebarPoolAtlasTabMeta): DialogTabSpec {
  const fields: FieldSpec[] = [
    {
      id: `${meta.id}__banner`,
      label: `${meta.label} Çap Havuzu`,
      kind: "infoBanner",
      tone: "info",
      message: `Aktif donatı rolleri: ${meta.roleColumns.join(", ")}. İzinli çapları virgülle (mm) veya ADR-057 3-çap (Ø8/Ø10/Ø14) tek-tık reçetesiyle güncelleyebilirsiniz.`,
    },
    {
      id: `${meta.id}__allowedDiametersText`,
      label: "İzin Verilen Boyuna/Ana Çaplar (mm)",
      kind: "text",
      controlId: 4405,
      placeholder: "Örn. 8, 10, 14",
      description: `Roller: ${meta.roleColumns.join(" · ")}`,
    },
    {
      id: `${meta.id}__preferredStirrupDiaMm`,
      label: "Tercih Edilen Etriye / Enine Çap",
      kind: "select",
      options: STIRRUP_DIA_OPTIONS,
    },
    {
      id: `${meta.id}__maxSpacingM`,
      label: "Azami Donatı / Etriye Aralığı",
      kind: "quantity",
      dimension: "length",
      unitLayer: "inputWork",
      resolveDisplayUnit: (u) => u.inputWork.section,
      decimals: 1,
      minSI: 0.05,
      maxSI: 0.4,
    },
    {
      id: `${meta.id}__matrixPreview`,
      label: `${meta.label} Çap Matrisi`,
      kind: "table",
      controlId: 4405,
      columns: [
        { key: "diameter", label: "Çap [mm]" },
        ...meta.roleColumns.map((col, idx) => ({
          key: `role_${idx}`,
          label: col,
          cellType: "boolean" as const,
        })),
      ],
      emptyMessage: "Aktif çap matrisi bulunmuyor.",
    },
  ];

  return {
    id: meta.id,
    label: meta.label,
    fields,
  };
}

const DONATI_TIPLERI_TAB: DialogTabSpec = {
  id: "donati-tipleri",
  label: "Donatı Tipleri",
  fields: [
    {
      id: "adr057RecipeInfo",
      label: "ADR-057 Saha 3-Çap Reçetesi",
      kind: "infoBanner",
      tone: "accent",
      message:
        "Şantiye fire ve işçilik optimizasyonu için Ø8 (etriye/çiroz), Ø10 (döşeme/dağıtma) ve Ø14 (kolon/kiriş/perde/radye/merdiven ana donatı) tek-tık reçetesi desteklenir.",
    },
    {
      id: "rebarStandardSet",
      label: "Donatı Standardı Seti",
      kind: "select",
      controlId: 4393,
      options: STANDARD_SET_OPTIONS,
    },
    {
      id: "applyAdr057Preset",
      label: "ADR-057 Tek-Tık Saha 3-Çap Reçetesini (Ø8 / Ø10 / Ø14) Uygula",
      kind: "checkbox",
      description:
        "Onaylandığında tüm betonarme eleman sekmelerine saha 3-çap (Ø8/Ø10/Ø14) havuzu uygulanır.",
    },
    {
      id: "catalogTable",
      label: "SI Donatı Çap Kataloğu (17 Çap)",
      kind: "table",
      controlId: 4405,
      columns: [
        { key: "name", label: "Donatı adı" },
        { key: "diameterMm", label: "Çap [mm]", cellType: "number" },
        { key: "areaCm2", label: "Alan [cm²]", cellType: "number" },
        { key: "standard", label: "Tip" },
      ],
    },
  ],
};

export const REBAR_POOL_16_DIALOG_SPEC: DialogSpec = {
  id: "rebar-pool-16",
  title: "Donatı Seçimi",
  subtitle: "16 Sekmeli Çap Havuzu & ADR-057 Saha 3-Çap Reçetesi (03-donati-secimi-16-sekme.json)",
  defaultSize: "xl",
  supportsFavorites: true,
  tabs: [
    DONATI_TIPLERI_TAB,
    ...REBAR_POOL_16_TABS_META.slice(1).map(buildMemberRebarTab),
  ],
};

export interface Adr057RebarPoolPatch {
  readonly recipeId: "adr-057-field-3-diameters";
  readonly label: string;
  readonly diametersMm: readonly [8, 10, 14];
  readonly dialogPatch: DialogRecordValues;
  readonly rebarPoolTabs: Record<RebarPoolTabKey, RebarPoolTabV2>;
}

/**
 * ADR-057 tek-tık saha 3-çap (Ø8 / Ø10 / Ø14) reçete yardımcısı.
 * Şantiye donatı çeşitliliğini Ø8 (etriye/döşeme), Ø10 (döşeme/perde gövde),
 * Ø14 (kolon/kiriş/perde başlık/radye/merdiven ana boyuna) setinde sabitler.
 */
export function buildAdr057RebarPoolPatch(): Adr057RebarPoolPatch {
  const makeTab = (
    diameters: number[],
    stirrupDiaMm: number,
    maxSpacingM: number,
  ): RebarPoolTabV2 => ({
    allowedDiametersMm: knownFact(diameters, "profile", "accepted", ["adr-057"]),
    preferredStirrupDiaMm: knownFact(stirrupDiaMm, "profile", "accepted", ["adr-057"]),
    maxSpacingM: knownFact(maxSpacingM, "profile", "accepted", ["adr-057"]),
  });

  const rebarPoolTabs: Record<RebarPoolTabKey, RebarPoolTabV2> = {
    column: makeTab([8, 10, 14], 8, 0.2),
    beam: makeTab([8, 10, 14], 8, 0.2),
    shearWall: makeTab([8, 10, 14], 8, 0.25),
    couplingBeam: makeTab([8, 10, 14], 8, 0.15),
    slab: makeTab([8, 10], 8, 0.2),
    ribbedSlab: makeTab([8, 10, 14], 8, 0.2),
    waffleSlab: makeTab([8, 10, 14], 8, 0.2),
    raft: makeTab([10, 14], 10, 0.2),
    continuousFoundation: makeTab([8, 10, 14], 8, 0.2),
    isolatedFoundation: makeTab([10, 14], 8, 0.2),
    tieBeam: makeTab([8, 10, 14], 8, 0.2),
    stair: makeTab([10, 14], 8, 0.2),
    retainingWall: makeTab([8, 10, 14], 8, 0.2),
    pile: makeTab([10, 14], 10, 0.15),
    bandBeam: makeTab([8, 10, 14], 8, 0.2),
    openingRebar: makeTab([10, 14], 8, 0.15),
  };

  const dialogPatch: DialogRecordValues = {
    rebarStandardSet: "SI",
    applyAdr057Preset: true,
  };

  for (const meta of REBAR_POOL_16_TABS_META) {
    if (!meta.documentTabKey) {
      continue;
    }
    const tab = rebarPoolTabs[meta.documentTabKey];
    const dias = tab.allowedDiametersMm.value ?? [8, 10, 14];
    dialogPatch[`${meta.id}__allowedDiametersText`] = dias.join(", ");
    dialogPatch[`${meta.id}__preferredStirrupDiaMm`] = String(tab.preferredStirrupDiaMm.value ?? 8);
    dialogPatch[`${meta.id}__maxSpacingM`] = tab.maxSpacingM.value ?? 0.2;
  }

  return {
    recipeId: "adr-057-field-3-diameters",
    label: "ADR-057 Saha 3-Çap Reçetesi (Ø8 / Ø10 / Ø14)",
    diametersMm: [8, 10, 14],
    dialogPatch,
    rebarPoolTabs,
  };
}

export function parseDiameterListText(raw: string): number[] {
  const validSet = new Set(SI_REBAR_DIAMETER_CATALOG.map((c) => c.diameterMm));
  const parsed = raw
    .split(/[,;\s/]+/)
    .map((token) => Number(token.replace(/[^\d.]/g, "")))
    .filter((n) => Number.isFinite(n) && validSet.has(n));
  return Array.from(new Set(parsed)).sort((a, b) => a - b);
}

function buildMatrixRowsForTab(
  meta: RebarPoolAtlasTabMeta,
  allowedDiameters: readonly number[],
  stirrupDiaMm: number,
): Array<Record<string, unknown>> {
  const allowedSet = new Set(allowedDiameters);
  return SI_REBAR_DIAMETER_CATALOG.slice(0, 7).map((entry) => {
    const row: Record<string, unknown> = {
      id: `${meta.id}-${entry.diameterMm}`,
      diameter: `Ø${entry.diameterMm}`,
    };
    meta.roleColumns.forEach((colLabel, idx) => {
      const lower = colLabel.toLocaleLowerCase("tr-TR");
      const isStirrupCol = lower.includes("etriye") || lower.includes("spiral") || lower.includes("etr");
      row[`role_${idx}`] = isStirrupCol
        ? entry.diameterMm === stirrupDiaMm
        : allowedSet.has(entry.diameterMm);
    });
    return row;
  });
}

export function rebarPoolToDialogRecord(pool: RebarPoolV2): DialogRecordValues {
  const record: DialogRecordValues = {
    rebarStandardSet: "SI",
    applyAdr057Preset: false,
    catalogTable: SI_REBAR_DIAMETER_CATALOG.map((entry) => ({
      id: `si-${entry.diameterMm}`,
      name: entry.name,
      diameterMm: entry.diameterMm,
      areaCm2: entry.areaCm2,
      standard: entry.standard,
    })),
  };

  for (const meta of REBAR_POOL_16_TABS_META) {
    if (!meta.documentTabKey) {
      continue;
    }
    const tab = pool.tabs[meta.documentTabKey];
    const allowed = tab.allowedDiametersMm.value ?? [...meta.defaultMainDiametersMm];
    const stirrup = tab.preferredStirrupDiaMm.value ?? meta.defaultStirrupDiaMm;
    const maxSpacing = tab.maxSpacingM.value ?? meta.defaultMaxSpacingM;

    record[`${meta.id}__allowedDiametersText`] = allowed.join(", ");
    record[`${meta.id}__preferredStirrupDiaMm`] = String(stirrup);
    record[`${meta.id}__maxSpacingM`] = maxSpacing;
    record[`${meta.id}__matrixPreview`] = buildMatrixRowsForTab(meta, allowed, stirrup);
  }

  return record;
}

export function applyRebarPoolDialogPatch(
  pool: RebarPoolV2,
  patch: DialogRecordValues,
): RebarPoolV2 {
  const nextPool: RebarPoolV2 = structuredClone(pool);

  if (patch.applyAdr057Preset === true) {
    const adr = buildAdr057RebarPoolPatch();
    nextPool.tabs = structuredClone(adr.rebarPoolTabs);
  }

  for (const meta of REBAR_POOL_16_TABS_META) {
    if (!meta.documentTabKey) {
      continue;
    }
    const target = nextPool.tabs[meta.documentTabKey];
    const diasKey = `${meta.id}__allowedDiametersText`;
    if (typeof patch[diasKey] === "string") {
      const parsed = parseDiameterListText(patch[diasKey]);
      if (parsed.length > 0) {
        target.allowedDiametersMm = knownFact(parsed, "user", "accepted", ["dialog:rebar-pool-16"]);
      }
    }
    const stirrupKey = `${meta.id}__preferredStirrupDiaMm`;
    if (patch[stirrupKey] !== undefined) {
      const stirrupNum = Number(patch[stirrupKey]);
      if (Number.isFinite(stirrupNum) && stirrupNum > 0) {
        target.preferredStirrupDiaMm = knownFact(stirrupNum, "user", "accepted", [
          "dialog:rebar-pool-16",
        ]);
      }
    }
    const spacingKey = `${meta.id}__maxSpacingM`;
    if (typeof patch[spacingKey] === "number" && Number.isFinite(patch[spacingKey])) {
      target.maxSpacingM = knownFact(patch[spacingKey], "user", "accepted", [
        "dialog:rebar-pool-16",
      ]);
    }
  }

  return nextPool;
}
