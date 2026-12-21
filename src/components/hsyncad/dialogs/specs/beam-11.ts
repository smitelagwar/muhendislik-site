import {
  EXACT_TF_TO_KN,
  type BeamEntityV2,
  type CommandBus,
  type MemberAlignV2,
} from "../../../../lib/hsyncad/document-v2";
import {
  compileDialogCommitPatch,
  type DialogRecordValues,
  type DialogSelectOption,
  type DialogSessionState,
  type DialogSpec,
} from "../dialog-spec";

/**
 * Kiriş Ayarları — 11 Sekmeli Gerçek Atlas Şeması (`06-kiris-ayarlari.json`)
 *
 * Büro Varsayılanı: 25×50 cm (ADR-048 / ADR-057), yüz hizası Üst/Orta/Alt +
 * yön oku / sabit dünya yüzü kilidi uyarısı ve 10580 duvar yükü kütüphanesi.
 */

export const BEAM_LINE_TYPE_OPTIONS: readonly DialogSelectOption[] = [
  { value: "CONTINUOUS", label: "CONTINUOUS" },
  { value: "HIDDEN8", label: "HIDDEN8" },
  { value: "BORDER", label: "BORDER" },
  { value: "CENTER", label: "CENTER" },
  { value: "DASHDOT", label: "DASHDOT" },
  { value: "DASHED", label: "DASHED" },
  { value: "DOT", label: "DOT" },
  { value: "HIDDEN", label: "HIDDEN" },
  { value: "PHANTOM", label: "PHANTOM" },
];

export interface WallLoadPresetEntry {
  readonly value: string;
  readonly label: string;
  readonly unitWeightTfM2: number | null;
}

export const BEAM_WALL_LOAD_10580_PRESETS: readonly WallLoadPresetEntry[] = [
  { value: "none", label: "Duvar Yükü Yok (0 tf/m²)", unitWeightTfM2: 0 },
  { value: "brick-19", label: "19 cm tuğla (0.32 tf/m²)", unitWeightTfM2: 0.32 },
  { value: "brick-13", label: "13 cm tuğla (0.25 tf/m²)", unitWeightTfM2: 0.25 },
  { value: "aac-12", label: "12 cm gazbeton duvar (sıva dahil) (0.0763 tf/m²)", unitWeightTfM2: 0.0763 },
  { value: "aac-18", label: "18 cm gaz beton duvar (sıva dahil) (0.13045 tf/m²)", unitWeightTfM2: 0.13045 },
  { value: "aac-23", label: "23 cm gaz beton duvar (sıva dahil) (0.1586 tf/m²)", unitWeightTfM2: 0.1586 },
  { value: "aac-28", label: "28 cm gaz beton duvar (sıva dahil) (0.18675 tf/m²)", unitWeightTfM2: 0.18675 },
  { value: "eps-18", label: "Eps katkılı beton blok (18 cm sıvalı) (0.1005 tf/m²)", unitWeightTfM2: 0.1005 },
  { value: "eps-195", label: "Eps katkılı beton blok (19.5 cm sıvalı) (0.10925 tf/m²)", unitWeightTfM2: 0.10925 },
  { value: "eps-23", label: "Eps katkılı beton blok (23 cm sıvalı) (0.118 tf/m²)", unitWeightTfM2: 0.118 },
  { value: "eps-10", label: "Eps katkılı beton blok (10 cm sıvalı) (0.059 tf/m²)", unitWeightTfM2: 0.059 },
  { value: "custom", label: "Kullanıcı Tanımlı", unitWeightTfM2: null },
];

export const BEAM_LIVE_LOAD_10655_OPTIONS: readonly DialogSelectOption[] = [
  { value: "custom-0", label: "Kullanıcı Tanımlı (0 tf/m²)" },
  { value: "attic", label: "Çatı arası odalar (0.15 tf/m²)" },
  { value: "residential", label: "Konut, teras oda ve koridorlar (0.20 tf/m²)" },
  { value: "classroom", label: "Sınıflar, amfiler, yatakhaneler (0.35 tf/m²)" },
  { value: "balcony", label: "Balkonlar (10 m²'ye kadar) (0.50 tf/m²)" },
  { value: "office-corridor", label: "Genel yapı koridorları / mağazalar (0.50 tf/m²)" },
  { value: "tribune", label: "Tribünler (oturma yeri sabit olmayan) (0.75 tf/m²)" },
];

