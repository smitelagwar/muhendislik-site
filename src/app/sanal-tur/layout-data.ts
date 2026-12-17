import mounts from "./mounts.json";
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
const parents: Record<string, string> = mounts.parents;
export const removed: Move = [0, 0, 0, 0];
export const deleted = (m?: Move) =>
  Array.isArray(m) && m.length === 4 && m.every((v) => v === 0);
export const sourceId = (p: Piece) => p.id.split("~")[0];
export const isCopy = (p: Piece) => p.id.includes("~");
export function lookup(id: string): Piece | undefined {
  const direct = catalog.get(id);
  if (direct) return direct;
  const match = /^([0-9]+-x?s?[0-9]+)~(1[0-5])([a-f0-9]{12})$/.exec(id);
  const src = match && catalog.get(match[1]);
  if (src && match) return { ...src, id, unit: Number(match[2]) };
}
function sibling(p: Piece, id: string) {
  return isCopy(p)
    ? lookup(id + p.id.slice(p.id.indexOf("~")))!
    : catalog.get(id)!;
}
export const parentOf = (p: Piece) =>
  parents[sourceId(p)] ? sibling(p, parents[sourceId(p)]) : undefined;
export const family = (p: Piece) =>
  (childrenOf.get(sourceId(p)) ?? []).map((q) => sibling(p, q.id));
export function hidden(p: Piece, layout: Layout) {
  if (layout[p.id]) return deleted(layout[p.id]);
  const parent = parentOf(p);
  return parent ? deleted(layout[parent.id]) : false;
}
export function copies(layout: Layout) {
  const list: Piece[] = [];
  for (const id of Object.keys(layout)) {
    if (!id.includes("~") || deleted(layout[id])) continue;
    const p = lookup(id);
    if (p) list.push(p, ...family(p).filter((q) => !layout[q.id]));
  }
  return list;
}
// A wall fitting can rest on the finished floor during a rearrangement.
// Keep artwork constrained to a wall and lights on their ceiling.
export const canPark = (p: Piece) =>
  (p.mode === "wall" && p.label !== "Tablo") || p.mode === "surface";
export const parkingZ = (p: Piece) =>
  Math.round((0.012 + p.size[2] / 2) * 10000) / 10000;
export const parked = (p: Piece, m: Move) => canPark(p) && m[2] === parkingZ(p);
export const childrenOf = new Map<string, Piece[]>();
for (const child of items) {
  const id = parents[child.id];
  if (!id) continue;
  if (!childrenOf.has(id)) childrenOf.set(id, []);
  childrenOf.get(id)!.push(child);
}
export function relative(
  center: number[],
  base: number[],
  [x, y, z, a]: Move,
): Move {
  const dx = center[0] - base[0],
    dy = center[1] - base[1],
    c = Math.cos(radians(a)),
    s = Math.sin(radians(a));
  return [x + c * dx - s * dy, y + s * dx + c * dy, z + center[2] - base[2], a];
}
export function positionOf(p: Piece, layout: Layout): Move {
  const parent = parentOf(p);
  return (
    layout[p.id] ??
    (parent && layout[parent.id]
      ? relative(p.center, parent.center, layout[parent.id])
      : origin(p))
  );
}
const tops: Record<string, number[][]> = mounts.tops;
const counters: Record<string, { center: number[]; size: number[] }[]> =
  mounts.parts;
export const surfaceHeights = [
  ...new Set(
    Object.values(tops)
      .flat()
      .map((t) => t[4]),
  ),
].sort((a, b) => b - a);
const surfaces = Object.keys(tops).map((id) => catalog.get(id)!);
export function supportAt(p: Piece, x: number, y: number, layout: Layout) {
  let best: Piece | undefined,
    height = -1;
  for (const q of [...surfaces, ...copies(layout)]) {
    if (p.unit !== q.unit || hidden(q, layout) || !tops[sourceId(q)]) continue;
    const [u, v, , a] =
        Array.isArray(layout[q.id]) && layout[q.id].every(Number.isFinite)
          ? layout[q.id]
          : origin(q),
      c = Math.cos(radians(a)),
      s = Math.sin(radians(a));
    const xx = q.center[0] + (x - u) * c + (y - v) * s,
      yy = q.center[1] + (y - v) * c - (x - u) * s;
    for (const [x0, y0, x1, y1, z] of tops[sourceId(q)]) {
      if (z > height && xx >= x0 && xx <= x1 && yy >= y0 && yy <= y1) {
        height = z;
        best = q;
      }
    }
  }
  if (best)
    return {
      base: best,
      z:
        Math.round(
          (height + (p.label === "Ocak" ? p.center[2] - 0.9 : p.size[2] / 2)) *
            10000,
        ) / 10000,
    };
}
const cabinets = items.filter((q) => q.label === "Kombi dolabı");
export function quarterTurn(angle: number, by: number) {
  return (
    ((((by > 0 ? Math.floor(angle / 90) + 1 : Math.ceil(angle / 90) - 1) * 90) %
      360) +
      360) %
    360
  );
}
export const kitchenItem = (p: Piece) =>
  !isCopy(p) && ["Kombi", "Kombi dolabı", "Buzdolabı"].includes(p.label);
