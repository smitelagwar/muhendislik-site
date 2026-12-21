/**
 * Sürümden Bağımsız Anlamsal Dışa Aktarım Ara Temsili (`SemanticExportIR`).
 *
 * `HsyncadDocumentV2` tek-sahipli grafını `.ide10` ve `.ide11` derleyicilerinin
 * ortak tüketeceği deterministik, sıradan bağımsız ve fiziksel olarak çözümlenmiş
 * ara temsile dönüştürür (KARAR-D01 / KARAR-D02).
 */

import {
  EXACT_TF_TO_KN,
  type AxisEntityV2,
  type BandBeamEntityV2,
  type BeamEntityV2,
  type BeamWallLoadSpecV2,
  type ColumnEntityV2,
  type DesignAxisEntityV2,
  type FactSource,
  type FloorV2,
  type FoundationEntityV2,
  type HsyncadDocumentV2,
  type LoadEntityV2,
  type MaterialV2,
  type MigrationConflictV2,
  type NativeOpaqueEnvelopeV2,
  type OpeningEntityV2,
  type PartitionWallEntityV2,
  type Point2D,
  type RaftFoundationV2,
  type RebarLockDSV2,
  type RebarPoolTabKey,
  type ShearWallEntityV2,
  type SlabEntityV2,
  type StairEntityV2,
} from "../document-v2";

export interface DerivedRaftEdgeDescriptor {
  id: string;
  raftId: string;
  floorId: string;
  edgeIndex: number;
  name: string;
  start: Point2D;
  end: Point2D;
}

/**
 * Radye temel konturundan deterministik `prim=45` Radye Döşeme Kenarı segmentlerini üretir.
 * 3 karakter ad (`R01..R09`, `R10..`) v11 `1391 B` (`r0=0, r1=[RD]`) sözleşmesiyle tam uyumludur.
 */
export function deriveRaftEdgeDescriptors(raft: RaftFoundationV2): DerivedRaftEdgeDescriptor[] {
  const n = raft.contour.length;
  if (n < 3) return [];
  const out: DerivedRaftEdgeDescriptor[] = [];
  for (let i = 0; i < n; i++) {
    const start = raft.contour[i]!;
    const end = raft.contour[(i + 1) % n]!;
    out.push({
      id: `${raft.id}::edge-${i}`,
      raftId: raft.id,
      floorId: raft.floorId,
      edgeIndex: i,
      name: `R${String(i + 1).padStart(2, "0")}`,
      start: { ...start },
      end: { ...end },
    });
  }
  return out;
}

export interface SemanticFloorIR {
  id: string;
  name: string;
  index: number;
  elevationM: number;
  heightM: number;
  architecturalOffsetM: number;
  isRigidX: boolean;
  isRigidY: boolean;
  isBasement: boolean;
  isElevatorMachineRoom: boolean;
  liveLoadParticipationN: number | null;
}

export interface SemanticMaterialIR {
  id: string;
  name: string;
  kind: "concrete" | "steel";
  concreteGrade: string | null;
  rebarGrade: string | null;
  fckMpa: number | null;
  fykMpa: number | null;
  elasticModulusMpa: number | null;
  poisson: number | null;
  unitWeightTfM3: number | null;
  k1Factor: number | null;
  isCorruptedTemplate: boolean;
}

export interface SemanticSeismicSourcesIR {
  exposureClass: FactSource;
  ko: FactSource;
  qt: FactSource;
  ss: FactSource;
  s1: FactSource;
  sds: FactSource;
  sd1: FactSource;
  soilClass: FactSource;
  bks: FactSource;
  dts: FactSource;
  bys: FactSource;
  rCoefficientX: FactSource;
  rCoefficientY: FactSource;
  dCoefficientX: FactSource;
  dCoefficientY: FactSource;
  diaphragmMode: FactSource;
  accidentalEccentricityRatio: FactSource;
  latitude: FactSource;
  longitude: FactSource;
}

