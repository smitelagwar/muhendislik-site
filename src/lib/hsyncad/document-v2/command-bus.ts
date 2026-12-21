import { canonicalJson, computeDocumentHashes } from "./hashes";
import {
  CONCRETE_GRADE_CATALOG,
  createStandardConcreteMaterialV2,
  type AnalysisSettingsV2,
  type AnyGraphEntityV2,
  type BandBeamEntityV2,
  type BeamEntityV2,
  type ColumnEntityV2,
  type ConcreteGradeV2,
  type DraftingItemV2,
  type FloorV2,
  type FoundationEntityV2,
  type GraphEntityKindV2,
  type HorizontalOpeningEntityV2,
  type HsyncadDocumentV2,
  type LoadEntityV2,
  type MaterialV2,
  type OpeningEntityV2,
  type RcParameterDialogKey,
  type RcParameterDialogV2,
  type RebarLockDSV2,
  type RebarPoolV2,
  type ShearWallEntityV2,
  type ShearWallOpeningEntityV2,
  type SlabEntityV2,
  type StairEntityV2,
  type WorldLockedFaceV2,
} from "./types";

/**
 * Atomik CommandBus, Çoklu Seçim MixedPatch ve İç İçe Diyalog Taslak Motoru
 */

export type MultiSelectionFieldState<V> =
  | { readonly state: "uniform"; readonly value: V }
  | { readonly state: "mixed"; readonly distinctCount: number };

export function inspectMultiSelectionFields<
  T extends object,
  K extends keyof T,
>(
  items: readonly T[],
  keys: readonly K[],
): { [P in K]: MultiSelectionFieldState<T[P]> } {
  const result = {} as { [P in K]: MultiSelectionFieldState<T[P]> };

  for (const key of keys) {
    if (items.length === 0) {
      result[key] = { state: "mixed", distinctCount: 0 };
      continue;
    }
    const distinctMap = new Map<string, T[K]>();
    for (const item of items) {
      const value = item[key];
      const signature = canonicalJson(value);
      if (!distinctMap.has(signature)) {
        distinctMap.set(signature, value);
      }
    }
    if (distinctMap.size === 1) {
      const firstValue = items[0]![key];
      result[key] = { state: "uniform", value: firstValue };
    } else {
      result[key] = { state: "mixed", distinctCount: distinctMap.size };
    }
  }

  return result;
}

export type VisibilityPredicateMap<T extends Record<string, unknown>> = Partial<{
  [K in keyof T]: (effectiveValues: Partial<T>) => boolean;
}>;

export interface MixedSelectionDraft<T extends Record<string, unknown>> {
  readonly targetIds: readonly string[];
  readonly initialStates: { [K in keyof T]: MultiSelectionFieldState<T[K]> };
  readonly dirtyKeys: ReadonlySet<keyof T>;
  readonly values: Partial<T>;
  readonly visibilityPredicates: VisibilityPredicateMap<T>;
  setField<K extends keyof T>(key: K, value: T[K]): MixedSelectionDraft<T>;
}

function buildMixedSelectionDraft<T extends Record<string, unknown>>(
  targetIds: readonly string[],
  initialStates: { [K in keyof T]: MultiSelectionFieldState<T[K]> },
  dirtyKeys: ReadonlySet<keyof T>,
  values: Partial<T>,
  visibilityPredicates: VisibilityPredicateMap<T>,
): MixedSelectionDraft<T> {
  return {
    targetIds: [...targetIds],
    initialStates,
    dirtyKeys: new Set(dirtyKeys),
    values: { ...values },
    visibilityPredicates,
    setField<K extends keyof T>(key: K, value: T[K]): MixedSelectionDraft<T> {
      const nextDirty = new Set(dirtyKeys);
      nextDirty.add(key);
      const nextValues: Partial<T> = { ...values, [key]: value };
      return buildMixedSelectionDraft(
        targetIds,
        initialStates,
        nextDirty,
        nextValues,
        visibilityPredicates,
      );
    },
  };
}

export function createMixedSelectionDraft<T extends Record<string, unknown>>(
  targetIds: readonly string[],
  initialStates: { [K in keyof T]: MultiSelectionFieldState<T[K]> },
  visibilityPredicates: VisibilityPredicateMap<T> = {},
): MixedSelectionDraft<T> {
  return buildMixedSelectionDraft(
    targetIds,
    initialStates,
    new Set<keyof T>(),
    {},
    visibilityPredicates,
  );
}

/**
 * Yalnız kullanıcının dokunduğu (dirty) ve şu an görünür (visibilityPredicate === true) olan
 * alanları kalıcı yamaya derler. Gizlenen koşullu alanlar ASLA yamaya sızmaz.
 */
