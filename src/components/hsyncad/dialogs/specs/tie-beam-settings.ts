import {
  type CommandBus,
  type TieBeamFoundationV2,
} from "../../../../lib/hsyncad/document-v2";
import {
  DEFAULT_TIE_BEAM_HEIGHT_M,
  DEFAULT_TIE_BEAM_WIDTH_M,
} from "../../../../lib/hsyncad/modeling/foundations-and-stairs";
import {
  compileDialogCommitPatch,
  type DialogRecordValues,
  type DialogSelectOption,
  type DialogSessionState,
  type DialogSpec,
} from "../dialog-spec";

/**
 * Temel Bağ Kirişi Ayarları — 4 Sekmeli Gerçek Görsel Atlas Şeması (`09-temel-bag-kirisi-ayarlari.json`)
 *
 * Birebir 4 Sekme:
 *  1. Genel Ayarlar (`10190` adı, `10180` b=30 cm, `10170` h=50 cm, `10070` kot, kaçıklık `10160/10140/10150/10010/10020`, `10011`, `10130`, `10171`)
 *  2. Yazılar (`10230/10220`, `10560`, `10210/10200`, `10380/10290`)
 *  3. Statik/Betonarme (`2258` malzeme, boyuna Ø14, etriye Ø8/15 cm, TBDY 2018 16.8.3 eksenel kuralı)
 *  4. Yapı Bileşenleri (`1569`, `10050`)
 */

export const TIE_BEAM_REBAR_OPTIONS: readonly DialogSelectOption[] = [
  { value: "12", label: "Ø12" },
  { value: "14", label: "Ø14 (ADR-057 büro standardı)" },
  { value: "16", label: "Ø16" },
  { value: "18", label: "Ø18" },
];

