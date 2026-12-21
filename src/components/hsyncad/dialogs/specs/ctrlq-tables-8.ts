import type {
  CommandBus,
  HsyncadDocumentV2,
  RebarLockDSV2,
  RebarLockModeV2,
  RebarTargetKindV2,
} from "../../../../lib/hsyncad/document-v2";

/**
 * 8 Gerçek ideCAD `Ctrl+Q` Betonarme Tasarım Tablosu & `DS` Donatı Kilidi Motoru
 * Kaynaklar: `09-deprem-tbdy-analiz-ctrlq-gk/06..13-ctrlq-*.json`
 *
 * Tablolar (8):
 * 1. `column` — Kolon Betonarme
 * 2. `beam` — Kiriş Betonarme
 * 3. `shearWall` — Perde Betonarme
 * 4. `slab` — Döşeme Betonarme
 * 5. `raft` — Radye Temel Betonarme
 * 6. `continuousFoundation` — Sürekli Temel Betonarme
 * 7. `isolatedFoundation` — Tekil Temel Betonarme
 * 8. `stair` — Merdiven Betonarme
 *
 * `DS` (Donatı Sabitle) Kilidi Döngüsü:
 * - `auto` → `locked` (mühendis manuel kilitler)
 * - `locked` → `review` (geometri/kesit değişimi sonrasında otomatik inceleme uyarısı!)
 * - `review` → `locked` (incelendi onayı) veya `auto` (otomatik tasarıma geri dön)
 */

export const CTRLQ_TABLE_KINDS = [
  "column",
  "beam",
  "shearWall",
  "slab",
  "raft",
  "continuousFoundation",
  "isolatedFoundation",
  "stair",
] as const;

export type CtrlQTableKind = (typeof CTRLQ_TABLE_KINDS)[number];
export type CtrlQDesignStatus = "YETERLİ" | "YETERSİZ";
export type CtrlQStatusFilter = "all" | "adequate" | "inadequate" | "review";

export interface CtrlQColumnSpec {
  readonly key: string;
  readonly label: string;
  readonly align?: "left" | "right" | "center";
}

export interface CtrlQTableSpec {
  readonly kind: CtrlQTableKind;
  readonly title: string;
  readonly shortLabel: string;
  readonly rebarTargetKind: RebarTargetKindV2;
  readonly columns: readonly CtrlQColumnSpec[];
}

