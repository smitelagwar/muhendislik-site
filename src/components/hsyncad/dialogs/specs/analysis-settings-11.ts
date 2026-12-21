import {
  knownFact,
  type AnalysisSettingsV2,
  type CommandBus,
  type Fact,
  type FactSource,
} from "../../../../lib/hsyncad/document-v2";
import {
  compileDialogCommitPatch,
  type DialogRecordValues,
  type DialogSelectOption,
  type DialogSessionState,
  type DialogSpec,
} from "../dialog-spec";

/**
 * Analiz ve Deprem Ayarları — 11 Sekmeli Gerçek Atlas Şeması
 * Kaynak: `09-deprem-tbdy-analiz-ctrlq-gk/01-analiz-ve-deprem-ayarlari-11-sekme.json`
 *
 * - 11 sekmenin tamamı gerçek ideCAD 11.28 sırasıyla tanımlıdır.
 * - `TBDY 2018 Sihirbazı (15 Adım)` ve `Tasarım Spektrumu Sihirbazı (4 Adım)` başlatıcı eylem alanları dahildir.
 * - Katman-3 (proje/saha özgü) alanlar için `source` köken rozeti (`formatLayer3SourceBadge`) gösterilir.
 */

export const LAYER3_SOURCE_LABELS: Readonly<Record<FactSource, string>> = {
  unknown: "Bilinmiyor (Saha verisi girilmedi)",
  user: "Kullanıcı Kararı (Katman-4 Kilitli)",
  native: "İçe Aktarılan Native (.ide)",
  document: "Belge Varsayılanı",
  profile: "Büro Profili",
  computed: "Hesaplanan (TBDY 2018)",
  derived: "Türetilmiş",
};

export function formatLayer3SourceBadge<T>(fact: Fact<T>): string {
  const sourceLabel = LAYER3_SOURCE_LABELS[fact.source];
  if (fact.state === "unknown") {
    return `[Katman-3 · source=${fact.source}] ${sourceLabel}`;
  }
  return `[Katman-3 · source=${fact.source}] ${sourceLabel} · Değer=${String(fact.value)}`;
}

const BKS_OPTIONS: readonly DialogSelectOption[] = [
  { value: "1", label: "BKS = 1, I = 1.5 | Deprem sonrası kullanımı gereken binalar" },
  { value: "2", label: "BKS = 2, I = 1.2 | Kısa süreli ve yoğun olarak bulunulan binalar" },
  { value: "3", label: "BKS = 3, I = 1.0 | BKS=1 ve 2 sınıfı dışındaki diğer binalar" },
];

const SOIL_CLASS_OPTIONS: readonly DialogSelectOption[] = [
  { value: "ZA", label: "ZA — Sağlam, sert kayalar" },
  { value: "ZB", label: "ZB — Az ayrışmış, orta sağlam kayalar" },
  { value: "ZC", label: "ZC — Çok sıkı kum, çakıl ve sert kil" },
  { value: "ZD", label: "ZD — Orta sıkı-sıkı kum, çakıl veya çok katı kil" },
  { value: "ZE", label: "ZE — Gevşek kum, çakıl veya yumuşak-katı kil" },
  { value: "ZF", label: "ZF — Sahaya özel araştırma gerektiren zeminler" },
];

const DD_LEVEL_OPTIONS: readonly DialogSelectOption[] = [
  { value: "DD-1", label: "DD-1 (2475 yıl)" },
  { value: "DD-2", label: "DD-2 (475 yıl — Standart Tasarım)" },
  { value: "DD-3", label: "DD-3 (72 yıl)" },
  { value: "DD-4", label: "DD-4 (43 yıl)" },
];

const TBDY_WIZARD_15_LAUNCHER_CHILD_SPEC: DialogSpec = {
  id: "tbdy-wizard-15-launcher",
  title: "TBDY 2018 Analiz Ayarları Sihirbazı (15 Adım)",
  subtitle: "TbdyWizardModal(mode='full') başlatıcısı — 32 düğümlü durum makinesi",
  defaultSize: "sm",
  tabs: [
    {
      id: "launcher",
      label: "Sihirbaz Başlatıcı",
      fields: [
        {
          id: "wizardLaunchInfo",
          label: "15 Adımlı TBDY 2018 Sihirbazı",
          kind: "infoBanner",
          tone: "accent",
          message:
            "Onaylandığında tam 15 adımlı TBDY 2018 Sihirbazı (Deprem Düzeyi → Zemin → Harita Ss/S1 → BKS/I → DTS → HN/BYS → Taşıyıcı Sistem R/D → Diyafram) açılır.",
        },
        {
          id: "launchWizardMode",
          label: "Sihirbaz Modu",
          kind: "select",
          options: [{ value: "full", label: "Tam 15 Adımlı TBDY 2018 Sihirbazı" }],
        },
      ],
    },
  ],
};

