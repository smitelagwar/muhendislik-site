import type { ColumnEntityV2, CommandBus } from "../../../../lib/hsyncad/document-v2";
import {
  compileDialogCommitPatch,
  type DialogRecordValues,
  type DialogSelectOption,
  type DialogSessionState,
  type DialogSpec,
} from "../dialog-spec";
import { BEAM_FRP_MATERIAL_OPTIONS, BEAM_LINE_TYPE_OPTIONS } from "./beam-11";

/**
 * Kolon Ayarları — 11 Sekmeli Gerçek Görsel Atlas Şeması (`04-kolon-ayarlari.json` + Temel Zımbalama)
 *
 * Sekmeler:
 *  1. Genel Ayarlar (Dikdörtgen/Daire/Poligon, b1/b2, kacX/kacY, worldLockedFace, daireNoktaSayisi=25, kot/ustKot)
 *  2. Yazılar
 *  3. Statik/Betonarme
 *  4. TBDY 2018
 *  5. Sıcaklık Parametreleri
 *  6. Rijitlik Azaltılması
 *  7. Performans Analizi
 *  8. Mantolama
 *  9. Zımbalama-Döşeme
 * 10. Zımbalama-Temel
 * 11. Yapı Bileşenleri
 */

export const PUNCHING_REBAR_TYPE_OPTIONS: readonly DialogSelectOption[] = [
  { value: "none", label: "Zımbalama donatısız" },
  { value: "ties", label: "Düzgün yayılı çirozlar" },
  { value: "chairs", label: "Düzgün yayılı sehpa donatıları" },
  { value: "studs", label: "Düzgün yayılı kayma kamaları" },
  { value: "closedStirrupStrips", label: "Kapalı etriye şeritleri" },
  { value: "studRails", label: "Kayma kaması rayları" },
];

export const REBAR_DIAMETER_OPTIONS: readonly DialogSelectOption[] = [
  { value: "8", label: "Ø8" },
  { value: "10", label: "Ø10" },
  { value: "12", label: "Ø12" },
  { value: "14", label: "Ø14" },
  { value: "16", label: "Ø16" },
  { value: "18", label: "Ø18" },
  { value: "20", label: "Ø20" },
  { value: "22", label: "Ø22" },
  { value: "24", label: "Ø24" },
  { value: "26", label: "Ø26" },
];

const POLYGON_COLUMN_CHILD_SPEC: DialogSpec = {
  id: "polygon-column-editor",
  title: "Poligon Kolon Kesit Editörü",
  subtitle: "Çokgen kolon köşe koordinatları (yerel eksen, m)",
  defaultSize: "md",
  tabs: [
    {
      id: "vertices",
      label: "Köşe Noktaları",
      fields: [
        {
          id: "polygonPreset",
          label: "Hazır Poligon Tipi",
          kind: "select",
          options: [
            { value: "L", label: "L Tipi Poligon Kolon" },
            { value: "T", label: "T Tipi Poligon Kolon" },
            { value: "U", label: "U Tipi Poligon Kolon" },
            { value: "custom", label: "Kullanıcı Tanımlı Köşeler" },
          ],
        },
        {
          id: "polygonVertices",
          label: "Köşe Tablosu",
          kind: "table",
          emptyMessage: "En az 3 köşe noktası tanımlanmalıdır.",
          columns: [
            { key: "index", label: "#" },
            { key: "x", label: "X", unitSuffix: "m", cellType: "number", editable: true },
            { key: "y", label: "Y", unitSuffix: "m", cellType: "number", editable: true },
          ],
        },
      ],
    },
  ],
};

const COLUMN_ADD_COMPONENT_CHILD_SPEC: DialogSpec = {
  id: "add-structural-component",
  title: "Yapı Bileşeni Ekle",
  subtitle: "Kolona bağlı ikincil yapı bileşeni tanımı",
  defaultSize: "sm",
  tabs: [
    {
      id: "main",
      label: "Bileşen",
      fields: [
        { id: "componentName", label: "Bileşen Adı", kind: "text", placeholder: "Örn. Kolon sıvası" },
        {
          id: "componentType",
          label: "Tip",
          kind: "select",
          options: [
            { value: "Betonarme", label: "Betonarme" },
            { value: "Kaplama", label: "Kaplama / Sıva" },
            { value: "Mantolama", label: "Güçlendirme Mantosu" },
          ],
        },
        { id: "proportional", label: "Orantılı metraj", kind: "checkbox" },
        { id: "qualifier", label: "Niteleyici", kind: "text" },
      ],
    },
  ],
};