export function compileEffectiveMixedPatch<T extends Record<string, unknown>>(
  draft: MixedSelectionDraft<T>,
): Partial<T> {
  const effectiveValues: Partial<T> = {};
  for (const key of Object.keys(draft.initialStates) as Array<keyof T>) {
    const initial = draft.initialStates[key];
    if (initial.state === "uniform") {
      effectiveValues[key] = initial.value;
    }
  }
  for (const key of draft.dirtyKeys) {
    effectiveValues[key] = draft.values[key];
  }

  const patch: Partial<T> = {};
  for (const key of draft.dirtyKeys) {
    const predicate = draft.visibilityPredicates[key];
    if (predicate && !predicate(effectiveValues)) {
      continue;
    }
    patch[key] = draft.values[key];
  }
  return patch;
}

export type RebarTargetKindV2 =
  | "beam"
  | "column"
  | "shearWall"
  | "slab"
  | "band"
  | "foundation"
  | "stair";

export type DocumentCommandV2 =
  | { type: "UpsertEntity"; entity: AnyGraphEntityV2 }
  | { type: "RemoveEntity"; kind: GraphEntityKindV2; entityId: string }
  | { type: "RenameEntity"; entityId: string; name: string }
  | { type: "UpdateDrafting"; item: DraftingItemV2 }
  | { type: "RemoveDrafting"; itemId: string }
  | {
      type: "ApplyMixedPatch";
      targetKind: RebarTargetKindV2;
      targetIds: string[];
      patch: Record<string, unknown>;
    }
  | {
      type: "ResizeWithLockedFace";
      targetKind: "beam" | "column" | "shearWall";
      entityId: string;
      nextBM?: number;
      nextHM?: number;
      nextThicknessM?: number;
    }
  | {
      type: "UpdateRebarDS";
      targetKind: RebarTargetKindV2;
      entityId: string;
      action: "manualEdit" | "unlockAuto" | "markReviewed";
      summary?: string;
    }
  | { type: "UpsertMaterial"; material: MaterialV2 }
  | { type: "SwitchBuildingConcreteGrade"; targetGrade: ConcreteGradeV2 }
  | {
      type: "RecordAnalysisResult";
      modalFrequenciesHz: number[];
      source: "idecad_f9" | "hsyncad_preanalysis";
    }
  | { type: "UpsertFloor"; floor: FloorV2 }
  | {
      type: "UpdateAnalysisSettings";
      patch: Partial<AnalysisSettingsV2["tabs"]>;
    }
  | {
      type: "UpdateRebarPool";
      patch: Partial<RebarPoolV2["tabs"]>;
    }
  | {
      type: "UpdateRcParameters";
      dialogKey: RcParameterDialogKey;
      patch: Partial<RcParameterDialogV2>;
    }
  | { type: "BatchCommands"; label: string; commands: DocumentCommandV2[] };

const COSMETIC_PATCH_KEYS = new Set<string>(["name", "layer", "dwgProvenance"]);

function upsertById<T extends { id: string }>(list: T[], item: T): void {
  const index = list.findIndex((existing) => existing.id === item.id);
  if (index >= 0) {
    list[index] = item;
  } else {
    list.push(item);
  }
}

function removeById<T extends { id: string }>(list: T[], entityId: string): T | null {
  const index = list.findIndex((existing) => existing.id === entityId);
  if (index < 0) {
    return null;
  }
  const [removed] = list.splice(index, 1);
  return removed ?? null;
}

function validateBandBeam(band: BandBeamEntityV2): void {
  if (band.femStiffnessContribution !== 0) {
    throw new Error(
      `Bant kiriş (BAND) FEM rijitlik katkısı 0 olmalıdır; verilen değer: ${String(band.femStiffnessContribution)}.`,
    );
  }
  if (!Number.isFinite(band.bM) || band.bM <= 0 || !Number.isFinite(band.hM) || band.hM <= 0) {
    throw new Error(`Bant kiriş kesit boyutları pozitif olmalıdır (${band.name}).`);
  }
}