const SPECTRUM_WIZARD_4_LAUNCHER_CHILD_SPEC: DialogSpec = {
  id: "spectrum-wizard-4-launcher",
  title: "Tasarım Spektrumu Sihirbazı (4 Adım)",
  subtitle: "TbdyWizardModal(mode='spectrum') başlatıcısı — AFAD / Çevrimdışı Ss, S1, Fs, F1",
  defaultSize: "sm",
  tabs: [
    {
      id: "launcher",
      label: "Spektrum Başlatıcı",
      fields: [
        {
          id: "spectrumLaunchInfo",
          label: "4 Adımlı Tasarım Spektrumu",
          kind: "infoBanner",
          tone: "accent",
          message:
            "Onaylandığında 4 adımlı Tasarım Spektrumu Sihirbazı (Deprem Düzeyi → Zemin Sınıfı → Harita Ss/S1 → SDS/SD1 Sonuç) açılır.",
        },
        {
          id: "launchSpectrumMode",
          label: "Spektrum Modu",
          kind: "select",
          options: [{ value: "spectrum", label: "4 Adımlı Tasarım Spektrumu Sihirbazı" }],
        },
      ],
    },
  ],
};

export const ANALYSIS_SETTINGS_11_DIALOG_SPEC: DialogSpec = {
  id: "analysis-settings-11",
  title: "Analiz Ayarları",
  subtitle: "11 Sekmeli TBDY 2018 / Temel-Zemin / Yük-Güvenlik Ayarları (01-analiz-ve-deprem-ayarlari-11-sekme.json)",
  defaultSize: "xl",
  supportsFavorites: false,
  childDialogs: {
    "tbdy-wizard-15-launcher": TBDY_WIZARD_15_LAUNCHER_CHILD_SPEC,
    "spectrum-wizard-4-launcher": SPECTRUM_WIZARD_4_LAUNCHER_CHILD_SPEC,
  },
  tabs: [
    {
      id: "general",
      label: "Genel Ayarlar",
      fields: [
        {
          id: "analysisMethod",
          label: "Deprem Hesap Yöntemi",
          kind: "radio",
          controlId: 3676,
          orientation: "vertical",
          options: [
            { value: "modalSpectrum482", label: "Modal Analiz — Deprem spektrumu ile Mod Birleştirme Yöntemi (4.8.2)" },
            { value: "timeHistory483", label: "Zaman tanım alanında Mod Toplama Yöntemi (4.8.3)" },
          ],
        },
        {
          id: "eccentricityMethod",
          label: "Dışmerkezlik Yöntemi",
          kind: "radio",
          controlId: 3869,
          options: [
            { value: "static", label: "Statik dışmerkezlik yöntemi" },
            { value: "dynamic", label: "Dinamik dışmerkezlik yöntemi" },
          ],
        },
        {
          id: "diaphragmMode",
          label: "Diyafram Modeli",
          kind: "radio",
          controlId: 1947,
          orientation: "vertical",
          options: [
            { value: "semiRigid", label: "Yarı rijit diyafram (Döşeme birlikte analiz modeli)" },
            { value: "rigid", label: "Tam rijit diyafram (Matematiksel rijit diyafram modeli)" },
          ],
        },
        {
          id: "slabSeismicDesign",
          label: "Döşeme tasarımında deprem etkilerini dikkate al",
          kind: "checkbox",
          controlId: 1689,
          visibleWhen: (v) => v.diaphragmMode === "semiRigid",
        },
        {
          id: "includeInPlaneDeformation",
          label: "Döşeme donatı hesabında düzlem içi kuvvetleri dikkate al",
          kind: "checkbox",
          controlId: 1690,
          visibleWhen: (v) => v.diaphragmMode === "semiRigid",
        },
        {
          id: "jointRigidityModel",
          label: "Kolon-Kiriş Birleşim Bölgesi Modeli",
          kind: "radio",
          controlId: 3870,
          options: [
            { value: "partialRigid", label: "Kısmi rijit kolon-kiriş birleşim bölgesi (gerçekçi model)" },
            { value: "fullyRigid", label: "Sonsuz rijit kolon-kiriş birleşim bölgesi" },
          ],
        },
        {
          id: "pDeltaEnabled",
          label: "İkinci Mertebe (P-Δ) Etkilerini Dikkate Al",
          kind: "checkbox",
        },
        {
          id: "crackedSectionStiffness",
          label: "TBDY 2018 Tablo 4.2 Etkin Kesit Rijitliği Çarpanlarını Kullan",
          kind: "checkbox",
        },
      ],
    },
    {
      id: "tbdy-2018",
      label: "TBDY 2018 Seçenekleri",
      fields: [
        {
          id: "layer3SeismicSourceBanner",
          label: "Katman-3 Deprem Kökeni",
          kind: "infoBanner",
          tone: "warning",
          message: "Katman-3 deprem parametreleri bina/saha özgüdür; büro profilinden kopyalanmaz.",
          dynamicMessage: (v) =>
            `Ss/S1 kaynağı: ${String(v.tbdySourceBadge ?? "source=document")} · R/D kaynağı: ${String(v.rdSourceBadge ?? "source=document")} · Katman-3 saha parametreleri profil kopyalamasına kapalıdır.`,
        },
        {
          id: "launchTbdyWizard15",
          label: "TBDY 2018 Analiz Ayarları Sihirbazı (15 Adım)",
          kind: "childDialogTrigger",
          controlId: 10961,
          buttonLabel: "TBDY 2018 Sihirbazı (15 Adım) Başlat...",
          childDialogId: "tbdy-wizard-15-launcher",
          fullWidth: true,
        },
        {
          id: "bks",
          label: "Bina Kullanım Sınıfı / Bina Önem Katsayısı (BKS / I)",
          kind: "select",
          controlId: 10039,
          options: BKS_OPTIONS,
          fullWidth: true,
        },
        {
          id: "ddLevel",
          label: "Deprem Yer Hareketi Düzeyi",
          kind: "radio",
          controlId: 10086,
          options: DD_LEVEL_OPTIONS,
        },
        {
          id: "accidentalEccentricityRatio",
          label: "Ek dışmerkezlik oranı",
          kind: "number",
          controlId: 8009,
          min: 0,
          max: 0.2,
          step: 0.01,
        },
        {
          id: "rCoefficientX",
          label: "Taşıyıcı sistem davranış katsayısı (R) X",
          kind: "number",
          controlId: 10040,
          min: 1,
          max: 10,
          step: 0.5,
        },
        {
          id: "rCoefficientY",
          label: "Taşıyıcı sistem davranış katsayısı (R) Y",
          kind: "number",
          controlId: 20040,
          min: 1,
          max: 10,
          step: 0.5,
        },
        {
          id: "dCoefficientX",
          label: "Dayanım fazlalığı katsayısı (D) X",
          kind: "number",
          controlId: 10042,
          min: 1,
          max: 4,
          step: 0.5,
        },
        {
          id: "dCoefficientY",
          label: "Dayanım fazlalığı katsayısı (D) Y",
          kind: "number",
          controlId: 10043,
          min: 1,
          max: 4,
          step: 0.5,
        },
        {
          id: "dts",
          label: "Deprem Tasarım Sınıfı (DTS)",
          kind: "text",
          readonly: true,
        },
        {
          id: "bys",
          label: "Bina Yükseklik Sınıfı (BYS)",
          kind: "number",
          readonly: true,
        },
        {
          id: "basementLoadMethod",
          label: "Bodrumlu Binalarda Hesap Yöntemi",
          kind: "radio",
          controlId: 4396,
          orientation: "vertical",
          options: [
            { value: "singleStage4362", label: "Tek yükleme durumlu hesap yöntemi (4.3.6.2)" },
            { value: "twoStage485", label: "İki yükleme durumlu hesap yöntemi (4.8.5.1–4.8.5.3)" },
          ],
        },
        {
          id: "infillConnection4913",
          label: "Dolgu Duvarı / Göreli Kat Ötelemesi Koşulu",
          kind: "radio",
          controlId: 10598,
          orientation: "vertical",
          options: [
            { value: "rigid4913a", label: "Esnek derz yok, tamamen bitişik (4.9.1.3.a)" },
            { value: "flexible4913b", label: "Esnek derzli veya çerçeveden bağımsız (4.9.1.3.b)" },
          ],
        },
      ],
    },
    {
      id: "design-spectrum",
      label: "Tasarım Spektrumu - TBDY 2018",
      fields: [
        {
          id: "layer3SpectrumSourceBanner",
          label: "Katman-3 Spektrum Kaynağı",
          kind: "infoBanner",
          tone: "info",
          message: "AFAD / TBDY 2018 tasarım spektrumu değerleri.",
          dynamicMessage: (v) =>
            `Spektrum kaynağı: ${String(v.spectrumSourceBadge ?? "source=document")} · Zemin sınıfı kaynağı: ${String(v.soilClassSourceBadge ?? "source=document")}`,
        },
        {
          id: "launchSpectrumWizard4",
          label: "Tasarım Spektrumu Sihirbazı (4 Adım)",
          kind: "childDialogTrigger",
          controlId: 10961,
          buttonLabel: "Haritadan Parametreleri Al — Tasarım Spektrumu (4 Adım)...",
          childDialogId: "spectrum-wizard-4-launcher",
          fullWidth: true,
        },
        {
          id: "spectrumId",
          label: "Fonksiyon adı",
          kind: "text",
          controlId: 2346,
          placeholder: "RSF1",
        },
        {
          id: "soilClass",
          label: "Yerel Zemin Sınıfı",
          kind: "select",
          controlId: 10160,
          options: SOIL_CLASS_OPTIONS,
        },
        {
          id: "ss",
          label: "Ss (Kısa Periyot Harita Spektral İvme Katsayısı)",
          kind: "number",
          controlId: 2348,
          min: 0,
          max: 5,
          step: 0.001,
        },
        {
          id: "s1",
          label: "S1 (1.0 sn Periyot Harita Spektral İvme Katsayısı)",
          kind: "number",
          controlId: 2349,
          min: 0,
          max: 3,
          step: 0.001,
        },
        {
          id: "sds",
          label: "SDS (Kısa Periyot Tasarım Spektral İvme Katsayısı)",
          kind: "number",
          min: 0,
          max: 6,
          step: 0.001,
        },
        {
          id: "sd1",
          label: "SD1 (1.0 sn Tasarım Spektral İvme Katsayısı)",
          kind: "number",
          min: 0,
          max: 4,
          step: 0.001,
        },
        {
          id: "latitude",
          label: "Enlem (°)",
          kind: "number",
          min: 35,
          max: 43,
          step: 0.0001,
        },
        {
          id: "longitude",
          label: "Boylam (°)",
          kind: "number",
          min: 25,
          max: 46,
          step: 0.0001,
        },
      ],
    },
    {
      id: "staged-construction",
      label: "Aşamalı İnşaat Hesabı",
      fields: [
        {
          id: "storiesPerStage",
          label: "Her aşamadaki kat sayısı",
          kind: "number",
          controlId: 2985,
          min: 1,
          max: 20,
          step: 1,
        },
        {
          id: "storyConstructionDays",
          label: "Kat inşaat süresi",
          kind: "number",
          controlId: 1742,
          min: 1,
          max: 365,
          unitSuffix: "gün",
        },
        {
          id: "creepEffects",
          label: "Sünme etkileri",
          kind: "checkbox",
          controlId: 1686,
        },
        {
          id: "shrinkageEffects",
          label: "Rötre etkileri",
          kind: "checkbox",
          controlId: 1687,
        },
        {
          id: "relativeHumidityPct",
          label: "Bağıl nem (RH)",
          kind: "number",
          controlId: 1743,
          min: 10,
          max: 100,
          unitSuffix: "%",
        },
        {
          id: "applyLiveLoadLastStage",
          label: "Son aşamada hareketli yükleri uygula",
          kind: "checkbox",
          controlId: 1684,
        },
      ],
    },
    {
      id: "thermal-loads",
      label: "Sıcaklık Yükleri",
      fields: [
        {
          id: "globalDeltaT1",
          label: "Sıcaklık farkı (T1)",
          kind: "number",
          controlId: 2977,
          unitSuffix: "°C",
        },
        {
          id: "globalDeltaT2",
          label: "Sıcaklık farkı (T2)",
          kind: "number",
          controlId: 2980,
          unitSuffix: "°C",
        },
        {
          id: "beamThermalStiffnessFactor",
          label: "Kirişler rijitlik çarpanı",
          kind: "number",
          controlId: 2987,
          min: 0.1,
          max: 1,
          step: 0.05,
        },
        {
          id: "columnThermalStiffnessFactor",
          label: "Kolonlar rijitlik çarpanı",
          kind: "number",
          controlId: 1742,
          min: 0.1,
          max: 1,
          step: 0.05,
        },
      ],
    },
    {
      id: "wind-load",
      label: "Rüzgar Yükü",
      fields: [
        {
          id: "windCode",
          label: "Rüzgar Yükü Yönetmeliği",
          kind: "radio",
          options: [
            { value: "TS498", label: "Kaplamalara etkiyen rüzgar yüklerini hesapla (TS 498)" },
            { value: "EN1991", label: "(TS) EN 1991-1-4'e göre rüzgar yüklerini hesapla" },
          ],
        },
        {
          id: "windTerrainCategory",
          label: "Arazi kategorisi",
          kind: "select",
          controlId: 4137,
          options: [
            { value: "0", label: "0 — Deniz / kıyı bölgesi" },
            { value: "I", label: "I — Göller / düz açık alan" },
            { value: "II", label: "II — Alçak bitki örtüsü" },
            { value: "III", label: "III — Banliyö / endüstri" },
            { value: "IV", label: "IV — Yoğun kentsel doku" },
          ],
        },
        {
          id: "windBaseVelocityMs",
          label: "Esas rüzgar hızı (vb)",
          kind: "number",
          controlId: 10245,
          min: 10,
          max: 60,
          unitSuffix: "m/s",
        },
        {
          id: "windAirDensity",
          label: "Hava yoğunluğu (ρ)",
          kind: "number",
          controlId: 10243,
          min: 0.8,
          max: 1.5,
          step: 0.05,
          unitSuffix: "kg/m³",
        },
      ],
    },
    {
      id: "foundation-soil",
      label: "Temel - Zemin",
      fields: [
        {
          id: "layer3SoilSourceBanner",
          label: "Katman-3 Temel/Zemin Kökeni",
          kind: "infoBanner",
          tone: "warning",
          message: "Zemin etüdü (qt, ko) verileri Katman-3 saha özgüdür; profil kopyalamasına kapalıdır.",
          dynamicMessage: (v) =>
            `qt kaynağı: ${String(v.qtSourceBadge ?? "source=document")} · ko kaynağı: ${String(v.koSourceBadge ?? "source=document")}`,
        },
        {
          id: "qtKnM2",
          label: "Temel taşıma gücü tasarım dayanımı (qt)",
          kind: "quantity",
          controlId: 10681,
          dimension: "pressure",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => u.inputWork.pressure,
          decimals: 2,
          minSI: 10,
        },
        {
          id: "koKnM3",
          label: "Yatak katsayısı (ko)",
          kind: "number",
          controlId: 10250,
          min: 100,
          unitSuffix: "kN/m³",
        },
        {
          id: "soilBehavior",
          label: "Zemin tipi",
          kind: "select",
          controlId: 1744,
          options: [
            { value: "cohesionless", label: "Kohezyonsuz" },
            { value: "cohesive", label: "Kohezyonlu" },
          ],
        },
        {
          id: "bearingCriterion",
          label: "Taşıma Gücü Gerilme Kontrolü",
          kind: "select",
          controlId: 10725,
          options: [
            { value: "maximum", label: "Maksimum gerilmeye göre kontrol" },
            { value: "average", label: "Ortalama gerilmeye göre kontrol" },
          ],
        },
        {
          id: "dryUnitWeightKnM3",
          label: "Kuru toprak birim ağırlığı",
          kind: "number",
          controlId: 10141,
          min: 10,
          max: 25,
          step: 0.1,
          unitSuffix: "kN/m³",
        },
        {
          id: "saturatedUnitWeightKnM3",
          label: "Suya doygun toprak birim ağırlığı",
          kind: "number",
          controlId: 10450,
          min: 12,
          max: 28,
          step: 0.1,
          unitSuffix: "kN/m³",
        },
        {
          id: "soilIncludeEarthquake",
          label: "Temel / radye taşıma gücü kontrolünde deprem yüklemelerini kullan",
          kind: "checkbox",
          controlId: 10710,
        },
        {
          id: "checkNegativeContact",
          label: "Temellerde negatif taşıma gücü (zemin çekmesi) kontrolü yap",
          kind: "checkbox",
          controlId: 10720,
        },
        {
          id: "soilStructureInteraction",
          label: "Üst yapı etkileşimli çözüm",
          kind: "checkbox",
          controlId: 10722,
        },
      ],
    },
    {
      id: "load-safety",
      label: "Yük - Güvenlik",
      fields: [
        {
          id: "ts498LiveLoadReduction",
          label: "TS 498 hareketli yük azaltma maddesini uygula",
          kind: "checkbox",
        },
        {
          id: "useTbdy1611EarthCombinations",
          label: "TBDY 2018 16.11 toprak basıncı kombinasyonlarını kullan",
          kind: "checkbox",
        },
        {
          id: "wallUnitWeightForAkTfM3",
          label: "Ak hesabı için duvar birim ağırlığı",
          kind: "number",
          controlId: 10142,
          min: 0.5,
          max: 2.5,
          step: 0.1,
          unitSuffix: "tf/m³",
        },
        {
          id: "dynamicEarthPressureMode",
          label: "Dinamik Toprak Basıncı (Hd) Seçeneği",
          kind: "radio",
          controlId: 1949,
          options: [
            { value: "deltaP", label: "Hd = Δp (TBDY 2018)" },
            { value: "pPlusDeltaP", label: "Hd = p + Δp" },
          ],
        },
        {
          id: "stiffnessIrregularityLimit",
          label: "Rijitlik Düzensizliği Katsayısı Sınırı",
          kind: "radio",
          controlId: 1948,
          options: [
            { value: "tbdy2018_2", label: "ηki > 2.0 (TBDY 2018)" },
            { value: "ismep_15", label: "ηki > 1.5 (ISMEP 2008)" },
          ],
        },
      ],
    },
    {
      id: "steel-out-of-scope",
      label: "Çelik Tasarım Seçenekleri",
      badge: "Kapsam Dışı",
      fields: [
        {
          id: "steelScopeBanner",
          label: "Kapsam Dışı Modül (Betonarme V2)",
          kind: "infoBanner",
          tone: "warning",
          message:
            "Çelik tasarım seçenekleri bu betonarme sürümünde kapsam dışıdır (scopeBadge: out_of_scope). Değerler salt-okunur korunur.",
        },
        {
          id: "steelBoltMethod",
          label: "Bulon Grubu Hesap Yöntemi",
          kind: "select",
          controlId: 3873,
          readonly: true,
          options: [
            { value: "elastic", label: "Elastik" },
            { value: "icr", label: "Anlık dönme merkezi" },
          ],
        },
      ],
    },
    {
      id: "retrofit-out-of-scope",
      label: "Güçlendirme",
      badge: "Kapsam Dışı",
      fields: [
        {
          id: "retrofitScopeBanner",
          label: "Kapsam Dışı Modül (Betonarme V2)",
          kind: "infoBanner",
          tone: "warning",
          message:
            "Doğrusal/doğrusal olmayan güçlendirme ve performans analizi bu sürümde kapsam dışıdır (scopeBadge: out_of_scope).",
        },
        {
          id: "retrofitKnowledgeLevel",
          label: "Bilgi Düzeyi",
          kind: "radio",
          controlId: 55101,
          readonly: true,
          options: [
            { value: "limited", label: "Sınırlı (0.75)" },
            { value: "comprehensive", label: "Kapsamlı (1.00)" },
          ],
        },
      ],
    },
    {
      id: "other",
      label: "Diğer",
      fields: [
        {
          id: "modalMethod",
          label: "Modal Analiz Çözücüsü (Ritz / Eigen)",
          kind: "select",
          options: [
            { value: "ritz", label: "Ritz Vektörleri (Önerilen)" },
            { value: "eigen", label: "Özdeğer (Eigen) Vektörleri" },
          ],
        },
        {
          id: "modalModeCount",
          label: "Hedef Mod Sayısı",
          kind: "number",
          min: 6,
          max: 120,
          step: 1,
        },
        {
          id: "slabMeshSizeM",
          label: "Döşeme Sonlu Eleman Genişliği",
          kind: "quantity",
          dimension: "length",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => u.inputWork.section,
          decimals: 1,
          minSI: 0.1,
          maxSI: 2.0,
        },
        {
          id: "wallMeshSizeM",
          label: "Perde Sonlu Eleman Genişliği",
          kind: "quantity",
          dimension: "length",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => u.inputWork.section,
          decimals: 1,
          minSI: 0.1,
          maxSI: 2.0,
        },
        {
          id: "raftMeshSizeM",
          label: "Radye Sonlu Eleman Genişliği",
          kind: "quantity",
          dimension: "length",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => u.inputWork.section,
          decimals: 1,
          minSI: 0.1,
          maxSI: 2.5,
        },
        {
          id: "reportComplianceCheck",
          label: "Rapor alırken projede uygunluk kontrolü yap",
          kind: "checkbox",
          controlId: 10780,
        },
        {
          id: "namingPattern",
          label: "Eleman İndis Biçimi (S=Kat, E=Eleman)",
          kind: "text",
          controlId: 1477,
          placeholder: "ES01",
        },
      ],
    },
  ],
};

