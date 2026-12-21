import { sha256Hex, type Point2D } from "../document-v2";

/**
 * Saf İzomorfik TypeScript ASCII DXF (R12–2018) Okuyucu & `$INSUNITS` Birim Doğrulayıcı
 *
 * - Korunan V1 CAD görüntüleyici motorundan tamamen bağımsızdır; sıfır harici DWG/DXF kütüphanesi kullanır.
 * - `HEADER` (`$INSUNITS`, `$MEASUREMENT`, `$ACADVER`), `TABLES/LAYER` ve `ENTITIES`
 *   (`LINE`, `LWPOLYLINE`, `POLYLINE/VERTEX`, `CIRCLE`, `ARC`, `TEXT`, `MTEXT`, `INSERT`)
 *   kayıtlarını SI metreye dönüştürerek deterministik `DwgEntityProvenance` ile çıkarır.
 */

export type DxfUnitName = "mm" | "cm" | "m" | "in" | "ft";

export type DxfEntityKind =
  | "LINE"
  | "LWPOLYLINE"
  | "POLYLINE"
  | "CIRCLE"
  | "ARC"
  | "TEXT"
  | "MTEXT"
  | "INSERT";

export interface DwgEntityProvenance {
  readonly handle: string;
  readonly layer: string;
  readonly sourceSha256: string;
  readonly kind: DxfEntityKind;
  readonly entityIndex: number;
}

export interface DxfLayerInfo {
  readonly name: string;
  readonly colorNumber: number;
  readonly isOff: boolean;
  readonly isFrozen: boolean;
}

export interface DxfLineEntity {
  readonly kind: "LINE";
  readonly layer: string;
  readonly start: Point2D;
  readonly end: Point2D;
  readonly provenance: DwgEntityProvenance;
}

export interface DxfPolylineEntity {
  readonly kind: "LWPOLYLINE" | "POLYLINE";
  readonly layer: string;
  readonly vertices: readonly Point2D[];
  readonly closed: boolean;
  readonly bulges: readonly number[];
  readonly provenance: DwgEntityProvenance;
}

export interface DxfCircleEntity {
  readonly kind: "CIRCLE";
  readonly layer: string;
  readonly center: Point2D;
  readonly radius: number;
  readonly provenance: DwgEntityProvenance;
}

export interface DxfArcEntity {
  readonly kind: "ARC";
  readonly layer: string;
  readonly center: Point2D;
  readonly radius: number;
  readonly startAngleDeg: number;
  readonly endAngleDeg: number;
  readonly provenance: DwgEntityProvenance;
}

export interface DxfTextEntity {
  readonly kind: "TEXT" | "MTEXT";
  readonly layer: string;
  readonly text: string;
  readonly position: Point2D;
  readonly height: number;
  readonly rotationDeg: number;
  readonly provenance: DwgEntityProvenance;
}

export interface DxfInsertEntity {
  readonly kind: "INSERT";
  readonly layer: string;
  readonly blockName: string;
  readonly position: Point2D;
  readonly scaleX: number;
  readonly scaleY: number;
  readonly rotationDeg: number;
  readonly provenance: DwgEntityProvenance;
}

export type DxfEntity =
  | DxfLineEntity
  | DxfPolylineEntity
  | DxfCircleEntity
  | DxfArcEntity
  | DxfTextEntity
  | DxfInsertEntity;

export interface DxfUnitResolution {
  readonly headerInsunits: number | null;
  readonly headerMeasurement: number | null;
  readonly resolvedUnit: DxfUnitName;
  readonly scaleToMeter: number;
  readonly source: "header_insunits" | "override" | "heuristic_inference";
  readonly suggestedUnit: DxfUnitName | null;
  readonly unitWarning: string | null;
}

export interface DxfHeaderInfo {
  readonly insunits: number | null;
  readonly measurement: number | null;
  readonly acadVer: string | null;
}

