import {
  type CommandBus,
  type IsolatedFoundationV2,
} from "../../../../lib/hsyncad/document-v2";
import {
  DEFAULT_PAD_FOOTING_HEIGHT_M,
  DEFAULT_PAD_FOOTING_LX_M,
  DEFAULT_PAD_FOOTING_LY_M,
} from "../../../../lib/hsyncad/modeling/foundations-and-stairs";
import {
  compileDialogCommitPatch,
  type DialogRecordValues,
  type DialogSelectOption,
  type DialogSessionState,
  type DialogSpec,
} from "../dialog-spec";

/**
 * Tekil Temel (211001) Ayarları — 3 Sekmeli Gerçek Görsel Atlas Şeması (`08-tekil-temel-ayarlari.json`)
 *
 * Birebir 3 Sekme:
 *  1. Genel Ayarlar (`10100` adı, `211001` kolon bağlantısı, `10030` Lx, `10020` Ly, `10010/10000` kaçıklık/ampatman, `10070/10060` yükseklik H, `10250` kot, `10080/10090` iç çerçeve)
 *  2. İleri Ayarlar (`2258` malzeme, X/Y donatı Ø14, `10140/10230/10170/10180/10220/10210` yazılar)
 *  3. Yapı Bileşenleri (`1569`, `10050`)
 */

export const PAD_FOOTING_REBAR_OPTIONS: readonly DialogSelectOption[] = [
  { value: "10", label: "Ø10" },
  { value: "12", label: "Ø12" },
  { value: "14", label: "Ø14 (ADR-057 büro standardı)" },
  { value: "16", label: "Ø16" },
  { value: "18", label: "Ø18" },
];