const TIE_BEAM_ADD_COMPONENT_CHILD_SPEC: DialogSpec = {
  id: "add-structural-component",
  title: "Yapı Bileşeni Ekle",
  subtitle: "Bağ kirişine bağlı grobeton veya yalıtım bileşeni",
  defaultSize: "sm",
  tabs: [
    {
      id: "main",
      label: "Bileşen",
      fields: [
        { id: "componentName", label: "Bileşen Adı", kind: "text", placeholder: "Örn. Grobeton" },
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

export const TIE_BEAM_DIALOG_SPEC: DialogSpec = {
  id: "tie-beam-settings",
  title: "Temel Bağ Kirişi Ayarları",
  subtitle: "4 sekme · 09-temel-bag-kirisi-ayarlari.json · b, h, kot & TBDY 2018 bağ kirişi donatısı",
  defaultSize: "lg",
  supportsFavorites: true,
  childDialogs: {
    "add-structural-component": TIE_BEAM_ADD_COMPONENT_CHILD_SPEC,
  },
  tabs: [
    // 1. Genel Ayarlar
    {
      id: "genel-ayarlar",
      label: "Genel Ayarlar",
      fields: [
        { id: "name", label: "Bağ kirişi adı", kind: "text", controlId: 10190, placeholder: "BK01" },
        {
          id: "bM",
          label: "Genişlik (b)",
          kind: "quantity",
          controlId: 10180,
          dimension: "length",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => u.inputWork.section,
          decimals: 1,
          minSI: 0.25,
          maxSI: 1.5,
        },
        {
          id: "hM",
          label: "Yükseklik (h)",
          kind: "quantity",
          controlId: 10170,
          dimension: "length",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => u.inputWork.section,
          decimals: 1,
          minSI: 0.3,
          maxSI: 2.0,
        },
        {
          id: "topOffsetM",
          label: "Kot",
          kind: "quantity",
          controlId: 10070,
          dimension: "length",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => u.inputWork.length,
          decimals: 1,
        },
        {
          id: "eccentricityMode",
          label: "Kaçıklık",
          kind: "radio",
          controlId: 10010,
          options: [
            { value: "top", label: "Üst (10160)" },
            { value: "center", label: "Orta (10140)" },
            { value: "bottom", label: "Alt (10150)" },
            { value: "custom", label: "Tanımlı (10010)" },
          ],
        },
        {
          id: "eccentricityM",
          label: "Tanımlı kaçıklık",
          kind: "quantity",
          controlId: 10020,
          dimension: "length",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => u.inputWork.section,
          decimals: 1,
          visibleWhen: (v) => v.eccentricityMode === "custom",
        },
        {
          id: "colorIndex",
          label: "Renk",
          kind: "number",
          controlId: 10130,
          min: 1,
          max: 255,
          step: 1,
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
          controlId: 10230,
          dimension: "length",
          unitLayer: "drawing",
          resolveDisplayUnit: (u) => u.drawing.planLength,
          decimals: 1,
        },
        {
          id: "nameOffsetYM",
          label: "İsim Y",
          kind: "quantity",
          controlId: 10220,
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
          controlId: 10210,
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
          controlId: 10200,
          dimension: "length",
          unitLayer: "drawing",
          resolveDisplayUnit: (u) => u.drawing.planLength,
          decimals: 1,
          visibleWhen: (v) => v.combineNameAndSize === false,
        },
        {
          id: "nameTextHeightM",
          label: "İsim yazı yüksekliği",
          kind: "quantity",
          controlId: 10380,
          dimension: "length",
          unitLayer: "drawing",
          resolveDisplayUnit: (u) => u.drawing.planLength,
          decimals: 1,
        },
        {
          id: "dimTextHeightM",
          label: "Boyut yazı yüksekliği",
          kind: "quantity",
          controlId: 10290,
          dimension: "length",
          unitLayer: "drawing",
          resolveDisplayUnit: (u) => u.drawing.planLength,
          decimals: 1,
        },
      ],
    },

    // 3. Statik/Betonarme
    {
      id: "statik-betonarme",
      label: "Statik/Betonarme",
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
          label: "Boyuna donatı çapı",
          kind: "select",
          options: TIE_BEAM_REBAR_OPTIONS,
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
          id: "stirrupSpacingM",
          label: "Etriye aralığı",
          kind: "quantity",
          dimension: "length",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => u.inputWork.section,
          decimals: 1,
          minSI: 0.05,
          maxSI: 0.25,
        },
        {
          id: "axialDesignInfo",
          label: "TBDY 2018 Madde 16.8.3",
          kind: "infoBanner",
          tone: "info",
          fullWidth: true,
          message:
            "Temel bağ kirişleri en az 25×30 cm kesitte, en az 4Ø14 boyuna donatı ve Ø8/20 cm etriye ile eksenel çekme/basınç kuvvetini karşılayacak biçimde tasarlanır.",
        },
      ],
    },

    // 4. Yapı Bileşenleri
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

export function tieBeamEntityToDialogRecord(
  tieBeam: TieBeamFoundationV2,
): DialogRecordValues {
  return {
    name: tieBeam.name,
    bM: tieBeam.bM ?? DEFAULT_TIE_BEAM_WIDTH_M,
    hM: tieBeam.hM ?? DEFAULT_TIE_BEAM_HEIGHT_M,
    topOffsetM: tieBeam.topOffsetM,
    eccentricityMode: "center",
    eccentricityM: 0,
    colorIndex: 103,
    lineType: "CONTINUOUS",
    textureLengthM: 1.0,
    nameOffsetXM: 0.2,
    nameOffsetYM: 0.05,
    combineNameAndSize: true,
    sizeOffsetXM: 0,
    sizeOffsetYM: 0.03,
    nameTextHeightM: 0.15,
    dimTextHeightM: 0.12,
    staticMaterialLabel: "C25/30 — B420C",
    mainBarDiaMm: "14",
    stirrupDiaMm: "8",
    stirrupSpacingM: 0.15,
    components: [],
  };
}

export function commitTieBeamDialogToCommandBus(
  bus: CommandBus,
  tieBeams: readonly TieBeamFoundationV2[],
  session: DialogSessionState,
): void {
  const compiled = compileDialogCommitPatch(session);
  if (!compiled.valid) {
    const firstErr = Object.values(compiled.errors)[0] ?? "Bağ kirişi ayarları doğrulama hatası.";
    throw new Error(firstErr);
  }
  const patch = compiled.patch;
  const entityPatch: Record<string, unknown> = {};

  if (typeof patch.name === "string" && patch.name.trim()) {
    entityPatch.name = patch.name.trim();
  }
  if (typeof patch.bM === "number") {
    entityPatch.bM = patch.bM;
  }
  if (typeof patch.hM === "number") {
    entityPatch.hM = patch.hM;
  }
  if (typeof patch.topOffsetM === "number") {
    entityPatch.topOffsetM = patch.topOffsetM;
  }

  if (Object.keys(entityPatch).length > 0) {
    bus.stageDialogCommand({
      type: "ApplyMixedPatch",
      targetKind: "foundation",
      targetIds: tieBeams.map((t) => t.id),
      patch: entityPatch,
    });
  }
}
