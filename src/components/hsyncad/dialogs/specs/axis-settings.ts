import type { AxisEntityV2, CommandBus } from "../../../../lib/hsyncad/document-v2";
import {
  compileDialogCommitPatch,
  type DialogRecordValues,
  type DialogSelectOption,
  type DialogSessionState,
  type DialogSpec,
} from "../dialog-spec";

/**
 * Aks Ayarları — 4 Sekmeli Gerçek Görsel Atlas Şeması (`02-aks-ayarlari.json`)
 *
 * Sekmeler: Genel Ayarlar, Etiket Ayarları, Bilgi Yazısı, Birimler.
 * Tüm controlId değerleri ideCAD 11.28 `02-aks-ayarlari.json` kaydından birebir alınmıştır.
 */

export const AXIS_LINE_TYPE_OPTIONS: readonly DialogSelectOption[] = [
  { value: "CONTINUOUS", label: "CONTINUOUS" },
  { value: "CENTER", label: "CENTER" },
  { value: "CENTER2", label: "CENTER2" },
  { value: "CENTER4", label: "CENTER4" },
  { value: "DASHDOT", label: "DASHDOT" },
  { value: "DASHED", label: "DASHED" },
  { value: "DOT", label: "DOT" },
  { value: "HIDDEN", label: "HIDDEN" },
  { value: "PHANTOM", label: "PHANTOM" },
];

export const AXIS_UNIT_TOKEN_OPTIONS: readonly DialogSelectOption[] = [
  { value: "m", label: "Metre (1393)" },
  { value: "cm", label: "Santimetre (1394)" },
  { value: "mm", label: "Milimetre (1395)" },
  { value: "ft-frac", label: "Fit ve kesirli inç (1396)" },
  { value: "ft-dec-in", label: "Fit ve ondalık basamaklı inç (1397)" },
  { value: "ft-dec", label: "Ondalık basamaklı fit (1398)" },
  { value: "in-frac", label: "Kesirli inç (1399)" },
  { value: "in-dec", label: "Ondalık basamaklı inç (1400)" },
];

const IMPERIAL_UNITS = new Set(["ft-frac", "ft-dec-in", "ft-dec", "in-frac", "in-dec"]);
const FRACTIONAL_UNITS = new Set(["ft-frac", "in-frac"]);

function isImperialUnit(v: DialogRecordValues): boolean {
  return typeof v.axisUnitToken === "string" && IMPERIAL_UNITS.has(v.axisUnitToken);
}

function isFractionalUnit(v: DialogRecordValues): boolean {
  return typeof v.axisUnitToken === "string" && FRACTIONAL_UNITS.has(v.axisUnitToken);
}