export interface SemanticProjectSeismicIR {
  exposureClass: string | null;
  koTfM3: number | null;
  qtTfM2: number | null;
  rEntered: number | null;
  rCoefficientY: number | null;
  rSelectedRatio: number | null;
  dCoefficientX: number | null;
  dCoefficientY: number | null;
  soilClass: "ZA" | "ZB" | "ZC" | "ZD" | "ZE" | "ZF" | null;
  bks: 1 | 2 | 3 | null;
  diaphragmMode: "rigid" | "semiRigid" | null;
  accidentalEccentricityRatio: number | null;
  dts: string | null;
  bys: number | null;
  liveLoadParticipationN: number | null;
  importanceI: number | null;
  spectrumId: string | null;
  ss: number | null;
  s1: number | null;
  sds: number | null;
  sd1: number | null;
  latitude: number | null;
  longitude: number | null;
  sources: SemanticSeismicSourcesIR;
}

export interface SemanticRebarPoolTabIR {
  tabKey: RebarPoolTabKey;
  allowedDiametersMm: number[] | null;
  preferredStirrupDiaMm: number | null;
  maxSpacingM: number | null;
  isUserCustomized: boolean;
}

export interface SemanticAxisIR {
  id: string;
  name: string;
  floorId: string;
  layer: string;
  geometryKind: "line" | "arc";
  start: Point2D;
  end: Point2D;
  extendedStart: Point2D;
  extendedEnd: Point2D;
  orientation: AxisEntityV2["orientation"];
  labelSide: AxisEntityV2["labelSide"];
  extensionStartM: number;
  extensionEndM: number;
  isMinor: boolean;
}

export interface SemanticColumnIR {
  id: string;
  name: string;
  floorId: string;
  materialId: string;
  layer: string;
  sectionKind: ColumnEntityV2["sectionKind"];
  position: Point2D;
  bM: number;
  hM: number;
  diameterM: number | null;
  rotationRad: number;
  anchorMode: ColumnEntityV2["anchorMode"];
  eccentricityXM: number;
  eccentricityYM: number;
  baseOffsetM: number;
  topOffsetM: number;
  heightOverrideM: number | null;
  leanXM: number;
  leanYM: number;
  footprintPoints: Point2D[];
  rebarLockDS: RebarLockDSV2;
}

export interface SemanticBeamIR {
  id: string;
  name: string;
  role: BeamEntityV2["role"];
  floorId: string;
  materialId: string;
  layer: string;
  start: Point2D;
  end: Point2D;
  bM: number;
  hM: number;
  align: BeamEntityV2["align"];
  eccentricityM: number;
  resolvedLateralOffsetM: number;
  topOffsetM: number;
  endTopOffsetM: number;
  curveSagittaM: number;
  isInverted: boolean;
  startConnectionEntityId: string | null;
  endConnectionEntityId: string | null;
  wallLoadSpec: BeamWallLoadSpecV2 | null;
  rebarLockDS: RebarLockDSV2;
}

export interface SemanticLinearLoad10030IR {
  id: string;
  name: string;
  floorId: string;
  targetEntityId: string;
  causeId: string;
  start: Point2D;
  end: Point2D;
  deadKnPerM: number;
  liveKnPerM: number;
  sourceLoadIds: string[];
}

export interface SemanticDsLockEntry {
  entityId: string;
  entityKind: string;
  mode: RebarLockDSV2["mode"];
  manualBarsSummary: string | null;
}