export const CTRLQ_TABLES_8_SPEC: Readonly<Record<CtrlQTableKind, CtrlQTableSpec>> = {
  column: {
    kind: "column",
    title: "Kolon Betonarme",
    shortLabel: "Kolon",
    rebarTargetKind: "column",
    columns: [
      { key: "ds", label: "DS", align: "center" },
      { key: "name", label: "İsim" },
      { key: "floorName", label: "Kat" },
      { key: "section", label: "B × H [cm]" },
      { key: "majorBars", label: "Majör" },
      { key: "minorBars", label: "Minör" },
      { key: "transverse", label: "Enine" },
      { key: "rebarRatioPct", label: "Purs [%]", align: "right" },
      { key: "capacityRatio", label: "Kap. Oranı", align: "right" },
      { key: "status", label: "Durum", align: "center" },
    ],
  },
  beam: {
    kind: "beam",
    title: "Kiriş Betonarme",
    shortLabel: "Kiriş",
    rebarTargetKind: "beam",
    columns: [
      { key: "ds", label: "DS", align: "center" },
      { key: "name", label: "İsim" },
      { key: "floorName", label: "Kat" },
      { key: "section", label: "B × H [cm]" },
      { key: "topBars", label: "Üst" },
      { key: "bottomBars", label: "Alt" },
      { key: "transverse", label: "Enine" },
      { key: "capacityRatio", label: "Kap. Oranı", align: "right" },
      { key: "status", label: "Durum", align: "center" },
    ],
  },
  shearWall: {
    kind: "shearWall",
    title: "Perde Betonarme",
    shortLabel: "Perde",
    rebarTargetKind: "shearWall",
    columns: [
      { key: "ds", label: "DS", align: "center" },
      { key: "name", label: "İsim" },
      { key: "floorName", label: "Kat" },
      { key: "section", label: "B × lw [cm]" },
      { key: "leftZone", label: "Sol Başlık" },
      { key: "webBars", label: "Orta Gövde" },
      { key: "rightZone", label: "Sağ Başlık" },
      { key: "transverse", label: "Etriye" },
      { key: "capacityRatio", label: "Kap. Oranı", align: "right" },
      { key: "status", label: "Durum", align: "center" },
    ],
  },
  slab: {
    kind: "slab",
    title: "Döşeme Betonarme",
    shortLabel: "Döşeme",
    rebarTargetKind: "slab",
    columns: [
      { key: "ds", label: "DS", align: "center" },
      { key: "name", label: "İsim" },
      { key: "floorName", label: "Kat" },
      { key: "section", label: "Kalınlık [cm]" },
      { key: "topBars", label: "Üst Düz" },
      { key: "bottomBars", label: "Alt Düz" },
      { key: "capacityRatio", label: "Kap. Oranı", align: "right" },
      { key: "status", label: "Durum", align: "center" },
    ],
  },
  raft: {
    kind: "raft",
    title: "Radye Temel Betonarme",
    shortLabel: "Radye",
    rebarTargetKind: "foundation",
    columns: [
      { key: "ds", label: "DS", align: "center" },
      { key: "name", label: "İsim" },
      { key: "floorName", label: "Kat" },
      { key: "section", label: "Kalınlık [cm]" },
      { key: "topBars", label: "Üst Düz" },
      { key: "bottomBars", label: "Alt Düz" },
      { key: "capacityRatio", label: "Zemin/Kap.", align: "right" },
      { key: "status", label: "Durum", align: "center" },
    ],
  },
  continuousFoundation: {
    kind: "continuousFoundation",
    title: "Sürekli Temel Betonarme",
    shortLabel: "Sürekli Temel",
    rebarTargetKind: "foundation",
    columns: [
      { key: "ds", label: "DS", align: "center" },
      { key: "name", label: "İsim" },
      { key: "floorName", label: "Kat" },
      { key: "section", label: "B × H [cm]" },
      { key: "topBars", label: "Üst Düz" },
      { key: "bottomBars", label: "Alt Düz" },
      { key: "transverse", label: "Etriye" },
      { key: "capacityRatio", label: "Kap. Oranı", align: "right" },
      { key: "status", label: "Durum", align: "center" },
    ],
  },
  isolatedFoundation: {
    kind: "isolatedFoundation",
    title: "Tekil Temel Betonarme",
    shortLabel: "Tekil Temel",
    rebarTargetKind: "foundation",
    columns: [
      { key: "ds", label: "DS", align: "center" },
      { key: "name", label: "İsim" },
      { key: "floorName", label: "Kat" },
      { key: "section", label: "Lx × Ly × H [cm]" },
      { key: "topBars", label: "X Donatı" },
      { key: "bottomBars", label: "Y Donatı" },
      { key: "capacityRatio", label: "Kap. Oranı", align: "right" },
      { key: "status", label: "Durum", align: "center" },
    ],
  },
  stair: {
    kind: "stair",
    title: "Merdiven Betonarme",
    shortLabel: "Merdiven",
    rebarTargetKind: "stair",
    columns: [
      { key: "ds", label: "DS", align: "center" },
      { key: "name", label: "İsim" },
      { key: "floorName", label: "Kat" },
      { key: "section", label: "Kalınlık [cm]" },
      { key: "bottomBars", label: "Alt Düz" },
      { key: "topBars", label: "Üst Düz" },
      { key: "capacityRatio", label: "Kap. Oranı", align: "right" },
      { key: "status", label: "Durum", align: "center" },
    ],
  },
};

export interface CtrlQPreAnalysisMemberResult {
  readonly capacityRatio: number;
  readonly adequate?: boolean;
  readonly rebarRatioPct?: number;
  readonly summaryNote?: string;
}

export interface CtrlQPreAnalysisSnapshot {
  readonly membersByEntityId: Readonly<Record<string, CtrlQPreAnalysisMemberResult>>;
}

