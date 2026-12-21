import {
  createShearWallOpeningV2,
  type CommandBus,
  type ShearWallOpeningEntityV2,
} from "../../../../lib/hsyncad/document-v2";
import {
  compileDialogCommitPatch,
  type DialogRecordValues,
  type DialogSelectOption,
  type DialogSessionState,
  type DialogSpec,
} from "../dialog-spec";
import { AXIS_UNIT_TOKEN_OPTIONS } from "./axis-settings";
import { BEAM_LINE_TYPE_OPTIONS } from "./beam-11";

/**
 * Yerleşmiş Perde Boşluğu Ayarları — 6 Sekmeli Gerçek Görsel Atlas Şeması
 * (`02a-perde-boslugu-pencere-v-gt-0.json` & `02b-perde-boslugu-kapi-v-eq-0.json`)
 *
 * Birebir 6 Sekme:
 *  1. Tipler
 *  2. Yerleşim
 *  3. Çizim
 *  4. Boşluk Donatıları
 *  5. Birimler
 *  6. Yapı Bileşenleri
 *
 * Kritik N4 Kuralı:
 * - `vBottomM === 0` => Kapı Alt Sınır Çentiği (`bottomNotch_v0` / `boundaryNotch`):
 *   Alt kenar yatay donatısı ve alt köşe çapraz donatıları gizlenir.
 * - `vBottomM > 0`   => Pencere İç Halkası (`interiorHole_vPos` / `interiorLoop`):
 *   4 kenar (üst, sol, sağ, alt) + 4 köşe çapraz donatı (`Ø12`/`Ø14`) görünür.
 */

export const OPENING_BAR_DIAMETER_OPTIONS: readonly DialogSelectOption[] = [
  { value: "10", label: "Ø10" },
  { value: "12", label: "Ø12" },
  { value: "14", label: "Ø14" },
  { value: "16", label: "Ø16" },
  { value: "18", label: "Ø18" },
  { value: "20", label: "Ø20" },
];

export const OPENING_STIRRUP_DIAMETER_OPTIONS: readonly DialogSelectOption[] = [
  { value: "8", label: "Ø8" },
  { value: "10", label: "Ø10" },
  { value: "12", label: "Ø12" },
];

function isInteriorWindowOpening(v: DialogRecordValues): boolean {
  const kot = typeof v.vBottomM === "number" ? v.vBottomM : Number(v.vBottomM ?? 0);
  return Number.isFinite(kot) && kot > 0;
}

const OPENING_ADD_COMPONENT_CHILD_SPEC: DialogSpec = {
  id: "add-structural-component",
  title: "Yapı Bileşeni Ekle",
  subtitle: "Perde boşluğuna bağlı yapı bileşeni tanımı",
  defaultSize: "sm",
  tabs: [
    {
      id: "main",
      label: "Bileşen",
      fields: [
        { id: "componentName", label: "Bileşen Adı", kind: "text", placeholder: "Örn. Denizlik / Doğrama" },
        {
          id: "componentType",
          label: "Tip",
          kind: "select",
          options: [
            { value: "Doğrama", label: "Doğrama" },
            { value: "Denizlik", label: "Denizlik / Söve" },
            { value: "Yalıtım", label: "Yalıtım" },
          ],
        },
        { id: "proportional", label: "Orantılı metraj", kind: "checkbox" },
        { id: "qualifier", label: "Niteleyici", kind: "text" },
      ],
    },
  ],
};

