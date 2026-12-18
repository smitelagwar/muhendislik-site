"use client";

import type { CatalogRoom } from "@/lib/sanal-tur/catalog";
import {
  SELVI_PLAN_HEIGHT,
  SELVI_PLAN_SCALE,
  SELVI_PLAN_VIEWBOX,
  SELVI_UNIT_PATHS,
  SELVI_WALL_PATHS,
} from "@/lib/sanal-tur/plan-svg";
import styles from "../sahne.module.css";

const PLAN_UNITS = [0, 10, 11, 12, 13, 14, 15] as const;

export function SahnePlanSvg({
  unit,
  room,
  interactive = false,
  onSelectUnit,
  className,
}: {
  unit: number;
  room: Pick<CatalogRoom, "x" | "y">;
  interactive?: boolean;
  onSelectUnit?: (unit: number) => void;
  className?: string;
}) {
  return (
    <svg
      className={className ? `${styles.draw} ${className}` : styles.draw}
      viewBox={SELVI_PLAN_VIEWBOX}
      aria-hidden={!interactive}
      role={interactive ? "img" : undefined}
      aria-label={interactive ? "İkinci kat mimari planı" : undefined}
    >
      <g transform={`translate(0 ${SELVI_PLAN_HEIGHT}) scale(1 -1)`}>
        {PLAN_UNITS.map((u) => {
          const d = SELVI_UNIT_PATHS[u];
          if (!d) return null;
          const selected = u === unit;
          return (
            <path
              key={u}
              data-unit={u}
              d={d}
              className={[
                styles.drawUnit,
                interactive ? styles.drawUnitInteractive : "",
                selected ? styles.drawUnitSelected : "",
              ]
                .filter(Boolean)
                .join(" ")}
              onClick={
                interactive && onSelectUnit
                  ? () => onSelectUnit(u)
                  : undefined
              }
            />
          );
        })}
        {SELVI_WALL_PATHS.map((d, idx) => (
          <path key={idx} d={d} fill="currentColor" />
        ))}
        <circle
          className={styles.drawPos}
          cx={room.x * SELVI_PLAN_SCALE}
          cy={room.y * SELVI_PLAN_SCALE}
          r={20}
        />
      </g>
    </svg>
  );
}
