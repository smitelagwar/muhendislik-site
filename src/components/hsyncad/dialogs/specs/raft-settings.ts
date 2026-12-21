import {
  knownFact,
  type CommandBus,
  type RaftFoundationV2,
} from "../../../../lib/hsyncad/document-v2";
import {
  DEFAULT_RAFT_AMPATMAN_M,
  DEFAULT_RAFT_MAIN_BAR_DIA_MM,
  DEFAULT_RAFT_MESH_TARGET_M,
  DEFAULT_RAFT_THICKNESS_M,
} from "../../../../lib/hsyncad/modeling/foundations-and-stairs";
import {
  compileDialogCommitPatch,
  type DialogRecordValues,
  type DialogSelectOption,
  type DialogSessionState,
  type DialogSpec,
} from "../dialog-spec";

/**
 * Radye Ayarları — 5 Sekmeli Gerçek Görsel Atlas Şeması (`03-radye-temel-ayarlari.json`)
 *
 * Birebir 5 Sekme:
 *  1. Genel Ayarlar (`10000` adı, `10051` kalınlık 55 cm, `10040` kot, ampatman 30 cm, kirişli radye)
 *  2. Dokular (`4253`)
 *  3. Yazılar (`10060/10061/10062`, `1947..1951`)
 *  4. Statik (`2258` malzeme, `10300` ağ, `ko`/`qt`, `1771` yatak çarpanı, `1772` gönye, üst/alt Ø14, zımbalama, sehpa `1744/1770`)
 *  5. Yapı Bileşenleri (`1569`, `10050`)
 */

export const RAFT_REBAR_DIAMETER_OPTIONS: readonly DialogSelectOption[] = [
  { value: "10", label: "Ø10" },
  { value: "12", label: "Ø12" },
  { value: "14", label: "Ø14 (ADR-057/059 büro standardı)" },
  { value: "16", label: "Ø16" },
  { value: "18", label: "Ø18" },
  { value: "20", label: "Ø20" },
];

export const RAFT_PUNCHING_REBAR_OPTIONS: readonly DialogSelectOption[] = [
  { value: "none", label: "Zımbalama donatısı yok (yalnız beton kesiti)" },
  { value: "stirrup", label: "Etriye / Çiroz zımbalama donatısı" },
  { value: "stud", label: "Çift başlı zımbalama saplaması (Stud Rail)" },
  { value: "bentUp", label: "Pilye zımbalama donatısı" },
];

const RAFT_ADD_COMPONENT_CHILD_SPEC: DialogSpec = {
  id: "add-structural-component",
  title: "Yapı Bileşeni Ekle",
  subtitle: "Radye temele bağlı grobeton, yalıtım veya drenaj bileşeni",
  defaultSize: "sm",
  tabs: [
    {
      id: "main",
      label: "Bileşen",
      fields: [
        { id: "componentName", label: "Bileşen Adı", kind: "text", placeholder: "Örn. C16 Grobeton 10 cm" },
        {
          id: "componentType",
          label: "Tip",
          kind: "select",
          options: [
            { value: "Grobeton", label: "Grobeton / Tesviye" },
            { value: "Yalıtım", label: "Bohçalama Su Yalıtımı" },
            { value: "Dolgu", label: "Blokaj / Çakıl Dolgu" },
          ],
        },
        { id: "proportional", label: "Orantılı metraj", kind: "checkbox" },
        { id: "qualifier", label: "Niteleyici", kind: "text" },
      ],
    },
  ],
};