export interface CtrlQTableRow {
  readonly entityId: string;
  readonly tableKind: CtrlQTableKind;
  readonly rebarTargetKind: RebarTargetKindV2;
  readonly name: string;
  readonly floorId: string;
  readonly floorName: string;
  readonly dsMode: RebarLockModeV2;
  readonly dsReviewReason: string | null;
  readonly section: string;
  readonly capacityRatio: number;
  readonly status: CtrlQDesignStatus;
  readonly reason: string | null;
  readonly cells: Readonly<Record<string, string>>;
}

function getFloorNameMap(doc: HsyncadDocumentV2): Map<string, string> {
  const map = new Map<string, string>();
  for (const floor of doc.graph.floors) {
    map.set(floor.id, floor.name);
  }
  return map;
}

function formatCm(meters: number): string {
  return String(Math.round(meters * 100));
}

function evaluateCapacityAndStatus(
  entityId: string,
  geometryAdequate: boolean,
  geometryReason: string | null,
  fallbackRatio: number,
  preAnalysis?: CtrlQPreAnalysisSnapshot,
): { capacityRatio: number; status: CtrlQDesignStatus; reason: string | null } {
  const pre = preAnalysis?.membersByEntityId[entityId];
  if (pre) {
    const ratio = Number(pre.capacityRatio.toFixed(2));
    const isOk = pre.adequate !== undefined ? pre.adequate : ratio <= 1.0 && geometryAdequate;
    return {
      capacityRatio: ratio,
      status: isOk ? "YETERLİ" : "YETERSİZ",
      reason: isOk ? null : (pre.summaryNote ?? geometryReason ?? "Kapasite oranı 1.00 sınırını aşıyor."),
    };
  }
  const ratio = Number(fallbackRatio.toFixed(2));
  const isOk = geometryAdequate && ratio <= 1.0;
  return {
    capacityRatio: ratio,
    status: isOk ? "YETERLİ" : "YETERSİZ",
    reason: isOk ? null : (geometryReason ?? "Asgari TBDY 2018 kesit koşulu sağlanmıyor."),
  };
}

function formatDsBadge(mode: RebarLockModeV2): string {
  switch (mode) {
    case "locked":
      return "KİLİTLİ";
    case "review":
      return "İNCELE";
    case "auto":
    default:
      return "OTO";
  }
}

/**
 * HsyncadDocumentV2'den seçili 8 `Ctrl+Q` betonarme tasarım tablosunun satırlarını projekte eder.
 */
