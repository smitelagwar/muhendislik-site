/**
 * Read-only IDE Building Designer Ver 4/SubVer 00 geometry reader.
 *
 * This reads the stored float64 footprints, reference lines, widths, offsets,
 * IDs and storey records. It does not execute ideCAD or reconstruct analysis
 * results. The common record grammar is checked through to the name field;
 * nearby numbers are never accepted as coordinates merely because they look
 * plausible. See the retained ide10 investigation for the observed grammar.
 */
import { readIdeStairTemplate } from "./stairs";
import { readIdeStairAnalysisSurface } from "./stair-analysis-mesh";
import { deriveIdeStairPlan } from "./stair-plan";
import { readNativeBeamSection, readNativeWallHeight, readNativeWallPlanSection } from "./native-plan-labels";
import { createIdeDataView, hasIdeEncodedNumbers, isIde11SchemaVersion } from "./numeric-codec";
import { getIde11CompressedBlock, getIdeCarrierFormat, validateIdeCarrier, type NativeIdeFormat } from "./ide-binary-codec";
import { inflateIdeZlib } from "./ide-zlib";
import { readNativeCircleSection, readNativeMemberTopOffset } from "./native-member-geometry";
import { decodeCp1254 } from "./cp1254";
import {
  extractIdeElementRebar,
  extractIdeMaterials,
  extractIdePrecomputedF9,
  extractIdeSeismicAndSoil,
  resolveElementMaterialIndex,
  type IdeElementRebar,
  type IdeMaterialRecord,
  type IdePrecomputedF9,
  type IdeSeismicAndSoilParams,
  type IdeSlabLoadTriplet,
} from "./ide-r1-r5";
export type {
  IdeMaterialRecord,
  IdeSlabLoadTriplet,
  IdeSeismicAndSoilParams,
  IdeElementRebar,
  IdePrecomputedF9,
} from "./ide-r1-r5";
export type IdePoint = { x: number; y: number };
export type IdeElementType = "column" | "beam" | "wall" | "wallOpening" | "slab" | "stair" | "band" | "section" | "axis" | "slabEdge" | "line" | "unknown";
export interface IdeWallOpeningMeta {
  hostNativeId: number | null;
  sillElevationM: number;
  widthM: number;
  heightM: number;
  centerOffsetM: number | null;
  alignMode: number | null;
  hostThicknessM?: number;
}
export interface IdeMesh {
  /** Native world XYZ in metres; do not add the floor elevation again. */
  positions: number[];
  indices?: number[];
  source: "native-analysis-mesh" | "parametric-derived";
  /** Original four-node faces. Triangle indices split each along 0–2. */
  quads?: number[];
  sourceOffset?: number;
  connectivityOffset?: number;
  sourceNodeCount?: number;
  sourceFaceCount?: number;
  surfaceOnly?: boolean;
  nonPlanarQuads?: number;
  maxNonPlanarity?: number;
}
export interface IdeFloor {
  id: string;
  name: string;
  elevation: number;
  height: number;
  sourceOffset: number;
  endOffset: number;
}
export interface IdeElement {
  id: string;
  nativeId: number;
  name: string;
  type: IdeElementType;
  floorId: string;
  points: IdePoint[];
  footprint?: IdePoint[];
  holes?: IdePoint[][];
  mesh?: IdeMesh;
  /** Source-derived plan paths, including projected native mesh boundaries. */
  planPaths?: IdePoint[][];
  /** Source-count-derived stair numbers; native XY, CCW rotation in radians. */
  planTexts?: { point: IdePoint; text: string; rotation?: number }[];
  planGeometrySource?: "parametric-derived";
  stairParameters?: { variables: Record<string, number>; areas: { name: string; kind: "flight" | "landing"; riserCountParameter: number; riseParameter: number; treadParameter: number }[] };
  width?: number;
  thickness?: number;
  height?: number;
  bottom?: number;
  top?: number;
  sourceOffset: number;
  primitiveType: number;
  layerId: number;
  nativeZ: number;
  lateralOffset: number;
  rotation: number;
  sectionLabel?: string;
  planAnnotation?: { section?: string; loads?: { dead: number; live: number; unit: "tf/m²"; sourceOffset: number }; designAxes?: { points: IdePoint[]; direction: "x" | "y"; sourceOffset: number }[] };
  foundation?: boolean;
  wallOpening?: IdeWallOpeningMeta;
  verticalSource?: "storey-derived" | "native-analysis-mesh" | "native-wall-height" | "native-member-offset" | "parametric-stair-template";
  nativeHeightOffset?: number;
  nativeTopOffset?: { value: number; sourceOffset: number };
  circleSection?: { center: IdePoint; radius: number; sourceOffset: number };
  structural?: boolean;
  /** Only the native plan representation is established; do not infer a solid. */
  planOnly?: boolean;
  materialIndex?: number;
  rebarLayout?: IdeElementRebar;
  slabLoads?: IdeSlabLoadTriplet;
}
export interface IdeCoverage {
  candidateRecords: number;
  decodedRecords: number;
  unsupportedRecords: number;
  ignoredTemplateRecords: number;
  holeRecords: number;
  rejectedCandidates: number;
  byType: Record<string, number>;
  unsupportedTypes: Record<string, number>;
  limitations: string[];
}
export interface IdeProject {
  format: NativeIdeFormat;
  filename: string;
  name: string;
  byteLength: number;
  floors: IdeFloor[];
  elements: IdeElement[];
  coverage: IdeCoverage;
  warnings: string[];
  materials?: IdeMaterialRecord[];
  seismicSoil?: IdeSeismicAndSoilParams;
  f9Results?: IdePrecomputedF9;
}

