import { inPolygon, orient, type Obstacle, type Point2 } from "./manifest";

export type EditPose = { id: string; x: number; z: number; rotation: number };
export type EditSelection = { id: string; label: string; grabbing: boolean };
const round = (n: number) => Math.round(n * 1000) / 1000;

export function offsetFootprint(polygon: Point2[], origin: Point2, pose: EditPose): Point2[] {
  const c = Math.cos(pose.rotation), s = Math.sin(pose.rotation);
  return polygon.map(([x,z]) => {
    const dx = x - origin[0], dz = z - origin[1];
    return [round(pose.x + dx * c + dz * s), round(pose.z - dx * s + dz * c)];
  });
}
const edgeTouches = (a: Point2,b: Point2,c: Point2,d: Point2) => {
  const eps = .00001;
  if (Math.max(a[0], b[0]) < Math.min(c[0], d[0]) - eps || Math.max(c[0], d[0]) < Math.min(a[0], b[0]) - eps ||
      Math.max(a[1], b[1]) < Math.min(c[1], d[1]) - eps || Math.max(c[1], d[1]) < Math.min(a[1], b[1]) - eps) return false;
  const ac = orient(a,b,c), ad = orient(a,b,d), ca = orient(c,d,a), cb = orient(c,d,b);
  return ac * ad <= eps && ca * cb <= eps;
};
export function polygonsConflict(a: Point2[], b: Point2[]) {
  if (a.some((x) => inPolygon(x,b)) || b.some((x) => inPolygon(x,a))) return true;
  return a.some((x,i) => b.some((y,j) => edgeTouches(x,a[(i+1)%a.length],y,b[(j+1)%b.length])));
}
export function mayPlace(id: string, outline: Point2[], onNav: (p: Point2) => boolean, obstacles: Obstacle[], fences: Obstacle[]) {
  if (!outline.every((p,i) => {
    const next = outline[(i + 1) % outline.length];
    const edge = Math.hypot(next[0] - p[0], next[1] - p[1]);
    const n = Math.max(1, Math.ceil(edge / .095));
    return Array.from({ length: n }, (_,k) => k/n)
      .every((t) => onNav([p[0] * (1-t) + next[0] * t,p[1] * (1-t) + next[1] * t]));
  })) return false;
  return !obstacles.some((a) => a.id !== id && polygonsConflict(outline,a.footprint)) &&
    !fences.some((a) => polygonsConflict(outline,a.footprint));
}

const storageKey = (revision: string) => "sanal-tur.ihsan-erbulut.layout." + revision;
export function loadLayout(revision: string): EditPose[] {
  try {
    const input: unknown = JSON.parse(localStorage.getItem(storageKey(revision)) ?? "[]");
    return Array.isArray(input) ? input.filter((p) => p && typeof p.id === "string" &&
      /^[a-z0-9-]{1,64}$/.test(p.id) && [p.x,p.z,p.rotation].every(Number.isFinite) &&
      Math.abs(p.x) < 150 && Math.abs(p.z) < 150 && Math.abs(p.rotation) < 7).slice(0,150) : [];
  } catch { return []; }
}
export function saveLayout(revision: string, value: EditPose[]) {
  try {
    if(value.length) localStorage.setItem(storageKey(revision), JSON.stringify(value));
    else localStorage.removeItem(storageKey(revision));
  } catch { /* private mode */ }
}
