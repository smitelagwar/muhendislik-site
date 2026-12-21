import {
  knownFact,
  type CommandBus,
  type LoadCaseV2,
  type LoadEntityV2,
} from "../../../../lib/hsyncad/document-v2";
import {
  assignPartitionWallLoadSingleRoute,
  switchPartitionWallLoadRoute,
  type PartitionWallLoadRouteChoice,
} from "../../../../lib/hsyncad/modeling/slab-and-loads";
import {
  compileDialogCommitPatch,
  type DialogRecordValues,
  type DialogSelectOption,
  type DialogSessionState,
  type DialogSpec,
} from "../dialog-spec";

/**
 * Noktasal / Çizgisel / Alansal Yük ve Tek-Rota Bölme Duvarı (N5) Ayarları
 * (`04-doseme-ve-doseme-boslugu/06-cizgisel-doseme-yuku-ayarlari.json`
 *  + `08-malzeme-donati-secimi-parametreler/02-yuk-kutuphanesi.json`)
 *
 * 2 Sekme:
 *  1. Yük Tanımı (çizgisel `[10030]` G / `[10040]` Q, alansal ve noktasal yük `visibleWhen`, renk `[10000]`)
 *  2. Tek-Rota Bölme Duvarı (N5) (`causeId`, `DW` vs `10580` vs `10030` tekil rota seçici)
 */

export const LOAD_CASE_OPTIONS: readonly DialogSelectOption[] = [
  { value: "G", label: "G — Sabit (Ölü) Yük" },
  { value: "Q", label: "Q — Hareketli Yük" },
  { value: "S", label: "S — Kar Yükü" },
  { value: "W", label: "W — Rüzgar Yükü" },
  { value: "E", label: "E — Deprem Yükü" },
  { value: "H", label: "H — Zemin / Sıvı İtkisi" },
];

export const LOAD_GEOMETRY_TYPE_OPTIONS: readonly DialogSelectOption[] = [
  { value: "line", label: "Çizgisel Yük (10030 · kN/m)" },
  { value: "area", label: "Alansal / Yayılı Yük (DW · kN/m²)" },
  { value: "point", label: "Noktasal Yük (kN)" },
];

export const PARTITION_WALL_ROUTE_OPTIONS: readonly DialogSelectOption[] = [
  { value: "DW", label: "DW — Döşeme Yayılı Bölme Duvarı Override (kN/m²)" },
  { value: "10580", label: "10580 — Kiriş Üstü Duvar Yükü (kN/m)" },
  { value: "10030", label: "10030 — Çizgisel Döşeme Yükü (kN/m)" },
];

