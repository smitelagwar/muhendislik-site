import {
  buildSolveRequestV1,
  canonicalJson,
  type BandBeamEntityV2,
  type BeamEndConnectionV2,
  type BeamEntityV2,
  type ColumnEntityV2,
  type HsyncadDocumentV2,
  type Point3D,
  type ShearWallEntityV2,
  type SixDof,
  type SolveLoadV1,
  type SolveRequestV1,
} from "../document-v2";

/**
 * Deterministik SolveRequest Oluşturucu (`qa-and-takeoff`)
 *
 * Kritik Değişmezler:
 * 1. `BandBeamEntityV2` (`BAND`) elemanları `frameMembers` rijitlik listesine ASLA eklenmez
 *    (`femStiffnessContribution === 0`, ayrı `constructiveBands` listesinde izlenir).
 * 2. Perde `bottomNotch_v0` (kapı sınır çentiği, v=0) ile `interiorHole_vPos` (pencere iç halkası, v>0)
 *    kesin olarak ayrıştırılır.
 * 3. `LoadEntityV2` / `Beam.wallLoadSpec (10580)` / `PartitionWall (DW)` arasında `causeId` bazlı
 *    çift yük çakışması varsa `blocked = true` döner (`N5` koruması).
 */

export interface ConstructiveBandRecordV1 {
  readonly entityId: string;
  readonly name: string;
  readonly floorId: string;
  readonly bandType: BandBeamEntityV2["bandType"];
  readonly bM: number;
  readonly hM: number;
  readonly lengthM: number;
  readonly femStiffnessContribution: 0;
  readonly includedInStiffnessMatrix: false;
}

export interface SolveRigidEndOffsetV1 {
  readonly memberEntityId: string;
  readonly memberKind: "beam" | "column";
  readonly startRigidZoneM: number;
  readonly endRigidZoneM: number;
  readonly eccentricityM: Point3D;
  readonly localAxisRad: number;
  readonly hasWorldLockedFace: boolean;
}

export interface SolveSupportSummaryV1 {
  readonly kind: "nodal" | "winklerSurface" | "stairEdge";
  readonly entityId: string;
  readonly nodeId?: string;
  readonly restrained?: SixDof<boolean>;
  readonly stiffness?: SixDof<number | null> | null;
  readonly subgradeReactionKoKnM3?: number | null;
  readonly edgeIndex?: number;
  readonly edgeCondition?: "free" | "pinned" | "fixed" | "connectedToElement";
}

export interface SolveShearWallOpeningPartitionV1 {
  readonly wallId: string;
  readonly bottomNotch_v0: readonly string[];
  readonly interiorHole_vPos: readonly string[];
}

export interface SolveMeshTargetsV1 {
  readonly slabMeshSizeM: number;
  readonly wallMeshSizeM: number;
  readonly raftMeshSizeM: number;
  readonly stairMeshSizeM: number;
  readonly maxMemoryBudgetMb: number;
}

export interface DeterministicSolveRequestV1 extends SolveRequestV1 {
  readonly blocked: boolean;
  readonly constructiveBands: readonly ConstructiveBandRecordV1[];
  readonly rigidEndOffsets: readonly SolveRigidEndOffsetV1[];
  readonly supports: readonly SolveSupportSummaryV1[];
  readonly meshTargets: SolveMeshTargetsV1;
  readonly shearWallOpeningDetails: readonly SolveShearWallOpeningPartitionV1[];
}

function sortById<T extends { id: string }>(items: readonly T[]): T[] {
  return [...items].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
}

function roundMetric(value: number): number {
  const rounded = Number(value.toFixed(6));
  return Object.is(rounded, -0) ? 0 : rounded;
}

