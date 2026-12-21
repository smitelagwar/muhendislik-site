import {
  EXACT_TF_TO_KN,
  createDefaultFourLayerUnitsV2,
  type FourLayerUnitsV2,
} from "./units-4layer";

/**
 * HsyncadDocumentV2 — Tek-Sahipli Kanonik Veri Mimarisi (KARAR-D01)
 *
 * Her taşıyıcı nesnenin geometrisi, katı, sabit dünya yüzü, bağlantısı,
 * boşluğu, donatı kilidi ve yükü yalnızca StructuralGraphV2 içinde yaşar.
 * UI oturum durumu (UiSessionStateV2) belgeden tamamen ayrıdır.
 */

export interface Point2D {
  x: number;
  y: number;
}

export interface Point3D {
  x: number;
  y: number;
  z: number;
}

export type SixDof<T> = [T, T, T, T, T, T];

export type FactSource =
  | "unknown"
  | "user"
  | "native"
  | "document"
  | "profile"
  | "computed"
  | "derived";

export type KnownFactSource = Exclude<FactSource, "unknown">;
export type FactDecision = "pending" | "accepted" | "rejected" | "conflicted";

export interface KnownFact<T> {
  state: "known";
  value: T;
  source: KnownFactSource;
  decision: FactDecision;
  evidenceRefs: string[];
}

export interface UnknownFact {
  state: "unknown";
  value: null;
  source: FactSource;
  decision: "pending";
  evidenceRefs: string[];
}

export type Fact<T> = KnownFact<T> | UnknownFact;

export function knownFact<T>(
  value: T,
  source: KnownFactSource,
  decision: FactDecision = "accepted",
  evidenceRefs: readonly string[] = [],
): KnownFact<T> {
  return {
    state: "known",
    value,
    source,
    decision,
    evidenceRefs: [...evidenceRefs],
  };
}

export function unknownFact<T>(
  source: FactSource = "unknown",
  evidenceRefs: readonly string[] = [],
): Fact<T> {
  return {
    state: "unknown",
    value: null,
    source,
    decision: "pending",
    evidenceRefs: [...evidenceRefs],
  };
}

export type RebarLockModeV2 = "auto" | "locked" | "review";

export interface RebarLockDSV2 {
  mode: RebarLockModeV2;
  lockedAtRevision?: number;
  reviewReason?: string;
  manualBarsSummary?: string;
}

export interface DwgProvenanceV2 {
  sourceEntityRef: string;
  dwgHandle: string | null;
  revisionTag: string;
  sourceLayer: string;
  originalDirectionReversed: boolean;
  splitFromRef: string | null;
  engineerLockedFields: string[];
}

export interface WorldLockedFaceV2 {
  /** Sabitlenen yüzün birim dış normali (dünya koordinatları). */
  normalWorld: Point2D;
  /** Dünya orijininden bu düzleme işaretli uzaklık: dot(P, normalWorld) = offsetFromOriginM. */
  offsetFromOriginM: number;
}

export type MemberAlignV2 = "center" | "topOrLeftFace" | "bottomOrRightFace";

export interface FloorV2 {
  id: string;
  nativeId: number | null;
  name: string;
  index: number;
  elevationM: number;
  heightM: number;
  architecturalOffsetM: number;
  isRigidX: boolean;
  isRigidY: boolean;
  isBasement: boolean;
  isElevatorMachineRoom: boolean;
  liveLoadParticipationN: Fact<number>;
}

export type ConcreteGradeV2 =
  | "C20/25"
  | "C25/30"
  | "C30/37"
  | "C35/45"
  | "C40/50"
  | "C45/55"
  | "C50/60";

export type RebarGradeV2 = "B420C" | "B500C";

export interface ConcreteGradeCatalogEntry {
  readonly grade: ConcreteGradeV2;
  readonly fckMpa: number;
  readonly elasticModulusMpa: number;
  readonly poisson: number;
  readonly unitWeightTfM3: number;
  readonly k1Factor: number;
}

export const CONCRETE_GRADE_CATALOG: Record<ConcreteGradeV2, ConcreteGradeCatalogEntry> = {
  "C20/25": { grade: "C20/25", fckMpa: 20, elasticModulusMpa: 28000, poisson: 0.2, unitWeightTfM3: 2.5, k1Factor: 0.85 },
  "C25/30": { grade: "C25/30", fckMpa: 25, elasticModulusMpa: 30000, poisson: 0.2, unitWeightTfM3: 2.5, k1Factor: 0.85 },
  "C30/37": { grade: "C30/37", fckMpa: 30, elasticModulusMpa: 32000, poisson: 0.2, unitWeightTfM3: 2.5, k1Factor: 0.85 },
  "C35/45": { grade: "C35/45", fckMpa: 35, elasticModulusMpa: 33000, poisson: 0.2, unitWeightTfM3: 2.5, k1Factor: 0.85 },
  "C40/50": { grade: "C40/50", fckMpa: 40, elasticModulusMpa: 34000, poisson: 0.2, unitWeightTfM3: 2.5, k1Factor: 0.85 },
  "C45/55": { grade: "C45/55", fckMpa: 45, elasticModulusMpa: 36000, poisson: 0.2, unitWeightTfM3: 2.5, k1Factor: 0.85 },
  "C50/60": { grade: "C50/60", fckMpa: 50, elasticModulusMpa: 37000, poisson: 0.2, unitWeightTfM3: 2.5, k1Factor: 0.85 },
};

export interface MaterialV2 {
  id: string;
  name: string;
  kind: "concrete" | "steel";
  concreteGrade?: ConcreteGradeV2;
  rebarGrade?: RebarGradeV2;
  fckMpa: Fact<number>;
  fykMpa: Fact<number>;
  elasticModulusMpa: Fact<number>;
  poisson: Fact<number>;
  unitWeightTfM3: Fact<number>;
  unitWeightKnM3: Fact<number>;
  k1Factor: Fact<number>;
  isCatalogLocked: boolean;
  isCorruptedTemplate?: boolean;
}