export const LOAD_DEFINITION_DIALOG_SPEC: DialogSpec = {
  id: "load-definition-settings",
  title: "Noktasal - Çizgisel Yük Ayarları",
  subtitle: "06-cizgisel-doseme-yuku-ayarlari.json · 10030 / DW / 10580 tek-rota causeId koruması (N5)",
  defaultSize: "md",
  supportsFavorites: false,
  tabs: [
    // 1. Yük Tanımı (06-cizgisel-doseme-yuku-ayarlari.json birebir kontrol ID'leri + visibleWhen)
    {
      id: "yuk-tanimi",
      label: "Yük Tanımı",
      fields: [
        {
          id: "loadGeometryType",
          label: "Yük tipi",
          kind: "radio",
          fullWidth: true,
          options: LOAD_GEOMETRY_TYPE_OPTIONS,
        },
        {
          id: "name",
          label: "Yük adı",
          kind: "text",
          placeholder: "Örn. Salon Bölme Duvarı Yükü",
        },
        {
          id: "loadCase",
          label: "Yükleme durumu",
          kind: "select",
          options: LOAD_CASE_OPTIONS,
        },
        // Çizgisel yük (10030 / 10040)
        {
          id: "deadLineLoadKnPerM",
          label: "G (Çizgisel sabit yük)",
          kind: "quantity",
          controlId: 10030,
          dimension: "lineLoad",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => (u.inputWork.force === "tf" ? "tf/m" : "kN/m"),
          decimals: 3,
          minSI: 0,
          visibleWhen: (v) => v.loadGeometryType === "line",
        },
        {
          id: "liveLineLoadKnPerM",
          label: "Q (Çizgisel hareketli yük)",
          kind: "quantity",
          controlId: 10040,
          dimension: "lineLoad",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => (u.inputWork.force === "tf" ? "tf/m" : "kN/m"),
          decimals: 3,
          minSI: 0,
          visibleWhen: (v) => v.loadGeometryType === "line",
        },
        // Alansal yük
        {
          id: "deadAreaLoadKnM2",
          label: "G (Alansal sabit yük)",
          kind: "quantity",
          dimension: "pressure",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => u.inputWork.pressure,
          decimals: 3,
          minSI: 0,
          visibleWhen: (v) => v.loadGeometryType === "area",
        },
        {
          id: "liveAreaLoadKnM2",
          label: "Q (Alansal hareketli yük)",
          kind: "quantity",
          dimension: "pressure",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => u.inputWork.pressure,
          decimals: 3,
          minSI: 0,
          visibleWhen: (v) => v.loadGeometryType === "area",
        },
        // Noktasal yük
        {
          id: "deadPointLoadKn",
          label: "G (Noktasal sabit yük)",
          kind: "quantity",
          dimension: "force",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => u.inputWork.force,
          decimals: 3,
          minSI: 0,
          visibleWhen: (v) => v.loadGeometryType === "point",
        },
        {
          id: "livePointLoadKn",
          label: "Q (Noktasal hareketli yük)",
          kind: "quantity",
          dimension: "force",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => u.inputWork.force,
          decimals: 3,
          minSI: 0,
          visibleWhen: (v) => v.loadGeometryType === "point",
        },
        {
          id: "colorIndex",
          label: "Renk",
          kind: "number",
          controlId: 10000,
          min: 1,
          max: 255,
          step: 1,
        },
      ],
    },

    // 2. Tek-Rota Bölme Duvarı (N5)
    {
      id: "tek-rota-n5",
      label: "Tek-Rota Bölme Duvarı (N5)",
      fields: [
        {
          id: "singleRouteBanner",
          label: "Tek-Rota Çift Yük Koruması (N5)",
          kind: "infoBanner",
          tone: "info",
          fullWidth: true,
          message:
            "Aynı fiziksel bölme duvarı (causeId) yalnız TEK rotadan (DW, 10580 veya 10030) tanımlanabilir.",
          dynamicMessage: (v) => {
            const route = String(v.partitionWallRoute ?? "10030");
            const cause = typeof v.causeId === "string" && v.causeId.trim() ? v.causeId : "(belirtilmedi)";
            return `Aktif rota: ${route} · Fiziksel neden (causeId): ${cause}. Rota değiştirildiğinde eski rota kaydı atomik olarak temizlenir.`;
          },
        },
        {
          id: "causeId",
          label: "Fiziksel neden kimliği (causeId)",
          kind: "text",
          fullWidth: true,
          placeholder: "Örn. wall-salon-koridor",
        },
        {
          id: "partitionWallRoute",
          label: "Bölme duvarı yük rotası",
          kind: "radio",
          fullWidth: true,
          options: PARTITION_WALL_ROUTE_OPTIONS,
        },
        {
          id: "targetEntityId",
          label: "Hedef eleman kimliği (Döşeme / Kiriş)",
          kind: "text",
          placeholder: "Örn. d01 veya k101",
        },
        {
          id: "dwOverrideAreaKnM2",
          label: "DW yayılı döşeme duvar yükü",
          kind: "quantity",
          dimension: "pressure",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => u.inputWork.pressure,
          decimals: 3,
          minSI: 0.01,
          visibleWhen: (v) => v.partitionWallRoute === "DW",
        },
        {
          id: "wallHeightM",
          label: "Kiriş üstü duvar yüksekliği (10580)",
          kind: "quantity",
          dimension: "length",
          unitLayer: "design",
          resolveDisplayUnit: (u) => u.design.length,
          decimals: 2,
          minSI: 0.1,
          visibleWhen: (v) => v.partitionWallRoute === "10580",
        },
        {
          id: "wallUnitWeightKnM2",
          label: "Duvar birim alan ağırlığı (10580)",
          kind: "quantity",
          dimension: "pressure",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => u.inputWork.pressure,
          decimals: 3,
          minSI: 0.01,
          visibleWhen: (v) => v.partitionWallRoute === "10580",
        },
        {
          id: "lineWallLoadKnPerM",
          label: "Çizgisel duvar yükü (10030)",
          kind: "quantity",
          dimension: "lineLoad",
          unitLayer: "inputWork",
          resolveDisplayUnit: (u) => (u.inputWork.force === "tf" ? "tf/m" : "kN/m"),
          decimals: 3,
          minSI: 0.01,
          visibleWhen: (v) => v.partitionWallRoute === "10030",
        },
      ],
    },
  ],
};

function detectGeometryType(load: LoadEntityV2): "line" | "area" | "point" {
  if (load.route === "point" || load.unitSI === "kN") {
    return "point";
  }
  if (load.route === "area" || load.route === "dw_override" || load.unitSI === "kN/m²") {
    return "area";
  }
  return "line";
}

function detectPartitionRoute(load: LoadEntityV2): PartitionWallLoadRouteChoice {
  if (load.route === "dw_override") return "DW";
  if (load.route === "10580") return "10580";
  return "10030";
}

