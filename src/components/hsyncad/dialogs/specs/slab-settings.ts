import {
  knownFact,
  type CommandBus,
  type SlabEntityV2,
} from "../../../../lib/hsyncad/document-v2";
import {
  DEFAULT_SLAB_THICKNESS_M,
  SLAB_LOAD_RECIPES_5LAYER,
  type SlabLoadRecipeKey,
} from "../../../../lib/hsyncad/modeling/slab-and-loads";
import {
  compileDialogCommitPatch,
  type DialogRecordValues,
  type DialogSelectOption,
  type DialogSessionState,
  type DialogSpec,
} from "../dialog-spec";

/**
 * Döşeme Ayarları — 9 Sekmeli Gerçek Görsel Atlas Şeması (`03-doseme-ayarlari.json`)
 *
 * Birebir 9 Sekme:
 *  1. Genel Ayarlar
 *  2. Dokular
 *  3. Yazılar
 *  4. Nervür (visibleWhen: slabSystem === "ribbed")
 *  5. Kaset (visibleWhen: slabSystem === "waffle")
 *  6. Statik
 *  7. Sehim
 *  8. Hasır Donatı
 *  9. Yapı Bileşenleri
 *
 * Özellikler:
 * - Plak (`15 cm` varsayılan) / Nervür / Kaset / Konsol / Düşük döşeme `visibleWhen` kuralları
 * - 5-katmanlı `ADR-045` G/Q yük seçici + ideCAD `[10010]` kaplama / `[2478]` hareketli yük kataloğu
 * - `DW` bölme duvarı yayılı yükü override kontrolü (`causeId` ile tek-rota uyumlu)
 * - Donatı çapı varsayılan `Ø8`
 */

export const SLAB_SYSTEM_OPTIONS: readonly DialogSelectOption[] = [
  { value: "plate", label: "Plak Döşeme (15 cm büro standardı)" },
  { value: "ribbed", label: "Nervür Döşeme (Tek Doğrultulu Dişli)" },
  { value: "waffle", label: "Kaset Döşeme (Çift Doğrultulu Dişli)" },
  { value: "cantilever", label: "Konsol Döşeme" },
  { value: "dropped", label: "Düşük Döşeme (Islak Hacim)" },
];

export const SLAB_RECIPE_5LAYER_OPTIONS: readonly DialogSelectOption[] = [
  { value: "room", label: SLAB_LOAD_RECIPES_5LAYER.room.label },
  { value: "balcony", label: SLAB_LOAD_RECIPES_5LAYER.balcony.label },
  { value: "corridor", label: SLAB_LOAD_RECIPES_5LAYER.corridor.label },
  { value: "wetArea", label: SLAB_LOAD_RECIPES_5LAYER.wetArea.label },
  { value: "roof", label: SLAB_LOAD_RECIPES_5LAYER.roof.label },
  { value: "custom", label: "Kullanıcı Tanımlı (Özel G / Q)" },
];

export const SLAB_FINISH_LOAD_10010_PRESETS: readonly DialogSelectOption[] = [
  { value: "marley", label: "Marley Kaplama (0.14815 tf/m²)" },
  { value: "fayans", label: "Fayans Kaplama (0.17 tf/m²)" },
  { value: "karo", label: "Karo Kaplama (0.212 tf/m²)" },
  { value: "dusuk", label: "Düşük Döşeme (0.532 tf/m²)" },
  { value: "cati", label: "Çatı (0.149 tf/m²)" },
  { value: "merdiven", label: "Merdiven (0.192 tf/m²)" },
  { value: "custom", label: "Kullanıcı Tanımlı" },
];