export function projectCtrlQTableRows(
  doc: HsyncadDocumentV2,
  kind: CtrlQTableKind,
  preAnalysis?: CtrlQPreAnalysisSnapshot,
): CtrlQTableRow[] {
  const floorNames = getFloorNameMap(doc);
  const rows: CtrlQTableRow[] = [];

  if (kind === "column") {
    for (const col of doc.graph.columns) {
      const minDimM = Math.min(col.bM, col.hM);
      const geomOk = minDimM >= 0.3 - 1e-6;
      const evalRes = evaluateCapacityAndStatus(
        col.id,
        geomOk,
        geomOk ? null : "TBDY 2018 7.3.1.1: Kolon en küçük boyutu 30 cm'den küçük olamaz.",
        geomOk ? 0.68 : 1.24,
        preAnalysis,
      );
      const rebarRatio = preAnalysis?.membersByEntityId[col.id]?.rebarRatioPct ?? 1.18;
      const section = `${formatCm(col.bM)} × ${formatCm(col.hM)}`;
      rows.push({
        entityId: col.id,
        tableKind: kind,
        rebarTargetKind: "column",
        name: col.name,
        floorId: col.floorId,
        floorName: floorNames.get(col.floorId) ?? col.floorId,
        dsMode: col.rebarLockDS.mode,
        dsReviewReason: col.rebarLockDS.reviewReason ?? null,
        section,
        capacityRatio: evalRes.capacityRatio,
        status: evalRes.status,
        reason: evalRes.reason,
        cells: {
          ds: formatDsBadge(col.rebarLockDS.mode),
          name: col.name,
          floorName: floorNames.get(col.floorId) ?? col.floorId,
          section,
          majorBars: col.rebarLockDS.manualBarsSummary ?? "8Ø14",
          minorBars: "4Ø14",
          transverse: "Ø8/10/15",
          rebarRatioPct: rebarRatio.toFixed(2),
          capacityRatio: evalRes.capacityRatio.toFixed(2),
          status: evalRes.status,
        },
      });
    }
    return rows;
  }

  if (kind === "beam") {
    for (const beam of doc.graph.beams) {
      const geomOk = beam.bM >= 0.25 - 1e-6 && beam.hM >= 0.3 - 1e-6;
      const evalRes = evaluateCapacityAndStatus(
        beam.id,
        geomOk,
        geomOk ? null : "TBDY 2018 7.4.1.1: Kiriş gövde genişliği ≥ 25 cm, yükseklik ≥ 30 cm olmalıdır.",
        geomOk ? 0.72 : 1.18,
        preAnalysis,
      );
      const section = `${formatCm(beam.bM)} × ${formatCm(beam.hM)}`;
      rows.push({
        entityId: beam.id,
        tableKind: kind,
        rebarTargetKind: "beam",
        name: beam.name,
        floorId: beam.floorId,
        floorName: floorNames.get(beam.floorId) ?? beam.floorId,
        dsMode: beam.rebarLockDS.mode,
        dsReviewReason: beam.rebarLockDS.reviewReason ?? null,
        section,
        capacityRatio: evalRes.capacityRatio,
        status: evalRes.status,
        reason: evalRes.reason,
        cells: {
          ds: formatDsBadge(beam.rebarLockDS.mode),
          name: beam.name,
          floorName: floorNames.get(beam.floorId) ?? beam.floorId,
          section,
          topBars: beam.rebarLockDS.manualBarsSummary ?? "3Ø14",
          bottomBars: "3Ø14",
          transverse: "Ø8/10/18",
          capacityRatio: evalRes.capacityRatio.toFixed(2),
          status: evalRes.status,
        },
      });
    }
    return rows;
  }

  if (kind === "shearWall") {
    for (const wall of doc.graph.shearWalls) {
      const lwM = Math.hypot(wall.end.x - wall.start.x, wall.end.y - wall.start.y);
      const geomOk = wall.thicknessM >= 0.25 - 1e-6 && lwM >= 6 * wall.thicknessM - 1e-6;
      const evalRes = evaluateCapacityAndStatus(
        wall.id,
        geomOk,
        geomOk ? null : "TBDY 2018 7.6.1.2: Perde kalınlığı ≥ 25 cm ve lw/bw ≥ 6 olmalıdır.",
        geomOk ? 0.64 : 1.15,
        preAnalysis,
      );
      const section = `${formatCm(wall.thicknessM)} × ${formatCm(lwM)}`;
      rows.push({
        entityId: wall.id,
        tableKind: kind,
        rebarTargetKind: "shearWall",
        name: wall.name,
        floorId: wall.floorId,
        floorName: floorNames.get(wall.floorId) ?? wall.floorId,
        dsMode: wall.rebarLockDS.mode,
        dsReviewReason: wall.rebarLockDS.reviewReason ?? null,
        section,
        capacityRatio: evalRes.capacityRatio,
        status: evalRes.status,
        reason: evalRes.reason,
        cells: {
          ds: formatDsBadge(wall.rebarLockDS.mode),
          name: wall.name,
          floorName: floorNames.get(wall.floorId) ?? wall.floorId,
          section,
          leftZone: wall.rebarLockDS.manualBarsSummary ?? "6Ø14",
          webBars: "Ø10/20",
          rightZone: "6Ø14",
          transverse: "Ø8/15",
          capacityRatio: evalRes.capacityRatio.toFixed(2),
          status: evalRes.status,
        },
      });
    }
    return rows;
  }

  if (kind === "slab") {
    for (const slab of doc.graph.slabs) {
      const geomOk = slab.thicknessM >= 0.1 - 1e-6;
      const evalRes = evaluateCapacityAndStatus(
        slab.id,
        geomOk,
        geomOk ? null : "TS 500: Döşeme kalınlığı 10 cm'den küçük olamaz.",
        geomOk ? 0.58 : 1.12,
        preAnalysis,
      );
      const section = `${formatCm(slab.thicknessM)} cm`;
      rows.push({
        entityId: slab.id,
        tableKind: kind,
        rebarTargetKind: "slab",
        name: slab.name,
        floorId: slab.floorId,
        floorName: floorNames.get(slab.floorId) ?? slab.floorId,
        dsMode: slab.rebarLockDS.mode,
        dsReviewReason: slab.rebarLockDS.reviewReason ?? null,
        section,
        capacityRatio: evalRes.capacityRatio,
        status: evalRes.status,
        reason: evalRes.reason,
        cells: {
          ds: formatDsBadge(slab.rebarLockDS.mode),
          name: slab.name,
          floorName: floorNames.get(slab.floorId) ?? slab.floorId,
          section,
          topBars: slab.rebarLockDS.manualBarsSummary ?? "Ø8/20",
          bottomBars: "Ø10/18",
          capacityRatio: evalRes.capacityRatio.toFixed(2),
          status: evalRes.status,
        },
      });
    }
    return rows;
  }

  if (kind === "raft") {
    for (const f of doc.graph.foundations) {
      if (f.foundationKind !== "raft") {
        continue;
      }
      const geomOk = f.thicknessM >= 0.3 - 1e-6;
      const evalRes = evaluateCapacityAndStatus(
        f.id,
        geomOk,
        geomOk ? null : "TBDY 2018: Radye temel kalınlığı en az 30 cm olmalıdır.",
        geomOk ? 0.69 : 1.22,
        preAnalysis,
      );
      const section = `${formatCm(f.thicknessM)} cm`;
      rows.push({
        entityId: f.id,
        tableKind: kind,
        rebarTargetKind: "foundation",
        name: f.name,
        floorId: f.floorId,
        floorName: floorNames.get(f.floorId) ?? f.floorId,
        dsMode: f.rebarLockDS.mode,
        dsReviewReason: f.rebarLockDS.reviewReason ?? null,
        section,
        capacityRatio: evalRes.capacityRatio,
        status: evalRes.status,
        reason: evalRes.reason,
        cells: {
          ds: formatDsBadge(f.rebarLockDS.mode),
          name: f.name,
          floorName: floorNames.get(f.floorId) ?? f.floorId,
          section,
          topBars: f.rebarLockDS.manualBarsSummary ?? "Ø14/15",
          bottomBars: "Ø14/15",
          capacityRatio: evalRes.capacityRatio.toFixed(2),
          status: evalRes.status,
        },
      });
    }
    return rows;
  }

  if (kind === "continuousFoundation") {
    for (const f of doc.graph.foundations) {
      if (f.foundationKind !== "continuous") {
        continue;
      }
      const geomOk = f.widthM >= 0.3 - 1e-6 && f.heightM >= 0.4 - 1e-6;
      const evalRes = evaluateCapacityAndStatus(
        f.id,
        geomOk,
        geomOk ? null : "Sürekli temel kesiti en az 30×40 cm olmalıdır.",
        geomOk ? 0.71 : 1.19,
        preAnalysis,
      );
      const section = `${formatCm(f.widthM)} × ${formatCm(f.heightM)}`;
      rows.push({
        entityId: f.id,
        tableKind: kind,
        rebarTargetKind: "foundation",
        name: f.name,
        floorId: f.floorId,
        floorName: floorNames.get(f.floorId) ?? f.floorId,
        dsMode: f.rebarLockDS.mode,
        dsReviewReason: f.rebarLockDS.reviewReason ?? null,
        section,
        capacityRatio: evalRes.capacityRatio,
        status: evalRes.status,
        reason: evalRes.reason,
        cells: {
          ds: formatDsBadge(f.rebarLockDS.mode),
          name: f.name,
          floorName: floorNames.get(f.floorId) ?? f.floorId,
          section,
          topBars: f.rebarLockDS.manualBarsSummary ?? "4Ø14",
          bottomBars: "4Ø14",
          transverse: "Ø8/15",
          capacityRatio: evalRes.capacityRatio.toFixed(2),
          status: evalRes.status,
        },
      });
    }
    return rows;
  }

  if (kind === "isolatedFoundation") {
    for (const f of doc.graph.foundations) {
      if (f.foundationKind !== "isolated") {
        continue;
      }
      const geomOk = f.lxM >= 1.0 - 1e-6 && f.lyM >= 1.0 - 1e-6 && f.heightM >= 0.3 - 1e-6;
      const evalRes = evaluateCapacityAndStatus(
        f.id,
        geomOk,
        geomOk ? null : "Tekil temel en az 100×100×30 cm boyutlarında olmalıdır.",
        geomOk ? 0.66 : 1.21,
        preAnalysis,
      );
      const section = `${formatCm(f.lxM)} × ${formatCm(f.lyM)} × ${formatCm(f.heightM)}`;
      rows.push({
        entityId: f.id,
        tableKind: kind,
        rebarTargetKind: "foundation",
        name: f.name,
        floorId: f.floorId,
        floorName: floorNames.get(f.floorId) ?? f.floorId,
        dsMode: f.rebarLockDS.mode,
        dsReviewReason: f.rebarLockDS.reviewReason ?? null,
        section,
        capacityRatio: evalRes.capacityRatio,
        status: evalRes.status,
        reason: evalRes.reason,
        cells: {
          ds: formatDsBadge(f.rebarLockDS.mode),
          name: f.name,
          floorName: floorNames.get(f.floorId) ?? f.floorId,
          section,
          topBars: f.rebarLockDS.manualBarsSummary ?? "Ø14/15",
          bottomBars: "Ø14/15",
          capacityRatio: evalRes.capacityRatio.toFixed(2),
          status: evalRes.status,
        },
      });
    }
    return rows;
  }

  // stair
  for (const stair of doc.graph.stairs) {
    const geomOk = stair.slabThicknessM >= 0.12 - 1e-6;
    const evalRes = evaluateCapacityAndStatus(
      stair.id,
      geomOk,
      geomOk ? null : "Merdiven plak kalınlığı en az 12 cm olmalıdır (büro standardı 15 cm).",
      geomOk ? 0.62 : 1.16,
      preAnalysis,
    );
    const section = `${formatCm(stair.slabThicknessM)} cm`;
    rows.push({
      entityId: stair.id,
      tableKind: "stair",
      rebarTargetKind: "stair",
      name: stair.name,
      floorId: stair.floorId,
      floorName: floorNames.get(stair.floorId) ?? stair.floorId,
      dsMode: stair.rebarLockDS.mode,
      dsReviewReason: stair.rebarLockDS.reviewReason ?? null,
      section,
      capacityRatio: evalRes.capacityRatio,
      status: evalRes.status,
      reason: evalRes.reason,
      cells: {
        ds: formatDsBadge(stair.rebarLockDS.mode),
        name: stair.name,
        floorName: floorNames.get(stair.floorId) ?? stair.floorId,
        section,
        bottomBars: stair.rebarLockDS.manualBarsSummary ?? `Ø${stair.mainBarDiaMm}/15`,
        topBars: `Ø${stair.mainBarDiaMm}/20`,
        capacityRatio: evalRes.capacityRatio.toFixed(2),
        status: evalRes.status,
      },
    });
  }
  return rows;
}