export function analysisSettingsToDialogRecord(settings: AnalysisSettingsV2): DialogRecordValues {
  const { tabs } = settings;
  return {
    analysisMethod: "modalSpectrum482",
    eccentricityMethod: "static",
    diaphragmMode: tabs.diaphragm.mode.value ?? "semiRigid",
    slabSeismicDesign: true,
    includeInPlaneDeformation: tabs.diaphragm.includeInPlaneDeformation.value ?? true,
    jointRigidityModel: "partialRigid",
    pDeltaEnabled: tabs.general.pDeltaEnabled.value ?? false,
    crackedSectionStiffness: tabs.general.crackedSectionStiffness.value ?? true,

    tbdySourceBadge: formatLayer3SourceBadge(tabs.tbdySeismic.ss),
    rdSourceBadge: formatLayer3SourceBadge(tabs.tbdySeismic.rCoefficientX),
    bks: String(tabs.tbdySeismic.bks.value ?? 3),
    ddLevel: "DD-2",
    accidentalEccentricityRatio: tabs.loadSafety.accidentalEccentricityRatio.value ?? 0.05,
    rCoefficientX: tabs.tbdySeismic.rCoefficientX.value ?? 7,
    rCoefficientY: tabs.tbdySeismic.rCoefficientY.value ?? 7,
    dCoefficientX: tabs.tbdySeismic.dCoefficientX.value ?? 2.5,
    dCoefficientY: tabs.tbdySeismic.dCoefficientY.value ?? 2.5,
    dts: tabs.tbdySeismic.dts.value ?? "—",
    bys: tabs.tbdySeismic.bys.value ?? 0,
    basementLoadMethod: "singleStage4362",
    infillConnection4913: "rigid4913a",

    spectrumSourceBadge: formatLayer3SourceBadge(tabs.tbdySeismic.sds),
    soilClassSourceBadge: formatLayer3SourceBadge(tabs.tbdySeismic.soilClass),
    spectrumId: tabs.tbdySeismic.spectrumId.value ?? "RSF1",
    soilClass: tabs.tbdySeismic.soilClass.value ?? "ZC",
    ss: tabs.tbdySeismic.ss.value ?? 0,
    s1: tabs.tbdySeismic.s1.value ?? 0,
    sds: tabs.tbdySeismic.sds.value ?? 0,
    sd1: tabs.tbdySeismic.sd1.value ?? 0,
    latitude: tabs.tbdySeismic.latitude.value ?? 39.6602,
    longitude: tabs.tbdySeismic.longitude.value ?? 35.8842,

    storiesPerStage: 1,
    storyConstructionDays: 10,
    creepEffects: true,
    shrinkageEffects: true,
    relativeHumidityPct: 65,
    applyLiveLoadLastStage: true,

    globalDeltaT1: 0,
    globalDeltaT2: 0,
    beamThermalStiffnessFactor: 0.5,
    columnThermalStiffnessFactor: 0.3333,

    windCode: "TS498",
    windTerrainCategory: "II",
    windBaseVelocityMs: 25,
    windAirDensity: 1.25,

    qtSourceBadge: formatLayer3SourceBadge(tabs.foundationSoil.qtKnM2),
    koSourceBadge: formatLayer3SourceBadge(tabs.foundationSoil.koKnM3),
    qtKnM2: tabs.foundationSoil.qtKnM2.value ?? 250,
    koKnM3: tabs.foundationSoil.koKnM3.value ?? 30000,
    soilBehavior: tabs.foundationSoil.soilBehavior.value ?? "cohesionless",
    bearingCriterion: tabs.foundationSoil.bearingCriterion.value ?? "maximum",
    dryUnitWeightKnM3: tabs.foundationSoil.dryUnitWeightKnM3.value ?? 18,
    saturatedUnitWeightKnM3: tabs.foundationSoil.saturatedUnitWeightKnM3.value ?? 20,
    soilIncludeEarthquake: tabs.foundationSoil.includeEarthquake.value ?? true,
    checkNegativeContact: tabs.foundationSoil.checkNegativeContact.value ?? true,
    soilStructureInteraction: tabs.foundationSoil.soilStructureInteraction.value ?? true,

    ts498LiveLoadReduction: tabs.loadSafety.ts498LiveLoadReduction.value ?? true,
    useTbdy1611EarthCombinations: tabs.loadSafety.useTbdy1611EarthCombinations.value ?? true,
    wallUnitWeightForAkTfM3: 1.3,
    dynamicEarthPressureMode: "deltaP",
    stiffnessIrregularityLimit: "tbdy2018_2",

    steelBoltMethod: "elastic",
    retrofitKnowledgeLevel: "limited",

    modalMethod: tabs.modalRitz.method.value ?? "ritz",
    modalModeCount: tabs.modalRitz.modeCount.value ?? 18,
    slabMeshSizeM: tabs.finiteElementMesh.slabMeshSizeM.value ?? 0.4,
    wallMeshSizeM: tabs.finiteElementMesh.wallMeshSizeM.value ?? 0.4,
    raftMeshSizeM: tabs.finiteElementMesh.raftMeshSizeM.value ?? 0.5,
    reportComplianceCheck: true,
    namingPattern: "ES01",
  };
}