export const WALL_OPENING_6TAB_DIALOG_SPEC: DialogSpec = {
  id: "wall-opening-6tab",
  title: "Kapı/Pencere Ayarları",
  subtitle: "6 sekme · v=0 kapı sınır çentiği (bottomNotch_v0) vs v>0 pencere iç halkası (interiorHole_vPos)",
  defaultSize: "lg",
  supportsFavorites: false,
  childDialogs: {
    "add-structural-component": OPENING_ADD_COMPONENT_CHILD_SPEC,
  },
  tabs: [
    // 1. Tipler
    {
      id: "tipler",
      label: "Tipler",
      fields: [
        {
          id: "openingTemplate",
          label: "Boşluk Kütüphane Tipi",
          kind: "select",
          controlId: 10560,
          fullWidth: true,
          options: [
            { value: "window-standard", label: "Pencere — Standart İç Halka (v > 0)" },
            { value: "door-standard", label: "Kapı — Standart Alt Sınır Çentiği (v = 0)" },
            { value: "elevator-door", label: "Asansör Perde Kapısı (v = 0)" },
            { value: "mep-slot", label: "Tesisat / Havalandırma Boşluğu (v > 0)" },
          ],
        },
        { id: "name", label: "İsim", kind: "text", controlId: 1034, placeholder: "K02 / P01" },
        { id: "showLabel", label: "İsimlendir", kind: "checkbox", controlId: 1683 },
        { id: "section3D", label: "3B kesit", kind: "checkbox", controlId: 1032 },
        {
          id: "openingAngleDeg",
          label: "Açılış açısı (DIOPAR)",
          kind: "number",
          controlId: 10740,
          min: 0,
          max: 180,
          step: 5,
          unitSuffix: "°",
        },
      ],
    },

    // 2. Yerleşim
    {
      id: "yerlesim",
      label: "Yerleşim",
      fields: [
        {
          id: "uOffsetM",
          label: "Mesafe (u)",
          kind: "quantity",
          controlId: 10700,
          dimension: "length",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => u.inputWork.length,
          decimals: 2,
          minSI: 0,
        },
        {
          id: "vBottomM",
          label: "Kot (v)",
          kind: "quantity",
          controlId: 10730,
          dimension: "length",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => u.inputWork.length,
          decimals: 2,
          minSI: 0,
          description: "v = 0 → kapı sınır çentiği (bottomNotch_v0); v > 0 → pencere iç halkası (interiorHole_vPos)",
        },
        {
          id: "boundaryKindBanner",
          label: "Boşluk Topoloji Sınıflandırması (N4)",
          kind: "infoBanner",
          tone: "accent",
          fullWidth: true,
          message:
            "Perde boşluğu alt kotuna (v) göre otomatik sınıflandırılır.",
          dynamicMessage: (v) =>
            isInteriorWindowOpening(v)
              ? "Pencere İç Halkası (interiorHole_vPos / interiorLoop): Alt kot v > 0 olduğundan 4 kenar ve 4 köşe boşluk donatısı aktiftir."
              : "Kapı Alt Sınır Çentiği (bottomNotch_v0 / boundaryNotch): Alt kot v = 0 olduğundan alt kenar boşluk donatısı devre dışıdır.",
        },
        {
          id: "heightM",
          label: "Yükseklik",
          kind: "quantity",
          controlId: 10720,
          dimension: "length",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => u.inputWork.length,
          decimals: 2,
          minSI: 0.1,
        },
        {
          id: "designHeightM",
          label: "Dizayn Yüksekliği",
          kind: "quantity",
          controlId: 10820,
          dimension: "length",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => u.inputWork.length,
          decimals: 2,
          readonly: true,
        },
        {
          id: "widthM",
          label: "Genişlik",
          kind: "quantity",
          controlId: 10710,
          dimension: "length",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => u.inputWork.length,
          decimals: 2,
          minSI: 0.1,
        },
        {
          id: "designWidthM",
          label: "Dizayn Genişliği",
          kind: "quantity",
          controlId: 10810,
          dimension: "length",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => u.inputWork.length,
          decimals: 2,
          readonly: true,
        },
        {
          id: "thicknessEqualsWall",
          label: "Kalınlık duvar kalınlığına eşit",
          kind: "checkbox",
          controlId: 1041,
          fullWidth: true,
        },
        {
          id: "thicknessM",
          label: "Kalınlık",
          kind: "quantity",
          controlId: 10721,
          dimension: "length",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => u.inputWork.section,
          decimals: 2,
          minSI: 0.05,
          visibleWhen: (v) => v.thicknessEqualsWall === false,
        },
        {
          id: "eccentricityM",
          label: "Kaçıklık",
          kind: "quantity",
          controlId: 10722,
          dimension: "length",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => u.inputWork.section,
          decimals: 2,
        },
        {
          id: "colorIndex",
          label: "Renk",
          kind: "number",
          min: 1,
          max: 255,
          step: 1,
        },
        {
          id: "hasOverhang",
          label: "Taşma var",
          kind: "checkbox",
          controlId: 1546,
          fullWidth: true,
        },
        {
          id: "overhangLeftM",
          label: "Sol taşma",
          kind: "quantity",
          controlId: 1550,
          dimension: "length",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => u.inputWork.section,
          decimals: 1,
          visibleWhen: (v) => v.hasOverhang === true,
        },
        {
          id: "overhangRightM",
          label: "Sağ taşma",
          kind: "quantity",
          controlId: 1551,
          dimension: "length",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => u.inputWork.section,
          decimals: 1,
          visibleWhen: (v) => v.hasOverhang === true,
        },
        {
          id: "openingStyle",
          label: "Yerleşim Biçimi",
          kind: "radio",
          controlId: 1178,
          options: [
            { value: "flat", label: "Düz Kapı/Pencere (1178)" },
            { value: "inclined", label: "Eğik Kapı/Pencere (1177)" },
          ],
        },
        { id: "symmetryX", label: "X Simetri", kind: "checkbox", controlId: 1042 },
        { id: "symmetryY", label: "Y Simetri", kind: "checkbox", controlId: 1043 },
        {
          id: "wallReferenceSide",
          label: "Duvar Referansı",
          kind: "radio",
          controlId: 1035,
          options: [
            { value: "top", label: "Duvar üstü (1035)" },
            { value: "axis", label: "Duvar aksı (1037)" },
            { value: "bottom", label: "Duvar altı (1038)" },
          ],
        },
      ],
    },

    // 3. Çizim
    {
      id: "cizim",
      label: "Çizim",
      fields: [
        {
          id: "labelStyle",
          label: "Etiket Tipi",
          kind: "radio",
          controlId: 1503,
          options: [
            { value: "none", label: "Etiket yok (1505)" },
            { value: "type1", label: "Etiket tipi 1 (1503)" },
            { value: "type2", label: "Etiket tipi 2 (1504)" },
          ],
        },
        {
          id: "labelWidthM",
          label: "Etiket genişliği",
          kind: "quantity",
          controlId: 10680,
          dimension: "length",
          unitLayer: "drawing",
          resolveDisplayUnit: (u) => u.drawing.planLength,
          decimals: 1,
          visibleWhen: (v) => v.labelStyle !== "none",
        },
        {
          id: "labelHeightM",
          label: "Etiket yazı yüksekliği",
          kind: "quantity",
          controlId: 10670,
          dimension: "length",
          unitLayer: "drawing",
          resolveDisplayUnit: (u) => u.drawing.planLength,
          decimals: 1,
          visibleWhen: (v) => v.labelStyle !== "none",
        },
        {
          id: "drawWallTraces",
          label: "Duvar İzleri",
          kind: "checkbox",
          controlId: 65535,
          fullWidth: true,
        },
        {
          id: "traceColorSameAsOpening",
          label: "İz rengi kapı/pencere ile aynı",
          kind: "checkbox",
          controlId: 1683,
          visibleWhen: (v) => v.drawWallTraces === true,
        },
        {
          id: "traceLineColor",
          label: "İz çizgi rengi",
          kind: "number",
          min: 1,
          max: 255,
          step: 1,
          visibleWhen: (v) => v.drawWallTraces === true && v.traceColorSameAsOpening === false,
        },
        {
          id: "traceLineType",
          label: "İz çizgi tipi",
          kind: "select",
          controlId: 3391,
          options: BEAM_LINE_TYPE_OPTIONS,
          visibleWhen: (v) => v.drawWallTraces === true,
        },
      ],
    },

    // 4. Boşluk Donatıları
    {
      id: "bosluk-donatilari",
      label: "Boşluk Donatıları",
      fields: [
        {
          id: "autoCalculateRebar",
          label: "Otomatik hesap",
          kind: "checkbox",
          controlId: 4502,
          fullWidth: true,
        },
        // Üst kenar (yatay lento)
        {
          id: "topEdgeEnabled",
          label: "Üst kenar yatay donatısı",
          kind: "checkbox",
          controlId: 3797,
          fullWidth: true,
          visibleWhen: (v) => v.autoCalculateRebar === false,
        },
        {
          id: "topEdgeBandWidthM",
          label: "Üst kenar band genişliği",
          kind: "quantity",
          controlId: 4489,
          dimension: "length",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => u.inputWork.section,
          decimals: 1,
          minSI: 0.1,
          visibleWhen: (v) => v.autoCalculateRebar === false && v.topEdgeEnabled !== false,
        },
        {
          id: "topEdgeBarCount",
          label: "Üst kenar donatı adedi",
          kind: "number",
          controlId: 4490,
          min: 1,
          max: 12,
          step: 1,
          visibleWhen: (v) => v.autoCalculateRebar === false && v.topEdgeEnabled !== false,
        },
        {
          id: "topEdgeBarDiaMm",
          label: "Üst kenar donatı çapı",
          kind: "select",
          controlId: 4491,
          options: OPENING_BAR_DIAMETER_OPTIONS,
          visibleWhen: (v) => v.autoCalculateRebar === false && v.topEdgeEnabled !== false,
        },
        // Sol kenar (düşey)
        {
          id: "leftEdgeEnabled",
          label: "Sol kenar düşey donatısı",
          kind: "checkbox",
          controlId: 3802,
          fullWidth: true,
          visibleWhen: (v) => v.autoCalculateRebar === false,
        },
        {
          id: "leftEdgeBandWidthM",
          label: "Sol kenar band genişliği",
          kind: "quantity",
          controlId: 4499,
          dimension: "length",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => u.inputWork.section,
          decimals: 1,
          minSI: 0.1,
          visibleWhen: (v) => v.autoCalculateRebar === false && v.leftEdgeEnabled !== false,
        },
        {
          id: "leftEdgeBarCount",
          label: "Sol kenar donatı adedi",
          kind: "number",
          controlId: 4500,
          min: 1,
          max: 12,
          step: 1,
          visibleWhen: (v) => v.autoCalculateRebar === false && v.leftEdgeEnabled !== false,
        },
        {
          id: "leftEdgeBarDiaMm",
          label: "Sol kenar donatı çapı",
          kind: "select",
          controlId: 4501,
          options: OPENING_BAR_DIAMETER_OPTIONS,
          visibleWhen: (v) => v.autoCalculateRebar === false && v.leftEdgeEnabled !== false,
        },
        // Sağ kenar (düşey)
        {
          id: "rightEdgeEnabled",
          label: "Sağ kenar düşey donatısı",
          kind: "checkbox",
          controlId: 3798,
          fullWidth: true,
          visibleWhen: (v) => v.autoCalculateRebar === false,
        },
        {
          id: "rightEdgeBandWidthM",
          label: "Sağ kenar band genişliği",
          kind: "quantity",
          controlId: 4492,
          dimension: "length",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => u.inputWork.section,
          decimals: 1,
          minSI: 0.1,
          visibleWhen: (v) => v.autoCalculateRebar === false && v.rightEdgeEnabled !== false,
        },
        {
          id: "rightEdgeBarCount",
          label: "Sağ kenar donatı adedi",
          kind: "number",
          controlId: 4493,
          min: 1,
          max: 12,
          step: 1,
          visibleWhen: (v) => v.autoCalculateRebar === false && v.rightEdgeEnabled !== false,
        },
        {
          id: "rightEdgeBarDiaMm",
          label: "Sağ kenar donatı çapı",
          kind: "select",
          controlId: 4494,
          options: OPENING_BAR_DIAMETER_OPTIONS,
          visibleWhen: (v) => v.autoCalculateRebar === false && v.rightEdgeEnabled !== false,
        },
        // Alt kenar (YALNIZ v > 0 pencere iç halkası!)
        {
          id: "bottomEdgeEnabled",
          label: "Alt kenar yatay donatısı (yalnız v > 0 pencere)",
          kind: "checkbox",
          controlId: 3801,
          fullWidth: true,
          visibleWhen: (v) => isInteriorWindowOpening(v) && v.autoCalculateRebar === false,
        },
        {
          id: "bottomEdgeBandWidthM",
          label: "Alt kenar band genişliği",
          kind: "quantity",
          controlId: 4496,
          dimension: "length",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => u.inputWork.section,
          decimals: 1,
          minSI: 0.1,
          visibleWhen: (v) =>
            isInteriorWindowOpening(v) &&
            v.autoCalculateRebar === false &&
            v.bottomEdgeEnabled !== false,
        },
        {
          id: "bottomEdgeBarCount",
          label: "Alt kenar donatı adedi",
          kind: "number",
          controlId: 4497,
          min: 1,
          max: 12,
          step: 1,
          visibleWhen: (v) =>
            isInteriorWindowOpening(v) &&
            v.autoCalculateRebar === false &&
            v.bottomEdgeEnabled !== false,
        },
        {
          id: "bottomEdgeBarDiaMm",
          label: "Alt kenar donatı çapı",
          kind: "select",
          controlId: 4498,
          options: OPENING_BAR_DIAMETER_OPTIONS,
          visibleWhen: (v) =>
            isInteriorWindowOpening(v) &&
            v.autoCalculateRebar === false &&
            v.bottomEdgeEnabled !== false,
        },
        // Köşe çapraz donatıları
        {
          id: "diagonalBarsEnabled",
          label: "Köşe çapraz donatıları (Ø12 / Ø14)",
          kind: "checkbox",
          fullWidth: true,
        },
        {
          id: "diagonalBarDiaMm",
          label: "Çapraz donatı çapı",
          kind: "select",
          options: OPENING_BAR_DIAMETER_OPTIONS,
          visibleWhen: (v) => v.diagonalBarsEnabled === true,
        },
        {
          id: "diagonalBarCountPerCorner",
          label: "Köşe başına çapraz adet",
          kind: "number",
          min: 1,
          max: 4,
          step: 1,
          visibleWhen: (v) => v.diagonalBarsEnabled === true,
        },
        {
          id: "bottomCornerDiagonalsEnabled",
          label: "Alt köşe çapraz donatıları (yalnız v > 0 pencere)",
          kind: "checkbox",
          fullWidth: true,
          visibleWhen: (v) => isInteriorWindowOpening(v) && v.diagonalBarsEnabled === true,
        },
        // Etriye & Kenetlenme
        {
          id: "stirrupDiaMm",
          label: "Etriye çapı",
          kind: "select",
          controlId: 1201,
          options: OPENING_STIRRUP_DIAMETER_OPTIONS,
          visibleWhen: (v) => v.autoCalculateRebar === false,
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
          visibleWhen: (v) => v.autoCalculateRebar === false,
        },
        {
          id: "anchorageLengthM",
          label: "Kenetlenme boyu",
          kind: "quantity",
          dimension: "length",
          unitLayer: "design",
          resolveDisplayUnit: (u) => u.design.length,
          decimals: 2,
          minSI: 0.3,
          visibleWhen: (v) => v.autoCalculateRebar === false,
        },
      ],
    },

    // 5. Birimler
    {
      id: "birimler",
      label: "Birimler",
      fields: [
        {
          id: "openingUnitToken",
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
      ],
    },

    // 6. Yapı Bileşenleri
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

export function shearWallOpeningToDialogRecord(
  opening: ShearWallOpeningEntityV2,
): DialogRecordValues {
  const diaStr = String(opening.openingRebar.barDiameterMm);
  const stirrupStr = String(opening.openingRebar.stirrupDiameterMm ?? 8);
  const isWindow = opening.vBottomM > 0;

  return {
    openingTemplate: isWindow ? "window-standard" : "door-standard",
    name: opening.name,
    showLabel: false,
    section3D: false,
    openingAngleDeg: 0,
    uOffsetM: opening.uOffsetM,
    vBottomM: opening.vBottomM,
    heightM: opening.heightM,
    designHeightM: opening.heightM,
    widthM: opening.widthM,
    designWidthM: opening.widthM,
    thicknessEqualsWall: true,
    thicknessM: 0.3,
    eccentricityM: 0,
    colorIndex: 95,
    hasOverhang: false,
    overhangLeftM: 0.05,
    overhangRightM: 0.05,
    openingStyle: "flat",
    symmetryX: false,
    symmetryY: false,
    wallReferenceSide: "top",
    labelStyle: "type1",
    labelWidthM: 0.25,
    labelHeightM: 0.125,
    drawWallTraces: true,
    traceColorSameAsOpening: true,
    traceLineColor: 95,
    traceLineType: "CONTINUOUS",
    autoCalculateRebar: true,
    topEdgeEnabled: true,
    topEdgeBandWidthM: 0.3,
    topEdgeBarCount: opening.openingRebar.barCountPerSide,
    topEdgeBarDiaMm: diaStr,
    leftEdgeEnabled: true,
    leftEdgeBandWidthM: 0.3,
    leftEdgeBarCount: opening.openingRebar.barCountPerSide,
    leftEdgeBarDiaMm: diaStr,
    rightEdgeEnabled: true,
    rightEdgeBandWidthM: 0.3,
    rightEdgeBarCount: opening.openingRebar.barCountPerSide,
    rightEdgeBarDiaMm: diaStr,
    bottomEdgeEnabled: isWindow,
    bottomEdgeBandWidthM: 0.3,
    bottomEdgeBarCount: opening.openingRebar.barCountPerSide,
    bottomEdgeBarDiaMm: diaStr,
    diagonalBarsEnabled: opening.openingRebar.diagonalBarsEnabled,
    diagonalBarDiaMm: diaStr,
    diagonalBarCountPerCorner: 2,
    bottomCornerDiagonalsEnabled: isWindow && opening.openingRebar.diagonalBarsEnabled,
    stirrupDiaMm: stirrupStr,
    stirrupSpacingM: opening.openingRebar.stirrupSpacingM ?? 0.15,
    anchorageLengthM: opening.openingRebar.anchorageLengthM,
    openingUnitToken: "cm",
    decimalPlaces: "0",
    roundingStep: "none",
    showZeroUnit: true,
    components: [],
  };
}

/**
 * Onaylanan 6-sekmeli `Perde Boşluğu` oturumunu açık `CommandBus` işlemine sahneler.
 * `v === 0` (`bottomNotch_v0`) ve `v > 0` (`interiorHole_vPos`) ayrımını `createShearWallOpeningV2` ile kesinleştirir.
 */
export function commitWallOpeningDialogToCommandBus(
  bus: CommandBus,
  targetOpening: ShearWallOpeningEntityV2,
  session: DialogSessionState,
): void {
  const compiled = compileDialogCommitPatch(session);
  if (!compiled.valid) {
    const msg = Object.values(compiled.errors)[0] ?? "Perde boşluğu ayarları doğrulama hatası.";
    throw new Error(msg);
  }
  const p = compiled.patch;
  if (Object.keys(p).length === 0) {
    return;
  }

  const nextVBottomM = typeof p.vBottomM === "number" ? p.vBottomM : targetOpening.vBottomM;
  const parsedDia =
    typeof p.topEdgeBarDiaMm === "string"
      ? Number(p.topEdgeBarDiaMm)
      : typeof p.diagonalBarDiaMm === "string"
        ? Number(p.diagonalBarDiaMm)
        : targetOpening.openingRebar.barDiameterMm;
  const parsedStirrupDia =
    typeof p.stirrupDiaMm === "string"
      ? Number(p.stirrupDiaMm)
      : targetOpening.openingRebar.stirrupDiameterMm;

  const rebuilt = createShearWallOpeningV2({
    id: targetOpening.id,
    nativeId: targetOpening.nativeId,
    name: typeof p.name === "string" ? p.name : targetOpening.name,
    floorId: targetOpening.floorId,
    hostId: targetOpening.hostId,
    uOffsetM: typeof p.uOffsetM === "number" ? p.uOffsetM : targetOpening.uOffsetM,
    vBottomM: nextVBottomM,
    widthM: typeof p.widthM === "number" ? p.widthM : targetOpening.widthM,
    heightM: typeof p.heightM === "number" ? p.heightM : targetOpening.heightM,
    openingRebar: {
      enabled: targetOpening.openingRebar.enabled,
      barDiameterMm: Number.isFinite(parsedDia) ? parsedDia : targetOpening.openingRebar.barDiameterMm,
      barCountPerSide:
        typeof p.topEdgeBarCount === "number"
          ? p.topEdgeBarCount
          : targetOpening.openingRebar.barCountPerSide,
      anchorageLengthM:
        typeof p.anchorageLengthM === "number"
          ? p.anchorageLengthM
          : targetOpening.openingRebar.anchorageLengthM,
      diagonalBarsEnabled:
        typeof p.diagonalBarsEnabled === "boolean"
          ? p.diagonalBarsEnabled
          : nextVBottomM > 0,
      ...(parsedStirrupDia !== undefined && Number.isFinite(parsedStirrupDia)
        ? { stirrupDiameterMm: parsedStirrupDia }
        : {}),
      ...(typeof p.stirrupSpacingM === "number"
        ? { stirrupSpacingM: p.stirrupSpacingM }
        : targetOpening.openingRebar.stirrupSpacingM !== undefined
          ? { stirrupSpacingM: targetOpening.openingRebar.stirrupSpacingM }
          : {}),
    },
    dwgProvenance: targetOpening.dwgProvenance,
  });

  bus.stageDialogCommand({ type: "UpsertEntity", entity: rebuilt });
}