export function createStandardConcreteMaterialV2(
  grade: ConcreteGradeV2 = "C25/30",
  id = "mat-c25",
  source: KnownFactSource = "document",
): MaterialV2 {
  const spec = CONCRETE_GRADE_CATALOG[grade];
  return {
    id,
    name: grade,
    kind: "concrete",
    concreteGrade: grade,
    fckMpa: knownFact(spec.fckMpa, source, "accepted"),
    fykMpa: knownFact(0, source, "accepted"),
    elasticModulusMpa: knownFact(spec.elasticModulusMpa, source, "accepted"),
    poisson: knownFact(spec.poisson, source, "accepted"),
    unitWeightTfM3: knownFact(spec.unitWeightTfM3, source, "accepted"),
    unitWeightKnM3: knownFact(spec.unitWeightTfM3 * EXACT_TF_TO_KN, source, "accepted"),
    k1Factor: knownFact(spec.k1Factor, source, "accepted"),
    isCatalogLocked: true,
  };
}

export function createStandardSteelMaterialV2(
  grade: RebarGradeV2 = "B420C",
  id = "mat-b420c",
  source: KnownFactSource = "document",
): MaterialV2 {
  const fyk = grade === "B500C" ? 500 : 420;
  return {
    id,
    name: grade,
    kind: "steel",
    rebarGrade: grade,
    fckMpa: knownFact(0, source, "accepted"),
    fykMpa: knownFact(fyk, source, "accepted"),
    elasticModulusMpa: knownFact(200000, source, "accepted"),
    poisson: knownFact(0.3, source, "accepted"),
    unitWeightTfM3: knownFact(7.85, source, "accepted"),
    unitWeightKnM3: knownFact(7.85 * EXACT_TF_TO_KN, source, "accepted"),
    k1Factor: knownFact(1, source, "accepted"),
    isCatalogLocked: true,
  };
}

export interface AxisEntityV2 {
  id: string;
  nativeId: number | null;
  kind: "axis";
  name: string;
  floorId: string;
  layer: string;
  geometryKind: "line" | "arc";
  start: Point2D;
  end: Point2D;
  arcMidPoint?: Point2D;
  orientation: "horizontal" | "vertical" | "inclined" | "arc";
  labelSide: "both" | "start" | "end" | "none";
  extensionStartM: number;
  extensionEndM: number;
  isMinor: boolean;
  dwgProvenance: DwgProvenanceV2 | null;
}

export interface ColumnSupportV2 {
  restrained: SixDof<boolean>;
  stiffness: SixDof<number | null> | null;
}

export interface ColumnEntityV2 {
  id: string;
  nativeId: number | null;
  kind: "column";
  name: string;
  floorId: string;
  materialId: string;
  layer: string;
  sectionKind: "rect" | "circle" | "polygon";
  position: Point2D;
  bM: number;
  hM: number;
  diameterM?: number;
  polygonPointsM?: Point2D[];
  rotationRad: number;
  anchorMode: "center" | "edge" | "corner" | "custom";
  eccentricityXM: number;
  eccentricityYM: number;
  worldLockedFaces: {
    alongB: WorldLockedFaceV2 | null;
    alongH: WorldLockedFaceV2 | null;
  } | null;
  baseOffsetM: number;
  topOffsetM: number;
  heightOverrideM: number | null;
  leanXM: number;
  leanYM: number;
  support: ColumnSupportV2;
  rebarLockDS: RebarLockDSV2;
  dwgProvenance: DwgProvenanceV2 | null;
}

export interface BeamEndConnectionV2 {
  kind: "column" | "beam" | "wall";
  entityId: string;
  t?: number;
}

export interface BeamWallLoadSpecV2 {
  causeId: string;
  wallHeightM: number;
  unitWeightKnM2: number;
  lineLoadKnPerM: number;
}

export interface BeamEntityV2 {
  id: string;
  nativeId: number | null;
  kind: "beam";
  role: "primary" | "secondary" | "coupling";
  name: string;
  floorId: string;
  materialId: string;
  layer: string;
  start: Point2D;
  end: Point2D;
  bM: number;
  hM: number;
  align: MemberAlignV2;
  eccentricityM: number;
  worldLockedFace: WorldLockedFaceV2 | null;
  topOffsetM: number;
  endTopOffsetM: number;
  curveSagittaM: number;
  isInverted: boolean;
  connections: {
    start: BeamEndConnectionV2 | null;
    end: BeamEndConnectionV2 | null;
  };
  wallLoadSpec: BeamWallLoadSpecV2 | null;
  rebarLockDS: RebarLockDSV2;
  dwgProvenance: DwgProvenanceV2 | null;
}

/**
 * Bant Kiriş (BAND) — Normal kirişten kesin ayrıktır; FEM rijitlik katkısı her zaman 0'dır.
 */
export interface BandBeamEntityV2 {
  id: string;
  nativeId: number | null;
  kind: "band";
  bandType: "outer" | "uType" | "inner";
  name: string;
  floorId: string;
  materialId: string;
  layer: string;
  start: Point2D;
  end: Point2D;
  bM: number;
  hM: number;
  femStiffnessContribution: 0;
  rebarLockDS: RebarLockDSV2;
  dwgProvenance: DwgProvenanceV2 | null;
}

export interface SoilWaterLoad4431V2 {
  globalTopElevationM: number;
  drySoilUnitWeightKnM3: Fact<number>;
  saturatedSoilUnitWeightKnM3: Fact<number>;
  waterTableElevationM: Fact<number>;
  surchargeKnM2: Fact<number>;
  earthPressureCoeffK0: Fact<number>;
  side: "left" | "right";
}