export function loadEntityToDialogRecord(load: LoadEntityV2): DialogRecordValues {
  const mag = load.magnitudeSI.state === "known" ? load.magnitudeSI.value : 0;
  const geomType = detectGeometryType(load);
  const routeChoice = detectPartitionRoute(load);

  return {
    loadGeometryType: geomType,
    name: load.name,
    loadCase: load.loadCase,
    deadLineLoadKnPerM: geomType === "line" && load.loadCase === "G" ? mag : 9.80665,
    liveLineLoadKnPerM: geomType === "line" && load.loadCase === "Q" ? mag : 0,
    deadAreaLoadKnM2: geomType === "area" && load.loadCase === "G" ? mag : 1.5,
    liveAreaLoadKnM2: geomType === "area" && load.loadCase === "Q" ? mag : 0,
    deadPointLoadKn: geomType === "point" && load.loadCase === "G" ? mag : 10,
    livePointLoadKn: geomType === "point" && load.loadCase === "Q" ? mag : 0,
    colorIndex: 1,
    causeId: load.causeId,
    partitionWallRoute: routeChoice,
    targetEntityId: load.targetEntityId,
    dwOverrideAreaKnM2: routeChoice === "DW" ? Math.max(mag, 0.01) : 1.5,
    wallHeightM: 2.5,
    wallUnitWeightKnM2: 3.138,
    lineWallLoadKnPerM: routeChoice === "10030" ? Math.max(mag, 0.01) : 6.0,
  };
}

function isLoadCaseV2(val: unknown): val is LoadCaseV2 {
  return val === "G" || val === "Q" || val === "E" || val === "W" || val === "S" || val === "H";
}

/**
 * Onaylanan Yük Tanımı oturumunu açık `CommandBus` işlemine uygular.
 * Bölme duvarı rotası (`DW` / `10580` / `10030`) değiştirildiyse `switchPartitionWallLoadRoute`
 * (veya yeni `causeId` için `assignPartitionWallLoadSingleRoute`) atomik olarak çalıştırılır.
 */
