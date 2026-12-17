import pieces from "./pieces.json";
import rows from "./floor.json";

export const { items, walls } = pieces;
export type Piece = (typeof items)[number];
export type Move = [number, number, number, number];
export type Layout = Record<string, Move>;
export const catalog = new Map(items.map((p) => [p.id, p]));
export const origin = (p: Piece): Move => [
  p.center[0],
  p.center[1],
  p.center[2],
  0,
];
export const radians = (a: number) => (a * Math.PI) / 180;
// Row runs from map.bin, including the non-walkable margin next to walls.
const grid = new Uint8Array(1190 * rows.length);
rows.forEach((row, y) => {
  for (let i = 0; i < row.length; i += 2)
    grid.fill(row[i + 1], 1190 * y + row[i], 1190 * y + (row[i + 2] ?? 1190));
});
export const depth = (p: Piece) => p.size[p.facing % 180 === 0 ? 0 : 1];
export const standOff = (p: Piece) => Math.ceil(depth(p) * 500) / 1000 + 0.003;
export function allowed(p: Piece, [x, y, z, a]: Move) {
  if (x < 0 || x > 47.55 || y < 0 || y > 23.55 || a < 0 || a >= 360 || a % 15)
    return false;
  const inside = (xx: number, yy: number) =>
    xx >= 0 &&
    xx < 47.58 &&
    grid[Math.round(yy * 25) * 1190 + Math.round(xx * 25)] === p.unit;
  const [w, d, h] = p.size;
  if (p.mode === "wall") {
    if (a % 90 || z < h / 2 + 0.05 || z + h / 2 > 2.82) return false;
    const nx = Math.round(Math.cos(radians(a + p.facing))),
      ny = Math.round(Math.sin(radians(a + p.facing)));
    // Reject a projecting corner or column even when the back edge has support.
    const halfX = (a % 180 ? d : w) / 2,
      halfY = (a % 180 ? w : d) / 2;
    if (
      walls.some(
        (b) =>
          b[2] < z + h / 2 &&
          b[5] > z - h / 2 &&
          b[0] < x + halfX - 0.001 &&
          b[3] > x - halfX + 0.001 &&
          b[1] < y + halfY - 0.001 &&
          b[4] > y - halfY + 0.001,
      )
    )
      return false;
    const onPlane = walls.filter(
      (b) =>
        z - h / 2 >= b[2] &&
        z + h / 2 <= b[5] &&
        Math.abs(
          nx
            ? x - b[nx > 0 ? 3 : 0] - nx * standOff(p)
            : y - b[ny > 0 ? 4 : 1] - ny * standOff(p),
        ) < 0.0011,
    );
    const width = p.facing % 180 === 0 ? d : w,
      steps = Math.ceil(width / 0.04);
    for (let i = 0; i <= steps; i++) {
      const xx = x + ny * width * (i / steps - 0.5),
        yy = y - nx * width * (i / steps - 0.5);
      if (
        !inside(xx + nx * 0.13, yy + ny * 0.13) ||
        !onPlane.some((b) =>
          nx
            ? yy >= b[1] - 0.003 && yy <= b[4] + 0.003
            : xx >= b[0] - 0.003 && xx <= b[3] + 0.003,
        )
      )
        return false;
    }
    return true;
  }
  if (z !== p.center[2]) return false;
  const c = Math.cos(radians(a)),
    s = Math.sin(radians(a)),
    m = Math.ceil(w / 0.07),
    n = Math.ceil(d / 0.07);
  for (let i = 0; i <= m; i++)
    for (let j = 0; j <= n; j++) {
      const u = (i / m - 0.5) * Math.max(0, w - 0.06),
        v = (j / n - 0.5) * Math.max(0, d - 0.06);
      if (!inside(x + u * c - v * s, y + u * s + v * c)) return false;
    }
  return true;
}
export function validLayout(value: unknown): value is Layout {
  return (
    !!value &&
    typeof value === "object" &&
    !Array.isArray(value) &&
    Object.entries(value).every(([id, m]) => {
      const p = catalog.get(id);
      return (
        p &&
        Array.isArray(m) &&
        m.length === 4 &&
        m.every(Number.isFinite) &&
        allowed(p, m as Move)
      );
    })
  );
}

// Test oriented furniture footprints at placement time only. Keep saved legacy
// layouts readable, including older arrangements with intersecting furniture.
export function fits(p: Piece, m: Move, layout: Layout) {
  if (!allowed(p, m)) return false;
  if (p.mode !== "floor" && p.mode !== "wall") return true;
  const [x, y, z, a] = m;
  const extent = (item: Piece, angle: number, axis: number) => {
    const t = radians(angle - axis);
    return (
      (item.size[0] * Math.abs(Math.cos(t)) +
        item.size[1] * Math.abs(Math.sin(t))) /
      2
    );
  };
  for (const other of items) {
    if (other.unit !== p.unit || other.id === p.id || other.mode !== p.mode)
      continue;
    const [u, v, w, b] = layout[other.id] ?? origin(other);
    if (
      Math.abs(z - w) >= (p.size[2] + other.size[2]) / 2 ||
      Math.abs(x - u) > 5 ||
      Math.abs(y - v) > 5
    )
      continue;
    const pair = p.label + " " + other.label;
    const clearance =
      /sandalyesi|Çalışma koltuğu/.test(pair) && /masası/.test(pair)
        ? 0.16
        : 0.004;
    if (
      [a, a + 90, b, b + 90].every((axis) => {
        const t = radians(axis);
        return (
          Math.abs((x - u) * Math.cos(t) + (y - v) * Math.sin(t)) <
          extent(p, a, axis) + extent(other, b, axis) - clearance
        );
      })
    )
      return false;
  }
  return true;
}
