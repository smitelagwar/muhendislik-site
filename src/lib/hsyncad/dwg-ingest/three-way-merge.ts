import {
  CommandBus,
  canonicalJson,
  sha256Hex,
  unknownFact,
  type AxisEntityV2,
  type BeamEntityV2,
  type ColumnEntityV2,
  type DocumentCommandV2,
  type DwgProvenanceV2,
  type FoundationEntityV2,
  type HorizontalOpeningEntityV2,
  type HsyncadDocumentV2,
  type OpeningEntityV2,
  type Point2D,
  type RaftFoundationV2,
  type ShearWallEntityV2,
  type ShearWallOpeningEntityV2,
  type SlabEntityV2,
  type StairEntityV2,
  createShearWallOpeningV2,
  knownFact,
} from "../document-v2";
import {
  DEFAULT_RAFT_MESH_TARGET_M,
  DEFAULT_SLAB_OPENING_ANCHORAGE_M,
  DEFAULT_SLAB_OPENING_BAR_COUNT,
  DEFAULT_SLAB_OPENING_BAR_DIA_MM,
  DEFAULT_STAIR_DEAD_FINISH_KN_M2,
  DEFAULT_STAIR_LIVE_LOAD_KN_M2,
  SLAB_LOAD_RECIPES_5LAYER,
  generateCircleColumnPolygonM,
  offsetSimplePolygonOutward,
  solveLinearEccentricityForWorldFace,
} from "../modeling";
import type { DxfUnitName } from "./dxf-lite-parser";
import {
  DEFAULT_EXTERIOR_WALL_HEIGHT_M,
  DEFAULT_EXTERIOR_WALL_UNIT_WEIGHT_KN_M2,
  extractMergeableFieldsFromEntity,
  extractStructuralCandidatesFromDxf,
  resolveSlabBoundaryElementIds,
  type AxisCandidate,
  type BeamCandidate,
  type ColumnCandidate,
  type DwgImportSnapshot,
  type DwgIngestWarning,
  type MergeableEntityBaseSnapshot,
  type RaftCandidate,
  type ShearWallCandidate,
  type SlabBoundaryFrameSegment,
  type SlabCandidate,
  type SlabOpeningCandidate,
  type StairCandidate,
  type WallOpeningCandidate,
} from "./structural-candidate-extractor";

/**
 * `A_dwg × Model × B_dwg` 3-Yollu Mimari Revizyon Birleştirme Motoru & `N3` Çift-Import Idempotency
 *
 * Kurallar:
 * 1. Mimar değiştirmedi (`A === B`): Mühendisin `Model` üzerindeki tüm manuel düzenlemeleri
 *    (kesit büyütme `25×50 → 30×60`, kolon taşıma/döndürme, `DS` donatı kilidi, `PG1` perde
 *    grubu, manuel eklenen elemanlar) %100 korunur.
 * 2. Mimar değiştirdi (`A !== B`), mühendis dokunmadı (`Model === A`): Geometri/özellik yeni
 *    `B_dwg` değerine temiz güncellenir.
 * 3. Hem mimar (`A !== B`) hem mühendis (`Model !== A`) aynı alanı değiştirdi: Mühendis
 *    düzenlemesi ASLA sessizce ezilmez; açık `ThreeWayMergeConflict` (`resolution: "kept-engineer"`)
 *    üretilir.
 * 4. `N3` Çift-Import Idempotency: Aynı DXF metni 2. kez birleştirildiğinde `added: 0, updated: 0,
 *    conflicts: 0`, 0 eleman çoğalması ve birebir özdeş `physicsHash` + `documentHash` garanti edilir.
 */

export type MergeableEntityKind = MergeableEntityBaseSnapshot["kind"];

export interface ThreeWayMergeConflict {
  readonly entityId: string;
  readonly entityKind: MergeableEntityKind;
  readonly provenanceKey: string;
  readonly field: string;
  readonly baseValueA: unknown;
  readonly engineerValue: unknown;
  readonly architectValueB: unknown;
  readonly resolution: "kept-engineer";
  readonly message: string;
}

export interface MergeArchitecturalRevisionOptions {
  readonly revisionTag?: string;
  readonly overrideUnit?: DxfUnitName;
  readonly axisClusterToleranceM?: number;
  readonly columnGridSnapToleranceM?: number;
}

export interface MergeArchitecturalRevisionResult {
  readonly document: HsyncadDocumentV2;
  readonly nextSnapshot: DwgImportSnapshot;
  readonly added: number;
  readonly updated: number;
  readonly unchanged: number;
  readonly preservedEngineerEdits: number;
  readonly removedByArchitectSkipped: number;
  readonly conflicts: readonly ThreeWayMergeConflict[];
  readonly warnings: readonly DwgIngestWarning[];
  readonly idempotentNoOp: boolean;
}

function round6(value: number): number {
  const r = Number(value.toFixed(6));
  return Object.is(r, -0) ? 0 : r;
}

function approxEqualValue(a: unknown, b: unknown, eps = 1e-4): boolean {
  if (a === b) return true;
  if (typeof a === "number" && typeof b === "number") {
    return Math.abs(a - b) <= eps;
  }
  if (a === null || b === null || a === undefined || b === undefined) {
    return (a ?? null) === (b ?? null);
  }
  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) {
      if (!approxEqualValue(a[i], b[i], eps)) return false;
    }
    return true;
  }
  if (typeof a === "object" && typeof b === "object") {
    const recA = a as Record<string, unknown>;
    const recB = b as Record<string, unknown>;
    const keysA = Object.keys(recA).filter((k) => recA[k] !== undefined);
    const keysB = Object.keys(recB).filter((k) => recB[k] !== undefined);
    if (keysA.length !== keysB.length) return false;
    for (const k of keysA) {
      if (!approxEqualValue(recA[k], recB[k], eps)) return false;
    }
    return true;
  }
  return canonicalJson(a) === canonicalJson(b);
}

function deterministicEntityId(prefix: string, floorId: string, provenanceKey: string): string {
  const hash = sha256Hex(`${floorId}::${provenanceKey}`).slice(0, 10);
  return `${prefix}-${floorId}-${hash}`;
}

function makeMergeProvenance(
  provenanceKey: string,
  handle: string | null,
  revisionTag: string,
  sourceLayer: string,
  extra: { originalDirectionReversed?: boolean; splitFromRef?: string | null } = {},
): DwgProvenanceV2 {
  return {
    sourceEntityRef: provenanceKey,
    dwgHandle: handle,
    revisionTag,
    sourceLayer,
    originalDirectionReversed: extra.originalDirectionReversed ?? false,
    splitFromRef: extra.splitFromRef ?? null,
    engineerLockedFields: [],
  };
}

