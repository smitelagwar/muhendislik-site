import {
  type CommandBus,
  type StairEdgeSupportV2,
  type StairEntityV2,
} from "../../../../lib/hsyncad/document-v2";
import {
  DEFAULT_STAIR_SUPPORT_DISTANCE_M,
  assignStairEdgeSupports,
} from "../../../../lib/hsyncad/modeling/foundations-and-stairs";
import {
  compileDialogCommitPatch,
  type DialogRecordValues,
  type DialogSessionState,
  type DialogSpec,
} from "../dialog-spec";

/**
 * Merdiven Mesnet Koşullarını Belirle — Gerçek Modeless 3 Durumlu Şema
 * Referanslar (`10-faz0-ek-tamamlama/01-merdiven-mesnet-ve-aks/`):
 *  - `01a-merdiven-mesnet-pasif-ilk-acilis.json` (Durum 1: `passive` — kenar seçilmeden tüm kontroller pasif)
 *  - `01b-merdiven-mesnet-yapi-ile-birlikte.json` (Durum 2: `withStructure` — kiriş/kolon/perde/döşeme/temel/ankastre + `3480` Mesnetleme uzaklığı = `0.25 m`)
 *  - `01c-merdiven-mesnet-yapidan-bagimsiz.json` (Durum 3: `independent` — `1683` Ötelemeye önlenmiş, `1684` Dönmeye önlenmiş)
 */

export type StairSupportModelessMode = "passive" | "withStructure" | "independent";

export const STAIR_SUPPORT_MODELESS_SPEC: DialogSpec = {
  id: "stair-support-modeless",
  title: "Mesnet Koşullarını Belirle",
  subtitle: "Modeless 3 durumlu panel · pasif / Yapı ile birlikte (0.25 m) / Yapıdan bağımsız (öteleme-dönme)",
  defaultSize: "md",
  supportsFavorites: false,
  tabs: [
    {
      id: "mesnet-kosullari",
      label: "Mesnet Koşulları",
      fields: [
        {
          id: "panelMode",
          label: "Çözüm ve kenar durumu",
          kind: "radio",
          controlId: 65535,
          fullWidth: true,
          options: [
            { value: "passive", label: "Kenar seçilmedi (Pasif — ilk açılış)" },
            {
              value: "withStructure",
              label: "Yapı ile birlikte çözüm için mesnetlenme koşulları",
            },
            {
              value: "independent",
              label: "Yapıdan bağımsız çözüm için mesnetlenme koşulları",
            },
          ],
        },
        {
          id: "passiveNotice",
          label: "Kenar Seçimi Bekleniyor",
          kind: "infoBanner",
          tone: "info",
          fullWidth: true,
          message:
            "Planda bir merdiven kenarı seçilmeden tüm mesnet kutucukları pasiftir. Kenar tıkladığınızda Yapı ile birlikte veya Yapıdan bağımsız seçenekleri etkinleşir.",
          visibleWhen: (v) => v.panelMode === "passive",
        },
        {
          id: "selectedEdgeIndex",
          label: "Seçili merdiven kenarı indeksi",
          kind: "number",
          min: 0,
          max: 32,
          step: 1,
          enabledWhen: (v) => v.panelMode !== "passive",
        },

        // --- Yapıdan bağımsız çözüm (1683, 1684) ---
        {
          id: "preventTranslation1683",
          label: "Ötelemeye önlenmiş",
          kind: "checkbox",
          controlId: 1683,
          section: "Yapıdan Bağımsız Çözüm",
          enabledWhen: (v) => v.panelMode === "independent",
        },
        {
          id: "preventRotation1684",
          label: "Dönmeye önlenmiş",
          kind: "checkbox",
          controlId: 1684,
          section: "Yapıdan Bağımsız Çözüm",
          enabledWhen: (v) => v.panelMode === "independent",
        },

        // --- Yapı ile birlikte çözüm (1685..1691, 3480=0.25 m) ---
        {
          id: "connectedToBeams1685",
          label: "Kirişlere bağlı",
          kind: "checkbox",
          controlId: 1685,
          section: "Yapı ile Birlikte Çözüm",
          enabledWhen: (v) => v.panelMode === "withStructure",
        },
        {
          id: "connectedToColumns1687",
          label: "Kolonlara bağlı",
          kind: "checkbox",
          controlId: 1687,
          section: "Yapı ile Birlikte Çözüm",
          enabledWhen: (v) => v.panelMode === "withStructure",
        },
        {
          id: "connectedToShearWalls1688",
          label: "Perdelere bağlı",
          kind: "checkbox",
          controlId: 1688,
          section: "Yapı ile Birlikte Çözüm",
          enabledWhen: (v) => v.panelMode === "withStructure",
        },
        {
          id: "connectedToSlabs1689",
          label: "Döşemelere bağlı",
          kind: "checkbox",
          controlId: 1689,
          section: "Yapı ile Birlikte Çözüm",
          enabledWhen: (v) => v.panelMode === "withStructure",
        },
        {
          id: "connectedToFoundations1690",
          label: "Temellere bağlı",
          kind: "checkbox",
          controlId: 1690,
          section: "Yapı ile Birlikte Çözüm",
          enabledWhen: (v) => v.panelMode === "withStructure",
        },
        {
          id: "fixedSupport1691",
          label: "Ankastre mesnet",
          kind: "checkbox",
          controlId: 1691,
          section: "Yapı ile Birlikte Çözüm",
          enabledWhen: (v) => v.panelMode === "withStructure",
        },
        {
          id: "supportDistanceM3480",
          label: "Mesnetleme uzaklığı",
          kind: "quantity",
          controlId: 3480,
          section: "Yapı ile Birlikte Çözüm",
          dimension: "length",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => u.inputWork.length,
          decimals: 2,
          minSI: 0.05,
          maxSI: 2.0,
          description: "ideCAD varsayılanı: 0.25 m",
          enabledWhen: (v) => v.panelMode === "withStructure",
        },
        {
          id: "applyToAllEdges",
          label: "Tüm kenarlara uygula ve Kapat",
          kind: "checkbox",
          controlId: 2,
          fullWidth: true,
          enabledWhen: (v) => v.panelMode !== "passive",
        },
      ],
    },
  ],
};

