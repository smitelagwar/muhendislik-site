import {
  knownFact,
  type CommandBus,
  type MemberAlignV2,
  type ShearWallEntityV2,
  type SoilWaterLoad4431V2,
} from "../../../../lib/hsyncad/document-v2";
import {
  compileDialogCommitPatch,
  type DialogRecordValues,
  type DialogSessionState,
  type DialogSpec,
} from "../dialog-spec";
import { BEAM_FRP_MATERIAL_OPTIONS, BEAM_LINE_TYPE_OPTIONS } from "./beam-11";
import { PUNCHING_REBAR_TYPE_OPTIONS, REBAR_DIAMETER_OPTIONS } from "./column-settings";

/**
 * Perde Ayarları — 14 Sekmeli Gerçek Görsel Atlas Şeması
 * (`03-perde-ayarlari-13-sekme.json` + `06-perde-toprak-ve-su-yuku-ayarlari.json` + `TBDY 2018`)
 *
 * Tüm controlId değerleri ideCAD 11.28 Görsel Atlasından birebir alınmıştır:
 * - Perde Grubu `PG` (10191)
 * - Subasman / tüm katlarda devam etmeyen perde (1418)
 * - Kısa başlık perdesi (1739), başlık oranları (1772, 3463..3466)
 * - `4431` Toprak / Su Yükü koşullu alt-alanları (4431, 4435, 4437, 4433, 4438)
 */

const SOIL_WATER_LOAD_4431_CHILD_SPEC: DialogSpec = {
  id: "soil-water-load-4431",
  title: "Toprak Yükü (4431)",
  subtitle: "Perde toprak ve hidrostatik su yükü tanımı (06-perde-toprak-ve-su-yuku-ayarlari.json)",
  defaultSize: "sm",
  tabs: [
    {
      id: "toprak-su",
      label: "Toprak / Su Yükü",
      fields: [
        {
          id: "soilTopElevationM",
          label: "Toprak üst kotu (global)",
          kind: "quantity",
          controlId: 4431,
          dimension: "length",
          unitLayer: "design",
          resolveDisplayUnit: (u) => u.design.length,
          decimals: 2,
        },
        {
          id: "soilSurchargeKnM2",
          label: "Sürsarj yükü",
          kind: "quantity",
          controlId: 4435,
          dimension: "pressure",
          unitLayer: "design",
          resolveDisplayUnit: (u) => (u.design.force === "tf" ? "tf/m²" : "kN/m²"),
          decimals: 2,
          minSI: 0,
        },
        {
          id: "addWaterLoad4437",
          label: "Su yükü ekle",
          kind: "checkbox",
          controlId: 4437,
          fullWidth: true,
        },
        {
          id: "waterTableElevationM",
          label: "Su Seviyesi (global)",
          kind: "quantity",
          controlId: 4433,
          dimension: "length",
          unitLayer: "design",
          resolveDisplayUnit: (u) => u.design.length,
          decimals: 2,
          visibleWhen: (v) => v.addWaterLoad4437 === true,
        },
        {
          id: "reverseSoilLoad4438",
          label: "Yükü ters çevir",
          kind: "checkbox",
          controlId: 4438,
          fullWidth: true,
        },
      ],
    },
  ],
};

const WALL_ADD_COMPONENT_CHILD_SPEC: DialogSpec = {
  id: "add-structural-component",
  title: "Yapı Bileşeni Ekle",
  subtitle: "Perdeye bağlı ikincil yapı bileşeni tanımı",
  defaultSize: "sm",
  tabs: [
    {
      id: "main",
      label: "Bileşen",
      fields: [
        { id: "componentName", label: "Bileşen Adı", kind: "text", placeholder: "Örn. Su yalıtımı / Sıva" },
        {
          id: "componentType",
          label: "Tip",
          kind: "select",
          options: [
            { value: "Betonarme", label: "Betonarme" },
            { value: "Kaplama", label: "Kaplama / Sıva" },
            { value: "Yalıtım", label: "Su / Isı Yalıtımı" },
          ],
        },
        { id: "proportional", label: "Orantılı metraj", kind: "checkbox" },
        { id: "qualifier", label: "Niteleyici", kind: "text" },
      ],
    },
  ],
};