export function kitchenPositions(unit: number) {
  const cabinet = cabinets.find((q) => q.unit === unit)!;
  const middle = unit === 12 || unit === 15,
    mirror = unit === 13 || unit === 14,
    north = unit >= 11 && unit <= 13;
  const fridge = items.find((q) => q.unit === unit && q.label === "Buzdolabı")!;
  const opposite: Move = [
    middle ? 24.804 : mirror ? 37.704 : 9.596,
    north ? (middle ? 18.87 : 17.73) : middle ? 4.43 : 5.57,
    cabinet.center[2],
    180,
  ];
  const slot: Move = [
    middle ? 27.767 : mirror ? 41.418 : 5.882,
    cabinet.center[1],
    fridge.center[2],
    (cabinet.facing - fridge.facing + 360) % 360,
  ];
  return { cabinet, fridge, opposite, slot };
}
export function dimensions(p: Piece, m: Move) {
  if (p.label === "Buzdolabı") {
    const { slot } = kitchenPositions(p.unit);
    if (Math.hypot(slot[0] - m[0], slot[1] - m[1]) < 0.12 && m[3] === slot[3])
      return [0.58, 0.741, p.size[2]];
  }
  return p.size;
}
export function magnet(p: Piece, m: Move): Move {
  if (!kitchenItem(p) || p.mode !== "floor") return m;
  const { opposite, slot, cabinet } = kitchenPositions(p.unit);
  const target = p === cabinet ? opposite : slot;
  return Math.hypot(target[0] - m[0], target[1] - m[1]) < 0.54 ? target : m;
}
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
  const [w, d, h] = dimensions(p, [x, y, z, a]);
  if (p.mode === "wall" && !parked(p, [x, y, z, a])) {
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
  if (
    !parked(p, [x, y, z, a]) &&
    (p.mode === "surface" ? z < 0.05 || z + h / 2 > 2.8 : z !== p.center[2])
  )
    return false;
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
      const p = lookup(id);
      return (
        p &&
        Array.isArray(m) &&
        m.length === 4 &&
        m.every(Number.isFinite) &&
        (deleted(m as Move) ||
          (allowed(p, m as Move) &&
            (p.mode !== "surface" ||
              parked(p, m as Move) ||
              supportAt(p, m[0], m[1], value as Layout)?.z === m[2])))
      );
    })
  );
}

// Test oriented furniture footprints at placement time only. Keep saved legacy
// layouts readable, including older arrangements with intersecting furniture.
export function fits(p: Piece, m: Move, layout: Layout) {
  if (!allowed(p, m)) return false;
  if (
    p.mode === "surface" &&
    !parked(p, m) &&
    supportAt(p, m[0], m[1], layout)?.z !== m[2]
  )
    return false;
  if (p.mode === "rug") return true;
  const mode = parked(p, m) ? "floor" : p.mode;
  for (const other of [...items, ...copies(layout)]) {
    if (other.unit !== p.unit || other.id === p.id || hidden(other, layout))
      continue;
    const t = positionOf(other, layout);
    if (mode !== (parked(other, t) ? "floor" : other.mode)) continue;
    const parts = (q: Piece, v: Move) =>
      counters[sourceId(q)]?.map((part) => ({
        q: { ...q, size: [part.size[0], part.size[1], q.size[2]] },
        v: relative([part.center[0], part.center[1], q.center[2]], q.center, v),
      })) ?? [{ q: { ...q, size: dimensions(q, v) }, v }];
    for (const first of parts(p, m))
      for (const second of parts(other, t))
        if (intersects(first.q, first.v, second.q, second.v)) return false;
  }
  return true;
}
function intersects(p: Piece, m: Move, other: Piece, otherMove: Move) {
  const [x, y, z, a] = m;
  const extent = (item: Piece, angle: number, axis: number) => {
    const t = radians(angle - axis);
    return (
      (item.size[0] * Math.abs(Math.cos(t)) +
        item.size[1] * Math.abs(Math.sin(t))) /
      2
    );
  };
  const [u, v, w, b] = otherMove;
  if (
    Math.abs(z - w) >= (p.size[2] + other.size[2]) / 2 ||
    Math.abs(x - u) > 5 ||
    Math.abs(y - v) > 5
  )
    return false;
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
    return true;
  return false;
}