export const BEAM_FRP_MATERIAL_OPTIONS: readonly DialogSelectOption[] = [
  { value: "DowAksa CFB10T", label: "DowAksa CFB10T" },
  { value: "DowAksa CFB20T", label: "DowAksa CFB20T" },
  { value: "MasterBrace 300/50 CFS", label: "MasterBrace 300/50 CFS" },
  { value: "Teknowrap 300", label: "Teknowrap 300" },
  { value: "Kratos C-Fabric 300", label: "Kratos C-Fabric 300" },
];

const ADD_COMPONENT_CHILD_SPEC: DialogSpec = {
  id: "add-structural-component",
  title: "Yapı Bileşeni Ekle",
  subtitle: "Kirişe bağlı ikincil yapı bileşeni tanımı",
  defaultSize: "sm",
  tabs: [
    {
      id: "main",
      label: "Bileşen",
      fields: [
        {
          id: "componentName",
          label: "Bileşen Adı",
          kind: "text",
          placeholder: "Örn. Sıva / Mantolama",
        },
        {
          id: "componentType",
          label: "Tip",
          kind: "select",
          options: [
            { value: "Betonarme", label: "Betonarme" },
            { value: "Kaplama", label: "Kaplama / Sıva" },
            { value: "Yalıtım", label: "Isı / Su Yalıtımı" },
          ],
        },
        {
          id: "proportional",
          label: "Orantılı metraj",
          kind: "checkbox",
        },
        {
          id: "qualifier",
          label: "Niteleyici",
          kind: "text",
          placeholder: "Örn. Dış cephe",
        },
      ],
    },
  ],
};

