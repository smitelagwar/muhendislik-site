import {
  type CommandBus,
  type DesignAxisEntityV2,
} from "../../../../lib/hsyncad/document-v2";
import {
  compileDialogCommitPatch,
  type DialogRecordValues,
  type DialogSelectOption,
  type DialogSessionState,
  type DialogSpec,
} from "../dialog-spec";
import { SLAB_REBAR_DIAMETER_OPTIONS } from "./slab-settings";

/**
 * Döşeme Betonarme Hesap Aksı Ayarları — Görsel Atlas Şeması
 * (`04-doseme-ve-doseme-boslugu/02-doseme-arac-cubugu.json`
 *  + `10-faz0-ek-tamamlama/01-merdiven-mesnet-ve-aks/02-merdiven-hesap-aksi-degistir.json`)
 *
 * 2 Sekme:
 *  1. Aks Tipi (X/Y/Özel yön, Düz + Pilye / Üstte + Altta Düz / Sadece Altta Düz / Konsol donatı tipi,
 *     konsol başlığı, `[2298]` sadece kendi alanı için, `[65535]` kesit oluştur)
 *  2. Çalışma Mesafesi ve Donatı (otomatik / kullanıcı tanımlı sol-sağ çalışma mesafesi, Ø8 varsayılan çap, aralık)
 */

export const CALC_AXIS_REBAR_LAYOUT_OPTIONS: readonly DialogSelectOption[] = [
  { value: "bentUpAndStraight", label: "Üstte + Altta Düz / Pilye (Düz + Pilye)" },
  { value: "topAndBottomStraight", label: "Üstte + Altta Düz Donatı" },
  { value: "bottomOnly", label: "Altta Düz Donatı" },
  { value: "cantilever", label: "Konsol (Üst Çekme Donatısı + Geri Uzatma)" },
];

export const SLAB_CALC_AXIS_DIALOG_SPEC: DialogSpec = {
  id: "slab-calc-axis-settings",
  title: "Döşeme Betonarme Hesap Aksı Ayarları",
  subtitle: "X / Y yönü, düz+pilye / üstte+altta düz / konsol donatı tipi ve çalışma mesafesi",
  defaultSize: "md",
  supportsFavorites: false,
  tabs: [
    // 1. Aks Tipi
    {
      id: "aks-tipi",
      label: "Aks Tipi",
      fields: [
        {
          id: "name",
          label: "Hesap aksı adı",
          kind: "text",
          placeholder: "D01-AX1",
        },
        {
          id: "direction",
          label: "Hesap aksı yönü",
          kind: "radio",
          options: [
            { value: "x", label: "X Yönü (0°)" },
            { value: "y", label: "Y Yönü (90°)" },
            { value: "custom", label: "Açılı / Özel Yön" },
          ],
        },
        {
          id: "customAngleDeg",
          label: "Özel yön açısı",
          kind: "number",
          min: -180,
          max: 180,
          step: 1,
          unitSuffix: "°",
          visibleWhen: (v) => v.direction === "custom",
        },
        {
          id: "rebarLayoutType",
          label: "Donatı tipi",
          kind: "radio",
          fullWidth: true,
          options: CALC_AXIS_REBAR_LAYOUT_OPTIONS,
        },
        {
          id: "cantileverSide",
          label: "Konsol başlığı yönü",
          kind: "radio",
          options: [
            { value: "start", label: "Başlangıç ucu konsol" },
            { value: "end", label: "Bitiş ucu konsol" },
            { value: "both", label: "Çift taraflı konsol" },
          ],
          visibleWhen: (v) => v.rebarLayoutType === "cantilever",
        },
        {
          id: "cantileverBackSpanRatio",
          label: "Konsol geri uzatma katsayısı (L_geri / L_k)",
          kind: "number",
          min: 1.0,
          max: 3.0,
          step: 0.1,
          description: "TS 500 standardı: en az 1,5 × L_k komşu açıklığa uzatılır.",
          visibleWhen: (v) => v.rebarLayoutType === "cantilever",
        },
        {
          id: "ownAreaOnly",
          label: "Sadece kendi alanı için",
          kind: "checkbox",
          controlId: 2298,
        },
        {
          id: "createSection",
          label: "Kesit oluştur",
          kind: "checkbox",
          controlId: 65535,
        },
      ],
    },

    // 2. Çalışma Mesafesi ve Donatı
    {
      id: "calisma-mesafesi",
      label: "Çalışma Mesafesi ve Donatı",
      fields: [
        {
          id: "workingDistanceMode",
          label: "Çalışma mesafesi modu",
          kind: "radio",
          fullWidth: true,
          options: [
            { value: "auto", label: "Otomatik (Döşeme sınırlarına kadar)" },
            { value: "manual", label: "Kullanıcı tanımlı çalışma mesafesi" },
          ],
        },
        {
          id: "workingDistanceLeftM",
          label: "Sol / başlangıç çalışma mesafesi",
          kind: "quantity",
          dimension: "length",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => u.inputWork.length,
          decimals: 1,
          minSI: 0.1,
          visibleWhen: (v) => v.workingDistanceMode === "manual",
        },
        {
          id: "workingDistanceRightM",
          label: "Sağ / bitiş çalışma mesafesi",
          kind: "quantity",
          dimension: "length",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => u.inputWork.length,
          decimals: 1,
          minSI: 0.1,
          visibleWhen: (v) => v.workingDistanceMode === "manual",
        },
        {
          id: "preferredBarDiaMm",
          label: "Tercih edilen donatı çapı",
          kind: "select",
          options: SLAB_REBAR_DIAMETER_OPTIONS,
        },
        {
          id: "maxBarSpacingM",
          label: "Maksimum donatı aralığı",
          kind: "quantity",
          dimension: "length",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => u.inputWork.section,
          decimals: 1,
          minSI: 0.05,
          maxSI: 0.3,
        },
      ],
    },
  ],
};