type Candidate = { nameOffset: number; name: string; bbox?: number[] };
type NativeGeometry = {
  primitiveType: number;
  points: IdePoint[];
  geometryOffset: number;
  nativeId: number;
  nativeZ: number;
  width: number;
  layerId: number;
  rotation: number;
  lateralOffset: number;
  relations: number[];
  hostRefs: number[];
};
const MAX_FILE_BYTES = 512 * 1024 * 1024;
const MAX_POINTS = 2048;
const MAX_REFS = 16384;
const MAX_GEOMETRY_BYTES = MAX_POINTS * 16 + MAX_REFS * 4 + 512;
const KNOWN_TYPES: Record<number, IdeElementType> = { 2: "wall", 4: "column", 5: "beam", 6: "axis", 7: "slab", 17: "wall", 18: "wallOpening", 40: "stair", 44: "line", 45: "slabEdge", 123: "section", 128: "band" };
const DIO_ANCHOR = ".\\DIO\\default.dio\0";
const V11_DIO_TAIL_REL_END = { positionOffset: -536, positionAlignMode: -528, openingWidth: -524, openingHeight: -516, hostThickness: -484 } as const;
const V10_DIO_TAIL_REL_END = { positionOffset: -423, positionAlignMode: -415, openingWidth: -411, openingHeight: -403, hostThickness: -371 } as const;
const V11_STAIR_40_OFFSETS = { thicknessM: 644, axisCount: 5790, rotationDegFromPostAxes: 65, smartConnect2323FromPostAxes: 1003 } as const;
const V10_STAIR_40_M131_OFFSETS = { thicknessM: 627, heightM: 667 } as const;
const V10_STAIR_40_LEGACY_OFFSETS = { thicknessM: 611 } as const;

function findAsciiBytes(bytes: Uint8Array, needle: string, start: number, end: number): number {
  const n = needle.length;
  const stop = Math.min(bytes.length, end) - n;
  for (let i = Math.max(0, start); i <= stop; i++) {
    let matched = true;
    for (let j = 0; j < n; j++) {
      if (bytes[i + j] !== needle.charCodeAt(j)) { matched = false; break; }
    }
    if (matched) return i;
  }
  return -1;
}

function readWallOpeningDioMeta(
  bytes: Uint8Array,
  view: DataView,
  afterColor: number,
  recordEnd: number,
  encoded: boolean,
  geometry: NativeGeometry,
): IdeWallOpeningMeta {
  const hostNativeId = geometry.hostRefs.length > 0 ? geometry.hostRefs[0] : null;
  const sillElevationM = Math.abs(geometry.nativeZ) <= 1e-6 ? 0 : geometry.nativeZ;
  const fallbackWidth = geometry.points.length >= 2
    ? Math.hypot(geometry.points[1].x - geometry.points[0].x, geometry.points[1].y - geometry.points[0].y)
    : 0;
  let centerOffsetM: number | null = null;
  let alignMode: number | null = null;
  let widthM = fallbackWidth;
  let heightM = 0;
  let hostThicknessM: number | undefined = geometry.width > 0 ? geometry.width : undefined;

  const limit = Math.min(bytes.length, recordEnd);
  const readAtOffsets = (posAt: number, alignAt: number, wAt: number, hAt: number, tAt: number): boolean => {
    if (posAt < afterColor || tAt + 8 > limit) return false;
    const posOff = view.getFloat64(posAt, true);
    const alignRaw = view.getUint32(alignAt, true);
    const w = view.getFloat64(wAt, true);
    const h = view.getFloat64(hAt, true);
    const t = view.getFloat64(tAt, true);
    if (!Number.isFinite(w) || w <= 0 || w > 50 || !Number.isFinite(h) || h <= 0 || h > 50) return false;
    centerOffsetM = Number.isFinite(posOff) && Math.abs(posOff) <= 200 ? posOff : null;
    alignMode = alignRaw <= 4 ? alignRaw : null;
    widthM = w;
    heightM = h;
    if (Number.isFinite(t) && t > 0 && t <= 10) hostThicknessM = t;
    return true;
  };

  const anchor = findAsciiBytes(bytes, DIO_ANCHOR, afterColor, Math.min(limit, afterColor + 45_000));
  let decoded = false;
  if (anchor >= 4 && view.getUint32(anchor - 4, true) === 18) {
    const base = anchor - 4;
    decoded = readAtOffsets(base - 145, base - 137, base - 133, base - 125, base - 93);
  }
  if (!decoded) {
    const rel = encoded ? V11_DIO_TAIL_REL_END : V10_DIO_TAIL_REL_END;
    readAtOffsets(
      limit + rel.positionOffset,
      limit + rel.positionAlignMode,
      limit + rel.openingWidth,
      limit + rel.openingHeight,
      limit + rel.hostThickness,
    );
  }

  return {
    hostNativeId,
    sillElevationM,
    widthM,
    heightM,
    centerOffsetM,
    alignMode,
    ...(hostThicknessM !== undefined ? { hostThicknessM } : {}),
  };
}

interface ParametricStairMeta {
  thicknessM: number;
  heightM?: number;
  rotationRad: number;
}

function readParametricStairMeta(
  bytes: Uint8Array,
  view: DataView,
  afterColor: number,
  recordEnd: number,
  encoded: boolean,
  fallbackRotation: number,
): ParametricStairMeta | undefined {
  const limit = Math.min(bytes.length, recordEnd);
  if (encoded) {
    const o = V11_STAIR_40_OFFSETS;
    if (afterColor + o.axisCount + 4 > limit) return;
    const thicknessM = view.getFloat64(afterColor + o.thicknessM, true);
    if (!Number.isFinite(thicknessM) || thicknessM <= 0 || thicknessM > 5) return;
    const axisCount = view.getUint32(afterColor + o.axisCount, true);
    if (axisCount > 32) return;
    const postAxesStart = afterColor + o.axisCount + 4 + axisCount * 472;
    if (postAxesStart + o.smartConnect2323FromPostAxes + 1 > limit) return;
    const smartByte = bytes[postAxesStart + o.smartConnect2323FromPostAxes];
    if (smartByte !== 0 && smartByte !== 1) return;
    const rotationDeg = view.getFloat64(postAxesStart + o.rotationDegFromPostAxes, true);
    if (!Number.isFinite(rotationDeg) || Math.abs(rotationDeg) > 3600) return;
    return { thicknessM, rotationRad: (rotationDeg * Math.PI) / 180 };
  }

  if (afterColor + 3571 > limit) return;
  const isM131 =
    view.getUint32(afterColor + 593, true) === 6 &&
    findAsciiBytes(bytes, "THICK\0", afterColor + 597, Math.min(limit, afterColor + 604)) === afterColor + 597;
  const thicknessOffset = afterColor + (isM131 ? V10_STAIR_40_M131_OFFSETS.thicknessM : V10_STAIR_40_LEGACY_OFFSETS.thicknessM);
  const thicknessM = view.getFloat64(thicknessOffset, true);
  if (!Number.isFinite(thicknessM) || thicknessM <= 0 || thicknessM > 5) return;

  let heightM: number | undefined;
  if (isM131 && afterColor + V10_STAIR_40_M131_OFFSETS.heightM + 8 <= limit) {
    const candidateHeight = view.getFloat64(afterColor + V10_STAIR_40_M131_OFFSETS.heightM, true);
    if (Number.isFinite(candidateHeight) && candidateHeight > 0.5 && candidateHeight <= 10) heightM = candidateHeight;
  }

  let rotationRad = Number.isFinite(fallbackRotation) ? fallbackRotation : 0;
  const descAnchor = findAsciiBytes(bytes, "merdiven\0", afterColor, limit);
  if (descAnchor >= 0 && descAnchor + 17 <= limit) {
    const rotationDeg = view.getFloat64(descAnchor + 9, true);
    if (Number.isFinite(rotationDeg) && Math.abs(rotationDeg) <= 3600) {
      rotationRad = (rotationDeg * Math.PI) / 180;
    }
  }

  return { thicknessM, ...(heightM !== undefined ? { heightM } : {}), rotationRad };
}