export interface SemanticExportIR {
  schemaVersion: 2;
  documentId: string;
  projectName: string;
  revision: number;
  floors: SemanticFloorIR[];
  materials: SemanticMaterialIR[];
  projectSeismic: SemanticProjectSeismicIR;
  rebarPool: Record<RebarPoolTabKey, SemanticRebarPoolTabIR>;
  axes: SemanticAxisIR[];
  columns: SemanticColumnIR[];
  beams: SemanticBeamIR[];
  bandBeams: BandBeamEntityV2[];
  shearWalls: ShearWallEntityV2[];
  partitionWalls: PartitionWallEntityV2[];
  slabs: SlabEntityV2[];
  openings: OpeningEntityV2[];
  foundations: FoundationEntityV2[];
  stairs: StairEntityV2[];
  designAxes: DesignAxisEntityV2[];
  loads: LoadEntityV2[];
  linearLoads10030: SemanticLinearLoad10030IR[];
  dsLocks: SemanticDsLockEntry[];
  conflicts: MigrationConflictV2[];
  nativeEnvelope: NativeOpaqueEnvelopeV2 | null;
}

function sortById<T extends { id: string }>(items: readonly T[]): T[] {
  return [...items].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
}

function sortFloorsDeterministic(floors: readonly FloorV2[]): FloorV2[] {
  return [...floors].sort((a, b) => {
    if (a.elevationM !== b.elevationM) return a.elevationM - b.elevationM;
    if (a.index !== b.index) return a.index - b.index;
    return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
  });
}

/**
 * Kirişin çizim yönüne (`start -> end`) göre native `lateralOffset` değerini çözer.
 *
 * ideCAD `lineFootprint` sözleşmesi (`ide-import/index.ts` L267-279):
 * - Yerel birim sol normal: `nL = (-(ey - sy)/L, (ex - sx)/L)`
 * - Sol yüz mesafesi = `lateralOffset`, sağ yüz mesafesi = `lateralOffset - width`
 * - `worldLockedFace` tanımlıysa çizim yönü ters dönse dahi sabitlenen dünya yüzü
 *   (`dot(P, normalWorld) = offsetFromOriginM`) birebir korunur (ANA-PLAN §4.3).
 */
export function resolveBeamLateralOffsetM(beam: BeamEntityV2): number {
  const dx = beam.end.x - beam.start.x;
  const dy = beam.end.y - beam.start.y;
  const len = Math.hypot(dx, dy);
  const w = beam.bM;

  if (len >= 1e-8 && beam.worldLockedFace) {
    const nLx = -dy / len;
    const nLy = dx / len;
    const nwLen = Math.hypot(beam.worldLockedFace.normalWorld.x, beam.worldLockedFace.normalWorld.y);
    if (nwLen >= 1e-8) {
      const nwx = beam.worldLockedFace.normalWorld.x / nwLen;
      const nwy = beam.worldLockedFace.normalWorld.y / nwLen;
      const dotSign = nLx * nwx + nLy * nwy;
      // Başlangıç noktasının sabit düzlemden işaretli uzaklığı (nL yönünde)
      const startProjWorld = beam.start.x * nwx + beam.start.y * nwy;
      const deltaWorld = beam.worldLockedFace.offsetFromOriginM - startProjWorld;
      if (Math.abs(dotSign) > 0.5) {
        if (dotSign > 0) {
          // Dünya normali yerel sol normalle aynı yönlü -> sol yüz = deltaWorld
          return deltaWorld;
        }
        // Dünya normali yerel sağ normalle aynı yönlü (-nL) -> sağ yüz (-nL yönünde) = deltaWorld
        // Sağ yüzün nL yönündeki konumu = -deltaWorld = lateralOffset - w => lateralOffset = w - deltaWorld
        return w - deltaWorld;
      }
    }
  }

  let baseOffset: number;
  if (beam.align === "topOrLeftFace") {
    baseOffset = w;
  } else if (beam.align === "bottomOrRightFace") {
    baseOffset = 0;
  } else {
    baseOffset = w / 2;
  }
  return baseOffset + beam.eccentricityM;
}

/**
 * Perdenin çizim yönüne (`start -> end`) göre native `lateralOffset` (kaçıklık)
 * değerini çözer (`thicknessM / 2` merkez hizası, yüz hizası ve `worldLockedFace` destekli).
 */