export function commitAnalysisSettingsDialogToCommandBus(
  bus: CommandBus,
  current: AnalysisSettingsV2,
  session: DialogSessionState,
): void {
  const compiled = compileDialogCommitPatch(session);
  if (!compiled.valid) {
    const firstErr = Object.values(compiled.errors)[0] ?? "Analiz ayarları doğrulama hatası.";
    throw new Error(firstErr);
  }

  const p = compiled.patch;
  if (Object.keys(p).length === 0) {
    return;
  }

  const nextTabs = structuredClone(current.tabs);
  const src = "user" as const;

  if (p.diaphragmMode === "semiRigid" || p.diaphragmMode === "rigid") {
    nextTabs.diaphragm.mode = knownFact(p.diaphragmMode, src, "accepted");
    nextTabs.general.solverMode = knownFact(
      p.diaphragmMode === "semiRigid" ? "semiRigid3D" : "rigid3D",
      src,
      "accepted",
    );
  }
  if (typeof p.includeInPlaneDeformation === "boolean") {
    nextTabs.diaphragm.includeInPlaneDeformation = knownFact(
      p.includeInPlaneDeformation,
      src,
      "accepted",
    );
  }
  if (typeof p.pDeltaEnabled === "boolean") {
    nextTabs.general.pDeltaEnabled = knownFact(p.pDeltaEnabled, src, "accepted");
  }
  if (typeof p.crackedSectionStiffness === "boolean") {
    nextTabs.general.crackedSectionStiffness = knownFact(
      p.crackedSectionStiffness,
      src,
      "accepted",
    );
  }
  if (p.bks === "1" || p.bks === "2" || p.bks === "3") {
    const bksNum = Number(p.bks) as 1 | 2 | 3;
    nextTabs.tbdySeismic.bks = knownFact(bksNum, src, "accepted");
    nextTabs.tbdySeismic.importanceI = knownFact(
      bksNum === 1 ? 1.5 : bksNum === 2 ? 1.2 : 1.0,
      src,
      "accepted",
    );
  }
  if (typeof p.rCoefficientX === "number") {
    nextTabs.tbdySeismic.rCoefficientX = knownFact(p.rCoefficientX, src, "accepted");
  }
  if (typeof p.rCoefficientY === "number") {
    nextTabs.tbdySeismic.rCoefficientY = knownFact(p.rCoefficientY, src, "accepted");
  }
  if (typeof p.dCoefficientX === "number") {
    nextTabs.tbdySeismic.dCoefficientX = knownFact(p.dCoefficientX, src, "accepted");
  }
  if (typeof p.dCoefficientY === "number") {
    nextTabs.tbdySeismic.dCoefficientY = knownFact(p.dCoefficientY, src, "accepted");
  }
  if (typeof p.ss === "number") {
    nextTabs.tbdySeismic.ss = knownFact(p.ss, src, "accepted");
  }
  if (typeof p.s1 === "number") {
    nextTabs.tbdySeismic.s1 = knownFact(p.s1, src, "accepted");
  }
  if (typeof p.sds === "number") {
    nextTabs.tbdySeismic.sds = knownFact(p.sds, src, "accepted");
  }
  if (typeof p.sd1 === "number") {
    nextTabs.tbdySeismic.sd1 = knownFact(p.sd1, src, "accepted");
  }
  if (
    p.soilClass === "ZA" ||
    p.soilClass === "ZB" ||
    p.soilClass === "ZC" ||
    p.soilClass === "ZD" ||
    p.soilClass === "ZE" ||
    p.soilClass === "ZF"
  ) {
    nextTabs.tbdySeismic.soilClass = knownFact(p.soilClass, src, "accepted");
    nextTabs.foundationSoil.soilClass = knownFact(p.soilClass, src, "accepted");
  }
  if (typeof p.qtKnM2 === "number") {
    nextTabs.foundationSoil.qtKnM2 = knownFact(p.qtKnM2, src, "accepted");
  }
  if (typeof p.koKnM3 === "number") {
    nextTabs.foundationSoil.koKnM3 = knownFact(p.koKnM3, src, "accepted");
  }
  if (p.soilBehavior === "cohesive" || p.soilBehavior === "cohesionless") {
    nextTabs.foundationSoil.soilBehavior = knownFact(p.soilBehavior, src, "accepted");
  }
  if (p.bearingCriterion === "average" || p.bearingCriterion === "maximum") {
    nextTabs.foundationSoil.bearingCriterion = knownFact(p.bearingCriterion, src, "accepted");
  }
  if (typeof p.soilIncludeEarthquake === "boolean") {
    nextTabs.foundationSoil.includeEarthquake = knownFact(p.soilIncludeEarthquake, src, "accepted");
  }
  if (typeof p.checkNegativeContact === "boolean") {
    nextTabs.foundationSoil.checkNegativeContact = knownFact(p.checkNegativeContact, src, "accepted");
  }
  if (typeof p.soilStructureInteraction === "boolean") {
    nextTabs.foundationSoil.soilStructureInteraction = knownFact(
      p.soilStructureInteraction,
      src,
      "accepted",
    );
  }
  if (typeof p.accidentalEccentricityRatio === "number") {
    nextTabs.loadSafety.accidentalEccentricityRatio = knownFact(
      p.accidentalEccentricityRatio,
      src,
      "accepted",
    );
  }
  if (typeof p.ts498LiveLoadReduction === "boolean") {
    nextTabs.loadSafety.ts498LiveLoadReduction = knownFact(p.ts498LiveLoadReduction, src, "accepted");
  }
  if (typeof p.useTbdy1611EarthCombinations === "boolean") {
    nextTabs.loadSafety.useTbdy1611EarthCombinations = knownFact(
      p.useTbdy1611EarthCombinations,
      src,
      "accepted",
    );
  }
  if (p.modalMethod === "ritz" || p.modalMethod === "eigen") {
    nextTabs.modalRitz.method = knownFact(p.modalMethod, src, "accepted");
  }
  if (typeof p.modalModeCount === "number") {
    nextTabs.modalRitz.modeCount = knownFact(p.modalModeCount, src, "accepted");
  }
  if (typeof p.slabMeshSizeM === "number") {
    nextTabs.finiteElementMesh.slabMeshSizeM = knownFact(p.slabMeshSizeM, src, "accepted");
  }
  if (typeof p.wallMeshSizeM === "number") {
    nextTabs.finiteElementMesh.wallMeshSizeM = knownFact(p.wallMeshSizeM, src, "accepted");
  }
  if (typeof p.raftMeshSizeM === "number") {
    nextTabs.finiteElementMesh.raftMeshSizeM = knownFact(p.raftMeshSizeM, src, "accepted");
  }

  const cmd = { type: "UpdateAnalysisSettings" as const, patch: nextTabs };
  if (bus.hasActiveDialogTransaction()) {
    bus.stageDialogCommand(cmd);
  } else {
    bus.applyCommand(cmd);
  }
}