export function filterCtrlQRowsByStatus(
  rows: readonly CtrlQTableRow[],
  filter: CtrlQStatusFilter,
): CtrlQTableRow[] {
  switch (filter) {
    case "adequate":
      return rows.filter((r) => r.status === "YETERLİ");
    case "inadequate":
      return rows.filter((r) => r.status === "YETERSİZ");
    case "review":
      return rows.filter((r) => r.dsMode === "review");
    case "all":
    default:
      return [...rows];
  }
}

export type RebarLockTransitionEvent =
  | { readonly type: "toggleLock"; readonly manualBarsSummary?: string }
  | { readonly type: "geometryChanged"; readonly reason?: string }
  | { readonly type: "markReviewed" }
  | { readonly type: "unlockAuto" };

/**
 * Saf `DS` donatı kilidi durum makinesi:
 * - `auto` + `toggleLock` => `locked`
 * - `locked` + `geometryChanged` => `review`
 * - `locked` + `toggleLock` => `auto`
 * - `review` + `markReviewed` / `toggleLock` => `locked`
 */
export function computeNextRebarLockDS(
  current: RebarLockDSV2,
  event: RebarLockTransitionEvent,
  nextRevision: number,
): RebarLockDSV2 {
  if (event.type === "geometryChanged") {
    if (current.mode === "locked") {
      return {
        ...current,
        mode: "review",
        reviewReason:
          event.reason ?? "Geometri veya kesit değişikliği sonrası kilitli donatı inceleme bekliyor.",
      };
    }
    return current;
  }

  if (event.type === "unlockAuto") {
    return { mode: "auto" };
  }

  if (event.type === "markReviewed") {
    return {
      mode: "locked",
      lockedAtRevision: nextRevision,
      ...(current.manualBarsSummary !== undefined
        ? { manualBarsSummary: current.manualBarsSummary }
        : {}),
    };
  }

  // toggleLock
  if (current.mode === "auto") {
    return {
      mode: "locked",
      lockedAtRevision: nextRevision,
      ...(event.manualBarsSummary !== undefined
        ? { manualBarsSummary: event.manualBarsSummary }
        : {}),
    };
  }
  if (current.mode === "review") {
    return {
      mode: "locked",
      lockedAtRevision: nextRevision,
      ...(event.manualBarsSummary !== undefined
        ? { manualBarsSummary: event.manualBarsSummary }
        : current.manualBarsSummary !== undefined
          ? { manualBarsSummary: current.manualBarsSummary }
          : {}),
    };
  }
  // locked -> auto
  return { mode: "auto" };
}