function finiteCoordinate(n: number) { return Number.isFinite(n) && Math.abs(n) <= 1_000_000; }
function increment(dict: Record<string, number>, key: string) { dict[key] = (dict[key] ?? 0) + 1; }

function readString(bytes: Uint8Array, view: DataView, at: number): string | undefined {
  if (at < 0 || at + 4 > bytes.length) return;
  const length = view.getUint32(at, true);
  if (length < 1 || length > 161 || at + 4 + length > bytes.length || bytes[at + 3 + length] !== 0) return;
  for (let j = at + 4; j < at + 3 + length; j++) if (bytes[j] < 32 || bytes[j] === 127 || bytes[j] === 255) return;
  return decodeCp1254(bytes.subarray(at + 4, at + 3 + length));
}

function followsFloorTemplate(bytes: Uint8Array, view: DataView, at: number): boolean {
  // Native floor preferences end in a serialized default stair label T01 (or
  // another T+digits label), followed by the floor-name serialization flag.
  if (bytes[at - 1] !== 0 || bytes[at - 2] !== 0) return false;
  for (let length = 3; length <= 8; length++) {
    const start = at - 2 - length;
    if (start < 4 || bytes[start] !== 84 || view.getUint32(start - 4, true) !== length + 1) continue;
    let digits = true;
    for (let j = start + 1; j < at - 2; j++) if (bytes[j] < 48 || bytes[j] > 57) digits = false;
    if (digits) return true;
  }
  return false;
}

/** The first real storey has no preceding default-object T01 template.
 * Its native viewport title and duplicated view coordinates authenticate it.
 * This also avoids mistaking later report/name strings for storey headers. */
function hasNativeFloorHeader(bytes: Uint8Array, view: DataView, at: number, name: string, v11Schema: boolean, compact: boolean): boolean {
  const length = view.getUint32(at, true), data = at + 4 + length;
  if (data + 100 >= bytes.length) return false;
  const ordinal = view.getInt32(data + 16, true), marker = view.getUint32(data + 24, true);
  if (Math.abs(ordinal) > 1000 || view.getUint32(data + 20, true) === 0 || (marker !== 0 && marker !== 0xffffffff)) return false;
  // Native story reader adds a second u32 reference from version 211150.
  const viewport = data + (v11Schema ? 4 : 0);
  const viewScale = view.getFloat64(viewport + 28, true);
  if (!Number.isFinite(viewScale) || viewScale <= 0 || viewScale > 1000) return false;
  // In the observed 11.04 compressed records the viewport label repeats the
  // storey name at this exact offset. Searching arbitrary nearby strings also
  // finds reinforcement labels in the template tables.
  if (compact) return readString(bytes, view, data + 972) === name;
  // An IFC-created storey whose viewport has never been opened keeps all
  // eight bounds at 1 (including zero extent). The actual three-storey trial
  // retains its name at a fixed header offset. Do not relax general bounds
  // validation or accept an arbitrary nearby report string for this case.
  const matchesViewportTitle = (title: string | undefined) => title === name || Boolean(title?.startsWith(`${name} TAVANI, `) && / KOTU$/.test(title));
  if (v11Schema && marker === 0xffffffff && viewScale === 0.3 &&
      Array.from({ length: 8 }, (_, j) => view.getFloat64(viewport + 36 + j * 8, true)).every(value => value === 1) &&
      matchesViewportTitle(readString(bytes, view, data + 1381))) return true;
  // Four consecutive viewport coordinate values are serialized twice each.
  for (let j = 0; j < 4; j++) {
    const a = view.getFloat64(viewport + 36 + j * 16, true), b = view.getFloat64(viewport + 44 + j * 16, true);
    if (!finiteCoordinate(a) || a !== b) return false;
  }
  if (view.getFloat64(viewport + 36, true) === view.getFloat64(viewport + 52, true) || view.getFloat64(viewport + 68, true) === view.getFloat64(viewport + 84, true)) return false;
  for (let p = data + 100; p < Math.min(bytes.length - 165, data + 1800); p++) {
    const title = readString(bytes, view, p);
    // IFC imports retain an unformatted viewport title equal to the storey
    // name. The preceding ordinal/reference and duplicated view bounds still
    // have to satisfy the complete native header checks above.
    if (matchesViewportTitle(title)) return true;
  }
  return false;
}

