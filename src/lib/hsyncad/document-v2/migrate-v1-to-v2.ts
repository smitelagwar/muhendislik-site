import type { CadModel, ElementConnections, Point } from "../model";
import type { PhysicalObject, Source as V1Source, StructuralProject, Value as V1Value } from "../structural/project-schema";
import type { IdeElement, IdeProject } from "../ide-import";
import { computeDocumentHashes, sha256Hex } from "./hashes";
import { EXACT_TF_TO_KN } from "./units-4layer";
import {
  CONCRETE_GRADE_CATALOG,
  createEmptyDocumentV2,
  createShearWallOpeningV2,
  createStandardConcreteMaterialV2,
  createStandardSteelMaterialV2,
  knownFact,
  unknownFact,
  type AxisEntityV2,
  type BandBeamEntityV2,
  type BeamEndConnectionV2,
  type BeamEntityV2,
  type ColumnEntityV2,
  type ConcreteGradeV2,
  type DraftingItemV2,
  type Fact,
  type FloorV2,
  type FoundationEntityV2,
  type HsyncadDocumentV2,
  type HorizontalOpeningEntityV2,
  type KnownFactSource,
  type LoadEntityV2,
  type MaterialV2,
  type MemberAlignV2,
  type MigrationConflictV2,
  type OpeningEntityV2,
  type PartitionWallEntityV2,
  type RaftFoundationV2,
  type ShearWallEntityV2,
  type SlabEntityV2,
  type StairEntityV2,
} from "./types";

/**
 * Kayıpsız & İdempotent v1 -> v2 Göç Çekirdeği
 *
 * CadModel v1 + StructuralProject v1 + IdeProject kaynaklarını tek yazma sahipli
 * HsyncadDocumentV2 belgesine mutasyonsuz dönüştürür; bozuk şablon malzemelerini
 * (C25 B420C TEST / γ=2.70) ve fiziksel çelişkileri açıkça raporlar.
 */

export interface MigrateV1ToV2Options {
  structuralProject?: StructuralProject;
  ideProject?: IdeProject;
}

export interface MigrationReportV2 {
  corruptedTemplateMaterialDetected: boolean;
  warnings: string[];
  conflicts: MigrationConflictV2[];
  unknownFacts: string[];
  migratedCounts: {
    floors: number;
    materials: number;
    axes: number;
    columns: number;
    beams: number;
    bandBeams: number;
    shearWalls: number;
    partitionWalls: number;
    slabs: number;
    foundations: number;
    stairs: number;
    openings: number;
    loads: number;
    drafting: number;
  };
}

export interface MigrationResultV2 {
  document: HsyncadDocumentV2;
  report: MigrationReportV2;
}

function mapV1Source(source: V1Source): KnownFactSource {
  switch (source) {
    case "user_input":
      return "user";
    case "native_decoded":
      return "native";
    case "reference_document_input":
      return "document";
    case "computed":
      return "computed";
    case "derived":
      return "derived";
    case "unknown":
      return "document";
  }
}

function v1NumberToFact(v: V1Value | undefined): Fact<number> {
  if (!v || v.value === null || typeof v.value !== "number" || !Number.isFinite(v.value)) {
    return unknownFact<number>("document");
  }
  return knownFact(v.value, mapV1Source(v.source), "accepted", v.evidence ? [v.evidence] : []);
}

function v1StringToFact<T extends string>(v: V1Value | undefined, allowed: readonly T[]): Fact<T> {
  if (!v || typeof v.value !== "string" || !allowed.includes(v.value as T)) {
    return unknownFact<T>("document");
  }
  return knownFact(v.value as T, mapV1Source(v.source), "accepted", v.evidence ? [v.evidence] : []);
}

function normalizeConcreteGrade(raw: string | null | undefined, fckMpa?: number | null): ConcreteGradeV2 | undefined {
  const token = (raw ?? "").toUpperCase();
  if (token.includes("C50") || fckMpa === 50) return "C50/60";
  if (token.includes("C45") || fckMpa === 45) return "C45/55";
  if (token.includes("C40") || fckMpa === 40) return "C40/50";
  if (token.includes("C35") || fckMpa === 35) return "C35/45";
  if (token.includes("C30") || fckMpa === 30) return "C30/37";
  if (token.includes("C25") || fckMpa === 25) return "C25/30";
  if (token.includes("C20") || fckMpa === 20) return "C20/25";
  return undefined;
}

function mapAlign(alignment?: "center" | "left" | "right"): MemberAlignV2 {
  if (alignment === "left") return "topOrLeftFace";
  if (alignment === "right") return "bottomOrRightFace";
  return "center";
}

function mapBeamConnection(
  binding: ElementConnections["start"] | ElementConnections["end"] | undefined,
): BeamEndConnectionV2 | null {
  if (!binding) return null;
  if (binding.kind === "column") {
    return { kind: "column", entityId: binding.id };
  }
  if (binding.kind === "member") {
    return { kind: "beam", entityId: binding.id, t: binding.t };
  }
  return null;
}

function isCorruptedConcreteTemplate(name: string, unitWeightTfM3?: number | null): boolean {
  const upper = name.toUpperCase();
  const hasTestMarker = upper.includes("C25 B420C TEST") || (upper.includes("TEST") && upper.includes("C25"));
  const hasAbnormalGamma =
    typeof unitWeightTfM3 === "number" &&
    Number.isFinite(unitWeightTfM3) &&
    Math.abs(unitWeightTfM3 - 2.5) > 0.08;
  return hasTestMarker || hasAbnormalGamma;
}

const VALID_EXPOSURE_CLASSES: ReadonlySet<string> = new Set([
  "XO", "X0",
  "XC1", "XC2", "XC3", "XC4",
  "XS1", "XS2", "XS3",
  "XD1", "XD2", "XD3",
  "XF1", "XF2", "XF3", "XF4",
  "XA1", "XA2", "XA3",
]);