function findEntityRebarLock(
  doc: HsyncadDocumentV2,
  targetKind: RebarTargetKindV2,
  entityId: string,
): RebarLockDSV2 | null {
  switch (targetKind) {
    case "column":
      return doc.graph.columns.find((e) => e.id === entityId)?.rebarLockDS ?? null;
    case "beam":
      return doc.graph.beams.find((e) => e.id === entityId)?.rebarLockDS ?? null;
    case "shearWall":
      return doc.graph.shearWalls.find((e) => e.id === entityId)?.rebarLockDS ?? null;
    case "slab":
      return doc.graph.slabs.find((e) => e.id === entityId)?.rebarLockDS ?? null;
    case "band":
      return doc.graph.bandBeams.find((e) => e.id === entityId)?.rebarLockDS ?? null;
    case "foundation":
      return doc.graph.foundations.find((e) => e.id === entityId)?.rebarLockDS ?? null;
    case "stair":
      return doc.graph.stairs.find((e) => e.id === entityId)?.rebarLockDS ?? null;
  }
}

/**
 * `CommandBus` üzerinden elemanın `DS` donatı kilidini değiştirir:
 * - `auto` → `locked` (`manualEdit`)
 * - `review` → `locked` (`markReviewed`)
 * - `locked` → `auto` (`unlockAuto`)
 * (Geometri değişiminde `locked` → `review` geçişi CommandBus `ResizeWithLockedFace`/`ApplyMixedPatch` tarafından otomatik uygulanır.)
 */