function validateShearWallOpening(doc: HsyncadDocumentV2, opening: ShearWallOpeningEntityV2): void {
  const hostWall = doc.graph.shearWalls.find((w) => w.id === opening.hostId);
  if (!hostWall) {
    throw new Error(`Perde boşluğu için sahip perde bulunamadı: ${opening.hostId}.`);
  }
  const openingId: string = opening.id;
  const vBottom: number = opening.vBottomM;
  const splitMode: string = opening.contourSplitMode;
  if (!Number.isFinite(vBottom) || vBottom < 0) {
    throw new Error(`Perde boşluğu alt kotu negatif olamaz: ${vBottom}.`);
  }
  if (opening.boundaryKind === "bottomNotch_v0") {
    if (vBottom !== 0 || splitMode !== "boundaryNotch") {
      throw new Error(
        `Perde kapı alt çentiği (bottomNotch_v0) için v = 0 ve boundaryNotch zorunludur (${openingId}).`,
      );
    }
    return;
  }
  if (vBottom <= 0 || splitMode !== "interiorLoop") {
    throw new Error(
      `Perde pencere iç halkası (interiorHole_vPos) için v > 0 zorunludur; v = 0 yalnız alt çentik olabilir (${openingId}).`,
    );
  }
}

function validateAndAttachHorizontalOpening(
  doc: HsyncadDocumentV2,
  opening: HorizontalOpeningEntityV2,
): void {
  if (opening.ownerKind === "slab") {
    const slab = doc.graph.slabs.find((s) => s.id === opening.hostId);
    if (!slab) {
      throw new Error(`Döşeme boşluğu için sahip döşeme bulunamadı: ${opening.hostId}.`);
    }
    if (!slab.openingIds.includes(opening.id)) {
      slab.openingIds.push(opening.id);
    }
    return;
  }
  const raft = doc.graph.foundations.find(
    (f) => f.id === opening.hostId && f.foundationKind === "raft",
  );
  if (!raft || raft.foundationKind !== "raft") {
    throw new Error(`Radye boşluğu için sahip radye temel bulunamadı: ${opening.hostId}.`);
  }
  if (!raft.openingIds.includes(opening.id)) {
    raft.openingIds.push(opening.id);
  }
}

function detachHorizontalOpening(doc: HsyncadDocumentV2, opening: OpeningEntityV2): void {
  if (opening.ownerKind === "slab") {
    const slab = doc.graph.slabs.find((s) => s.id === opening.hostId);
    if (slab) {
      slab.openingIds = slab.openingIds.filter((id) => id !== opening.id);
    }
  } else if (opening.ownerKind === "raft") {
    const raft = doc.graph.foundations.find(
      (f) => f.id === opening.hostId && f.foundationKind === "raft",
    );
    if (raft && raft.foundationKind === "raft") {
      raft.openingIds = raft.openingIds.filter((id) => id !== opening.id);
    }
  }
}

function validateLoadEntity(doc: HsyncadDocumentV2, load: LoadEntityV2): void {
  if (!load.causeId.trim()) {
    throw new Error(`Yük kaydı geçerli bir fiziksel neden kimliği (causeId) taşımalıdır (${load.id}).`);
  }
  for (const existing of doc.graph.loads) {
    if (existing.id === load.id || existing.causeId !== load.causeId) {
      continue;
    }
    if (existing.route !== load.route) {
      throw new Error(
        `Çift yük hatası (çapraz rota): "${load.causeId}" fiziksel nedeni zaten "${existing.id}" (${existing.route}) rotasında tanımlı; farklı "${load.route}" rotasına yazılamaz.`,
      );
    }
    if (existing.loadCase === load.loadCase) {
      throw new Error(
        `Çift yük hatası: "${load.causeId}" fiziksel nedeni ve "${load.loadCase}" yük durumu zaten "${existing.id}" (${existing.route}) yüküyle tanımlı.`,
      );
    }
  }
}

function transitionRebarLockOnGeometryChange(
  lock: RebarLockDSV2,
  nextRevision: number,
): RebarLockDSV2 {
  if (lock.mode === "locked" && (lock.lockedAtRevision === undefined || lock.lockedAtRevision < nextRevision)) {
    return {
      ...lock,
      mode: "review",
      reviewReason: "Geometri veya kesit değişikliği sonrası kilitli donatı inceleme bekliyor.",
    };
  }
  return lock;
}

function computeLockedFaceEccentricityForLinearMember(
  start: { x: number; y: number },
  end: { x: number; y: number },
  face: WorldLockedFaceV2,
  nextWidthM: number,
): number {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const length = Math.hypot(dx, dy);
  if (length < 1e-9) {
    throw new Error("Sıfır uzunluklu doğrusal elemanda sabit dünya yüzü hesaplanamaz.");
  }
  const nLocalX = -dy / length;
  const nLocalY = dx / length;

  const nwLen = Math.hypot(face.normalWorld.x, face.normalWorld.y);
  if (nwLen < 1e-9) {
    throw new Error("Sabit dünya yüzünün normal vektörü sıfır olamaz.");
  }
  const nwx = face.normalWorld.x / nwLen;
  const nwy = face.normalWorld.y / nwLen;

  const denom = nLocalX * nwx + nLocalY * nwy;
  if (Math.abs(denom) < 1e-9) {
    throw new Error("Sabit dünya yüzü normali eleman eksenine dik değil; kaçıklık çözülemiyor.");
  }
  const startProj = start.x * nwx + start.y * nwy;
  const targetCenterProj = face.offsetFromOriginM - nextWidthM / 2;
  const rawEcc = (targetCenterProj - startProj) / denom;
  return Object.is(rawEcc, -0) ? 0 : rawEcc;
}