function computeEndRigidZoneM(
  connection: BeamEndConnectionV2 | null,
  beamAngleRad: number,
  columnsById: ReadonlyMap<string, ColumnEntityV2>,
  beamsById: ReadonlyMap<string, BeamEntityV2>,
  wallsById: ReadonlyMap<string, ShearWallEntityV2>,
): number {
  if (!connection) {
    return 0;
  }
  if (connection.kind === "column") {
    const col = columnsById.get(connection.entityId);
    if (!col) {
      return 0;
    }
    if (col.sectionKind === "circle" && col.diameterM !== undefined) {
      return roundMetric(col.diameterM / 2);
    }
    const delta = beamAngleRad - col.rotationRad;
    const projectedHalf =
      0.5 * (Math.abs(Math.cos(delta)) * col.bM + Math.abs(Math.sin(delta)) * col.hM);
    return roundMetric(projectedHalf);
  }
  if (connection.kind === "wall") {
    const wall = wallsById.get(connection.entityId);
    if (!wall) {
      return 0;
    }
    return roundMetric(wall.thicknessM / 2);
  }
  const hostBeam = beamsById.get(connection.entityId);
  if (!hostBeam) {
    return 0;
  }
  return roundMetric(hostBeam.bM / 2);
}

/**
 * `HsyncadDocumentV2` üzerinden deterministik, hash-mühürlü `DeterministicSolveRequestV1` üretir.
 */