export const AXIS_DIALOG_SPEC: DialogSpec = {
  id: "axis-settings",
  title: "Aks Ayarları",
  subtitle: "4 sekme · kontur, taşma, sol/sağ/üst/alt balon, açı ve birim tokenları (02-aks-ayarlari.json)",
  defaultSize: "md",
  supportsFavorites: true,
  tabs: [
    // 1. Genel Ayarlar
    {
      id: "genel-ayarlar",
      label: "Genel Ayarlar",
      fields: [
        { id: "name", label: "Aks adı", kind: "text", controlId: 10040, placeholder: "A / 1" },
        { id: "suffix", label: "Eki", kind: "text", controlId: 10250, placeholder: "Opsiyonel ek" },
        {
          id: "extendToContour",
          label: "Aks sınırına uzat",
          kind: "checkbox",
          controlId: 65535,
          fullWidth: true,
        },
        {
          id: "extensionStartM",
          label: "Sol / Alt delta (taşma)",
          kind: "quantity",
          controlId: 10290,
          dimension: "length",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => u.inputWork.length,
          decimals: 2,
        },
        {
          id: "extensionEndM",
          label: "Sağ / Üst delta (taşma)",
          kind: "quantity",
          controlId: 10300,
          dimension: "length",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => u.inputWork.length,
          decimals: 2,
        },
        {
          id: "angleDeg",
          label: "Aks açısı",
          kind: "number",
          min: -180,
          max: 180,
          step: 0.5,
          unitSuffix: "°",
        },
        {
          id: "flattenInclinedOutsideContour",
          label: "Eğik aksları kontur dışında düzleştir",
          kind: "checkbox",
          controlId: 10001,
          fullWidth: true,
        },
        {
          id: "drawInnerContourLines",
          label: "Kontur içi çizgileri çiz",
          kind: "checkbox",
          controlId: 10000,
          fullWidth: true,
        },
        {
          id: "innerLineColor",
          label: "Kontur içi çizgi rengi",
          kind: "number",
          controlId: 10010,
          min: 1,
          max: 255,
          step: 1,
          visibleWhen: (v) => v.drawInnerContourLines !== false,
        },
        {
          id: "innerLineType",
          label: "Kontur içi çizgi tipi",
          kind: "select",
          controlId: 10080,
          options: AXIS_LINE_TYPE_OPTIONS,
          visibleWhen: (v) => v.drawInnerContourLines !== false,
        },
        {
          id: "outerLineColor",
          label: "Kontur dışı çizgi rengi",
          kind: "number",
          controlId: 10020,
          min: 1,
          max: 255,
          step: 1,
        },
        {
          id: "outerLineType",
          label: "Kontur dışı çizgi tipi",
          kind: "select",
          controlId: 10070,
          options: AXIS_LINE_TYPE_OPTIONS,
        },
        {
          id: "isMinor",
          label: "Tali aks",
          kind: "checkbox",
          controlId: 3657,
          fullWidth: true,
        },
      ],
    },

    // 2. Etiket Ayarları
    {
      id: "etiket-ayarlari",
      label: "Etiket Ayarları",
      fields: [
        {
          id: "bubbleRadiusM",
          label: "Etiket yarıçapı",
          kind: "quantity",
          controlId: 10210,
          dimension: "length",
          unitLayer: "drawing",
          resolveDisplayUnit: (u) => u.drawing.planLength,
          decimals: 1,
          minSI: 0.05,
        },
        {
          id: "labelHeightM",
          label: "Etiket yüksekliği",
          kind: "quantity",
          controlId: 10211,
          dimension: "length",
          unitLayer: "drawing",
          resolveDisplayUnit: (u) => u.drawing.planLength,
          decimals: 1,
          minSI: 0.05,
          visibleWhen: (v) => v.autoLabelHeight !== true,
        },
        {
          id: "autoLabelHeight",
          label: "Otomatik etiket yüksekliği",
          kind: "checkbox",
          controlId: 10031,
        },
        {
          id: "horizontalText",
          label: "Yatay yazı",
          kind: "checkbox",
          controlId: 10030,
        },
        {
          id: "bubbleColor",
          label: "Etiket rengi",
          kind: "number",
          controlId: 10200,
          min: 1,
          max: 255,
          step: 1,
        },
        {
          id: "textColor",
          label: "Yazı rengi",
          kind: "number",
          controlId: 10060,
          min: 1,
          max: 255,
          step: 1,
        },
        {
          id: "hasStartBubble",
          label: "Sol / Alt etiket var",
          kind: "checkbox",
          controlId: 10190,
          fullWidth: true,
        },
        {
          id: "startBubbleOffsetXM",
          label: "Sol / Alt etiket X",
          kind: "quantity",
          controlId: 10170,
          dimension: "length",
          unitLayer: "drawing",
          resolveDisplayUnit: (u) => u.drawing.planLength,
          decimals: 1,
          visibleWhen: (v) => v.hasStartBubble === true,
        },
        {
          id: "startBubbleOffsetYM",
          label: "Sol / Alt etiket Y",
          kind: "quantity",
          controlId: 10160,
          dimension: "length",
          unitLayer: "drawing",
          resolveDisplayUnit: (u) => u.drawing.planLength,
          decimals: 1,
          visibleWhen: (v) => v.hasStartBubble === true,
        },
        {
          id: "hasEndBubble",
          label: "Sağ / Üst etiket var",
          kind: "checkbox",
          controlId: 10180,
          fullWidth: true,
        },
        {
          id: "endBubbleOffsetXM",
          label: "Sağ / Üst etiket X",
          kind: "quantity",
          controlId: 10150,
          dimension: "length",
          unitLayer: "drawing",
          resolveDisplayUnit: (u) => u.drawing.planLength,
          decimals: 1,
          visibleWhen: (v) => v.hasEndBubble === true,
        },
        {
          id: "endBubbleOffsetYM",
          label: "Sağ / Üst etiket Y",
          kind: "quantity",
          controlId: 10140,
          dimension: "length",
          unitLayer: "drawing",
          resolveDisplayUnit: (u) => u.drawing.planLength,
          decimals: 1,
          visibleWhen: (v) => v.hasEndBubble === true,
        },
      ],
    },

    // 3. Bilgi Yazısı
    {
      id: "bilgi-yazisi",
      label: "Bilgi Yazısı",
      fields: [
        {
          id: "hasInfoText",
          label: "Bilgi yazısı var (Orijine uzaklık)",
          kind: "checkbox",
          controlId: 65535,
          fullWidth: true,
        },
        {
          id: "infoDistanceM",
          label: "Uzaklık",
          kind: "quantity",
          controlId: 10090,
          dimension: "length",
          unitLayer: "drawing",
          resolveDisplayUnit: (u) => u.drawing.planLength,
          decimals: 1,
          visibleWhen: (v) => v.hasInfoText === true,
        },
        {
          id: "infoHeightM",
          label: "Yükseklik",
          kind: "quantity",
          controlId: 10110,
          dimension: "length",
          unitLayer: "drawing",
          resolveDisplayUnit: (u) => u.drawing.planLength,
          decimals: 1,
          minSI: 0.02,
          visibleWhen: (v) => v.hasInfoText === true,
        },
        {
          id: "infoTextColor",
          label: "Yazı rengi",
          kind: "number",
          min: 1,
          max: 255,
          step: 1,
          visibleWhen: (v) => v.hasInfoText === true,
        },
      ],
    },

    // 4. Birimler
    {
      id: "birimler",
      label: "Birimler",
      fields: [
        {
          id: "axisUnitToken",
          label: "Birim",
          kind: "radio",
          controlId: 1394,
          orientation: "vertical",
          fullWidth: true,
          options: AXIS_UNIT_TOKEN_OPTIONS,
        },
        {
          id: "decimalPlaces",
          label: "Hane Sayısı",
          kind: "select",
          controlId: 1409,
          options: [
            { value: "0", label: "0" },
            { value: "1", label: "1" },
            { value: "2", label: "2" },
            { value: "3", label: "3" },
            { value: "4", label: "4" },
            { value: "5", label: "5" },
          ],
        },
        {
          id: "roundingStep",
          label: "Yuvarlama Aralığı",
          kind: "select",
          controlId: 1401,
          options: [
            { value: "none", label: "Yuvarlama yok" },
            { value: "0.01", label: "0.01" },
            { value: "0.1", label: "0.1" },
            { value: "0.25", label: "0.25" },
            { value: "0.5", label: "0.5" },
          ],
        },
        {
          id: "showZeroUnit",
          label: "Sıfır birimi göster",
          kind: "checkbox",
          controlId: 1405,
        },
        {
          id: "fractionMode",
          label: "Kesirler",
          kind: "select",
          controlId: 1403,
          options: [
            { value: "none", label: "Kesir yok" },
            { value: "1/2", label: "1/2" },
            { value: "1/4", label: "1/4" },
            { value: "1/8", label: "1/8" },
            { value: "1/16", label: "1/16" },
            { value: "1/32", label: "1/32" },
            { value: "1/64", label: "1/64" },
          ],
          visibleWhen: isFractionalUnit,
        },
        {
          id: "smallFractionText",
          label: "Küçük kesir yazısı",
          kind: "checkbox",
          controlId: 1404,
          visibleWhen: isFractionalUnit,
        },
        {
          id: "showZeroFeet",
          label: "Sıfır fiti göster",
          kind: "checkbox",
          controlId: 1406,
          visibleWhen: isImperialUnit,
        },
        {
          id: "showZeroInchBetween0And1",
          label: "0-1 aralığında sıfır inç'i göster",
          kind: "checkbox",
          controlId: 1407,
          visibleWhen: isImperialUnit,
        },
        {
          id: "showAbsoluteZeroInch",
          label: "Mutlak sıfır inç'i göster",
          kind: "checkbox",
          controlId: 1408,
          visibleWhen: isImperialUnit,
        },
      ],
    },
  ],
};