export const WALL_PANEL_DIALOG_SPEC: DialogSpec = {
  id: "wall-panel-settings",
  title: "Perde Ayarları",
  subtitle: "14 sekme · PG grubu, subasman, kısa başlık, 4431 toprak/su yükü ve TBDY 2018 (03-perde-ayarlari-13-sekme.json)",
  defaultSize: "lg",
  supportsFavorites: true,
  childDialogs: {
    "soil-water-load-4431": SOIL_WATER_LOAD_4431_CHILD_SPEC,
    "add-structural-component": WALL_ADD_COMPONENT_CHILD_SPEC,
  },
  tabs: [
    // 1. Genel Ayarlar
    {
      id: "genel-ayarlar",
      label: "Genel Ayarlar",
      fields: [
        { id: "name", label: "Perde adı", kind: "text", controlId: 10190, placeholder: "P01" },
        { id: "groupCoreId", label: "Perde Grubu (PG)", kind: "text", controlId: 10191, placeholder: "PG01" },
        {
          id: "thicknessM",
          label: "Genişlik / Kalınlık (bw)",
          kind: "quantity",
          controlId: 10180,
          dimension: "length",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => u.inputWork.section,
          decimals: 2,
          minSI: 0.2,
          maxSI: 2.0,
        },
        {
          id: "topOffsetM",
          label: "Üst Kot",
          kind: "quantity",
          controlId: 2482,
          dimension: "length",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => u.inputWork.length,
          decimals: 2,
        },
        {
          id: "baseOffsetM",
          label: "Kot",
          kind: "quantity",
          controlId: 10070,
          dimension: "length",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => u.inputWork.length,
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
          id: "lineType",
          label: "Çizgi tipi",
          kind: "select",
          controlId: 10011,
          options: BEAM_LINE_TYPE_OPTIONS,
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
          label: "Sabit Dünya Yüzü Bilgisi",
          kind: "infoBanner",
          tone: "warning",
          fullWidth: true,
          message:
            "Üst/Alt yüz hizasında perde kalınlığı büyütüldüğünde sabit dünya yüzü (worldLockedFace) 0.0000 mm sapma ile korunur.",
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
          id: "sizeTextHeightM",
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
          id: "buildingEdgePosition",
          label: "Yapı Kenarı Konumu",
          kind: "radio",
          controlId: 4351,
          orientation: "vertical",
          options: [
            { value: "auto", label: "Geometriden otomatik belirle (4351)" },
            { value: "none", label: "Yapının herhangi bir kenarında değil (4346)" },
            { value: "left", label: "Yapının sol kenarında (4347)" },
            { value: "right", label: "Yapının sağ kenarında (4348)" },
            { value: "top", label: "Yapının üst kenarında (4349)" },
            { value: "bottom", label: "Yapının alt kenarında (4350)" },
          ],
        },
        {
          id: "meshWidthM",
          label: "Sonlu eleman genişliği",
          kind: "quantity",
          controlId: 2095,
          dimension: "length",
          unitLayer: "design",
          resolveDisplayUnit: (u) => u.design.length,
          decimals: 2,
          minSI: 0.1,
          maxSI: 2.0,
        },
        {
          id: "isSubasman",
          label: "Su basman / tüm katlarda devam etmeyen perde",
          kind: "checkbox",
          controlId: 1418,
          fullWidth: true,
        },
        {
          id: "isBasementPerimeter",
          label: "Bodrum kat çevre perdesi",
          kind: "checkbox",
          controlId: 1948,
          fullWidth: true,
        },
        {
          id: "supportsCantileverSlab",
          label: "Bu perde konsol döşemeyi taşıyor",
          kind: "checkbox",
          controlId: 1416,
        },
        {
          id: "fixedBaseSupport",
          label: "Alt ucu ankastre mesnet",
          kind: "checkbox",
          controlId: 1420,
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
          id: "useWireMesh",
          label: "Hasır donatı kullan",
          kind: "checkbox",
          controlId: 65535,
          fullWidth: true,
        },
        {
          id: "extendMeshThroughEndZone",
          label: "Hasır donatıyı başlık boyunca uzat",
          kind: "checkbox",
          controlId: 1430,
          visibleWhen: (v) => v.useWireMesh === true,
        },
        {
          id: "useLeftEndZoneStirrups",
          label: "Sol başlık enine donatılarını kullan",
          kind: "checkbox",
          controlId: 2683,
          visibleWhen: (v) => v.useWireMesh === true,
        },
        {
          id: "useRightEndZoneStirrups",
          label: "Sağ başlık enine donatılarını kullan",
          kind: "checkbox",
          controlId: 2684,
          visibleWhen: (v) => v.useWireMesh === true,
        },
        {
          id: "useCouplerSplice",
          label: "Manşonlu donatı eki",
          kind: "checkbox",
          controlId: 65535,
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
          visibleWhen: (v) => v.useCouplerSplice === true,
        },
        // 4431 Toprak / Su Yükü Koşullu Alt-Alanları
        {
          id: "hasSoilWaterLoad4431",
          label: "Toprak / Su Yükü Tanımla (4431)",
          kind: "checkbox",
          controlId: 4431,
          fullWidth: true,
        },
        {
          id: "soilTopElevationM",
          label: "Toprak üst kotu (global)",
          kind: "quantity",
          controlId: 4431,
          dimension: "length",
          unitLayer: "design",
          resolveDisplayUnit: (u) => u.design.length,
          decimals: 2,
          visibleWhen: (v) => v.hasSoilWaterLoad4431 === true,
        },
        {
          id: "soilSurchargeKnM2",
          label: "Sürsarj yükü",
          kind: "quantity",
          controlId: 4435,
          dimension: "pressure",
          unitLayer: "design",
          resolveDisplayUnit: (u) => (u.design.force === "tf" ? "tf/m²" : "kN/m²"),
          decimals: 2,
          minSI: 0,
          visibleWhen: (v) => v.hasSoilWaterLoad4431 === true,
        },
        {
          id: "drySoilUnitWeightKnM3",
          label: "Kuru zemin birim hacim ağırlığı",
          kind: "quantity",
          dimension: "unitWeight",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => u.inputWork.unitWeight,
          decimals: 2,
          minSI: 10,
          maxSI: 30,
          visibleWhen: (v) => v.hasSoilWaterLoad4431 === true,
        },
        {
          id: "earthPressureCoeffK0",
          label: "Toprak itkisi katsayısı (K0 / Ka)",
          kind: "number",
          min: 0.1,
          max: 2.0,
          step: 0.05,
          visibleWhen: (v) => v.hasSoilWaterLoad4431 === true,
        },
        {
          id: "addWaterLoad4437",
          label: "Su yükü ekle",
          kind: "checkbox",
          controlId: 4437,
          fullWidth: true,
          visibleWhen: (v) => v.hasSoilWaterLoad4431 === true,
        },
        {
          id: "waterTableElevationM",
          label: "Su Seviyesi (global)",
          kind: "quantity",
          controlId: 4433,
          dimension: "length",
          unitLayer: "design",
          resolveDisplayUnit: (u) => u.design.length,
          decimals: 2,
          visibleWhen: (v) => v.hasSoilWaterLoad4431 === true && v.addWaterLoad4437 === true,
        },
        {
          id: "saturatedSoilUnitWeightKnM3",
          label: "Doygun zemin birim hacim ağırlığı",
          kind: "quantity",
          dimension: "unitWeight",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => u.inputWork.unitWeight,
          decimals: 2,
          minSI: 12,
          maxSI: 32,
          visibleWhen: (v) => v.hasSoilWaterLoad4431 === true && v.addWaterLoad4437 === true,
        },
        {
          id: "reverseSoilLoad4438",
          label: "Yükü ters çevir (Sağ yüz)",
          kind: "checkbox",
          controlId: 4438,
          visibleWhen: (v) => v.hasSoilWaterLoad4431 === true,
        },
        {
          id: "soilWaterDialogTrigger",
          label: "Toprak Yükü Diyaloğu",
          kind: "childDialogTrigger",
          controlId: 4431,
          buttonLabel: "Toprak / Su Yükü Detayı (4431)...",
          childDialogId: "soil-water-load-4431",
          visibleWhen: (v) => v.hasSoilWaterLoad4431 === true,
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
        {
          id: "tbdyWallAspectNotice",
          label: "TBDY 2018 Madde 7.6 Perde Oranı ve Başlık Bölgesi",
          kind: "infoBanner",
          tone: "info",
          fullWidth: true,
          message:
            "Taşıyıcı sistem perdelerinde lw / bw >= 6 koşulu aranır; başlık bölgesi uzunluğu en az max(lw/6, 2×bw) (kritik yükseklikte max(lw/5, 2×bw)) olarak kontrol edilir.",
        },
        {
          id: "shearStrengthCalcMode",
          label: "Kesme Dayanımı Hesabı",
          kind: "radio",
          controlId: 1950,
          options: [
            { value: "auto", label: "Program bulsun (1950)" },
            { value: "custom", label: "Tanımlı (3455)" },
          ],
        },
        {
          id: "customShearStrengthKn",
          label: "Tanımlı Kesme Dayanımı",
          kind: "quantity",
          controlId: 2104,
          dimension: "force",
          unitLayer: "design",
          resolveDisplayUnit: (u) => u.design.force,
          decimals: 2,
          minSI: 0,
          visibleWhen: (v) => v.shearStrengthCalcMode === "custom",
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
          id: "analysisBehaviorMode",
          label: "Modelleme Davranışı",
          kind: "radio",
          controlId: 4333,
          options: [
            { value: "auto", label: "Otomatik (4333)" },
            { value: "linear", label: "Doğrusal (70)" },
            { value: "nonlinear", label: "Doğrusal olmayan (71)" },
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

    // 8. Donatı Tasarımı
    {
      id: "donati-tasarimi",
      label: "Donatı Tasarımı",
      fields: [
        {
          id: "isShortHeadWall",
          label: "Kısa başlık perdesi",
          kind: "checkbox",
          controlId: 1739,
          fullWidth: true,
        },
        {
          id: "useLeftColumnAsHead",
          label: "Sol kolonu başlık olarak kullan",
          kind: "checkbox",
          controlId: 1738,
        },
        {
          id: "useRightColumnAsHead",
          label: "Sağ kolonu başlık olarak kullan",
          kind: "checkbox",
          controlId: 1621,
        },
        {
          id: "headRebarToTotalRatio",
          label: "Başlık donatısı / toplam donatı",
          kind: "number",
          controlId: 1772,
          min: 0.1,
          max: 0.95,
          step: 0.05,
        },
        {
          id: "endZoneLengthMode",
          label: "Başlık Bölgesi Uzunluğu",
          kind: "radio",
          controlId: 3463,
          orientation: "vertical",
          options: [
            { value: "auto", label: "Başlık bölgesi uzunluğunu otomatik hesapla (3463)" },
            { value: "custom", label: "Kullanıcı tanımlı başlık uzunlukları (3464)" },
          ],
        },
        {
          id: "leftEndZoneLengthM",
          label: "Sol başlık uzunluğu",
          kind: "quantity",
          controlId: 3465,
          dimension: "length",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => u.inputWork.section,
          decimals: 1,
          minSI: 0.2,
          visibleWhen: (v) => v.endZoneLengthMode === "custom",
        },
        {
          id: "rightEndZoneLengthM",
          label: "Sağ başlık uzunluğu",
          kind: "quantity",
          controlId: 3466,
          dimension: "length",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => u.inputWork.section,
          decimals: 1,
          minSI: 0.2,
          visibleWhen: (v) => v.endZoneLengthMode === "custom",
        },
        {
          id: "wallStructuralRole",
          label: "Perde Tipi / Yönetmelik Rolü",
          kind: "radio",
          controlId: 1949,
          orientation: "vertical",
          options: [
            { value: "auto", label: "Geometriye göre otomatik karar ver (1949)" },
            { value: "structural", label: "Taşıyıcı sistem perdesi (4271)" },
            { value: "basementPerimeter", label: "Bodrum kat çevre perdesi (1948)" },
          ],
        },
        {
          id: "alwaysDetailOutsidePlan",
          label: "Aplikasyonda daima dışarıda detaylandır",
          kind: "checkbox",
          controlId: 1418,
        },
        {
          id: "continuousRightWall",
          label: "Sağ uçta perdeyi sürekli kabul et",
          kind: "checkbox",
          controlId: 4338,
        },
        {
          id: "isRetrofitWall",
          label: "Güçlendirme perdesi",
          kind: "checkbox",
          controlId: 65535,
          fullWidth: true,
        },
        {
          id: "customJointLeft",
          label: "Kullanıcı tanımlı birleşim - Sol uç",
          kind: "checkbox",
          controlId: 65535,
        },
        {
          id: "leftJointMode",
          label: "Sol Uç Birleşim Tipi",
          kind: "radio",
          controlId: 4274,
          options: [
            { value: "intersect", label: "Birincil Perde - Donatıları kesiştir (4274)" },
            { value: "anchor", label: "Birincil Perde - Donatıları kenetle (4275)" },
            { value: "connectToWall", label: "Perdeye bağla (4276)" },
          ],
          visibleWhen: (v) => v.customJointLeft === true,
        },
        {
          id: "customJointRight",
          label: "Kullanıcı tanımlı birleşim - Sağ uç",
          kind: "checkbox",
          controlId: 65535,
        },
        {
          id: "rightJointMode",
          label: "Sağ Uç Birleşim Tipi",
          kind: "radio",
          controlId: 4277,
          options: [
            { value: "intersect", label: "Birincil Perde - Donatıları kesiştir (4277)" },
            { value: "anchor", label: "Birincil Perde - Donatıları kenetle (4278)" },
            { value: "connectToWall", label: "Perdeye bağla (4279)" },
          ],
          visibleWhen: (v) => v.customJointRight === true,
        },
      ],
    },

    // 9. Güçlendirme Kiriş ve Temel Ankrajları
    {
      id: "guclendirme-kiris-temel-ankrajlari",
      label: "Güçlendirme Kiriş ve Temel Ankrajları",
      fields: [
        { id: "topAnchorDiaMm", label: "Üst ankraj donatı çapı", kind: "select", controlId: 4171, options: REBAR_DIAMETER_OPTIONS },
        {
          id: "topAnchorSpacingM",
          label: "Üst ankraj donatı aralığı",
          kind: "quantity",
          controlId: 4172,
          dimension: "length",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => u.inputWork.section,
          decimals: 1,
        },
        {
          id: "topAnchorDrillThrough",
          label: "Üst ankraj donatılarını del-geç oluştur",
          kind: "checkbox",
          controlId: 4177,
          fullWidth: true,
        },
        { id: "bottomAnchorDiaMm", label: "Alt ankraj donatı çapı", kind: "select", controlId: 4178, options: REBAR_DIAMETER_OPTIONS },
        {
          id: "bottomAnchorSpacingM",
          label: "Alt ankraj donatı aralığı",
          kind: "quantity",
          controlId: 4179,
          dimension: "length",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => u.inputWork.section,
          decimals: 1,
        },
        {
          id: "useWallVerticalForFoundationAnchor",
          label: "Temel ankrajlarında perde düşey donatılarını kullan",
          kind: "checkbox",
          controlId: 4217,
          fullWidth: true,
        },
        {
          id: "customAnchorLengths",
          label: "Kullanıcı tanımlı donatı boyları",
          kind: "checkbox",
          controlId: 4216,
        },
        {
          id: "customTopAnchorageM",
          label: "Üst ankraj boyu",
          kind: "quantity",
          controlId: 4173,
          dimension: "length",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => u.inputWork.section,
          decimals: 1,
          visibleWhen: (v) => v.customAnchorLengths === true,
        },
        {
          id: "customTopExtensionM",
          label: "Üst uzatma boyu",
          kind: "quantity",
          controlId: 1744,
          dimension: "length",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => u.inputWork.section,
          decimals: 1,
          visibleWhen: (v) => v.customAnchorLengths === true,
        },
      ],
    },

    // 10. Güç. Perd. Kolon Ankrajları
    {
      id: "guclendirme-kolon-ankrajlari",
      label: "Güç. Perd. Kolon Ankrajları",
      fields: [
        { id: "leftColAnchorDiaMm", label: "Sol kolon ankraj çapı", kind: "select", controlId: 4189, options: REBAR_DIAMETER_OPTIONS },
        {
          id: "leftColAnchorSpacingM",
          label: "Sol kolon ankraj aralığı",
          kind: "quantity",
          controlId: 4190,
          dimension: "length",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => u.inputWork.section,
          decimals: 1,
        },
        { id: "leftColDrillThrough", label: "Sol kolon delgeç donatısı", kind: "checkbox", controlId: 4197 },
        { id: "rightColAnchorDiaMm", label: "Sağ kolon ankraj çapı", kind: "select", controlId: 4193, options: REBAR_DIAMETER_OPTIONS },
        {
          id: "rightColAnchorSpacingM",
          label: "Sağ kolon ankraj aralığı",
          kind: "quantity",
          controlId: 4194,
          dimension: "length",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => u.inputWork.section,
          decimals: 1,
        },
        { id: "rightColDrillThrough", label: "Sağ kolon delgeç donatısı", kind: "checkbox", controlId: 4198 },
      ],
    },

    // 11. Mantolama Ankrajları
    {
      id: "mantolama-ankrajlari",
      label: "Mantolama Ankrajları",
      fields: [
        { id: "jacketAnchorDiaMm", label: "Mantolama ankraj çapı", kind: "select", controlId: 4201, options: REBAR_DIAMETER_OPTIONS },
        { id: "sameDirJacketConnectors", label: "Aynı yönde manto bağlantılarını ekle", kind: "checkbox", controlId: 4199 },
        {
          id: "sameDirJacketSpacingM",
          label: "Aynı yön donatı aralığı",
          kind: "quantity",
          controlId: 4202,
          dimension: "length",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => u.inputWork.section,
          decimals: 1,
          visibleWhen: (v) => v.sameDirJacketConnectors === true,
        },
        { id: "otherDirJacketConnectors", label: "Diğer yönde manto bağlantılarını ekle", kind: "checkbox", controlId: 4204 },
        {
          id: "otherDirJacketSpacingM",
          label: "Diğer yön donatı aralığı",
          kind: "quantity",
          controlId: 4203,
          dimension: "length",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => u.inputWork.section,
          decimals: 1,
          visibleWhen: (v) => v.otherDirJacketConnectors === true,
        },
      ],
    },

    // 12. Zımbalama-Döşeme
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
          label: "Döşeme Zımbalama Parametreleri",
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

    // 13. Zımbalama-Temel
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
          label: "Temel Zımbalama Parametreleri",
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

    // 14. Yapı Bileşenleri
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

export function shearWallEntityToDialogRecord(wall: ShearWallEntityV2): DialogRecordValues {
  const soil = wall.soilWaterLoad4431;
  const hasWater =
    soil !== null && soil.waterTableElevationM.state === "known";

  return {
    name: wall.name,
    groupCoreId: wall.groupCoreId ?? "",
    thicknessM: wall.thicknessM,
    topOffsetM: wall.topOffsetM,
    baseOffsetM: wall.baseOffsetM,
    colorIndex: 45,
    lineType: "CONTINUOUS",
    align: wall.align,
    customEccentricityM: wall.eccentricityM,
    stationPointCount: 10,
    nameOffsetXM: 0.2,
    nameOffsetYM: 0.05,
    combineNameAndSize: true,
    sizeOffsetXM: 0,
    sizeOffsetYM: 0.03,
    labelPlacement: "bottomLeft",
    nameTextHeightM: 0.15,
    sizeTextHeightM: 0.12,
    materialId: wall.materialId,
    buildingEdgePosition: "auto",
    meshWidthM: 0.4,
    isSubasman: wall.isSubasman,
    isBasementPerimeter: wall.isBasementPerimeter,
    supportsCantileverSlab: false,
    fixedBaseSupport: true,
    starterBarMode: "auto",
    useWireMesh: false,
    extendMeshThroughEndZone: false,
    useLeftEndZoneStirrups: false,
    useRightEndZoneStirrups: false,
    useCouplerSplice: false,
    staggerDistanceM: 0.6,
    hasSoilWaterLoad4431: soil !== null,
    soilTopElevationM: soil?.globalTopElevationM ?? 0,
    soilSurchargeKnM2: soil?.surchargeKnM2.state === "known" ? soil.surchargeKnM2.value : 0,
    drySoilUnitWeightKnM3:
      soil?.drySoilUnitWeightKnM3.state === "known" ? soil.drySoilUnitWeightKnM3.value : 18,
    earthPressureCoeffK0:
      soil?.earthPressureCoeffK0.state === "known" ? soil.earthPressureCoeffK0.value : 0.5,
    addWaterLoad4437: hasWater,
    waterTableElevationM:
      soil?.waterTableElevationM.state === "known" ? soil.waterTableElevationM.value : 0,
    saturatedSoilUnitWeightKnM3:
      soil?.saturatedSoilUnitWeightKnM3.state === "known"
        ? soil.saturatedSoilUnitWeightKnM3.value
        : 20,
    reverseSoilLoad4438: soil?.side === "right",
    useVerticalSpectrum: false,
    shearStrengthCalcMode: "auto",
    customShearStrengthKn: 0,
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
    rebarCorrosionFactor: 1,
    anchorageYieldFactor: 1,
    stirrupHookAngle: "135",
    analysisBehaviorMode: "auto",
    hasStirrupConfinement: true,
    isShortHeadWall: wall.isShortHeadWall,
    useLeftColumnAsHead: false,
    useRightColumnAsHead: false,
    headRebarToTotalRatio: 0.75,
    endZoneLengthMode: "auto",
    leftEndZoneLengthM: 0.5,
    rightEndZoneLengthM: 0.5,
    wallStructuralRole: wall.isBasementPerimeter ? "basementPerimeter" : "auto",
    alwaysDetailOutsidePlan: false,
    continuousRightWall: true,
    isRetrofitWall: false,
    customJointLeft: false,
    leftJointMode: "intersect",
    customJointRight: false,
    rightJointMode: "intersect",
    topAnchorDiaMm: "26",
    topAnchorSpacingM: 0.15,
    topAnchorDrillThrough: true,
    bottomAnchorDiaMm: "26",
    bottomAnchorSpacingM: 0.15,
    useWallVerticalForFoundationAnchor: true,
    customAnchorLengths: false,
    customTopAnchorageM: 0.39,
    customTopExtensionM: 0.91,
    leftColAnchorDiaMm: "20",
    leftColAnchorSpacingM: 0.3,
    leftColDrillThrough: false,
    rightColAnchorDiaMm: "20",
    rightColAnchorSpacingM: 0.3,
    rightColDrillThrough: false,
    jacketAnchorDiaMm: "16",
    sameDirJacketConnectors: false,
    sameDirJacketSpacingM: 0.3,
    otherDirJacketConnectors: false,
    otherDirJacketSpacingM: 0.3,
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
 * Onaylanan `Perde Ayarları` oturumunu açık `CommandBus` diyalog işlemine sahneler.
 */
export function commitShearWallDialogToCommandBus(
  bus: CommandBus,
  targetWalls: readonly ShearWallEntityV2[],
  session: DialogSessionState,
): void {
  const compiled = compileDialogCommitPatch(session);
  if (!compiled.valid) {
    const msg = Object.values(compiled.errors)[0] ?? "Perde ayarları doğrulama hatası.";
    throw new Error(msg);
  }
  const p = compiled.patch;
  const wallPatch: Record<string, unknown> = {};

  if (typeof p.name === "string" && targetWalls.length === 1) {
    wallPatch.name = p.name;
  }
  if (typeof p.groupCoreId === "string") {
    wallPatch.groupCoreId = p.groupCoreId.trim() ? p.groupCoreId.trim() : null;
  }
  if (typeof p.thicknessM === "number") {
    wallPatch.thicknessM = p.thicknessM;
  }
  if (typeof p.topOffsetM === "number") {
    wallPatch.topOffsetM = p.topOffsetM;
  }
  if (typeof p.baseOffsetM === "number") {
    wallPatch.baseOffsetM = p.baseOffsetM;
  }
  if (typeof p.materialId === "string") {
    wallPatch.materialId = p.materialId;
  }
  if (p.align === "center" || p.align === "topOrLeftFace" || p.align === "bottomOrRightFace") {
    wallPatch.align = p.align as MemberAlignV2;
  }
  if (typeof p.customEccentricityM === "number") {
    wallPatch.eccentricityM = p.customEccentricityM;
  }
  if (typeof p.isSubasman === "boolean") {
    wallPatch.isSubasman = p.isSubasman;
  }
  if (typeof p.isBasementPerimeter === "boolean") {
    wallPatch.isBasementPerimeter = p.isBasementPerimeter;
  }
  if (typeof p.isShortHeadWall === "boolean") {
    wallPatch.isShortHeadWall = p.isShortHeadWall;
  }

  if (p.hasSoilWaterLoad4431 === false) {
    wallPatch.soilWaterLoad4431 = null;
  } else if (
    p.hasSoilWaterLoad4431 === true ||
    typeof p.soilTopElevationM === "number" ||
    typeof p.soilSurchargeKnM2 === "number" ||
    typeof p.waterTableElevationM === "number"
  ) {
    const refWall = targetWalls[0];
    const prev = refWall?.soilWaterLoad4431 ?? null;
    const nextSoil: SoilWaterLoad4431V2 = {
      globalTopElevationM:
        typeof p.soilTopElevationM === "number"
          ? p.soilTopElevationM
          : (prev?.globalTopElevationM ?? 0),
      drySoilUnitWeightKnM3: knownFact(
        typeof p.drySoilUnitWeightKnM3 === "number"
          ? p.drySoilUnitWeightKnM3
          : (prev?.drySoilUnitWeightKnM3.state === "known" ? prev.drySoilUnitWeightKnM3.value : 18),
        "user",
        "accepted",
        ["dialog:wall-panel-settings"],
      ),
      saturatedSoilUnitWeightKnM3: knownFact(
        typeof p.saturatedSoilUnitWeightKnM3 === "number"
          ? p.saturatedSoilUnitWeightKnM3
          : (prev?.saturatedSoilUnitWeightKnM3.state === "known"
              ? prev.saturatedSoilUnitWeightKnM3.value
              : 20),
        "user",
        "accepted",
        ["dialog:wall-panel-settings"],
      ),
      waterTableElevationM: knownFact(
        typeof p.waterTableElevationM === "number"
          ? p.waterTableElevationM
          : (prev?.waterTableElevationM.state === "known" ? prev.waterTableElevationM.value : 0),
        "user",
        "accepted",
        ["dialog:wall-panel-settings"],
      ),
      surchargeKnM2: knownFact(
        typeof p.soilSurchargeKnM2 === "number"
          ? p.soilSurchargeKnM2
          : (prev?.surchargeKnM2.state === "known" ? prev.surchargeKnM2.value : 0),
        "user",
        "accepted",
        ["dialog:wall-panel-settings"],
      ),
      earthPressureCoeffK0: knownFact(
        typeof p.earthPressureCoeffK0 === "number"
          ? p.earthPressureCoeffK0
          : (prev?.earthPressureCoeffK0.state === "known" ? prev.earthPressureCoeffK0.value : 0.5),
        "user",
        "accepted",
        ["dialog:wall-panel-settings"],
      ),
      side: p.reverseSoilLoad4438 === true ? "right" : (prev?.side ?? "left"),
    };
    wallPatch.soilWaterLoad4431 = nextSoil;
  }

  if (Object.keys(wallPatch).length > 0) {
    bus.stageDialogCommand({
      type: "ApplyMixedPatch",
      targetKind: "shearWall",
      targetIds: targetWalls.map((w) => w.id),
      patch: wallPatch,
    });
  }
}