function solveLockedColumnEccentricity(
  col: ColumnEntityV2,
  nextBM: number,
  nextHM: number,
): { eccentricityXM: number; eccentricityYM: number } {
  const faces = col.worldLockedFaces;
  if (!faces || (!faces.alongB && !faces.alongH)) {
    return { eccentricityXM: col.eccentricityXM, eccentricityYM: col.eccentricityYM };
  }

  let cx = col.position.x + col.eccentricityXM;
  let cy = col.position.y + col.eccentricityYM;

  const normalize = (f: WorldLockedFaceV2): { nx: number; ny: number; d: number } => {
    const len = Math.hypot(f.normalWorld.x, f.normalWorld.y);
    if (len < 1e-9) {
      throw new Error(`Kolon sabit yüz normali geçersiz (${col.id}).`);
    }
    return { nx: f.normalWorld.x / len, ny: f.normalWorld.y / len, d: f.offsetFromOriginM };
  };

  if (faces.alongB && faces.alongH) {
    const fb = normalize(faces.alongB);
    const fh = normalize(faces.alongH);
    const rhsB = fb.d - nextBM / 2;
    const rhsH = fh.d - nextHM / 2;
    const det = fb.nx * fh.ny - fb.ny * fh.nx;
    if (Math.abs(det) < 1e-9) {
      throw new Error(`Kolon sabit yüzleri doğrusal bağımsız değil (${col.id}).`);
    }
    cx = (rhsB * fh.ny - fb.ny * rhsH) / det;
    cy = (fb.nx * rhsH - rhsB * fh.nx) / det;
  } else if (faces.alongB) {
    const fb = normalize(faces.alongB);
    const currentProj = cx * fb.nx + cy * fb.ny;
    const delta = fb.d - nextBM / 2 - currentProj;
    cx += delta * fb.nx;
    cy += delta * fb.ny;
  } else if (faces.alongH) {
    const fh = normalize(faces.alongH);
    const currentProj = cx * fh.nx + cy * fh.ny;
    const delta = fh.d - nextHM / 2 - currentProj;
    cx += delta * fh.nx;
    cy += delta * fh.ny;
  }

  const ex = cx - col.position.x;
  const ey = cy - col.position.y;
  return {
    eccentricityXM: Object.is(ex, -0) ? 0 : ex,
    eccentricityYM: Object.is(ey, -0) ? 0 : ey,
  };
}

function getRebarTargetCollection(
  doc: HsyncadDocumentV2,
  targetKind: RebarTargetKindV2,
): Array<{ id: string; rebarLockDS: RebarLockDSV2 }> {
  switch (targetKind) {
    case "beam":
      return doc.graph.beams;
    case "column":
      return doc.graph.columns;
    case "shearWall":
      return doc.graph.shearWalls;
    case "slab":
      return doc.graph.slabs;
    case "band":
      return doc.graph.bandBeams;
    case "foundation":
      return doc.graph.foundations;
    case "stair":
      return doc.graph.stairs;
  }
}