export const RAFT_DIALOG_SPEC: DialogSpec = {
  id: "raft-settings",
  title: "Radye Ayarları",
  subtitle: "5 sekme · 03-radye-temel-ayarlari.json · 55 cm plak, 30 cm ampatman, ko/qt, Ø14 & zımbalama",
  defaultSize: "lg",
  supportsFavorites: true,
  childDialogs: {
    "add-structural-component": RAFT_ADD_COMPONENT_CHILD_SPEC,
  },
  tabs: [
    // 1. Genel Ayarlar
    {
      id: "genel-ayarlar",
      label: "Genel Ayarlar",
      fields: [
        { id: "name", label: "Döşeme adı", kind: "text", controlId: 10000, placeholder: "RD01" },
        {
          id: "thicknessM",
          label: "Kalınlık",
          kind: "quantity",
          controlId: 10051,
          dimension: "length",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => u.inputWork.section,
          decimals: 1,
          minSI: 0.2,
          maxSI: 3.0,
          description: "Radye temel büro varsayılan kalınlığı: 55 cm",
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
          id: "ampatmanM",
          label: "Ampatman",
          kind: "quantity",
          dimension: "length",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => u.inputWork.section,
          decimals: 1,
          minSI: 0,
          maxSI: 3.0,
          description: "Dış taşıyıcı konturdan dışa ampatman çıkması (varsayılan: 30 cm)",
        },
        {
          id: "isBeamSupported",
          label: "Kirişli radye döşeme",
          kind: "checkbox",
          fullWidth: true,
          description: "Sürekli temel kirişleriyle bölünmüş kirişli radye sistemi",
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
          id: "useCompositeMaterial",
          label: "Bileşik materyal kullan",
          kind: "checkbox",
          controlId: 65535,
        },
        {
          id: "compositeMaterialName",
          label: "Bileşik materyal",
          kind: "select",
          controlId: 1433,
          options: [
            { value: "DEFAULT_MATERIAL", label: "DEFAULT_MATERIAL" },
            { value: "seramik kaplama", label: "Seramik kaplama" },
            { value: "dıştan yalıtımlı duvar", label: "Bohçalama yalıtım katmanı" },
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
        {
          id: "finishLoadPreset",
          label: "Kaplama adı",
          kind: "select",
          controlId: 10010,
          options: [
            { value: "custom", label: "Kullanıcı Tanımlı (0.15 tf/m²)" },
            { value: "fayans", label: "Fayans Kaplama (0.17 tf/m²)" },
            { value: "karo", label: "Karo Kaplama (0.212 tf/m²)" },
          ],
        },
        {
          id: "liveLoadPreset",
          label: "Hareketli yük (Q)",
          kind: "select",
          controlId: 2478,
          options: [
            { value: "residential", label: "Konut, teras oda ve koridorlar (0.20 tf/m²)" },
            { value: "garage", label: "Garajlar (0.50 tf/m²)" },
            { value: "custom", label: "Kullanıcı Tanımlı" },
          ],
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
            { value: "sap", label: "Tesviye Şapı" },
            { value: "seramik", label: "Seramik Kaplama" },
          ],
        },
        {
          id: "bottomSurfaceTexture",
          label: "Alt yüzey / yalıtım dokusu",
          kind: "select",
          options: [
            { value: "grobeton", label: "Grobeton + Bohçalama" },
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
          id: "showRaftInfoText",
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
          visibleWhen: (v) => v.showRaftInfoText === true,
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
          visibleWhen: (v) => v.showRaftInfoText === true,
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
          visibleWhen: (v) => v.showRaftInfoText === true,
        },
        {
          id: "labelLayoutStyle",
          label: "Yazı yerleşimi",
          kind: "radio",
          controlId: 1951,
          options: [
            { value: "center", label: "Merkez (1951)" },
            { value: "topLeft", label: "Sol Üst (1947)" },
            { value: "topRight", label: "Sağ Üst (1948)" },
            { value: "bottomLeft", label: "Sol Alt (1949)" },
            { value: "bottomRight", label: "Sağ Alt (1950)" },
          ],
          visibleWhen: (v) => v.showRaftInfoText === true,
        },
      ],
    },

    // 4. Statik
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
          id: "meshTargetM",
          label: "Sonlu eleman genişliği",
          kind: "quantity",
          controlId: 10300,
          dimension: "length",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => u.inputWork.section,
          decimals: 1,
          minSI: 0.15,
          maxSI: 2.0,
        },
        {
          id: "momentAngleDeg",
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
          id: "subgradeReactionKoKnM3",
          label: "Yatak katsayısı (ko)",
          kind: "quantity",
          dimension: "unitWeight",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => u.inputWork.unitWeight,
          decimals: 1,
          minSI: 500,
          description: "Katman-3 saha zemin etüdü yatak katsayısı (kN/m³ veya tf/m³)",
        },
        {
          id: "bearingCapacityQtKnM2",
          label: "Zemin taşıma gücü (qt)",
          kind: "quantity",
          dimension: "pressure",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => u.inputWork.pressure,
          decimals: 2,
          minSI: 20,
        },
        {
          id: "subgradeMultiplier",
          label: "Yatak katsayısı çarpanı",
          kind: "number",
          controlId: 1771,
          min: 0.1,
          max: 10,
          step: 0.1,
        },
        {
          id: "maxHookLengthM",
          label: "Maksimum gönye uzunluğu",
          kind: "quantity",
          controlId: 1772,
          dimension: "length",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => u.inputWork.length,
          decimals: 2,
          minSI: 0.2,
          maxSI: 5.0,
        },
        {
          id: "topMainBarDiaMm",
          label: "Üst donatı çapı",
          kind: "select",
          options: RAFT_REBAR_DIAMETER_OPTIONS,
        },
        {
          id: "bottomMainBarDiaMm",
          label: "Alt donatı çapı",
          kind: "select",
          options: RAFT_REBAR_DIAMETER_OPTIONS,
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
          id: "punchingCheckEnabled",
          label: "Zımbalama kontrolü (TS 500 / TBDY 2018)",
          kind: "checkbox",
          fullWidth: true,
        },
        {
          id: "punchingRebarType",
          label: "Zımbalama donatısı tipi",
          kind: "select",
          options: RAFT_PUNCHING_REBAR_OPTIONS,
          visibleWhen: (v) => v.punchingCheckEnabled === true,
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
          options: RAFT_REBAR_DIAMETER_OPTIONS,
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

    // 5. Yapı Bileşenleri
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

export function raftEntityToDialogRecord(raft: RaftFoundationV2): DialogRecordValues {
  return {
    name: raft.name,
    thicknessM: raft.thicknessM ?? DEFAULT_RAFT_THICKNESS_M,
    topOffsetM: 0,
    ampatmanM: raft.ampatmanM ?? DEFAULT_RAFT_AMPATMAN_M,
    isBeamSupported: raft.isBeamSupported,
    edgeColorIndex: 66,
    fillInterior: true,
    fillColorIndex: 36,
    useCompositeMaterial: false,
    compositeMaterialName: "DEFAULT_MATERIAL",
    reverseCompositeMaterial: false,
    finishLoadPreset: "custom",
    liveLoadPreset: "residential",
    topSurfaceTexture: "beton",
    bottomSurfaceTexture: "grobeton",
    showRaftInfoText: true,
    labelCircleDiameterM: 0.6,
    labelOffsetXM: 0,
    labelOffsetYM: 0,
    labelLayoutStyle: "center",
    staticMaterialLabel: "C25/30 — B420C",
    meshTargetM: raft.meshTargetM ?? DEFAULT_RAFT_MESH_TARGET_M,
    momentAngleDeg: raft.momentAngleDeg,
    liveLoadFactor: 1,
    subgradeReactionKoKnM3: raft.subgradeReactionKoKnM3.value ?? undefined,
    bearingCapacityQtKnM2: raft.bearingCapacityQtKnM2.value ?? undefined,
    subgradeMultiplier: 1,
    maxHookLengthM: 2.0,
    topMainBarDiaMm: String(DEFAULT_RAFT_MAIN_BAR_DIA_MM),
    bottomMainBarDiaMm: String(DEFAULT_RAFT_MAIN_BAR_DIA_MM),
    createCalcAxes: true,
    showCalcAxes: true,
    punchingCheckEnabled: true,
    punchingRebarType: "stirrup",
    chairRebarEnabled: true,
    chairRebarDiaMm: "10",
    chairRebarCountPerM2: 2,
    components: [],
  };
}

export function commitRaftDialogToCommandBus(
  bus: CommandBus,
  rafts: readonly RaftFoundationV2[],
  session: DialogSessionState,
): void {
  const compiled = compileDialogCommitPatch(session);
  if (!compiled.valid) {
    const firstErr = Object.values(compiled.errors)[0] ?? "Radye ayarları doğrulama hatası.";
    throw new Error(firstErr);
  }
  const patch = compiled.patch;
  const entityPatch: Record<string, unknown> = {};

  if (typeof patch.name === "string" && patch.name.trim()) {
    entityPatch.name = patch.name.trim();
  }
  if (typeof patch.thicknessM === "number") {
    entityPatch.thicknessM = patch.thicknessM;
  }
  if (typeof patch.ampatmanM === "number") {
    entityPatch.ampatmanM = patch.ampatmanM;
  }
  if (typeof patch.isBeamSupported === "boolean") {
    entityPatch.isBeamSupported = patch.isBeamSupported;
  }
  if (typeof patch.meshTargetM === "number") {
    entityPatch.meshTargetM = patch.meshTargetM;
  }
  if (typeof patch.momentAngleDeg === "number") {
    entityPatch.momentAngleDeg = patch.momentAngleDeg;
  }
  if (typeof patch.subgradeReactionKoKnM3 === "number") {
    entityPatch.subgradeReactionKoKnM3 = knownFact(
      patch.subgradeReactionKoKnM3,
      "user",
      "accepted",
      ["dialog:raft-settings"],
    );
  }
  if (typeof patch.bearingCapacityQtKnM2 === "number") {
    entityPatch.bearingCapacityQtKnM2 = knownFact(
      patch.bearingCapacityQtKnM2,
      "user",
      "accepted",
      ["dialog:raft-settings"],
    );
  }

  if (Object.keys(entityPatch).length > 0) {
    bus.stageDialogCommand({
      type: "ApplyMixedPatch",
      targetKind: "foundation",
      targetIds: rafts.map((r) => r.id),
      patch: entityPatch,
    });
  }
}
