import {
  type CommandBus,
  type ContinuousFoundationV2,
} from "../../../../lib/hsyncad/document-v2";
import {
  DEFAULT_CONTINUOUS_FOOTING_AMPATMAN_M,
  DEFAULT_CONTINUOUS_FOOTING_HEIGHT_M,
  DEFAULT_CONTINUOUS_FOOTING_WIDTH_M,
} from "../../../../lib/hsyncad/modeling/foundations-and-stairs";
import {
  compileDialogCommitPatch,
  type DialogRecordValues,
  type DialogSelectOption,
  type DialogSessionState,
  type DialogSpec,
} from "../dialog-spec";

/**
 * Sürekli Temel Ayarları — 5 Sekmeli Gerçek Görsel Atlas Şeması (`07-surekli-temel-ayarlari.json`)
 *
 * Birebir 5 Sekme:
 *  1. Genel Ayarlar (`10180` adı, `10120` genişlik b, `10110` yükseklik h, `10460` kot, kaçıklık, pabuç H1/H2, sağ/sol ampatman)
 *  2. Yazılar (`10300/10310`, `10560`)
 *  3. Statik (`2258` malzeme, pilye `10621/10500/10470`, ana/etriye donatı, birleşim `1279..1293`)
 *  4. Yükler (`10580` duvar yükü, `3943` otomatik duvar yüksekliği)
 *  5. Yapı Bileşenleri (`1569`, `10050`)
 */

export const CONTINUOUS_FOOTING_REBAR_OPTIONS: readonly DialogSelectOption[] = [
  { value: "8", label: "Ø8" },
  { value: "10", label: "Ø10" },
  { value: "12", label: "Ø12" },
  { value: "14", label: "Ø14 (ADR-057 büro standardı)" },
  { value: "16", label: "Ø16" },
  { value: "18", label: "Ø18" },
];

export const CONTINUOUS_WALL_LOAD_10580_OPTIONS: readonly DialogSelectOption[] = [
  { value: "tugla19", label: "19 cm tuğla (0.32 tf/m²)" },
  { value: "tugla13", label: "13 cm tuğla (0.25 tf/m²)" },
  { value: "gazbeton18", label: "18 cm gaz beton duvar (0.13045 tf/m²)" },
  { value: "custom", label: "Kullanıcı Tanımlı (0.325 tf/m²)" },
];

const CONTINUOUS_ADD_COMPONENT_CHILD_SPEC: DialogSpec = {
  id: "add-structural-component",
  title: "Yapı Bileşeni Ekle",
  subtitle: "Sürekli temele bağlı grobeton veya yalıtım bileşeni",
  defaultSize: "sm",
  tabs: [
    {
      id: "main",
      label: "Bileşen",
      fields: [
        { id: "componentName", label: "Bileşen Adı", kind: "text", placeholder: "Örn. Grobeton 10 cm" },
        {
          id: "componentType",
          label: "Tip",
          kind: "select",
          options: [
            { value: "Grobeton", label: "Grobeton" },
            { value: "Yalıtım", label: "Su Yalıtımı" },
          ],
        },
        { id: "proportional", label: "Orantılı metraj", kind: "checkbox" },
        { id: "qualifier", label: "Niteleyici", kind: "text" },
      ],
    },
  ],
};