export const SLAB_LIVE_LOAD_2478_PRESETS: readonly DialogSelectOption[] = [
  { value: "attic", label: "Çatı arası odalar (0.15 tf/m²)" },
  { value: "residential", label: "Konut, teras oda ve koridorlar (0.20 tf/m²)" },
  { value: "classroom", label: "Sınıflar, amfiler, yatakhaneler (0.35 tf/m²)" },
  { value: "balcony", label: "Balkonlar (10 m²'ye kadar) (0.50 tf/m²)" },
  { value: "corridor-public", label: "Genel yapı koridorları / mağazalar (0.50 tf/m²)" },
  { value: "tribune", label: "Tribünler (oturma yeri sabit olmayan) (0.75 tf/m²)" },
  { value: "custom", label: "Kullanıcı Tanımlı" },
];

export const SLAB_RIB_FILL_MATERIAL_OPTIONS: readonly DialogSelectOption[] = [
  { value: "bims", label: "Bims / Asmolen Blok (1,10 kN/m²)" },
  { value: "eps", label: "EPS Köpük Dolgu (0,15 kN/m²)" },
  { value: "gazbeton", label: "Gazbeton Dolgu (0,85 kN/m²)" },
  { value: "none", label: "Dolgusuz / Boş Kaset Kalıp (0 kN/m²)" },
];

export const SLAB_REBAR_DIAMETER_OPTIONS: readonly DialogSelectOption[] = [
  { value: "8", label: "Ø8" },
  { value: "10", label: "Ø10" },
  { value: "12", label: "Ø12" },
  { value: "14", label: "Ø14" },
  { value: "16", label: "Ø16" },
];

export const SLAB_MESH_REBAR_OPTIONS: readonly DialogSelectOption[] = [
  { value: "Q131/131", label: "Q131/131" },
  { value: "Q188/188", label: "Q188/188" },
  { value: "Q221/221", label: "Q221/221" },
  { value: "Q257/257", label: "Q257/257" },
  { value: "Q335/335", label: "Q335/335" },
  { value: "Q378/378", label: "Q378/378" },
];

const SLAB_ADD_COMPONENT_CHILD_SPEC: DialogSpec = {
  id: "add-structural-component",
  title: "Yapı Bileşeni Ekle",
  subtitle: "Döşemeye bağlı kaplama veya yalıtım bileşeni tanımı",
  defaultSize: "sm",
  tabs: [
    {
      id: "main",
      label: "Bileşen",
      fields: [
        { id: "componentName", label: "Bileşen Adı", kind: "text", placeholder: "Örn. Tesviye Şapı" },
        {
          id: "componentType",
          label: "Tip",
          kind: "select",
          options: [
            { value: "Kaplama", label: "Kaplama / Şap" },
            { value: "Yalıtım", label: "Isı / Su Yalıtımı" },
            { value: "Sıva", label: "Tavan Sıvası" },
          ],
        },
        { id: "proportional", label: "Orantılı metraj", kind: "checkbox" },
        { id: "qualifier", label: "Niteleyici", kind: "text" },
      ],
    },
  ],
};