function rebarModeToLayoutType(mode: DesignAxisEntityV2["rebarMode"]): string {
  if (mode === "cantilever") return "cantilever";
  if (mode === "bottomOnly") return "bottomOnly";
  return "topAndBottomStraight";
}

function layoutTypeToRebarMode(layoutType: string): DesignAxisEntityV2["rebarMode"] {
  if (layoutType === "cantilever") return "cantilever";
  if (layoutType === "bottomOnly") return "bottomOnly";
  return "topAndBottom";
}

export function designAxisEntityToDialogRecord(axis: DesignAxisEntityV2): DialogRecordValues {
  return {
    name: axis.name,
    direction: axis.direction,
    customAngleDeg: 0,
    rebarLayoutType: rebarModeToLayoutType(axis.rebarMode),
    cantileverSide: "end",
    cantileverBackSpanRatio: 1.5,
    ownAreaOnly: false,
    createSection: true,
    workingDistanceMode: "auto",
    workingDistanceLeftM: 1.5,
    workingDistanceRightM: 1.5,
    preferredBarDiaMm: "8",
    maxBarSpacingM: 0.2,
  };
}

/**
 * Onaylanan Döşeme Hesap Aksı Ayarları oturumunu açık `CommandBus` işlemine uygular.
 */
export function commitSlabCalcAxisDialogToCommandBus(
  bus: CommandBus,
  targetAxis: DesignAxisEntityV2,
  session: DialogSessionState,
): void {
  const compiled = compileDialogCommitPatch(session);
  if (!compiled.valid) {
    const msg = Object.values(compiled.errors)[0] ?? "Hesap aksı ayarları doğrulama hatası.";
    throw new Error(msg);
  }
  const p = compiled.patch;
  if (Object.keys(p).length === 0) {
    return;
  }

  const nextDirection: DesignAxisEntityV2["direction"] =
    p.direction === "x" || p.direction === "y" || p.direction === "custom"
      ? p.direction
      : targetAxis.direction;

  const nextRebarMode: DesignAxisEntityV2["rebarMode"] =
    typeof p.rebarLayoutType === "string"
      ? layoutTypeToRebarMode(p.rebarLayoutType)
      : targetAxis.rebarMode;

  const updated: DesignAxisEntityV2 = {
    ...targetAxis,
    name: typeof p.name === "string" && p.name.trim() ? p.name : targetAxis.name,
    direction: nextDirection,
    rebarMode: nextRebarMode,
  };

  bus.applyCommand({ type: "UpsertEntity", entity: updated });
}