function stripClosingVertex(points: readonly Point[]): Point[] {
  if (points.length > 2) {
    const first = points[0]!;
    const last = points[points.length - 1]!;
    if (Math.hypot(first.x - last.x, first.y - last.y) < 1e-8) {
      return points.slice(0, -1).map((p) => ({ x: p.x, y: p.y }));
    }
  }
  return points.map((p) => ({ x: p.x, y: p.y }));
}

function pointToSegmentDistance2D(p: Point, a: Point, b: Point): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lenSq = dx * dx + dy * dy;
  if (lenSq < 1e-12) {
    return Math.hypot(p.x - a.x, p.y - a.y);
  }
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / lenSq));
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
}

function computePolygonMinEdgeClearanceM(
  holeContour: readonly Point[],
  outerContour: readonly Point[],
): number {
  if (holeContour.length < 3 || outerContour.length < 3) return 0;
  let minDist = Number.POSITIVE_INFINITY;
  for (const p of holeContour) {
    for (let i = 0; i < outerContour.length; i++) {
      const a = outerContour[i]!;
      const b = outerContour[(i + 1) % outerContour.length]!;
      const d = pointToSegmentDistance2D(p, a, b);
      if (d < minDist) minDist = d;
    }
  }
  for (const p of outerContour) {
    for (let i = 0; i < holeContour.length; i++) {
      const a = holeContour[i]!;
      const b = holeContour[(i + 1) % holeContour.length]!;
      const d = pointToSegmentDistance2D(p, a, b);
      if (d < minDist) minDist = d;
    }
  }
  if (!Number.isFinite(minDist)) return 0;
  return minDist === 0 ? 0 : Math.max(0, minDist);
}

function cloneFactOrUnknown(fact: Fact<number>, fallbackSource: KnownFactSource): Fact<number> {
  if (fact.state === "known") {
    return knownFact(fact.value, fact.source, fact.decision, fact.evidenceRefs);
  }
  return unknownFact<number>(fallbackSource);
}

function deriveDeterministicDocumentId(
  cad: CadModel,
  structural?: StructuralProject,
  ide?: IdeProject,
): string {
  if (structural?.projectId.trim()) {
    return structural.projectId.trim();
  }
  const seed = [
    cad.name,
    cad.floors.map((f) => `${f.id}:${f.elevation}:${f.height}`).join("|"),
    cad.elements.map((e) => `${e.id}:${e.type}`).join("|"),
    ide?.filename ?? "",
  ].join("##");
  return `v2-${sha256Hex(seed).slice(0, 16)}`;
}