function computeAxisAngleDeg(axis: AxisEntityV2): number {
  const dx = axis.end.x - axis.start.x;
  const dy = axis.end.y - axis.start.y;
  if (Math.hypot(dx, dy) < 1e-9) {
    return 0;
  }
  const deg = (Math.atan2(dy, dx) * 180) / Math.PI;
  return Number(deg.toFixed(2));
}

export function axisEntityToDialogRecord(axis: AxisEntityV2): DialogRecordValues {
  return {
    name: axis.name,
    suffix: "",
    extendToContour: true,
    extensionStartM: axis.extensionStartM,
    extensionEndM: axis.extensionEndM,
    angleDeg: computeAxisAngleDeg(axis),
    flattenInclinedOutsideContour: false,
    drawInnerContourLines: true,
    innerLineColor: 65,
    innerLineType: "CENTER2",
    outerLineColor: 65,
    outerLineType: "CENTER2",
    isMinor: axis.isMinor,
    bubbleRadiusM: 0.175,
    labelHeightM: 0.25,
    autoLabelHeight: false,
    horizontalText: true,
    bubbleColor: 111,
    textColor: 63,
    hasStartBubble: axis.labelSide === "both" || axis.labelSide === "start",
    startBubbleOffsetXM: 0,
    startBubbleOffsetYM: 0,
    hasEndBubble: axis.labelSide === "both" || axis.labelSide === "end",
    endBubbleOffsetXM: 0,
    endBubbleOffsetYM: 0,
    hasInfoText: false,
    infoDistanceM: 0.5,
    infoHeightM: 0.1,
    infoTextColor: 64,
    axisUnitToken: "cm",
    decimalPlaces: "0",
    roundingStep: "none",
    showZeroUnit: true,
    fractionMode: "none",
    smallFractionText: false,
    showZeroFeet: false,
    showZeroInchBetween0And1: false,
    showAbsoluteZeroInch: false,
  };
}