export interface ShearWallEntityV2 {
  id: string;
  nativeId: number | null;
  kind: "shearWall";
  name: string;
  floorId: string;
  materialId: string;
  layer: string;
  start: Point2D;
  end: Point2D;
  thicknessM: number;
  heightOverrideM: number | null;
  baseOffsetM: number;
  topOffsetM: number;
  align: MemberAlignV2;
  eccentricityM: number;
  worldLockedFace: WorldLockedFaceV2 | null;
  groupCoreId: string | null;
  isShortHeadWall: boolean;
  isSubasman: boolean;
  isBasementPerimeter: boolean;
  soilWaterLoad4431: SoilWaterLoad4431V2 | null;
  rebarLockDS: RebarLockDSV2;
  dwgProvenance: DwgProvenanceV2 | null;
}

/** Taşıyıcı olmayan bölme duvarı (DW, tip 2); perde ile asla karıştırılmaz. */
export interface PartitionWallEntityV2 {
  id: string;
  nativeId: number | null;
  kind: "partitionWall";
  name: string;
  floorId: string;
  layer: string;
  start: Point2D;
  end: Point2D;
  thicknessM: number;
  heightM: number;
  unitWeightKnM2: Fact<number>;
  causeId: string;
  overridesUpperFloorBeam10580: boolean;
  dwgProvenance: DwgProvenanceV2 | null;
}

export interface SlabEntityV2 {
  id: string;
  nativeId: number | null;
  kind: "slab";
  slabSystem: "plate" | "ribbed" | "waffle" | "cantilever" | "dropped";
  name: string;
  floorId: string;
  materialId: string;
  layer: string;
  contour: Point2D[];
  boundaryElementIds: string[];
  thicknessM: number;
  topOffsetM: number;
  cantileverEdges: number[];
  deadFinishLoadKnM2: Fact<number>;
  liveLoadKnM2: Fact<number>;
  designAxisIds: string[];
  openingIds: string[];
  rebarLockDS: RebarLockDSV2;
  dwgProvenance: DwgProvenanceV2 | null;
}

export interface RaftFoundationV2 {
  id: string;
  nativeId: number | null;
  kind: "foundation";
  foundationKind: "raft";
  name: string;
  floorId: string;
  materialId: string;
  layer: string;
  contour: Point2D[];
  thicknessM: number;
  ampatmanM: number;
  meshTargetM: number;
  momentAngleDeg: number;
  subgradeReactionKoKnM3: Fact<number>;
  bearingCapacityQtKnM2: Fact<number>;
  isBeamSupported: boolean;
  designAxisIds: string[];
  openingIds: string[];
  rebarLockDS: RebarLockDSV2;
  dwgProvenance: DwgProvenanceV2 | null;
}

export interface ContinuousFoundationV2 {
  id: string;
  nativeId: number | null;
  kind: "foundation";
  foundationKind: "continuous";
  name: string;
  floorId: string;
  materialId: string;
  layer: string;
  start: Point2D;
  end: Point2D;
  widthM: number;
  heightM: number;
  eccentricityM: number;
  ampatmanLeftM: number;
  ampatmanRightM: number;
  rebarLockDS: RebarLockDSV2;
  dwgProvenance: DwgProvenanceV2 | null;
}

export interface IsolatedFoundationV2 {
  id: string;
  nativeId: number | null;
  kind: "foundation";
  foundationKind: "isolated";
  name: string;
  floorId: string;
  materialId: string;
  layer: string;
  columnId: string | null;
  position: Point2D;
  lxM: number;
  lyM: number;
  heightM: number;
  rotationRad: number;
  rebarLockDS: RebarLockDSV2;
  dwgProvenance: DwgProvenanceV2 | null;
}

export interface TieBeamFoundationV2 {
  id: string;
  nativeId: number | null;
  kind: "foundation";
  foundationKind: "tieBeam";
  name: string;
  floorId: string;
  materialId: string;
  layer: string;
  start: Point2D;
  end: Point2D;
  bM: number;
  hM: number;
  topOffsetM: number;
  rebarLockDS: RebarLockDSV2;
  dwgProvenance: DwgProvenanceV2 | null;
}

export type FoundationEntityV2 =
  | RaftFoundationV2
  | ContinuousFoundationV2
  | IsolatedFoundationV2
  | TieBeamFoundationV2;

export interface StairAreaV2 {
  id: string;
  name: string;
  role: "flight" | "landing";
  deadFinishLoadKnM2: Fact<number>;
  liveLoadKnM2: Fact<number>;
  riserCount: number;
  riseM: number;
  treadM: number;
}

export interface StairEdgeSupportV2 {
  edgeIndex: number;
  condition: "free" | "pinned" | "fixed" | "connectedToElement";
  connectedElementId: string | null;
}

export interface StairEntityV2 {
  id: string;
  nativeId: number | null;
  kind: "stair";
  name: string;
  floorId: string;
  materialId: string;
  layer: string;
  creationMode: "stmTemplate" | "route";
  stmTemplateName: string | null;
  routePolygonM: Point2D[] | null;
  origin: Point2D;
  rotationRad: number;
  slabThicknessM: number;
  mainBarDiaMm: number;
  /** Akıllı bağlantı [2323]: büro standardı false (ADR-059/060). */
  smartConnect2323: boolean;
  analysisMode: "withStructure" | "independent";
  areas: StairAreaV2[];
  edgeSupports: StairEdgeSupportV2[];
  /** Merdiven en çok 6 betonarme hesap aksı taşır. */
  designAxisIds: string[];
  rebarLockDS: RebarLockDSV2;
  dwgProvenance: DwgProvenanceV2 | null;
}