export function buildDeterministicSolveRequest(
  doc: HsyncadDocumentV2,
): DeterministicSolveRequestV1 {
  const base = buildSolveRequestV1(doc);
  const g = doc.graph;
  const blockingReasons: string[] = [...base.blockingReasons];

  // 1) BAND (Bant Kiriş) kesin yalıtımı: rijitlik listesinde ASLA bulunmaz
  const bandIdSet = new Set(g.bandBeams.map((bb) => bb.id));
  const safeFrameMembers = base.frameMembers.filter((m) => !bandIdSet.has(m.entityId));
  const constructiveBands: ConstructiveBandRecordV1[] = [];

  for (const band of sortById(g.bandBeams)) {
    if ((band.femStiffnessContribution as number) !== 0) {
      blockingReasons.push(
        `Bant kiriş (BAND) rijitlik ihlali (${band.id}): femStiffnessContribution 0 olmalıdır.`,
      );
    }
    const lengthM = roundMetric(Math.hypot(band.end.x - band.start.x, band.end.y - band.start.y));
    constructiveBands.push({
      entityId: band.id,
      name: band.name,
      floorId: band.floorId,
      bandType: band.bandType,
      bM: band.bM,
      hM: band.hM,
      lengthM,
      femStiffnessContribution: 0,
      includedInStiffnessMatrix: false,
    });
  }

  // 2) Perde kapı çentiği (bottomNotch_v0) vs pencere iç halkası (interiorHole_vPos) ayrımı ve doğrulaması
  const shearWallOpeningDetails: SolveShearWallOpeningPartitionV1[] = [];
  for (const wall of sortById(g.shearWalls)) {
    const wallOpenings = sortById(g.openings).filter(
      (op) => op.ownerKind === "shearWall" && op.hostId === wall.id,
    );
    const bottomNotchIds: string[] = [];
    const interiorHoleIds: string[] = [];

    for (const op of wallOpenings) {
      if (op.ownerKind !== "shearWall") {
        continue;
      }
      const vBot: number = op.vBottomM;
      if (op.boundaryKind === "bottomNotch_v0") {
        if (vBot !== 0 || op.contourSplitMode !== "boundaryNotch") {
          blockingReasons.push(
            `Perde kapı çentiği tutarsızlığı (${op.id}): bottomNotch_v0 için vBottomM === 0 ve boundaryNotch zorunludur.`,
          );
        }
        bottomNotchIds.push(op.id);
      } else {
        if (vBot <= 0 || op.contourSplitMode !== "interiorLoop") {
          blockingReasons.push(
            `Perde pencere iç halkası tutarsızlığı (${op.id}): interiorHole_vPos için vBottomM > 0 ve interiorLoop zorunludur.`,
          );
        }
        interiorHoleIds.push(op.id);
      }
    }

    shearWallOpeningDetails.push({
      wallId: wall.id,
      bottomNotch_v0: bottomNotchIds,
      interiorHole_vPos: interiorHoleIds,
    });
  }

  // 3) Rijit kol (rigid end offset) ve kaçıklık ofsetleri
  const columnsById = new Map(g.columns.map((c) => [c.id, c]));
  const beamsById = new Map(g.beams.map((b) => [b.id, b]));
  const wallsById = new Map(g.shearWalls.map((w) => [w.id, w]));

  const rigidEndOffsets: SolveRigidEndOffsetV1[] = [];
  for (const beam of sortById(g.beams)) {
    const angle = Math.atan2(beam.end.y - beam.start.y, beam.end.x - beam.start.x);
    const startRigidZoneM = computeEndRigidZoneM(
      beam.connections.start,
      angle,
      columnsById,
      beamsById,
      wallsById,
    );
    const endRigidZoneM = computeEndRigidZoneM(
      beam.connections.end,
      angle,
      columnsById,
      beamsById,
      wallsById,
    );
    rigidEndOffsets.push({
      memberEntityId: beam.id,
      memberKind: "beam",
      startRigidZoneM,
      endRigidZoneM,
      eccentricityM: {
        x: 0,
        y: beam.eccentricityM,
        z: beam.isInverted ? beam.hM / 2 : -beam.hM / 2,
      },
      localAxisRad: angle,
      hasWorldLockedFace: beam.worldLockedFace !== null,
    });
  }

  for (const col of sortById(g.columns)) {
    rigidEndOffsets.push({
      memberEntityId: col.id,
      memberKind: "column",
      startRigidZoneM: 0,
      endRigidZoneM: 0,
      eccentricityM: {
        x: col.eccentricityXM,
        y: col.eccentricityYM,
        z: 0,
      },
      localAxisRad: col.rotationRad,
      hasWorldLockedFace: col.worldLockedFaces !== null,
    });
  }

  // 4) Mesnetler (düğüm mesnetleri + radye Winkler + merdiven kenar mesnetleri)
  const supports: SolveSupportSummaryV1[] = [];
  for (const node of base.nodes) {
    const hasRestraint = node.restrained.some(Boolean);
    const hasSpring = node.stiffness !== null && node.stiffness.some((k) => k !== null && k > 0);
    if (hasRestraint || hasSpring) {
      supports.push({
        kind: "nodal",
        entityId: node.id,
        nodeId: node.id,
        restrained: node.restrained,
        stiffness: node.stiffness,
      });
    }
  }
  for (const fnd of sortById(g.foundations)) {
    if (fnd.foundationKind === "raft") {
      supports.push({
        kind: "winklerSurface",
        entityId: fnd.id,
        subgradeReactionKoKnM3: fnd.subgradeReactionKoKnM3.value,
      });
    }
  }
  for (const stair of sortById(g.stairs)) {
    for (const edge of stair.edgeSupports) {
      if (edge.condition !== "free") {
        supports.push({
          kind: "stairEdge",
          entityId: stair.id,
          edgeIndex: edge.edgeIndex,
          edgeCondition: edge.condition,
        });
      }
    }
  }

  // 5) Tek-Rota (causeId, loadCase) Yük Defteri ve çift yük çakışma denetimi (N5 / F5-C1)
  // Aynı rota içinde farklı loadCase (ör. 10030 üzerinde G + Q) geçerlidir;
  // aynı (causeId, loadCase) tekrarı veya aynı causeId'nin çapraz rotalara yazılması kesin reddedilir.
  const combinedLoads: SolveLoadV1[] = [];
  const routeByCauseId = new Map<string, { loadId: string; route: string }>();
  const seenCauseCase = new Map<string, { loadId: string; route: string }>();

  const registerLoad = (entry: SolveLoadV1): void => {
    const trimmedCause = entry.causeId.trim();
    if (!trimmedCause) {
      blockingReasons.push(`Geçersiz yük kaydı (${entry.loadId}): causeId boş olamaz.`);
      return;
    }
    const existingRoute = routeByCauseId.get(trimmedCause);
    if (existingRoute && existingRoute.route !== entry.route) {
      blockingReasons.push(
        `Çift yük çakışması (causeId="${trimmedCause}"): "${existingRoute.loadId}" (${existingRoute.route}) ile "${entry.loadId}" (${entry.route}) aynı fiziksel nedeni farklı rotalarda çift sayıyor.`,
      );
      return;
    }
    const pairKey = `${trimmedCause}::${entry.loadCase}`;
    const existingPair = seenCauseCase.get(pairKey);
    if (existingPair) {
      blockingReasons.push(
        `Çift yük çakışması (causeId="${trimmedCause}", loadCase="${entry.loadCase}"): "${existingPair.loadId}" (${existingPair.route}) ile "${entry.loadId}" (${entry.route}) aynı fiziksel nedeni ve yük durumunu çift sayıyor.`,
      );
      return;
    }
    if (!existingRoute) {
      routeByCauseId.set(trimmedCause, { loadId: entry.loadId, route: entry.route });
    }
    seenCauseCase.set(pairKey, { loadId: entry.loadId, route: entry.route });
    combinedLoads.push(entry);
  };

  // 5a) Açık LoadEntityV2 kayıtları
  for (const load of sortById(g.loads)) {
    registerLoad({
      loadId: load.id,
      causeId: load.causeId,
      route: load.route,
      loadCase: load.loadCase,
      targetEntityId: load.targetEntityId,
      magnitudeSI: load.magnitudeSI.value,
      unitSI: load.unitSI,
    });
  }

  // 5b) Bölme duvarları (DW): overridesUpperFloorBeam10580 === true ise kiriş 10580'i tekil ezer
  const overriddenBeamCauseIds = new Set<string>();
  for (const pw of sortById(g.partitionWalls)) {
    const lineLoadKnPerM =
      pw.unitWeightKnM2.state === "known"
        ? roundMetric(pw.unitWeightKnM2.value * pw.heightM)
        : null;
    if (pw.overridesUpperFloorBeam10580) {
      overriddenBeamCauseIds.add(pw.causeId);
      registerLoad({
        loadId: `dw-load-${pw.id}`,
        causeId: pw.causeId,
        route: "dw_override",
        loadCase: "G",
        targetEntityId: pw.id,
        magnitudeSI: lineLoadKnPerM,
        unitSI: "kN/m",
      });
    } else {
      registerLoad({
        loadId: `dw-load-${pw.id}`,
        causeId: pw.causeId,
        route: "line",
        loadCase: "G",
        targetEntityId: pw.id,
        magnitudeSI: lineLoadKnPerM,
        unitSI: "kN/m",
      });
    }
  }

  // 5c) Kiriş 10580 duvar yükleri (DW override tarafından ezilmediyse eklenir)
  for (const beam of sortById(g.beams)) {
    if (!beam.wallLoadSpec) {
      continue;
    }
    if (overriddenBeamCauseIds.has(beam.wallLoadSpec.causeId)) {
      continue;
    }
    registerLoad({
      loadId: `beam-10580-${beam.id}`,
      causeId: beam.wallLoadSpec.causeId,
      route: "10580",
      loadCase: "G",
      targetEntityId: beam.id,
      magnitudeSI: beam.wallLoadSpec.lineLoadKnPerM,
      unitSI: "kN/m",
    });
  }

  combinedLoads.sort((a, b) => {
    if (a.causeId !== b.causeId) {
      return a.causeId < b.causeId ? -1 : 1;
    }
    if (a.loadCase !== b.loadCase) {
      return a.loadCase < b.loadCase ? -1 : 1;
    }
    return a.loadId < b.loadId ? -1 : a.loadId > b.loadId ? 1 : 0;
  });

  // 6) Ağ hedefleri
  const meshTab = g.analysisSettings.tabs.finiteElementMesh;
  const meshTargets: SolveMeshTargetsV1 = {
    slabMeshSizeM: meshTab.slabMeshSizeM.value ?? 0.4,
    wallMeshSizeM: meshTab.wallMeshSizeM.value ?? 0.4,
    raftMeshSizeM: meshTab.raftMeshSizeM.value ?? 0.5,
    stairMeshSizeM: meshTab.stairMeshSizeM.value ?? 0.25,
    maxMemoryBudgetMb: meshTab.maxMemoryBudgetMb.value ?? 450,
  };

  const uniqueReasons = Array.from(new Set(blockingReasons)).sort();
  const blocked = uniqueReasons.length > 0;

  return {
    ...base,
    frameMembers: safeFrameMembers,
    loads: combinedLoads,
    blockedByConflicts: blocked,
    blocked,
    blockingReasons: uniqueReasons,
    constructiveBands,
    rigidEndOffsets,
    supports,
    meshTargets,
    shearWallOpeningDetails,
  };
}

export function serializeSolveRequestCanonical(request: DeterministicSolveRequestV1): string {
  return canonicalJson(request);
}
