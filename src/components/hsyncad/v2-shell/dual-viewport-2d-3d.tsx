"use client";

import React, { useCallback, useMemo, useRef, useState } from "react";
import type {
  BeamEntityV2,
  ColumnEntityV2,
  HsyncadDocumentV2,
  Point2D,
  ShearWallEntityV2,
} from "../../../lib/hsyncad/document-v2";
import {
  getAdr055StatusColor,
  project3DPoint,
  type Adr055DisplayMode,
  type ElementDeficiencyInfo,
  type ElementDeficiencyStatus,
  type Point3DInput,
  type ThemeModeV2,
  type ViewportModeV2,
} from "./hsyncad-v2-store";
import styles from "./hsyncad-v2-shell.module.css";

export interface DualViewport2D3DProps {
  document: HsyncadDocumentV2;
  activeFloorId: string;
  selectedEntityIds: readonly string[];
  hoveredEntityId: string | null;
  viewportMode: ViewportModeV2;
  adr055DisplayMode: Adr055DisplayMode;
  theme: ThemeModeV2;
  camera2D: { readonly centerX: number; readonly centerY: number; readonly zoom: number };
  camera3D: {
    readonly azimuthDeg: number;
    readonly elevationDeg: number;
    readonly distanceM: number;
    readonly showDeficiencies: boolean;
  };
  deficienciesByEntityId?: Readonly<Record<string, ElementDeficiencyInfo>>;
  onSetViewportMode: (mode: ViewportModeV2) => void;
  onSetAdr055Mode: (mode: Adr055DisplayMode) => void;
  onSelectEntity: (entityId: string, additive: boolean) => void;
  onClearSelection: () => void;
  onHoverEntity: (entityId: string | null) => void;
  onDoubleClickEntity: (entityId: string) => void;
  onUpdateCamera2D: (patch: { centerX?: number; centerY?: number; zoom?: number }) => void;
  onUpdateCamera3D: (patch: { azimuthDeg?: number; elevationDeg?: number; distanceM?: number }) => void;
  onPointerWorldMove: (worldXM: number, worldYM: number) => void;
}

const SVG_2D_W = 680;
const SVG_2D_H = 520;
const SVG_3D_W = 680;
const SVG_3D_H = 520;
const BASE_PX_PER_M = 46;

interface Bounds2D {
  readonly minX: number;
  readonly maxX: number;
  readonly minY: number;
  readonly maxY: number;
}

function computeModelBounds(doc: HsyncadDocumentV2): Bounds2D {
  let minX = Number.POSITIVE_INFINITY;
  let maxX = Number.NEGATIVE_INFINITY;
  let minY = Number.POSITIVE_INFINITY;
  let maxY = Number.NEGATIVE_INFINITY;

  const include = (p: Point2D): void => {
    if (!Number.isFinite(p.x) || !Number.isFinite(p.y)) return;
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.y > maxY) maxY = p.y;
  };

  const g = doc.graph;
  for (const a of g.axes) {
    include(a.start);
    include(a.end);
  }
  for (const c of g.columns) include(c.position);
  for (const b of g.beams) {
    include(b.start);
    include(b.end);
  }
  for (const bb of g.bandBeams) {
    include(bb.start);
    include(bb.end);
  }
  for (const w of g.shearWalls) {
    include(w.start);
    include(w.end);
  }
  for (const s of g.slabs) {
    for (const p of s.contour) include(p);
  }
  for (const f of g.foundations) {
    if (f.foundationKind === "raft") {
      for (const p of f.contour) include(p);
    } else if (f.foundationKind === "isolated") {
      include(f.position);
    } else {
      include(f.start);
      include(f.end);
    }
  }
  for (const st of g.stairs) include(st.origin);

  if (!Number.isFinite(minX)) {
    return { minX: -2, maxX: 8, minY: -2, maxY: 8 };
  }
  return {
    minX: minX - 1.5,
    maxX: maxX + 1.5,
    minY: minY - 1.5,
    maxY: maxY + 1.5,
  };
}

function computeLinearCorners(
  start: Point2D,
  end: Point2D,
  widthM: number,
  eccentricityM: number,
): readonly Point2D[] {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  const half = widthM / 2;
  const c1x = start.x + nx * eccentricityM;
  const c1y = start.y + ny * eccentricityM;
  const c2x = end.x + nx * eccentricityM;
  const c2y = end.y + ny * eccentricityM;
  return [
    { x: c1x + nx * half, y: c1y + ny * half },
    { x: c2x + nx * half, y: c2y + ny * half },
    { x: c2x - nx * half, y: c2y - ny * half },
    { x: c1x - nx * half, y: c1y - ny * half },
  ];
}

function resolveDeficiencyStatus(
  entityId: string,
  deficiencies?: Readonly<Record<string, ElementDeficiencyInfo>>,
): ElementDeficiencyStatus {
  return deficiencies?.[entityId]?.status ?? "sufficient";
}

function formatPointsAttr(points: ReadonlyArray<{ readonly sx: number; readonly sy: number }>): string {
  return points.map((p) => `${p.sx.toFixed(1)},${p.sy.toFixed(1)}`).join(" ");
}