function readNativeGeometry(view: DataView, c: Candidate, encoded: boolean): NativeGeometry | undefined {
  // The compressed body omits the 16-byte stored object bounds.
  const nameOffset = c.nameOffset, geometryEnd = nameOffset - (c.bbox ? 21 : 5);
  // Empty strings also occur in analysis arrays and drawing-sheet records.
  // Only a fully checked native slab-hole record is relevant to this reader
  // when an object has no name; do not count arbitrary zero bytes as objects.
  const min = Math.max(0, nameOffset - (c.name ? MAX_GEOMETRY_BYTES : 8192));
  // The last common geometry record ending at this exact name is the owner.
  // All variable-length reference lists and the final bbox must line up.
  for (let p = geometryEnd - 36; p >= min; p--) {
    const primitiveType = view.getUint32(p, true), count = view.getUint32(p + 4, true);
    if (primitiveType < 1 || (primitiveType > 100 && primitiveType !== 123 && primitiveType !== 128) || (count === 0 && primitiveType !== 7) || count > MAX_POINTS || (count === 1 && primitiveType !== 40) || (primitiveType === 40 && count !== 1)) continue;
    if ((primitiveType === 123 || primitiveType === 128) && count !== 2) continue;
    if (!c.name && primitiveType !== 13) continue;
    const tail = p + 8 + count * 16;
    if (tail + 52 > geometryEnd) continue;
    const nativeId = view.getUint32(tail, true), nativeZ = view.getFloat64(tail + 4, true) * (encoded ? 0.5 : 1), width = view.getFloat64(tail + 12, true) * (encoded ? 1 / 3 : 1), layerId = view.getUint32(tail + 20, true);
    if (nativeId === 0 || !finiteCoordinate(nativeZ) || !Number.isFinite(width) || width < 0 || width > 1000 || layerId > 100000) continue;
    let cursor = tail + 24, valid = true, rotation = 0;
    const relations: number[] = [];
    const hostRefs: number[] = [];
    for (let list = 0; list < 3; list++) {
      if (cursor + 4 > geometryEnd) { valid = false; break; }
      const length = view.getUint32(cursor, true);
      cursor += 4;
      if (length > MAX_REFS || cursor + length * 4 > geometryEnd) { valid = false; break; }
      if (list === 1) for (let j = 0; j < length; j++) relations.push(view.getUint32(cursor + j * 4, true));
      if (list === 2) for (let j = 0; j < length; j++) hostRefs.push(view.getUint32(cursor + j * 4, true));
      cursor += length * 4;
      if (list === 0) {
        // The 211220 native writer adds four opaque u32 values after the
        // first reference list, even when empty, before the stored rotation.
        // Their meaning is not inferred; subsequent fields must still align.
        if (encoded) cursor += 16;
        if (cursor + 8 > geometryEnd) { valid = false; break; }
        rotation = view.getFloat64(cursor, true); cursor += 8;
      }
    }
    if (!valid || cursor + 8 !== geometryEnd || !Number.isFinite(rotation)) continue;
    const lateralOffset = view.getFloat64(cursor, true);
    if (!Number.isFinite(lateralOffset) || Math.abs(lateralOffset) > 1000) continue;
    const points: IdePoint[] = [];
    const tolerance = c.bbox ? Math.max(0.00002, ...c.bbox.map(v => Math.abs(v) * 2e-7)) : 0;
    for (let j = 0; j < count; j++) {
      const x = view.getFloat64(p + 8 + j * 16, true), y = view.getFloat64(p + 16 + j * 16, true);
      if (!finiteCoordinate(x) || !finiteCoordinate(y) || (c.bbox && (x < c.bbox[0] - tolerance || x > c.bbox[2] + tolerance || y < c.bbox[1] - tolerance || y > c.bbox[3] + tolerance))) { valid = false; break; }
      points.push({ x, y });
    }
    if (!valid) continue;
    let spread = 0;
    for (const point of points) spread = Math.max(spread, Math.hypot(point.x - points[0].x, point.y - points[0].y));
    if (count > 0 && spread < 1e-8 && primitiveType !== 40) continue;
    return { primitiveType, points, geometryOffset: p, nativeId, nativeZ, width, layerId, rotation, lateralOffset, relations, hostRefs };
  }
}

function lineFootprint(geometry: NativeGeometry): IdePoint[] | undefined {
  const [a, b] = geometry.points;
  if (geometry.points.length !== 2 || geometry.width <= 0) return;
  const length = Math.hypot(b.x - a.x, b.y - a.y);
  if (length < 1e-8) return;
  const nx = -(b.y - a.y) / length, ny = (b.x - a.x) / length;
  const left = geometry.lateralOffset, right = left - geometry.width;
  return [
    { x: a.x + nx * right, y: a.y + ny * right },
    { x: b.x + nx * right, y: b.y + ny * right },
    { x: b.x + nx * left, y: b.y + ny * left },
    { x: a.x + nx * left, y: a.y + ny * left },
  ];
}

function matchesBounds(points: IdePoint[], bbox: number[]): boolean {
  if (!points.length) return false;
  const actual = [Math.min(...points.map(p => p.x)), Math.min(...points.map(p => p.y)), Math.max(...points.map(p => p.x)), Math.max(...points.map(p => p.y))];
  // Native display bounds also include labels and joined member ends. A label
  // can extend beyond its stored footprint, so equality would discard valid
  // narrow slabs. The actual footprint must be contained in those bounds.
  return actual.every((v, i) => i < 2 ? v >= bbox[i] - Math.max(0.0001, Math.abs(v) * 3e-7) : v <= bbox[i] + Math.max(0.0001, Math.abs(v) * 3e-7));
}

function readBeamSection(bytes: Uint8Array, view: DataView, c: Candidate, geometry: NativeGeometry): { sectionLabel?: string; height?: number } {
  const start = c.nameOffset + c.name.length + 1, end = Math.min(bytes.length - 30, start + 1400);
  for (let p = start; p < end; p++) {
    const label = readString(bytes, view, p);
    if (!label || !/^\d+(?:[.,]\d+)?\/\d+(?:[.,]\d+)?$/.test(label)) continue;
    const [width, height] = label.split("/").map(v => Number(v.replace(",", ".")) / 100);
    if (Math.abs(width - geometry.width) < 0.00001 && height > 0.01 && height <= 10) return { sectionLabel: label, height };
  }
  return {};
}

/** Native slab and raft foundation loading triplet (`deadTfM2`, `finishTfM2`, `liveTfM2`).
 * Both slabs and raft foundations store `dead` at `+497+shift`, `finish` at `+505+shift`,
 * and `live` at `+513+shift`. */