export function resolveShearWallLateralOffsetM(wall: ShearWallEntityV2): number {
  const dx = wall.end.x - wall.start.x;
  const dy = wall.end.y - wall.start.y;
  const len = Math.hypot(dx, dy);
  const w = wall.thicknessM;

  if (len >= 1e-8 && wall.worldLockedFace) {
    const nLx = -dy / len;
    const nLy = dx / len;
    const nwLen = Math.hypot(wall.worldLockedFace.normalWorld.x, wall.worldLockedFace.normalWorld.y);
    if (nwLen >= 1e-8) {
      const nwx = wall.worldLockedFace.normalWorld.x / nwLen;
      const nwy = wall.worldLockedFace.normalWorld.y / nwLen;
      const dotSign = nLx * nwx + nLy * nwy;
      const startProjWorld = wall.start.x * nwx + wall.start.y * nwy;
      const deltaWorld = wall.worldLockedFace.offsetFromOriginM - startProjWorld;
      if (Math.abs(dotSign) > 0.5) {
        return dotSign > 0 ? deltaWorld : w - deltaWorld;
      }
    }
  }

  let baseOffset: number;
  if (wall.align === "topOrLeftFace") {
    baseOffset = w;
  } else if (wall.align === "bottomOrRightFace") {
    baseOffset = 0;
  } else {
    baseOffset = w / 2;
  }
  return baseOffset + wall.eccentricityM;
}

/**
 * Kolonun kesit tipine (`rect | circle | polygon`), kaçıklığına (`kac_x / kac_y`),
 * sabit dünya yüzüne (`worldLockedFaces`) ve dönüklüğüne göre dünya poligon köşelerini hesaplar.
 */
export function resolveColumnFootprintM(col: ColumnEntityV2): Point2D[] {
  const cos = Math.cos(col.rotationRad);
  const sin = Math.sin(col.rotationRad);

  let cx = col.position.x + col.eccentricityXM;
  let cy = col.position.y + col.eccentricityYM;

  if (col.sectionKind === "circle") {
    const radius = (col.diameterM ?? col.bM) / 2;
    const segments = 25;
    return Array.from({ length: segments }, (_, i) => {
      const angle = col.rotationRad + (i * 2 * Math.PI) / segments;
      return {
        x: cx + radius * Math.cos(angle),
        y: cy + radius * Math.sin(angle),
      };
    });
  }

  if (col.sectionKind === "polygon" && col.polygonPointsM && col.polygonPointsM.length >= 3) {
    return col.polygonPointsM.map((pt) => ({
      x: cx + pt.x * cos - pt.y * sin,
      y: cy + pt.x * sin + pt.y * cos,
    }));
  }

  // Dikdörtgen kolon: 4 köşe (0->1 kenarı bM, 1->2 kenarı hM — native-member-geometry.ts uyumlu!)
  const halfB = col.bM / 2;
  const halfH = col.hM / 2;

  // Sabit dünya yüzü tanımlıysa merkez ofsetini koru
  if (col.worldLockedFaces?.alongB) {
    const lock = col.worldLockedFaces.alongB;
    const nLen = Math.hypot(lock.normalWorld.x, lock.normalWorld.y);
    if (nLen >= 1e-8) {
      const nx = lock.normalWorld.x / nLen;
      const ny = lock.normalWorld.y / nLen;
      const projHalf = Math.abs(nx * cos + ny * sin) * halfB + Math.abs(-nx * sin + ny * cos) * halfH;
      const currentFace = cx * nx + cy * ny + projHalf;
      const shift = lock.offsetFromOriginM - currentFace;
      cx += nx * shift;
      cy += ny * shift;
    }
  }
  if (col.worldLockedFaces?.alongH) {
    const lock = col.worldLockedFaces.alongH;
    const nLen = Math.hypot(lock.normalWorld.x, lock.normalWorld.y);
    if (nLen >= 1e-8) {
      const nx = lock.normalWorld.x / nLen;
      const ny = lock.normalWorld.y / nLen;
      const projHalf = Math.abs(nx * cos + ny * sin) * halfB + Math.abs(-nx * sin + ny * cos) * halfH;
      const currentFace = cx * nx + cy * ny + projHalf;
      const shift = lock.offsetFromOriginM - currentFace;
      cx += nx * shift;
      cy += ny * shift;
    }
  }

  const localCorners: Point2D[] = [
    { x: -halfB, y: -halfH },
    { x: halfB, y: -halfH },
    { x: halfB, y: halfH },
    { x: -halfB, y: halfH },
  ];

  return localCorners.map((pt) => ({
    x: cx + pt.x * cos - pt.y * sin,
    y: cy + pt.x * sin + pt.y * cos,
  }));
}