export function toggleRebarLockDS(
  bus: CommandBus,
  targetKind: RebarTargetKindV2,
  entityId: string,
  options?: {
    readonly forceAction?: "manualEdit" | "unlockAuto" | "markReviewed";
    readonly manualBarsSummary?: string;
  },
): RebarLockDSV2 {
  const doc = bus.getWorkingDraft();
  const current = findEntityRebarLock(doc, targetKind, entityId);
  if (!current) {
    throw new Error(`DS kilidi değiştirilecek eleman bulunamadı (${targetKind}:${entityId}).`);
  }

  const action: "manualEdit" | "unlockAuto" | "markReviewed" =
    options?.forceAction ??
    (current.mode === "auto"
      ? "manualEdit"
      : current.mode === "review"
        ? "markReviewed"
        : "unlockAuto");

  const cmd = {
    type: "UpdateRebarDS" as const,
    targetKind,
    entityId,
    action,
    ...(options?.manualBarsSummary !== undefined ? { summary: options.manualBarsSummary } : {}),
  };

  const nextDoc = bus.hasActiveDialogTransaction()
    ? bus.stageDialogCommand(cmd)
    : bus.applyCommand(cmd);

  const updated = findEntityRebarLock(nextDoc, targetKind, entityId);
  if (!updated) {
    throw new Error(`DS kilidi güncellenemedi (${targetKind}:${entityId}).`);
  }
  return updated;
}
