import offsets from "./contact.json";
import {
  items,
  sourceId,
  parked,
  deleted,
  copies,
  origin,
  radians,
  walls,
  type Piece,
  type Layout,
  type Move,
} from "./layout-data";

const distances: Record<string, number> = offsets;
const rugs = items.filter((p) => p.mode === "rug");
export function grounded(p: Piece, m: Move, layout: Layout): Move {
  const [x, y, z, a] = m;
  if (parked(p, m)) return m;
  if (p.mode === "wall") {
    const nx = Math.round(Math.cos(radians(a + p.facing))),
      ny = Math.round(Math.sin(radians(a + p.facing)));
    const d = distances[sourceId(p)],
      rear = x * nx + y * ny - d;
    let gap = p.label === "Tablo" ? 0.15 : 0.005,
      plane: number | undefined;
    for (const b of walls) {
      const t = nx ? y : x,
        axis = nx ? 1 : 0;
      if (t < b[axis] || t > b[axis + 3] || z < b[2] || z > b[5]) continue;
      const v = nx ? nx * b[nx > 0 ? 3 : 0] : ny * b[ny > 0 ? 4 : 1];
      if (Math.abs(rear - v) < gap) {
        plane = v;
        gap = Math.abs(rear - v);
      }
    }
    const delta =
      plane === undefined
        ? 0
        : Math.round(plane * 1250) / 1250 - rear + 0.00015;
    return [x + nx * delta, y + ny * delta, z, a];
  }
  if (p.mode !== "floor" || p.label === "Alaturka tuvalet") return m;
  if (p.center[2] - distances[sourceId(p)] > 0.045) return m;
  // The model has a 12 mm finish. A rug adds support only under the object.
  let floor = 0.012;
  for (const r of [
    ...rugs,
    ...copies(layout).filter((q) => q.mode === "rug"),
  ]) {
    if (r.unit !== p.unit || deleted(layout[r.id])) continue;
    const [rx, ry, rz, ra] = layout[r.id] ?? origin(r);
    const c = Math.cos(radians(ra)),
      s = Math.sin(radians(ra));
    if (
      Math.abs((x - rx) * c + (y - ry) * s) < r.size[0] / 2 &&
      Math.abs((y - ry) * c - (x - rx) * s) < r.size[1] / 2
    )
      floor = Math.max(floor, rz + r.size[2] / 2);
  }
  return [
    x,
    y,
    Math.round((floor + distances[sourceId(p)]) * 100000) / 100000,
    a,
  ];
}