function resolveExtendedAxisEndpoints(axis: AxisEntityV2): { extendedStart: Point2D; extendedEnd: Point2D } {
  const dx = axis.end.x - axis.start.x;
  const dy = axis.end.y - axis.start.y;
  const len = Math.hypot(dx, dy);
  if (len < 1e-8) {
    return {
      extendedStart: { ...axis.start },
      extendedEnd: { x: axis.start.x + 1, y: axis.start.y },
    };
  }
  const ux = dx / len;
  const uy = dy / len;
  return {
    extendedStart: {
      x: axis.start.x - ux * Math.max(0, axis.extensionStartM),
      y: axis.start.y - uy * Math.max(0, axis.extensionStartM),
    },
    extendedEnd: {
      x: axis.end.x + ux * Math.max(0, axis.extensionEndM),
      y: axis.end.y + uy * Math.max(0, axis.extensionEndM),
    },
  };
}

function collectDsLocks(doc: HsyncadDocumentV2): SemanticDsLockEntry[] {
  const locks: SemanticDsLockEntry[] = [];
  const pushIfRelevant = (entityId: string, entityKind: string, ds: RebarLockDSV2): void => {
    if (ds.mode !== "auto") {
      locks.push({
        entityId,
        entityKind,
        mode: ds.mode,
        manualBarsSummary: ds.manualBarsSummary ?? null,
      });
    }
  };
  for (const c of sortById(doc.graph.columns)) pushIfRelevant(c.id, "column", c.rebarLockDS);
  for (const b of sortById(doc.graph.beams)) pushIfRelevant(b.id, "beam", b.rebarLockDS);
  for (const bb of sortById(doc.graph.bandBeams)) pushIfRelevant(bb.id, "band", bb.rebarLockDS);
  for (const w of sortById(doc.graph.shearWalls)) pushIfRelevant(w.id, "shearWall", w.rebarLockDS);
  for (const s of sortById(doc.graph.slabs)) pushIfRelevant(s.id, "slab", s.rebarLockDS);
  for (const f of sortById(doc.graph.foundations)) pushIfRelevant(f.id, "foundation", f.rebarLockDS);
  for (const st of sortById(doc.graph.stairs)) pushIfRelevant(st.id, "stair", st.rebarLockDS);
  return locks;
}