export function createStairSupportModelessRecord(
  mode: StairSupportModelessMode = "passive",
  edgeIndex = 0,
): DialogRecordValues {
  return {
    panelMode: mode,
    selectedEdgeIndex: edgeIndex,
    preventTranslation1683: mode === "independent",
    preventRotation1684: false,
    connectedToBeams1685: false,
    connectedToColumns1687: false,
    connectedToShearWalls1688: mode === "withStructure",
    connectedToSlabs1689: false,
    connectedToFoundations1690: false,
    fixedSupport1691: false,
    supportDistanceM3480: DEFAULT_STAIR_SUPPORT_DISTANCE_M,
    applyToAllEdges: false,
  };
}

/**
 * Modeless `Mesnet Koşullarını Belirle` oturumunu merdivenin `edgeSupports` listesine
 * ve `analysisMode` alanına yazar. `panelMode === "passive"` iken işlem yapmaz.
 */
export function applyStairSupportModelessToCommandBus(
  bus: CommandBus,
  stair: StairEntityV2,
  session: DialogSessionState,
): StairEntityV2 | null {
  const compiled = compileDialogCommitPatch(session);
  if (!compiled.valid) {
    const firstErr = Object.values(compiled.errors)[0] ?? "Merdiven mesnet doğrulama hatası.";
    throw new Error(firstErr);
  }

  const effective: DialogRecordValues = {};
  for (const [k, st] of Object.entries(session.fieldStates)) {
    if (st.state === "uniform") {
      effective[k] = st.value;
    }
  }
  Object.assign(effective, compiled.patch);

  const mode = effective.panelMode as StairSupportModelessMode;
  if (mode === "passive") {
    return null;
  }

  const edgeIndex =
    typeof effective.selectedEdgeIndex === "number" ? effective.selectedEdgeIndex : 0;

  let nextCondition: StairEdgeSupportV2["condition"] = "free";
  if (mode === "withStructure") {
    const connectedAny =
      effective.connectedToBeams1685 === true ||
      effective.connectedToColumns1687 === true ||
      effective.connectedToShearWalls1688 === true ||
      effective.connectedToSlabs1689 === true ||
      effective.connectedToFoundations1690 === true;
    if (effective.fixedSupport1691 === true) {
      nextCondition = "fixed";
    } else if (connectedAny) {
      nextCondition = "connectedToElement";
    }
  } else {
    if (effective.preventTranslation1683 === true && effective.preventRotation1684 === true) {
      nextCondition = "fixed";
    } else if (effective.preventTranslation1683 === true) {
      nextCondition = "pinned";
    }
  }

  const existingEdges = stair.edgeSupports.map((e) => ({ ...e }));
  if (effective.applyToAllEdges === true) {
    const allUpdated: StairEdgeSupportV2[] =
      existingEdges.length > 0
        ? existingEdges.map((e) => ({ ...e, condition: nextCondition }))
        : [{ edgeIndex: 0, condition: nextCondition, connectedElementId: null }];
    return assignStairEdgeSupports(bus, stair.id, allUpdated, mode);
  }

  const idx = existingEdges.findIndex((e) => e.edgeIndex === edgeIndex);
  if (idx >= 0) {
    existingEdges[idx] = { ...existingEdges[idx]!, condition: nextCondition };
  } else {
    existingEdges.push({ edgeIndex, condition: nextCondition, connectedElementId: null });
  }

  return assignStairEdgeSupports(bus, stair.id, existingEdges, mode);
}