const PAD_ADD_COMPONENT_CHILD_SPEC: DialogSpec = {
  id: "add-structural-component",
  title: "Yapı Bileşeni Ekle",
  subtitle: "Tekil temele bağlı grobeton veya yalıtım bileşeni",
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

export const PAD_FOOTING_DIALOG_SPEC: DialogSpec = {
  id: "pad-footing-settings",
  title: "Tekil Temel Ayarları",
  subtitle: "3 sekme · 08-tekil-temel-ayarlari.json · 211001 kolon bağlantısı, Lx, Ly, H, ampatman & donatı",
  defaultSize: "lg",
  supportsFavorites: true,
  childDialogs: {
    "add-structural-component": PAD_ADD_COMPONENT_CHILD_SPEC,
  },
  tabs: [
    // 1. Genel Ayarlar
    {
      id: "genel-ayarlar",
      label: "Genel Ayarlar",
      fields: [
        { id: "name", label: "Temel adı", kind: "text", controlId: 10100, placeholder: "T001" },
        {
          id: "lockToColumnAxis211001",
          label: "Kolon eksenine kilitle (211001)",
          kind: "checkbox",
          description: "Tekil temeli bağlı kolonun gerçek merkezine ve dönüş açısına sabitler",
        },
        {
          id: "columnId",
          label: "Bağlı kolon kimliği (211001)",
          kind: "text",
          placeholder: "Örn. col-s01",
          visibleWhen: (v) => v.lockToColumnAxis211001 === true,
        },
        {
          id: "lxM",
          label: "Boyut X (Lx)",
          kind: "quantity",
          controlId: 10030,
          dimension: "length",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => u.inputWork.section,
          decimals: 1,
          minSI: 0.5,
          maxSI: 8.0,
        },
        {
          id: "lyM",
          label: "Boyut Y (Ly)",
          kind: "quantity",
          controlId: 10020,
          dimension: "length",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => u.inputWork.section,
          decimals: 1,
          minSI: 0.5,
          maxSI: 8.0,
        },
        {
          id: "heightM",
          label: "Kolon kenarında yükseklik (H)",
          kind: "quantity",
          controlId: 10060,
          dimension: "length",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => u.inputWork.section,
          decimals: 1,
          minSI: 0.25,
          maxSI: 2.5,
        },
        {
          id: "edgeHeightM",
          label: "Kenarda yükseklik",
          kind: "quantity",
          controlId: 10070,
          dimension: "length",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => u.inputWork.section,
          decimals: 1,
          minSI: 0.2,
          maxSI: 2.5,
        },
        {
          id: "ampatmanXM",
          label: "Kaçıklık / Ampatman X",
          kind: "quantity",
          controlId: 10010,
          dimension: "length",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => u.inputWork.section,
          decimals: 1,
          minSI: 0,
        },
        {
          id: "ampatmanYM",
          label: "Kaçıklık / Ampatman Y",
          kind: "quantity",
          controlId: 10000,
          dimension: "length",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => u.inputWork.section,
          decimals: 1,
          minSI: 0,
        },
        {
          id: "topOffsetM",
          label: "Kot",
          kind: "quantity",
          controlId: 10250,
          dimension: "length",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => u.inputWork.length,
          decimals: 1,
        },
        {
          id: "hasInnerFrame",
          label: "İç çerçeve var",
          kind: "checkbox",
          controlId: 10080,
        },
        {
          id: "frameDistanceM",
          label: "Çerçeve uzaklığı",
          kind: "quantity",
          controlId: 10090,
          dimension: "length",
          unitLayer: "drawing",
          resolveDisplayUnit: (u) => u.drawing.planLength,
          decimals: 1,
          minSI: 0.01,
          visibleWhen: (v) => v.hasInnerFrame === true,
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
      ],
    },

    // 2. İleri Ayarlar
    {
      id: "ileri-ayarlar",
      label: "İleri Ayarlar",
      fields: [
        {
          id: "staticMaterialLabel",
          label: "Statik Malzeme",
          kind: "text",
          controlId: 2258,
          readonly: true,
        },
        {
          id: "rebarDiaXMm",
          label: "X yönü donatı çapı",
          kind: "select",
          options: PAD_FOOTING_REBAR_OPTIONS,
        },
        {
          id: "rebarDiaYMm",
          label: "Y yönü donatı çapı",
          kind: "select",
          options: PAD_FOOTING_REBAR_OPTIONS,
        },
        {
          id: "rebarSpacingM",
          label: "Donatı aralığı",
          kind: "quantity",
          dimension: "length",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => u.inputWork.section,
          decimals: 1,
          minSI: 0.05,
          maxSI: 0.3,
        },
        {
          id: "nameTextHeightM",
          label: "İsim yazı yüksekliği",
          kind: "quantity",
          controlId: 10140,
          dimension: "length",
          unitLayer: "drawing",
          resolveDisplayUnit: (u) => u.drawing.planLength,
          decimals: 1,
        },
        {
          id: "nameTextOffsetXM",
          label: "Yazı X",
          kind: "quantity",
          controlId: 10230,
          dimension: "length",
          unitLayer: "drawing",
          resolveDisplayUnit: (u) => u.drawing.planLength,
          decimals: 1,
        },
        {
          id: "nameTextOffsetYM",
          label: "Yazı Y",
          kind: "quantity",
          controlId: 10170,
          dimension: "length",
          unitLayer: "drawing",
          resolveDisplayUnit: (u) => u.drawing.planLength,
          decimals: 1,
        },
        {
          id: "dimTextHeightM",
          label: "Boyut yazı yüksekliği",
          kind: "quantity",
          controlId: 10180,
          dimension: "length",
          unitLayer: "drawing",
          resolveDisplayUnit: (u) => u.drawing.planLength,
          decimals: 1,
        },
      ],
    },

    // 3. Yapı Bileşenleri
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

export function padFootingEntityToDialogRecord(
  pad: IsolatedFoundationV2,
): DialogRecordValues {
  const lx = pad.lxM ?? DEFAULT_PAD_FOOTING_LX_M;
  const ly = pad.lyM ?? DEFAULT_PAD_FOOTING_LY_M;
  return {
    name: pad.name,
    lockToColumnAxis211001: pad.columnId !== null,
    columnId: pad.columnId ?? "",
    lxM: lx,
    lyM: ly,
    heightM: pad.heightM ?? DEFAULT_PAD_FOOTING_HEIGHT_M,
    edgeHeightM: Math.max(0.25, (pad.heightM ?? DEFAULT_PAD_FOOTING_HEIGHT_M) - 0.1),
    ampatmanXM: lx / 2,
    ampatmanYM: ly / 2,
    topOffsetM: 0,
    hasInnerFrame: true,
    frameDistanceM: 0.05,
    lineType: "CONTINUOUS",
    staticMaterialLabel: "C25/30 — B420C",
    rebarDiaXMm: "14",
    rebarDiaYMm: "14",
    rebarSpacingM: 0.15,
    nameTextHeightM: 0.15,
    nameTextOffsetXM: 0,
    nameTextOffsetYM: 0.05,
    dimTextHeightM: 0.12,
    components: [],
  };
}

export function commitPadFootingDialogToCommandBus(
  bus: CommandBus,
  pads: readonly IsolatedFoundationV2[],
  session: DialogSessionState,
): void {
  const compiled = compileDialogCommitPatch(session);
  if (!compiled.valid) {
    const firstErr = Object.values(compiled.errors)[0] ?? "Tekil temel ayarları doğrulama hatası.";
    throw new Error(firstErr);
  }
  const patch = compiled.patch;
  const entityPatch: Record<string, unknown> = {};

  if (typeof patch.name === "string" && patch.name.trim()) {
    entityPatch.name = patch.name.trim();
  }
  if (typeof patch.lxM === "number") {
    entityPatch.lxM = patch.lxM;
  }
  if (typeof patch.lyM === "number") {
    entityPatch.lyM = patch.lyM;
  }
  if (typeof patch.heightM === "number") {
    entityPatch.heightM = patch.heightM;
  }
  if (patch.lockToColumnAxis211001 === false) {
    entityPatch.columnId = null;
  } else if (typeof patch.columnId === "string" && patch.columnId.trim()) {
    entityPatch.columnId = patch.columnId.trim();
  }

  if (Object.keys(entityPatch).length > 0) {
    bus.stageDialogCommand({
      type: "ApplyMixedPatch",
      targetKind: "foundation",
      targetIds: pads.map((p) => p.id),
      patch: entityPatch,
    });
  }
}