function mergeFieldMap(params: {
  entityId: string;
  entityKind: MergeableEntityKind;
  provenanceKey: string;
  baseA: Readonly<Record<string, unknown>>;
  model: Readonly<Record<string, unknown>>;
  archB: Readonly<Record<string, unknown>>;
  conflictsOut: ThreeWayMergeConflict[];
}): {
  readonly updates: Record<string, unknown>;
  readonly updatedFieldCount: number;
  readonly preservedCount: number;
} {
  const updates: Record<string, unknown> = {};
  let updatedFieldCount = 0;
  let preservedCount = 0;

  for (const field of Object.keys(params.archB)) {
    const valA = params.baseA[field];
    const valM = params.model[field];
    const valB = params.archB[field];

    const archChanged = !approxEqualValue(valA, valB);
    const engChanged = !approxEqualValue(valA, valM);

    if (!archChanged) {
      // Mimar değiştirmedi (A === B): Mühendis düzenlemesi %100 korunur!
      if (engChanged) {
        preservedCount += 1;
      }
      continue;
    }

    if (!engChanged) {
      // Mimar değiştirdi (A !== B), mühendis dokunmadı (Model === A): B_dwg uygulanır!
      updates[field] = structuredClone(valB);
      updatedFieldCount += 1;
      continue;
    }

    // Hem mimar hem mühendis değiştirdi: zaten aynı değere ulaştılarsa çelişki yok
    if (approxEqualValue(valM, valB)) {
      preservedCount += 1;
      continue;
    }

    // Açık 3-yollu çelişki: Mühendis değeri ASLA sessizce ezilmez!
    preservedCount += 1;
    params.conflictsOut.push({
      entityId: params.entityId,
      entityKind: params.entityKind,
      provenanceKey: params.provenanceKey,
      field,
      baseValueA: structuredClone(valA),
      engineerValue: structuredClone(valM),
      architectValueB: structuredClone(valB),
      resolution: "kept-engineer",
      message:
        `3-yollu birleştirme çelişkisi (${params.entityKind} "${params.entityId}", alan "${field}"): ` +
        `hem mimar hem mühendis bu alanı değiştirdi; mühendisin mevcut değeri korundu.`,
    });
  }

  return { updates, updatedFieldCount, preservedCount };
}

function buildAxisFieldsB(cand: AxisCandidate): Record<string, unknown> {
  return {
    start: cand.start,
    end: cand.end,
    orientation: cand.orientation,
  };
}

function buildColumnFieldsB(cand: ColumnCandidate): Record<string, unknown> {
  const polygonPointsM =
    cand.sectionKind === "circle"
      ? generateCircleColumnPolygonM(cand.diameterM ?? cand.bM)
      : cand.polygonPointsM
        ? cand.polygonPointsM.map((p) => ({ x: p.x, y: p.y }))
        : null;
  return {
    sectionKind: cand.sectionKind,
    position: cand.position,
    bM: cand.bM,
    hM: cand.hM,
    diameterM: cand.diameterM ?? null,
    polygonPointsM,
    rotationRad: cand.rotationRad,
    eccentricityXM: cand.eccentricityXM,
    eccentricityYM: cand.eccentricityYM,
    worldLockedFaces: cand.worldLockedFaces,
  };
}

function buildShearWallFieldsB(cand: ShearWallCandidate): Record<string, unknown> {
  return {
    start: cand.start,
    end: cand.end,
    thicknessM: cand.thicknessM,
    worldLockedFace: cand.worldLockedFace,
    isSubasman: cand.isSubasman,
  };
}

function buildBeamFieldsB(cand: BeamCandidate): Record<string, unknown> {
  return {
    role: cand.role,
    start: cand.start,
    end: cand.end,
    bM: cand.bM,
    hM: cand.hM,
    align: cand.align,
    worldLockedFace: cand.worldLockedFace,
  };
}

function buildSlabFieldsB(cand: SlabCandidate): Record<string, unknown> {
  return {
    contour: cand.contour,
    thicknessM: cand.thicknessM,
  };
}

function buildWallOpeningFieldsB(cand: WallOpeningCandidate): Record<string, unknown> {
  return {
    uOffsetM: cand.uOffsetM,
    vBottomM: cand.vBottomM,
    widthM: cand.widthM,
    heightM: cand.heightM,
    boundaryKind: cand.boundaryKind,
  };
}

function buildSlabOpeningFieldsB(cand: SlabOpeningCandidate): Record<string, unknown> {
  return {
    polygonM: cand.polygonM,
  };
}

function buildStairFieldsB(cand: StairCandidate): Record<string, unknown> {
  return {
    origin: cand.origin,
    routePolygonM: cand.routePolygonM,
    slabThicknessM: cand.slabThicknessM,
    mainBarDiaMm: cand.mainBarDiaMm,
    smartConnect2323: cand.smartConnect2323,
  };
}

function buildRaftFieldsB(cand: RaftCandidate): Record<string, unknown> {
  const offsetContour = offsetSimplePolygonOutward(cand.structuralOuterContour, cand.ampatmanM);
  return {
    contour: offsetContour,
    thicknessM: cand.thicknessM,
    ampatmanM: cand.ampatmanM,
  };
}

function resolveEntityByCompositeKey<T extends { id: string; floorId: string; dwgProvenance: DwgProvenanceV2 | null }>(
  collection: readonly T[],
  floorId: string,
  provenanceKey: string,
  prevIndex: Readonly<Record<string, string>>,
): T | null {
  const compositeKey = `${floorId}::${provenanceKey}`;
  const prevId = prevIndex[compositeKey];
  if (prevId) {
    const byId = collection.find((item) => item.id === prevId);
    if (byId) return byId;
  }
  return (
    collection.find(
      (item) => item.floorId === floorId && item.dwgProvenance?.sourceEntityRef === provenanceKey,
    ) ?? null
  );
}

/**
 * `A_dwg × Model × B_dwg` 3-yollu mimari revizyon birleştiricisi.
 *
 * Mühendisin mevcut belgesini (`currentDoc`), önceki mimari DWG anlık görüntüsünü (`prevSnapshotA`)
 * ve yeni mimari revizyon DXF metnini (`nextDxfTextB`) karşılaştırır; mühendis düzenlemelerini
 * ve kilitlemelerini koruyarak yalnız mimarın değiştirdiği ve mühendisin dokunmadığı alanları
 * atomik `BatchCommands` ile günceller.
 */