export const CONTINUOUS_FOOTING_DIALOG_SPEC: DialogSpec = {
  id: "continuous-footing-settings",
  title: "Sürekli Temel Ayarları",
  subtitle: "5 sekme · 07-surekli-temel-ayarlari.json · b, h, sağ/sol ampatman, pabuç yüksekliği, kaçıklık & donatı",
  defaultSize: "lg",
  supportsFavorites: true,
  childDialogs: {
    "add-structural-component": CONTINUOUS_ADD_COMPONENT_CHILD_SPEC,
  },
  tabs: [
    // 1. Genel Ayarlar
    {
      id: "genel-ayarlar",
      label: "Genel Ayarlar",
      fields: [
        { id: "name", label: "Temel adı", kind: "text", controlId: 10180, placeholder: "TK01" },
        {
          id: "widthM",
          label: "Genişlik (b)",
          kind: "quantity",
          controlId: 10120,
          dimension: "length",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => u.inputWork.section,
          decimals: 1,
          minSI: 0.25,
          maxSI: 4.0,
        },
        {
          id: "heightM",
          label: "Yükseklik (h)",
          kind: "quantity",
          controlId: 10110,
          dimension: "length",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => u.inputWork.section,
          decimals: 1,
          minSI: 0.3,
          maxSI: 3.0,
        },
        {
          id: "topOffsetM",
          label: "Kot",
          kind: "quantity",
          controlId: 10460,
          dimension: "length",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => u.inputWork.length,
          decimals: 1,
        },
        {
          id: "eccentricityMode",
          label: "Kaçıklık hizası",
          kind: "radio",
          controlId: 10150,
          options: [
            { value: "top", label: "Üst (10170)" },
            { value: "center", label: "Orta (10150)" },
            { value: "bottom", label: "Alt (10160)" },
            { value: "custom", label: "Tanımlı (10140)" },
          ],
        },
        {
          id: "eccentricityM",
          label: "Tanımlı kaçıklık",
          kind: "quantity",
          controlId: 10130,
          dimension: "length",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => u.inputWork.section,
          decimals: 1,
          visibleWhen: (v) => v.eccentricityMode === "custom",
        },
        {
          id: "ampatmanLeftM",
          label: "Üst / Sol Ampatman",
          kind: "quantity",
          controlId: 10080,
          dimension: "length",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => u.inputWork.section,
          decimals: 1,
          minSI: 0,
          maxSI: 2.0,
        },
        {
          id: "ampatmanRightM",
          label: "Alt / Sağ Ampatman",
          kind: "quantity",
          controlId: 10020,
          dimension: "length",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => u.inputWork.section,
          decimals: 1,
          minSI: 0,
          maxSI: 2.0,
        },
        {
          id: "upperFootHeight1M",
          label: "Pabuç yüksekliği Üst H1",
          kind: "quantity",
          controlId: 10100,
          dimension: "length",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => u.inputWork.section,
          decimals: 1,
          minSI: 0.1,
        },
        {
          id: "upperFootHeight2M",
          label: "Pabuç yüksekliği Üst H2",
          kind: "quantity",
          controlId: 10090,
          dimension: "length",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => u.inputWork.section,
          decimals: 1,
          minSI: 0.1,
        },
        {
          id: "lowerFootHeight1M",
          label: "Pabuç yüksekliği Alt H1",
          kind: "quantity",
          controlId: 10070,
          dimension: "length",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => u.inputWork.section,
          decimals: 1,
          minSI: 0.1,
        },
        {
          id: "lowerFootHeight2M",
          label: "Pabuç yüksekliği Alt H2",
          kind: "quantity",
          controlId: 10010,
          dimension: "length",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => u.inputWork.section,
          decimals: 1,
          minSI: 0.1,
        },
        {
          id: "lineType",
          label: "Çizgi tipi",
          kind: "select",
          controlId: 10011,
          options: [
            { value: "CONTINUOUS", label: "CONTINUOUS" },
            { value: "DASHED", label: "DASHED" },
            { value: "HIDDEN", label: "HIDDEN" },
          ],
        },
        {
          id: "textureLengthM",
          label: "Gerçek doku uzunluğu",
          kind: "quantity",
          controlId: 10171,
          dimension: "length",
          unitLayer: "drawing",
          resolveDisplayUnit: (u) => u.drawing.planLength,
          decimals: 1,
          minSI: 0.1,
        },
      ],
    },

    // 2. Yazılar
    {
      id: "yazilar",
      label: "Yazılar",
      fields: [
        {
          id: "nameOffsetXM",
          label: "İsim X",
          kind: "quantity",
          controlId: 10300,
          dimension: "length",
          unitLayer: "drawing",
          resolveDisplayUnit: (u) => u.drawing.planLength,
          decimals: 1,
        },
        {
          id: "nameOffsetYM",
          label: "İsim Y",
          kind: "quantity",
          controlId: 10310,
          dimension: "length",
          unitLayer: "drawing",
          resolveDisplayUnit: (u) => u.drawing.planLength,
          decimals: 1,
        },
        {
          id: "combineNameAndSize",
          label: "İsim ve boyut birlikte",
          kind: "checkbox",
          controlId: 10560,
          fullWidth: true,
        },
        {
          id: "sizeOffsetXM",
          label: "Boyut X",
          kind: "quantity",
          controlId: 10350,
          dimension: "length",
          unitLayer: "drawing",
          resolveDisplayUnit: (u) => u.drawing.planLength,
          decimals: 1,
          visibleWhen: (v) => v.combineNameAndSize === false,
        },
        {
          id: "sizeOffsetYM",
          label: "Boyut Y",
          kind: "quantity",
          controlId: 10340,
          dimension: "length",
          unitLayer: "drawing",
          resolveDisplayUnit: (u) => u.drawing.planLength,
          decimals: 1,
          visibleWhen: (v) => v.combineNameAndSize === false,
        },
      ],
    },

    // 3. Statik
    {
      id: "statik",
      label: "Statik",
      fields: [
        {
          id: "staticMaterialLabel",
          label: "Statik Malzeme",
          kind: "text",
          controlId: 2258,
          readonly: true,
        },
        {
          id: "mainBarDiaMm",
          label: "Boyuna ana donatı çapı",
          kind: "select",
          options: CONTINUOUS_FOOTING_REBAR_OPTIONS,
        },
        {
          id: "stirrupDiaMm",
          label: "Etriye çapı",
          kind: "select",
          options: [
            { value: "8", label: "Ø8" },
            { value: "10", label: "Ø10" },
          ],
        },
        {
          id: "noBentUpDesign",
          label: "Pilyesiz dizayn",
          kind: "checkbox",
          controlId: 10621,
        },
        {
          id: "doubleBentUp",
          label: "Çift Pilye",
          kind: "checkbox",
          controlId: 10500,
          visibleWhen: (v) => v.noBentUpDesign !== true,
        },
        {
          id: "bentUpAngleDeg",
          label: "Pilye Açısı",
          kind: "number",
          controlId: 10470,
          min: 30,
          max: 75,
          step: 5,
          unitSuffix: "°",
          visibleWhen: (v) => v.noBentUpDesign !== true,
        },
        {
          id: "minBentUpRatio",
          label: "Min. pilye / toplam",
          kind: "number",
          controlId: 10480,
          min: 0,
          max: 1,
          step: 0.025,
          visibleWhen: (v) => v.noBentUpDesign !== true,
        },
        {
          id: "maxBentUpRatio",
          label: "Maks. pilye / toplam",
          kind: "number",
          controlId: 10490,
          min: 0,
          max: 1,
          step: 0.025,
          visibleWhen: (v) => v.noBentUpDesign !== true,
        },
        { id: "passTopLeft", label: "Montaj — Sol geç", kind: "checkbox", controlId: 1279 },
        { id: "mergeTop", label: "Montaj — Birleştir", kind: "checkbox", controlId: 1284 },
        { id: "passTopRight", label: "Montaj — Sağ geç", kind: "checkbox", controlId: 1291 },
        { id: "passBottomLeft", label: "Düz — Sol geç", kind: "checkbox", controlId: 1281 },
        { id: "mergeBottom", label: "Düz — Birleştir", kind: "checkbox", controlId: 1285 },
        { id: "passBottomRight", label: "Düz — Sağ geç", kind: "checkbox", controlId: 1293 },
      ],
    },

    // 4. Yükler
    {
      id: "yukler",
      label: "Yükler",
      fields: [
        {
          id: "wallLoadPreset",
          label: "Duvar yükü",
          kind: "select",
          controlId: 10580,
          options: CONTINUOUS_WALL_LOAD_10580_OPTIONS,
        },
        {
          id: "autoWallHeight",
          label: "Otomatik duvar yüksekliği",
          kind: "checkbox",
          controlId: 3943,
        },
        {
          id: "wallHeightM",
          label: "Duvar yüksekliği",
          kind: "quantity",
          controlId: 10100,
          dimension: "length",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => u.inputWork.length,
          decimals: 2,
          minSI: 0,
          enabledWhen: (v) => v.autoWallHeight !== true,
        },
        {
          id: "wallLoadKnPerM",
          label: "Çizgisel duvar yükü",
          kind: "quantity",
          dimension: "lineLoad",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => (u.inputWork.force === "tf" ? "tf/m" : "kN/m"),
          decimals: 2,
          minSI: 0,
        },
      ],
    },

    // 5. Yapı Bileşenleri
    {
      id: "yapi-bilesenleri",
      label: "Yapı Bileşenleri",
      fields: [
        {
          id: "components",
          label: "Bağlı Yapı Bileşenleri",
          kind: "table",
          controlId: 1569,
          emptyMessage: "Henüz eklenmiş yapı bileşeni yok.",
          columns: [
            { key: "componentName", label: "İsim" },
            { key: "componentType", label: "Tip" },
            { key: "proportional", label: "Orantılı", cellType: "boolean" },
            { key: "qualifier", label: "Niteleyici" },
          ],
        },
        {
          id: "addComponentTrigger",
          label: "Yapı Bileşeni",
          kind: "childDialogTrigger",
          controlId: 10050,
          buttonLabel: "Yapı Bileşeni Ekle...",
          childDialogId: "add-structural-component",
        },
      ],
    },
  ],
};