export const SLAB_DIALOG_SPEC: DialogSpec = {
  id: "slab-settings",
  title: "Döşeme Ayarları",
  subtitle: "9 sekme · 03-doseme-ayarlari.json · 15 cm plak & 5-katmanlı ADR-045 G/Q yük seçici",
  defaultSize: "lg",
  supportsFavorites: true,
  childDialogs: {
    "add-structural-component": SLAB_ADD_COMPONENT_CHILD_SPEC,
  },
  tabs: [
    // 1. Genel Ayarlar
    {
      id: "genel-ayarlar",
      label: "Genel Ayarlar",
      fields: [
        { id: "name", label: "Döşeme adı", kind: "text", controlId: 10000, placeholder: "D01" },
        {
          id: "slabSystem",
          label: "Döşeme sistemi",
          kind: "select",
          options: SLAB_SYSTEM_OPTIONS,
        },
        {
          id: "thicknessM",
          label: "Kalınlık",
          kind: "quantity",
          controlId: 10051,
          dimension: "length",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => u.inputWork.section,
          decimals: 1,
          minSI: 0.05,
          maxSI: 1.5,
          description: "Plak döşeme büro varsayılanı: 15 cm (nervür/kaset plak üstü: 7–8 cm)",
        },
        {
          id: "topOffsetM",
          label: "Kot",
          kind: "quantity",
          controlId: 10040,
          dimension: "length",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => u.inputWork.length,
          decimals: 1,
        },
        {
          id: "slabAngleDeg",
          label: "Döşeme açısı",
          kind: "number",
          controlId: 10002,
          min: -180,
          max: 180,
          step: 1,
          unitSuffix: "°",
        },
        {
          id: "edgeColorIndex",
          label: "Döşeme kenarı rengi",
          kind: "number",
          controlId: 10030,
          min: 1,
          max: 255,
          step: 1,
        },
        {
          id: "fillInterior",
          label: "Döşemenin içini boya",
          kind: "checkbox",
          controlId: 1033,
        },
        {
          id: "fillColorIndex",
          label: "Boyama rengi",
          kind: "number",
          controlId: 10031,
          min: 1,
          max: 255,
          step: 1,
          visibleWhen: (v) => v.fillInterior === true,
        },
        {
          id: "drawInclinedRefAxis",
          label: "Eğik döşemenin referans aksını çiz",
          kind: "checkbox",
          controlId: 1032,
          fullWidth: true,
        },
        {
          id: "useCompositeMaterial",
          label: "Bileşik materyal kullan",
          kind: "checkbox",
          controlId: 65535,
          fullWidth: true,
        },
        {
          id: "compositeMaterialName",
          label: "Bileşik materyal",
          kind: "select",
          controlId: 1433,
          options: [
            { value: "DEFAULT_MATERIAL", label: "DEFAULT_MATERIAL" },
            { value: "seramik kaplama", label: "Seramik kaplama" },
            { value: "dıştan yalıtımlı duvar", label: "Dıştan yalıtımlı katman" },
          ],
          visibleWhen: (v) => v.useCompositeMaterial === true,
        },
        {
          id: "reverseCompositeMaterial",
          label: "Bileşik materyali ters çevir",
          kind: "checkbox",
          controlId: 1432,
          visibleWhen: (v) => v.useCompositeMaterial === true,
        },
        // 5-Katmanlı ADR-045 G/Q Yük Seçici
        {
          id: "loadRecipeKey",
          label: "5-Katmanlı Yük Reçetesi (ADR-045)",
          kind: "select",
          fullWidth: true,
          options: SLAB_RECIPE_5LAYER_OPTIONS,
        },
        {
          id: "finishLoadPreset",
          label: "Kaplama adı",
          kind: "select",
          controlId: 10010,
          options: SLAB_FINISH_LOAD_10010_PRESETS,
        },
        {
          id: "liveLoadPreset",
          label: "Hareketli yük (Q) kataloğu",
          kind: "select",
          controlId: 2478,
          options: SLAB_LIVE_LOAD_2478_PRESETS,
        },
        {
          id: "deadFinishLoadKnM2",
          label: "Sabit kaplama yükü (G)",
          kind: "quantity",
          dimension: "pressure",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => u.inputWork.pressure,
          decimals: 2,
          minSI: 0,
        },
        {
          id: "liveLoadKnM2",
          label: "Hareketli yük (Q)",
          kind: "quantity",
          dimension: "pressure",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => u.inputWork.pressure,
          decimals: 2,
          minSI: 0,
        },
        // DW Bölme Duvarı Yayılı Yükü Override
        {
          id: "dwPartitionOverrideEnabled",
          label: "DW bölme duvarı yayılı yükü override (Tek-Rota N5)",
          kind: "checkbox",
          fullWidth: true,
        },
        {
          id: "dwOverrideAreaKnM2",
          label: "DW bölme duvarı yükü",
          kind: "quantity",
          dimension: "pressure",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => u.inputWork.pressure,
          decimals: 2,
          minSI: 0.01,
          visibleWhen: (v) => v.dwPartitionOverrideEnabled === true,
        },
        {
          id: "dwOverrideCauseId",
          label: "DW fiziksel neden kimliği (causeId)",
          kind: "text",
          placeholder: "Örn. dw-salon-ic-bolme",
          visibleWhen: (v) => v.dwPartitionOverrideEnabled === true,
        },
        // Konsol bilgilendirme
        {
          id: "cantileverBanner",
          label: "Konsol Döşeme Kuralları",
          kind: "infoBanner",
          tone: "accent",
          fullWidth: true,
          message:
            "Konsol döşemede hesap aksları otomatik olarak üst çekme donatılı ('cantilever') modda üretilir; geri uzatma en az 1,5×L_k denetlenir.",
          visibleWhen: (v) => v.slabSystem === "cantilever",
        },
      ],
    },

    // 2. Dokular
    {
      id: "dokular",
      label: "Dokular",
      fields: [
        {
          id: "topSurfaceTexture",
          label: "Üst yüzey dokusu",
          kind: "select",
          controlId: 4253,
          options: [
            { value: "beton", label: "Brüt Beton" },
            { value: "parke", label: "Ahşap Parke" },
            { value: "seramik", label: "Seramik / Granit" },
            { value: "sap", label: "Tesviye Şapı" },
          ],
        },
        {
          id: "bottomSurfaceTexture",
          label: "Alt yüzey (tavan) dokusu",
          kind: "select",
          options: [
            { value: "siva-beyaz", label: "Alçı Sıva / Boya" },
            { value: "beton", label: "Brüt Beton" },
          ],
        },
      ],
    },

    // 3. Yazılar
    {
      id: "yazilar",
      label: "Yazılar",
      fields: [
        {
          id: "showSlabInfoText",
          label: "Döşeme bilgi yazısı",
          kind: "checkbox",
          controlId: 65535,
          fullWidth: true,
        },
        {
          id: "labelCircleDiameterM",
          label: "Daire çapı",
          kind: "quantity",
          controlId: 10060,
          dimension: "length",
          unitLayer: "drawing",
          resolveDisplayUnit: (u) => u.drawing.planLength,
          decimals: 1,
          minSI: 0.1,
          visibleWhen: (v) => v.showSlabInfoText === true,
        },
        {
          id: "labelOffsetXM",
          label: "Öteleme X",
          kind: "quantity",
          controlId: 10061,
          dimension: "length",
          unitLayer: "drawing",
          resolveDisplayUnit: (u) => u.drawing.planLength,
          decimals: 1,
          visibleWhen: (v) => v.showSlabInfoText === true,
        },
        {
          id: "labelOffsetYM",
          label: "Öteleme Y",
          kind: "quantity",
          controlId: 10062,
          dimension: "length",
          unitLayer: "drawing",
          resolveDisplayUnit: (u) => u.drawing.planLength,
          decimals: 1,
          visibleWhen: (v) => v.showSlabInfoText === true,
        },
        {
          id: "labelLayoutStyle",
          label: "Yazı konumu",
          kind: "radio",
          controlId: 1947,
          options: [
            { value: "center", label: "Merkez (1947)" },
            { value: "topLeft", label: "Sol Üst (1948)" },
            { value: "topRight", label: "Sağ Üst (1949)" },
            { value: "bottomLeft", label: "Sol Alt (1950)" },
            { value: "bottomRight", label: "Sağ Alt (1951)" },
          ],
          visibleWhen: (v) => v.showSlabInfoText === true,
        },
      ],
    },

    // 4. Nervür (visibleWhen: slabSystem === "ribbed")
    {
      id: "nervur",
      label: "Nervür",
      visibleWhen: (v) => v.slabSystem === "ribbed",
      fields: [
        { id: "ribTypical1", label: "Tipik diş 1", kind: "number", controlId: 10290, min: -20, max: 50, step: 1 },
        { id: "ribTypical2", label: "Tipik diş 2", kind: "number", controlId: 10280, min: -20, max: 50, step: 1 },
        { id: "ribTypical1Count", label: "Tipik diş 1 sayısı", kind: "number", controlId: 10320, min: 1, max: 10, step: 1 },
        { id: "ribTypical2Count", label: "Tipik diş 2 sayısı", kind: "number", controlId: 10330, min: 1, max: 10, step: 1 },
        {
          id: "ribStartSpacingM",
          label: "Başl. diş genişliği (D1)",
          kind: "quantity",
          controlId: 10120,
          dimension: "length",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => u.inputWork.section,
          decimals: 1,
          minSI: 0.1,
        },
        {
          id: "ribSpacingM",
          label: "Diş aralığı (D2)",
          kind: "quantity",
          controlId: 10130,
          dimension: "length",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => u.inputWork.section,
          decimals: 1,
          minSI: 0.2,
        },
        {
          id: "ribWidthM",
          label: "Diş genişliği (W)",
          kind: "quantity",
          controlId: 10140,
          dimension: "length",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => u.inputWork.section,
          decimals: 1,
          minSI: 0.1,
        },
        {
          id: "ribHeightM",
          label: "Diş yüksekliği (H)",
          kind: "quantity",
          controlId: 10150,
          dimension: "length",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => u.inputWork.section,
          decimals: 1,
          minSI: 0.15,
        },
        {
          id: "ribFillMaterial",
          label: "Dolgu malzemesi",
          kind: "select",
          fullWidth: true,
          options: SLAB_RIB_FILL_MATERIAL_OPTIONS,
        },
      ],
    },

    // 5. Kaset (visibleWhen: slabSystem === "waffle")
    {
      id: "kaset",
      label: "Kaset",
      visibleWhen: (v) => v.slabSystem === "waffle",
      fields: [
        { id: "waffleTypical1", label: "Tipik diş 1", kind: "number", controlId: 10270, min: -20, max: 50, step: 1 },
        { id: "waffleTypical2", label: "Tipik diş 2", kind: "number", controlId: 10260, min: -20, max: 50, step: 1 },
        { id: "waffleTypical1Count", label: "Tipik diş 1 sayısı", kind: "number", controlId: 10340, min: 1, max: 10, step: 1 },
        { id: "waffleTypical2Count", label: "Tipik diş 2 sayısı", kind: "number", controlId: 10350, min: 1, max: 10, step: 1 },
        {
          id: "waffleHeightM",
          label: "Diş yüksekliği (H)",
          kind: "quantity",
          controlId: 10230,
          dimension: "length",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => u.inputWork.section,
          decimals: 1,
          minSI: 0.2,
        },
        {
          id: "waffleStartSpacingXM",
          label: "X yönü başl. diş aralığı (D1)",
          kind: "quantity",
          controlId: 10170,
          dimension: "length",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => u.inputWork.section,
          decimals: 1,
          minSI: 0.1,
        },
        {
          id: "waffleSpacingXM",
          label: "X yönü diş aralığı (D2)",
          kind: "quantity",
          controlId: 10180,
          dimension: "length",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => u.inputWork.section,
          decimals: 1,
          minSI: 0.2,
        },
        {
          id: "waffleWidthXM",
          label: "X yönü diş genişliği (W)",
          kind: "quantity",
          controlId: 10190,
          dimension: "length",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => u.inputWork.section,
          decimals: 1,
          minSI: 0.1,
        },
        {
          id: "waffleStartSpacingYM",
          label: "Y yönü başl. diş aralığı (D1)",
          kind: "quantity",
          controlId: 10200,
          dimension: "length",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => u.inputWork.section,
          decimals: 1,
          minSI: 0.1,
        },
        {
          id: "waffleSpacingYM",
          label: "Y yönü diş aralığı (D2)",
          kind: "quantity",
          controlId: 10210,
          dimension: "length",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => u.inputWork.section,
          decimals: 1,
          minSI: 0.2,
        },
        {
          id: "waffleWidthYM",
          label: "Y yönü diş genişliği (W)",
          kind: "quantity",
          controlId: 10220,
          dimension: "length",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => u.inputWork.section,
          decimals: 1,
          minSI: 0.1,
        },
        {
          id: "waffleFillMaterial",
          label: "Dolgu / kalıp tipi",
          kind: "select",
          fullWidth: true,
          options: SLAB_RIB_FILL_MATERIAL_OPTIONS,
        },
      ],
    },

    // 6. Statik
    {
      id: "statik",
      label: "Statik",
      fields: [
        {
          id: "staticMaterialLabel",
          label: "Statik malzeme",
          kind: "text",
          controlId: 2258,
          readonly: true,
        },
        {
          id: "femMeshWidthM",
          label: "Sonlu eleman genişliği",
          kind: "quantity",
          controlId: 10300,
          dimension: "length",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => u.inputWork.section,
          decimals: 1,
          minSI: 0.1,
          maxSI: 2.0,
        },
        {
          id: "momentCalcAngleDeg",
          label: "Moment hesap açısı",
          kind: "number",
          controlId: 10301,
          min: -180,
          max: 180,
          step: 1,
          unitSuffix: "°",
        },
        {
          id: "liveLoadFactor",
          label: "Hareketli yük çarpanı",
          kind: "number",
          controlId: 10303,
          min: 0,
          max: 5,
          step: 0.1,
        },
        {
          id: "defaultRebarDiaMm",
          label: "Varsayılan döşeme donatı çapı",
          kind: "select",
          options: SLAB_REBAR_DIAMETER_OPTIONS,
        },
        {
          id: "createCalcAxes",
          label: "Betonarme hesap akslarını oluştur",
          kind: "checkbox",
          controlId: 10311,
        },
        {
          id: "showCalcAxes",
          label: "Betonarme hesap akslarını göster",
          kind: "checkbox",
          controlId: 10310,
        },
        {
          id: "rigidDiaphragmMode",
          label: "Rijit diyafram oluşturma",
          kind: "radio",
          controlId: 2610,
          fullWidth: true,
          options: [
            { value: "auto", label: "Otomatik rijit diyaframı oluştur (2610)" },
            { value: "none", label: "Katın diyaframına bağlama (2611)" },
            { value: "forceAuto", label: "Bağlantı ne olursa olsun otomatik rijit diyafram oluştur (2612)" },
          ],
        },
        {
          id: "rigidDiaphragmIndex",
          label: "Rijit diyafram indeksi",
          kind: "number",
          controlId: 10302,
          min: 0,
          max: 20,
          step: 1,
          visibleWhen: (v) => v.rigidDiaphragmMode !== "none",
        },
        {
          id: "chairRebarEnabled",
          label: "Sehpa donatısı",
          kind: "checkbox",
          controlId: 65535,
          fullWidth: true,
        },
        {
          id: "chairRebarDiaMm",
          label: "Sehpa donatısı çapı",
          kind: "select",
          controlId: 1744,
          options: SLAB_REBAR_DIAMETER_OPTIONS,
          visibleWhen: (v) => v.chairRebarEnabled === true,
        },
        {
          id: "chairRebarCountPerM2",
          label: "Sehpa sayısı (/m²)",
          kind: "number",
          controlId: 1770,
          min: 1,
          max: 10,
          step: 1,
          visibleWhen: (v) => v.chairRebarEnabled === true,
        },
      ],
    },

    // 7. Sehim
    {
      id: "sehim",
      label: "Sehim",
      fields: [
        {
          id: "alwaysCheckDeflection",
          label: "Sehim şartını her zaman denetle",
          kind: "checkbox",
          controlId: 1419,
          fullWidth: true,
        },
        {
          id: "instantDeflectionLimit",
          label: "Ani sehim sınırı",
          kind: "radio",
          controlId: 1949,
          options: [
            { value: "ln_180", label: "Ani sehim : ln / 180 (1948)" },
            { value: "ln_360", label: "Ani sehim : ln / 360 (1949)" },
          ],
        },
        {
          id: "totalDeflectionLimit",
          label: "Toplam sehim sınırı",
          kind: "radio",
          controlId: 1950,
          options: [
            { value: "ln_240", label: "Toplam sehim : ln / 240 (1950)" },
            { value: "ln_480", label: "Toplam sehim : ln / 480 (1951)" },
          ],
        },
      ],
    },

    // 8. Hasır Donatı
    {
      id: "hasir-donati",
      label: "Hasır Donatı",
      fields: [
        {
          id: "useMeshRebar",
          label: "Hasır donatı kullan",
          kind: "checkbox",
          controlId: 1936,
          fullWidth: true,
        },
        {
          id: "meshRebarMode",
          label: "Hasır donatı seçimi",
          kind: "radio",
          controlId: 1938,
          options: [
            { value: "auto", label: "Otomatik tanımlı hasır donatı (1938)" },
            { value: "manual", label: "Kullanıcı tanımlı hasır donatı (1937)" },
          ],
          visibleWhen: (v) => v.useMeshRebar === true,
        },
        {
          id: "bottomMeshType",
          label: "Altta hasır donatı tipi",
          kind: "select",
          controlId: 1951,
          options: SLAB_MESH_REBAR_OPTIONS,
          visibleWhen: (v) => v.useMeshRebar === true && v.meshRebarMode === "manual",
        },
      ],
    },

    // 9. Yapı Bileşenleri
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

function detectRecipeKeyFromLoads(deadKnM2: number, liveKnM2: number): SlabLoadRecipeKey {
  const entries = Object.values(SLAB_LOAD_RECIPES_5LAYER);
  for (const r of entries) {
    if (
      Math.abs(r.deadFinishLoadKnM2 - deadKnM2) < 1e-6 &&
      Math.abs(r.liveLoadKnM2 - liveKnM2) < 1e-6
    ) {
      return r.key;
    }
  }
  return "custom";
}

export function slabEntityToDialogRecord(slab: SlabEntityV2): DialogRecordValues {
  const deadVal = slab.deadFinishLoadKnM2.state === "known" ? slab.deadFinishLoadKnM2.value : 1.76;
  const liveVal = slab.liveLoadKnM2.state === "known" ? slab.liveLoadKnM2.value : 2.0;

  return {
    name: slab.name,
    slabSystem: slab.slabSystem,
    thicknessM: slab.thicknessM ?? DEFAULT_SLAB_THICKNESS_M,
    topOffsetM: slab.topOffsetM,
    slabAngleDeg: 0,
    edgeColorIndex: 66,
    fillInterior: true,
    fillColorIndex: 36,
    drawInclinedRefAxis: true,
    useCompositeMaterial: false,
    compositeMaterialName: "DEFAULT_MATERIAL",
    reverseCompositeMaterial: false,
    loadRecipeKey: detectRecipeKeyFromLoads(deadVal, liveVal),
    finishLoadPreset: "fayans",
    liveLoadPreset: "residential",
    deadFinishLoadKnM2: deadVal,
    liveLoadKnM2: liveVal,
    dwPartitionOverrideEnabled: false,
    dwOverrideAreaKnM2: 1.0,
    dwOverrideCauseId: "",
    topSurfaceTexture: "parke",
    bottomSurfaceTexture: "siva-beyaz",
    showSlabInfoText: true,
    labelCircleDiameterM: 0.5,
    labelOffsetXM: 0,
    labelOffsetYM: 0,
    labelLayoutStyle: "center",
    ribTypical1: 3,
    ribTypical2: -1,
    ribTypical1Count: 1,
    ribTypical2Count: 1,
    ribStartSpacingM: 0.4,
    ribSpacingM: 0.4,
    ribWidthM: 0.1,
    ribHeightM: 0.35,
    ribFillMaterial: "bims",
    waffleTypical1: 3,
    waffleTypical2: -3,
    waffleTypical1Count: 1,
    waffleTypical2Count: 1,
    waffleHeightM: 0.35,
    waffleStartSpacingXM: 0.4,
    waffleSpacingXM: 0.4,
    waffleWidthXM: 0.1,
    waffleStartSpacingYM: 0.4,
    waffleSpacingYM: 0.4,
    waffleWidthYM: 0.1,
    waffleFillMaterial: "none",
    staticMaterialLabel: slab.materialId,
    femMeshWidthM: 0.4,
    momentCalcAngleDeg: 0,
    liveLoadFactor: 1,
    defaultRebarDiaMm: "8",
    createCalcAxes: true,
    showCalcAxes: true,
    rigidDiaphragmMode: "auto",
    rigidDiaphragmIndex: 1,
    chairRebarEnabled: false,
    chairRebarDiaMm: "8",
    chairRebarCountPerM2: 2,
    alwaysCheckDeflection: false,
    instantDeflectionLimit: "ln_360",
    totalDeflectionLimit: "ln_240",
    useMeshRebar: false,
    meshRebarMode: "auto",
    bottomMeshType: "Q188/188",
    components: [],
  };
}

/**
 * Onaylanan Döşeme Ayarları oturumunu açık `CommandBus` işlemine uygular.
 * 5-katmanlı `ADR-045` reçete seçildiğinde `deadFinishLoadKnM2` ve `liveLoadKnM2` Fact değerlerini günceller.
 */
export function commitSlabDialogToCommandBus(
  bus: CommandBus,
  targetSlabs: readonly SlabEntityV2[],
  session: DialogSessionState,
): void {
  const compiled = compileDialogCommitPatch(session);
  if (!compiled.valid) {
    const msg = Object.values(compiled.errors)[0] ?? "Döşeme ayarları doğrulama hatası.";
    throw new Error(msg);
  }
  const p = compiled.patch;
  if (Object.keys(p).length === 0) {
    return;
  }

  const patch: Record<string, unknown> = {};
  if (typeof p.name === "string" && targetSlabs.length === 1) {
    patch.name = p.name;
  }
  if (typeof p.slabSystem === "string") {
    patch.slabSystem = p.slabSystem;
  }
  if (typeof p.thicknessM === "number") {
    patch.thicknessM = p.thicknessM;
  }
  if (typeof p.topOffsetM === "number") {
    patch.topOffsetM = p.topOffsetM;
  }

  // 5-katmanlı reçete seçildiyse ilgili G/Q değerlerini Fact olarak yaz
  if (typeof p.loadRecipeKey === "string" && p.loadRecipeKey !== "custom") {
    const recipe =
      SLAB_LOAD_RECIPES_5LAYER[p.loadRecipeKey as Exclude<SlabLoadRecipeKey, "custom">];
    if (recipe) {
      patch.deadFinishLoadKnM2 = knownFact(recipe.deadFinishLoadKnM2, "user", "accepted", [
        `adr-045:5layer:${recipe.key}`,
      ]);
      patch.liveLoadKnM2 = knownFact(recipe.liveLoadKnM2, "user", "accepted", [
        `adr-045:5layer:${recipe.key}`,
      ]);
    }
  }
  if (typeof p.deadFinishLoadKnM2 === "number") {
    patch.deadFinishLoadKnM2 = knownFact(p.deadFinishLoadKnM2, "user", "accepted", [
      "dialog:slab-settings",
    ]);
  }
  if (typeof p.liveLoadKnM2 === "number") {
    patch.liveLoadKnM2 = knownFact(p.liveLoadKnM2, "user", "accepted", ["dialog:slab-settings"]);
  }

  if (Object.keys(patch).length > 0) {
    bus.applyCommand({
      type: "ApplyMixedPatch",
      targetKind: "slab",
      targetIds: targetSlabs.map((s) => s.id),
      patch,
    });
  }
}
