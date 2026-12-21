import {
  knownFact,
  type CommandBus,
  type StairEntityV2,
} from "../../../../lib/hsyncad/document-v2";
import {
  DEFAULT_STAIR_DEAD_FINISH_KN_M2,
  DEFAULT_STAIR_LIVE_LOAD_KN_M2,
  DEFAULT_STAIR_MAIN_BAR_DIA_MM,
  DEFAULT_STAIR_THICKNESS_M,
  MAX_STAIR_CALC_AXES,
  STAIR_STM_CATALOG_39,
} from "../../../../lib/hsyncad/modeling/foundations-and-stairs";
import {
  compileDialogCommitPatch,
  type DialogRecordValues,
  type DialogSelectOption,
  type DialogSessionState,
  type DialogSpec,
} from "../dialog-spec";

/**
 * Merdiven Ayarları — 7 Sekmeli Gerçek Görsel Atlas Şeması
 * Referanslar:
 *  - `03-merdiven-on-ayarlari-7-sekme.json`
 *  - `04-merdiven-edit-yerlestirilmis-9-sekme.json` (`2323` Akıllı Bağlantı, `1705`, `1704`, `1703`, `2322`)
 *  - `02-merdiven-hesap-aksi-degistir.json` (`2298` Sadece kendi alanı için)
 *
 * Özellikler:
 *  - 39 `.stm` şablon kataloğu (`STAIR_STM_CATALOG_39`) + Özel Rota merdiven modu
 *  - `15 cm` plak kalınlığı, `Ø14` ana donatı, `2323=false` (ADR-059/060)
 *  - 6 hesap aksı üst sınırı + alt-diyalog `2298` "Sadece kendi alanı için"
 */

export const STAIR_STM_CATALOG_OPTIONS: readonly DialogSelectOption[] = STAIR_STM_CATALOG_39.map(
  (entry) => ({
    value: entry.fileName,
    label: entry.labelTr,
    hint: entry.categoryLabelTr,
  }),
);

export const STAIR_REBAR_DIAMETER_OPTIONS: readonly DialogSelectOption[] = [
  { value: "10", label: "Ø10" },
  { value: "12", label: "Ø12" },
  { value: "14", label: "Ø14 (ADR-059/060 büro standardı)" },
  { value: "16", label: "Ø16" },
];

export const STAIR_CALC_AXIS_CHILD_SPEC: DialogSpec = {
  id: "stair-calc-axis-params",
  title: "Merdiven Betonarme Hesap Aksı Parametreleri",
  subtitle: "02-merdiven-hesap-aksi-degistir.json · Aks Tipi & cid=2298",
  defaultSize: "sm",
  tabs: [
    {
      id: "aks-tipi",
      label: "Aks Tipi",
      fields: [
        {
          id: "createSection",
          label: "Kesit oluştur",
          kind: "checkbox",
          controlId: 65535,
        },
        {
          id: "onlyOwnArea2298",
          label: "Sadece kendi alanı için",
          kind: "checkbox",
          controlId: 2298,
          description: "Hesap aksının yalnızca kendi merdiven kolu/sahanlığı boyunca kesit almasını sağlar",
          visibleWhen: (v) => v.createSection === true,
        },
      ],
    },
  ],
};

const STAIR_ADD_COMPONENT_CHILD_SPEC: DialogSpec = {
  id: "add-structural-component",
  title: "Yapı Bileşeni Ekle",
  subtitle: "Merdiven basamak kaplaması veya korkuluk bileşeni",
  defaultSize: "sm",
  tabs: [
    {
      id: "main",
      label: "Bileşen",
      fields: [
        { id: "componentName", label: "Bileşen Adı", kind: "text", placeholder: "Örn. Mermer Basamak Kaplaması" },
        {
          id: "componentType",
          label: "Tip",
          kind: "select",
          options: [
            { value: "Kaplama", label: "Basamak / Rıht Kaplaması" },
            { value: "Korkuluk", label: "Alüminyum / Cam Korkuluk" },
          ],
        },
        { id: "proportional", label: "Orantılı metraj", kind: "checkbox" },
        { id: "qualifier", label: "Niteleyici", kind: "text" },
      ],
    },
  ],
};

