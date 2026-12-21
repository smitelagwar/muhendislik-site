import {
  type BandBeamEntityV2,
  type CommandBus,
} from "../../../../lib/hsyncad/document-v2";
import {
  DEFAULT_BAND_BEAM_HEIGHT_M,
  DEFAULT_BAND_BEAM_WIDTH_M,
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
 * Bant Kiriş Ayarları — 1 Sekmeli Gerçek Görsel Atlas Şeması
 * (`02-aks-kolon-kiris-bant/08-bant-kiris-ayarlari.json`)
 *
 * Birebir 1 Sekme: `Genel Ayarlar`
 * Kritik Değişmez:
 * - Bant kiriş (BAND) tamamen konstrüktif elemandır; FEM rijitlik katkısı `Δ = 0` salt-okunur kilitlidir.
 * - Atlas `[2576]` ("Kullanıcı tanımlı") kapalıyken genişlik `[1197]` (`45 cm`) ve donatı alanları pasif,
 *   açıldığında düzenlenebilir hale gelir.
 */

export const BAND_BEAM_BAR_DIAMETER_OPTIONS: readonly DialogSelectOption[] = [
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

export const BAND_BEAM_DIALOG_SPEC: DialogSpec = {
  id: "band-beam-settings",
  title: "Bant Kiriş Ayarları",
  subtitle: "08-bant-kiris-ayarlari.json · 45 cm varsayılan · Δ = 0 FEM rijitlik katkısız konstrüktif eleman",
  defaultSize: "md",
  supportsFavorites: false,
  tabs: [
    // 1. Genel Ayarlar (08-bant-kiris-ayarlari.json birebir)
    {
      id: "genel-ayarlar",
      label: "Genel Ayarlar",
      fields: [
        {
          id: "femStiffnessLockBanner",
          label: "FEM Rijitlik Kilidi (Δ = 0)",
          kind: "infoBanner",
          tone: "warning",
          fullWidth: true,
          message:
            "Bant kiriş (BAND) yalnızca konstrüktif döşeme donatı bandıdır; sonlu elemanlar modeline ve çerçeve rijitliğine katkısı her zaman Δ = 0 olarak kilitlidir.",
        },
        {
          id: "femStiffnessContribution",
          label: "FEM rijitlik katkısı (Δ)",
          kind: "number",
          readonly: true,
          min: 0,
          max: 0,
          unitSuffix: " (Kilitli)",
          description: "Değiştirilemez değişmez: normal kiriş/çerçeve listesinden kesin yalıtılmıştır.",
        },
        {
          id: "name",
          label: "Bant Adı",
          kind: "text",
          controlId: 3488,
          placeholder: "BAND01",
        },
        {
          id: "bandColor",
          label: "Renk",
          kind: "number",
          controlId: 1120,
          min: 1,
          max: 255,
          step: 1,
        },
        {
          id: "lineType",
          label: "Çizgi tipi",
          kind: "select",
          controlId: 10011,
          options: BEAM_LINE_TYPE_OPTIONS,
        },
        {
          id: "bandType",
          label: "Bant tipi",
          kind: "radio",
          controlId: 1947,
          options: [
            { value: "outer", label: "Dış Bant (1947)" },
            { value: "inner", label: "İç Bant (1948)" },
            { value: "uType", label: "U Tipi Bant" },
          ],
        },
        {
          id: "userDefined",
          label: "Kullanıcı tanımlı",
          kind: "checkbox",
          controlId: 2576,
          fullWidth: true,
        },
        {
          id: "bM",
          label: "Genişlik",
          kind: "quantity",
          controlId: 1197,
          dimension: "length",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => u.inputWork.section,
          decimals: 1,
          minSI: 0.15,
          maxSI: 2.0,
          enabledWhen: (v) => v.userDefined === true,
        },
        {
          id: "hM",
          label: "Yükseklik",
          kind: "quantity",
          controlId: 1726,
          dimension: "length",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => u.inputWork.section,
          decimals: 1,
          minSI: 0.1,
          maxSI: 1.0,
        },
        {
          id: "sizeXM",
          label: "Boyut X",
          kind: "quantity",
          controlId: 3492,
          dimension: "length",
          unitLayer: "drawing",
          resolveDisplayUnit: (u) => u.drawing.planLength,
          decimals: 1,
          minSI: 0.01,
        },
        {
          id: "sizeYM",
          label: "Boyut Y",
          kind: "quantity",
          controlId: 3493,
          dimension: "length",
          unitLayer: "drawing",
          resolveDisplayUnit: (u) => u.drawing.planLength,
          decimals: 1,
          minSI: 0.01,
        },
        {
          id: "longitudinalBarCount",
          label: "Düz donatı adedi",
          kind: "number",
          controlId: 1198,
          min: 2,
          max: 20,
          step: 1,
          enabledWhen: (v) => v.userDefined === true,
        },
        {
          id: "longitudinalBarDiaMm",
          label: "Düz donatı çapı",
          kind: "select",
          controlId: 1199,
          options: BAND_BEAM_BAR_DIAMETER_OPTIONS,
          enabledWhen: (v) => v.userDefined === true,
        },
        {
          id: "stirrupDiaMm",
          label: "Etriye çapı",
          kind: "select",
          controlId: 1201,
          options: BAND_BEAM_BAR_DIAMETER_OPTIONS,
          enabledWhen: (v) => v.userDefined === true,
        },
        {
          id: "stirrupSpacingM",
          label: "Etriye aralığı",
          kind: "quantity",
          controlId: 1200,
          dimension: "length",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => u.inputWork.section,
          decimals: 1,
          minSI: 0.05,
          maxSI: 0.3,
          enabledWhen: (v) => v.userDefined === true,
        },
        {
          id: "stirrupType",
          label: "Etriye tipi",
          kind: "radio",
          controlId: 3494,
          options: [
            { value: "closed", label: "Kapalı Etriye (3494)" },
            { value: "uType", label: "U Tipi Etriye (3495)" },
          ],
          enabledWhen: (v) => v.userDefined === true,
        },
        {
          id: "rightEndContinuity",
          label: "Sağ uçta süreklilik uygula",
          kind: "checkbox",
          controlId: 4394,
          enabledWhen: (v) => v.userDefined === true,
        },
        {
          id: "verticalAlign",
          label: "Hizalama",
          kind: "radio",
          controlId: 3489,
          options: [
            { value: "top", label: "Üst (3489)" },
            { value: "middle", label: "Orta (3490)" },
            { value: "bottom", label: "Alt (3491)" },
          ],
        },
      ],
    },
  ],
};

export function bandBeamEntityToDialogRecord(band: BandBeamEntityV2): DialogRecordValues {
  return {
    femStiffnessContribution: 0,
    name: band.name,
    bandColor: 69,
    lineType: "CONTINUOUS",
    bandType: band.bandType,
    userDefined: false,
    bM: band.bM ?? DEFAULT_BAND_BEAM_WIDTH_M,
    hM: band.hM ?? DEFAULT_BAND_BEAM_HEIGHT_M,
    sizeXM: 0.1,
    sizeYM: 0.05,
    longitudinalBarCount: 5,
    longitudinalBarDiaMm: "14",
    stirrupDiaMm: "8",
    stirrupSpacingM: 0.15,
    stirrupType: band.bandType === "uType" ? "uType" : "closed",
    rightEndContinuity: true,
    verticalAlign: "bottom",
  };
}

/**
 * Onaylanan Bant Kiriş Ayarları oturumunu açık `CommandBus` işlemine uygular.
 * `femStiffnessContribution` alanı her zaman 0 olarak kilitlenir.
 */
export function commitBandBeamDialogToCommandBus(
  bus: CommandBus,
  targetBands: readonly BandBeamEntityV2[],
  session: DialogSessionState,
): void {
  const compiled = compileDialogCommitPatch(session);
  if (!compiled.valid) {
    const msg = Object.values(compiled.errors)[0] ?? "Bant kiriş ayarları doğrulama hatası.";
    throw new Error(msg);
  }
  const p = compiled.patch;
  if (Object.keys(p).length === 0) {
    return;
  }

  const patch: Record<string, unknown> = {
    femStiffnessContribution: 0,
  };
  if (typeof p.name === "string" && targetBands.length === 1) {
    patch.name = p.name;
  }
  if (typeof p.bandType === "string") {
    patch.bandType = p.bandType;
  }
  if (typeof p.bM === "number") {
    patch.bM = p.bM;
  }
  if (typeof p.hM === "number") {
    patch.hM = p.hM;
  }

  bus.applyCommand({
    type: "ApplyMixedPatch",
    targetKind: "band",
    targetIds: targetBands.map((b) => b.id),
    patch,
  });
}
