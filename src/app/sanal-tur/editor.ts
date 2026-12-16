import * as T from "three/src/Three.js";
import {
  allowed,
  catalog,
  items,
  origin,
  radians,
  walls,
  type Layout,
  type Move,
  type Piece,
} from "./layout-data";

export type Selection = {
  piece?: Piece;
  angle: number;
  invalid: boolean;
  undo: boolean;
  redo: boolean;
  changed: boolean;
};
type Change = { p: Piece; from?: Move; to?: Move };
type Grab = { start: Move; point: T.Vector3; screen: number[]; preview?: Move };
// Mesh packets share materials. Only snapshot vertices of touched items, once.
// Each range owns its vertices exclusively (verified at packet generation).
function bind(group: T.Group, p: Piece) {
  const transforms = [0, 1].flatMap((pass) => {
    const ranges = p.ranges.filter((r) => r[0] === pass);
    if (!ranges.length) return [];
    const g = (group.children[pass] as T.Mesh).geometry;
    const pos = g.attributes.position as T.BufferAttribute,
      norm = g.attributes.normal as T.BufferAttribute;
    const indices = new Set<number>();
    let min = Infinity,
      max = 0;
    for (const [, start, count] of ranges) {
      for (let i = start * 3; i < (start + count) * 3; i++) {
        const v = g.index!.array[i];
        min = Math.min(v, min);
        max = Math.max(v, max);
        indices.add(v);
      }
    }
    const ids = Uint32Array.from(indices).sort(),
      base = new Float32Array(ids.length * 5);
    // Skip untouched gaps between submeshes in GPU buffer uploads.
    const runs: number[][] = [];
    let start = min;
    for (let i = 1; i < ids.length; i++) {
      if (ids[i] - ids[i - 1] > 256) {
        runs.push([start * 3, (ids[i - 1] - start + 1) * 3]);
        start = ids[i];
      }
    }
    runs.push([start * 3, (max - start + 1) * 3]);
    ids.forEach((v, i) => {
      base.set(
        [
          pos.getX(v) - p.center[0],
          pos.getY(v) - p.center[1],
          pos.getZ(v) - p.center[2],
          norm.getX(v),
          norm.getY(v),
        ],
        i * 5,
      );
    });
    return [
      ([x, y, z, a]: Move) => {
        const c = Math.cos(radians(a)),
          s = Math.sin(radians(a));
        for (let i = 0, j = 0; i < ids.length; i++, j += 5) {
          const u = base[j],
            v = base[j + 1],
            nx = base[j + 3],
            ny = base[j + 4];
          pos.setXYZ(
            ids[i],
            x + c * u - s * v,
            y + s * u + c * v,
            z + base[j + 2],
          );
          norm.setXY(ids[i], nx * c - ny * s, nx * s + ny * c);
        }
        for (const attr of [pos, norm]) {
          for (const [offset, count] of runs)
            attr.addUpdateRange(offset, count);
          attr.needsUpdate = true;
        }
      },
    ];
  });
  return (m: Move) => transforms.forEach((fn) => fn(m));
}
export function createEditor(
  canvas: HTMLCanvasElement,
  camera: T.Camera,
  scene: T.Scene,
  zones: Map<number, T.Group>,
  unit: () => number,
  dirty: () => void,
  signal: AbortSignal,
) {
  let active = false,
    p: Piece | undefined,
    grab: Grab | undefined,
    invalid = false,
    layout: Layout = {};
  const past: Change[] = [],
    future: Change[] = [],
    cache = new Map<string, ReturnType<typeof bind>>();
  let notify = (state: Selection) => {
      void state;
    },
    save = (value: Layout) => {
      void value;
    };
  const ray = new T.Raycaster(),
    boxes = walls.map(
      (b) =>
        new T.Box3(
          new T.Vector3().fromArray(b),
          new T.Vector3().fromArray(b, 3),
        ),
    );
  const outline = new T.LineSegments(
    new T.EdgesGeometry(new T.BoxGeometry()),
    new T.LineBasicMaterial({
      depthTest: false,
      transparent: true,
      depthWrite: false,
    }),
  );
  outline.renderOrder = 500;
  outline.visible = false;
  scene.add(outline);
  signal.addEventListener(
    "abort",
    () => {
      outline.geometry.dispose();
      outline.material.dispose();
    },
    { once: true },
  );
  function show(m?: Move) {
    outline.visible = !!m && !!p;
    if (m && p) {
      outline.position.fromArray(m);
      outline.rotation.z = radians(m[3]);
      outline.scale.fromArray(p.size).addScalar(0.016);
      outline.material.color.set(invalid ? 0xff523a : 0x65ffe0);
    }
    dirty();
  }
  function update() {
    const m = p ? layout[p.id] : undefined;
    show(p ? (m ?? origin(p)) : undefined);
    notify({
      piece: p,
      angle: m?.[3] ?? 0,
      invalid,
      undo: !!past.length,
      redo: !!future.length,
      changed: !!m,
    });
  }
  function apply(item: Piece, m?: Move) {
    const zone = zones.get(item.unit);
    if (!zone) return;
    if (!cache.has(item.id)) cache.set(item.id, bind(zone, item));
    cache.get(item.id)!(m ?? origin(item));
    dirty();
  }
  function cancel() {
    if (grab && p) {
      apply(p, grab.start);
      grab = undefined;
      invalid = false;
      update();
    }
  }
  function clear() {
    cancel();
    p = undefined;
    invalid = false;
    update();
  }
  function change(item: Piece, to?: Move) {
    layout = { ...layout };
    if (to) layout[item.id] = to;
    else delete layout[item.id];
    apply(item, to);
    p = item.unit === unit() ? item : undefined;
    invalid = false;
    update();
    save(layout);
  }
  function commit(m?: Move) {
    if (!p) return;
    if (m && m.every((v, i) => v === origin(p!)[i])) m = undefined;
    if (m && !allowed(p, m)) {
      invalid = true;
      update();
      return;
    }
    if (JSON.stringify(m) === JSON.stringify(layout[p.id])) {
      invalid = false;
      update();
      return;
    }
    past.push({ p, from: layout[p.id], to: m });
    if (past.length > 40) past.shift();
    future.length = 0;
    change(p, m);
  }
  function history(back: boolean) {
    cancel();
    const entry = (back ? past : future).pop();
    if (!entry) return;
    (back ? future : past).push(entry);
    change(entry.p, back ? entry.from : entry.to);
  }
  function point(e: PointerEvent) {
    const b = canvas.getBoundingClientRect();
    ray.setFromCamera(
      new T.Vector2(
        ((e.clientX - b.left) * 2) / b.width - 1,
        1 - ((e.clientY - b.top) * 2) / b.height,
      ),
      camera,
    );
  }
  function down(e: PointerEvent) {
    if (!active) return;
    clear();
    point(e);
    const group = zones.get(unit());
    if (!group) return;
    const hit = ray.intersectObjects(group.children, false)[0];
    if (hit?.faceIndex == null) return;
    const pass = group.children.indexOf(hit.object),
      index = hit.faceIndex;
    p = items.find(
      (item) =>
        item.unit === unit() &&
        item.ranges.some(
          ([k, start, count]) =>
            pass === k && index >= start && index < start + count,
        ),
    );
    if (p) {
      grab = {
        start: layout[p.id] ?? origin(p),
        point: hit.point,
        screen: [e.clientX, e.clientY],
      };
      update();
    }
  }
  function target(item: Piece, g: Grab, e: PointerEvent): Move | undefined {
    const r = ray.ray,
      pt = new T.Vector3(),
      round = (v: number) => Math.round(v * 1000) / 1000;
    const [x, y, z, a] = g.start;
    if (item.mode !== "wall") {
      const height = Math.min(g.point.z, 1.35);
      const plane = new T.Plane(new T.Vector3(0, 0, 1), -height);
      if (g.point.z > 1.35) {
        // Move tall items using a virtual handle below eye level.
        const handle = g.point.clone().setZ(0.7).project(camera);
        const bounds = canvas.getBoundingClientRect();
        ray.setFromCamera(
          new T.Vector2(
            handle.x + (2 * (e.clientX - g.screen[0])) / bounds.width,
            handle.y - (2 * (e.clientY - g.screen[1])) / bounds.height,
          ),
          camera,
        );
        plane.constant = -0.7;
      }
      if (!r.intersectPlane(plane, pt)) return;
      if (
        boxes.some((box) => {
          const hit = r.intersectBox(box, new T.Vector3());
          return (
            hit && hit.distanceTo(r.origin) < pt.distanceTo(r.origin) - 0.01
          );
        })
      )
        return;
      return [round(x + pt.x - g.point.x), round(y + pt.y - g.point.y), z, a];
    }
    let distance = Infinity,
      angle = 0;
    const hit = new T.Vector3();
    for (const box of boxes) {
      if (!r.intersectBox(box, hit) || r.origin.distanceTo(hit) >= distance)
        continue;
      distance = r.origin.distanceTo(hit);
      pt.copy(hit);
      angle =
        Math.abs(pt.x - box.min.x) < 0.0001
          ? 180
          : Math.abs(pt.x - box.max.x) < 0.0001
            ? 0
            : Math.abs(pt.y - box.min.y) < 0.0001
              ? 270
              : Math.abs(pt.y - box.max.y) < 0.0001
                ? 90
                : -1;
    }
    if (!isFinite(distance) || angle < 0) return;
    const nx = Math.round(Math.cos(radians(angle))),
      ny = Math.round(Math.sin(radians(angle)));
    const old = radians(item.facing + a),
      offset =
        (g.point.x - x) * Math.sin(old) - (g.point.y - y) * Math.cos(old);
    return [
      round(pt.x + nx * 0.022 - ny * offset),
      round(pt.y + ny * 0.022 + nx * offset),
      round(z + pt.z - g.point.z),
      (angle - item.facing + 360) % 360,
    ];
  }
  function drag(e: PointerEvent) {
    if (!grab || !p) return false;
    if (
      !invalid &&
      !grab.preview &&
      Math.hypot(e.clientX - grab.screen[0], e.clientY - grab.screen[1]) < 4
    )
      return true;
    point(e);
    const m = target(p, grab, e),
      bad = !m || !allowed(p, m);
    if (invalid !== bad) {
      invalid = bad;
      update();
    }
    grab.preview = bad ? undefined : m;
    apply(p, bad ? grab.start : m);
    show(m ?? grab.start);
    return true;
  }
  function rotate(by: number) {
    if (!p || grab || p.mode === "wall") return;
    const [x, y, z, a] = layout[p.id] ?? origin(p);
    commit([x, y, z, (a + by + 360) % 360]);
  }
  return {
    get active() {
      return active;
    },
    down,
    drag,
    cancel,
    clear,
    history,
    rotate,
    reset() {
      cancel();
      commit();
    },
    end() {
      if (!grab || !p) return;
      const g = grab;
      grab = undefined;
      if (g.preview) commit(g.preview);
      else {
        apply(p, g.start);
        update();
      }
    },
    enable(value: boolean) {
      active = value;
      clear();
    },
    subscribe(fn: typeof notify) {
      notify = fn;
      update();
      return () => {
        notify = () => {};
      };
    },
    load(next: Layout, fn: typeof save) {
      clear();
      past.length = future.length = 0;
      for (const id of new Set([...Object.keys(layout), ...Object.keys(next)]))
        apply(catalog.get(id)!, next[id]);
      layout = next;
      save = fn;
      update();
    },
    zone(id: number) {
      for (const [key, m] of Object.entries(layout)) {
        const item = catalog.get(key)!;
        if (item.unit === id) apply(item, m);
      }
    },
    key(e: KeyboardEvent) {
      if (!active) return;
      if (e.code === "Escape") clear();
      if (e.code === "KeyR" && !e.ctrlKey && !e.metaKey)
        rotate(e.shiftKey ? -15 : 15);
      if (e.code === "KeyZ" && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        history(!e.shiftKey);
      }
    },
  };
}
