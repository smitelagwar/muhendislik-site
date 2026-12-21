import {
  type CommandBus,
  type HorizontalOpeningEntityV2,
} from "../../../../lib/hsyncad/document-v2";
import {
  DEFAULT_SLAB_OPENING_ANCHORAGE_M,
  DEFAULT_SLAB_OPENING_BAR_COUNT,
  DEFAULT_SLAB_OPENING_BAR_DIA_MM,
} from "../../../../lib/hsyncad/modeling/slab-and-loads";
import {
  compileDialogCommitPatch,
  type DialogRecordValues,
  type DialogSelectOption,
  type DialogSessionState,
  type DialogSpec,
} from "../dialog-spec";
import { BEAM_LINE_TYPE_OPTIONS } from "./beam-11";

/**
 * Yerleşmiş Döşeme Boşluk Ayarları — Gerçek Görsel Atlas Şeması
 * (`10-faz0-ek-tamamlama/04-yerlesmis-bosluklar/01-yerlesmis-doseme-bosluk-ayarlari.json`
 *  + çizim rota özellikleri `04-doseme-ve-doseme-boslugu/04-doseme-boslugu-ayarlari.json`)
 *
 * Gerçek ideCAD 11.28 kontrolleri:
 * - `[65535]` Boşluk donatısı : (checkbox, varsayılan aktif)
 * - `[1741]` Adet: `2`
 * - `[4409]` Çap (`ø`): `12` (`2 Ø 12`, 18 seçenek: `--, 8..50`)
 * - Bindirme / kenetlenme boyu, köşe çapraz donatısı ve zımbalama çevresi etkisi
 */

export const SLAB_OPENING_BAR_DIAMETER_4409_OPTIONS: readonly DialogSelectOption[] = [
  { value: "--", label: "--" },
  { value: "8", label: "Ø8" },
  { value: "10", label: "Ø10" },
  { value: "12", label: "Ø12" },
  { value: "14", label: "Ø14" },
  { value: "16", label: "Ø16" },
  { value: "18", label: "Ø18" },
  { value: "20", label: "Ø20" },
  { value: "22", label: "Ø22" },
  { value: "24", label: "Ø24" },
  { value: "25", label: "Ø25" },
  { value: "26", label: "Ø26" },
  { value: "28", label: "Ø28" },
  { value: "30", label: "Ø30" },
  { value: "32", label: "Ø32" },
  { value: "36", label: "Ø36" },
  { value: "40", label: "Ø40" },
  { value: "50", label: "Ø50" },
];

export const SLAB_OPENING_DIALOG_SPEC: DialogSpec = {
  id: "slab-opening-settings",
  title: "Döşeme Boşluk Ayarları",
  subtitle: "01-yerlesmis-doseme-bosluk-ayarlari.json · Varsayılan 2 Ø 12 kenar ilave donatısı",
  defaultSize: "md",
  supportsFavorites: false,
  tabs: [
    // 1. Boşluk Donatısı (01-yerlesmis-doseme-bosluk-ayarlari.json birebir)
    {
      id: "bosluk-donatisi",
      label: "Boşluk Donatısı",
      fields: [
        {
          id: "name",
          label: "Boşluk adı",
          kind: "text",
          placeholder: "DB01",
        },
        {
          id: "rebarEnabled",
          label: "Boşluk donatısı",
          kind: "checkbox",
          controlId: 65535,
          fullWidth: true,
        },
        {
          id: "barCountPerSide",
          label: "Kenar başına donatı adedi",
          kind: "number",
          controlId: 1741,
          min: 1,
          max: 12,
          step: 1,
          visibleWhen: (v) => v.rebarEnabled === true,
        },
        {
          id: "barDiameterMm",
          label: "Donatı çapı (ø)",
          kind: "select",
          controlId: 4409,
          options: SLAB_OPENING_BAR_DIAMETER_4409_OPTIONS,
          visibleWhen: (v) => v.rebarEnabled === true,
        },
        {
          id: "anchorageLengthM",
          label: "Bindirme / kenetlenme boyu",
          kind: "quantity",
          dimension: "length",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => u.inputWork.section,
          decimals: 1,
          minSI: 0.25,
          maxSI: 2.0,
          description: "Boşluk kenar ilave donatılarının köşelerden taşma / kenetlenme boyu",
          visibleWhen: (v) => v.rebarEnabled === true,
        },
        {
          id: "diagonalBarsEnabled",
          label: "Köşe çapraz ilave donatısı ekle",
          kind: "checkbox",
          visibleWhen: (v) => v.rebarEnabled === true,
        },
        {
          id: "affectsPunchingPerimeter",
          label: "Kolon zımbalama çevresini etkiler (TS 500)",
          kind: "checkbox",
          fullWidth: true,
        },
      ],
    },

    // 2. Çizim / Rota (04-doseme-boslugu-ayarlari.json)
    {
      id: "cizim-rota",
      label: "Çizim / Rota",
      fields: [
        {
          id: "lineColorIndex",
          label: "Renk",
          kind: "number",
          controlId: 10000,
          min: 1,
          max: 255,
          step: 1,
        },
        {
          id: "lineWeight",
          label: "Çizgi kalınlığı",
          kind: "number",
          controlId: 1015,
          min: 1,
          max: 30,
          step: 1,
        },
        {
          id: "lineType",
          label: "Çizgi tipi",
          kind: "select",
          controlId: 10010,
          options: BEAM_LINE_TYPE_OPTIONS,
        },
        {
          id: "fillOpening",
          label: "İçini boya",
          kind: "checkbox",
          controlId: 2480,
        },
        {
          id: "fillColorIndex",
          label: "Boyama rengi",
          kind: "number",
          controlId: 10001,
          min: 1,
          max: 255,
          step: 1,
          visibleWhen: (v) => v.fillOpening === true,
        },
      ],
    },
  ],
};

