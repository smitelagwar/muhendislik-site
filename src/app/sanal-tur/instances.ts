import * as T from "three/src/Three.js";
import {
  catalog,
  dimensions,
  radians,
  sourceId,
  type Piece,
  type Move,
} from "./layout-data";

// Extract only the referenced vertices once per template. Every duplicate shares
// the resulting geometry, maps and shader. Moving one only updates its transform.
function template(group: T.Group, p: Piece) {
  const root = new T.Group();
  for (const pass of [0, 1]) {
    const ranges = p.ranges.filter((r) => r[0] === pass);
    if (!ranges.length) continue;
    const src = group.children[pass] as T.Mesh;
    const vertices = new Map<number, number>(),
      idx: number[] = [];
    for (const [, first, n] of ranges)
      for (let j = first * 3; j < (first + n) * 3; j++) {
        const v = src.geometry.index!.array[j];
        if (!vertices.has(v)) vertices.set(v, vertices.size);
        idx.push(vertices.get(v)!);
      }
    const g = new T.BufferGeometry();
    for (const [key, attr] of Object.entries(src.geometry.attributes)) {
      const data = new Float32Array(vertices.size * attr.itemSize);
      vertices.forEach((i, v) => {
        for (let k = 0; k < attr.itemSize; k++)
          data[i * attr.itemSize + k] =
            attr.getComponent(v, k) - (key === "position" ? p.center[k] : 0);
      });
      g.setAttribute(key, new T.BufferAttribute(data, attr.itemSize));
    }
    g.setIndex(idx);
    root.add(new T.Mesh(g, src.material));
  }
  return root;
}
export function instances(
  zones: Map<number, T.Group>,
  read: (q: Piece, fn: () => T.Group) => T.Group,
  signal: AbortSignal,
) {
  const active = new Map<string, T.Group>();
  const assets = new Map<string, T.Group>();
  function dispose(asset: T.Group) {
    for (const o of asset.children) (o as T.Mesh).geometry.dispose();
  }
  signal.addEventListener(
    "abort",
    () => {
      assets.forEach(dispose);
      assets.clear();
      active.clear();
    },
    { once: true },
  );
  function remove(q: Piece) {
    const id = sourceId(q);
    active.get(q.id)?.removeFromParent();
    active.delete(q.id);
    if (
      assets.has(id) &&
      ![...active.keys()].some((k) => k.startsWith(id + "~"))
    ) {
      dispose(assets.get(id)!);
      assets.delete(id);
    }
  }
  function move(q: Piece, m: Move) {
    const id = sourceId(q),
      p = catalog.get(id)!,
      zone = zones.get(q.unit),
      source = zones.get(p.unit);
    if (!zone || !source) return;
    let instance = active.get(q.id);
    if (!instance) {
      if (!assets.has(id))
        assets.set(
          id,
          read(p, () => template(source, p)),
        );
      instance = assets.get(id)!.clone();
      for (const mesh of instance.children) mesh.userData.piece = q;
      zone.add(instance);
      active.set(q.id, instance);
    }
    instance.position.fromArray(m);
    instance.rotation.z = radians(m[3]);
    instance.scale.x = dimensions(q, m)[0] / p.size[0];
    instance.updateMatrixWorld();
  }
  return { move, remove, active };
}