export function continuousFootingEntityToDialogRecord(
  footing: ContinuousFoundationV2,
): DialogRecordValues {
  const eccMode = Math.abs(footing.eccentricityM) < 1e-6 ? "center" : "custom";
  return {
    name: footing.name,
    widthM: footing.widthM ?? DEFAULT_CONTINUOUS_FOOTING_WIDTH_M,
    heightM: footing.heightM ?? DEFAULT_CONTINUOUS_FOOTING_HEIGHT_M,
    topOffsetM: 0,
    eccentricityMode: eccMode,
    eccentricityM: footing.eccentricityM,
    ampatmanLeftM: footing.ampatmanLeftM ?? DEFAULT_CONTINUOUS_FOOTING_AMPATMAN_M,
    ampatmanRightM: footing.ampatmanRightM ?? DEFAULT_CONTINUOUS_FOOTING_AMPATMAN_M,
    upperFootHeight1M: 0.2,
    upperFootHeight2M: 0.2,
    lowerFootHeight1M: 0.2,
    lowerFootHeight2M: 0.2,
    lineType: "CONTINUOUS",
    textureLengthM: 1.0,
    nameOffsetXM: 0.6,
    nameOffsetYM: 0.025,
    combineNameAndSize: true,
    sizeOffsetXM: 0,
    sizeOffsetYM: 0.03,
    staticMaterialLabel: "C25/30 — B420C",
    mainBarDiaMm: "14",
    stirrupDiaMm: "8",
    noBentUpDesign: false,
    doubleBentUp: false,
    bentUpAngleDeg: 60,
    minBentUpRatio: 0.375,
    maxBentUpRatio: 0.5,
    passTopLeft: true,
    mergeTop: true,
    passTopRight: true,
    passBottomLeft: true,
    mergeBottom: true,
    passBottomRight: true,
    wallLoadPreset: "custom",
    autoWallHeight: true,
    wallHeightM: 2.5,
    wallLoadKnPerM: 0,
    components: [],
  };
}