export interface ParseDxfOptions {
  /** Kullanıcı yazılı ölçü doğrulaması yaptıysa kesin birim zorlaması. */
  readonly overrideUnit?: DxfUnitName;
  /** Sezgisel kestirim kararsız kaldığında kullanılacak yedek birim. */
  readonly defaultFallbackUnit?: DxfUnitName;
}

export interface ParsedDxfDocument {
  readonly sourceSha256: string;
  readonly header: DxfHeaderInfo;
  readonly unitResolution: DxfUnitResolution;
  readonly layers: readonly DxfLayerInfo[];
  readonly entities: readonly DxfEntity[];
  readonly warnings: readonly string[];
}

export const DXF_UNIT_SCALE_TO_METER: Readonly<Record<DxfUnitName, number>> = {
  mm: 0.001,
  cm: 0.01,
  m: 1.0,
  in: 0.0254,
  ft: 0.3048,
};

export const DXF_INSUNITS_MAP: Readonly<Record<number, DxfUnitName>> = {
  1: "in",
  2: "ft",
  4: "mm",
  5: "cm",
  6: "m",
};

interface DxfPair {
  readonly code: number;
  readonly value: string;
}

interface RawEntityDraft {
  readonly kind: DxfEntityKind;
  readonly handle: string | null;
  readonly layer: string;
  readonly x1?: number;
  readonly y1?: number;
  readonly x2?: number;
  readonly y2?: number;
  readonly radius?: number;
  readonly startAngleDeg?: number;
  readonly endAngleDeg?: number;
  readonly vertices?: Array<{ x: number; y: number; bulge: number }>;
  readonly closed?: boolean;
  readonly text?: string;
  readonly height?: number;
  readonly rotationDeg?: number;
  readonly blockName?: string;
  readonly scaleX?: number;
  readonly scaleY?: number;
}

function normalizeZero(value: number): number {
  return Object.is(value, -0) ? 0 : value;
}

function round6(value: number): number {
  return normalizeZero(Number(value.toFixed(6)));
}

function parseFiniteFloat(raw: string, fallback = 0): number {
  const parsed = Number.parseFloat(raw.trim());
  return Number.isFinite(parsed) ? parsed : fallback;
}

function parseFiniteInt(raw: string, fallback = 0): number {
  const parsed = Number.parseInt(raw.trim(), 10);
  return Number.isFinite(parsed) ? parsed : fallback;
}