export interface OpeningRebarSpecV2 {
  enabled: boolean;
  barDiameterMm: number;
  barCountPerSide: number;
  anchorageLengthM: number;
  diagonalBarsEnabled: boolean;
  stirrupDiameterMm?: number;
  stirrupSpacingM?: number;
}

export interface ShearWallBottomNotchOpeningV2 {
  id: string;
  nativeId: number | null;
  kind: "opening";
  ownerKind: "shearWall";
  name: string;
  floorId: string;
  hostId: string;
  uOffsetM: number;
  vBottomM: 0;
  widthM: number;
  heightM: number;
  boundaryKind: "bottomNotch_v0";
  contourSplitMode: "boundaryNotch";
  openingRebar: OpeningRebarSpecV2;
  dwgProvenance: DwgProvenanceV2 | null;
}

export interface ShearWallInteriorHoleOpeningV2 {
  id: string;
  nativeId: number | null;
  kind: "opening";
  ownerKind: "shearWall";
  name: string;
  floorId: string;
  hostId: string;
  uOffsetM: number;
  vBottomM: number;
  widthM: number;
  heightM: number;
  boundaryKind: "interiorHole_vPos";
  contourSplitMode: "interiorLoop";
  openingRebar: OpeningRebarSpecV2;
  dwgProvenance: DwgProvenanceV2 | null;
}

export type ShearWallOpeningEntityV2 =
  | ShearWallBottomNotchOpeningV2
  | ShearWallInteriorHoleOpeningV2;

export interface HorizontalOpeningEntityV2 {
  id: string;
  nativeId: number | null;
  kind: "opening";
  ownerKind: "slab" | "raft";
  name: string;
  floorId: string;
  hostId: string;
  polygonM: Point2D[];
  minEdgeClearanceM: number;
  affectsPunchingPerimeter: boolean;
  openingRebar: OpeningRebarSpecV2;
  dwgProvenance: DwgProvenanceV2 | null;
}

export type OpeningEntityV2 = ShearWallOpeningEntityV2 | HorizontalOpeningEntityV2;

export interface CreateShearWallOpeningInput {
  id: string;
  nativeId?: number | null;
  name: string;
  floorId: string;
  hostId: string;
  uOffsetM: number;
  vBottomM: number;
  widthM: number;
  heightM: number;
  openingRebar?: Partial<OpeningRebarSpecV2>;
  dwgProvenance?: DwgProvenanceV2 | null;
}

/**
 * Perde boşluğu üreticisi (N4):
 * - vBottomM === 0 => kapı sınır çentiği (bottomNotch_v0 / boundaryNotch)
 * - vBottomM > 0   => pencere iç halkası (interiorHole_vPos / interiorLoop), ham değer korunur.
 */
export function createShearWallOpeningV2(input: CreateShearWallOpeningInput): ShearWallOpeningEntityV2 {
  if (!Number.isFinite(input.vBottomM) || input.vBottomM < 0) {
    throw new Error(`Perde boşluğu alt kotu negatif olamaz: ${input.vBottomM}.`);
  }
  if (!Number.isFinite(input.widthM) || input.widthM <= 0 || !Number.isFinite(input.heightM) || input.heightM <= 0) {
    throw new Error(`Perde boşluğu genişlik ve yüksekliği pozitif olmalıdır (${input.name}).`);
  }

  const openingRebar: OpeningRebarSpecV2 = {
    enabled: input.openingRebar?.enabled ?? true,
    barDiameterMm: input.openingRebar?.barDiameterMm ?? 14,
    barCountPerSide: input.openingRebar?.barCountPerSide ?? 2,
    anchorageLengthM: input.openingRebar?.anchorageLengthM ?? 0.6,
    diagonalBarsEnabled: input.openingRebar?.diagonalBarsEnabled ?? (input.vBottomM > 0),
    ...(input.openingRebar?.stirrupDiameterMm !== undefined
      ? { stirrupDiameterMm: input.openingRebar.stirrupDiameterMm }
      : {}),
    ...(input.openingRebar?.stirrupSpacingM !== undefined
      ? { stirrupSpacingM: input.openingRebar.stirrupSpacingM }
      : {}),
  };

  if (input.vBottomM === 0) {
    return {
      id: input.id,
      nativeId: input.nativeId ?? null,
      kind: "opening",
      ownerKind: "shearWall",
      name: input.name,
      floorId: input.floorId,
      hostId: input.hostId,
      uOffsetM: input.uOffsetM,
      vBottomM: 0,
      widthM: input.widthM,
      heightM: input.heightM,
      boundaryKind: "bottomNotch_v0",
      contourSplitMode: "boundaryNotch",
      openingRebar,
      dwgProvenance: input.dwgProvenance ?? null,
    };
  }

  return {
    id: input.id,
    nativeId: input.nativeId ?? null,
    kind: "opening",
    ownerKind: "shearWall",
    name: input.name,
    floorId: input.floorId,
    hostId: input.hostId,
    uOffsetM: input.uOffsetM,
    vBottomM: input.vBottomM,
    widthM: input.widthM,
    heightM: input.heightM,
    boundaryKind: "interiorHole_vPos",
    contourSplitMode: "interiorLoop",
    openingRebar,
    dwgProvenance: input.dwgProvenance ?? null,
  };
}

export interface DesignAxisEntityV2 {
  id: string;
  nativeId: number | null;
  kind: "designAxis";
  ownerKind: "slab" | "raft" | "stair";
  hostId: string;
  floorId: string;
  name: string;
  direction: "x" | "y" | "custom";
  axisIndex: number;
  pointsM: Point2D[];
  rebarMode: "topAndBottom" | "bottomOnly" | "cantilever";
  dwgProvenance: DwgProvenanceV2 | null;
}

export type LoadRouteV2 =
  | "10580"
  | "10030"
  | "dw_override"
  | "4431"
  | "area"
  | "point"
  | "line"
  | "selfWeight";