function buildLinearLoads10030(loads: readonly LoadEntityV2[]): SemanticLinearLoad10030IR[] {
  const sorted = sortById(loads);
  const grouped = new Map<string, SemanticLinearLoad10030IR>();
  const out: SemanticLinearLoad10030IR[] = [];

  for (const load of sorted) {
    if (load.route !== "10030") continue;
    if (!load.lineSegmentM) continue;
    const { start, end } = load.lineSegmentM;
    if (
      !Number.isFinite(start.x) ||
      !Number.isFinite(start.y) ||
      !Number.isFinite(end.x) ||
      !Number.isFinite(end.y) ||
      Math.hypot(end.x - start.x, end.y - start.y) < 1e-4
    ) {
      continue;
    }
    if (load.loadCase !== "G" && load.loadCase !== "Q") continue;

    const magKnPerM =
      load.magnitudeSI.state === "known" && Number.isFinite(load.magnitudeSI.value)
        ? Math.max(0, load.magnitudeSI.value)
        : 0;
    const key = load.causeId.trim().length > 0 ? `${load.floorId}::${load.causeId}` : `${load.floorId}::id::${load.id}`;
    const existing = grouped.get(key);
    if (
      existing &&
      Math.hypot(existing.start.x - start.x, existing.start.y - start.y) < 1e-5 &&
      Math.hypot(existing.end.x - end.x, existing.end.y - end.y) < 1e-5
    ) {
      if (load.loadCase === "G") existing.deadKnPerM += magKnPerM;
      else existing.liveKnPerM += magKnPerM;
      existing.sourceLoadIds.push(load.id);
      continue;
    }

    const entry: SemanticLinearLoad10030IR = {
      id: load.id,
      name: load.name,
      floorId: load.floorId,
      targetEntityId: load.targetEntityId,
      causeId: load.causeId,
      start: { ...start },
      end: { ...end },
      deadKnPerM: load.loadCase === "G" ? magKnPerM : 0,
      liveKnPerM: load.loadCase === "Q" ? magKnPerM : 0,
      sourceLoadIds: [load.id],
    };
    grouped.set(key, entry);
    out.push(entry);
  }

  return out;
}