export function DualViewport2D3D({
  document,
  activeFloorId,
  selectedEntityIds,
  hoveredEntityId,
  viewportMode,
  adr055DisplayMode,
  theme,
  camera2D,
  camera3D,
  deficienciesByEntityId,
  onSetViewportMode,
  onSetAdr055Mode,
  onSelectEntity,
  onClearSelection,
  onHoverEntity,
  onDoubleClickEntity,
  onUpdateCamera2D,
  onUpdateCamera3D,
  onPointerWorldMove,
}: DualViewport2D3DProps): React.ReactElement {
  const [panDrag2D, setPanDrag2D] = useState<{
    readonly startX: number;
    readonly startY: number;
    readonly origCenterX: number;
    readonly origCenterY: number;
  } | null>(null);
  const [orbitDrag3D, setOrbitDrag3D] = useState<{
    readonly startX: number;
    readonly startY: number;
    readonly origAz: number;
    readonly origEl: number;
  } | null>(null);
  const svg2DRef = useRef<SVGSVGElement | null>(null);

  const selectedSet = useMemo(() => new Set(selectedEntityIds), [selectedEntityIds]);
  const bounds = useMemo(() => computeModelBounds(document), [document]);
  const modelCenterX = (bounds.minX + bounds.maxX) / 2;
  const modelCenterY = (bounds.minY + bounds.maxY) / 2;

  const activeFloor = useMemo(
    () => document.graph.floors.find((f) => f.id === activeFloorId) ?? document.graph.floors[0],
    [document.graph.floors, activeFloorId],
  );
  const floorById = useMemo(
    () => new Map(document.graph.floors.map((f) => [f.id, f])),
    [document.graph.floors],
  );

  // 2B dünya <-> ekran dönüşümü (Y yukarı pozitif CAD ekseni)
  const pxPerM = BASE_PX_PER_M * Math.max(0.25, Math.min(8, camera2D.zoom));
  const worldToScreen2D = useCallback(
    (p: Point2D): { sx: number; sy: number } => ({
      sx: SVG_2D_W / 2 + (p.x - (modelCenterX + camera2D.centerX)) * pxPerM,
      sy: SVG_2D_H / 2 - (p.y - (modelCenterY + camera2D.centerY)) * pxPerM,
    }),
    [modelCenterX, modelCenterY, camera2D.centerX, camera2D.centerY, pxPerM],
  );

  const screenToWorld2D = useCallback(
    (clientX: number, clientY: number): Point2D => {
      const svg = svg2DRef.current;
      if (!svg) return { x: 0, y: 0 };
      const rect = svg.getBoundingClientRect();
      const sx = ((clientX - rect.left) / Math.max(1, rect.width)) * SVG_2D_W;
      const sy = ((clientY - rect.top) / Math.max(1, rect.height)) * SVG_2D_H;
      return {
        x: modelCenterX + camera2D.centerX + (sx - SVG_2D_W / 2) / pxPerM,
        y: modelCenterY + camera2D.centerY - (sy - SVG_2D_H / 2) / pxPerM,
      };
    },
    [modelCenterX, modelCenterY, camera2D.centerX, camera2D.centerY, pxPerM],
  );

  // Aktif kat elemanları
  const floorAxes = useMemo(
    () => document.graph.axes.filter((a) => a.floorId === activeFloorId || document.graph.floors.length <= 1),
    [document.graph.axes, document.graph.floors.length, activeFloorId],
  );
  const floorColumns = useMemo(
    () => document.graph.columns.filter((c) => c.floorId === activeFloorId),
    [document.graph.columns, activeFloorId],
  );
  const floorBeams = useMemo(
    () => document.graph.beams.filter((b) => b.floorId === activeFloorId),
    [document.graph.beams, activeFloorId],
  );
  const floorBandBeams = useMemo(
    () => document.graph.bandBeams.filter((b) => b.floorId === activeFloorId),
    [document.graph.bandBeams, activeFloorId],
  );
  const floorWalls = useMemo(
    () => document.graph.shearWalls.filter((w) => w.floorId === activeFloorId),
    [document.graph.shearWalls, activeFloorId],
  );
  const floorSlabs = useMemo(
    () => document.graph.slabs.filter((s) => s.floorId === activeFloorId),
    [document.graph.slabs, activeFloorId],
  );
  const floorFoundations = useMemo(
    () => document.graph.foundations.filter((f) => f.floorId === activeFloorId),
    [document.graph.foundations, activeFloorId],
  );
  const floorStairs = useMemo(
    () => document.graph.stairs.filter((st) => st.floorId === activeFloorId),
    [document.graph.stairs, activeFloorId],
  );
  const floorOpenings = useMemo(
    () => document.graph.openings.filter((o) => o.floorId === activeFloorId),
    [document.graph.openings, activeFloorId],
  );
  const floorLineLoads10030 = useMemo(
    () =>
      document.graph.loads.filter(
        (l) => l.floorId === activeFloorId && l.route === "10030" && l.lineSegmentM !== undefined,
      ),
    [document.graph.loads, activeFloorId],
  );

  const entityStrokeColor = (entityId: string, baseStroke: string): string => {
    if (selectedSet.has(entityId)) return theme === "dark" ? "#fbbf24" : "#b45309";
    if (hoveredEntityId === entityId) return theme === "dark" ? "#38bdf8" : "#0284c7";
    return baseStroke;
  };

  const resolve3DFillAndStroke = (
    entityId: string,
    defaultFill: string,
    defaultStroke: string,
  ): { fill: string; stroke: string } => {
    if (adr055DisplayMode === "all-deficiencies") {
      const status = resolveDeficiencyStatus(entityId, deficienciesByEntityId);
      const spec = getAdr055StatusColor(status, theme);
      return {
        fill: spec.fill,
        stroke: selectedSet.has(entityId)
          ? theme === "dark"
            ? "#ffffff"
            : "#0f172a"
          : hoveredEntityId === entityId
            ? "#38bdf8"
            : spec.stroke,
      };
    }
    return {
      fill:
        selectedSet.has(entityId)
          ? theme === "dark"
            ? "rgba(251, 191, 36, 0.52)"
            : "rgba(180, 83, 9, 0.42)"
          : hoveredEntityId === entityId
            ? "rgba(56, 189, 248, 0.42)"
            : defaultFill,
      stroke: entityStrokeColor(entityId, defaultStroke),
    };
  };

  // 3B hedef merkezi
  const target3D: Point3DInput = useMemo(() => {
    let maxZ = 3;
    for (const fl of document.graph.floors) {
      const top = fl.elevationM + fl.heightM;
      if (top > maxZ) maxZ = top;
    }
    return { x: modelCenterX, y: modelCenterY, z: maxZ / 2 };
  }, [document.graph.floors, modelCenterX, modelCenterY]);

  const project3 = useCallback(
    (p: Point3DInput) =>
      project3DPoint(p, target3D, camera3D, { width: SVG_3D_W, height: SVG_3D_H }),
    [target3D, camera3D],
  );

  // Hover bilgi etiketi
  const hoveredSummary = useMemo((): string | null => {
    if (!hoveredEntityId) return null;
    const def = deficienciesByEntityId?.[hoveredEntityId];
    const g = document.graph;
    const found =
      g.columns.find((e) => e.id === hoveredEntityId) ??
      g.beams.find((e) => e.id === hoveredEntityId) ??
      g.bandBeams.find((e) => e.id === hoveredEntityId) ??
      g.shearWalls.find((e) => e.id === hoveredEntityId) ??
      g.slabs.find((e) => e.id === hoveredEntityId) ??
      g.foundations.find((e) => e.id === hoveredEntityId) ??
      g.stairs.find((e) => e.id === hoveredEntityId) ??
      g.openings.find((e) => e.id === hoveredEntityId);
    if (!found) return null;
    const defLabel = def
      ? ` · ${getAdr055StatusColor(def.status, theme).badgeTr}${def.utilizationRatio !== undefined ? ` (${(def.utilizationRatio * 100).toFixed(0)}%)` : ""}`
      : "";
    return `${found.name} (${found.kind})${defLabel}`;
  }, [hoveredEntityId, deficienciesByEntityId, document.graph, theme]);

  // 2B fare olayları
  const handle2DMouseMove = (e: React.MouseEvent<SVGSVGElement>): void => {
    const world = screenToWorld2D(e.clientX, e.clientY);
    onPointerWorldMove(world.x, world.y);

    if (panDrag2D) {
      const dxPx = e.clientX - panDrag2D.startX;
      const dyPx = e.clientY - panDrag2D.startY;
      onUpdateCamera2D({
        centerX: panDrag2D.origCenterX - dxPx / pxPerM,
        centerY: panDrag2D.origCenterY + dyPx / pxPerM,
      });
    }
  };

  const handle2DWheel = (e: React.WheelEvent<SVGSVGElement>): void => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.12 : 0.89;
    onUpdateCamera2D({
      zoom: Math.max(0.25, Math.min(8, Number((camera2D.zoom * factor).toFixed(3)))),
    });
  };

  // 3B fare olayları
  const handle3DMouseMove = (e: React.MouseEvent<SVGSVGElement>): void => {
    if (!orbitDrag3D) return;
    const dx = e.clientX - orbitDrag3D.startX;
    const dy = e.clientY - orbitDrag3D.startY;
    onUpdateCamera3D({
      azimuthDeg: (orbitDrag3D.origAz + dx * 0.45 + 360) % 360,
      elevationDeg: Math.max(-20, Math.min(85, orbitDrag3D.origEl + dy * 0.35)),
    });
  };

  const handle3DWheel = (e: React.WheelEvent<SVGSVGElement>): void => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 0.9 : 1.11;
    onUpdateCamera3D({
      distanceM: Math.max(6, Math.min(80, Number((camera3D.distanceM * factor).toFixed(2)))),
    });
  };

  const renderColumn2D = (col: ColumnEntityV2): React.ReactNode => {
    const cx = col.position.x + col.eccentricityXM;
    const cy = col.position.y + col.eccentricityYM;
    const center = worldToScreen2D({ x: cx, y: cy });
    const isSel = selectedSet.has(col.id);
    const isHov = hoveredEntityId === col.id;
    const stroke = entityStrokeColor(col.id, theme === "dark" ? "#60a5fa" : "#1d4ed8");
    const fill = isSel
      ? theme === "dark"
        ? "rgba(251,191,36,0.38)"
        : "rgba(180,83,9,0.28)"
      : isHov
        ? "rgba(56,189,248,0.32)"
        : theme === "dark"
          ? "rgba(59,130,246,0.32)"
          : "rgba(37,99,235,0.2)";

    const commonProps = {
      style: { cursor: "pointer" },
      onClick: (e: React.MouseEvent) => {
        e.stopPropagation();
        onSelectEntity(col.id, e.shiftKey || e.ctrlKey || e.metaKey);
      },
      onDoubleClick: (e: React.MouseEvent) => {
        e.stopPropagation();
        onDoubleClickEntity(col.id);
      },
      onMouseEnter: () => onHoverEntity(col.id),
      onMouseLeave: () => onHoverEntity(null),
    };

    if (col.sectionKind === "circle") {
      const rPx = Math.max(4, ((col.diameterM ?? col.bM) / 2) * pxPerM);
      return (
        <g key={col.id} {...commonProps}>
          <circle cx={center.sx} cy={center.sy} r={rPx} fill={fill} stroke={stroke} strokeWidth={isSel ? 2.4 : 1.6} />
          <text x={center.sx + rPx + 4} y={center.sy - 3} fontSize="10" fill={stroke} fontWeight="700">
            {col.name}
          </text>
        </g>
      );
    }

    if (col.sectionKind === "polygon" && col.polygonPointsM && col.polygonPointsM.length >= 3) {
      const pts = col.polygonPointsM.map((pt) => worldToScreen2D({ x: cx + pt.x, y: cy + pt.y }));
      return (
        <g key={col.id} {...commonProps}>
          <polygon points={formatPointsAttr(pts)} fill={fill} stroke={stroke} strokeWidth={isSel ? 2.4 : 1.6} />
          <text x={center.sx + 6} y={center.sy - 4} fontSize="10" fill={stroke} fontWeight="700">
            {col.name}
          </text>
        </g>
      );
    }

    const wPx = Math.max(6, col.bM * pxPerM);
    const hPx = Math.max(6, col.hM * pxPerM);
    const deg = (-col.rotationRad * 180) / Math.PI;
    return (
      <g key={col.id} {...commonProps} transform={`rotate(${deg.toFixed(1)} ${center.sx.toFixed(1)} ${center.sy.toFixed(1)})`}>
        <rect
          x={center.sx - wPx / 2}
          y={center.sy - hPx / 2}
          width={wPx}
          height={hPx}
          fill={fill}
          stroke={stroke}
          strokeWidth={isSel ? 2.4 : 1.6}
        />
        <text x={center.sx + wPx / 2 + 4} y={center.sy - 3} fontSize="10" fill={stroke} fontWeight="700">
          {col.name}
        </text>
      </g>
    );
  };

  const renderBeam2D = (beam: BeamEntityV2): React.ReactNode => {
    const corners = computeLinearCorners(beam.start, beam.end, beam.bM, beam.eccentricityM).map(
      worldToScreen2D,
    );
    const sPt = worldToScreen2D(beam.start);
    const ePt = worldToScreen2D(beam.end);
    const midX = (sPt.sx + ePt.sx) / 2;
    const midY = (sPt.sy + ePt.sy) / 2;
    const isSel = selectedSet.has(beam.id);
    const stroke = entityStrokeColor(beam.id, theme === "dark" ? "#34d399" : "#047857");
    const fill = isSel
      ? theme === "dark"
        ? "rgba(251,191,36,0.34)"
        : "rgba(180,83,9,0.22)"
      : theme === "dark"
        ? "rgba(16,185,129,0.18)"
        : "rgba(5,150,105,0.12)";

    return (
      <g
        key={beam.id}
        style={{ cursor: "pointer" }}
        onClick={(e) => {
          e.stopPropagation();
          onSelectEntity(beam.id, e.shiftKey || e.ctrlKey || e.metaKey);
        }}
        onDoubleClick={(e) => {
          e.stopPropagation();
          onDoubleClickEntity(beam.id);
        }}
        onMouseEnter={() => onHoverEntity(beam.id)}
        onMouseLeave={() => onHoverEntity(null)}
      >
        <polygon points={formatPointsAttr(corners)} fill={fill} stroke={stroke} strokeWidth={isSel ? 2.2 : 1.3} />
        <line
          x1={sPt.sx}
          y1={sPt.sy}
          x2={ePt.sx}
          y2={ePt.sy}
          stroke={stroke}
          strokeWidth={0.8}
          strokeDasharray="4 3"
          opacity={0.75}
        />
        <text x={midX} y={midY - 5} fontSize="9.5" textAnchor="middle" fill={stroke} fontWeight="650">
          {beam.name} ({Math.round(beam.bM * 100)}×{Math.round(beam.hM * 100)})
        </text>
      </g>
    );
  };

  const renderShearWall2D = (wall: ShearWallEntityV2): React.ReactNode => {
    const corners = computeLinearCorners(wall.start, wall.end, wall.thicknessM, wall.eccentricityM).map(
      worldToScreen2D,
    );
    const isSel = selectedSet.has(wall.id);
    const stroke = entityStrokeColor(wall.id, theme === "dark" ? "#c084fc" : "#7e22ce");
    const fill = isSel
      ? "rgba(251,191,36,0.38)"
      : theme === "dark"
        ? "rgba(168,85,247,0.34)"
        : "rgba(126,34,206,0.2)";

    const dx = wall.end.x - wall.start.x;
    const dy = wall.end.y - wall.start.y;
    const len = Math.hypot(dx, dy) || 1;
    const ux = dx / len;
    const uy = dy / len;
    const ops = floorOpenings.filter((o) => o.ownerKind === "shearWall" && o.hostId === wall.id);

    const mid = worldToScreen2D({ x: (wall.start.x + wall.end.x) / 2, y: (wall.start.y + wall.end.y) / 2 });

    return (
      <g
        key={wall.id}
        style={{ cursor: "pointer" }}
        onClick={(e) => {
          e.stopPropagation();
          onSelectEntity(wall.id, e.shiftKey || e.ctrlKey || e.metaKey);
        }}
        onDoubleClick={(e) => {
          e.stopPropagation();
          onDoubleClickEntity(wall.id);
        }}
        onMouseEnter={() => onHoverEntity(wall.id)}
        onMouseLeave={() => onHoverEntity(null)}
      >
        <polygon points={formatPointsAttr(corners)} fill={fill} stroke={stroke} strokeWidth={isSel ? 2.4 : 1.6} />
        {ops.map((op) => {
          if (op.ownerKind !== "shearWall") return null;
          const pA = { x: wall.start.x + ux * op.uOffsetM, y: wall.start.y + uy * op.uOffsetM };
          const pB = {
            x: wall.start.x + ux * (op.uOffsetM + op.widthM),
            y: wall.start.y + uy * (op.uOffsetM + op.widthM),
          };
          const opPoly = computeLinearCorners(pA, pB, wall.thicknessM + 0.04, wall.eccentricityM).map(
            worldToScreen2D,
          );
          const isDoor = op.boundaryKind === "bottomNotch_v0";
          return (
            <polygon
              key={op.id}
              points={formatPointsAttr(opPoly)}
              fill={isDoor ? (theme === "dark" ? "#0d151e" : "#ffffff") : "rgba(56,189,248,0.35)"}
              stroke={isDoor ? "#f59e0b" : "#0ea5e9"}
              strokeWidth={1.4}
              strokeDasharray={isDoor ? "none" : "3 2"}
            />
          );
        })}
        <text x={mid.sx} y={mid.sy - 8} fontSize="9.5" textAnchor="middle" fill={stroke} fontWeight="700">
          {wall.name}
          {wall.groupCoreId ? ` [${wall.groupCoreId}]` : ""}
        </text>
      </g>
    );
  };

  // 2B sahne
  const pane2D = (
    <section className={styles.canvasPane} aria-label="2B Kalıp Planı">
      <div className={styles.paneCaption}>
        <span>2B Kalıp Planı</span>
        <span className={`${styles.treeBadge} ${styles.mono}`}>
          {activeFloor?.name ?? "Zemin Kat"} · Kot {(activeFloor?.elevationM ?? 0).toFixed(2)} m
        </span>
      </div>

      <div className={styles.paneControls}>
        <button
          type="button"
          className={styles.paneIconBtn}
          title="Yakınlaştır"
          onClick={() => onUpdateCamera2D({ zoom: Math.min(8, camera2D.zoom * 1.2) })}
        >
          +
        </button>
        <button
          type="button"
          className={styles.paneIconBtn}
          title="Uzaklaştır"
          onClick={() => onUpdateCamera2D({ zoom: Math.max(0.25, camera2D.zoom / 1.2) })}
        >
          −
        </button>
        <button
          type="button"
          className={styles.paneIconBtn}
          title="2B Planı Sığdır"
          onClick={() => onUpdateCamera2D({ centerX: 0, centerY: 0, zoom: 1 })}
        >
          ◎
        </button>
      </div>

      <svg
        ref={svg2DRef}
        viewBox={`0 0 ${SVG_2D_W} ${SVG_2D_H}`}
        className={styles.svgCanvas}
        onMouseDown={(e) => {
          if (e.button === 0 || e.button === 1) {
            setPanDrag2D({
              startX: e.clientX,
              startY: e.clientY,
              origCenterX: camera2D.centerX,
              origCenterY: camera2D.centerY,
            });
          }
        }}
        onMouseMove={handle2DMouseMove}
        onMouseUp={() => setPanDrag2D(null)}
        onMouseLeave={() => {
          setPanDrag2D(null);
          onHoverEntity(null);
        }}
        onClick={() => onClearSelection()}
        onWheel={handle2DWheel}
      >
        <defs>
          <pattern id="hs-grid-2d" width="24" height="24" patternUnits="userSpaceOnUse">
            <path
              d="M 24 0 L 0 0 0 24"
              fill="none"
              stroke={theme === "dark" ? "rgba(148,163,184,0.1)" : "rgba(15,23,42,0.08)"}
              strokeWidth="1"
            />
          </pattern>
        </defs>
        <rect x="0" y="0" width={SVG_2D_W} height={SVG_2D_H} fill="url(#hs-grid-2d)" />

        {/* Radye & Temel plakları */}
        {floorFoundations.map((fnd) => {
          const isSel = selectedSet.has(fnd.id);
          const stroke = entityStrokeColor(fnd.id, theme === "dark" ? "#94a3b8" : "#475569");
          if (fnd.foundationKind === "raft") {
            const pts = fnd.contour.map(worldToScreen2D);
            return (
              <g
                key={fnd.id}
                style={{ cursor: "pointer" }}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectEntity(fnd.id, e.shiftKey || e.ctrlKey || e.metaKey);
                }}
                onDoubleClick={(e) => {
                  e.stopPropagation();
                  onDoubleClickEntity(fnd.id);
                }}
                onMouseEnter={() => onHoverEntity(fnd.id)}
                onMouseLeave={() => onHoverEntity(null)}
              >
                <polygon
                  points={formatPointsAttr(pts)}
                  fill={theme === "dark" ? "rgba(100,116,139,0.16)" : "rgba(100,116,139,0.12)"}
                  stroke={stroke}
                  strokeWidth={isSel ? 2.2 : 1.3}
                  strokeDasharray="6 3"
                />
              </g>
            );
          }
          if (fnd.foundationKind === "isolated") {
            const c = worldToScreen2D(fnd.position);
            const w = Math.max(10, fnd.lxM * pxPerM);
            const h = Math.max(10, fnd.lyM * pxPerM);
            return (
              <rect
                key={fnd.id}
                x={c.sx - w / 2}
                y={c.sy - h / 2}
                width={w}
                height={h}
                fill={theme === "dark" ? "rgba(148,163,184,0.18)" : "rgba(100,116,139,0.15)"}
                stroke={stroke}
                strokeWidth={isSel ? 2.2 : 1.3}
                style={{ cursor: "pointer" }}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectEntity(fnd.id, e.shiftKey || e.ctrlKey || e.metaKey);
                }}
                onMouseEnter={() => onHoverEntity(fnd.id)}
                onMouseLeave={() => onHoverEntity(null)}
              />
            );
          }
          const widthM = fnd.foundationKind === "continuous" ? fnd.widthM : fnd.bM;
          const ecc = fnd.foundationKind === "continuous" ? fnd.eccentricityM : 0;
          const pts = computeLinearCorners(fnd.start, fnd.end, widthM, ecc).map(worldToScreen2D);
          return (
            <polygon
              key={fnd.id}
              points={formatPointsAttr(pts)}
              fill={theme === "dark" ? "rgba(148,163,184,0.18)" : "rgba(71,85,105,0.12)"}
              stroke={stroke}
              strokeWidth={isSel ? 2.2 : 1.3}
              style={{ cursor: "pointer" }}
              onClick={(e) => {
                e.stopPropagation();
                onSelectEntity(fnd.id, e.shiftKey || e.ctrlKey || e.metaKey);
              }}
              onMouseEnter={() => onHoverEntity(fnd.id)}
              onMouseLeave={() => onHoverEntity(null)}
            />
          );
        })}

        {/* Döşemeler */}
        {floorSlabs.map((slab) => {
          const pts = slab.contour.map(worldToScreen2D);
          const isSel = selectedSet.has(slab.id);
          const stroke = entityStrokeColor(slab.id, theme === "dark" ? "#38bdf8" : "#0369a1");
          const cx = pts.reduce((acc, p) => acc + p.sx, 0) / Math.max(1, pts.length);
          const cy = pts.reduce((acc, p) => acc + p.sy, 0) / Math.max(1, pts.length);
          return (
            <g
              key={slab.id}
              style={{ cursor: "pointer" }}
              onClick={(e) => {
                e.stopPropagation();
                onSelectEntity(slab.id, e.shiftKey || e.ctrlKey || e.metaKey);
              }}
              onDoubleClick={(e) => {
                e.stopPropagation();
                onDoubleClickEntity(slab.id);
              }}
              onMouseEnter={() => onHoverEntity(slab.id)}
              onMouseLeave={() => onHoverEntity(null)}
            >
              <polygon
                points={formatPointsAttr(pts)}
                fill={
                  isSel
                    ? "rgba(251,191,36,0.18)"
                    : theme === "dark"
                      ? "rgba(14,165,233,0.09)"
                      : "rgba(2,132,199,0.08)"
                }
                stroke={stroke}
                strokeWidth={isSel ? 2 : 1}
              />
              <text x={cx} y={cy} fontSize="10" textAnchor="middle" fill={stroke} fontWeight="650">
                {slab.name} (h={Math.round(slab.thicknessM * 100)})
              </text>
            </g>
          );
        })}

        {/* Tip-13 Döşeme / Radye Boşlukları */}
        {floorOpenings
          .filter((o) => o.ownerKind === "slab" || o.ownerKind === "raft")
          .map((op) => {
            if (op.ownerKind === "shearWall") return null;
            const pts = op.polygonM.map(worldToScreen2D);
            const first = pts[0];
            const third = pts[2];
            const second = pts[1];
            const fourth = pts[3];
            return (
              <g
                key={op.id}
                style={{ cursor: "pointer" }}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectEntity(op.id, e.shiftKey || e.ctrlKey || e.metaKey);
                }}
                onMouseEnter={() => onHoverEntity(op.id)}
                onMouseLeave={() => onHoverEntity(null)}
              >
                <polygon
                  points={formatPointsAttr(pts)}
                  fill={theme === "dark" ? "#0d151e" : "#ffffff"}
                  stroke="#ef4444"
                  strokeWidth={1.3}
                  strokeDasharray="4 2"
                />
                {first && third ? (
                  <line x1={first.sx} y1={first.sy} x2={third.sx} y2={third.sy} stroke="#ef4444" strokeWidth={0.9} />
                ) : null}
                {second && fourth ? (
                  <line x1={second.sx} y1={second.sy} x2={fourth.sx} y2={fourth.sy} stroke="#ef4444" strokeWidth={0.9} />
                ) : null}
              </g>
            );
          })}

        {/* Akslar & Balonlar */}
        {floorAxes.map((axis) => {
          const p1 = worldToScreen2D(axis.start);
          const p2 = worldToScreen2D(axis.end);
          const isSel = selectedSet.has(axis.id);
          const color = isSel ? "#f59e0b" : theme === "dark" ? "#64748b" : "#94a3b8";
          return (
            <g
              key={axis.id}
              style={{ cursor: "pointer" }}
              onClick={(e) => {
                e.stopPropagation();
                onSelectEntity(axis.id, e.shiftKey || e.ctrlKey || e.metaKey);
              }}
              onMouseEnter={() => onHoverEntity(axis.id)}
              onMouseLeave={() => onHoverEntity(null)}
            >
              <line
                x1={p1.sx}
                y1={p1.sy}
                x2={p2.sx}
                y2={p2.sy}
                stroke={color}
                strokeWidth={isSel ? 1.8 : 1}
                strokeDasharray="8 4 2 4"
              />
              <circle cx={p1.sx} cy={p1.sy} r={9} fill={theme === "dark" ? "#131c26" : "#ffffff"} stroke={color} strokeWidth={1.2} />
              <text x={p1.sx} y={p1.sy + 3.5} fontSize="9.5" textAnchor="middle" fill={color} fontWeight="700">
                {axis.name}
              </text>
            </g>
          );
        })}

        {/* BAND Bant Kirişler (FEM Rijitliği = 0, kesikli konstrüktif gösterim) */}
        {floorBandBeams.map((bb) => {
          const corners = computeLinearCorners(bb.start, bb.end, bb.bM, 0).map(worldToScreen2D);
          const mid = worldToScreen2D({ x: (bb.start.x + bb.end.x) / 2, y: (bb.start.y + bb.end.y) / 2 });
          const stroke = entityStrokeColor(bb.id, "#f59e0b");
          return (
            <g
              key={bb.id}
              style={{ cursor: "pointer" }}
              onClick={(e) => {
                e.stopPropagation();
                onSelectEntity(bb.id, e.shiftKey || e.ctrlKey || e.metaKey);
              }}
              onMouseEnter={() => onHoverEntity(bb.id)}
              onMouseLeave={() => onHoverEntity(null)}
            >
              <polygon
                points={formatPointsAttr(corners)}
                fill="rgba(245,158,11,0.1)"
                stroke={stroke}
                strokeWidth={1.2}
                strokeDasharray="5 3"
              />
              <text x={mid.sx} y={mid.sy + 3} fontSize="9" textAnchor="middle" fill={stroke} fontWeight="700">
                {bb.name} [BAND Δ=0]
              </text>
            </g>
          );
        })}

        {/* 10030 Çizgisel Döşeme Yükleri */}
        {floorLineLoads10030.map((ld) => {
          if (!ld.lineSegmentM) return null;
          const p1 = worldToScreen2D(ld.lineSegmentM.start);
          const p2 = worldToScreen2D(ld.lineSegmentM.end);
          return (
            <g key={ld.id}>
              <line
                x1={p1.sx}
                y1={p1.sy}
                x2={p2.sx}
                y2={p2.sy}
                stroke="#ec4899"
                strokeWidth={2.2}
                strokeDasharray="3 3"
              />
            </g>
          );
        })}

        {/* Kirişler, Perdeler, Kolonlar, Merdivenler */}
        {floorBeams.map(renderBeam2D)}
        {floorWalls.map(renderShearWall2D)}
        {floorColumns.map(renderColumn2D)}
        {floorStairs.map((st) => {
          const origin = worldToScreen2D(st.origin);
          const stroke = entityStrokeColor(st.id, theme === "dark" ? "#fb923c" : "#c2410c");
          return (
            <g
              key={st.id}
              style={{ cursor: "pointer" }}
              onClick={(e) => {
                e.stopPropagation();
                onSelectEntity(st.id, e.shiftKey || e.ctrlKey || e.metaKey);
              }}
              onDoubleClick={(e) => {
                e.stopPropagation();
                onDoubleClickEntity(st.id);
              }}
              onMouseEnter={() => onHoverEntity(st.id)}
              onMouseLeave={() => onHoverEntity(null)}
            >
              <rect
                x={origin.sx - 24}
                y={origin.sy - 16}
                width={48}
                height={32}
                fill="rgba(251,146,60,0.16)"
                stroke={stroke}
                strokeWidth={1.5}
              />
              <line x1={origin.sx - 18} y1={origin.sy} x2={origin.sx + 18} y2={origin.sy} stroke={stroke} strokeWidth={1.2} />
              <text x={origin.sx} y={origin.sy - 20} fontSize="9.5" textAnchor="middle" fill={stroke} fontWeight="700">
                {st.name}
              </text>
            </g>
          );
        })}
      </svg>

      {hoveredSummary ? <div className={styles.hoverTooltip}>{hoveredSummary}</div> : null}
    </section>
  );

  // 3B sahne (tüm katlar, gerçek 3B projeksiyon + ADR-055 Tüm Yetersizlikler)
  const pane3D = (
    <section className={`${styles.canvasPane} ${styles.canvasPane3D}`} aria-label="3B Perspektif ve Analiz Modeli">
      <div className={styles.paneCaption}>
        <span>3B Perspektif</span>
        <span className={`${styles.treeBadge} ${styles.mono}`}>
          {adr055DisplayMode === "all-deficiencies"
            ? "ADR-055: Tüm Yetersizlikler"
            : adr055DisplayMode === "analysis-model"
              ? "Analiz Modeli"
              : "Katı Model"}
        </span>
      </div>

      <div className={styles.paneControls}>
        <button
          type="button"
          className={styles.paneIconBtn}
          title="3B Yakınlaştır"
          onClick={() => onUpdateCamera3D({ distanceM: Math.max(6, camera3D.distanceM * 0.85) })}
        >
          +
        </button>
        <button
          type="button"
          className={styles.paneIconBtn}
          title="3B Uzaklaştır"
          onClick={() => onUpdateCamera3D({ distanceM: Math.min(80, camera3D.distanceM * 1.18) })}
        >
          −
        </button>
        <button
          type="button"
          className={styles.paneIconBtn}
          title="İzometrik Açıya Sıfırla"
          onClick={() => onUpdateCamera3D({ azimuthDeg: 35, elevationDeg: 28, distanceM: 18 })}
        >
          ◎
        </button>
      </div>

      <svg
        viewBox={`0 0 ${SVG_3D_W} ${SVG_3D_H}`}
        className={`${styles.svgCanvas} ${styles.svgCanvasOrbit}`}
        onMouseDown={(e) => {
          setOrbitDrag3D({
            startX: e.clientX,
            startY: e.clientY,
            origAz: camera3D.azimuthDeg,
            origEl: camera3D.elevationDeg,
          });
        }}
        onMouseMove={handle3DMouseMove}
        onMouseUp={() => setOrbitDrag3D(null)}
        onMouseLeave={() => {
          setOrbitDrag3D(null);
          onHoverEntity(null);
        }}
        onClick={() => onClearSelection()}
        onWheel={handle3DWheel}
      >
        {/* 3B Referans Zemin Izgarası */}
        {[-2, 0, 2, 4, 6, 8].map((coord) => {
          const xA = project3({ x: coord, y: bounds.minY, z: 0 });
          const xB = project3({ x: coord, y: bounds.maxY, z: 0 });
          const yA = project3({ x: bounds.minX, y: coord, z: 0 });
          const yB = project3({ x: bounds.maxX, y: coord, z: 0 });
          const gridColor = theme === "dark" ? "rgba(148,163,184,0.14)" : "rgba(15,23,42,0.1)";
          return (
            <g key={`g3-${coord}`}>
              <line x1={xA.sx} y1={xA.sy} x2={xB.sx} y2={xB.sy} stroke={gridColor} strokeWidth={1} />
              <line x1={yA.sx} y1={yA.sy} x2={yB.sx} y2={yB.sy} stroke={gridColor} strokeWidth={1} />
            </g>
          );
        })}

        {/* 3B Radye & Döşemeler */}
        {document.graph.foundations
          .filter((f) => f.foundationKind === "raft")
          .map((raft) => {
            if (raft.foundationKind !== "raft") return null;
            const z = floorById.get(raft.floorId)?.elevationM ?? 0;
            const pts = raft.contour.map((p) => project3({ x: p.x, y: p.y, z }));
            const { fill, stroke } = resolve3DFillAndStroke(
              raft.id,
              theme === "dark" ? "rgba(100,116,139,0.25)" : "rgba(100,116,139,0.2)",
              theme === "dark" ? "#94a3b8" : "#475569",
            );
            return (
              <polygon
                key={`r3-${raft.id}`}
                points={formatPointsAttr(pts)}
                fill={fill}
                fillOpacity={adr055DisplayMode === "all-deficiencies" ? 0.45 : 0.7}
                stroke={stroke}
                strokeWidth={selectedSet.has(raft.id) ? 2.4 : 1.2}
                style={{ cursor: "pointer" }}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectEntity(raft.id, e.shiftKey || e.ctrlKey || e.metaKey);
                }}
                onMouseEnter={() => onHoverEntity(raft.id)}
                onMouseLeave={() => onHoverEntity(null)}
              />
            );
          })}

        {document.graph.slabs.map((slab) => {
          const fl = floorById.get(slab.floorId);
          const z = (fl?.elevationM ?? 0) + (fl?.heightM ?? 3);
          const pts = slab.contour.map((p) => project3({ x: p.x, y: p.y, z }));
          const { fill, stroke } = resolve3DFillAndStroke(
            slab.id,
            theme === "dark" ? "rgba(14,165,233,0.16)" : "rgba(2,132,199,0.14)",
            theme === "dark" ? "#38bdf8" : "#0369a1",
          );
          return (
            <polygon
              key={`s3-${slab.id}`}
              points={formatPointsAttr(pts)}
              fill={fill}
              fillOpacity={adr055DisplayMode === "analysis-model" ? 0.14 : 0.35}
              stroke={stroke}
              strokeWidth={selectedSet.has(slab.id) ? 2.2 : 1.1}
              style={{ cursor: "pointer" }}
              onClick={(e) => {
                e.stopPropagation();
                onSelectEntity(slab.id, e.shiftKey || e.ctrlKey || e.metaKey);
              }}
              onMouseEnter={() => onHoverEntity(slab.id)}
              onMouseLeave={() => onHoverEntity(null)}
            />
          );
        })}

        {/* 3B Perdeler (v=0 kapı & v>0 pencere delikleri dahil) */}
        {document.graph.shearWalls.map((wall) => {
          const fl = floorById.get(wall.floorId);
          const z0 = (fl?.elevationM ?? 0) + wall.baseOffsetM;
          const z1 = z0 + (wall.heightOverrideM ?? fl?.heightM ?? 3) + wall.topOffsetM;
          const p0 = project3({ x: wall.start.x, y: wall.start.y, z: z0 });
          const p1 = project3({ x: wall.end.x, y: wall.end.y, z: z0 });
          const p2 = project3({ x: wall.end.x, y: wall.end.y, z: z1 });
          const p3 = project3({ x: wall.start.x, y: wall.start.y, z: z1 });
          const { fill, stroke } = resolve3DFillAndStroke(
            wall.id,
            theme === "dark" ? "rgba(168,85,247,0.38)" : "rgba(126,34,206,0.28)",
            theme === "dark" ? "#c084fc" : "#7e22ce",
          );
          return (
            <polygon
              key={`w3-${wall.id}`}
              points={formatPointsAttr([p0, p1, p2, p3])}
              fill={fill}
              fillOpacity={adr055DisplayMode === "all-deficiencies" ? 0.72 : 0.55}
              stroke={stroke}
              strokeWidth={selectedSet.has(wall.id) ? 2.6 : 1.5}
              style={{ cursor: "pointer" }}
              onClick={(e) => {
                e.stopPropagation();
                onSelectEntity(wall.id, e.shiftKey || e.ctrlKey || e.metaKey);
              }}
              onDoubleClick={(e) => {
                e.stopPropagation();
                onDoubleClickEntity(wall.id);
              }}
              onMouseEnter={() => onHoverEntity(wall.id)}
              onMouseLeave={() => onHoverEntity(null)}
            />
          );
        })}

        {/* 3B Kolonlar */}
        {document.graph.columns.map((col) => {
          const fl = floorById.get(col.floorId);
          const z0 = (fl?.elevationM ?? 0) + col.baseOffsetM;
          const z1 = z0 + (col.heightOverrideM ?? fl?.heightM ?? 3) + col.topOffsetM;
          const x = col.position.x + col.eccentricityXM;
          const y = col.position.y + col.eccentricityYM;
          const bot = project3({ x, y, z: z0 });
          const top = project3({ x: x + col.leanXM, y: y + col.leanYM, z: z1 });
          const { fill, stroke } = resolve3DFillAndStroke(
            col.id,
            theme === "dark" ? "#3b82f6" : "#1d4ed8",
            theme === "dark" ? "#60a5fa" : "#1e40af",
          );
          const colStroke = adr055DisplayMode === "all-deficiencies" ? fill : stroke;
          return (
            <g
              key={`c3-${col.id}`}
              style={{ cursor: "pointer" }}
              onClick={(e) => {
                e.stopPropagation();
                onSelectEntity(col.id, e.shiftKey || e.ctrlKey || e.metaKey);
              }}
              onDoubleClick={(e) => {
                e.stopPropagation();
                onDoubleClickEntity(col.id);
              }}
              onMouseEnter={() => onHoverEntity(col.id)}
              onMouseLeave={() => onHoverEntity(null)}
            >
              <line
                x1={bot.sx}
                y1={bot.sy}
                x2={top.sx}
                y2={top.sy}
                stroke={colStroke}
                strokeWidth={selectedSet.has(col.id) ? 7.5 : adr055DisplayMode === "analysis-model" ? 3.2 : 5.5}
                strokeLinecap="round"
              />
              {adr055DisplayMode === "analysis-model" ? (
                <>
                  <circle cx={bot.sx} cy={bot.sy} r={3} fill="#f59e0b" />
                  <circle cx={top.sx} cy={top.sy} r={3} fill="#38bdf8" />
                </>
              ) : null}
            </g>
          );
        })}

        {/* 3B Kirişler */}
        {document.graph.beams.map((beam) => {
          const fl = floorById.get(beam.floorId);
          const z = (fl?.elevationM ?? 0) + (fl?.heightM ?? 3);
          const p1 = project3({ x: beam.start.x, y: beam.start.y, z: z + beam.topOffsetM });
          const p2 = project3({ x: beam.end.x, y: beam.end.y, z: z + beam.endTopOffsetM });
          const { fill, stroke } = resolve3DFillAndStroke(
            beam.id,
            theme === "dark" ? "#10b981" : "#047857",
            theme === "dark" ? "#34d399" : "#059669",
          );
          const beamStroke = adr055DisplayMode === "all-deficiencies" ? fill : stroke;
          return (
            <line
              key={`b3-${beam.id}`}
              x1={p1.sx}
              y1={p1.sy}
              x2={p2.sx}
              y2={p2.sy}
              stroke={beamStroke}
              strokeWidth={selectedSet.has(beam.id) ? 5.5 : 3.5}
              strokeLinecap="round"
              style={{ cursor: "pointer" }}
              onClick={(e) => {
                e.stopPropagation();
                onSelectEntity(beam.id, e.shiftKey || e.ctrlKey || e.metaKey);
              }}
              onDoubleClick={(e) => {
                e.stopPropagation();
                onDoubleClickEntity(beam.id);
              }}
              onMouseEnter={() => onHoverEntity(beam.id)}
              onMouseLeave={() => onHoverEntity(null)}
            />
          );
        })}

        {/* 3B Merdiven Rampaları */}
        {document.graph.stairs.map((st) => {
          const fl = floorById.get(st.floorId);
          const z0 = fl?.elevationM ?? 0;
          const z1 = z0 + (fl?.heightM ?? 3);
          const p0 = project3({ x: st.origin.x, y: st.origin.y, z: z0 });
          const p1 = project3({ x: st.origin.x + 1.2, y: st.origin.y, z: z0 });
          const p2 = project3({ x: st.origin.x + 1.2, y: st.origin.y + 2.4, z: z1 });
          const p3 = project3({ x: st.origin.x, y: st.origin.y + 2.4, z: z1 });
          const { fill, stroke } = resolve3DFillAndStroke(
            st.id,
            "rgba(251,146,60,0.45)",
            "#ea580c",
          );
          return (
            <polygon
              key={`st3-${st.id}`}
              points={formatPointsAttr([p0, p1, p2, p3])}
              fill={fill}
              stroke={stroke}
              strokeWidth={selectedSet.has(st.id) ? 2.4 : 1.4}
              style={{ cursor: "pointer" }}
              onClick={(e) => {
                e.stopPropagation();
                onSelectEntity(st.id, e.shiftKey || e.ctrlKey || e.metaKey);
              }}
              onMouseEnter={() => onHoverEntity(st.id)}
              onMouseLeave={() => onHoverEntity(null)}
            />
          );
        })}
      </svg>

      {hoveredSummary ? <div className={styles.hoverTooltip}>{hoveredSummary}</div> : null}
    </section>
  );

  return (
    <main className={styles.viewportHost} aria-label="ADR-055 2B ve 3B Çalışma Alanı">
      <div className={styles.viewportToolbar}>
        <div className={styles.segmentedGroup} role="group" aria-label="Pencere Düzeni">
          <button
            type="button"
            className={`${styles.segBtn} ${viewportMode === "dual-2d-3d" ? styles.segBtnActive : ""}`}
            onClick={() => onSetViewportMode("dual-2d-3d")}
          >
            2B + 3B Çift (ADR-055)
          </button>
          <button
            type="button"
            className={`${styles.segBtn} ${viewportMode === "2d-only" ? styles.segBtnActive : ""}`}
            onClick={() => onSetViewportMode("2d-only")}
          >
            Yalnız 2B Kalıp
          </button>
          <button
            type="button"
            className={`${styles.segBtn} ${viewportMode === "3d-only" ? styles.segBtnActive : ""}`}
            onClick={() => onSetViewportMode("3d-only")}
          >
            Yalnız 3B Perspektif
          </button>
        </div>

        <div className={styles.segmentedGroup} role="group" aria-label="3B Gösterim Modu">
          <button
            type="button"
            className={`${styles.segBtn} ${adr055DisplayMode === "solid" ? styles.segBtnActive : ""}`}
            onClick={() => onSetAdr055Mode("solid")}
          >
            Katı Model
          </button>
          <button
            type="button"
            className={`${styles.segBtn} ${adr055DisplayMode === "all-deficiencies" ? styles.segBtnActive : ""}`}
            onClick={() => onSetAdr055Mode("all-deficiencies")}
          >
            Tüm Yetersizlikler
          </button>
          <button
            type="button"
            className={`${styles.segBtn} ${adr055DisplayMode === "analysis-model" ? styles.segBtnActive : ""}`}
            onClick={() => onSetAdr055Mode("analysis-model")}
          >
            Analiz Modeli
          </button>
        </div>

        {adr055DisplayMode === "all-deficiencies" ? (
          <div className={styles.adr055Legend} aria-label="ADR-055 Yetersizlik Renk Açıklaması">
            <span className={styles.legendPill}>
              <span className={styles.legendDot} style={{ background: getAdr055StatusColor("sufficient", theme).fill }} />
              YETERLİ
            </span>
            <span className={styles.legendPill}>
              <span className={styles.legendDot} style={{ background: getAdr055StatusColor("insufficient", theme).fill }} />
              YETERSİZ
            </span>
            <span className={styles.legendPill}>
              <span className={styles.legendDot} style={{ background: getAdr055StatusColor("warning", theme).fill }} />
              UYARI
            </span>
          </div>
        ) : null}
      </div>

      <div
        className={
          viewportMode === "dual-2d-3d" ? styles.viewportGridDual : styles.viewportGridSingle
        }
      >
        {viewportMode !== "3d-only" ? pane2D : null}
        {viewportMode !== "2d-only" ? pane3D : null}
      </div>
    </main>
  );
}