function readSlabPlanLoads(bytes: Uint8Array, view: DataView, c: Candidate, v11Schema: boolean): { annotation: IdeElement["planAnnotation"]; slabLoads: IdeSlabLoadTriplet } | undefined {
  const p = c.nameOffset + c.name.length + 1;
  const shift = v11Schema ? 4 : 0;
  const liveOffset = p + 513 + shift;
  if (liveOffset + 8 > bytes.length || (v11Schema && view.getUint32(p + 470, true) !== 36) || view.getUint32(p + 470 + shift, true) !== 1 || view.getUint32(p + 475 + shift, true) !== 1 || !((view.getUint32(p + 466, true) === 43 && view.getUint32(p + 489 + shift, true) === 85 && view.getUint32(p + 493 + shift, true) === 45) || (view.getUint32(p + 466, true) === 11 && view.getUint32(p + 489 + shift, true) === 1 && [81, 65].includes(view.getUint32(p + 493 + shift, true))))) return;
  const dead = view.getFloat64(p + 497 + shift, true);
  const finish = view.getFloat64(p + 505 + shift, true);
  const live = view.getFloat64(liveOffset, true);
  if (![dead, finish, live].every(value => Number.isFinite(value) && value >= 0 && value <= 1000)) return;
  return {
    annotation: { loads: { dead, live, unit: "tf/m²", sourceOffset: liveOffset } },
    slabLoads: { deadTfM2: dead, finishTfM2: finish, liveTfM2: live, unit: "tf/m²", sourceOffset: liveOffset },
  };
}

/** Slab calculation axes have a native normalized line equation followed
 * by four source points repeating the same two endpoints. The second record's
 * byte length varies with reinforcement data, so its orthogonal equation is
 * checked within this slab's own record, never beyond the next native object. */
function readSlabDesignAxes(bytes: Uint8Array, view: DataView, c: Candidate, recordEnd: number, encoded: boolean, v11Schema = encoded): NonNullable<IdeElement["planAnnotation"]>["designAxes"] {
  const bbox = c.bbox;
  if (!bbox) return;
  const p = c.nameOffset + c.name.length + 1, end = Math.min(recordEnd, bytes.length, p + 12000);
  // This packed equation/point array is raw even in encoded carriers.
  const floats = encoded ? new DataView(view.buffer, view.byteOffset, view.byteLength) : view;
  const shift = v11Schema ? 4 : 0;
  const read = (offset: number) => {
    if (offset - 24 < p || offset + 64 > end) return;
    const a = floats.getFloat64(offset - 24, true), b = floats.getFloat64(offset - 16, true), d = floats.getFloat64(offset - 8, true);
    if (![a, b, d].every(finiteCoordinate) || Math.abs(a * a + b * b - 1) > 1e-8) return;
    const points = Array.from({ length: 4 }, (_, j) => ({ x: floats.getFloat64(offset + j * 16, true), y: floats.getFloat64(offset + j * 16 + 8, true) }));
    const tolerance = 0.0001;
    if (points.some(q => !finiteCoordinate(q.x) || !finiteCoordinate(q.y) || q.x < bbox[0] - tolerance || q.x > bbox[2] + tolerance || q.y < bbox[1] - tolerance || q.y > bbox[3] + tolerance || Math.abs(a * q.x + b * q.y + d) > 1e-6)) return;
    if (Math.hypot(points[0].x - points[1].x, points[0].y - points[1].y) < 0.01 || points.slice(2).some(q => !points.slice(0, 2).some(r => Math.hypot(q.x - r.x, q.y - r.y) < 1e-7))) return;
    // Only the source horizontal/vertical families are understood here.
    if (Math.min(Math.abs(a), Math.abs(b)) > 1e-7) return;
    return { a, b, axis: { points: points.slice(0, 2), direction: (Math.abs(a) < Math.abs(b) ? "x" : "y") as "x" | "y", sourceOffset: offset } };
  };
  const first = read(p + 776 + shift);
  if (!first) return;
  const seconds: NonNullable<ReturnType<typeof read>>[] = [];
  for (let offset = p + 976 + shift; offset + 64 < end; offset++) {
    const candidate = read(offset);
    if (candidate && Math.abs(first.a * candidate.a + first.b * candidate.b) < 1e-7) seconds.push(candidate);
  }
  return seconds.length === 1 ? [first.axis, seconds[0].axis] : [first.axis];
}