export function commitContinuousFootingDialogToCommandBus(
  bus: CommandBus,
  footings: readonly ContinuousFoundationV2[],
  session: DialogSessionState,
): void {
  const compiled = compileDialogCommitPatch(session);
  if (!compiled.valid) {
    const firstErr = Object.values(compiled.errors)[0] ?? "Sürekli temel ayarları doğrulama hatası.";
    throw new Error(firstErr);
  }
  const patch = compiled.patch;
  const entityPatch: Record<string, unknown> = {};

  if (typeof patch.name === "string" && patch.name.trim()) {
    entityPatch.name = patch.name.trim();
  }
  if (typeof patch.widthM === "number") {
    entityPatch.widthM = patch.widthM;
  }
  if (typeof patch.heightM === "number") {
    entityPatch.heightM = patch.heightM;
  }
  if (typeof patch.ampatmanLeftM === "number") {
    entityPatch.ampatmanLeftM = patch.ampatmanLeftM;
  }
  if (typeof patch.ampatmanRightM === "number") {
    entityPatch.ampatmanRightM = patch.ampatmanRightM;
  }
  if (typeof patch.eccentricityM === "number") {
    entityPatch.eccentricityM = patch.eccentricityM;
  } else if (patch.eccentricityMode === "center") {
    entityPatch.eccentricityM = 0;
  }

  if (Object.keys(entityPatch).length > 0) {
    bus.stageDialogCommand({
      type: "ApplyMixedPatch",
      targetKind: "foundation",
      targetIds: footings.map((f) => f.id),
      patch: entityPatch,
    });
  }
}