export function commitLoadDefinitionDialogToCommandBus(
  bus: CommandBus,
  targetLoad: LoadEntityV2,
  session: DialogSessionState,
): void {
  const compiled = compileDialogCommitPatch(session);
  if (!compiled.valid) {
    const msg = Object.values(compiled.errors)[0] ?? "Yük tanımı ayarları doğrulama hatası.";
    throw new Error(msg);
  }
  const p = compiled.patch;
  if (Object.keys(p).length === 0) {
    return;
  }

  const nextName = typeof p.name === "string" && p.name.trim() ? p.name : targetLoad.name;
  const nextCauseId =
    typeof p.causeId === "string" && p.causeId.trim() ? p.causeId.trim() : targetLoad.causeId;
  const nextTargetId =
    typeof p.targetEntityId === "string" && p.targetEntityId.trim()
      ? p.targetEntityId.trim()
      : targetLoad.targetEntityId;

  const isPartitionRouteChange =
    p.partitionWallRoute === "DW" ||
    p.partitionWallRoute === "10580" ||
    p.partitionWallRoute === "10030" ||
    typeof p.dwOverrideAreaKnM2 === "number" ||
    typeof p.wallHeightM === "number" ||
    typeof p.wallUnitWeightKnM2 === "number" ||
    typeof p.lineWallLoadKnPerM === "number";

  if (isPartitionRouteChange) {
    const routeChoice: PartitionWallLoadRouteChoice =
      p.partitionWallRoute === "DW" ||
      p.partitionWallRoute === "10580" ||
      p.partitionWallRoute === "10030"
        ? p.partitionWallRoute
        : detectPartitionRoute(targetLoad);

    const hasExistingCause = bus
      .getWorkingDraft()
      .graph.loads.some((l) => l.causeId === nextCauseId);

    if (routeChoice === "DW") {
      const areaLoadKnM2 =
        typeof p.dwOverrideAreaKnM2 === "number"
          ? p.dwOverrideAreaKnM2
          : targetLoad.magnitudeSI.state === "known"
            ? targetLoad.magnitudeSI.value
            : 1.5;
      if (hasExistingCause) {
        switchPartitionWallLoadRoute(bus, {
          causeId: nextCauseId,
          nextLoadId: targetLoad.id,
          name: nextName,
          floorId: targetLoad.floorId,
          route: "DW",
          targetEntityId: nextTargetId,
          areaLoadKnM2,
        });
      } else {
        assignPartitionWallLoadSingleRoute(bus, {
          loadId: targetLoad.id,
          causeId: nextCauseId,
          name: nextName,
          floorId: targetLoad.floorId,
          route: "DW",
          targetEntityId: nextTargetId,
          areaLoadKnM2,
        });
      }
      return;
    }

    if (routeChoice === "10580") {
      const wallHeightM = typeof p.wallHeightM === "number" ? p.wallHeightM : 2.5;
      const unitWeightKnM2 = typeof p.wallUnitWeightKnM2 === "number" ? p.wallUnitWeightKnM2 : 3.138;
      if (hasExistingCause) {
        switchPartitionWallLoadRoute(bus, {
          causeId: nextCauseId,
          nextLoadId: targetLoad.id,
          name: nextName,
          floorId: targetLoad.floorId,
          route: "10580",
          targetEntityId: nextTargetId,
          wallHeightM,
          unitWeightKnM2,
        });
      } else {
        assignPartitionWallLoadSingleRoute(bus, {
          loadId: targetLoad.id,
          causeId: nextCauseId,
          name: nextName,
          floorId: targetLoad.floorId,
          route: "10580",
          targetEntityId: nextTargetId,
          wallHeightM,
          unitWeightKnM2,
        });
      }
      return;
    }

    const lineLoadKnPerM =
      typeof p.lineWallLoadKnPerM === "number"
        ? p.lineWallLoadKnPerM
        : typeof p.deadLineLoadKnPerM === "number"
          ? p.deadLineLoadKnPerM
          : targetLoad.magnitudeSI.state === "known"
            ? targetLoad.magnitudeSI.value
            : 6.0;
    const segment = targetLoad.lineSegmentM ?? { start: { x: 0, y: 0 }, end: { x: 1, y: 0 } };
    if (hasExistingCause) {
      switchPartitionWallLoadRoute(bus, {
        causeId: nextCauseId,
        nextLoadId: targetLoad.id,
        name: nextName,
        floorId: targetLoad.floorId,
        route: "10030",
        targetEntityId: nextTargetId,
        lineLoadKnPerM,
        lineSegmentM: segment,
      });
    } else {
      assignPartitionWallLoadSingleRoute(bus, {
        loadId: targetLoad.id,
        causeId: nextCauseId,
        name: nextName,
        floorId: targetLoad.floorId,
        route: "10030",
        targetEntityId: nextTargetId,
        lineLoadKnPerM,
        lineSegmentM: segment,
      });
    }
    return;
  }

  // Genel yük güncellemesi (çizgisel / alansal / noktasal)
  const nextLoadCase: LoadCaseV2 = isLoadCaseV2(p.loadCase) ? p.loadCase : targetLoad.loadCase;
  const nextGeom =
    p.loadGeometryType === "line" || p.loadGeometryType === "area" || p.loadGeometryType === "point"
      ? p.loadGeometryType
      : detectGeometryType(targetLoad);

  let nextUnit: LoadEntityV2["unitSI"] = targetLoad.unitSI;
  let nextRoute: LoadEntityV2["route"] = targetLoad.route;
  let nextMag = targetLoad.magnitudeSI.state === "known" ? targetLoad.magnitudeSI.value : 0;

  if (nextGeom === "line") {
    nextUnit = "kN/m";
    nextRoute = targetLoad.route === "10030" ? "10030" : "line";
    if (typeof p.deadLineLoadKnPerM === "number" && nextLoadCase === "G") {
      nextMag = p.deadLineLoadKnPerM;
    } else if (typeof p.liveLineLoadKnPerM === "number" && nextLoadCase === "Q") {
      nextMag = p.liveLineLoadKnPerM;
    }
  } else if (nextGeom === "area") {
    nextUnit = "kN/m²";
    nextRoute = targetLoad.route === "dw_override" ? "dw_override" : "area";
    if (typeof p.deadAreaLoadKnM2 === "number" && nextLoadCase === "G") {
      nextMag = p.deadAreaLoadKnM2;
    } else if (typeof p.liveAreaLoadKnM2 === "number" && nextLoadCase === "Q") {
      nextMag = p.liveAreaLoadKnM2;
    }
  } else {
    nextUnit = "kN";
    nextRoute = "point";
    if (typeof p.deadPointLoadKn === "number" && nextLoadCase === "G") {
      nextMag = p.deadPointLoadKn;
    } else if (typeof p.livePointLoadKn === "number" && nextLoadCase === "Q") {
      nextMag = p.livePointLoadKn;
    }
  }

  const updated: LoadEntityV2 = {
    ...targetLoad,
    name: nextName,
    causeId: nextCauseId,
    targetEntityId: nextTargetId,
    loadCase: nextLoadCase,
    route: nextRoute,
    unitSI: nextUnit,
    magnitudeSI: knownFact(nextMag, "user", "accepted", ["dialog:load-definition-settings"]),
  };

  bus.applyCommand({ type: "UpsertEntity", entity: updated });
}