function applySingleCommandInPlace(
  doc: HsyncadDocumentV2,
  cmd: DocumentCommandV2,
  nextRevision: number,
): void {
  switch (cmd.type) {
    case "UpsertEntity": {
      const entity = structuredClone(cmd.entity);
      switch (entity.kind) {
        case "axis":
          upsertById(doc.graph.axes, entity);
          return;
        case "column":
          upsertById(doc.graph.columns, entity);
          return;
        case "beam":
          upsertById(doc.graph.beams, entity);
          return;
        case "band":
          validateBandBeam(entity);
          upsertById(doc.graph.bandBeams, entity);
          return;
        case "shearWall":
          upsertById(doc.graph.shearWalls, entity);
          return;
        case "partitionWall":
          upsertById(doc.graph.partitionWalls, entity);
          return;
        case "slab":
          upsertById(doc.graph.slabs, entity);
          return;
        case "foundation":
          upsertById(doc.graph.foundations, entity);
          return;
        case "stair":
          upsertById(doc.graph.stairs, entity);
          return;
        case "opening":
          if (entity.ownerKind === "shearWall") {
            validateShearWallOpening(doc, entity);
          } else {
            validateAndAttachHorizontalOpening(doc, entity);
          }
          upsertById(doc.graph.openings, entity);
          return;
        case "designAxis":
          upsertById(doc.graph.designAxes, entity);
          return;
        case "load":
          validateLoadEntity(doc, entity);
          upsertById(doc.graph.loads, entity);
          return;
      }
      return;
    }

    case "RemoveEntity": {
      switch (cmd.kind) {
        case "axis":
          removeById(doc.graph.axes, cmd.entityId);
          return;
        case "column":
          removeById(doc.graph.columns, cmd.entityId);
          return;
        case "beam":
          removeById(doc.graph.beams, cmd.entityId);
          return;
        case "band":
          removeById(doc.graph.bandBeams, cmd.entityId);
          return;
        case "shearWall":
          removeById(doc.graph.shearWalls, cmd.entityId);
          return;
        case "partitionWall":
          removeById(doc.graph.partitionWalls, cmd.entityId);
          return;
        case "slab":
          removeById(doc.graph.slabs, cmd.entityId);
          return;
        case "foundation":
          removeById(doc.graph.foundations, cmd.entityId);
          return;
        case "stair":
          removeById(doc.graph.stairs, cmd.entityId);
          return;
        case "opening": {
          const removed = removeById(doc.graph.openings, cmd.entityId);
          if (removed) {
            detachHorizontalOpening(doc, removed);
          }
          return;
        }
        case "designAxis":
          removeById(doc.graph.designAxes, cmd.entityId);
          return;
        case "load":
          removeById(doc.graph.loads, cmd.entityId);
          return;
      }
      return;
    }

    case "RenameEntity": {
      if (!cmd.name.trim()) {
        throw new Error("Eleman adı boş olamaz.");
      }
      const collections: Array<Array<{ id: string; name: string }>> = [
        doc.graph.axes,
        doc.graph.columns,
        doc.graph.beams,
        doc.graph.bandBeams,
        doc.graph.shearWalls,
        doc.graph.partitionWalls,
        doc.graph.slabs,
        doc.graph.foundations,
        doc.graph.stairs,
        doc.graph.openings,
        doc.graph.designAxes,
        doc.graph.loads,
      ];
      for (const col of collections) {
        const target = col.find((e) => e.id === cmd.entityId);
        if (target) {
          target.name = cmd.name;
          return;
        }
      }
      throw new Error(`Yeniden adlandırılacak eleman bulunamadı: ${cmd.entityId}.`);
    }

    case "UpdateDrafting": {
      upsertById(doc.drafting, structuredClone(cmd.item));
      return;
    }

    case "RemoveDrafting": {
      removeById(doc.drafting, cmd.itemId);
      return;
    }

    case "ApplyMixedPatch": {
      const collection = getRebarTargetCollection(doc, cmd.targetKind);
      const definedEntries = Object.entries(cmd.patch).filter(([, v]) => v !== undefined);
      const hasPhysicalChange = definedEntries.some(([k]) => !COSMETIC_PATCH_KEYS.has(k));

      for (const targetId of cmd.targetIds) {
        const entity = collection.find((item) => item.id === targetId);
        if (!entity) {
          throw new Error(`Yama uygulanacak eleman bulunamadı (${cmd.targetKind}:${targetId}).`);
        }
        const record = entity as unknown as Record<string, unknown>;
        for (const [key, value] of definedEntries) {
          if (key === "id" || key === "kind") {
            throw new Error(`Değiştirilemez kimlik alanı yama ile ezilemez: ${key}.`);
          }
          if (cmd.targetKind === "band" && key === "femStiffnessContribution" && value !== 0) {
            throw new Error("Bant kiriş (BAND) FEM rijitlik katkısı 0 dışında bir değere çekilemez.");
          }
          record[key] = structuredClone(value);
        }
        if (hasPhysicalChange) {
          entity.rebarLockDS = transitionRebarLockOnGeometryChange(entity.rebarLockDS, nextRevision);
        }
      }
      return;
    }

    case "ResizeWithLockedFace": {
      if (cmd.targetKind === "beam") {
        const beam: BeamEntityV2 | undefined = doc.graph.beams.find((b) => b.id === cmd.entityId);
        if (!beam) {
          throw new Error(`Boyutlandırılacak kiriş bulunamadı: ${cmd.entityId}.`);
        }
        const nextBM = cmd.nextBM ?? beam.bM;
        const nextHM = cmd.nextHM ?? beam.hM;
        if (!Number.isFinite(nextBM) || nextBM <= 0 || !Number.isFinite(nextHM) || nextHM <= 0) {
          throw new Error("Kiriş kesit boyutları pozitif olmalıdır.");
        }
        if (beam.worldLockedFace) {
          beam.eccentricityM = computeLockedFaceEccentricityForLinearMember(
            beam.start,
            beam.end,
            beam.worldLockedFace,
            nextBM,
          );
        }
        beam.bM = nextBM;
        beam.hM = nextHM;
        beam.rebarLockDS = transitionRebarLockOnGeometryChange(beam.rebarLockDS, nextRevision);
        return;
      }

      if (cmd.targetKind === "shearWall") {
        const wall: ShearWallEntityV2 | undefined = doc.graph.shearWalls.find((w) => w.id === cmd.entityId);
        if (!wall) {
          throw new Error(`Boyutlandırılacak perde bulunamadı: ${cmd.entityId}.`);
        }
        const nextThickness = cmd.nextThicknessM ?? cmd.nextBM ?? wall.thicknessM;
        if (!Number.isFinite(nextThickness) || nextThickness <= 0) {
          throw new Error("Perde kalınlığı pozitif olmalıdır.");
        }
        if (wall.worldLockedFace) {
          wall.eccentricityM = computeLockedFaceEccentricityForLinearMember(
            wall.start,
            wall.end,
            wall.worldLockedFace,
            nextThickness,
          );
        }
        wall.thicknessM = nextThickness;
        wall.rebarLockDS = transitionRebarLockOnGeometryChange(wall.rebarLockDS, nextRevision);
        return;
      }

      const col: ColumnEntityV2 | undefined = doc.graph.columns.find((c) => c.id === cmd.entityId);
      if (!col) {
        throw new Error(`Boyutlandırılacak kolon bulunamadı: ${cmd.entityId}.`);
      }
      const nextBM = cmd.nextBM ?? col.bM;
      const nextHM = cmd.nextHM ?? col.hM;
      if (!Number.isFinite(nextBM) || nextBM <= 0 || !Number.isFinite(nextHM) || nextHM <= 0) {
        throw new Error("Kolon kesit boyutları pozitif olmalıdır.");
      }
      const nextEcc = solveLockedColumnEccentricity(col, nextBM, nextHM);
      col.bM = nextBM;
      col.hM = nextHM;
      col.eccentricityXM = nextEcc.eccentricityXM;
      col.eccentricityYM = nextEcc.eccentricityYM;
      col.rebarLockDS = transitionRebarLockOnGeometryChange(col.rebarLockDS, nextRevision);
      return;
    }

    case "UpdateRebarDS": {
      const collection = getRebarTargetCollection(doc, cmd.targetKind);
      const target = collection.find((e) => e.id === cmd.entityId);
      if (!target) {
        throw new Error(`DS donatı kilidi güncellenecek eleman bulunamadı (${cmd.targetKind}:${cmd.entityId}).`);
      }
      if (cmd.action === "manualEdit") {
        target.rebarLockDS = {
          mode: "locked",
          lockedAtRevision: nextRevision,
          ...(cmd.summary !== undefined ? { manualBarsSummary: cmd.summary } : {}),
        };
      } else if (cmd.action === "unlockAuto") {
        target.rebarLockDS = { mode: "auto" };
      } else {
        target.rebarLockDS = {
          mode: "locked",
          lockedAtRevision: nextRevision,
          ...(target.rebarLockDS.manualBarsSummary !== undefined
            ? { manualBarsSummary: target.rebarLockDS.manualBarsSummary }
            : {}),
        };
      }
      return;
    }

    case "UpsertMaterial": {
      const mat = structuredClone(cmd.material);
      if (mat.kind === "concrete") {
        const existingOtherConcrete = doc.graph.materials.find(
          (m) => m.kind === "concrete" && m.id !== mat.id,
        );
        if (existingOtherConcrete) {
          throw new Error(
            `Tek beton sınıfı kuralı: binada zaten "${existingOtherConcrete.concreteGrade ?? existingOtherConcrete.name}" tanımlı; ikinci beton sınıfı ("${mat.concreteGrade ?? mat.name}") eklenemez.`,
          );
        }
      }
      upsertById(doc.graph.materials, mat);
      return;
    }

    case "SwitchBuildingConcreteGrade": {
      if (!(cmd.targetGrade in CONCRETE_GRADE_CATALOG)) {
        throw new Error(`Desteklenmeyen beton sınıfı: ${cmd.targetGrade}.`);
      }
      const existingConcrete = doc.graph.materials.find((m) => m.kind === "concrete");
      const targetId = existingConcrete?.id ?? "mat-c25";
      const replacement = createStandardConcreteMaterialV2(cmd.targetGrade, targetId, "user");
      doc.graph.materials = [
        replacement,
        ...doc.graph.materials.filter((m) => m.kind !== "concrete"),
      ];
      // Tüm taşıyıcı elemanların beton referansını tek beton kimliğine eşle
      const concreteUsers: Array<Array<{ materialId: string }>> = [
        doc.graph.columns,
        doc.graph.beams,
        doc.graph.bandBeams,
        doc.graph.shearWalls,
        doc.graph.slabs,
        doc.graph.foundations,
        doc.graph.stairs,
      ];
      for (const group of concreteUsers) {
        for (const item of group) {
          item.materialId = targetId;
        }
      }
      return;
    }

    case "RecordAnalysisResult": {
      const hashes = computeDocumentHashes(doc);
      doc.graph.analysisCache = {
        status: "valid",
        physicsHashAtSolve: hashes.physicsHash,
        solveHashAtSolve: hashes.solveHash,
        source: cmd.source,
        modalFrequenciesHz: [...cmd.modalFrequenciesHz],
        recordedAtIso: new Date().toISOString(),
      };
      return;
    }

    case "UpsertFloor": {
      upsertById(doc.graph.floors, structuredClone(cmd.floor));
      return;
    }

    case "UpdateAnalysisSettings": {
      doc.graph.analysisSettings.tabs = {
        ...doc.graph.analysisSettings.tabs,
        ...structuredClone(cmd.patch),
      };
      return;
    }

    case "UpdateRebarPool": {
      doc.graph.rebarPool.tabs = {
        ...doc.graph.rebarPool.tabs,
        ...structuredClone(cmd.patch),
      };
      return;
    }

    case "UpdateRcParameters": {
      const existing = doc.graph.rcParameters.dialogs[cmd.dialogKey];
      if (!existing) {
        throw new Error(
          `Desteklenmeyen betonarme parametre diyaloğu anahtarı: ${String(cmd.dialogKey)}.`,
        );
      }
      doc.graph.rcParameters.dialogs[cmd.dialogKey] = {
        ...existing,
        ...structuredClone(cmd.patch),
      };
      return;
    }

    case "BatchCommands": {
      for (const subCmd of cmd.commands) {
        applySingleCommandInPlace(doc, subCmd, nextRevision);
      }
      return;
    }
  }
}