export type LoadCaseV2 = "G" | "Q" | "E" | "W" | "S" | "H";
export type LoadUnitSIV2 = "kN" | "kN/m" | "kN/m²" | "kN/m³";

export interface LoadEntityV2 {
  id: string;
  kind: "load";
  name: string;
  floorId: string;
  route: LoadRouteV2;
  /** Aynı fiziksel nedenin iki ayrı yoldan çift yazılmasını engelleyen tekil anahtar. */
  causeId: string;
  loadCase: LoadCaseV2;
  targetEntityId: string;
  magnitudeSI: Fact<number>;
  unitSI: LoadUnitSIV2;
  lineSegmentM?: { start: Point2D; end: Point2D };
  pointM?: Point2D;
  elevationTopM?: number;
}

export type AnyGraphEntityV2 =
  | AxisEntityV2
  | ColumnEntityV2
  | BeamEntityV2
  | BandBeamEntityV2
  | ShearWallEntityV2
  | PartitionWallEntityV2
  | SlabEntityV2
  | FoundationEntityV2
  | StairEntityV2
  | OpeningEntityV2
  | DesignAxisEntityV2
  | LoadEntityV2;

export type GraphEntityKindV2 = AnyGraphEntityV2["kind"];

/** 16 Sekme Donatı Seçimi Havuzu */
export type RebarPoolTabKey =
  | "column"
  | "beam"
  | "shearWall"
  | "couplingBeam"
  | "slab"
  | "ribbedSlab"
  | "waffleSlab"
  | "raft"
  | "continuousFoundation"
  | "isolatedFoundation"
  | "tieBeam"
  | "stair"
  | "retainingWall"
  | "pile"
  | "bandBeam"
  | "openingRebar";

export interface RebarPoolTabV2 {
  allowedDiametersMm: Fact<number[]>;
  preferredStirrupDiaMm: Fact<number>;
  maxSpacingM: Fact<number>;
}

export interface RebarPoolV2 {
  tabs: Record<RebarPoolTabKey, RebarPoolTabV2>;
}

function defaultRebarTab(
  diameters: number[],
  stirrupDiaMm = 8,
  maxSpacingM = 0.2,
): RebarPoolTabV2 {
  return {
    allowedDiametersMm: knownFact(diameters, "document", "accepted"),
    preferredStirrupDiaMm: knownFact(stirrupDiaMm, "document", "accepted"),
    maxSpacingM: knownFact(maxSpacingM, "document", "accepted"),
  };
}

export function createDefaultRebarPoolV2(): RebarPoolV2 {
  return {
    tabs: {
      column: defaultRebarTab([14, 16, 18, 20], 8, 0.2),
      beam: defaultRebarTab([12, 14, 16], 8, 0.2),
      shearWall: defaultRebarTab([10, 12, 14, 16], 8, 0.25),
      couplingBeam: defaultRebarTab([12, 14, 16], 8, 0.15),
      slab: defaultRebarTab([8, 10, 12], 8, 0.2),
      ribbedSlab: defaultRebarTab([10, 12, 14], 8, 0.2),
      waffleSlab: defaultRebarTab([10, 12, 14], 8, 0.2),
      raft: defaultRebarTab([12, 14, 16, 18], 10, 0.2),
      continuousFoundation: defaultRebarTab([12, 14, 16], 8, 0.2),
      isolatedFoundation: defaultRebarTab([12, 14, 16], 8, 0.2),
      tieBeam: defaultRebarTab([12, 14], 8, 0.2),
      stair: defaultRebarTab([10, 12, 14], 8, 0.2),
      retainingWall: defaultRebarTab([12, 14, 16], 8, 0.2),
      pile: defaultRebarTab([14, 16, 18, 20], 10, 0.15),
      bandBeam: defaultRebarTab([10, 12, 14], 8, 0.2),
      openingRebar: defaultRebarTab([12, 14], 8, 0.15),
    },
  };
}

/** 15 Betonarme Parametre Diyaloğu */
export type RcParameterDialogKey =
  | "general"
  | "column"
  | "beam"
  | "shearWall"
  | "slab"
  | "ribbedWaffle"
  | "raft"
  | "continuousFoundation"
  | "isolatedFoundation"
  | "tieBeam"
  | "stair"
  | "punching"
  | "crackDeflection"
  | "ductilityCapacity"
  | "coverExposure";

export interface RcParameterDialogV2 {
  coverM: Fact<number>;
  minRebarRatio: Fact<number>;
  maxRebarRatio: Fact<number>;
  exposureClass: Fact<string>;
}

export interface RcParametersV2 {
  dialogs: Record<RcParameterDialogKey, RcParameterDialogV2>;
}

function defaultRcDialog(coverM: number, minRatio: number, maxRatio: number): RcParameterDialogV2 {
  return {
    coverM: knownFact(coverM, "document", "accepted"),
    minRebarRatio: knownFact(minRatio, "document", "accepted"),
    maxRebarRatio: knownFact(maxRatio, "document", "accepted"),
    exposureClass: unknownFact<string>("document"),
  };
}

export function createDefaultRcParametersV2(): RcParametersV2 {
  return {
    dialogs: {
      general: defaultRcDialog(0.03, 0.002, 0.04),
      column: defaultRcDialog(0.04, 0.01, 0.04),
      beam: defaultRcDialog(0.03, 0.0025, 0.02),
      shearWall: defaultRcDialog(0.03, 0.0025, 0.04),
      slab: defaultRcDialog(0.02, 0.002, 0.02),
      ribbedWaffle: defaultRcDialog(0.025, 0.002, 0.02),
      raft: defaultRcDialog(0.05, 0.002, 0.02),
      continuousFoundation: defaultRcDialog(0.05, 0.002, 0.02),
      isolatedFoundation: defaultRcDialog(0.05, 0.002, 0.02),
      tieBeam: defaultRcDialog(0.05, 0.0025, 0.02),
      stair: defaultRcDialog(0.025, 0.002, 0.02),
      punching: defaultRcDialog(0.03, 0.002, 0.02),
      crackDeflection: defaultRcDialog(0.03, 0.002, 0.02),
      ductilityCapacity: defaultRcDialog(0.03, 0.002, 0.04),
      coverExposure: defaultRcDialog(0.03, 0.002, 0.04),
    },
  };
}