export const STAIR_DIALOG_SPEC: DialogSpec = {
  id: "stair-settings",
  title: "Merdiven Ayarları",
  subtitle: "7 sekme · 39 .stm kataloğu + Rota · 15 cm plak, Ø14, 2323 & 6 hesap aksı (2298)",
  defaultSize: "xl",
  supportsFavorites: true,
  childDialogs: {
    "stair-calc-axis-params": STAIR_CALC_AXIS_CHILD_SPEC,
    "add-structural-component": STAIR_ADD_COMPONENT_CHILD_SPEC,
  },
  tabs: [
    // 1. Merdiven Tipleri (39 .stm kataloğu + Rota)
    {
      id: "merdiven-tipleri",
      label: "Merdiven Tipleri",
      fields: [
        {
          id: "creationMode",
          label: "Oluşturma yöntemi",
          kind: "radio",
          orientation: "horizontal",
          fullWidth: true,
          options: [
            { value: "stmTemplate", label: "Hazır .stm Kütüphanesi (39 Şablon)" },
            { value: "route", label: "Rota ile Özel Merdiven" },
          ],
        },
        {
          id: "stmTemplateName",
          label: "Merdiven şablonu (.stm)",
          kind: "select",
          controlId: 10000,
          fullWidth: true,
          options: STAIR_STM_CATALOG_OPTIONS,
          visibleWhen: (v) => v.creationMode === "stmTemplate",
        },
        {
          id: "routeModeBanner",
          label: "Rota Modu",
          kind: "infoBanner",
          tone: "info",
          fullWidth: true,
          message:
            "Rota modunda merdiven kol ve sahanlık konturları doğrudan 2B plan poligonundan üretilir; en çok 6 hesap aksı tanımlanabilir.",
          visibleWhen: (v) => v.creationMode === "route",
        },
        {
          id: "reverseExitDirection",
          label: "Çıkış yönünü çevir",
          kind: "checkbox",
          controlId: 1473,
        },
        {
          id: "templateDescription",
          label: "Tanımlama",
          kind: "text",
          controlId: 10010,
          readonly: true,
          fullWidth: true,
        },
      ],
    },

    // 2. Konstrüksiyon
    {
      id: "konstruksiyon",
      label: "Konstrüksiyon",
      fields: [
        { id: "name", label: "Merdiven adı", kind: "text", controlId: 10111, placeholder: "M01" },
        {
          id: "slabThicknessM",
          label: "Merdiven plak kalınlığı",
          kind: "quantity",
          dimension: "length",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => u.inputWork.section,
          decimals: 1,
          minSI: 0.12,
          maxSI: 0.4,
          description: "ADR-059/060 büro standardı: 15 cm",
        },
        {
          id: "stairElevationM",
          label: "Merdiven kotu",
          kind: "quantity",
          controlId: 10340,
          dimension: "length",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => u.inputWork.length,
          decimals: 1,
        },
        {
          id: "totalHeightM",
          label: "Merdiven yüksekliği",
          kind: "quantity",
          dimension: "length",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => u.inputWork.length,
          decimals: 2,
          minSI: 0.5,
          maxSI: 8.0,
        },
        {
          id: "flightWidthM",
          label: "Merdiven kolu genişliği",
          kind: "quantity",
          dimension: "length",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => u.inputWork.section,
          decimals: 1,
          minSI: 0.8,
          maxSI: 4.0,
        },
        {
          id: "constructionType",
          label: "Konstrüksiyon tipi",
          kind: "radio",
          controlId: 10200,
          options: [
            { value: "flatSlab", label: "Düz Plak Merdiven (10200)" },
            { value: "folded", label: "Kırık Plak / Z-Tipi (10210)" },
            { value: "stringer", label: "Limon Kirişli (10220)" },
            { value: "cantileverStep", label: "Konsol Basamaklı (10230)" },
          ],
        },
        {
          id: "coverD1M",
          label: "Basamak kaplama kalınlığı (D1)",
          kind: "quantity",
          controlId: 10240,
          dimension: "length",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => u.inputWork.section,
          decimals: 1,
          minSI: 0,
        },
        {
          id: "coverD2M",
          label: "Rıht kaplama kalınlığı (D2)",
          kind: "quantity",
          controlId: 10250,
          dimension: "length",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => u.inputWork.section,
          decimals: 1,
          minSI: 0,
        },
        {
          id: "drawSectionLine",
          label: "Kesit hattını çiz",
          kind: "checkbox",
          controlId: 10360,
        },
      ],
    },

    // 3. Alanlar
    {
      id: "alanlar",
      label: "Alanlar",
      fields: [
        {
          id: "selectedAreaName",
          label: "Alan adı",
          kind: "select",
          controlId: 10380,
          options: [
            { value: "KOL1", label: "KOL1" },
            { value: "SAHANLIK", label: "SAHANLIK" },
            { value: "KOL2", label: "KOL2" },
          ],
        },
        {
          id: "stepParamDriver",
          label: "Belirleyici parametre",
          kind: "radio",
          controlId: 10410,
          options: [
            { value: "riserCount", label: "Basamak adedi belirleyici (10420)" },
            { value: "riseM", label: "Basamak yüksekliği belirleyici (10430)" },
            { value: "treadM", label: "Basamak genişliği belirleyici (10440)" },
          ],
        },
        {
          id: "riserCount",
          label: "Basamak adedi",
          kind: "number",
          controlId: 10420,
          min: 1,
          max: 30,
          step: 1,
          enabledWhen: (v) => v.stepParamDriver === "riserCount",
        },
        {
          id: "riseM",
          label: "Basamak yüksekliği (R)",
          kind: "quantity",
          controlId: 10430,
          dimension: "length",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => u.inputWork.section,
          decimals: 2,
          minSI: 0.12,
          maxSI: 0.22,
          enabledWhen: (v) => v.stepParamDriver === "riseM",
        },
        {
          id: "treadM",
          label: "Basamak genişliği (B)",
          kind: "quantity",
          controlId: 10440,
          dimension: "length",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => u.inputWork.section,
          decimals: 1,
          minSI: 0.22,
          maxSI: 0.4,
          enabledWhen: (v) => v.stepParamDriver === "treadM",
        },
        {
          id: "balanceMethod",
          label: "Dengeleme metodu",
          kind: "radio",
          controlId: 10500,
          options: [
            { value: "constant", label: "Sabit dengeleme metodu (10500)" },
            { value: "linear", label: "Lineer dengeleme metodu (10510)" },
            { value: "nonlinear", label: "Nonlineer dengeleme metodu (10520)" },
          ],
        },
      ],
    },

    // 4. Statik (Ø14, 2323, 6 hesap aksı + 2298)
    {
      id: "statik",
      label: "Statik",
      fields: [
        {
          id: "staticMaterialLabel",
          label: "Statik Malzeme",
          kind: "text",
          controlId: 2258,
          readonly: true,
        },
        {
          id: "femMeshWidthM",
          label: "Sonlu eleman genişliği",
          kind: "quantity",
          controlId: 1705,
          dimension: "length",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => u.inputWork.section,
          decimals: 1,
          minSI: 0.1,
          maxSI: 1.0,
        },
        {
          id: "mainBarDiaMm",
          label: "Ana donatı çapı",
          kind: "select",
          options: STAIR_REBAR_DIAMETER_OPTIONS,
        },
        {
          id: "deadFinishLoadKnM2",
          label: "Sabit yük (G)",
          kind: "quantity",
          controlId: 1704,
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
          controlId: 1703,
          dimension: "pressure",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => u.inputWork.pressure,
          decimals: 2,
          minSI: 0,
        },
        {
          id: "showCalcAxes",
          label: "Betonarme hesap akslarını göster",
          kind: "checkbox",
          controlId: 2322,
        },
        {
          id: "calcAxisCount",
          label: "Hesap aksı sayısı (en fazla 6)",
          kind: "number",
          min: 1,
          max: MAX_STAIR_CALC_AXES,
          step: 1,
        },
        {
          id: "calcAxisOnlyOwnArea2298",
          label: "Hesap aksı: Sadece kendi alanı için (2298)",
          kind: "checkbox",
          controlId: 2298,
        },
        {
          id: "calcAxisParamsTrigger",
          label: "Hesap Aksı Parametreleri",
          kind: "childDialogTrigger",
          buttonLabel: "Betonarme Hesap Aksı Parametreleri (2298)...",
          childDialogId: "stair-calc-axis-params",
        },
        {
          id: "smartConnect2323",
          label: "Akıllı bağlantı ile ana yapıya mesnetlensin (2323)",
          kind: "checkbox",
          controlId: 2323,
          fullWidth: true,
          description: "ADR-059/060 büro varsayılanı: KAPALI (false) — mesnetler modeless panelden kenar bazlı atanır",
        },
        {
          id: "smartConnect2323Warning",
          label: "Akıllı Bağlantı (2323) Uyarısı",
          kind: "infoBanner",
          tone: "warning",
          fullWidth: true,
          message:
            "Akıllı bağlantı [2323] açıkken ara sahanlık komşu kolona kaynaklanıp sahte As(-)! yetersizliği üretebilir. ADR-059/060 gereği 2323=false yapıp Merdiven Mesnet Koşullarını Belirle panelini kullanın.",
          visibleWhen: (v) => v.smartConnect2323 === true,
        },
      ],
    },

    // 5. Görünüm
    {
      id: "gorunum",
      label: "Görünüm",
      fields: [
        {
          id: "preSectionLineType",
          label: "1. Kesit öncesi kontur ve basamak",
          kind: "select",
          controlId: 10020,
          options: [
            { value: "CONTINUOUS", label: "CONTINUOUS" },
            { value: "DASHED", label: "DASHED" },
          ],
        },
        {
          id: "firstFinishLineType",
          label: "2. İlk merdiven kaplaması",
          kind: "select",
          controlId: 10030,
          options: [
            { value: "HIDDEN2", label: "HIDDEN2" },
            { value: "CONTINUOUS", label: "CONTINUOUS" },
          ],
        },
        {
          id: "postSectionLineType",
          label: "4. Kesit sonrası kontur ve basamak",
          kind: "select",
          controlId: 10050,
          options: [
            { value: "DASHED", label: "DASHED" },
            { value: "HIDDEN2", label: "HIDDEN2" },
          ],
        },
      ],
    },

    // 6. Korkuluk-Küpeşte
    {
      id: "korkuluk-kupeste",
      label: "Korkuluk-Küpeşte",
      fields: [
        {
          id: "showRailing",
          label: "Korkuluk oluştur",
          kind: "checkbox",
          fullWidth: true,
        },
        {
          id: "railingHeightM",
          label: "Korkuluk yüksekliği",
          kind: "quantity",
          dimension: "length",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => u.inputWork.section,
          decimals: 1,
          minSI: 0.7,
          maxSI: 1.5,
          visibleWhen: (v) => v.showRailing === true,
        },
        {
          id: "railingOffsetM",
          label: "Korkuluk uzaklığı",
          kind: "quantity",
          dimension: "length",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => u.inputWork.section,
          decimals: 1,
          minSI: 0,
          visibleWhen: (v) => v.showRailing === true,
        },
      ],
    },

    // 7. Yapı Bileşenleri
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

export function stairEntityToDialogRecord(stair: StairEntityV2): DialogRecordValues {
  const firstFlight = stair.areas.find((a) => a.role === "flight") ?? stair.areas[0];
  const matchedCatalog = STAIR_STM_CATALOG_39.find((e) => e.fileName === stair.stmTemplateName);
  return {
    creationMode: stair.creationMode,
    stmTemplateName: stair.stmTemplateName ?? "default.stm",
    reverseExitDirection: false,
    templateDescription:
      matchedCatalog?.labelTr ?? "İki kollu ara sahanlığı üç taraftan basit mesnetli merdiven",
    name: stair.name,
    slabThicknessM: stair.slabThicknessM ?? DEFAULT_STAIR_THICKNESS_M,
    stairElevationM: 0,
    totalHeightM: 3.0,
    flightWidthM: 1.25,
    constructionType: "flatSlab",
    coverD1M: 0.02,
    coverD2M: 0.02,
    drawSectionLine: true,
    selectedAreaName: firstFlight?.name ?? "KOL1",
    stepParamDriver: "riserCount",
    riserCount: firstFlight?.riserCount ?? 8,
    riseM: firstFlight?.riseM ?? 0.175,
    treadM: firstFlight?.treadM ?? 0.28,
    balanceMethod: "constant",
    staticMaterialLabel: "C25/30 — B420C",
    femMeshWidthM: 0.25,
    mainBarDiaMm: String(stair.mainBarDiaMm ?? DEFAULT_STAIR_MAIN_BAR_DIA_MM),
    deadFinishLoadKnM2: firstFlight?.deadFinishLoadKnM2.value ?? DEFAULT_STAIR_DEAD_FINISH_KN_M2,
    liveLoadKnM2: firstFlight?.liveLoadKnM2.value ?? DEFAULT_STAIR_LIVE_LOAD_KN_M2,
    showCalcAxes: true,
    calcAxisCount: Math.min(MAX_STAIR_CALC_AXES, Math.max(1, stair.designAxisIds.length || MAX_STAIR_CALC_AXES)),
    calcAxisOnlyOwnArea2298: false,
    smartConnect2323: stair.smartConnect2323,
    preSectionLineType: "CONTINUOUS",
    firstFinishLineType: "HIDDEN2",
    postSectionLineType: "DASHED",
    showRailing: true,
    railingHeightM: 1.0,
    railingOffsetM: 0.1,
    components: [],
  };
}

export function commitStairDialogToCommandBus(
  bus: CommandBus,
  stairs: readonly StairEntityV2[],
  session: DialogSessionState,
): void {
  const compiled = compileDialogCommitPatch(session);
  if (!compiled.valid) {
    const firstErr = Object.values(compiled.errors)[0] ?? "Merdiven ayarları doğrulama hatası.";
    throw new Error(firstErr);
  }
  const patch = compiled.patch;
  const entityPatch: Record<string, unknown> = {};

  if (typeof patch.name === "string" && patch.name.trim()) {
    entityPatch.name = patch.name.trim();
  }
  if (typeof patch.slabThicknessM === "number") {
    entityPatch.slabThicknessM = patch.slabThicknessM;
  }
  if (typeof patch.mainBarDiaMm === "string") {
    const dia = Number(patch.mainBarDiaMm);
    if (Number.isFinite(dia) && dia >= 8) {
      entityPatch.mainBarDiaMm = dia;
    }
  }
  if (typeof patch.smartConnect2323 === "boolean") {
    entityPatch.smartConnect2323 = patch.smartConnect2323;
  }
  if (patch.creationMode === "stmTemplate" || patch.creationMode === "route") {
    entityPatch.creationMode = patch.creationMode;
  }
  if (typeof patch.stmTemplateName === "string" && patch.stmTemplateName.trim()) {
    entityPatch.stmTemplateName = patch.stmTemplateName.trim();
  }

  // Sabit / hareketli yük düzenlendiyse ilk alana da işle
  if (
    (typeof patch.deadFinishLoadKnM2 === "number" || typeof patch.liveLoadKnM2 === "number") &&
    stairs.length === 1
  ) {
    const st = stairs[0]!;
    const updatedAreas = st.areas.map((area) => ({
      ...area,
      ...(typeof patch.deadFinishLoadKnM2 === "number"
        ? { deadFinishLoadKnM2: knownFact(patch.deadFinishLoadKnM2, "user", "accepted", ["dialog:stair-settings"]) }
        : {}),
      ...(typeof patch.liveLoadKnM2 === "number"
        ? { liveLoadKnM2: knownFact(patch.liveLoadKnM2, "user", "accepted", ["dialog:stair-settings"]) }
        : {}),
    }));
    entityPatch.areas = updatedAreas;
  }

  if (Object.keys(entityPatch).length > 0) {
    bus.stageDialogCommand({
      type: "ApplyMixedPatch",
      targetKind: "stair",
      targetIds: stairs.map((s) => s.id),
      patch: entityPatch,
    });
  }
}