export const BEAM_11_DIALOG_SPEC: DialogSpec = {
  id: "beam-11",
  title: "Kiriş Ayarları",
  subtitle: "Büro standardı 25×50 cm · 11 sekme (06-kiris-ayarlari.json)",
  defaultSize: "lg",
  supportsFavorites: true,
  childDialogs: {
    "add-structural-component": ADD_COMPONENT_CHILD_SPEC,
  },
  tabs: [
    // 1. Genel Ayarlar
    {
      id: "genel-ayarlar",
      label: "Genel Ayarlar",
      fields: [
        { id: "name", label: "Kiriş adı", kind: "text", controlId: 10190, placeholder: "K101" },
        {
          id: "lineType",
          label: "Çizgi tipi",
          kind: "select",
          controlId: 10011,
          options: BEAM_LINE_TYPE_OPTIONS,
        },
        {
          id: "bM",
          label: "Genişlik (b)",
          kind: "quantity",
          controlId: 10180,
          dimension: "length",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => u.inputWork.section,
          decimals: 2,
          minSI: 0.15,
          maxSI: 2.0,
          description: "Büro varsayılanı: 25 cm (0,25 m)",
        },
        {
          id: "hM",
          label: "Yükseklik (h)",
          kind: "quantity",
          controlId: 10170,
          dimension: "length",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => u.inputWork.section,
          decimals: 2,
          minSI: 0.25,
          maxSI: 3.0,
          description: "Büro varsayılanı: 50 cm (0,50 m)",
        },
        {
          id: "topOffsetM",
          label: "Kot (Sol uç)",
          kind: "quantity",
          controlId: 10070,
          dimension: "length",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => u.inputWork.length,
          decimals: 2,
        },
        {
          id: "endTopOffsetM",
          label: "Sağ uç kotu",
          kind: "quantity",
          controlId: 10071,
          dimension: "length",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => u.inputWork.length,
          decimals: 2,
        },
        {
          id: "align",
          label: "Kaçıklık / Yüz Hizası",
          kind: "radio",
          controlId: 10140,
          fullWidth: true,
          options: [
            { value: "topOrLeftFace", label: "Üst (10160)" },
            { value: "center", label: "Orta (10140)" },
            { value: "bottomOrRightFace", label: "Alt (10150)" },
            { value: "custom", label: "Tanımlı (10010)" },
          ],
        },
        {
          id: "alignDirectionNotice",
          label: "Yön Oku & Sabit Dünya Yüzü Uyarısı",
          kind: "infoBanner",
          tone: "warning",
          fullWidth: true,
          message:
            "Üst (10160) ve Alt (10150) kaçıklıkları kirişin çizim yönüne (start → end) bağlıdır. Çizim yönü ters döndüğünde dış mimari yüzün kaymaması için sabit dünya yüzü (worldLockedFace) otomatik korunur.",
          dynamicMessage: (v) =>
            v.align === "center"
              ? "Orta (10140) eksen hizası seçili; kesit büyütme her iki yöne simetrik yayılır."
              : "Yüz hizalı kaçıklık aktif: Çizim yönü (start → end) ters çevrilse veya kesit büyütülse dahi sabit dünya yüzü (worldLockedFace) korunur.",
        },
        {
          id: "customEccentricityM",
          label: "Tanımlı Kaçıklık",
          kind: "quantity",
          controlId: 10020,
          dimension: "length",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => u.inputWork.section,
          decimals: 2,
          visibleWhen: (v) => v.align === "custom",
        },
        {
          id: "stationPointCount",
          label: "Nokta sayısı (1-15)",
          kind: "number",
          controlId: 3474,
          min: 1,
          max: 15,
          step: 1,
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
          id: "labelPlacement",
          label: "Etiket Konumu",
          kind: "select",
          controlId: 10400,
          options: [
            { value: "topLeft", label: "Üst Sol (İsim x/x)" },
            { value: "topCenter", label: "Üst Orta (İsim x/x)" },
            { value: "topRight", label: "Üst Sağ (İsim x/x)" },
            { value: "bottomLeft", label: "Alt Sol (İsim x/x)" },
            { value: "bottomCenter", label: "Alt Orta (İsim x/x)" },
            { value: "bottomRight", label: "Alt Sağ (İsim x/x)" },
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
          id: "couplingBeamMode",
          label: "Bağ Kirişi Davranışı",
          kind: "radio",
          controlId: 4522,
          orientation: "vertical",
          options: [
            { value: "auto", label: "Program otomatik bulsun (4522)" },
            { value: "forceCoupling", label: "Bu kirişi bağ kirişi olarak kullan (4523)" },
            { value: "neverCoupling", label: "Bu kirişi bağ kirişi olarak kullanma (4524)" },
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
          id: "compatibilityTorsionCheck",
          label: "Uygunluk burulması denetimi",
          kind: "checkbox",
          controlId: 2686,
        },
        {
          id: "pmmDesign",
          label: "PMM Tasarımı yap",
          kind: "checkbox",
          controlId: 2687,
        },
        {
          id: "supportsCantileverSlab",
          label: "Bu kiriş konsol döşemeyi taşıyor",
          kind: "checkbox",
          controlId: 1416,
          fullWidth: true,
        },
        {
          id: "d1M",
          label: "d1",
          kind: "quantity",
          controlId: 10649,
          dimension: "length",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => u.inputWork.section,
          decimals: 2,
        },
        {
          id: "d2M",
          label: "d2",
          kind: "quantity",
          controlId: 10651,
          dimension: "length",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => u.inputWork.section,
          decimals: 2,
        },
        {
          id: "wallLoadPreset10580",
          label: "Duvar yükü (10580)",
          kind: "select",
          controlId: 10580,
          fullWidth: true,
          options: BEAM_WALL_LOAD_10580_PRESETS.map((p) => ({ value: p.value, label: p.label })),
        },
        {
          id: "wallUnitWeightKnM2",
          label: "Kullanıcı tanımlı duvar birim ağırlığı",
          kind: "quantity",
          dimension: "pressure",
          unitLayer: "design",
          resolveDisplayUnit: (u) => (u.design.force === "tf" ? "tf/m²" : "kN/m²"),
          decimals: 3,
          minSI: 0,
          visibleWhen: (v) => v.wallLoadPreset10580 === "custom",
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
          unitLayer: "design",
          resolveDisplayUnit: (u) => u.design.length,
          decimals: 2,
          minSI: 0,
          visibleWhen: (v) => v.autoWallHeight === false,
        },
        {
          id: "liveLoadPreset10655",
          label: "Hareketli yük (10655)",
          kind: "select",
          controlId: 10655,
          fullWidth: true,
          options: BEAM_LIVE_LOAD_10655_OPTIONS,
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
        { id: "useFrpWrap", label: "FRP Sargı / Güçlendirme", kind: "checkbox", fullWidth: true },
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
          fullWidth: true,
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
      ],
    },

    // 8. Donatı Tasarımı
    {
      id: "donati-tasarimi",
      label: "Donatı Tasarımı",
      fields: [
        { id: "hookLeft", label: "Donatıları sol uçta gönye yap", kind: "checkbox", controlId: 2576 },
        { id: "hookRight", label: "Donatıları sağ uçta gönye yap", kind: "checkbox", controlId: 2581 },
        { id: "continuousRight", label: "Sağ uçta kirişi sürekli kabul et", kind: "checkbox", controlId: 2580 },
        { id: "continuousTopRight", label: "Üst donatıları sağ uçta sürekli çiz", kind: "checkbox", controlId: 2570 },
        { id: "continuousBottomRight", label: "Alt donatıları sağ uçta sürekli çiz", kind: "checkbox", controlId: 2579 },
        { id: "partialTransferRight", label: "Sağ uçta kısmi donatı geçişi yap", kind: "checkbox", controlId: 2578 },
        { id: "leftSupportLabel", label: "Sol mesnet tanımı", kind: "text", controlId: 3757 },
        { id: "rightSupportLabel", label: "Sağ mesnet tanımı", kind: "text", controlId: 1742 },
        { id: "noBentUpBars", label: "Pilyesiz dizayn", kind: "checkbox", controlId: 10621 },
        { id: "doubleBentUp", label: "Çift pilye", kind: "checkbox", controlId: 10620 },
        { id: "bentUpAngleDeg", label: "Pilye Açısı", kind: "number", controlId: 10590, unitSuffix: "°", min: 30, max: 60 },
        { id: "bentUpMinRatio", label: "Pilye/Toplam min", kind: "number", controlId: 10600, min: 0, max: 1, step: 0.05 },
        { id: "bentUpMaxRatio", label: "Pilye/Toplam maks.", kind: "number", controlId: 10610, min: 0, max: 1, step: 0.05 },
        { id: "doubleStirrup", label: "Çift etriye", kind: "checkbox", controlId: 10650 },
        { id: "fullConfinement", label: "Komple sıklaştırma", kind: "checkbox", controlId: 10652 },
        { id: "useDiagonalRebar", label: "Çapraz donatı kullan", kind: "checkbox", controlId: 65535 },
      ],
    },

    // 9. Çatlamış Kesit / Sehim
    {
      id: "catlamis-kesit-sehim",
      label: "Çatlamış Kesit / Sehim",
      fields: [
        {
          id: "crackLimitMm",
          label: "TS 500 Çatlak Sınırları",
          kind: "radio",
          controlId: 1947,
          orientation: "vertical",
          fullWidth: true,
          options: [
            { value: "0.4", label: "0.4 mm - Yapı içi normal çevre koşulları" },
            { value: "0.3", label: "0.3 mm - Yapı içi nemli ve yapı dışı normal çevre koşulları" },
            { value: "0.2", label: "0.2 mm - Yapı dışı nemli çevre koşulları" },
            { value: "0.1", label: "0.1 mm - Yapı içi ve dışı agresif çevre koşulları" },
          ],
        },
        {
          id: "alwaysCheckDeflection",
          label: "Sehim şartını her zaman denetle",
          kind: "checkbox",
          controlId: 1419,
          fullWidth: true,
        },
        {
          id: "immediateDeflectionMode",
          label: "Ani Sehim Sınırı",
          kind: "radio",
          controlId: 1949,
          orientation: "vertical",
          options: [
            { value: "180", label: "Ani sehim : ln / 180" },
            { value: "360", label: "Ani sehim : ln / 360" },
            { value: "custom", label: "Ani sehim : Tanımlı (ln / N)" },
          ],
        },
        {
          id: "totalDeflectionMode",
          label: "Toplam Sehim Sınırı",
          kind: "radio",
          controlId: 1950,
          orientation: "vertical",
          options: [
            { value: "240", label: "Toplam sehim : ln / 240" },
            { value: "480", label: "Toplam sehim : ln / 480" },
            { value: "custom", label: "Toplam sehim : Tanımlı (ln / N)" },
          ],
        },
        {
          id: "immediateDeflectionDivisor",
          label: "Tanımlı ani sehim böleni (ln / N)",
          kind: "number",
          controlId: 10655,
          min: 50,
          max: 2000,
          visibleWhen: (v) => v.immediateDeflectionMode === "custom",
        },
        {
          id: "totalDeflectionDivisor",
          label: "Tanımlı toplam sehim böleni (ln / N)",
          kind: "number",
          controlId: 10656,
          min: 50,
          max: 2000,
          visibleWhen: (v) => v.totalDeflectionMode === "custom",
        },
      ],
    },

    // 10. Serbestlikler
    {
      id: "serbestlikler",
      label: "Serbestlikler",
      fields: [
        {
          id: "enableEndReleases",
          label: "Dikkate alınacak uç serbestlikleri",
          kind: "checkbox",
          controlId: 65535,
          fullWidth: true,
        },
        {
          id: "releaseM3I",
          label: "I ucu Moment M3 (majör) serbest",
          kind: "checkbox",
          controlId: 2365,
          visibleWhen: (v) => v.enableEndReleases === true,
        },
        {
          id: "releaseM3J",
          label: "J ucu Moment M3 (majör) serbest",
          kind: "checkbox",
          controlId: 2371,
          visibleWhen: (v) => v.enableEndReleases === true,
        },
        {
          id: "releaseM2I",
          label: "I ucu Moment M2 (minör) serbest",
          kind: "checkbox",
          controlId: 2364,
          visibleWhen: (v) => v.enableEndReleases === true,
        },
        {
          id: "releaseM2J",
          label: "J ucu Moment M2 (minör) serbest",
          kind: "checkbox",
          controlId: 2370,
          visibleWhen: (v) => v.enableEndReleases === true,
        },
        {
          id: "releaseTorsionI",
          label: "I ucu Burulma (M1) serbest",
          kind: "checkbox",
          controlId: 2363,
          visibleWhen: (v) => v.enableEndReleases === true,
        },
        {
          id: "releaseTorsionJ",
          label: "J ucu Burulma (M1) serbest",
          kind: "checkbox",
          controlId: 2369,
          visibleWhen: (v) => v.enableEndReleases === true,
        },
        {
          id: "springM3I",
          label: "Yay değeri I (M3)",
          kind: "number",
          controlId: 1752,
          min: 0,
          unitSuffix: "tf·m/rad",
          visibleWhen: (v) => v.enableEndReleases === true,
        },
        {
          id: "springM3J",
          label: "Yay değeri J (M3)",
          kind: "number",
          controlId: 1753,
          min: 0,
          unitSuffix: "tf·m/rad",
          visibleWhen: (v) => v.enableEndReleases === true,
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

function matchWallPreset(unitWeightKnM2: number | undefined): string {
  if (unitWeightKnM2 === undefined || unitWeightKnM2 <= 0) {
    return "none";
  }
  const tfM2 = unitWeightKnM2 / EXACT_TF_TO_KN;
  for (const preset of BEAM_WALL_LOAD_10580_PRESETS) {
    if (preset.unitWeightTfM2 !== null && Math.abs(preset.unitWeightTfM2 - tfM2) < 0.005) {
      return preset.value;
    }
  }
  return "custom";
}

export function beamEntityToDialogRecord(beam: BeamEntityV2): DialogRecordValues {
  return {
    name: beam.name,
    lineType: "CONTINUOUS",
    bM: beam.bM,
    hM: beam.hM,
    topOffsetM: beam.topOffsetM,
    endTopOffsetM: beam.endTopOffsetM,
    align: beam.align,
    customEccentricityM: beam.eccentricityM,
    stationPointCount: 10,
    nameOffsetXM: 0.2,
    nameOffsetYM: 0.05,
    combineNameAndSize: true,
    sizeOffsetXM: 0,
    sizeOffsetYM: 0.03,
    labelPlacement: "bottomLeft",
    materialId: beam.materialId,
    couplingBeamMode: beam.role === "coupling" ? "forceCoupling" : "auto",
    useCustomSectionProps: false,
    inertia2Cm4: 0,
    inertia3Cm4: 0,
    torsionCm4: 0,
    areaCm2: 0,
    compatibilityTorsionCheck: true,
    pmmDesign: false,
    supportsCantileverSlab: false,
    d1M: 0,
    d2M: 0,
    wallLoadPreset10580: matchWallPreset(beam.wallLoadSpec?.unitWeightKnM2),
    wallUnitWeightKnM2: beam.wallLoadSpec?.unitWeightKnM2 ?? 0,
    autoWallHeight: true,
    wallHeightM: beam.wallLoadSpec?.wallHeightM ?? 2.5,
    liveLoadPreset10655: "custom-0",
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
    hingeClearSpan: false,
    hingePos1: 0,
    hookLeft: false,
    hookRight: false,
    continuousRight: true,
    continuousTopRight: true,
    continuousBottomRight: true,
    partialTransferRight: false,
    leftSupportLabel: "",
    rightSupportLabel: "",
    noBentUpBars: false,
    doubleBentUp: false,
    bentUpAngleDeg: 45,
    bentUpMinRatio: 0.3,
    bentUpMaxRatio: 0.5,
    doubleStirrup: false,
    fullConfinement: false,
    useDiagonalRebar: false,
    crackLimitMm: "0.4",
    alwaysCheckDeflection: true,
    immediateDeflectionMode: "360",
    totalDeflectionMode: "240",
    immediateDeflectionDivisor: 360,
    totalDeflectionDivisor: 240,
    enableEndReleases: false,
    releaseM3I: false,
    releaseM3J: false,
    releaseM2I: false,
    releaseM2J: false,
    releaseTorsionI: false,
    releaseTorsionJ: false,
    springM3I: 0,
    springM3J: 0,
    components: [],
  };
}

/**
 * Onaylanan `Kiriş Ayarları` oturumunu açık `CommandBus` diyalog işlemine sahneler.
 * Yalnız kullanıcının dokunduğu (`dirty`) ve görünür alanlar yamaya girer.
 */
export function commitBeamDialogToCommandBus(
  bus: CommandBus,
  targetBeams: readonly BeamEntityV2[],
  session: DialogSessionState,
): void {
  const compiled = compileDialogCommitPatch(session);
  if (!compiled.valid) {
    const msg = Object.values(compiled.errors)[0] ?? "Kiriş ayarları doğrulama hatası.";
    throw new Error(msg);
  }

  const p = compiled.patch;
  const beamPatch: Record<string, unknown> = {};

  if (typeof p.name === "string" && targetBeams.length === 1) {
    beamPatch.name = p.name;
  }
  if (typeof p.bM === "number") {
    beamPatch.bM = p.bM;
  }
  if (typeof p.hM === "number") {
    beamPatch.hM = p.hM;
  }
  if (typeof p.topOffsetM === "number") {
    beamPatch.topOffsetM = p.topOffsetM;
  }
  if (typeof p.endTopOffsetM === "number") {
    beamPatch.endTopOffsetM = p.endTopOffsetM;
  }
  if (typeof p.materialId === "string") {
    beamPatch.materialId = p.materialId;
  }
  if (p.align === "center" || p.align === "topOrLeftFace" || p.align === "bottomOrRightFace") {
    beamPatch.align = p.align as MemberAlignV2;
  }
  if (typeof p.customEccentricityM === "number") {
    beamPatch.eccentricityM = p.customEccentricityM;
  }
  if (p.couplingBeamMode === "forceCoupling") {
    beamPatch.role = "coupling";
  } else if (p.couplingBeamMode === "neverCoupling") {
    beamPatch.role = "primary";
  }

  if (Object.keys(beamPatch).length > 0) {
    bus.stageDialogCommand({
      type: "ApplyMixedPatch",
      targetKind: "beam",
      targetIds: targetBeams.map((b) => b.id),
      patch: beamPatch,
    });
  }
}