/** 11 Sekme Analiz Ayarları + TBDY 2018 */
export interface AnalysisSettingsTabsV2 {
  general: {
    solverMode: Fact<"semiRigid3D" | "rigid3D">;
    pDeltaEnabled: Fact<boolean>;
    crackedSectionStiffness: Fact<boolean>;
  };
  tbdySeismic: {
    ss: Fact<number>;
    s1: Fact<number>;
    sds: Fact<number>;
    sd1: Fact<number>;
    soilClass: Fact<"ZA" | "ZB" | "ZC" | "ZD" | "ZE" | "ZF">;
    bks: Fact<1 | 2 | 3>;
    importanceI: Fact<number>;
    liveLoadParticipationN: Fact<number>;
    rCoefficientX: Fact<number>;
    rCoefficientY: Fact<number>;
    dCoefficientX: Fact<number>;
    dCoefficientY: Fact<number>;
    dts: Fact<string>;
    bys: Fact<number>;
    spectrumId: Fact<string>;
    latitude: Fact<number>;
    longitude: Fact<number>;
    wizardCompleted: Fact<boolean>;
  };
  loadSafety: {
    ts498LiveLoadReduction: Fact<boolean>;
    useTbdy1611EarthCombinations: Fact<boolean>;
    accidentalEccentricityRatio: Fact<number>;
  };
  foundationSoil: {
    qtKnM2: Fact<number>;
    koKnM3: Fact<number>;
    allowablePressureKnM2: Fact<number>;
    soilClass: Fact<"ZA" | "ZB" | "ZC" | "ZD" | "ZE" | "ZF">;
    soilBehavior: Fact<"cohesive" | "cohesionless">;
    bearingCriterion: Fact<"average" | "maximum">;
    includeEarthquake: Fact<boolean>;
    checkNegativeContact: Fact<boolean>;
    soilStructureInteraction: Fact<boolean>;
    soilMethod: Fact<"winkler" | "coupled_winkler">;
    dryUnitWeightKnM3: Fact<number>;
    saturatedUnitWeightKnM3: Fact<number>;
  };
  finiteElementMesh: {
    slabMeshSizeM: Fact<number>;
    wallMeshSizeM: Fact<number>;
    raftMeshSizeM: Fact<number>;
    stairMeshSizeM: Fact<number>;
    maxMemoryBudgetMb: Fact<number>;
  };
  modalRitz: {
    method: Fact<"ritz" | "eigen">;
    minMassParticipationRatio: Fact<number>;
    modeCount: Fact<number>;
  };
  diaphragm: {
    mode: Fact<"semiRigid" | "rigid">;
    includeInPlaneDeformation: Fact<boolean>;
  };
  soilEarthPressure: {
    activeCoeffKa: Fact<number>;
    atRestCoeffK0: Fact<number>;
    includeDynamicIncrementHd: Fact<boolean>;
  };
  pushoverPerformance: {
    enabled: Fact<boolean>;
    performanceTarget: Fact<string>;
  };
  steelOutOfScope: {
    scopeBadge: "out_of_scope";
    enabled: false;
  };
  retrofitOutOfScope: {
    scopeBadge: "out_of_scope";
    enabled: false;
  };
}

export interface AnalysisSettingsV2 {
  tabs: AnalysisSettingsTabsV2;
}