export const COLUMN_DIALOG_SPEC: DialogSpec = {
  id: "column-settings",
  title: "Kolon Ayarları",
  subtitle: "11 sekme · Dikdörtgen/Daire (25 nokta)/Poligon, sabit dünya yüzü ve zımbalama (04-kolon-ayarlari.json)",
  defaultSize: "lg",
  supportsFavorites: true,
  childDialogs: {
    "polygon-column-editor": POLYGON_COLUMN_CHILD_SPEC,
    "add-structural-component": COLUMN_ADD_COMPONENT_CHILD_SPEC,
  },
  tabs: [
    // 1. Genel Ayarlar
    {
      id: "genel-ayarlar",
      label: "Genel Ayarlar",
      fields: [
        { id: "name", label: "Kolon adı", kind: "text", controlId: 10130, placeholder: "S01" },
        { id: "groupName", label: "Grup adı", kind: "text", controlId: 10191, placeholder: "Opsiyonel" },
        {
          id: "sectionKind",
          label: "Kesit Tipi",
          kind: "radio",
          fullWidth: true,
          options: [
            { value: "rect", label: "Dikdörtgen" },
            { value: "circle", label: "Daire (Ø)" },
            { value: "polygon", label: "Poligon" },
          ],
        },
        {
          id: "bM",
          label: "Genişlik (b1)",
          kind: "quantity",
          controlId: 10000,
          dimension: "length",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => u.inputWork.section,
          decimals: 2,
          minSI: 0.25,
          maxSI: 3.0,
          visibleWhen: (v) => v.sectionKind === "rect",
        },
        {
          id: "hM",
          label: "Yükseklik (b2)",
          kind: "quantity",
          controlId: 10010,
          dimension: "length",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => u.inputWork.section,
          decimals: 2,
          minSI: 0.25,
          maxSI: 3.0,
          visibleWhen: (v) => v.sectionKind === "rect",
        },
        {
          id: "diameterM",
          label: "Daire Çapı (Ø)",
          kind: "quantity",
          controlId: 10000,
          dimension: "length",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => u.inputWork.section,
          decimals: 2,
          minSI: 0.3,
          maxSI: 3.0,
          visibleWhen: (v) => v.sectionKind === "circle",
        },
        {
          id: "circlePointCount",
          label: "Daire kolon nokta sayısı",
          kind: "number",
          controlId: 10290,
          min: 8,
          max: 120,
          step: 1,
          description: "ideCAD 11.28 varsayılanı: 25 nokta",
          visibleWhen: (v) => v.sectionKind === "circle",
        },
        {
          id: "polygonColumnTrigger",
          label: "Poligon Kesit",
          kind: "childDialogTrigger",
          controlId: 10060,
          buttonLabel: "Poligon Kolon...",
          childDialogId: "polygon-column-editor",
          visibleWhen: (v) => v.sectionKind === "polygon",
        },
        {
          id: "eccentricityXM",
          label: "Kaçıklık X",
          kind: "quantity",
          controlId: 10051,
          dimension: "length",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => u.inputWork.section,
          decimals: 2,
        },
        {
          id: "eccentricityYM",
          label: "Kaçıklık Y",
          kind: "quantity",
          controlId: 10020,
          dimension: "length",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => u.inputWork.section,
          decimals: 2,
        },
        {
          id: "worldLockedFaceMode",
          label: "Sabit Dünya Yüzü Kilidi (worldLockedFace)",
          kind: "select",
          fullWidth: true,
          options: [
            { value: "none", label: "Serbest (Aks merkezli simetrik büyüme)" },
            { value: "alongB", label: "B yönü dış yüzü sabit" },
            { value: "alongH", label: "H yönü dış yüzü sabit" },
            { value: "cornerBH", label: "Köşe (B + H iki yüz birden sabit)" },
          ],
        },
        {
          id: "worldLockedFaceNotice",
          label: "Sabit Yüz Koruma Garantisi",
          kind: "infoBanner",
          tone: "info",
          fullWidth: true,
          message:
            "Sabit dünya yüzü seçili iken kolon kesiti büyütüldüğünde veya küçültüldüğünde kilitli dış yüz 0.0000 mm sapma ile sabit kalır.",
          dynamicMessage: (v) =>
            v.worldLockedFaceMode === "none"
              ? "Sabit yüz kilidi kapalı; boyut değişikliği kolon merkezine göre simetrik uygulanır."
              : "Sabit dünya yüzü kilidi aktif: Kesit büyütme/küçültme kilitli mimari cepheyi 0.0000 mm kaymayla korur.",
        },
        {
          id: "topOffsetM",
          label: "Üst Kot",
          kind: "quantity",
          controlId: 10040,
          dimension: "length",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => u.inputWork.length,
          decimals: 2,
        },
        {
          id: "baseOffsetM",
          label: "Kot",
          kind: "quantity",
          controlId: 10030,
          dimension: "length",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => u.inputWork.length,
          decimals: 2,
        },
        {
          id: "leanXM",
          label: "Eğiklik X",
          kind: "quantity",
          controlId: 10031,
          dimension: "length",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => u.inputWork.length,
          decimals: 2,
        },
        {
          id: "leanYM",
          label: "Eğiklik Y",
          kind: "quantity",
          dimension: "length",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => u.inputWork.length,
          decimals: 2,
        },
        {
          id: "rotationDeg",
          label: "Dönme Açısı",
          kind: "number",
          min: -180,
          max: 180,
          step: 1,
          unitSuffix: "°",
        },
        {
          id: "lineType",
          label: "Çizgi tipi",
          kind: "select",
          controlId: 10011,
          options: BEAM_LINE_TYPE_OPTIONS,
        },
        {
          id: "colorIndex",
          label: "Renk",
          kind: "number",
          controlId: 10120,
          min: 1,
          max: 255,
          step: 1,
        },
        {
          id: "hasPlaster",
          label: "Sıva",
          kind: "checkbox",
          controlId: 65535,
        },
        {
          id: "plasterThicknessM",
          label: "Sıva Kalınlığı",
          kind: "quantity",
          controlId: 10150,
          dimension: "length",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => u.inputWork.section,
          decimals: 2,
          minSI: 0,
          visibleWhen: (v) => v.hasPlaster === true,
        },
        {
          id: "growthBoundaryLineType",
          label: "Büyüme sınırları çizgi tipi",
          kind: "select",
          controlId: 10012,
          options: BEAM_LINE_TYPE_OPTIONS,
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
          controlId: 10260,
          dimension: "length",
          unitLayer: "drawing",
          resolveDisplayUnit: (u) => u.drawing.planLength,
          decimals: 1,
        },
        {
          id: "nameOffsetYM",
          label: "İsim Y",
          kind: "quantity",
          controlId: 10270,
          dimension: "length",
          unitLayer: "drawing",
          resolveDisplayUnit: (u) => u.drawing.planLength,
          decimals: 1,
        },
        {
          id: "combineNameAndSize",
          label: "İsim ve boyut birlikte",
          kind: "checkbox",
          controlId: 2357,
          fullWidth: true,
        },
        {
          id: "sizeOffsetXM",
          label: "Boyut X",
          kind: "quantity",
          controlId: 10240,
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
          controlId: 10250,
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
          controlId: 10170,
          dimension: "length",
          unitLayer: "drawing",
          resolveDisplayUnit: (u) => u.drawing.planLength,
          decimals: 1,
        },
        {
          id: "sizeTextHeightM",
          label: "Boyut yazı yüksekliği",
          kind: "quantity",
          controlId: 10200,
          dimension: "length",
          unitLayer: "drawing",
          resolveDisplayUnit: (u) => u.drawing.planLength,
          decimals: 1,
        },
        {
          id: "labelPlacement",
          label: "Etiket Konumu",
          kind: "select",
          controlId: 2359,
          options: [
            { value: "topLeft", label: "Üst Sol" },
            { value: "topRight", label: "Üst Sağ" },
            { value: "bottomLeft", label: "Alt Sol" },
            { value: "bottomRight", label: "Alt Sağ" },
          ],
        },
      ],
    },

    // 3. Statik/Betonarme
    {
      id: "statik-betonarme",
      label: "Statik/Betonarme",
      fields: [
        {
          id: "materialId",
          label: "Beton / Donatı Malzemesi",
          kind: "select",
          controlId: 2258,
          options: [
            { value: "mat-c25", label: "C25/30 - B420C" },
            { value: "mat-c30", label: "C30/37 - B420C" },
            { value: "mat-c35", label: "C35/45 - B420C" },
          ],
        },
        {
          id: "useCustomSectionProps",
          label: "Tanımlı kesit parametreleri",
          kind: "checkbox",
          controlId: 1660,
          fullWidth: true,
        },
        {
          id: "inertia2Cm4",
          label: "2 aksı atalet momenti",
          kind: "number",
          controlId: 2077,
          min: 0,
          unitSuffix: "cm⁴",
          visibleWhen: (v) => v.useCustomSectionProps === true,
        },
        {
          id: "inertia3Cm4",
          label: "3 aksı atalet momenti",
          kind: "number",
          controlId: 2079,
          min: 0,
          unitSuffix: "cm⁴",
          visibleWhen: (v) => v.useCustomSectionProps === true,
        },
        {
          id: "torsionCm4",
          label: "Burulma atalet momenti",
          kind: "number",
          controlId: 2081,
          min: 0,
          unitSuffix: "cm⁴",
          visibleWhen: (v) => v.useCustomSectionProps === true,
        },
        {
          id: "areaCm2",
          label: "Enkesit alanı",
          kind: "number",
          controlId: 2083,
          min: 0,
          unitSuffix: "cm²",
          visibleWhen: (v) => v.useCustomSectionProps === true,
        },
        {
          id: "shearArea2Cm2",
          label: "2 yönünde kesme alanı",
          kind: "number",
          controlId: 2085,
          min: 0,
          unitSuffix: "cm²",
          visibleWhen: (v) => v.useCustomSectionProps === true,
        },
        {
          id: "shearArea3Cm2",
          label: "3 yönünde kesme alanı",
          kind: "number",
          controlId: 2087,
          min: 0,
          unitSuffix: "cm²",
          visibleWhen: (v) => v.useCustomSectionProps === true,
        },
        {
          id: "spliceZoneMode",
          label: "Boyuna Donatı Bindirme Bölgesi",
          kind: "radio",
          controlId: 4334,
          orientation: "vertical",
          options: [
            { value: "auto", label: "Program bulsun (4334)" },
            { value: "middleTbdy2018", label: "Orta bölgede yap (TBDY 2018) (3456)" },
            { value: "bottomDbybhy2007", label: "Alt bölgede yap (DBYBHY 2007) (3457)" },
          ],
        },
        {
          id: "spliceOffsetM",
          label: "Bindirme konumunu ötele",
          kind: "quantity",
          controlId: 2101,
          dimension: "length",
          unitLayer: "design",
          resolveDisplayUnit: (u) => u.design.length,
          decimals: 2,
        },
        {
          id: "stirrupMode",
          label: "Enine Donatı Tipi",
          kind: "radio",
          controlId: 2802,
          options: [
            { value: "stirrup", label: "Etriye (2802)" },
            { value: "stirrupAndTie", label: "Etriye - çiroz (2803)" },
          ],
        },
        {
          id: "starterBarMode",
          label: "Temel Filizleri",
          kind: "radio",
          controlId: 4333,
          orientation: "vertical",
          options: [
            { value: "auto", label: "Program bulsun (4333)" },
            { value: "separate", label: "Temel filizlerini ayrı oluştur (3453)" },
            { value: "sameAsMain", label: "Ana donatı ile aynı yap (3454)" },
          ],
        },
        {
          id: "multiStirrupDesign",
          label: "Çoklu etriye dizaynı",
          kind: "checkbox",
          controlId: 1417,
        },
        {
          id: "supportsCantileverSlab",
          label: "Bu kolon konsol döşemeyi taşıyor",
          kind: "checkbox",
          controlId: 1416,
        },
        {
          id: "alwaysDetailOutsidePlan",
          label: "Aplikasyonda daima dışarıda detaylandır",
          kind: "checkbox",
          controlId: 1418,
          fullWidth: true,
        },
        {
          id: "useCouplerSplice",
          label: "Manşonlu donatı eki",
          kind: "checkbox",
          controlId: 65535,
          fullWidth: true,
        },
        {
          id: "staggerDistanceM",
          label: "Şaşırtma mesafesi",
          kind: "quantity",
          controlId: 2098,
          dimension: "length",
          unitLayer: "design",
          resolveDisplayUnit: (u) => u.design.length,
          decimals: 2,
          minSI: 0,
          visibleWhen: (v) => v.useCouplerSplice === true,
        },
      ],
    },

    // 4. TBDY 2018
    {
      id: "tbdy-2018",
      label: "TBDY 2018",
      fields: [
        {
          id: "useVerticalSpectrum",
          label: "Düşey deprem etkileri için tasarım spektrumunu kullan",
          kind: "checkbox",
          controlId: 4265,
          fullWidth: true,
        },
      ],
    },

    // 5. Sıcaklık Parametreleri
    {
      id: "sicaklik-parametreleri",
      label: "Sıcaklık Parametreleri",
      fields: [
        {
          id: "useCustomTemperature",
          label: "Tanımlı sıcaklık parametreleri",
          kind: "checkbox",
          controlId: 65535,
          fullWidth: true,
        },
        {
          id: "deltaT1C",
          label: "Sıcaklık farkı (T1)",
          kind: "number",
          controlId: 2989,
          unitSuffix: "°C",
          visibleWhen: (v) => v.useCustomTemperature === true,
        },
        {
          id: "deltaT2C",
          label: "Sıcaklık farkı (T2)",
          kind: "number",
          controlId: 2990,
          unitSuffix: "°C",
          visibleWhen: (v) => v.useCustomTemperature === true,
        },
        {
          id: "tempStiffnessFactor",
          label: "Rijitlik azaltma faktörü",
          kind: "number",
          controlId: 2991,
          min: 0.05,
          max: 1.0,
          step: 0.05,
          visibleWhen: (v) => v.useCustomTemperature === true,
        },
      ],
    },

    // 6. Rijitlik Azaltılması
    {
      id: "rijitlik-azaltilmasi",
      label: "Rijitlik Azaltılması",
      fields: [
        { id: "reduceEarthquake", label: "Deprem yükleri için rijitlik azalt", kind: "checkbox", fullWidth: true },
        {
          id: "eqStiffnessFactor",
          label: "Deprem rijitlik azaltma faktörü",
          kind: "number",
          controlId: 2992,
          min: 0.05,
          max: 1.0,
          step: 0.05,
          visibleWhen: (v) => v.reduceEarthquake === true,
        },
        {
          id: "eqStiffnessMethod",
          label: "Deprem azaltma yöntemi",
          kind: "radio",
          controlId: 2994,
          options: [
            { value: "E", label: "Elastisite modülünü değiştir" },
            { value: "I", label: "Atalet momentini değiştir" },
          ],
          visibleWhen: (v) => v.reduceEarthquake === true,
        },
        { id: "reduceGravity", label: "Düşey yükler için rijitlik azalt", kind: "checkbox", fullWidth: true },
        {
          id: "gravityStiffnessFactor",
          label: "Düşey yük rijitlik azaltma faktörü",
          kind: "number",
          controlId: 2995,
          min: 0.05,
          max: 1.0,
          step: 0.05,
          visibleWhen: (v) => v.reduceGravity === true,
        },
        { id: "reduceWind", label: "Rüzgar yükleri için rijitlik azalt", kind: "checkbox", fullWidth: true },
        {
          id: "windStiffnessFactor",
          label: "Rüzgar yükü rijitlik azaltma faktörü",
          kind: "number",
          controlId: 2998,
          min: 0.05,
          max: 1.0,
          step: 0.05,
          visibleWhen: (v) => v.reduceWind === true,
        },
        { id: "reduceSoil", label: "Toprak yükleri için rijitlik azalt", kind: "checkbox", fullWidth: true },
        {
          id: "soilStiffnessFactor",
          label: "Toprak yükü rijitlik azaltma faktörü",
          kind: "number",
          controlId: 3001,
          min: 0.05,
          max: 1.0,
          step: 0.05,
          visibleWhen: (v) => v.reduceSoil === true,
        },
      ],
    },

    // 7. Performans Analizi
    {
      id: "performans-analizi",
      label: "Performans Analizi",
      fields: [
        {
          id: "useFrpWrap",
          label: "Lifli polimer güçlendirmesi kullan",
          kind: "checkbox",
          controlId: 65535,
          fullWidth: true,
        },
        {
          id: "frpMaterial",
          label: "FRP Malzemesi",
          kind: "select",
          controlId: 4346,
          options: BEAM_FRP_MATERIAL_OPTIONS,
          visibleWhen: (v) => v.useFrpWrap === true,
        },
        {
          id: "frpLayerCount",
          label: "Sargı sayısı",
          kind: "number",
          controlId: 10654,
          min: 1,
          max: 10,
          step: 1,
          visibleWhen: (v) => v.useFrpWrap === true,
        },
        {
          id: "hingeLocationMode",
          label: "Plastik Mafsal Konumu",
          kind: "radio",
          controlId: 3676,
          options: [
            { value: "auto", label: "Otomatik" },
            { value: "custom", label: "Tanımlı [0...1]" },
          ],
        },
        {
          id: "hingeClearSpan",
          label: "Temiz açıklığa göre oluştur",
          kind: "checkbox",
          controlId: 4467,
          visibleWhen: (v) => v.hingeLocationMode === "auto",
        },
        {
          id: "hingePos1",
          label: "Mafsal 1 Konumu [0...1]",
          kind: "number",
          controlId: 4450,
          min: 0,
          max: 1,
          step: 0.05,
          visibleWhen: (v) => v.hingeLocationMode === "custom",
        },
        {
          id: "rebarCorrosionFactor",
          label: "Donatı korozyonu çarpanı",
          kind: "number",
          controlId: 10652,
          min: 0.1,
          max: 1.0,
          step: 0.05,
        },
        {
          id: "anchorageYieldFactor",
          label: "Yetersiz kenet. boyu akma gerilmesi çarpanı",
          kind: "number",
          controlId: 10653,
          min: 0.1,
          max: 1.0,
          step: 0.05,
        },
        {
          id: "stirrupHookAngle",
          label: "Etriye Kanca Açısı",
          kind: "radio",
          controlId: 73,
          options: [
            { value: "90", label: "90° kancalı (72)" },
            { value: "135", label: "135° kancalı (73)" },
          ],
        },
        {
          id: "hasStirrupConfinement",
          label: "Etriye sıklaştırması var",
          kind: "checkbox",
          controlId: 65535,
        },
      ],
    },

    // 8. Mantolama
    {
      id: "mantolama",
      label: "Mantolama",
      fields: [
        {
          id: "jacketingMaterialId",
          label: "Manto Beton / Donatı Malzemesi",
          kind: "select",
          controlId: 2258,
          options: [
            { value: "mat-c25", label: "C25/30 - B420C" },
            { value: "mat-c30", label: "C30/37 - B420C" },
            { value: "mat-c35", label: "C35/45 - B420C" },
          ],
        },
        {
          id: "jacketingThicknessM",
          label: "Manto Kalınlığı",
          kind: "quantity",
          controlId: 10032,
          dimension: "length",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => u.inputWork.section,
          decimals: 2,
          minSI: 0,
        },
        {
          id: "jacketingUsageMode",
          label: "Kesit Kullanımı",
          kind: "radio",
          controlId: 1634,
          orientation: "vertical",
          options: [
            { value: "jacketOnly", label: "Sadece manto kısmını kullan (1630)" },
            { value: "coreOnly", label: "Sadece çekirdek kısmını kullan (1631)" },
            { value: "full", label: "Tamamını kullan (1634)" },
          ],
        },
        {
          id: "jacketingBarDiaMm",
          label: "Donatı çapı",
          kind: "select",
          controlId: 4438,
          options: REBAR_DIAMETER_OPTIONS,
        },
        {
          id: "jacketingVerticalSpacingM",
          label: "Düşey aralıklar",
          kind: "quantity",
          controlId: 4449,
          dimension: "length",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => u.inputWork.section,
          decimals: 1,
          minSI: 0.05,
        },
        {
          id: "majorAxisConnectors",
          label: "Majör aks manto bağlantıları",
          kind: "checkbox",
          controlId: 4443,
        },
        {
          id: "majorAxisConnectorSpacingM",
          label: "Majör aks donatı aralıkları",
          kind: "quantity",
          controlId: 4444,
          dimension: "length",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => u.inputWork.section,
          decimals: 1,
          visibleWhen: (v) => v.majorAxisConnectors === true,
        },
        {
          id: "minorAxisConnectors",
          label: "Minör aks manto bağlantıları",
          kind: "checkbox",
          controlId: 4446,
        },
        {
          id: "minorAxisConnectorSpacingM",
          label: "Minör aks donatı aralıkları",
          kind: "quantity",
          controlId: 4447,
          dimension: "length",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => u.inputWork.section,
          decimals: 1,
          visibleWhen: (v) => v.minorAxisConnectors === true,
        },
        {
          id: "customJacketingLengths",
          label: "Kullanıcı tanımlı donatı boyları",
          kind: "checkbox",
          controlId: 4216,
          fullWidth: true,
        },
        {
          id: "jacketingAnchorageM",
          label: "Ankraj boyu",
          kind: "quantity",
          controlId: 4451,
          dimension: "length",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => u.inputWork.section,
          decimals: 1,
          visibleWhen: (v) => v.customJacketingLengths === true,
        },
        {
          id: "jacketingExtensionM",
          label: "Uzatma boyu",
          kind: "quantity",
          controlId: 4452,
          dimension: "length",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => u.inputWork.section,
          decimals: 1,
          visibleWhen: (v) => v.customJacketingLengths === true,
        },
      ],
    },

    // 9. Zımbalama-Döşeme
    {
      id: "zimbalama-doseme",
      label: "Zımbalama-Döşeme",
      fields: [
        {
          id: "slabPunchingRebarType",
          label: "Zımbalama donatı tipi",
          kind: "select",
          controlId: 4275,
          fullWidth: true,
          options: PUNCHING_REBAR_TYPE_OPTIONS,
        },
        {
          id: "alwaysCheckSlabPunching",
          label: "Her zaman zımbalama kontrolü yap",
          kind: "checkbox",
          controlId: 4334,
          fullWidth: true,
        },
        {
          id: "slabPunchingTable",
          label: "Döşeme Zımbalama Donatı Parametreleri",
          kind: "table",
          controlId: 4276,
          emptyMessage: "Zımbalama donatısız mod seçili.",
          columns: [
            { key: "parameter", label: "Parametre" },
            { key: "value", label: "Değer", editable: true },
          ],
        },
      ],
    },

    // 10. Zımbalama-Temel
    {
      id: "zimbalama-temel",
      label: "Zımbalama-Temel",
      fields: [
        {
          id: "foundationPunchingRebarType",
          label: "Temel zımbalama donatı tipi",
          kind: "select",
          controlId: 4275,
          fullWidth: true,
          options: PUNCHING_REBAR_TYPE_OPTIONS,
        },
        {
          id: "alwaysCheckFoundationPunching",
          label: "Her zaman temel zımbalama kontrolü yap",
          kind: "checkbox",
          controlId: 4334,
          fullWidth: true,
        },
        {
          id: "foundationPunchingTable",
          label: "Temel Zımbalama Donatı Parametreleri",
          kind: "table",
          controlId: 4276,
          emptyMessage: "Temel zımbalama donatısız mod seçili.",
          columns: [
            { key: "parameter", label: "Parametre" },
            { key: "value", label: "Değer", editable: true },
          ],
        },
      ],
    },

    // 11. Yapı Bileşenleri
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

function resolveColumnLockedFaceMode(col: ColumnEntityV2): string {
  const faces = col.worldLockedFaces;
  if (!faces) return "none";
  if (faces.alongB && faces.alongH) return "cornerBH";
  if (faces.alongB) return "alongB";
  if (faces.alongH) return "alongH";
  return "none";
}

export function columnEntityToDialogRecord(col: ColumnEntityV2): DialogRecordValues {
  return {
    name: col.name,
    groupName: "",
    sectionKind: col.sectionKind,
    bM: col.bM,
    hM: col.hM,
    diameterM: col.diameterM ?? col.bM,
    circlePointCount: col.sectionKind === "circle" ? (col.polygonPointsM?.length ?? 25) : 25,
    eccentricityXM: col.eccentricityXM,
    eccentricityYM: col.eccentricityYM,
    worldLockedFaceMode: resolveColumnLockedFaceMode(col),
    topOffsetM: col.topOffsetM,
    baseOffsetM: col.baseOffsetM,
    leanXM: col.leanXM,
    leanYM: col.leanYM,
    rotationDeg: Number(((col.rotationRad * 180) / Math.PI).toFixed(2)),
    lineType: "CONTINUOUS",
    colorIndex: 45,
    hasPlaster: true,
    plasterThicknessM: 0.025,
    growthBoundaryLineType: "CONTINUOUS",
    nameOffsetXM: 0.4,
    nameOffsetYM: 0.05,
    combineNameAndSize: false,
    sizeOffsetXM: 0.05,
    sizeOffsetYM: 0.05,
    nameTextHeightM: 0.125,
    sizeTextHeightM: 0.125,
    labelPlacement: "topLeft",
    materialId: col.materialId,
    useCustomSectionProps: false,
    inertia2Cm4: 0,
    inertia3Cm4: 0,
    torsionCm4: 0,
    areaCm2: 0,
    shearArea2Cm2: 0,
    shearArea3Cm2: 0,
    spliceZoneMode: "auto",
    spliceOffsetM: 0,
    stirrupMode: "stirrup",
    starterBarMode: "auto",
    multiStirrupDesign: true,
    supportsCantileverSlab: false,
    alwaysDetailOutsidePlan: false,
    useCouplerSplice: false,
    staggerDistanceM: 0.6,
    useVerticalSpectrum: false,
    useCustomTemperature: false,
    deltaT1C: 0,
    deltaT2C: 0,
    tempStiffnessFactor: 1,
    reduceEarthquake: false,
    eqStiffnessFactor: 1,
    eqStiffnessMethod: "I",
    reduceGravity: false,
    gravityStiffnessFactor: 1,
    reduceWind: false,
    windStiffnessFactor: 1,
    reduceSoil: false,
    soilStiffnessFactor: 1,
    useFrpWrap: false,
    frpMaterial: "DowAksa CFB10T",
    frpLayerCount: 1,
    hingeLocationMode: "auto",
    hingeClearSpan: true,
    hingePos1: 0,
    rebarCorrosionFactor: 1,
    anchorageYieldFactor: 1,
    stirrupHookAngle: "135",
    hasStirrupConfinement: true,
    jacketingMaterialId: col.materialId,
    jacketingThicknessM: 0,
    jacketingUsageMode: "full",
    jacketingBarDiaMm: "16",
    jacketingVerticalSpacingM: 0.3,
    majorAxisConnectors: false,
    majorAxisConnectorSpacingM: 0.3,
    minorAxisConnectors: false,
    minorAxisConnectorSpacingM: 0.3,
    customJacketingLengths: false,
    jacketingAnchorageM: 0.4,
    jacketingExtensionM: 1.1,
    slabPunchingRebarType: "none",
    alwaysCheckSlabPunching: false,
    slabPunchingTable: [],
    foundationPunchingRebarType: "none",
    alwaysCheckFoundationPunching: false,
    foundationPunchingTable: [],
    components: [],
  };
}

/**
 * Onaylanan `Kolon Ayarları` oturumunu açık `CommandBus` diyalog işlemine sahneler.
 */
export function commitColumnDialogToCommandBus(
  bus: CommandBus,
  targetColumns: readonly ColumnEntityV2[],
  session: DialogSessionState,
): void {
  const compiled = compileDialogCommitPatch(session);
  if (!compiled.valid) {
    const msg = Object.values(compiled.errors)[0] ?? "Kolon ayarları doğrulama hatası.";
    throw new Error(msg);
  }
  const p = compiled.patch;
  const colPatch: Record<string, unknown> = {};

  if (typeof p.name === "string" && targetColumns.length === 1) {
    colPatch.name = p.name;
  }
  if (p.sectionKind === "rect" || p.sectionKind === "circle" || p.sectionKind === "polygon") {
    colPatch.sectionKind = p.sectionKind;
  }
  if (typeof p.bM === "number") {
    colPatch.bM = p.bM;
  }
  if (typeof p.hM === "number") {
    colPatch.hM = p.hM;
  }
  if (typeof p.diameterM === "number") {
    colPatch.diameterM = p.diameterM;
    colPatch.bM = p.diameterM;
    colPatch.hM = p.diameterM;
  }
  if (typeof p.eccentricityXM === "number") {
    colPatch.eccentricityXM = p.eccentricityXM;
  }
  if (typeof p.eccentricityYM === "number") {
    colPatch.eccentricityYM = p.eccentricityYM;
  }
  if (typeof p.topOffsetM === "number") {
    colPatch.topOffsetM = p.topOffsetM;
  }
  if (typeof p.baseOffsetM === "number") {
    colPatch.baseOffsetM = p.baseOffsetM;
  }
  if (typeof p.leanXM === "number") {
    colPatch.leanXM = p.leanXM;
  }
  if (typeof p.leanYM === "number") {
    colPatch.leanYM = p.leanYM;
  }
  if (typeof p.rotationDeg === "number") {
    colPatch.rotationRad = (p.rotationDeg * Math.PI) / 180;
  }
  if (typeof p.materialId === "string") {
    colPatch.materialId = p.materialId;
  }

  if (Object.keys(colPatch).length > 0) {
    bus.stageDialogCommand({
      type: "ApplyMixedPatch",
      targetKind: "column",
      targetIds: targetColumns.map((c) => c.id),
      patch: colPatch,
    });
  }
}