export function slabOpeningToDialogRecord(
  opening: HorizontalOpeningEntityV2,
): DialogRecordValues {
  return {
    name: opening.name,
    rebarEnabled: opening.openingRebar.enabled,
    barCountPerSide: opening.openingRebar.barCountPerSide ?? DEFAULT_SLAB_OPENING_BAR_COUNT,
    barDiameterMm: String(opening.openingRebar.barDiameterMm ?? DEFAULT_SLAB_OPENING_BAR_DIA_MM),
    anchorageLengthM: opening.openingRebar.anchorageLengthM ?? DEFAULT_SLAB_OPENING_ANCHORAGE_M,
    diagonalBarsEnabled: opening.openingRebar.diagonalBarsEnabled,
    affectsPunchingPerimeter: opening.affectsPunchingPerimeter,
    lineColorIndex: 88,
    lineWeight: 1,
    lineType: "CONTINUOUS",
    fillOpening: false,
    fillColorIndex: 88,
  };
}

/**
 * Onaylanan Döşeme Boşluk Ayarları oturumunu açık `CommandBus` işlemine uygular.
 */
export function commitSlabOpeningDialogToCommandBus(
  bus: CommandBus,
  targetOpening: HorizontalOpeningEntityV2,
  session: DialogSessionState,
): void {
  const compiled = compileDialogCommitPatch(session);
  if (!compiled.valid) {
    const msg = Object.values(compiled.errors)[0] ?? "Döşeme boşluğu ayarları doğrulama hatası.";
    throw new Error(msg);
  }
  const p = compiled.patch;
  if (Object.keys(p).length === 0) {
    return;
  }

  const parsedDia =
    typeof p.barDiameterMm === "string" && p.barDiameterMm !== "--"
      ? Number(p.barDiameterMm)
      : targetOpening.openingRebar.barDiameterMm;

  const updated: HorizontalOpeningEntityV2 = {
    ...targetOpening,
    name: typeof p.name === "string" && p.name.trim() ? p.name : targetOpening.name,
    affectsPunchingPerimeter:
      typeof p.affectsPunchingPerimeter === "boolean"
        ? p.affectsPunchingPerimeter
        : targetOpening.affectsPunchingPerimeter,
    openingRebar: {
      ...targetOpening.openingRebar,
      enabled:
        typeof p.rebarEnabled === "boolean"
          ? p.rebarEnabled
          : targetOpening.openingRebar.enabled,
      barCountPerSide:
        typeof p.barCountPerSide === "number"
          ? Math.trunc(p.barCountPerSide)
          : targetOpening.openingRebar.barCountPerSide,
      barDiameterMm:
        Number.isFinite(parsedDia) && parsedDia > 0
          ? parsedDia
          : targetOpening.openingRebar.barDiameterMm,
      anchorageLengthM:
        typeof p.anchorageLengthM === "number"
          ? p.anchorageLengthM
          : targetOpening.openingRebar.anchorageLengthM,
      diagonalBarsEnabled:
        typeof p.diagonalBarsEnabled === "boolean"
          ? p.diagonalBarsEnabled
          : targetOpening.openingRebar.diagonalBarsEnabled,
    },
  };

  bus.applyCommand({ type: "UpsertEntity", entity: updated });
}