export function createDefaultAnalysisSettingsV2(): AnalysisSettingsV2 {
  return {
    tabs: {
      general: {
        solverMode: knownFact("semiRigid3D", "document", "accepted"),
        pDeltaEnabled: knownFact(false, "document", "accepted"),
        crackedSectionStiffness: knownFact(true, "document", "accepted"),
      },
      tbdySeismic: {
        ss: unknownFact<number>("document"),
        s1: unknownFact<number>("document"),
        sds: unknownFact<number>("document"),
        sd1: unknownFact<number>("document"),
        soilClass: unknownFact<"ZA" | "ZB" | "ZC" | "ZD" | "ZE" | "ZF">("document"),
        bks: unknownFact<1 | 2 | 3>("document"),
        importanceI: unknownFact<number>("document"),
        liveLoadParticipationN: unknownFact<number>("document"),
        rCoefficientX: unknownFact<number>("document"),
        rCoefficientY: unknownFact<number>("document"),
        dCoefficientX: unknownFact<number>("document"),
        dCoefficientY: unknownFact<number>("document"),
        dts: unknownFact<string>("document"),
        bys: unknownFact<number>("document"),
        spectrumId: unknownFact<string>("document"),
        latitude: unknownFact<number>("document"),
        longitude: unknownFact<number>("document"),
        wizardCompleted: knownFact(false, "document", "accepted"),
      },
      loadSafety: {
        ts498LiveLoadReduction: knownFact(true, "document", "accepted"),
        useTbdy1611EarthCombinations: knownFact(true, "document", "accepted"),
        accidentalEccentricityRatio: knownFact(0.05, "document", "accepted"),
      },
      foundationSoil: {
        qtKnM2: unknownFact<number>("document"),
        koKnM3: unknownFact<number>("document"),
        allowablePressureKnM2: unknownFact<number>("document"),
        soilClass: unknownFact<"ZA" | "ZB" | "ZC" | "ZD" | "ZE" | "ZF">("document"),
        soilBehavior: unknownFact<"cohesive" | "cohesionless">("document"),
        bearingCriterion: unknownFact<"average" | "maximum">("document"),
        includeEarthquake: unknownFact<boolean>("document"),
        checkNegativeContact: unknownFact<boolean>("document"),
        soilStructureInteraction: unknownFact<boolean>("document"),
        soilMethod: unknownFact<"winkler" | "coupled_winkler">("document"),
        dryUnitWeightKnM3: unknownFact<number>("document"),
        saturatedUnitWeightKnM3: unknownFact<number>("document"),
      },
      finiteElementMesh: {
        slabMeshSizeM: knownFact(0.4, "document", "accepted"),
        wallMeshSizeM: knownFact(0.4, "document", "accepted"),
        raftMeshSizeM: knownFact(0.5, "document", "accepted"),
        stairMeshSizeM: knownFact(0.25, "document", "accepted"),
        maxMemoryBudgetMb: knownFact(450, "document", "accepted"),
      },
      modalRitz: {
        method: knownFact("ritz", "document", "accepted"),
        minMassParticipationRatio: knownFact(0.95, "document", "accepted"),
        modeCount: knownFact(18, "document", "accepted"),
      },
      diaphragm: {
        mode: knownFact("semiRigid", "document", "accepted"),
        includeInPlaneDeformation: knownFact(true, "document", "accepted"),
      },
      soilEarthPressure: {
        activeCoeffKa: unknownFact<number>("document"),
        atRestCoeffK0: unknownFact<number>("document"),
        includeDynamicIncrementHd: knownFact(true, "document", "accepted"),
      },
      pushoverPerformance: {
        enabled: knownFact(false, "document", "accepted"),
        performanceTarget: unknownFact<string>("document"),
      },
      steelOutOfScope: {
        scopeBadge: "out_of_scope",
        enabled: false,
      },
      retrofitOutOfScope: {
        scopeBadge: "out_of_scope",
        enabled: false,
      },
    },
  };
}

export interface ElementDefaultsV2 {
  beamSectionBM: Fact<number>;
  beamSectionHM: Fact<number>;
  stairThicknessM: Fact<number>;
  stairMainBarDiaMm: Fact<number>;
  stairSmartConnect2323: Fact<boolean>;
  bandBeamBM: Fact<number>;
  bandBeamHM: Fact<number>;
  columnMinBM: Fact<number>;
  columnMinHM: Fact<number>;
  shearWallMinThicknessM: Fact<number>;
  slabMinThicknessM: Fact<number>;
}

export function createDefaultElementDefaultsV2(): ElementDefaultsV2 {
  return {
    beamSectionBM: knownFact(0.25, "document", "accepted"),
    beamSectionHM: knownFact(0.5, "document", "accepted"),
    stairThicknessM: knownFact(0.15, "document", "accepted"),
    stairMainBarDiaMm: knownFact(12, "document", "accepted"),
    stairSmartConnect2323: knownFact(true, "document", "accepted"),
    bandBeamBM: knownFact(0.4, "document", "accepted"),
    bandBeamHM: knownFact(0.15, "document", "accepted"),
    columnMinBM: knownFact(0.3, "document", "accepted"),
    columnMinHM: knownFact(0.3, "document", "accepted"),
    shearWallMinThicknessM: knownFact(0.25, "document", "accepted"),
    slabMinThicknessM: knownFact(0.12, "document", "accepted"),
  };
}

export interface AnalysisCacheV2 {
  status: "none" | "valid" | "stale";
  physicsHashAtSolve: string | null;
  solveHashAtSolve: string | null;
  source: "none" | "idecad_f9" | "hsyncad_preanalysis";
  modalFrequenciesHz: number[];
  recordedAtIso: string | null;
}

export interface DraftingItemV2 {
  id: string;
  floorId: string;
  kind: "measureDistance" | "line" | "text" | "dimension" | "underlay";
  name: string;
  points: Point2D[];
  text?: string;
}

export type OpaqueRecordDispositionV2 =
  | "carrySafe"
  | "symbolicRelink"
  | "blockUntilVerified";

export interface NativeOpaqueRecordV2 {
  id: string;
  tag: string;
  disposition: OpaqueRecordDispositionV2;
  dependentEntityIds: string[];
  byteLength: number;
  sha256: string;
  note: string;
}

export interface NativeOpaqueEnvelopeV2 {
  sourceFormat: "ide10-201094" | "ide11-211220" | "ide11trial";
  sourceFilename: string;
  sourceByteLength: number;
  sourceSha256: string;
  records: NativeOpaqueRecordV2[];
}

export interface MigrationConflictV2 {
  id: string;
  fieldPath: string;
  sourceA: string;
  valueA: unknown;
  sourceB: string;
  valueB: unknown;
  severity: "blocking" | "warning";
  resolved: boolean;
  note: string;
}

export interface StructuralGraphV2 {
  units: FourLayerUnitsV2;
  floors: FloorV2[];
  materials: MaterialV2[];
  axes: AxisEntityV2[];
  columns: ColumnEntityV2[];
  beams: BeamEntityV2[];
  bandBeams: BandBeamEntityV2[];
  shearWalls: ShearWallEntityV2[];
  partitionWalls: PartitionWallEntityV2[];
  slabs: SlabEntityV2[];
  foundations: FoundationEntityV2[];
  stairs: StairEntityV2[];
  openings: OpeningEntityV2[];
  designAxes: DesignAxisEntityV2[];
  loads: LoadEntityV2[];
  elementDefaults: ElementDefaultsV2;
  rebarPool: RebarPoolV2;
  rcParameters: RcParametersV2;
  analysisSettings: AnalysisSettingsV2;
  analysisCache: AnalysisCacheV2;
  conflicts: MigrationConflictV2[];
}