/** `HsyncadDocumentV2` -> sürümden bağımsız `SemanticExportIR` dönüşümü. */
export function buildSemanticExportIR(doc: HsyncadDocumentV2): SemanticExportIR {
  const g = doc.graph;
  const floors: SemanticFloorIR[] = sortFloorsDeterministic(g.floors).map((f) => ({
    id: f.id,
    name: f.name,
    index: f.index,
    elevationM: f.elevationM,
    heightM: f.heightM,
    architecturalOffsetM: f.architecturalOffsetM,
    isRigidX: f.isRigidX,
    isRigidY: f.isRigidY,
    isBasement: f.isBasement,
    isElevatorMachineRoom: f.isElevatorMachineRoom,
    liveLoadParticipationN: f.liveLoadParticipationN.state === "known" ? f.liveLoadParticipationN.value : null,
  }));

  const materials: SemanticMaterialIR[] = [...g.materials]
    .sort((a, b) => {
      if (a.kind !== b.kind) return a.kind === "concrete" ? -1 : 1;
      return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
    })
    .map((m: MaterialV2) => ({
      id: m.id,
      name: m.name,
      kind: m.kind,
      concreteGrade: m.concreteGrade ?? null,
      rebarGrade: m.rebarGrade ?? null,
      fckMpa: m.fckMpa.state === "known" ? m.fckMpa.value : null,
      fykMpa: m.fykMpa.state === "known" ? m.fykMpa.value : null,
      elasticModulusMpa: m.elasticModulusMpa.state === "known" ? m.elasticModulusMpa.value : null,
      poisson: m.poisson.state === "known" ? m.poisson.value : null,
      unitWeightTfM3:
        m.unitWeightTfM3.state === "known"
          ? m.unitWeightTfM3.value
          : m.unitWeightKnM3.state === "known"
            ? m.unitWeightKnM3.value / EXACT_TF_TO_KN
            : null,
      k1Factor: m.k1Factor.state === "known" ? m.k1Factor.value : null,
      isCorruptedTemplate: Boolean(m.isCorruptedTemplate),
    }));

  const seismic = g.analysisSettings.tabs.tbdySeismic;
  const soil = g.analysisSettings.tabs.foundationSoil;
  const diaphragm = g.analysisSettings.tabs.diaphragm;
  const loadSafety = g.analysisSettings.tabs.loadSafety;
  const coverExposure = g.rcParameters.dialogs.coverExposure.exposureClass;
  const effectiveSoilClass =
    seismic.soilClass.state === "known"
      ? seismic.soilClass.value
      : soil.soilClass.state === "known"
        ? soil.soilClass.value
        : null;
  const effectiveSoilClassSource: FactSource =
    seismic.soilClass.state === "known"
      ? seismic.soilClass.source
      : soil.soilClass.state === "known"
        ? soil.soilClass.source
        : seismic.soilClass.source;

  const projectSeismic: SemanticProjectSeismicIR = {
    exposureClass: coverExposure.state === "known" ? coverExposure.value : null,
    koTfM3: soil.koKnM3.state === "known" ? soil.koKnM3.value / EXACT_TF_TO_KN : null,
    qtTfM2: soil.qtKnM2.state === "known" ? soil.qtKnM2.value / EXACT_TF_TO_KN : null,
    rEntered: seismic.rCoefficientX.state === "known" ? seismic.rCoefficientX.value : null,
    rCoefficientY: seismic.rCoefficientY.state === "known" ? seismic.rCoefficientY.value : null,
    rSelectedRatio: null,
    dCoefficientX: seismic.dCoefficientX.state === "known" ? seismic.dCoefficientX.value : null,
    dCoefficientY: seismic.dCoefficientY.state === "known" ? seismic.dCoefficientY.value : null,
    soilClass: effectiveSoilClass,
    bks: seismic.bks.state === "known" ? seismic.bks.value : null,
    diaphragmMode: diaphragm.mode.state === "known" ? diaphragm.mode.value : null,
    accidentalEccentricityRatio:
      loadSafety.accidentalEccentricityRatio.state === "known"
        ? loadSafety.accidentalEccentricityRatio.value
        : null,
    dts: seismic.dts.state === "known" ? seismic.dts.value : null,
    bys: seismic.bys.state === "known" ? seismic.bys.value : null,
    liveLoadParticipationN:
      seismic.liveLoadParticipationN.state === "known" ? seismic.liveLoadParticipationN.value : null,
    importanceI: seismic.importanceI.state === "known" ? seismic.importanceI.value : null,
    spectrumId: seismic.spectrumId.state === "known" ? seismic.spectrumId.value : null,
    ss: seismic.ss.state === "known" ? seismic.ss.value : null,
    s1: seismic.s1.state === "known" ? seismic.s1.value : null,
    sds: seismic.sds.state === "known" ? seismic.sds.value : null,
    sd1: seismic.sd1.state === "known" ? seismic.sd1.value : null,
    latitude: seismic.latitude.state === "known" ? seismic.latitude.value : null,
    longitude: seismic.longitude.state === "known" ? seismic.longitude.value : null,
    sources: {
      exposureClass: coverExposure.source,
      ko: soil.koKnM3.source,
      qt: soil.qtKnM2.source,
      ss: seismic.ss.source,
      s1: seismic.s1.source,
      sds: seismic.sds.source,
      sd1: seismic.sd1.source,
      soilClass: effectiveSoilClassSource,
      bks: seismic.bks.source,
      dts: seismic.dts.source,
      bys: seismic.bys.source,
      rCoefficientX: seismic.rCoefficientX.source,
      rCoefficientY: seismic.rCoefficientY.source,
      dCoefficientX: seismic.dCoefficientX.source,
      dCoefficientY: seismic.dCoefficientY.source,
      diaphragmMode: diaphragm.mode.source,
      accidentalEccentricityRatio: loadSafety.accidentalEccentricityRatio.source,
      latitude: seismic.latitude.source,
      longitude: seismic.longitude.source,
    },
  };

  const rebarTabKeys = Object.keys(g.rebarPool.tabs) as RebarPoolTabKey[];
  const rebarPool = {} as Record<RebarPoolTabKey, SemanticRebarPoolTabIR>;
  for (const key of rebarTabKeys) {
    const tab = g.rebarPool.tabs[key];
    rebarPool[key] = {
      tabKey: key,
      allowedDiametersMm:
        tab.allowedDiametersMm.state === "known" ? [...tab.allowedDiametersMm.value] : null,
      preferredStirrupDiaMm:
        tab.preferredStirrupDiaMm.state === "known" ? tab.preferredStirrupDiaMm.value : null,
      maxSpacingM: tab.maxSpacingM.state === "known" ? tab.maxSpacingM.value : null,
      isUserCustomized:
        tab.allowedDiametersMm.source === "user" ||
        tab.preferredStirrupDiaMm.source === "user" ||
        tab.maxSpacingM.source === "user",
    };
  }

  const axes: SemanticAxisIR[] = sortById(g.axes).map((axis) => {
    const ext = resolveExtendedAxisEndpoints(axis);
    return {
      id: axis.id,
      name: axis.name,
      floorId: axis.floorId,
      layer: axis.layer,
      geometryKind: axis.geometryKind,
      start: { ...axis.start },
      end: { ...axis.end },
      extendedStart: ext.extendedStart,
      extendedEnd: ext.extendedEnd,
      orientation: axis.orientation,
      labelSide: axis.labelSide,
      extensionStartM: axis.extensionStartM,
      extensionEndM: axis.extensionEndM,
      isMinor: axis.isMinor,
    };
  });

  const columns: SemanticColumnIR[] = sortById(g.columns).map((col) => ({
    id: col.id,
    name: col.name,
    floorId: col.floorId,
    materialId: col.materialId,
    layer: col.layer,
    sectionKind: col.sectionKind,
    position: { ...col.position },
    bM: col.bM,
    hM: col.hM,
    diameterM: col.diameterM ?? null,
    rotationRad: col.rotationRad,
    anchorMode: col.anchorMode,
    eccentricityXM: col.eccentricityXM,
    eccentricityYM: col.eccentricityYM,
    baseOffsetM: col.baseOffsetM,
    topOffsetM: col.topOffsetM,
    heightOverrideM: col.heightOverrideM,
    leanXM: col.leanXM,
    leanYM: col.leanYM,
    footprintPoints: resolveColumnFootprintM(col),
    rebarLockDS: { ...col.rebarLockDS },
  }));

  const beams: SemanticBeamIR[] = sortById(g.beams).map((beam) => ({
    id: beam.id,
    name: beam.name,
    role: beam.role,
    floorId: beam.floorId,
    materialId: beam.materialId,
    layer: beam.layer,
    start: { ...beam.start },
    end: { ...beam.end },
    bM: beam.bM,
    hM: beam.hM,
    align: beam.align,
    eccentricityM: beam.eccentricityM,
    resolvedLateralOffsetM: resolveBeamLateralOffsetM(beam),
    topOffsetM: beam.topOffsetM,
    endTopOffsetM: beam.endTopOffsetM,
    curveSagittaM: beam.curveSagittaM,
    isInverted: beam.isInverted,
    startConnectionEntityId: beam.connections.start?.entityId ?? null,
    endConnectionEntityId: beam.connections.end?.entityId ?? null,
    wallLoadSpec: beam.wallLoadSpec ? { ...beam.wallLoadSpec } : null,
    rebarLockDS: { ...beam.rebarLockDS },
  }));

  return {
    schemaVersion: 2,
    documentId: doc.documentId,
    projectName: doc.name,
    revision: doc.revision,
    floors,
    materials,
    projectSeismic,
    rebarPool,
    axes,
    columns,
    beams,
    bandBeams: sortById(g.bandBeams),
    shearWalls: sortById(g.shearWalls),
    partitionWalls: sortById(g.partitionWalls),
    slabs: sortById(g.slabs),
    openings: sortById(g.openings),
    foundations: sortById(g.foundations),
    stairs: sortById(g.stairs),
    designAxes: sortById(g.designAxes),
    loads: sortById(g.loads),
    linearLoads10030: buildLinearLoads10030(g.loads),
    dsLocks: collectDsLocks(doc),
    conflicts: [...g.conflicts],
    nativeEnvelope: doc.nativeEnvelope,
  };
}