function invalidateAnalysisCacheIfNeeded(
  doc: HsyncadDocumentV2,
  cmd: DocumentCommandV2,
): void {
  if (cmd.type === "RecordAnalysisResult") {
    return;
  }
  const cache = doc.graph.analysisCache;
  if (cache.status !== "valid") {
    return;
  }
  const hashesAfter = computeDocumentHashes(doc);
  if (
    hashesAfter.physicsHash !== cache.physicsHashAtSolve ||
    hashesAfter.solveHash !== cache.solveHashAtSolve
  ) {
    cache.status = "stale";
  }
}

interface DialogTransactionFrame {
  readonly label: string;
  draftDoc: HsyncadDocumentV2;
  commands: DocumentCommandV2[];
}

export class CommandBus {
  private document: HsyncadDocumentV2;
  private undoStack: HsyncadDocumentV2[] = [];
  private redoStack: HsyncadDocumentV2[] = [];
  private journal: DocumentCommandV2[] = [];
  private redoJournal: DocumentCommandV2[] = [];
  private dialogStack: DialogTransactionFrame[] = [];

  constructor(initialDocument: HsyncadDocumentV2) {
    this.document = structuredClone(initialDocument);
  }

  getDocument(): HsyncadDocumentV2 {
    return this.document;
  }