/** AutoCAD MTEXT biçimleme kodlarını (`\P`, `{\fArial;...}`, `\H...;`) temizleyip düz metne çevirir. */
export function cleanDxfMtext(raw: string): string {
  return raw
    .replace(/\\P/g, "\n")
    .replace(/\\~/g, " ")
    .replace(/\\[A-Za-z][^;]*;/g, "")
    .replace(/[{}]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function tokenizeDxfPairs(dxfText: string): DxfPair[] {
  const normalized = dxfText.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  const lines = normalized.split("\n");
  const pairs: DxfPair[] = [];

  let i = 0;
  while (i + 1 < lines.length) {
    const codeLine = lines[i]!.trim();
    if (codeLine.length === 0) {
      i += 1;
      continue;
    }
    const code = Number.parseInt(codeLine, 10);
    if (!Number.isFinite(code)) {
      i += 1;
      continue;
    }
    const value = lines[i + 1]!.trimEnd();
    pairs.push({ code, value });
    i += 2;
  }

  return pairs;
}

function computeMedian(values: readonly number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 1) {
    return sorted[mid]!;
  }
  return (sorted[mid - 1]! + sorted[mid]!) / 2;
}

function computeRawExtentsAndSmallEdges(rawEntities: readonly RawEntityDraft[]): {
  width: number;
  height: number;
  smallEdgeMedian: number | null;
} {
  let minX = Number.POSITIVE_INFINITY;
  let maxX = Number.NEGATIVE_INFINITY;
  let minY = Number.POSITIVE_INFINITY;
  let maxY = Number.NEGATIVE_INFINITY;
  const smallEdges: number[] = [];

  const trackPoint = (x: number, y: number): void => {
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  };

  for (const ent of rawEntities) {
    if (ent.kind === "LINE") {
      trackPoint(ent.x1 ?? 0, ent.y1 ?? 0);
      trackPoint(ent.x2 ?? 0, ent.y2 ?? 0);
    } else if (ent.kind === "LWPOLYLINE" || ent.kind === "POLYLINE") {
      const verts = ent.vertices ?? [];
      for (const v of verts) {
        trackPoint(v.x, v.y);
      }
      if (ent.closed && verts.length >= 3 && verts.length <= 12) {
        let polyMinX = Number.POSITIVE_INFINITY;
        let polyMaxX = Number.NEGATIVE_INFINITY;
        let polyMinY = Number.POSITIVE_INFINITY;
        let polyMaxY = Number.NEGATIVE_INFINITY;
        for (const v of verts) {
          if (v.x < polyMinX) polyMinX = v.x;
          if (v.x > polyMaxX) polyMaxX = v.x;
          if (v.y < polyMinY) polyMinY = v.y;
          if (v.y > polyMaxY) polyMaxY = v.y;
        }
        const shortSide = Math.min(polyMaxX - polyMinX, polyMaxY - polyMinY);
        if (shortSide > 1e-6) {
          smallEdges.push(shortSide);
        }
      }
    } else if (ent.kind === "CIRCLE" || ent.kind === "ARC") {
      const cx = ent.x1 ?? 0;
      const cy = ent.y1 ?? 0;
      const r = Math.abs(ent.radius ?? 0);
      trackPoint(cx - r, cy - r);
      trackPoint(cx + r, cy + r);
      if (ent.kind === "CIRCLE" && r > 1e-6) {
        smallEdges.push(r * 2);
      }
    } else if (ent.kind === "TEXT" || ent.kind === "MTEXT" || ent.kind === "INSERT") {
      trackPoint(ent.x1 ?? 0, ent.y1 ?? 0);
    }
  }

  const width = Number.isFinite(minX) && Number.isFinite(maxX) ? maxX - minX : 0;
  const height = Number.isFinite(minY) && Number.isFinite(maxY) ? maxY - minY : 0;

  return {
    width,
    height,
    smallEdgeMedian: computeMedian(smallEdges),
  };
}

/**
 * DXF `$INSUNITS` ve ham geometri boyutları üzerinden SI metre ölçeğini çözer.
 * - `overrideUnit` verilmişse kesin dönüşüm uygulanır.
 * - `$INSUNITS` açık (`1, 2, 4, 5, 6`) ise kesin katsayı uygulanır.
 * - `$INSUNITS === 0` (birimsiz) veya eksikse sessiz geçilmez: gerçekçi bina açıklık ve
 *   kolon boyut sezgisiyle (`mm`/`cm`/`m`) öneri + açık `unitWarning` döndürülür.
 */
export function resolveDxfUnitScale(
  insunits: number | null,
  measurement: number | null,
  rawExtents: { readonly width: number; readonly height: number; readonly smallEdgeMedian: number | null },
  overrideUnit?: DxfUnitName,
  defaultFallbackUnit: DxfUnitName = "m",
): DxfUnitResolution {
  if (overrideUnit) {
    return {
      headerInsunits: insunits,
      headerMeasurement: measurement,
      resolvedUnit: overrideUnit,
      scaleToMeter: DXF_UNIT_SCALE_TO_METER[overrideUnit],
      source: "override",
      suggestedUnit: overrideUnit,
      unitWarning: null,
    };
  }

  if (insunits !== null && insunits in DXF_INSUNITS_MAP) {
    const unit = DXF_INSUNITS_MAP[insunits]!;
    return {
      headerInsunits: insunits,
      headerMeasurement: measurement,
      resolvedUnit: unit,
      scaleToMeter: DXF_UNIT_SCALE_TO_METER[unit],
      source: "header_insunits",
      suggestedUnit: null,
      unitWarning: null,
    };
  }

  // $INSUNITS=0 veya tanımsız/eksik: bina planı (tipik 5..120 m) ve kolon kesiti (0.25..1.20 m) sezgisi
  const maxSpan = Math.max(rawExtents.width, rawExtents.height);
  const edge = rawExtents.smallEdgeMedian;

  let suggested: DxfUnitName;
  if (maxSpan > 2500 || (edge !== null && edge >= 150)) {
    suggested = "mm";
  } else if (maxSpan > 150 || (edge !== null && edge >= 15)) {
    suggested = "cm";
  } else if (maxSpan > 0) {
    suggested = "m";
  } else {
    suggested = defaultFallbackUnit;
  }

  const headerTag = insunits === 0 ? "$INSUNITS=0 (birimsiz)" : "$INSUNITS eksik veya bilinmeyen";
  const unitWarning =
    `DXF başlığı ${headerTag} bildiriyor; bina zarfı (${maxSpan.toFixed(1)}) ve küçük kesit ` +
    `medyanı (${edge !== null ? edge.toFixed(1) : "yok"}) sezgisiyle '${suggested}' ` +
    `(×${DXF_UNIT_SCALE_TO_METER[suggested]}) ölçeği önerildi. Kesin SI metre ölçeği için yazılı ölçü ` +
    `doğrulaması veya overrideUnit ile onaylayın.`;

  return {
    headerInsunits: insunits,
    headerMeasurement: measurement,
    resolvedUnit: suggested,
    scaleToMeter: DXF_UNIT_SCALE_TO_METER[suggested],
    source: "heuristic_inference",
    suggestedUnit: suggested,
    unitWarning,
  };
}

function finalizeEntityDrafts(
  rawEntities: readonly RawEntityDraft[],
  scaleToMeter: number,
  sourceSha256: string,
): DxfEntity[] {
  const result: DxfEntity[] = [];
  const sc = (val: number): number => round6(val * scaleToMeter);

  for (let idx = 0; idx < rawEntities.length; idx++) {
    const raw = rawEntities[idx]!;
    const handle = raw.handle && raw.handle.trim().length > 0 ? raw.handle.trim() : `AUTO-${raw.kind}-${idx}`;
    const provenance: DwgEntityProvenance = {
      handle,
      layer: raw.layer,
      sourceSha256,
      kind: raw.kind,
      entityIndex: idx,
    };

    switch (raw.kind) {
      case "LINE": {
        result.push({
          kind: "LINE",
          layer: raw.layer,
          start: { x: sc(raw.x1 ?? 0), y: sc(raw.y1 ?? 0) },
          end: { x: sc(raw.x2 ?? 0), y: sc(raw.y2 ?? 0) },
          provenance,
        });
        break;
      }
      case "LWPOLYLINE":
      case "POLYLINE": {
        const rawVerts = raw.vertices ?? [];
        let closed = Boolean(raw.closed);
        const verts: Point2D[] = rawVerts.map((v) => ({ x: sc(v.x), y: sc(v.y) }));
        const bulges: number[] = rawVerts.map((v) => normalizeZero(v.bulge));
        if (verts.length >= 3) {
          const first = verts[0]!;
          const last = verts[verts.length - 1]!;
          if (Math.hypot(last.x - first.x, last.y - first.y) <= 1e-5) {
            closed = true;
            verts.pop();
            bulges.pop();
          }
        }
        if (verts.length >= 2) {
          result.push({
            kind: raw.kind,
            layer: raw.layer,
            vertices: verts,
            closed,
            bulges,
            provenance,
          });
        }
        break;
      }
      case "CIRCLE": {
        const radius = Math.abs(sc(raw.radius ?? 0));
        if (radius > 1e-6) {
          result.push({
            kind: "CIRCLE",
            layer: raw.layer,
            center: { x: sc(raw.x1 ?? 0), y: sc(raw.y1 ?? 0) },
            radius,
            provenance,
          });
        }
        break;
      }
      case "ARC": {
        const radius = Math.abs(sc(raw.radius ?? 0));
        if (radius > 1e-6) {
          result.push({
            kind: "ARC",
            layer: raw.layer,
            center: { x: sc(raw.x1 ?? 0), y: sc(raw.y1 ?? 0) },
            radius,
            startAngleDeg: normalizeZero(raw.startAngleDeg ?? 0),
            endAngleDeg: normalizeZero(raw.endAngleDeg ?? 360),
            provenance,
          });
        }
        break;
      }
      case "TEXT":
      case "MTEXT": {
        const rawText = raw.text ?? "";
        const cleaned = raw.kind === "MTEXT" ? cleanDxfMtext(rawText) : rawText.trim();
        result.push({
          kind: raw.kind,
          layer: raw.layer,
          text: cleaned,
          position: { x: sc(raw.x1 ?? 0), y: sc(raw.y1 ?? 0) },
          height: Math.abs(sc(raw.height ?? 0.25)),
          rotationDeg: normalizeZero(raw.rotationDeg ?? 0),
          provenance,
        });
        break;
      }
      case "INSERT": {
        result.push({
          kind: "INSERT",
          layer: raw.layer,
          blockName: (raw.blockName ?? "").trim(),
          position: { x: sc(raw.x1 ?? 0), y: sc(raw.y1 ?? 0) },
          scaleX: normalizeZero(raw.scaleX ?? 1),
          scaleY: normalizeZero(raw.scaleY ?? 1),
          rotationDeg: normalizeZero(raw.rotationDeg ?? 0),
          provenance,
        });
        break;
      }
    }
  }

  return result;
}

/**
 * Saf TypeScript ASCII DXF (R12–2018) ayrıştırıcısı.
 * Tüm geometrik varlıkları SI metreye çevirir ve her birine deterministik `DwgEntityProvenance` ekler.
 */
export function parseDxfLite(dxfText: string, options: ParseDxfOptions = {}): ParsedDxfDocument {
  if (typeof dxfText !== "string" || dxfText.trim().length === 0) {
    throw new Error("DXF metni boş olamaz.");
  }

  const normalizedSource = dxfText.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  const sourceSha256 = sha256Hex(normalizedSource);
  const pairs = tokenizeDxfPairs(normalizedSource);

  let insunits: number | null = null;
  let measurement: number | null = null;
  let acadVer: string | null = null;
  const layers: DxfLayerInfo[] = [];
  const rawEntities: RawEntityDraft[] = [];
  const warnings: string[] = [];

  type SectionName = "NONE" | "HEADER" | "TABLES" | "BLOCKS" | "ENTITIES" | "OTHER";
  let section: SectionName = "NONE";
  let currentHeaderVar: string | null = null;

  // TABLES -> LAYER durumu
  let inLayerTable = false;
  let currentLayerDraft: { name: string; colorNumber: number; flags: number } | null = null;

  const flushLayerDraft = (): void => {
    if (!currentLayerDraft) return;
    if (currentLayerDraft.name.trim().length > 0) {
      layers.push({
        name: currentLayerDraft.name.trim(),
        colorNumber: Math.abs(currentLayerDraft.colorNumber),
        isOff: currentLayerDraft.colorNumber < 0,
        isFrozen: (currentLayerDraft.flags & 1) !== 0,
      });
    }
    currentLayerDraft = null;
  };

  interface MutableEntityDraft {
    kind: DxfEntityKind;
    handle: string | null;
    layer: string;
    x1?: number;
    y1?: number;
    x2?: number;
    y2?: number;
    radius?: number;
    startAngleDeg?: number;
    endAngleDeg?: number;
    vertices: Array<{ x: number; y: number; bulge: number }>;
    pendingVertexX: number | null;
    closed: boolean;
    textParts: string[];
    height?: number;
    rotationDeg?: number;
    blockName?: string;
    scaleX?: number;
    scaleY?: number;
  }

  // ENTITIES durumu
  let currentEntity: MutableEntityDraft | null = null;
  let activePolyline: MutableEntityDraft | null = null;
  let readingVertex = false;
  let vertexX = 0;
  let vertexY = 0;
  let vertexBulge = 0;

  const flushCurrentEntity = (): void => {
    if (!currentEntity) return;
    rawEntities.push({
      kind: currentEntity.kind,
      handle: currentEntity.handle,
      layer: currentEntity.layer,
      ...(currentEntity.x1 !== undefined ? { x1: currentEntity.x1 } : {}),
      ...(currentEntity.y1 !== undefined ? { y1: currentEntity.y1 } : {}),
      ...(currentEntity.x2 !== undefined ? { x2: currentEntity.x2 } : {}),
      ...(currentEntity.y2 !== undefined ? { y2: currentEntity.y2 } : {}),
      ...(currentEntity.radius !== undefined ? { radius: currentEntity.radius } : {}),
      ...(currentEntity.startAngleDeg !== undefined ? { startAngleDeg: currentEntity.startAngleDeg } : {}),
      ...(currentEntity.endAngleDeg !== undefined ? { endAngleDeg: currentEntity.endAngleDeg } : {}),
      ...(currentEntity.vertices.length > 0 ? { vertices: currentEntity.vertices } : {}),
      closed: currentEntity.closed,
      ...(currentEntity.textParts.length > 0 ? { text: currentEntity.textParts.join("") } : {}),
      ...(currentEntity.height !== undefined ? { height: currentEntity.height } : {}),
      ...(currentEntity.rotationDeg !== undefined ? { rotationDeg: currentEntity.rotationDeg } : {}),
      ...(currentEntity.blockName !== undefined ? { blockName: currentEntity.blockName } : {}),
      ...(currentEntity.scaleX !== undefined ? { scaleX: currentEntity.scaleX } : {}),
      ...(currentEntity.scaleY !== undefined ? { scaleY: currentEntity.scaleY } : {}),
    });
    currentEntity = null;
  };

  const flushActiveVertex = (): void => {
    if (!readingVertex || !activePolyline) return;
    activePolyline.vertices.push({ x: vertexX, y: vertexY, bulge: vertexBulge });
    readingVertex = false;
    vertexX = 0;
    vertexY = 0;
    vertexBulge = 0;
  };

  const flushActivePolyline = (): void => {
    flushActiveVertex();
    if (!activePolyline) return;
    currentEntity = activePolyline;
    activePolyline = null;
    flushCurrentEntity();
  };

  const SUPPORTED_KINDS = new Set<string>([
    "LINE",
    "LWPOLYLINE",
    "POLYLINE",
    "CIRCLE",
    "ARC",
    "TEXT",
    "MTEXT",
    "INSERT",
  ]);

  let i = 0;
  while (i < pairs.length) {
    const pair = pairs[i]!;
    const { code, value } = pair;
    const upperVal = value.trim().toUpperCase();

    // Bölüm başlangıç / bitiş
    if (code === 0 && upperVal === "SECTION") {
      flushLayerDraft();
      flushCurrentEntity();
      flushActivePolyline();
      const next = pairs[i + 1];
      if (next && next.code === 2) {
        const secName = next.value.trim().toUpperCase();
        if (secName === "HEADER") section = "HEADER";
        else if (secName === "TABLES") section = "TABLES";
        else if (secName === "BLOCKS") section = "BLOCKS";
        else if (secName === "ENTITIES") section = "ENTITIES";
        else section = "OTHER";
        i += 2;
        continue;
      }
      section = "OTHER";
      i += 1;
      continue;
    }

    if (code === 0 && (upperVal === "ENDSEC" || upperVal === "EOF")) {
      flushLayerDraft();
      flushCurrentEntity();
      flushActivePolyline();
      inLayerTable = false;
      currentHeaderVar = null;
      section = "NONE";
      if (upperVal === "EOF") break;
      i += 1;
      continue;
    }

    // 1. HEADER
    if (section === "HEADER") {
      if (code === 9) {
        currentHeaderVar = upperVal;
      } else if (currentHeaderVar === "$INSUNITS" && code === 70) {
        insunits = parseFiniteInt(value, 0);
      } else if (currentHeaderVar === "$MEASUREMENT" && code === 70) {
        measurement = parseFiniteInt(value, 1);
      } else if (currentHeaderVar === "$ACADVER" && code === 1) {
        acadVer = value.trim();
      }
      i += 1;
      continue;
    }

    // 2. TABLES -> LAYER
    if (section === "TABLES") {
      if (code === 0 && upperVal === "TABLE") {
        flushLayerDraft();
        const next = pairs[i + 1];
        inLayerTable = Boolean(next && next.code === 2 && next.value.trim().toUpperCase() === "LAYER");
        i += next && next.code === 2 ? 2 : 1;
        continue;
      }
      if (code === 0 && upperVal === "ENDTAB") {
        flushLayerDraft();
        inLayerTable = false;
        i += 1;
        continue;
      }
      if (inLayerTable) {
        if (code === 0 && upperVal === "LAYER") {
          flushLayerDraft();
          currentLayerDraft = { name: "", colorNumber: 7, flags: 0 };
        } else if (currentLayerDraft) {
          if (code === 2) currentLayerDraft.name = value.trim();
          else if (code === 62) currentLayerDraft.colorNumber = parseFiniteInt(value, 7);
          else if (code === 70) currentLayerDraft.flags = parseFiniteInt(value, 0);
        }
      }
      i += 1;
      continue;
    }

    // 3. ENTITIES
    if (section === "ENTITIES") {
      if (code === 0) {
        if (upperVal === "VERTEX" && activePolyline) {
          flushActiveVertex();
          readingVertex = true;
          i += 1;
          continue;
        }
        if (upperVal === "SEQEND" && activePolyline) {
          flushActivePolyline();
          i += 1;
          continue;
        }

        flushCurrentEntity();
        flushActivePolyline();

        if (SUPPORTED_KINDS.has(upperVal)) {
          const kind = upperVal as DxfEntityKind;
          const draft = {
            kind,
            handle: null,
            layer: "0",
            vertices: [] as Array<{ x: number; y: number; bulge: number }>,
            pendingVertexX: null as number | null,
            closed: false,
            textParts: [] as string[],
          };
          if (kind === "POLYLINE") {
            activePolyline = draft;
          } else {
            currentEntity = draft;
          }
        }
        i += 1;
        continue;
      }

      // Aktif R12 POLYLINE içindeki VERTEX
      if (activePolyline && readingVertex) {
        if (code === 10) vertexX = parseFiniteFloat(value, 0);
        else if (code === 20) vertexY = parseFiniteFloat(value, 0);
        else if (code === 42) vertexBulge = parseFiniteFloat(value, 0);
        i += 1;
        continue;
      }

      // Aktif R12 POLYLINE başlık özellikleri
      if (activePolyline && !readingVertex) {
        if (code === 5) activePolyline.handle = value.trim();
        else if (code === 8) activePolyline.layer = value.trim() || "0";
        else if (code === 70) activePolyline.closed = (parseFiniteInt(value, 0) & 1) !== 0;
        i += 1;
        continue;
      }

      // Standart varlık alanları
      if (currentEntity) {
        if (code === 5) {
          currentEntity.handle = value.trim();
        } else if (code === 8) {
          currentEntity.layer = value.trim() || "0";
        } else if (currentEntity.kind === "LWPOLYLINE") {
          if (code === 70) {
            currentEntity.closed = (parseFiniteInt(value, 0) & 1) !== 0;
          } else if (code === 10) {
            currentEntity.pendingVertexX = parseFiniteFloat(value, 0);
          } else if (code === 20) {
            const x = currentEntity.pendingVertexX ?? 0;
            const y = parseFiniteFloat(value, 0);
            currentEntity.vertices.push({ x, y, bulge: 0 });
            currentEntity.pendingVertexX = null;
          } else if (code === 42 && currentEntity.vertices.length > 0) {
            currentEntity.vertices[currentEntity.vertices.length - 1]!.bulge = parseFiniteFloat(value, 0);
          }
        } else if (currentEntity.kind === "LINE") {
          if (code === 10) currentEntity.x1 = parseFiniteFloat(value, 0);
          else if (code === 20) currentEntity.y1 = parseFiniteFloat(value, 0);
          else if (code === 11) currentEntity.x2 = parseFiniteFloat(value, 0);
          else if (code === 21) currentEntity.y2 = parseFiniteFloat(value, 0);
        } else if (currentEntity.kind === "CIRCLE") {
          if (code === 10) currentEntity.x1 = parseFiniteFloat(value, 0);
          else if (code === 20) currentEntity.y1 = parseFiniteFloat(value, 0);
          else if (code === 40) currentEntity.radius = parseFiniteFloat(value, 0);
        } else if (currentEntity.kind === "ARC") {
          if (code === 10) currentEntity.x1 = parseFiniteFloat(value, 0);
          else if (code === 20) currentEntity.y1 = parseFiniteFloat(value, 0);
          else if (code === 40) currentEntity.radius = parseFiniteFloat(value, 0);
          else if (code === 50) currentEntity.startAngleDeg = parseFiniteFloat(value, 0);
          else if (code === 51) currentEntity.endAngleDeg = parseFiniteFloat(value, 360);
        } else if (currentEntity.kind === "TEXT" || currentEntity.kind === "MTEXT") {
          if (code === 10) currentEntity.x1 = parseFiniteFloat(value, 0);
          else if (code === 20) currentEntity.y1 = parseFiniteFloat(value, 0);
          else if (code === 40) currentEntity.height = parseFiniteFloat(value, 0.25);
          else if (code === 50) currentEntity.rotationDeg = parseFiniteFloat(value, 0);
          else if (code === 3 || code === 1) currentEntity.textParts.push(value);
        } else if (currentEntity.kind === "INSERT") {
          if (code === 2) currentEntity.blockName = value.trim();
          else if (code === 10) currentEntity.x1 = parseFiniteFloat(value, 0);
          else if (code === 20) currentEntity.y1 = parseFiniteFloat(value, 0);
          else if (code === 41) currentEntity.scaleX = parseFiniteFloat(value, 1);
          else if (code === 42) currentEntity.scaleY = parseFiniteFloat(value, 1);
          else if (code === 50) currentEntity.rotationDeg = parseFiniteFloat(value, 0);
        }
      }
    }

    i += 1;
  }

  flushLayerDraft();
  flushCurrentEntity();
  flushActivePolyline();

  const rawExtents = computeRawExtentsAndSmallEdges(rawEntities);
  const unitResolution = resolveDxfUnitScale(
    insunits,
    measurement,
    rawExtents,
    options.overrideUnit,
    options.defaultFallbackUnit ?? "m",
  );
  if (unitResolution.unitWarning) {
    warnings.push(unitResolution.unitWarning);
  }

  const entities = finalizeEntityDrafts(rawEntities, unitResolution.scaleToMeter, sourceSha256);

  return {
    sourceSha256,
    header: {
      insunits,
      measurement,
      acadVer,
    },
    unitResolution,
    layers,
    entities,
    warnings,
  };
}