export interface HsyncadDocumentV2 {
  schemaVersion: 2;
  documentId: string;
  name: string;
  revision: number;
  graph: StructuralGraphV2;
  drafting: DraftingItemV2[];
  nativeEnvelope: NativeOpaqueEnvelopeV2 | null;
  appliedProfileIds: string[];
  provenance: {
    createdFrom: "empty" | "v1_migration" | "ide_import" | "dwg_ingest";
    adrVersion: string;
  };
}

export interface UiSessionStateV2 {
  activeFloorId: string;
  theme: "dark" | "light";
  selectedEntityIds: string[];
  camera2D: {
    centerX: number;
    centerY: number;
    zoom: number;
  };
  camera3D: {
    azimuthDeg: number;
    elevationDeg: number;
    distanceM: number;
    showDeficiencies: boolean;
  };
  activeRibbonTab: string;
}

export function createDefaultUiSessionStateV2(activeFloorId: string): UiSessionStateV2 {
  return {
    activeFloorId,
    theme: "dark",
    selectedEntityIds: [],
    camera2D: { centerX: 0, centerY: 0, zoom: 1 },
    camera3D: {
      azimuthDeg: 35,
      elevationDeg: 28,
      distanceM: 18,
      showDeficiencies: false,
    },
    activeRibbonTab: "Betonarme",
  };
}

export interface CreateEmptyDocumentOptions {
  documentId?: string;
  name?: string;
  floorHeightM?: number;
  concreteGrade?: ConcreteGradeV2;
}

export function createEmptyDocumentV2(options: CreateEmptyDocumentOptions = {}): HsyncadDocumentV2 {
  const concreteGrade = options.concreteGrade ?? "C25/30";
  const floorHeightM = options.floorHeightM ?? 3.0;
  return {
    schemaVersion: 2,
    documentId: options.documentId ?? "doc-v2-default",
    name: options.name ?? "Yeni Hsyncad Projesi",
    revision: 0,
    graph: {
      units: createDefaultFourLayerUnitsV2(),
      floors: [
        {
          id: "floor-0",
          nativeId: null,
          name: "Zemin Kat",
          index: 0,
          elevationM: 0,
          heightM: floorHeightM,
          architecturalOffsetM: 0,
          isRigidX: false,
          isRigidY: false,
          isBasement: false,
          isElevatorMachineRoom: false,
          liveLoadParticipationN: knownFact(0.3, "document", "accepted"),
        },
      ],
      materials: [
        createStandardConcreteMaterialV2(concreteGrade, "mat-c25", "document"),
        createStandardSteelMaterialV2("B420C", "mat-b420c", "document"),
      ],
      axes: [],
      columns: [],
      beams: [],
      bandBeams: [],
      shearWalls: [],
      partitionWalls: [],
      slabs: [],
      foundations: [],
      stairs: [],
      openings: [],
      designAxes: [],
      loads: [],
      elementDefaults: createDefaultElementDefaultsV2(),
      rebarPool: createDefaultRebarPoolV2(),
      rcParameters: createDefaultRcParametersV2(),
      analysisSettings: createDefaultAnalysisSettingsV2(),
      analysisCache: {
        status: "none",
        physicsHashAtSolve: null,
        solveHashAtSolve: null,
        source: "none",
        modalFrequenciesHz: [],
        recordedAtIso: null,
      },
      conflicts: [],
    },
    drafting: [],
    nativeEnvelope: null,
    appliedProfileIds: [],
    provenance: {
      createdFrom: "empty",
      adrVersion: "ADR-060",
    },
  };
}

/** Gelecekteki tam WASM FEM ve hızlı 3B ön analiz için sürümlü deterministik çözüm isteği. */
export interface SolveNodeV1 {
  id: string;
  xM: number;
  yM: number;
  zM: number;
  restrained: SixDof<boolean>;
  stiffness: SixDof<number | null> | null;
}

export interface SolveFrameMemberV1 {
  entityId: string;
  kind: "column" | "beam" | "continuousFoundation" | "tieBeam";
  floorId: string;
  materialId: string;
  startNodeId: string;
  endNodeId: string;
  bM: number;
  hM: number;
  eccentricityM: Point3D;
  localAxisRad: number;
}

export interface SolveShellRegionV1 {
  entityId: string;
  kind: "shearWall" | "slab" | "raft" | "stair";
  floorId: string;
  materialId: string;
  thicknessM: number;
  meshSizeM: number;
  openingIds: string[];
  boundaryNotchOpeningIds: string[];
  interiorHoleOpeningIds: string[];
}

export interface SolveLoadV1 {
  loadId: string;
  causeId: string;
  route: LoadRouteV2;
  loadCase: LoadCaseV2;
  targetEntityId: string;
  magnitudeSI: number | null;
  unitSI: LoadUnitSIV2;
}

export interface SolveRequestV1 {
  schemaVersion: 1;
  documentId: string;
  revision: number;
  physicsHash: string;
  solveHash: string;
  designHash: string;
  units: "SI_m_kN_s_rad";
  blockedByConflicts: boolean;
  blockingReasons: string[];
  floors: Array<{
    id: string;
    elevationM: number;
    heightM: number;
    isRigidX: boolean;
    isRigidY: boolean;
  }>;
  materials: Array<{
    id: string;
    kind: "concrete" | "steel";
    eMpa: number | null;
    poisson: number | null;
    unitWeightKnM3: number | null;
  }>;
  nodes: SolveNodeV1[];
  frameMembers: SolveFrameMemberV1[];
  shellRegions: SolveShellRegionV1[];
  /** BAND kirişleri FEM çubuklarına ASLA eklenmez (rijitlik 0); yalnız izleme için listelenir. */
  nonStructuralBandIds: string[];
  loads: SolveLoadV1[];
}