function resolveAxisLabelSide(hasStart: boolean, hasEnd: boolean): AxisEntityV2["labelSide"] {
  if (hasStart && hasEnd) return "both";
  if (hasStart) return "start";
  if (hasEnd) return "end";
  return "none";
}

/**
 * Onaylanan `Aks Ayarları` oturumunu açık `CommandBus` diyalog işlemine sahneler.
 */
export function commitAxisDialogToCommandBus(
  bus: CommandBus,
  targetAxes: readonly AxisEntityV2[],
  session: DialogSessionState,
): void {
  const compiled = compileDialogCommitPatch(session);
  if (!compiled.valid) {
    const msg = Object.values(compiled.errors)[0] ?? "Aks ayarları doğrulama hatası.";
    throw new Error(msg);
  }
  const p = compiled.patch;
  if (Object.keys(p).length === 0) {
    return;
  }

  for (const axis of targetAxes) {
    const currentHasStart = axis.labelSide === "both" || axis.labelSide === "start";
    const currentHasEnd = axis.labelSide === "both" || axis.labelSide === "end";
    const nextHasStart = typeof p.hasStartBubble === "boolean" ? p.hasStartBubble : currentHasStart;
    const nextHasEnd = typeof p.hasEndBubble === "boolean" ? p.hasEndBubble : currentHasEnd;

    const updated: AxisEntityV2 = {
      ...axis,
      name: typeof p.name === "string" && targetAxes.length === 1 ? p.name : axis.name,
      extensionStartM:
        typeof p.extensionStartM === "number" ? p.extensionStartM : axis.extensionStartM,
      extensionEndM: typeof p.extensionEndM === "number" ? p.extensionEndM : axis.extensionEndM,
      isMinor: typeof p.isMinor === "boolean" ? p.isMinor : axis.isMinor,
      labelSide: resolveAxisLabelSide(nextHasStart, nextHasEnd),
    };

    bus.stageDialogCommand({ type: "UpsertEntity", entity: updated });
  }
}