export function migrateCadModelV1ToDocumentV2(
  cad: CadModel,
  options: MigrateV1ToV2Options = {},
): MigrationResultV2 {
  const structural = options.structuralProject ?? cad.structural;
  const ide = options.ideProject ?? cad.ideImport?.source;

  const warnings: string[] = [];
  const conflicts: MigrationConflictV2[] = [];
  const unknownFacts: string[] = [];
  let corruptedTemplateMaterialDetected = false;

  const documentId = deriveDeterministicDocumentId(cad, structural, ide);
  const doc = createEmptyDocumentV2({
    documentId,
    name: cad.name,
  });
  doc.provenance = {
    createdFrom: "v1_migration",
    adrVersion: "ADR-060",
  };

  // 1. Katlar
  const floors: FloorV2[] = cad.floors.map((f, index) => ({
    id: f.id,
    nativeId: null,
    name: f.name,
    index,
    elevationM: f.elevation,
    heightM: f.height,
    architecturalOffsetM: f.architecturalOffset ?? 0,
    isRigidX: false,
    isRigidY: false,
    isBasement: f.elevation < 0,
    isElevatorMachineRoom: false,
    liveLoadParticipationN: unknownFact<number>("document"),
  }));

  const floorIdSet = new Set(floors.map((f) => f.id));
  if (ide) {
    for (const ideFloor of ide.floors) {
      if (!floorIdSet.has(ideFloor.id)) {
        floorIdSet.add(ideFloor.id);
        floors.push({
          id: ideFloor.id,
          nativeId: null,
          name: ideFloor.name,
          index: floors.length,
          elevationM: ideFloor.elevation,
          heightM: ideFloor.height,
          architecturalOffsetM: 0,
          isRigidX: false,
          isRigidY: false,
          isBasement: ideFloor.elevation < 0,
          isElevatorMachineRoom: false,
          liveLoadParticipationN: unknownFact<number>("native"),
        });
      }
    }
  }
  doc.graph.floors = floors;

  // 2. Malzemeler + Bozuk C25 B420C TEST (γ=2.70) algılama + çelişki denetimi
  const materials: MaterialV2[] = [];
  for (const m of cad.materials) {
    const kind: "concrete" | "steel" = m.kind ?? (m.fykMpa && !m.fckMpa ? "steel" : "concrete");
    if (kind === "concrete") {
      const grade = normalizeConcreteGrade(m.name, m.fckMpa) ?? "C25/30";
      const catalog = CONCRETE_GRADE_CATALOG[grade];
      const corrupted = isCorruptedConcreteTemplate(m.name, m.unitWeightTfM3);
      if (corrupted) {
        corruptedTemplateMaterialDetected = true;
        const gammaLabel =
          typeof m.unitWeightTfM3 === "number" ? m.unitWeightTfM3.toFixed(2) : "bilinmiyor";
        warnings.push(
          `Bozuk şablon malzemesi algılandı: "${m.name}" (γ=${gammaLabel} tf/m³). Standart C25/30 (γ=2.50 tf/m³) ile değiştirilmelidir.`,
        );
      }
      const gammaTf = m.unitWeightTfM3 ?? catalog.unitWeightTfM3;
      const mat: MaterialV2 = {
        id: m.id,
        name: m.name,
        kind: "concrete",
        concreteGrade: grade,
        fckMpa: knownFact(m.fckMpa ?? catalog.fckMpa, "document", "accepted"),
        fykMpa: knownFact(0, "document", "accepted"),
        elasticModulusMpa: knownFact(m.elasticModulusMpa ?? catalog.elasticModulusMpa, "document", "accepted"),
        poisson: knownFact(catalog.poisson, "document", "accepted"),
        unitWeightTfM3: knownFact(gammaTf, "document", "accepted"),
        unitWeightKnM3: knownFact(gammaTf * EXACT_TF_TO_KN, "document", "accepted"),
        k1Factor: knownFact(catalog.k1Factor, "document", "accepted"),
        isCatalogLocked: !corrupted,
        ...(corrupted ? { isCorruptedTemplate: true } : {}),
      };
      materials.push(mat);
    } else {
      const rebarGrade = m.fykMpa === 500 || m.name.toUpperCase().includes("500") ? "B500C" : "B420C";
      materials.push(createStandardSteelMaterialV2(rebarGrade, m.id, "document"));
    }
  }

  if (ide?.materials) {
    for (const im of ide.materials) {
      if (im.kind === "concrete" && isCorruptedConcreteTemplate(im.name, im.unitWeightTfM3)) {
        corruptedTemplateMaterialDetected = true;
        warnings.push(
          `IDE kaynağında bozuk şablon malzemesi algılandı: "${im.name}" (γ=${im.unitWeightTfM3.toFixed(2)} tf/m³).`,
        );
      }
    }
  }

  if (!materials.some((m) => m.kind === "concrete")) {
    materials.unshift(createStandardConcreteMaterialV2("C25/30", "mat-c25", "document"));
  }
  if (!materials.some((m) => m.kind === "steel")) {
    materials.push(createStandardSteelMaterialV2("B420C", "mat-b420c", "document"));
  }
  doc.graph.materials = materials;

  const primaryConcrete = materials.find((m) => m.kind === "concrete")!;
  const defaultMaterialId = primaryConcrete.id;

  // CadModel vs StructuralProject beton sınıfı çelişki kontrolü
  if (structural) {
    const structGradeRaw = structural.settings.concreteGrade.value;
    if (typeof structGradeRaw === "string") {
      const structGrade = normalizeConcreteGrade(structGradeRaw);
      const cadGrade = primaryConcrete.concreteGrade;
      if (structGrade && cadGrade && structGrade !== cadGrade) {
        conflicts.push({
          id: `conflict-concrete-grade-${primaryConcrete.id}`,
          fieldPath: "materials.concrete.grade",
          sourceA: `CadModel(${primaryConcrete.name})`,
          valueA: cadGrade,
          sourceB: `StructuralProject(${structural.settings.concreteGrade.source})`,
          valueB: structGrade,
          severity: "blocking",
          resolved: false,
          note: `CadModel beton sınıfı (${cadGrade}) ile StructuralProject beton sınıfı (${structGrade}) uyuşmuyor; mühendis kararı gerekiyor.`,
        });
      }
    }
  }

  // 3. StructuralProject ayarları + IdeProject seismicSoil aktarımı (bit-özdeş!)
  const tbdy = doc.graph.analysisSettings.tabs.tbdySeismic;
  const fndSoil = doc.graph.analysisSettings.tabs.foundationSoil;

  if (structural) {
    const s = structural.settings;
    tbdy.sds = v1NumberToFact(s.sds);
    tbdy.sd1 = v1NumberToFact(s.sd1);
    tbdy.rCoefficientX = v1NumberToFact(s.r);
    tbdy.rCoefficientY = v1NumberToFact(s.r);
    tbdy.importanceI = v1NumberToFact(s.importance);
    tbdy.liveLoadParticipationN = v1NumberToFact(s.liveLoadParticipation);
    const soilClassFact = v1StringToFact(s.soilClass, ["ZA", "ZB", "ZC", "ZD", "ZE", "ZF"] as const);
    tbdy.soilClass = soilClassFact;
    fndSoil.soilClass = soilClassFact;
    fndSoil.qtKnM2 = v1NumberToFact(s.qt);
    fndSoil.koKnM3 = v1NumberToFact(s.subgrade);
    fndSoil.allowablePressureKnM2 = v1NumberToFact(s.allowablePressure);
    fndSoil.dryUnitWeightKnM3 = v1NumberToFact(s.dryUnitWeight);
    fndSoil.saturatedUnitWeightKnM3 = v1NumberToFact(s.saturatedUnitWeight);
    fndSoil.soilBehavior = v1StringToFact(s.soilBehavior, ["cohesive", "cohesionless"] as const);
    fndSoil.bearingCriterion = v1StringToFact(s.raftCriterion, ["average", "maximum"] as const);
    fndSoil.soilMethod = v1StringToFact(s.soilMethod, ["winkler", "coupled_winkler"] as const);
    if (s.raftEarthquake.value === "include" || s.raftEarthquake.value === "exclude") {
      fndSoil.includeEarthquake = knownFact(
        s.raftEarthquake.value === "include",
        mapV1Source(s.raftEarthquake.source),
        "accepted",
        s.raftEarthquake.evidence ? [s.raftEarthquake.evidence] : [],
      );
    }
    if (s.raftNegativeContact.value === "check") {
      fndSoil.checkNegativeContact = knownFact(
        true,
        mapV1Source(s.raftNegativeContact.source),
        "accepted",
        s.raftNegativeContact.evidence ? [s.raftNegativeContact.evidence] : [],
      );
    }
    if (s.interaction.value === "enabled" || s.interaction.value === "disabled") {
      fndSoil.soilStructureInteraction = knownFact(
        s.interaction.value === "enabled",
        mapV1Source(s.interaction.source),
        "accepted",
        s.interaction.evidence ? [s.interaction.evidence] : [],
      );
    }
  }

  if (ide?.seismicSoil) {
    const ss = ide.seismicSoil;
    if (tbdy.ss.state === "unknown" && ss.ss !== null && Number.isFinite(ss.ss)) {
      tbdy.ss = knownFact(ss.ss, "native", "accepted");
    }
    if (tbdy.s1.state === "unknown" && ss.s1 !== null && Number.isFinite(ss.s1)) {
      tbdy.s1 = knownFact(ss.s1, "native", "accepted");
    }
    if (tbdy.sds.state === "unknown" && ss.sds !== null && Number.isFinite(ss.sds)) {
      tbdy.sds = knownFact(ss.sds, "native", "accepted");
    }
    if (tbdy.sd1.state === "unknown" && ss.sd1 !== null && Number.isFinite(ss.sd1)) {
      tbdy.sd1 = knownFact(ss.sd1, "native", "accepted");
    }
    if (fndSoil.qtKnM2.state === "unknown" && ss.bearingCapacityQtTfM2 !== null && Number.isFinite(ss.bearingCapacityQtTfM2)) {
      fndSoil.qtKnM2 = knownFact(ss.bearingCapacityQtTfM2 * EXACT_TF_TO_KN, "native", "accepted");
    }
    if (fndSoil.koKnM3.state === "unknown" && ss.subgradeKoTfM3 !== null && Number.isFinite(ss.subgradeKoTfM3)) {
      fndSoil.koKnM3 = knownFact(ss.subgradeKoTfM3 * EXACT_TF_TO_KN, "native", "accepted");
    }
    if (tbdy.rCoefficientX.state === "unknown" && ss.rEntered !== null && Number.isFinite(ss.rEntered)) {
      tbdy.rCoefficientX = knownFact(ss.rEntered, "native", "accepted");
    }
    if (tbdy.rCoefficientY.state === "unknown" && ss.rEntered !== null && Number.isFinite(ss.rEntered)) {
      tbdy.rCoefficientY = knownFact(ss.rEntered, "native", "accepted");
    }
    if (tbdy.importanceI.state === "unknown" && ss.importanceI !== null && Number.isFinite(ss.importanceI)) {
      tbdy.importanceI = knownFact(ss.importanceI, "native", "accepted");
    }
    if (tbdy.liveLoadParticipationN.state === "unknown" && ss.liveLoadFactorN !== null && Number.isFinite(ss.liveLoadFactorN)) {
      tbdy.liveLoadParticipationN = knownFact(ss.liveLoadFactorN, "native", "accepted");
    }
    if (tbdy.spectrumId.state === "unknown" && typeof ss.spectrumId === "string" && ss.spectrumId.trim()) {
      tbdy.spectrumId = knownFact(ss.spectrumId.trim(), "native", "accepted");
    }
    if (tbdy.latitude.state === "unknown" && typeof ss.latitude === "number" && Number.isFinite(ss.latitude)) {
      tbdy.latitude = knownFact(ss.latitude, "native", "accepted");
    }
    if (tbdy.longitude.state === "unknown" && typeof ss.longitude === "number" && Number.isFinite(ss.longitude)) {
      tbdy.longitude = knownFact(ss.longitude, "native", "accepted");
    }
    const coverExposure = doc.graph.rcParameters.dialogs.coverExposure;
    if (coverExposure.exposureClass.state === "unknown" && typeof ss.exposureClass === "string") {
      const normalizedExposure = ss.exposureClass.trim().toUpperCase();
      const canonicalExposure = normalizedExposure === "X0" ? "XO" : normalizedExposure;
      if (VALID_EXPOSURE_CLASSES.has(canonicalExposure)) {
        coverExposure.exposureClass = knownFact(canonicalExposure, "native", "accepted");
      }
    }
  }

  // Bilinmeyen saha gerçeklerini açıkça raporla (sessiz varsayılan yasak!)
  if (tbdy.ss.state === "unknown") unknownFacts.push("tbdySeismic.ss (Ss)");
  if (tbdy.s1.state === "unknown") unknownFacts.push("tbdySeismic.s1 (S1)");
  if (tbdy.sds.state === "unknown") unknownFacts.push("tbdySeismic.sds (sds)");
  if (tbdy.sd1.state === "unknown") unknownFacts.push("tbdySeismic.sd1 (sd1)");
  if (tbdy.soilClass.state === "unknown") unknownFacts.push("tbdySeismic.soilClass");
  if (fndSoil.qtKnM2.state === "unknown") unknownFacts.push("foundationSoil.qtKnM2");
  if (fndSoil.koKnM3.state === "unknown") unknownFacts.push("foundationSoil.koKnM3");

  // 4. CadModel elemanları -> tek sahipli StructuralGraphV2 koleksiyonları
  const physicalById = new Map<string, PhysicalObject>(
    (structural?.objects ?? []).map((o) => [o.elementId, o]),
  );
  const ideById = new Map<string, IdeElement>((ide?.elements ?? []).map((e) => [e.id, e]));
  const ideFoundationIds = new Set<string>(
    (ide?.elements ?? [])
      .filter((e) => e.type === "slab" && e.foundation === true)
      .map((e) => e.id),
  );
  const materialIdSet = new Set(materials.map((m) => m.id));
  const materialIdByIdeIndex = new Map<number, string>();
  if (ide?.materials) {
    for (const im of ide.materials) {
      const candidateId = `ide-mat-${im.id}`;
      if (materialIdSet.has(candidateId)) {
        materialIdByIdeIndex.set(im.id, candidateId);
      }
    }
  }
  const resolveIdeMaterialId = (el: IdeElement): string =>
    (el.materialIndex !== undefined ? materialIdByIdeIndex.get(el.materialIndex) : undefined) ??
    defaultMaterialId;

  const floorById = new Map<string, FloorV2>(floors.map((f) => [f.id, f]));
  const migratedIdeIds = new Set<string>();

  const axes: AxisEntityV2[] = [];
  const columns: ColumnEntityV2[] = [];
  const beams: BeamEntityV2[] = [];
  const bandBeams: BandBeamEntityV2[] = [];
  const shearWalls: ShearWallEntityV2[] = [];
  const partitionWalls: PartitionWallEntityV2[] = [];
  const slabs: SlabEntityV2[] = [];
  const foundations: FoundationEntityV2[] = [];
  const stairs: StairEntityV2[] = [];
  const openings: OpeningEntityV2[] = [];
  const loads: LoadEntityV2[] = [];
  const drafting: DraftingItemV2[] = [];

  const existingOpeningIds = new Set<string>();
  const appendHorizontalOpeningsForHost = (
    hostEl: IdeElement,
    ownerKind: "slab" | "raft",
    outerContourOverride?: readonly Point[],
  ): string[] => {
    const openingIds: string[] = [];
    const outerContour = stripClosingVertex(outerContourOverride ?? hostEl.footprint ?? hostEl.points);
    const holes = hostEl.holes ?? [];
    for (let idx = 0; idx < holes.length; idx++) {
      const polygonM = stripClosingVertex(holes[idx]!);
      if (polygonM.length < 3) continue;
      const openingId = `opening-${ownerKind}-${hostEl.id}-${idx}`;
      if (existingOpeningIds.has(openingId)) {
        openingIds.push(openingId);
        continue;
      }
      existingOpeningIds.add(openingId);
      const holeEntity: HorizontalOpeningEntityV2 = {
        id: openingId,
        nativeId: null,
        kind: "opening",
        ownerKind,
        name: `${hostEl.name} Boşluk ${idx + 1}`,
        floorId: hostEl.floorId,
        hostId: hostEl.id,
        polygonM,
        minEdgeClearanceM: computePolygonMinEdgeClearanceM(polygonM, outerContour),
        affectsPunchingPerimeter: ownerKind === "raft",
        openingRebar: {
          enabled: true,
          barDiameterMm: 14,
          barCountPerSide: 2,
          anchorageLengthM: 0.6,
          diagonalBarsEnabled: true,
        },
        dwgProvenance: null,
      };
      openings.push(holeEntity);
      openingIds.push(openingId);
    }
    return openingIds;
  };

  for (const el of cad.elements) {
    const phys = physicalById.get(el.id);
    const ideEl = ideById.get(el.id);
    const nativeId = ideEl?.nativeId ?? (phys?.nativeId ? Number(phys.nativeId) || null : null);

    if (el.type === "axis") {
      if (ideEl) migratedIdeIds.add(el.id);
      axes.push({
        id: el.id,
        nativeId,
        kind: "axis",
        name: el.name,
        floorId: el.floorId,
        layer: el.layer,
        geometryKind: "line",
        start: { x: el.start.x, y: el.start.y },
        end: { x: el.end.x, y: el.end.y },
        orientation:
          el.orientation === "horizontal"
            ? "horizontal"
            : el.orientation === "vertical"
              ? "vertical"
              : "inclined",
        labelSide: el.labelSide ?? "both",
        extensionStartM: el.extensionStart ?? el.extension ?? 0,
        extensionEndM: el.extensionEnd ?? el.extension ?? 0,
        isMinor: Boolean(el.minor),
        dwgProvenance: null,
      });
      continue;
    }

    if (el.type === "column") {
      if (ideEl) migratedIdeIds.add(el.id);
      const sectionKind =
        el.section === "circle" ? "circle" : el.section === "polygon" ? "polygon" : "rect";
      columns.push({
        id: el.id,
        nativeId,
        kind: "column",
        name: el.name,
        floorId: el.floorId,
        materialId: el.materialId,
        layer: el.layer,
        sectionKind,
        position: { x: el.position.x, y: el.position.y },
        bM: el.width,
        hM: el.depth,
        ...(sectionKind === "circle" ? { diameterM: el.width } : {}),
        ...(sectionKind === "polygon" && el.sectionPoints
          ? { polygonPointsM: el.sectionPoints.map((p) => ({ x: p.x, y: p.y })) }
          : {}),
        rotationRad: el.rotation ?? 0,
        anchorMode:
          el.anchorMode === "corner"
            ? "corner"
            : el.anchorMode === "edge"
              ? "edge"
              : el.anchorMode === "defined"
                ? "custom"
                : "center",
        eccentricityXM: el.offsetX ?? 0,
        eccentricityYM: el.offsetY ?? 0,
        worldLockedFaces: null,
        baseOffsetM: el.baseOffset ?? 0,
        topOffsetM: el.topOffset ?? 0,
        heightOverrideM: el.heightMode === "fixed" ? el.height : null,
        leanXM: el.leanX ?? 0,
        leanYM: el.leanY ?? 0,
        support: {
          restrained: [true, true, true, true, true, true],
          stiffness: null,
        },
        rebarLockDS: { mode: phys?.designConstraints?.lockedReinforcement ? "locked" : "auto" },
        dwgProvenance: null,
      });
      continue;
    }

    if (el.type === "beam") {
      if (ideEl) migratedIdeIds.add(el.id);
      if (phys?.role === "band_beam") {
        bandBeams.push({
          id: el.id,
          nativeId,
          kind: "band",
          bandType: "outer",
          name: el.name,
          floorId: el.floorId,
          materialId: el.materialId,
          layer: el.layer,
          start: { x: el.start.x, y: el.start.y },
          end: { x: el.end.x, y: el.end.y },
          bM: el.width,
          hM: el.height,
          femStiffnessContribution: 0,
          rebarLockDS: { mode: "auto" },
          dwgProvenance: null,
        });
      } else {
        beams.push({
          id: el.id,
          nativeId,
          kind: "beam",
          role: phys?.role === "coupling_beam" ? "coupling" : "primary",
          name: el.name,
          floorId: el.floorId,
          materialId: el.materialId,
          layer: el.layer,
          start: { x: el.start.x, y: el.start.y },
          end: { x: el.end.x, y: el.end.y },
          bM: el.width,
          hM: el.height,
          align: mapAlign(el.alignment),
          eccentricityM: el.offset ?? 0,
          worldLockedFace: null,
          topOffsetM: el.topOffset ?? 0,
          endTopOffsetM: el.endTopOffset ?? el.topOffset ?? 0,
          curveSagittaM: el.curveSagitta ?? 0,
          isInverted: false,
          connections: {
            start: mapBeamConnection(el.connections?.start),
            end: mapBeamConnection(el.connections?.end),
          },
          wallLoadSpec: null,
          rebarLockDS: { mode: phys?.designConstraints?.lockedReinforcement ? "locked" : "auto" },
          dwgProvenance: null,
        });
      }
      continue;
    }

    if (el.type === "wall") {
      if (ideEl) migratedIdeIds.add(el.id);
      if (phys?.role === "infill_wall") {
        partitionWalls.push({
          id: el.id,
          nativeId,
          kind: "partitionWall",
          name: el.name,
          floorId: el.floorId,
          layer: el.layer,
          start: { x: el.start.x, y: el.start.y },
          end: { x: el.end.x, y: el.end.y },
          thicknessM: el.thickness,
          heightM: el.height,
          unitWeightKnM2: unknownFact<number>("document"),
          causeId: `v1-partition-${el.id}`,
          overridesUpperFloorBeam10580: false,
          dwgProvenance: null,
        });
      } else {
        shearWalls.push({
          id: el.id,
          nativeId,
          kind: "shearWall",
          name: el.name,
          floorId: el.floorId,
          materialId: el.materialId,
          layer: el.layer,
          start: { x: el.start.x, y: el.start.y },
          end: { x: el.end.x, y: el.end.y },
          thicknessM: el.thickness,
          heightOverrideM: el.heightMode === "fixed" ? el.height : null,
          baseOffsetM: el.baseOffset ?? 0,
          topOffsetM: el.topOffset ?? 0,
          align: mapAlign(el.alignment),
          eccentricityM: el.offset ?? 0,
          worldLockedFace: null,
          groupCoreId: null,
          isShortHeadWall: false,
          isSubasman: false,
          isBasementPerimeter: false,
          soilWaterLoad4431: null,
          rebarLockDS: { mode: phys?.designConstraints?.lockedReinforcement ? "locked" : "auto" },
          dwgProvenance: null,
        });
      }
      continue;
    }

    if (el.type === "slab") {
      if (ideEl) migratedIdeIds.add(el.id);

      if (ideFoundationIds.has(el.id)) {
        const raftContour = stripClosingVertex(el.points);
        const openingIds = ideEl?.holes?.length
          ? appendHorizontalOpeningsForHost(ideEl, "raft", raftContour)
          : [];
        const raft: RaftFoundationV2 = {
          id: el.id,
          nativeId,
          kind: "foundation",
          foundationKind: "raft",
          name: el.name,
          floorId: el.floorId,
          materialId: el.materialId,
          layer: "Radye Döşeme",
          contour: raftContour,
          thicknessM: el.thickness,
          ampatmanM: 0,
          meshTargetM: 0.5,
          momentAngleDeg: 0,
          subgradeReactionKoKnM3: cloneFactOrUnknown(fndSoil.koKnM3, "native"),
          bearingCapacityQtKnM2: cloneFactOrUnknown(fndSoil.qtKnM2, "native"),
          isBeamSupported: false,
          designAxisIds: [],
          openingIds,
          rebarLockDS: { mode: phys?.designConstraints?.lockedReinforcement ? "locked" : "auto" },
          dwgProvenance: null,
        };
        foundations.push(raft);
        continue;
      }

      const deadFact =
        typeof el.finishLoad === "number"
          ? knownFact(el.finishLoad, "document", "accepted")
          : unknownFact<number>("document");
      const liveFact =
        typeof el.liveLoad === "number"
          ? knownFact(el.liveLoad, "document", "accepted")
          : unknownFact<number>("document");
      const slabContour = el.points.map((p: Point) => ({ x: p.x, y: p.y }));
      const openingIds = ideEl?.holes?.length
        ? appendHorizontalOpeningsForHost(ideEl, "slab", slabContour)
        : [];

      // Döşeme sabit kaplama (G) ve hareketli (Q) yükleri yalnızca SlabEntityV2 üzerinde yaşar;
      // serbest `loads[]` içine route:"area" olarak kopyalanıp çiftlenmez (S-3 / UNVERIFIED_FREE_LOAD_WRITER).
      slabs.push({
        id: el.id,
        nativeId,
        kind: "slab",
        slabSystem: "plate",
        name: el.name,
        floorId: el.floorId,
        materialId: el.materialId,
        layer: el.layer,
        contour: slabContour,
        boundaryElementIds: el.boundary ? [...el.boundary.elementIds] : [],
        thicknessM: el.thickness,
        topOffsetM: el.topOffset ?? 0,
        cantileverEdges: [],
        deadFinishLoadKnM2: deadFact,
        liveLoadKnM2: liveFact,
        designAxisIds: [],
        openingIds,
        rebarLockDS: { mode: phys?.designConstraints?.lockedReinforcement ? "locked" : "auto" },
        dwgProvenance: null,
      });
      continue;
    }

    if (el.type === "slabEdge") {
      if (ideEl) migratedIdeIds.add(el.id);
      drafting.push({
        id: `slabEdge-${el.id}`,
        floorId: el.floorId,
        kind: "line",
        name: el.name,
        points: [
          { x: el.start.x, y: el.start.y },
          { x: el.end.x, y: el.end.y },
        ],
      });
    }
  }

  // 5. IdeProject birinci sınıf radye, boşluklu döşeme, Tip-13 boşluk, Tip-18 perde boşluğu,
  //    Tip-40 merdiven ve bant kiriş (Δ=0) aktarımı + opak zarf + F9 önbelleği + şeffaf uyarılar
  const existingBandIds = new Set(bandBeams.map((b) => b.id));
  const existingStairIds = new Set(stairs.map((s) => s.id));
  const existingSlabIds = new Set(slabs.map((s) => s.id));
  const existingFoundationIds = new Set(foundations.map((f) => f.id));

  if (ide) {
    for (const el of ide.elements) {
      if (el.type === "slab" && el.foundation === true && !existingFoundationIds.has(el.id)) {
        const contour = stripClosingVertex(el.footprint ?? el.points);
        if (contour.length >= 3) {
          existingFoundationIds.add(el.id);
          migratedIdeIds.add(el.id);
          const openingIds = el.holes?.length
            ? appendHorizontalOpeningsForHost(el, "raft", contour)
            : [];
          const raft: RaftFoundationV2 = {
            id: el.id,
            nativeId: el.nativeId,
            kind: "foundation",
            foundationKind: "raft",
            name: el.name,
            floorId: el.floorId,
            materialId: resolveIdeMaterialId(el),
            layer: "Radye Döşeme",
            contour,
            thicknessM: el.thickness ?? 0.5,
            ampatmanM: 0,
            meshTargetM: 0.5,
            momentAngleDeg: 0,
            subgradeReactionKoKnM3: cloneFactOrUnknown(fndSoil.koKnM3, "native"),
            bearingCapacityQtKnM2: cloneFactOrUnknown(fndSoil.qtKnM2, "native"),
            isBeamSupported: false,
            designAxisIds: [],
            openingIds,
            rebarLockDS: { mode: "auto" },
            dwgProvenance: null,
          };
          foundations.push(raft);
        }
      } else if (el.type === "slab" && !el.foundation && !existingSlabIds.has(el.id)) {
        const contour = stripClosingVertex(el.footprint ?? el.points);
        if (contour.length >= 3) {
          existingSlabIds.add(el.id);
          migratedIdeIds.add(el.id);
          const floor = floorById.get(el.floorId);
          const rawTopOffset =
            el.top !== undefined && floor
              ? el.top - (floor.elevationM + floor.heightM)
              : el.nativeZ;
          const topOffsetM = Math.abs(rawTopOffset) < 1e-9 ? 0 : rawTopOffset;
          const openingIds = el.holes?.length
            ? appendHorizontalOpeningsForHost(el, "slab", contour)
            : [];
          slabs.push({
            id: el.id,
            nativeId: el.nativeId,
            kind: "slab",
            slabSystem: "plate",
            name: el.name,
            floorId: el.floorId,
            materialId: resolveIdeMaterialId(el),
            layer: "Döşemeler",
            contour,
            boundaryElementIds: [],
            thicknessM: el.thickness ?? 0.15,
            topOffsetM,
            cantileverEdges: [],
            deadFinishLoadKnM2: el.slabLoads
              ? knownFact(el.slabLoads.finishTfM2 * EXACT_TF_TO_KN, "native", "accepted")
              : unknownFact<number>("native"),
            liveLoadKnM2: el.slabLoads
              ? knownFact(el.slabLoads.liveTfM2 * EXACT_TF_TO_KN, "native", "accepted")
              : unknownFact<number>("native"),
            designAxisIds: [],
            openingIds,
            rebarLockDS: { mode: "auto" },
            dwgProvenance: null,
          });
        }
      } else if (el.type === "stair" && !existingStairIds.has(el.id)) {
        existingStairIds.add(el.id);
        migratedIdeIds.add(el.id);
        const origin = el.points[0] ?? { x: 0, y: 0 };
        stairs.push({
          id: el.id,
          nativeId: el.nativeId,
          kind: "stair",
          name: el.name,
          floorId: el.floorId,
          materialId: resolveIdeMaterialId(el),
          layer: "Merdiven",
          creationMode: "stmTemplate",
          stmTemplateName: null,
          routePolygonM: el.footprint ? stripClosingVertex(el.footprint) : null,
          origin: { x: origin.x, y: origin.y },
          rotationRad: el.rotation,
          slabThicknessM: el.thickness ?? 0.15,
          mainBarDiaMm: 14,
          smartConnect2323: false,
          analysisMode: "withStructure",
          areas: (el.stairParameters?.areas ?? []).map((a, idx) => ({
            id: `${el.id}-area-${idx}`,
            name: a.name,
            role: a.kind,
            deadFinishLoadKnM2: unknownFact<number>("native"),
            liveLoadKnM2: unknownFact<number>("native"),
            riserCount: a.riserCountParameter,
            riseM: a.riseParameter,
            treadM: a.treadParameter,
          })),
          edgeSupports: [],
          designAxisIds: [],
          rebarLockDS: { mode: "auto" },
          dwgProvenance: null,
        });
      } else if (el.type === "band" && !existingBandIds.has(el.id)) {
        existingBandIds.add(el.id);
        migratedIdeIds.add(el.id);
        const start = el.points[0] ?? { x: 0, y: 0 };
        const end = el.points[1] ?? { x: start.x + 1, y: start.y };
        const height =
          el.top !== undefined && el.bottom !== undefined && el.top - el.bottom > 1e-6
            ? el.top - el.bottom
            : el.thickness ?? 0.15;
        bandBeams.push({
          id: el.id,
          nativeId: el.nativeId,
          kind: "band",
          bandType: "outer",
          name: el.name,
          floorId: el.floorId,
          materialId: resolveIdeMaterialId(el),
          layer: "Kirişler",
          start: { x: start.x, y: start.y },
          end: { x: end.x, y: end.y },
          bM: el.width ?? 0.4,
          hM: height,
          femStiffnessContribution: 0,
          rebarLockDS: { mode: "auto" },
          dwgProvenance: null,
        });
      }
    }

    // İkinci geçiş: Tip-18 perde boşluklarını sahip perdelere (floorId + nativeId) bağla
    const shearWallByFloorAndNativeId = new Map<string, ShearWallEntityV2>();
    for (const wall of shearWalls) {
      if (wall.nativeId !== null) {
        shearWallByFloorAndNativeId.set(`${wall.floorId}:${wall.nativeId}`, wall);
      }
    }

    for (const el of ide.elements) {
      if (el.type !== "wallOpening") continue;
      if (existingOpeningIds.has(el.id)) {
        migratedIdeIds.add(el.id);
        continue;
      }
      const meta = el.wallOpening;
      if (!meta || meta.hostNativeId === null) {
        warnings.push(
          `Perde boşluğu aktarılamadı [${el.id}] (${el.name}): sahip perde kimliği (hostNativeId) eksik.`,
        );
        continue;
      }
      const hostWall = shearWallByFloorAndNativeId.get(`${el.floorId}:${meta.hostNativeId}`);
      if (!hostWall) {
        warnings.push(
          `Perde boşluğu aktarılamadı [${el.id}] (${el.name}): sahip perde bulunamadı (kat=${el.floorId}, hostNativeId=${meta.hostNativeId}).`,
        );
        continue;
      }
      const fallbackWidth =
        el.points.length >= 2
          ? Math.hypot(el.points[1]!.x - el.points[0]!.x, el.points[1]!.y - el.points[0]!.y)
          : 0;
      const widthM = meta.widthM > 0 ? meta.widthM : fallbackWidth;
      const heightM = meta.heightM;
      if (!Number.isFinite(widthM) || widthM <= 0 || !Number.isFinite(heightM) || heightM <= 0) {
        warnings.push(
          `Perde boşluğu aktarılamadı [${el.id}] (${el.name}): geçersiz boyutlar (genişlik=${widthM}, yükseklik=${heightM}).`,
        );
        continue;
      }

      const dx = hostWall.end.x - hostWall.start.x;
      const dy = hostWall.end.y - hostWall.start.y;
      const wallLen = Math.hypot(dx, dy);
      let uOffsetM = 0;
      if (wallLen >= 1e-8) {
        const ux = dx / wallLen;
        const uy = dy / wallLen;
        if (el.points.length >= 2) {
          const p0 = el.points[0]!;
          const p1 = el.points[1]!;
          const proj0 = (p0.x - hostWall.start.x) * ux + (p0.y - hostWall.start.y) * uy;
          const proj1 = (p1.x - hostWall.start.x) * ux + (p1.y - hostWall.start.y) * uy;
          uOffsetM = Math.max(0, Math.min(proj0, proj1));
        } else if (meta.centerOffsetM !== null && Number.isFinite(meta.centerOffsetM)) {
          uOffsetM = Math.max(0, wallLen / 2 + meta.centerOffsetM - widthM / 2);
        }
      }
      if (Math.abs(uOffsetM) < 1e-9) uOffsetM = 0;

      const rawSill = meta.sillElevationM;
      const vBottomM = !Number.isFinite(rawSill) || Math.abs(rawSill) < 1e-6 || rawSill < 0 ? 0 : rawSill;
      if (Number.isFinite(rawSill) && rawSill < -1e-6) {
        warnings.push(
          `Perde boşluğu [${el.id}] (${el.name}) negatif denizlik kotu (${rawSill} m) 0 m olarak sınırlandırıldı.`,
        );
      }

      const wallOpeningEntity = createShearWallOpeningV2({
        id: el.id,
        nativeId: el.nativeId,
        name: el.name,
        floorId: el.floorId,
        hostId: hostWall.id,
        uOffsetM,
        vBottomM,
        widthM,
        heightM,
      });
      existingOpeningIds.add(el.id);
      openings.push(wallOpeningEntity);
      migratedIdeIds.add(el.id);
    }

    // Şeffaf kayıp bildirimi: V2 koleksiyonlarına taşınamayan hiçbir eleman sessizce düşürülmez.
    for (const el of ide.elements) {
      if (!migratedIdeIds.has(el.id) && el.type !== "wallOpening") {
        warnings.push(`Aktarılamayan IDE elemanı [${el.id}] (${el.name}, tür=${el.type})`);
      }
    }
    if (ide.coverage.unsupportedRecords > 0) {
      const details = Object.entries(ide.coverage.unsupportedTypes)
        .map(([k, v]) => `${k}: ${v}`)
        .join(", ");
      warnings.push(
        `IDE dosyasında çözümlenemeyen ${ide.coverage.unsupportedRecords} kayıt var${details ? ` (${details})` : ""}.`,
      );
    }

    const mappedFormat: "ide10-201094" | "ide11-211220" | "ide11trial" =
      ide.format === "ide10"
        ? "ide10-201094"
        : ide.format === "ide11trial"
          ? "ide11trial"
          : "ide11-211220";

    doc.nativeEnvelope = {
      sourceFormat: mappedFormat,
      sourceFilename: ide.filename,
      sourceByteLength: ide.byteLength,
      sourceSha256: sha256Hex(`${ide.format}:${ide.filename}:${ide.byteLength}`),
      records: [],
    };
  }

  doc.graph.axes = axes;
  doc.graph.columns = columns;
  doc.graph.beams = beams;
  doc.graph.bandBeams = bandBeams;
  doc.graph.shearWalls = shearWalls;
  doc.graph.partitionWalls = partitionWalls;
  doc.graph.slabs = slabs;
  doc.graph.foundations = foundations;
  doc.graph.stairs = stairs;
  doc.graph.openings = openings;
  doc.graph.loads = loads;
  doc.graph.conflicts = conflicts;
  doc.drafting = drafting;

  if (ide?.f9Results) {
    const hashes = computeDocumentHashes(doc);
    doc.graph.analysisCache = {
      status: "valid",
      physicsHashAtSolve: hashes.physicsHash,
      solveHashAtSolve: hashes.solveHash,
      source: "idecad_f9",
      modalFrequenciesHz: [...(ide.f9Results.modalTables[0]?.frequenciesHz ?? [])],
      recordedAtIso: null,
    };
  }

  const report: MigrationReportV2 = {
    corruptedTemplateMaterialDetected,
    warnings,
    conflicts,
    unknownFacts,
    migratedCounts: {
      floors: floors.length,
      materials: materials.length,
      axes: axes.length,
      columns: columns.length,
      beams: beams.length,
      bandBeams: bandBeams.length,
      shearWalls: shearWalls.length,
      partitionWalls: partitionWalls.length,
      slabs: slabs.length,
      foundations: foundations.length,
      stairs: stairs.length,
      openings: openings.length,
      loads: loads.length,
      drafting: drafting.length,
    },
  };

  return { document: doc, report };
}