  getWorkingDraft(): HsyncadDocumentV2 {
    if (this.dialogStack.length > 0) {
      return this.dialogStack[this.dialogStack.length - 1]!.draftDoc;
    }
    return this.document;
  }

  getJournal(): DocumentCommandV2[] {
    return structuredClone(this.journal);
  }

  getUndoCount(): number {
    return this.undoStack.length;
  }

  getRedoCount(): number {
    return this.redoStack.length;
  }

  hasActiveDialogTransaction(): boolean {
    return this.dialogStack.length > 0;
  }

  applyCommand(command: DocumentCommandV2): HsyncadDocumentV2 {
    const nextDoc = structuredClone(this.document);
    const nextRevision = nextDoc.revision + 1;
    applySingleCommandInPlace(nextDoc, command, nextRevision);
    invalidateAnalysisCacheIfNeeded(nextDoc, command);
    nextDoc.revision = nextRevision;

    this.undoStack.push(this.document);
    this.redoStack = [];
    this.journal.push(structuredClone(command));
    this.redoJournal = [];
    this.document = nextDoc;
    return this.document;
  }

  undo(): HsyncadDocumentV2 {
    if (this.dialogStack.length > 0) {
      throw new Error("Açık diyalog taslağı varken kalıcı geri alma (undo) çalıştırılamaz.");
    }
    const previous = this.undoStack.pop();
    if (!previous) {
      return this.document;
    }
    this.redoStack.push(this.document);
    const poppedCmd = this.journal.pop();
    if (poppedCmd) {
      this.redoJournal.push(poppedCmd);
    }
    this.document = previous;
    return this.document;
  }