export function mergeArchitecturalRevision(
  currentDoc: HsyncadDocumentV2,
  prevSnapshotA: DwgImportSnapshot,
  nextDxfTextB: string,
  options: MergeArchitecturalRevisionOptions = {},
): MergeArchitecturalRevisionResult {
  const revisionTag = options.revisionTag ?? `${prevSnapshotA.revisionTag}-next`;
  const nextCandidates = extractStructuralCandidatesFromDxf(nextDxfTextB, {
    ...(options.overrideUnit !== undefined ? { overrideUnit: options.overrideUnit } : {}),
    ...(options.axisClusterToleranceM !== undefined
      ? { axisClusterToleranceM: options.axisClusterToleranceM }
      : {}),
    ...(options.columnGridSnapToleranceM !== undefined
      ? { columnGridSnapToleranceM: options.columnGridSnapToleranceM }
      : {}),
  });

  const warnings: DwgIngestWarning[] = [...nextCandidates.warnings];
  const conflicts: ThreeWayMergeConflict[] = [];
  const commands: DocumentCommandV2[] = [];

  const nextProvenanceIndex: Record<string, string> = {};
  const nextBaseEntityStates: Record<string, MergeableEntityBaseSnapshot> = {};

  let added = 0;
  let updated = 0;
  let unchanged = 0;
  let preservedEngineerEdits = 0;

  const defaultMaterialId =
    currentDoc.graph.materials.find((m) => m.kind === "concrete")?.id ?? "mat-c25";

  const seenCompositeKeys = new Set<string>();

  for (const floor of currentDoc.graph.floors) {
    const floorWallIdByKey = new Map<string, string>();
    const floorBeamIdByKey = new Map<string, string>();
    const floorSlabIdByKey = new Map<string, string>();
    const effectiveWallsById = new Map<string, ShearWallEntityV2>(
      currentDoc.graph.shearWalls.filter((w) => w.floorId === floor.id).map((w) => [w.id, w]),
    );
    const effectiveBeamsById = new Map<string, BeamEntityV2>(
      currentDoc.graph.beams.filter((b) => b.floorId === floor.id).map((b) => [b.id, b]),
    );

    // 1) Akslar
    for (const cand of nextCandidates.axes) {
      const compositeKey = `${floor.id}::${cand.provenanceKey}`;
      seenCompositeKeys.add(compositeKey);
      const archB = buildAxisFieldsB(cand);
      const existing = resolveEntityByCompositeKey(
        currentDoc.graph.axes,
        floor.id,
        cand.provenanceKey,
        prevSnapshotA.entityProvenanceIndex,
      );

      if (!existing) {
        const newId = deterministicEntityId("axis", floor.id, cand.provenanceKey);
        const entity: AxisEntityV2 = {
          id: newId,
          nativeId: null,
          kind: "axis",
          name: cand.name,
          floorId: floor.id,
          layer: "Aks",
          geometryKind: "line",
          start: { ...cand.start },
          end: { ...cand.end },
          orientation: cand.orientation,
          labelSide: "both",
          extensionStartM: 0,
          extensionEndM: 0,
          isMinor: false,
          dwgProvenance: makeMergeProvenance(
            cand.provenanceKey,
            cand.sourceHandles[0] ?? null,
            revisionTag,
            cand.sourceLayer,
          ),
        };
        commands.push({ type: "UpsertEntity", entity });
        added += 1;
        nextProvenanceIndex[compositeKey] = newId;
        nextBaseEntityStates[compositeKey] = { entityId: newId, kind: "axis", floorId: floor.id, fields: archB };
        continue;
      }

      const baseA = prevSnapshotA.baseEntityStates[compositeKey]?.fields ?? extractMergeableFieldsFromEntity(existing);
      const model = extractMergeableFieldsFromEntity(existing);
      const diff = mergeFieldMap({
        entityId: existing.id,
        entityKind: "axis",
        provenanceKey: cand.provenanceKey,
        baseA,
        model,
        archB,
        conflictsOut: conflicts,
      });
      preservedEngineerEdits += diff.preservedCount;

      if (diff.updatedFieldCount > 0) {
        const nextEntity: AxisEntityV2 = {
          ...existing,
          ...(diff.updates["start"] !== undefined ? { start: diff.updates["start"] as Point2D } : {}),
          ...(diff.updates["end"] !== undefined ? { end: diff.updates["end"] as Point2D } : {}),
          ...(diff.updates["orientation"] !== undefined
            ? { orientation: diff.updates["orientation"] as AxisEntityV2["orientation"] }
            : {}),
          dwgProvenance: {
            ...(existing.dwgProvenance ??
              makeMergeProvenance(cand.provenanceKey, cand.sourceHandles[0] ?? null, revisionTag, cand.sourceLayer)),
            revisionTag,
          },
        };
        commands.push({ type: "UpsertEntity", entity: nextEntity });
        updated += 1;
      } else {
        unchanged += 1;
      }

      nextProvenanceIndex[compositeKey] = existing.id;
      nextBaseEntityStates[compositeKey] = { entityId: existing.id, kind: "axis", floorId: floor.id, fields: archB };
    }

    // 2) Kolonlar
    for (const cand of nextCandidates.columns) {
      const compositeKey = `${floor.id}::${cand.provenanceKey}`;
      seenCompositeKeys.add(compositeKey);
      const archB = buildColumnFieldsB(cand);
      const existing = resolveEntityByCompositeKey(
        currentDoc.graph.columns,
        floor.id,
        cand.provenanceKey,
        prevSnapshotA.entityProvenanceIndex,
      );

      if (!existing) {
        const newId = deterministicEntityId("col", floor.id, cand.provenanceKey);
        const circlePoly =
          cand.sectionKind === "circle"
            ? generateCircleColumnPolygonM(cand.diameterM ?? cand.bM)
            : cand.polygonPointsM?.map((p) => ({ x: p.x, y: p.y }));
        const entity: ColumnEntityV2 = {
          id: newId,
          nativeId: null,
          kind: "column",
          name: cand.name,
          floorId: floor.id,
          materialId: defaultMaterialId,
          layer: "Kolon",
          sectionKind: cand.sectionKind,
          position: { ...cand.position },
          bM: cand.bM,
          hM: cand.hM,
          ...(cand.diameterM !== undefined ? { diameterM: cand.diameterM } : {}),
          ...(circlePoly !== undefined ? { polygonPointsM: circlePoly } : {}),
          rotationRad: cand.rotationRad,
          anchorMode: cand.worldLockedFaces ? "edge" : "center",
          eccentricityXM: cand.eccentricityXM,
          eccentricityYM: cand.eccentricityYM,
          worldLockedFaces: cand.worldLockedFaces,
          baseOffsetM: 0,
          topOffsetM: 0,
          heightOverrideM: null,
          leanXM: 0,
          leanYM: 0,
          support: { restrained: [true, true, true, true, true, true], stiffness: null },
          rebarLockDS: { mode: "auto" },
          dwgProvenance: makeMergeProvenance(cand.provenanceKey, cand.sourceHandle, revisionTag, cand.sourceLayer),
        };
        commands.push({ type: "UpsertEntity", entity });
        added += 1;
        nextProvenanceIndex[compositeKey] = newId;
        nextBaseEntityStates[compositeKey] = { entityId: newId, kind: "column", floorId: floor.id, fields: archB };
        continue;
      }

      const baseA = prevSnapshotA.baseEntityStates[compositeKey]?.fields ?? extractMergeableFieldsFromEntity(existing);
      const model = extractMergeableFieldsFromEntity(existing);
      const diff = mergeFieldMap({
        entityId: existing.id,
        entityKind: "column",
        provenanceKey: cand.provenanceKey,
        baseA,
        model,
        archB,
        conflictsOut: conflicts,
      });
      preservedEngineerEdits += diff.preservedCount;

      if (diff.updatedFieldCount > 0) {
        const nextEntity: ColumnEntityV2 = {
          ...existing,
          ...(diff.updates["sectionKind"] !== undefined
            ? { sectionKind: diff.updates["sectionKind"] as ColumnEntityV2["sectionKind"] }
            : {}),
          ...(diff.updates["position"] !== undefined ? { position: diff.updates["position"] as Point2D } : {}),
          ...(diff.updates["bM"] !== undefined ? { bM: diff.updates["bM"] as number } : {}),
          ...(diff.updates["hM"] !== undefined ? { hM: diff.updates["hM"] as number } : {}),
          ...(diff.updates["diameterM"] !== undefined && diff.updates["diameterM"] !== null
            ? { diameterM: diff.updates["diameterM"] as number }
            : {}),
          ...(diff.updates["polygonPointsM"] !== undefined && diff.updates["polygonPointsM"] !== null
            ? { polygonPointsM: diff.updates["polygonPointsM"] as Point2D[] }
            : {}),
          ...(diff.updates["rotationRad"] !== undefined ? { rotationRad: diff.updates["rotationRad"] as number } : {}),
          ...(diff.updates["eccentricityXM"] !== undefined
            ? { eccentricityXM: diff.updates["eccentricityXM"] as number }
            : {}),
          ...(diff.updates["eccentricityYM"] !== undefined
            ? { eccentricityYM: diff.updates["eccentricityYM"] as number }
            : {}),
          ...(diff.updates["worldLockedFaces"] !== undefined
            ? { worldLockedFaces: diff.updates["worldLockedFaces"] as ColumnEntityV2["worldLockedFaces"] }
            : {}),
          dwgProvenance: {
            ...(existing.dwgProvenance ??
              makeMergeProvenance(cand.provenanceKey, cand.sourceHandle, revisionTag, cand.sourceLayer)),
            revisionTag,
          },
        };
        commands.push({ type: "UpsertEntity", entity: nextEntity });
        updated += 1;
      } else {
        unchanged += 1;
      }

      nextProvenanceIndex[compositeKey] = existing.id;
      nextBaseEntityStates[compositeKey] = { entityId: existing.id, kind: "column", floorId: floor.id, fields: archB };
    }

    // 3) Perdeler (PG1 grup ve DS kilidi %100 korunur!)
    for (const cand of nextCandidates.shearWalls) {
      const compositeKey = `${floor.id}::${cand.provenanceKey}`;
      seenCompositeKeys.add(compositeKey);
      const archB = buildShearWallFieldsB(cand);
      const existing = resolveEntityByCompositeKey(
        currentDoc.graph.shearWalls,
        floor.id,
        cand.provenanceKey,
        prevSnapshotA.entityProvenanceIndex,
      );

      if (!existing) {
        const newId = deterministicEntityId("wall", floor.id, cand.provenanceKey);
        const ecc = cand.worldLockedFace
          ? solveLinearEccentricityForWorldFace(cand.start, cand.end, cand.thicknessM, cand.worldLockedFace)
          : 0;
        const entity: ShearWallEntityV2 = {
          id: newId,
          nativeId: null,
          kind: "shearWall",
          name: cand.name,
          floorId: floor.id,
          materialId: defaultMaterialId,
          layer: "Perde",
          start: { ...cand.start },
          end: { ...cand.end },
          thicknessM: cand.thicknessM,
          heightOverrideM: null,
          baseOffsetM: 0,
          topOffsetM: 0,
          align: cand.align,
          eccentricityM: ecc,
          worldLockedFace: cand.worldLockedFace,
          groupCoreId: null,
          isShortHeadWall: false,
          isSubasman: cand.isSubasman,
          isBasementPerimeter: false,
          soilWaterLoad4431: null,
          rebarLockDS: { mode: "auto" },
          dwgProvenance: makeMergeProvenance(cand.provenanceKey, cand.sourceHandle, revisionTag, cand.sourceLayer),
        };
        commands.push({ type: "UpsertEntity", entity });
        added += 1;
        floorWallIdByKey.set(cand.provenanceKey, newId);
        effectiveWallsById.set(newId, entity);
        nextProvenanceIndex[compositeKey] = newId;
        nextBaseEntityStates[compositeKey] = { entityId: newId, kind: "shearWall", floorId: floor.id, fields: archB };
        continue;
      }

      floorWallIdByKey.set(cand.provenanceKey, existing.id);
      const baseA = prevSnapshotA.baseEntityStates[compositeKey]?.fields ?? extractMergeableFieldsFromEntity(existing);
      const model = extractMergeableFieldsFromEntity(existing);
      const diff = mergeFieldMap({
        entityId: existing.id,
        entityKind: "shearWall",
        provenanceKey: cand.provenanceKey,
        baseA,
        model,
        archB,
        conflictsOut: conflicts,
      });
      preservedEngineerEdits += diff.preservedCount;

      if (diff.updatedFieldCount > 0) {
        const nextStart = (diff.updates["start"] as Point2D | undefined) ?? existing.start;
        const nextEnd = (diff.updates["end"] as Point2D | undefined) ?? existing.end;
        const nextThickness = (diff.updates["thicknessM"] as number | undefined) ?? existing.thicknessM;
        const nextFace =
          diff.updates["worldLockedFace"] !== undefined
            ? (diff.updates["worldLockedFace"] as ShearWallEntityV2["worldLockedFace"])
            : existing.worldLockedFace;
        const nextEcc = nextFace
          ? solveLinearEccentricityForWorldFace(nextStart, nextEnd, nextThickness, nextFace)
          : existing.eccentricityM;
        const nextEntity: ShearWallEntityV2 = {
          ...existing,
          start: nextStart,
          end: nextEnd,
          thicknessM: nextThickness,
          worldLockedFace: nextFace,
          eccentricityM: nextEcc,
          ...(diff.updates["isSubasman"] !== undefined ? { isSubasman: diff.updates["isSubasman"] as boolean } : {}),
          dwgProvenance: {
            ...(existing.dwgProvenance ??
              makeMergeProvenance(cand.provenanceKey, cand.sourceHandle, revisionTag, cand.sourceLayer)),
            revisionTag,
          },
        };
        commands.push({ type: "UpsertEntity", entity: nextEntity });
        effectiveWallsById.set(nextEntity.id, nextEntity);
        updated += 1;
      } else {
        unchanged += 1;
      }

      nextProvenanceIndex[compositeKey] = existing.id;
      nextBaseEntityStates[compositeKey] = { entityId: existing.id, kind: "shearWall", floorId: floor.id, fields: archB };
    }

    // 4) Perde Boşlukları (v=0 kapı vs v>0 pencere)
    const wallOpeningsInDoc = currentDoc.graph.openings.filter(
      (o): o is ShearWallOpeningEntityV2 => o.ownerKind === "shearWall",
    );
    for (const cand of nextCandidates.wallOpenings) {
      const compositeKey = `${floor.id}::${cand.provenanceKey}`;
      seenCompositeKeys.add(compositeKey);
      const archB = buildWallOpeningFieldsB(cand);
      const hostWallId = floorWallIdByKey.get(cand.hostWallProvenanceKey);
      if (!hostWallId) continue;

      const existing = resolveEntityByCompositeKey(
        wallOpeningsInDoc,
        floor.id,
        cand.provenanceKey,
        prevSnapshotA.entityProvenanceIndex,
      );

      if (!existing) {
        const newId = deterministicEntityId("wop", floor.id, cand.provenanceKey);
        const entity = createShearWallOpeningV2({
          id: newId,
          name: cand.name,
          floorId: floor.id,
          hostId: hostWallId,
          uOffsetM: cand.uOffsetM,
          vBottomM: cand.vBottomM,
          widthM: cand.widthM,
          heightM: cand.heightM,
          dwgProvenance: makeMergeProvenance(cand.provenanceKey, cand.sourceHandle, revisionTag, cand.sourceLayer),
        });
        commands.push({ type: "UpsertEntity", entity });
        added += 1;
        nextProvenanceIndex[compositeKey] = newId;
        nextBaseEntityStates[compositeKey] = { entityId: newId, kind: "opening", floorId: floor.id, fields: archB };
        continue;
      }

      const baseA = prevSnapshotA.baseEntityStates[compositeKey]?.fields ?? extractMergeableFieldsFromEntity(existing);
      const model = extractMergeableFieldsFromEntity(existing);
      const diff = mergeFieldMap({
        entityId: existing.id,
        entityKind: "opening",
        provenanceKey: cand.provenanceKey,
        baseA,
        model,
        archB,
        conflictsOut: conflicts,
      });
      preservedEngineerEdits += diff.preservedCount;

      if (diff.updatedFieldCount > 0) {
        const nextEntity = createShearWallOpeningV2({
          id: existing.id,
          nativeId: existing.nativeId,
          name: existing.name,
          floorId: existing.floorId,
          hostId: existing.hostId,
          uOffsetM: (diff.updates["uOffsetM"] as number | undefined) ?? existing.uOffsetM,
          vBottomM: (diff.updates["vBottomM"] as number | undefined) ?? existing.vBottomM,
          widthM: (diff.updates["widthM"] as number | undefined) ?? existing.widthM,
          heightM: (diff.updates["heightM"] as number | undefined) ?? existing.heightM,
          openingRebar: existing.openingRebar,
          dwgProvenance: {
            ...(existing.dwgProvenance ??
              makeMergeProvenance(cand.provenanceKey, cand.sourceHandle, revisionTag, cand.sourceLayer)),
            revisionTag,
          },
        });
        commands.push({ type: "UpsertEntity", entity: nextEntity });
        updated += 1;
      } else {
        unchanged += 1;
      }

      nextProvenanceIndex[compositeKey] = existing.id;
      nextBaseEntityStates[compositeKey] = { entityId: existing.id, kind: "opening", floorId: floor.id, fields: archB };
    }

    // 5) Kirişler (N3: bölünmüş/ters parça tek kirişle eşleşir; mühendisin 30x60 & DS & tekil 10580'i korunur!)
    for (const cand of nextCandidates.beams) {
      const compositeKey = `${floor.id}::${cand.provenanceKey}`;
      seenCompositeKeys.add(compositeKey);
      const archB = buildBeamFieldsB(cand);
      const existing = resolveEntityByCompositeKey(
        currentDoc.graph.beams,
        floor.id,
        cand.provenanceKey,
        prevSnapshotA.entityProvenanceIndex,
      );

      if (!existing) {
        const newId = deterministicEntityId("beam", floor.id, cand.provenanceKey);
        const ecc = cand.worldLockedFace
          ? solveLinearEccentricityForWorldFace(cand.start, cand.end, cand.bM, cand.worldLockedFace)
          : 0;
        const lineLoadKnPerM = round6(DEFAULT_EXTERIOR_WALL_UNIT_WEIGHT_KN_M2 * DEFAULT_EXTERIOR_WALL_HEIGHT_M);
        const entity: BeamEntityV2 = {
          id: newId,
          nativeId: null,
          kind: "beam",
          role: cand.role,
          name: cand.name,
          floorId: floor.id,
          materialId: defaultMaterialId,
          layer: "Kiriş",
          start: { ...cand.start },
          end: { ...cand.end },
          bM: cand.bM,
          hM: cand.hM,
          align: cand.align,
          eccentricityM: ecc,
          worldLockedFace: cand.worldLockedFace,
          topOffsetM: 0,
          endTopOffsetM: 0,
          curveSagittaM: 0,
          isInverted: false,
          connections: { start: null, end: null },
          wallLoadSpec:
            cand.isExteriorWallLoaded && cand.wallLoadCauseId
              ? {
                  causeId: `${floor.id}:${cand.wallLoadCauseId}`,
                  wallHeightM: DEFAULT_EXTERIOR_WALL_HEIGHT_M,
                  unitWeightKnM2: round6(DEFAULT_EXTERIOR_WALL_UNIT_WEIGHT_KN_M2),
                  lineLoadKnPerM,
                }
              : null,
          rebarLockDS: { mode: "auto" },
          dwgProvenance: makeMergeProvenance(
            cand.provenanceKey,
            cand.sourceHandles[0] ?? null,
            revisionTag,
            cand.sourceLayer,
            {
              originalDirectionReversed: cand.originalDirectionReversed,
              splitFromRef: cand.splitFromRef,
            },
          ),
        };
        commands.push({ type: "UpsertEntity", entity });
        added += 1;
        floorBeamIdByKey.set(cand.provenanceKey, newId);
        effectiveBeamsById.set(newId, entity);
        nextProvenanceIndex[compositeKey] = newId;
        nextBaseEntityStates[compositeKey] = { entityId: newId, kind: "beam", floorId: floor.id, fields: archB };
        continue;
      }

      floorBeamIdByKey.set(cand.provenanceKey, existing.id);
      const baseA = prevSnapshotA.baseEntityStates[compositeKey]?.fields ?? extractMergeableFieldsFromEntity(existing);
      const model = extractMergeableFieldsFromEntity(existing);
      const diff = mergeFieldMap({
        entityId: existing.id,
        entityKind: "beam",
        provenanceKey: cand.provenanceKey,
        baseA,
        model,
        archB,
        conflictsOut: conflicts,
      });
      preservedEngineerEdits += diff.preservedCount;

      if (diff.updatedFieldCount > 0) {
        const nextStart = (diff.updates["start"] as Point2D | undefined) ?? existing.start;
        const nextEnd = (diff.updates["end"] as Point2D | undefined) ?? existing.end;
        const nextBM = (diff.updates["bM"] as number | undefined) ?? existing.bM;
        const nextHM = (diff.updates["hM"] as number | undefined) ?? existing.hM;
        const nextFace =
          diff.updates["worldLockedFace"] !== undefined
            ? (diff.updates["worldLockedFace"] as BeamEntityV2["worldLockedFace"])
            : existing.worldLockedFace;
        const nextEcc = nextFace
          ? solveLinearEccentricityForWorldFace(nextStart, nextEnd, nextBM, nextFace)
          : existing.eccentricityM;
        const nextEntity: BeamEntityV2 = {
          ...existing,
          role: (diff.updates["role"] as BeamEntityV2["role"] | undefined) ?? existing.role,
          start: nextStart,
          end: nextEnd,
          bM: nextBM,
          hM: nextHM,
          align: (diff.updates["align"] as BeamEntityV2["align"] | undefined) ?? existing.align,
          worldLockedFace: nextFace,
          eccentricityM: nextEcc,
          dwgProvenance: {
            ...(existing.dwgProvenance ??
              makeMergeProvenance(cand.provenanceKey, cand.sourceHandles[0] ?? null, revisionTag, cand.sourceLayer)),
            revisionTag,
            originalDirectionReversed: cand.originalDirectionReversed,
            splitFromRef: cand.splitFromRef,
          },
        };
        commands.push({ type: "UpsertEntity", entity: nextEntity });
        effectiveBeamsById.set(nextEntity.id, nextEntity);
        updated += 1;
      } else {
        unchanged += 1;
      }

      nextProvenanceIndex[compositeKey] = existing.id;
      nextBaseEntityStates[compositeKey] = { entityId: existing.id, kind: "beam", floorId: floor.id, fields: archB };
    }

    // 6) Döşemeler (her döşeme güncel kiriş/perde kimlikleriyle boundaryElementIds bağlar!)
    const floorFrameSegments: SlabBoundaryFrameSegment[] = [
      ...[...effectiveBeamsById.values()].map(
        (b): SlabBoundaryFrameSegment => ({ id: b.id, start: b.start, end: b.end }),
      ),
      ...[...effectiveWallsById.values()].map(
        (w): SlabBoundaryFrameSegment => ({ id: w.id, start: w.start, end: w.end }),
      ),
    ];
    const floorFrameIdByKey = new Map<string, string>([
      ...floorWallIdByKey.entries(),
      ...floorBeamIdByKey.entries(),
    ]);

    for (const cand of nextCandidates.slabs) {
      const compositeKey = `${floor.id}::${cand.provenanceKey}`;
      seenCompositeKeys.add(compositeKey);
      const archB = buildSlabFieldsB(cand);
      const existing = resolveEntityByCompositeKey(
        currentDoc.graph.slabs,
        floor.id,
        cand.provenanceKey,
        prevSnapshotA.entityProvenanceIndex,
      );

      if (!existing) {
        const newId = deterministicEntityId("slab", floor.id, cand.provenanceKey);
        const recipe = SLAB_LOAD_RECIPES_5LAYER.room;
        const contourCopy = cand.contour.map((p) => ({ x: p.x, y: p.y }));
        const boundaryElementIds = resolveSlabBoundaryElementIds(contourCopy, floorFrameSegments, {
          boundaryProvenanceKeys: cand.boundaryProvenanceKeys,
          provenanceKeyToEntityId: floorFrameIdByKey,
        });
        const entity: SlabEntityV2 = {
          id: newId,
          nativeId: null,
          kind: "slab",
          slabSystem: "plate",
          name: cand.name,
          floorId: floor.id,
          materialId: defaultMaterialId,
          layer: "Döşeme",
          contour: contourCopy,
          boundaryElementIds,
          thicknessM: cand.thicknessM,
          topOffsetM: 0,
          cantileverEdges: [],
          deadFinishLoadKnM2: knownFact(recipe.deadFinishLoadKnM2, "user", "accepted", ["adr-045:5layer:room"]),
          liveLoadKnM2: knownFact(recipe.liveLoadKnM2, "user", "accepted", ["adr-045:5layer:room"]),
          designAxisIds: [],
          openingIds: [],
          rebarLockDS: { mode: "auto" },
          dwgProvenance: makeMergeProvenance(cand.provenanceKey, null, revisionTag, "Döşeme"),
        };
        commands.push({ type: "UpsertEntity", entity });
        added += 1;
        floorSlabIdByKey.set(cand.provenanceKey, newId);
        nextProvenanceIndex[compositeKey] = newId;
        nextBaseEntityStates[compositeKey] = { entityId: newId, kind: "slab", floorId: floor.id, fields: archB };
        continue;
      }

      floorSlabIdByKey.set(cand.provenanceKey, existing.id);
      const baseA = prevSnapshotA.baseEntityStates[compositeKey]?.fields ?? extractMergeableFieldsFromEntity(existing);
      const model = extractMergeableFieldsFromEntity(existing);
      const diff = mergeFieldMap({
        entityId: existing.id,
        entityKind: "slab",
        provenanceKey: cand.provenanceKey,
        baseA,
        model,
        archB,
        conflictsOut: conflicts,
      });
      preservedEngineerEdits += diff.preservedCount;

      const nextContour = (diff.updates["contour"] as Point2D[] | undefined) ?? existing.contour;
      const resolvedBoundaryIds = resolveSlabBoundaryElementIds(nextContour, floorFrameSegments, {
        boundaryProvenanceKeys: cand.boundaryProvenanceKeys,
        provenanceKeyToEntityId: floorFrameIdByKey,
      });
      const nextBoundaryIds =
        resolvedBoundaryIds.length > 0
          ? resolvedBoundaryIds
          : existing.boundaryElementIds.filter(
              (id) => effectiveBeamsById.has(id) || effectiveWallsById.has(id),
            );
      const boundaryChanged =
        nextBoundaryIds.length !== existing.boundaryElementIds.length ||
        nextBoundaryIds.some((id, idx) => existing.boundaryElementIds[idx] !== id);

      if (diff.updatedFieldCount > 0 || boundaryChanged) {
        const nextEntity: SlabEntityV2 = {
          ...existing,
          ...(diff.updates["contour"] !== undefined ? { contour: nextContour } : {}),
          ...(diff.updates["thicknessM"] !== undefined ? { thicknessM: diff.updates["thicknessM"] as number } : {}),
          boundaryElementIds: nextBoundaryIds,
          dwgProvenance: {
            ...(existing.dwgProvenance ?? makeMergeProvenance(cand.provenanceKey, null, revisionTag, "Döşeme")),
            revisionTag,
          },
        };
        commands.push({ type: "UpsertEntity", entity: nextEntity });
        updated += 1;
      } else {
        unchanged += 1;
      }

      nextProvenanceIndex[compositeKey] = existing.id;
      nextBaseEntityStates[compositeKey] = { entityId: existing.id, kind: "slab", floorId: floor.id, fields: archB };
    }

    // 7) Tip-13 Döşeme Boşlukları
    const slabOpeningsInDoc = currentDoc.graph.openings.filter(
      (o): o is HorizontalOpeningEntityV2 => o.ownerKind === "slab",
    );
    for (const cand of nextCandidates.slabOpenings) {
      const compositeKey = `${floor.id}::${cand.provenanceKey}`;
      seenCompositeKeys.add(compositeKey);
      const archB = buildSlabOpeningFieldsB(cand);
      const hostSlabId = floorSlabIdByKey.get(cand.hostSlabProvenanceKey);
      if (!hostSlabId) continue;

      const existing = resolveEntityByCompositeKey(
        slabOpeningsInDoc,
        floor.id,
        cand.provenanceKey,
        prevSnapshotA.entityProvenanceIndex,
      );

      if (!existing) {
        const newId = deterministicEntityId("sop", floor.id, cand.provenanceKey);
        const entity: HorizontalOpeningEntityV2 = {
          id: newId,
          nativeId: null,
          kind: "opening",
          ownerKind: "slab",
          name: cand.name,
          floorId: floor.id,
          hostId: hostSlabId,
          polygonM: cand.polygonM.map((p) => ({ x: p.x, y: p.y })),
          minEdgeClearanceM: 0.2,
          affectsPunchingPerimeter: false,
          openingRebar: {
            enabled: true,
            barDiameterMm: DEFAULT_SLAB_OPENING_BAR_DIA_MM,
            barCountPerSide: DEFAULT_SLAB_OPENING_BAR_COUNT,
            anchorageLengthM: DEFAULT_SLAB_OPENING_ANCHORAGE_M,
            diagonalBarsEnabled: false,
          },
          dwgProvenance: makeMergeProvenance(cand.provenanceKey, cand.sourceHandle, revisionTag, cand.sourceLayer),
        };
        commands.push({ type: "UpsertEntity", entity });
        added += 1;
        nextProvenanceIndex[compositeKey] = newId;
        nextBaseEntityStates[compositeKey] = { entityId: newId, kind: "opening", floorId: floor.id, fields: archB };
        continue;
      }

      const baseA = prevSnapshotA.baseEntityStates[compositeKey]?.fields ?? extractMergeableFieldsFromEntity(existing);
      const model = extractMergeableFieldsFromEntity(existing);
      const diff = mergeFieldMap({
        entityId: existing.id,
        entityKind: "opening",
        provenanceKey: cand.provenanceKey,
        baseA,
        model,
        archB,
        conflictsOut: conflicts,
      });
      preservedEngineerEdits += diff.preservedCount;

      if (diff.updatedFieldCount > 0) {
        const nextEntity: HorizontalOpeningEntityV2 = {
          ...existing,
          ...(diff.updates["polygonM"] !== undefined ? { polygonM: diff.updates["polygonM"] as Point2D[] } : {}),
          dwgProvenance: {
            ...(existing.dwgProvenance ??
              makeMergeProvenance(cand.provenanceKey, cand.sourceHandle, revisionTag, cand.sourceLayer)),
            revisionTag,
          },
        };
        commands.push({ type: "UpsertEntity", entity: nextEntity });
        updated += 1;
      } else {
        unchanged += 1;
      }

      nextProvenanceIndex[compositeKey] = existing.id;
      nextBaseEntityStates[compositeKey] = { entityId: existing.id, kind: "opening", floorId: floor.id, fields: archB };
    }

    // 8) Merdivenler
    for (const cand of nextCandidates.stairs) {
      const compositeKey = `${floor.id}::${cand.provenanceKey}`;
      seenCompositeKeys.add(compositeKey);
      const archB = buildStairFieldsB(cand);
      const existing = resolveEntityByCompositeKey(
        currentDoc.graph.stairs,
        floor.id,
        cand.provenanceKey,
        prevSnapshotA.entityProvenanceIndex,
      );

      if (!existing) {
        const newId = deterministicEntityId("stair", floor.id, cand.provenanceKey);
        const entity: StairEntityV2 = {
          id: newId,
          nativeId: null,
          kind: "stair",
          name: cand.name,
          floorId: floor.id,
          materialId: defaultMaterialId,
          layer: "Merdiven",
          creationMode: cand.creationMode,
          stmTemplateName: null,
          routePolygonM: cand.routePolygonM.map((p) => ({ x: p.x, y: p.y })),
          origin: { ...cand.origin },
          rotationRad: 0,
          slabThicknessM: cand.slabThicknessM,
          mainBarDiaMm: cand.mainBarDiaMm,
          smartConnect2323: cand.smartConnect2323,
          analysisMode: "withStructure",
          areas: [
            {
              id: `${newId}-kol-1`,
              name: "KOL1",
              role: "flight",
              deadFinishLoadKnM2: knownFact(DEFAULT_STAIR_DEAD_FINISH_KN_M2, "user", "accepted"),
              liveLoadKnM2: knownFact(DEFAULT_STAIR_LIVE_LOAD_KN_M2, "user", "accepted"),
              riserCount: 8,
              riseM: round6(floor.heightM / 16),
              treadM: 0.28,
            },
            {
              id: `${newId}-sah-1`,
              name: "SAHANLIK",
              role: "landing",
              deadFinishLoadKnM2: knownFact(DEFAULT_STAIR_DEAD_FINISH_KN_M2, "user", "accepted"),
              liveLoadKnM2: knownFact(DEFAULT_STAIR_LIVE_LOAD_KN_M2, "user", "accepted"),
              riserCount: 0,
              riseM: 0,
              treadM: 0,
            },
            {
              id: `${newId}-kol-2`,
              name: "KOL2",
              role: "flight",
              deadFinishLoadKnM2: knownFact(DEFAULT_STAIR_DEAD_FINISH_KN_M2, "user", "accepted"),
              liveLoadKnM2: knownFact(DEFAULT_STAIR_LIVE_LOAD_KN_M2, "user", "accepted"),
              riserCount: 8,
              riseM: round6(floor.heightM / 16),
              treadM: 0.28,
            },
          ],
          edgeSupports: [
            { edgeIndex: 0, condition: "connectedToElement", connectedElementId: null },
            { edgeIndex: 2, condition: "connectedToElement", connectedElementId: null },
          ],
          designAxisIds: [],
          rebarLockDS: { mode: "auto" },
          dwgProvenance: makeMergeProvenance(cand.provenanceKey, cand.sourceHandle, revisionTag, cand.sourceLayer),
        };
        commands.push({ type: "UpsertEntity", entity });
        added += 1;
        nextProvenanceIndex[compositeKey] = newId;
        nextBaseEntityStates[compositeKey] = { entityId: newId, kind: "stair", floorId: floor.id, fields: archB };
        continue;
      }

      const baseA = prevSnapshotA.baseEntityStates[compositeKey]?.fields ?? extractMergeableFieldsFromEntity(existing);
      const model = extractMergeableFieldsFromEntity(existing);
      const diff = mergeFieldMap({
        entityId: existing.id,
        entityKind: "stair",
        provenanceKey: cand.provenanceKey,
        baseA,
        model,
        archB,
        conflictsOut: conflicts,
      });
      preservedEngineerEdits += diff.preservedCount;

      if (diff.updatedFieldCount > 0) {
        const nextEntity: StairEntityV2 = {
          ...existing,
          ...(diff.updates["origin"] !== undefined ? { origin: diff.updates["origin"] as Point2D } : {}),
          ...(diff.updates["routePolygonM"] !== undefined
            ? { routePolygonM: diff.updates["routePolygonM"] as Point2D[] | null }
            : {}),
          ...(diff.updates["slabThicknessM"] !== undefined
            ? { slabThicknessM: diff.updates["slabThicknessM"] as number }
            : {}),
          ...(diff.updates["mainBarDiaMm"] !== undefined
            ? { mainBarDiaMm: diff.updates["mainBarDiaMm"] as number }
            : {}),
          ...(diff.updates["smartConnect2323"] !== undefined
            ? { smartConnect2323: diff.updates["smartConnect2323"] as boolean }
            : {}),
          dwgProvenance: {
            ...(existing.dwgProvenance ??
              makeMergeProvenance(cand.provenanceKey, cand.sourceHandle, revisionTag, cand.sourceLayer)),
            revisionTag,
          },
        };
        commands.push({ type: "UpsertEntity", entity: nextEntity });
        updated += 1;
      } else {
        unchanged += 1;
      }

      nextProvenanceIndex[compositeKey] = existing.id;
      nextBaseEntityStates[compositeKey] = { entityId: existing.id, kind: "stair", floorId: floor.id, fields: archB };
    }
  }

  // 9) En Alt Katta Radye Temel
  if (nextCandidates.raft && currentDoc.graph.floors.length > 0) {
    const baseFloor = currentDoc.graph.floors[0]!;
    const cand = nextCandidates.raft;
    const compositeKey = `${baseFloor.id}::${cand.provenanceKey}`;
    seenCompositeKeys.add(compositeKey);
    const archB = buildRaftFieldsB(cand);
    const rafts = currentDoc.graph.foundations.filter(
      (f): f is RaftFoundationV2 => f.foundationKind === "raft",
    );
    const existing = resolveEntityByCompositeKey(
      rafts,
      baseFloor.id,
      cand.provenanceKey,
      prevSnapshotA.entityProvenanceIndex,
    );

    if (!existing) {
      const newId = deterministicEntityId("raft", baseFloor.id, cand.provenanceKey);
      const soil = currentDoc.graph.analysisSettings.tabs.foundationSoil;
      const entity: RaftFoundationV2 = {
        id: newId,
        nativeId: null,
        kind: "foundation",
        foundationKind: "raft",
        name: cand.name,
        floorId: baseFloor.id,
        materialId: defaultMaterialId,
        layer: "Radye",
        contour: archB["contour"] as Point2D[],
        thicknessM: cand.thicknessM,
        ampatmanM: cand.ampatmanM,
        meshTargetM: DEFAULT_RAFT_MESH_TARGET_M,
        momentAngleDeg: 0,
        subgradeReactionKoKnM3:
          soil.koKnM3.state === "known" ? structuredClone(soil.koKnM3) : unknownFact<number>("document"),
        bearingCapacityQtKnM2:
          soil.qtKnM2.state === "known" ? structuredClone(soil.qtKnM2) : unknownFact<number>("document"),
        isBeamSupported: false,
        designAxisIds: [],
        openingIds: [],
        rebarLockDS: { mode: "auto" },
        dwgProvenance: makeMergeProvenance(cand.provenanceKey, null, revisionTag, "Radye"),
      };
      commands.push({ type: "UpsertEntity", entity });
      added += 1;
      nextProvenanceIndex[compositeKey] = newId;
      nextBaseEntityStates[compositeKey] = {
        entityId: newId,
        kind: "foundation",
        floorId: baseFloor.id,
        fields: archB,
      };
    } else {
      const baseA = prevSnapshotA.baseEntityStates[compositeKey]?.fields ?? extractMergeableFieldsFromEntity(existing);
      const model = extractMergeableFieldsFromEntity(existing);
      const diff = mergeFieldMap({
        entityId: existing.id,
        entityKind: "foundation",
        provenanceKey: cand.provenanceKey,
        baseA,
        model,
        archB,
        conflictsOut: conflicts,
      });
      preservedEngineerEdits += diff.preservedCount;

      if (diff.updatedFieldCount > 0) {
        const nextEntity: RaftFoundationV2 = {
          ...existing,
          ...(diff.updates["contour"] !== undefined ? { contour: diff.updates["contour"] as Point2D[] } : {}),
          ...(diff.updates["thicknessM"] !== undefined ? { thicknessM: diff.updates["thicknessM"] as number } : {}),
          ...(diff.updates["ampatmanM"] !== undefined ? { ampatmanM: diff.updates["ampatmanM"] as number } : {}),
          dwgProvenance: {
            ...(existing.dwgProvenance ?? makeMergeProvenance(cand.provenanceKey, null, revisionTag, "Radye")),
            revisionTag,
          },
        };
        commands.push({ type: "UpsertEntity", entity: nextEntity });
        updated += 1;
      } else {
        unchanged += 1;
      }

      nextProvenanceIndex[compositeKey] = existing.id;
      nextBaseEntityStates[compositeKey] = {
        entityId: existing.id,
        kind: "foundation",
        floorId: baseFloor.id,
        fields: archB,
      };
    }
  }

  // Önceki mimaride olup B'de kaybolan elemanlar sessizce silinmez, sayılır ve izleri korunur
  let removedByArchitectSkipped = 0;
  for (const prevKey of Object.keys(prevSnapshotA.entityProvenanceIndex)) {
    if (!seenCompositeKeys.has(prevKey)) {
      removedByArchitectSkipped += 1;
      nextProvenanceIndex[prevKey] = prevSnapshotA.entityProvenanceIndex[prevKey]!;
      const prevBase = prevSnapshotA.baseEntityStates[prevKey];
      if (prevBase) {
        nextBaseEntityStates[prevKey] = prevBase;
      }
    }
  }

  const nextSnapshot: DwgImportSnapshot = {
    revisionTag,
    sourceSha256: nextCandidates.sourceSha256,
    unitResolution: nextCandidates.unitResolution,
    candidates: nextCandidates,
    entityProvenanceIndex: nextProvenanceIndex,
    baseEntityStates: nextBaseEntityStates,
  };

  // N3 Idempotency: Hiçbir ekleme/güncelleme yoksa belgeye tek bayt bile dokunulmaz!
  if (commands.length === 0) {
    return {
      document: currentDoc,
      nextSnapshot,
      added: 0,
      updated: 0,
      unchanged,
      preservedEngineerEdits,
      removedByArchitectSkipped,
      conflicts,
      warnings,
      idempotentNoOp: true,
    };
  }

  const bus = new CommandBus(currentDoc);
  bus.applyCommand({
    type: "BatchCommands",
    label: `Mimari DWG/DXF 3-yollu birleştirme (${revisionTag})`,
    commands,
  });

  return {
    document: bus.getDocument(),
    nextSnapshot,
    added,
    updated,
    unchanged,
    preservedEngineerEdits,
    removedByArchitectSkipped,
    conflicts,
    warnings,
    idempotentNoOp: false,
  };
}