/** Parse a local .ide10 without modifying it. Run this in a worker for large files. */
export function parseIde10(buffer: ArrayBuffer, filename: string): IdeProject {
  if (buffer.byteLength > MAX_FILE_BYTES) throw new Error("IDE dosyası 512 MB sınırını aşıyor.");
  const source = new Uint8Array(buffer);
  const carrier = validateIdeCarrier(source);
  const compressed = getIde11CompressedBlock(source, carrier);
  if (compressed && compressed.rawLength > MAX_FILE_BYTES) throw new Error("Açılmış IDE gövdesi 512 MB sınırını aşıyor.");
  const bytes = compressed ? inflateIdeZlib(source.subarray(compressed.offset), compressed.rawLength) : source;
  const view = compressed ? new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength) : createIdeDataView(buffer);
  const encoded = hasIdeEncodedNumbers(buffer);
  const v11Schema = isIde11SchemaVersion(buffer);
  const candidates: Candidate[] = [], floors: IdeFloor[] = [];
  for (let i = 24; i < bytes.length - 24; i++) {
    // Every accepted string has its full stored length and NUL terminator.
    const length = view.getUint32(i, true);
    if (length < 1 || length > 161 || i + 4 + length + 20 > bytes.length || bytes[i + 3 + length] !== 0) continue;
    const text = readString(bytes, view, i);
    if (text === undefined) continue;
    const at = i + 4;
    if (text && ((!compressed && followsFloorTemplate(bytes, view, i)) || hasNativeFloorHeader(bytes, view, i, text, v11Schema, Boolean(compressed)))) {
      const elevation = view.getFloat64(at + length, true), height = view.getFloat64(at + length + 8, true);
      if (finiteCoordinate(elevation) && Number.isFinite(height) && height >= 0.1 && height <= 100) floors.push({ id: `ide-floor-${floors.length}`, name: text, elevation, height, sourceOffset: at, endOffset: bytes.length });
    }
    if (at < 21) continue;
    // Native indexed colour values bracket 1,000,000,000. The geometry/name
    // grammar below, rather than a colour alone, establishes a decoded record.
    const color = view.getUint32(at + length, true);
    if (color < 999999000 || color > 1000001000) continue;
    if (compressed) { candidates.push({ nameOffset: at, name: text }); continue; }
    const bbox = [0, 1, 2, 3].map(j => view.getFloat32(at - 21 + j * 4, true));
    if (bbox.some(v => !finiteCoordinate(v)) || bbox[2] < bbox[0] - 0.00001 || bbox[3] < bbox[1] - 0.00001) continue;
    if (bbox[2] - bbox[0] + bbox[3] - bbox[1] < 1e-8) {
      // An IFC-created slab can be serialized with zero outline points and
      // zero cached bounds. Account for its exact common record instead of
      // silently dropping it and reporting zero unsupported records.
      const empty = readNativeGeometry(view, { nameOffset: at, name: text, bbox }, encoded);
      if (!text || empty?.primitiveType !== 7 || empty.points.length !== 0) continue;
    }
    candidates.push({ nameOffset: at, name: text, bbox });
  }
  if (!floors.length) throw new Error("IDE dosyasında doğrulanabilir kat kayıtları bulunamadı. Bu sürümün kat yapısı henüz desteklenmiyor.");
  for (let i = 0; i < floors.length - 1; i++) floors[i].endOffset = floors[i + 1].sourceOffset;
  const rawAnalytical = !compressed;
  // T-F5.1: encoded v11 (211220/211280) carriers now resolve R1-R5 through the
  // encoded numeric view (`IdeEncodedDataView`); their record layouts differ
  // from the v10 plain body, so the extractors receive a v11 strategy flag.
  // Compressed 11.04 bodies still skip analytic reads.
  const v11Encoded = rawAnalytical && encoded;
  const materials = rawAnalytical ? extractIdeMaterials(bytes, view, v11Encoded) : undefined;
  const seismicSoil = rawAnalytical ? extractIdeSeismicAndSoil(bytes, view, floors[0].sourceOffset, floors[floors.length - 1].sourceOffset, v11Encoded, carrier.formatVersion) : undefined;
  const f9Results = rawAnalytical ? extractIdePrecomputedF9(bytes, view, floors[floors.length - 1].sourceOffset, v11Encoded) : undefined;
  const coverage: IdeCoverage = { candidateRecords: 0, decodedRecords: 0, unsupportedRecords: 0, ignoredTemplateRecords: 0, holeRecords: 0, rejectedCandidates: 0, byType: {}, unsupportedTypes: {}, limitations: [
    "Kayıt sayıları yalnız tanınan ad/renk/geometri gramerinin adaylarını kapsar. Desteklenmeyen kayıt sayısının sıfır olması tüm dosyanın eksiksiz okunduğunu göstermez; diğer nesne sınıflarının toplamı bilinmiyor.",
    "Plan konumları, kat kotları ve yükseklikleri, kesit genişlikleri, yanal kaçıklıklar ve döşeme boşlukları dosyadan okunur.",
    "Bant kirişler kaynak plan genişliği ve kaçıklığıyla, kesit işaretleri kaynak çizgisiyle gösterilir. Bu iki türün 3B gövdesi, özel kotu, kesit okları ve kesit çizimi henüz doğrulanmamıştır.",
    "Merdivenler dosyada saklanan yerel XYZ düğümleri ve dört düğümlü bağlantılardan analiz yüzeyi olarak okunur; basamak, kaplama, korkuluk veya kapalı katı gövde eşdeğerliği iddia edilmez.",
    "Saklanan merdiven analiz ağının son model düzenlemesiyle güncelliği henüz doğrulanmamıştır. Statik hesap sonuçları, donatı çizimleri ve paftalar görüntülenmez.",
    "Duvar yüksekliği ve gözlenen dikdörtgen kolon/perde ailelerinin özel üst kotları kaynak kayıttan okunur. Diğer taşıyıcıların 3B sınırları kat aralıklarından ve kiriş kesitinden türetilir. Özel kot ailelerinin tamamı henüz çözümlenmemiştir.",
    "Native daire işareti, yarıçap alanı ve kayıtlı çevre noktaları birlikte doğrulandığında daire kesiti korunur; görüntüleyici konturu bu yarıçaptan türetilir, özgün plan noktaları ayrıca saklanır.",
    "Bu görünüm incelenmiş eleman türlerini kapsar; dosyanın bütün özelliklerinin ideCAD ile aynı açıldığı anlamına gelmez.",
  ] };
  const elements: IdeElement[] = [], nativeGeometries = new Map<string, NativeGeometry>();
  const slabs: { element: IdeElement; geometry: NativeGeometry }[] = [];
  const geometryCache = new Map<number, NativeGeometry | undefined>();
  const geometryAt = (index: number) => {
    if (!geometryCache.has(index)) geometryCache.set(index, readNativeGeometry(view, candidates[index], encoded));
    return geometryCache.get(index);
  };
  const nextGeometryOffset = (index: number) => {
    for (let i = index + 1; i < candidates.length; i++) { const geometry = geometryAt(i); if (geometry) return geometry.geometryOffset; }
    return bytes.length;
  };
  let floorIndex = 0;
  for (let candidateIndex = 0; candidateIndex < candidates.length; candidateIndex++) {
    const c = candidates[candidateIndex];
    if (c.nameOffset < floors[0].sourceOffset) { coverage.ignoredTemplateRecords++; continue; }
    while (floorIndex < floors.length - 1 && c.nameOffset >= floors[floorIndex + 1].sourceOffset) floorIndex++;
    const floor = floors[floorIndex];
    coverage.candidateRecords++;
    const g = geometryAt(candidateIndex);
    if (!g) {
      if (!c.name) coverage.rejectedCandidates++;
      else { coverage.unsupportedRecords++; increment(coverage.unsupportedTypes, c.name.startsWith("M") ? "Merdiven/özel kayıt" : "Çözümlenmeyen ortak kayıt"); }
      continue;
    }
    nativeGeometries.set(`${floor.id}:${g.nativeId}`, g);
    if (g.primitiveType === 13) { coverage.holeRecords++; continue; }
    const type = KNOWN_TYPES[g.primitiveType];
    if (!type) { coverage.unsupportedRecords++; increment(coverage.unsupportedTypes, `Tür ${g.primitiveType}`); continue; }
    if (g.points.length === 0) { coverage.unsupportedRecords++; increment(coverage.unsupportedTypes, "Döşeme sınır noktaları boş"); continue; }
    if (type === "stair") {
      const recordEnd = nextGeometryOffset(candidateIndex);
      const template = readIdeStairTemplate(bytes, view, c.nameOffset, c.name.length + 1);
      const surface = template && c.bbox && readIdeStairAnalysisSurface(bytes, view, template.endOffset, recordEnd, c.bbox, encoded);
      if (template && surface) {
        const plan = deriveIdeStairPlan(template, g.points[0], surface.mesh);
        elements.push({
          id: `${floor.id}:${g.nativeId}`, nativeId: g.nativeId, name: c.name || `Merdiven ${g.nativeId}`, type, floorId: floor.id, points: g.points,
          sourceOffset: c.nameOffset, primitiveType: g.primitiveType, layerId: g.layerId, nativeZ: g.nativeZ, lateralOffset: g.lateralOffset, rotation: g.rotation,
          mesh: surface.mesh, planPaths: [...surface.planPaths, ...(plan?.paths ?? [])], ...(plan ? { planTexts: plan.texts, planGeometrySource: plan.source } : {}), bottom: surface.bottom, top: surface.top, height: surface.top - surface.bottom, verticalSource: "native-analysis-mesh",
          stairParameters: { variables: template.variables, areas: template.areas.map(area => ({ name: area.name, kind: area.kind, riserCountParameter: area.riserCountParameter, riseParameter: area.riseParameter, treadParameter: area.treadParameter })) },
        });
        coverage.decodedRecords++; increment(coverage.byType, type); continue;
      }
      const afterColor = c.nameOffset + c.name.length + 1 + 4;
      const parametric = !compressed ? readParametricStairMeta(bytes, view, afterColor, recordEnd, encoded, g.rotation) : undefined;
      if (!parametric) { coverage.unsupportedRecords++; increment(coverage.unsupportedTypes, "Merdiven analiz ağı çözümlenemedi"); continue; }
      const footprint: IdePoint[] | undefined = c.bbox
        ? [
            { x: c.bbox[0], y: c.bbox[1] },
            { x: c.bbox[2], y: c.bbox[1] },
            { x: c.bbox[2], y: c.bbox[3] },
            { x: c.bbox[0], y: c.bbox[3] },
          ]
        : undefined;
      const bottom = floor.elevation + g.nativeZ;
      const top = parametric.heightM !== undefined ? bottom + parametric.heightM : floor.elevation + floor.height;
      elements.push({
        id: `${floor.id}:${g.nativeId}`, nativeId: g.nativeId, name: c.name || `Merdiven ${g.nativeId}`, type, floorId: floor.id, points: g.points,
        ...(footprint ? { footprint } : {}),
        sourceOffset: c.nameOffset, primitiveType: g.primitiveType, layerId: g.layerId, nativeZ: g.nativeZ, lateralOffset: g.lateralOffset, rotation: parametric.rotationRad,
        thickness: parametric.thicknessM,
        planOnly: true,
        bottom, top, height: top - bottom,
        verticalSource: "parametric-stair-template",
        ...(template ? { stairParameters: { variables: template.variables, areas: template.areas.map(area => ({ name: area.name, kind: area.kind, riserCountParameter: area.riserCountParameter, riseParameter: area.riseParameter, treadParameter: area.treadParameter })) } } : {}),
      });
      coverage.decodedRecords++; increment(coverage.byType, type); continue;
    }
    let footprint: IdePoint[] | undefined;
    if (type === "column" || type === "slab") footprint = g.points;
    if (type === "beam" || type === "wall" || type === "band") footprint = lineFootprint(g);
    if (footprint && c.bbox && !matchesBounds(footprint, c.bbox)) { coverage.unsupportedRecords++; increment(coverage.unsupportedTypes, "Sınırı uyuşmayan geometri"); continue; }
    const circleSection = type === "column" ? readNativeCircleSection(view, c.nameOffset, c.name, nextGeometryOffset(candidateIndex), g.points) : undefined;
    if (circleSection) footprint = Array.from({ length: 64 }, (_, i) => ({ x: circleSection.center.x + circleSection.radius * Math.cos(i * Math.PI / 32), y: circleSection.center.y + circleSection.radius * Math.sin(i * Math.PI / 32) }));
    const element: IdeElement = {
      id: `${floor.id}:${g.nativeId}`, nativeId: g.nativeId, name: c.name || `Eleman ${g.nativeId}`, type, floorId: floor.id, points: g.points, ...(footprint ? { footprint } : {}),
      sourceOffset: c.nameOffset, primitiveType: g.primitiveType, layerId: g.layerId, nativeZ: g.nativeZ, lateralOffset: g.lateralOffset, rotation: g.rotation,
      ...((type === "beam" || type === "wall" || type === "band") ? { width: g.width } : {}), ...(type === "slab" ? { thickness: g.width } : {}),
      ...((type === "band" || type === "section") ? { planOnly: true } : {}),
      ...(type === "beam" ? (v11Schema ? (readNativeBeamSection(view, c.nameOffset, c.name, nextGeometryOffset(candidateIndex), g.width) ?? readBeamSection(bytes, view, c, g)) : readBeamSection(bytes, view, c, g)) : {}),
      ...(type === "wall" ? { structural: g.primitiveType === 17 } : {}),
      ...(circleSection ? { circleSection } : {}),
    };

    const recordEnd = nextGeometryOffset(candidateIndex);
    if (type === "wallOpening") {
      const afterColor = c.nameOffset + c.name.length + 1 + 4;
      const wallOpening = readWallOpeningDioMeta(bytes, view, afterColor, recordEnd, encoded, g);
      const openingFootprint = lineFootprint(g);
      if (openingFootprint) element.footprint = openingFootprint;
      element.width = g.width;
      element.wallOpening = wallOpening;
      element.bottom = floor.elevation + wallOpening.sillElevationM;
      element.height = wallOpening.heightM;
      element.top = element.bottom + wallOpening.heightM;
      element.verticalSource = "storey-derived";
      elements.push(element); coverage.decodedRecords++; increment(coverage.byType, type); continue;
    }
    const section = type === "beam" ? element.sectionLabel : type === "wall" && element.structural ? readNativeWallPlanSection(bytes, view, c.nameOffset, element.name, recordEnd, g.points, g.width) : undefined;
    const attributes = c.nameOffset + c.name.length + 1;
    const isRaftBySlabKind =
      type === "slab" &&
      attributes + 470 <= Math.min(bytes.length, recordEnd) &&
      view.getUint32(attributes + 466, true) === 43 &&
      view.getUint32(attributes + 246, true) === 2 &&
      view.getUint32(attributes + 250, true) <= 2;
    const foundation =
      type === "slab" &&
      ((attributes + 12 <= bytes.length && (view.getUint32(attributes + 8, true) & 0x00200000) !== 0) || isRaftBySlabKind);
    const slabLoadDecoded = type === "slab" && !compressed ? readSlabPlanLoads(bytes, view, c, v11Schema) : undefined;
    const annotation = slabLoadDecoded?.annotation;
    if (slabLoadDecoded?.slabLoads) element.slabLoads = slabLoadDecoded.slabLoads;
    if (type === "slab" && annotation?.loads) annotation.designAxes = readSlabDesignAxes(bytes, view, c, recordEnd, encoded, v11Schema);
    if (section || annotation) element.planAnnotation = { ...annotation, ...(section ? { section } : {}) };
    if (rawAnalytical) {
      const materialIndex = resolveElementMaterialIndex(bytes, view, attributes, recordEnd, type, element.structural, materials);
      if (materialIndex !== undefined) element.materialIndex = materialIndex;
      const rebarLayout = extractIdeElementRebar(bytes, view, attributes, recordEnd, type, foundation, v11Schema, v11Encoded);
      if (rebarLayout) element.rebarLayout = rebarLayout;
    }
    // These are explicitly derived display ranges. The floor dimensions are
    // native; their zero-offset placement convention is documented by ideCAD.
    // Special offsets are read only for the authenticated member families.
    if (type === "slab") {
      element.foundation = foundation;
      element.top = floor.elevation + g.nativeZ + (element.foundation ? 0 : floor.height);
      element.bottom = element.top - g.width;
      element.verticalSource = "storey-derived";
    } else if (type === "wall" && element.structural === false) {
      const nativeHeight = readNativeWallHeight(view, c.nameOffset, element.name, nextGeometryOffset(candidateIndex));
      if (nativeHeight) {
        element.bottom = floor.elevation + g.nativeZ;
        element.height = nativeHeight.height;
        element.top = element.bottom + nativeHeight.height;
        element.nativeHeightOffset = nativeHeight.sourceOffset;
        element.verticalSource = "native-wall-height";
      } else element.planOnly = true;
    } else if (type === "column" || type === "wall") {
      const nativeTopOffset = readNativeMemberTopOffset(view, c.nameOffset, c.name, nextGeometryOffset(candidateIndex), g.primitiveType, g.points);
      element.bottom = floor.elevation + g.nativeZ;
      element.top = floor.elevation + floor.height + (nativeTopOffset?.value ?? 0);
      element.height = element.top - element.bottom;
      if (nativeTopOffset) element.nativeTopOffset = nativeTopOffset;
      element.verticalSource = nativeTopOffset ? "native-member-offset" : "storey-derived";
    } else if (type === "beam" && element.height !== undefined) {
      element.top = floor.elevation + floor.height + g.nativeZ;
      element.bottom = element.top - element.height;
      element.verticalSource = "storey-derived";
    } else if (type === "beam") {
      element.planOnly = true;
    }
    elements.push(element); coverage.decodedRecords++; increment(coverage.byType, type);
    if (type === "slab") slabs.push({ element, geometry: g });
  }
  for (const { element, geometry } of slabs) {
    const holes: IdePoint[][] = [];
    for (const id of geometry.relations) {
      const hole = nativeGeometries.get(`${element.floorId}:${id}`);
      if (hole?.primitiveType === 13) holes.push(hole.points);
    }
    if (holes.length) element.holes = holes;
  }
  if (!elements.some(e => e.footprint?.length)) throw new Error("IDE dosyasından doğrulanmış taşıyıcı eleman geometrisi okunamadı.");
  const warnings = ["Bu görünüm yerel IDE plan verilerinden üretilmiştir. ideCAD ile tam görsel ve hesap eşdeğerliği doğrulanmış değildir."];
  if (hasIdeEncodedNumbers(buffer)) warnings.push("Deneme sürümünün sayısal kayıtları dosya biçimine uygun çözümlendi. Özgün dosya değiştirilmedi; bu işlem IDE10/IDE11 sürüm dönüşümü değildir.");
  if (coverage.unsupportedRecords) warnings.push(`${coverage.unsupportedRecords} kayıt henüz görüntülenemiyor; kapsam ayrıntılarını inceleyin.`);
  if (compressed) warnings.push("Sıkıştırılmış 11.04 örneklerinde plan verileri okunur. Kesiti doğrulanamayan kirişler yalnız planda gösterilir. Kayıt konumları açılmış gövdeye göredir.");
  const detectedFormat = compressed ? "cde" : getIdeCarrierFormat(source, carrier);
  const namedFormat = filename.match(/\.(ide10|ide11|ide11trial|cde)$/i)?.[1].toLowerCase();
  if (namedFormat && namedFormat !== detectedFormat) {
    warnings.push(`Dosya uzantısı .${namedFormat}, başlıktan okunan biçim .${detectedFormat}. Uzantı değişikliği biçim dönüşümü yapmaz.`);
  }
  return {
    format: detectedFormat,
    filename,
    name: carrier.projectName,
    byteLength: source.length,
    floors,
    elements,
    coverage,
    warnings,
    ...(materials ? { materials } : {}),
    ...(seismicSoil ? { seismicSoil } : {}),
    ...(f9Results ? { f9Results } : {}),
  };
}