  redo(): HsyncadDocumentV2 {
    if (this.dialogStack.length > 0) {
      throw new Error("Açık diyalog taslağı varken kalıcı yineleme (redo) çalıştırılamaz.");
    }
    const restored = this.redoStack.pop();
    if (!restored) {
      return this.document;
    }
    this.undoStack.push(this.document);
    const restoredCmd = this.redoJournal.pop();
    if (restoredCmd) {
      this.journal.push(restoredCmd);
    }
    this.document = restored;
    return this.document;
  }

  beginDialogTransaction(label: string): void {
    if (this.dialogStack.length > 0) {
      throw new Error("Zaten açık bir kök diyalog işlemi var; alt diyalog için beginChildDialog kullanın.");
    }
    this.dialogStack.push({
      label,
      draftDoc: structuredClone(this.document),
      commands: [],
    });
  }

  beginChildDialog(label: string): void {
    const parent = this.dialogStack[this.dialogStack.length - 1];
    if (!parent) {
      throw new Error("Alt diyalog açmak için önce bir ana diyalog işlemi başlatılmalıdır.");
    }
    this.dialogStack.push({
      label,
      draftDoc: structuredClone(parent.draftDoc),
      commands: [],
    });
  }

  stageDialogCommand(command: DocumentCommandV2): HsyncadDocumentV2 {
    const frame = this.dialogStack[this.dialogStack.length - 1];
    if (!frame) {
      throw new Error("Taslak komutu sahnelemek için açık bir diyalog işlemi bulunmalıdır.");
    }
    const candidate = structuredClone(frame.draftDoc);
    const previewRevision = this.document.revision + 1;
    applySingleCommandInPlace(candidate, command, previewRevision);
    invalidateAnalysisCacheIfNeeded(candidate, command);
    frame.draftDoc = candidate;
    frame.commands.push(structuredClone(command));
    return frame.draftDoc;
  }

  commitChildDialog(): void {
    if (this.dialogStack.length < 2) {
      throw new Error("Onaylanacak açık alt diyalog bulunamadı.");
    }
    const child = this.dialogStack.pop()!;
    const parent = this.dialogStack[this.dialogStack.length - 1]!;
    parent.draftDoc = child.draftDoc;
    parent.commands.push(...child.commands);
  }

  cancelChildDialog(): void {
    if (this.dialogStack.length < 2) {
      throw new Error("İptal edilecek açık alt diyalog bulunamadı.");
    }
    this.dialogStack.pop();
  }

  commitDialogTransaction(): HsyncadDocumentV2 {
    if (this.dialogStack.length !== 1) {
      throw new Error(
        this.dialogStack.length === 0
          ? "Onaylanacak açık diyalog işlemi bulunamadı."
          : "Ana diyalog onaylanmadan önce açık alt diyaloglar kapatılmalıdır.",
      );
    }
    const root = this.dialogStack.pop()!;
    if (root.commands.length === 0) {
      return this.document;
    }
    const atomicCommand: DocumentCommandV2 =
      root.commands.length === 1
        ? root.commands[0]!
        : { type: "BatchCommands", label: root.label, commands: root.commands };
    return this.applyCommand(atomicCommand);
  }

  /**
   * Ana diyalog İptal (N2): tüm alt onaylar dahil bütün taslak yığını atılır;
   * kalıcı belge, revizyon, undo/redo, günlük ve F9 önbelleği 0 değişimle korunur.
   */
  cancelDialogTransaction(): void {
    this.dialogStack = [];
  }
}

export function replayCommands(
  initialDocument: HsyncadDocumentV2,
  journal: readonly DocumentCommandV2[],
): HsyncadDocumentV2 {
  const bus = new CommandBus(initialDocument);
  for (const command of journal) {
    bus.applyCommand(command);
  }
  return bus.getDocument();
}
