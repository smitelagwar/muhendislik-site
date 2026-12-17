import { contacts } from "./shadows";
import { grounded } from "./contact";
import * as T from "three/src/Three.js";
import {
  fits,
  standOff,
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
  carrying: boolean;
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
  // The four tile strips before the squat pan form its original opening.
  // Extend the two side strips once. The floor shader cuts the moving opening.
  if (p.label === "Alaturka tuvalet") {
    const g = (group.children[0] as T.Mesh).geometry;
    const pos = g.attributes.position as T.BufferAttribute;
    const end = p.ranges[0][1] * 3;
    for (let i = end - 48 * 3; i < end - 24 * 3; i++) {
      const v = g.index!.array[i];
      if (Math.abs(Math.abs(pos.getX(v) - p.center[0]) - 0.234) < 0.002) {
        pos.setX(v, p.center[0]);
        pos.addUpdateRange(v * 3, 3);
      }
    }
    pos.needsUpdate = true;
  }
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
      outline.position.fromArray(grounded(p, m, layout));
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
      carrying,
      angle: carrying ? turn : (m?.[3] ?? 0),
      invalid,
      undo: !!past.length,
      redo: !!future.length,
      changed: !!m,
    });
  }
  const shadows = contacts(signal);
  const lastHeight = new Map<string, number>();
  function settle(unit: number, arrangement: Layout) {
    const group = zones.get(unit);
    if (!group) return;
    shadows.zone(unit, group);
    for (const item of items) {
      if (
        item.unit !== unit ||
        (item.mode !== "floor" && item.label !== "Tablo") ||
        item.label === "Alaturka tuvalet"
      )
        continue;
      const m = arrangement[item.id] ?? origin(item);
      const actual = grounded(item, m, arrangement);
      if (lastHeight.get(item.id) === actual[2]) continue;
      lastHeight.set(item.id, actual[2]);
      shadows.move(item, actual);
      if (
        !cache.has(item.id) &&
        actual.some((v, i) => Math.abs(v - m[i]) > 0.0001)
      )
        cache.set(item.id, bind(group, item));
      cache.get(item.id)?.(actual);
    }
  }
  function apply(item: Piece, m?: Move) {
    const zone = zones.get(item.unit);
    if (!zone) return;
    if (!cache.has(item.id)) cache.set(item.id, bind(zone, item));
    const actual = grounded(item, m ?? origin(item), layout);
    shadows.move(item, actual);
    lastHeight.set(item.id, actual[2]);
    cache.get(item.id)!(actual);
    if (item.mode === "rug")
      settle(item.unit, { ...layout, [item.id]: m ?? origin(item) });
    if (item.label === "Alaturka tuvalet") {
      const material = (
        zone.children[0] as T.Mesh<T.BufferGeometry, T.ShaderMaterial>
      ).material;
      const [x, y, , angle] = m ?? origin(item);
      material.uniforms.openings.value[item.unit - 10].set(
        x,
        y,
        Math.cos(radians(angle)),
        Math.sin(radians(angle)),
      );
    }
    dirty();
  }
  function cancel() {
    if (carrying && p) {
      carrying = false;
      hover = undefined;
      apply(p, layout[p.id]);
      invalid = false;
      update();
    }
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
    if (m && !fits(p, m, layout)) {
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
    if (carrying) return;
    clear();
    point(e);
    pick(e);
  }
  function pick(e?: PointerEvent) {
    const group = zones.get(unit());
    if (!group) return;
    const hit = ray.intersectObjects(group.children, false)[0];
    if (hit?.faceIndex == null) return;
    const obstruction = new T.Vector3();
    if (
      boxes.some(
        (box) =>
          ray.ray.intersectBox(box, obstruction) &&
          ray.ray.origin.distanceTo(obstruction) < hit.distance - 0.025,
      )
    )
      return;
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
        screen: [e?.clientX ?? 0, e?.clientY ?? 0],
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
      if (item.mode === "ceiling" && g.point.z > 1.62)
        plane.constant = -g.point.z;
      else if (g.point.z > 1.35) {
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
    return wallTarget(item, g);
  }
  function wallTarget(item: Piece, g?: Grab): Move | undefined {
    const r = ray.ray,
      pt = new T.Vector3(),
      round = (v: number) => Math.round(v * 1000) / 1000;
    const [x, y, z, a] = g?.start ?? origin(item);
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
      offset = g
        ? (g.point.x - x) * Math.sin(old) - (g.point.y - y) * Math.cos(old)
        : 0;
    return [
      round(pt.x + nx * standOff(item) - ny * offset),
      round(pt.y + ny * standOff(item) + nx * offset),
      round(g ? z + pt.z - g.point.z : pt.z),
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
      bad = !m || !fits(p, m, layout);
    if (invalid !== bad) {
      invalid = bad;
      update();
    }
    grab.preview = bad ? undefined : m;
    apply(p, bad ? grab.start : m);
    show(m ?? grab.start);
    return true;
  }
  // Only commit on drop. Walking, looking and using the map never write a save.
  let carrying = false,
    reach = 2,
    turn = 0,
    hover: Move | undefined,
    lastPose = "";
  function aim() {
    camera.updateMatrixWorld();
    ray.setFromCamera(new T.Vector2(), camera);
  }
  function preview(force = false) {
    if (!carrying || !p) return;
    const pose = camera.matrixWorld.elements.join();
    if (!force && lastPose === pose) return;
    lastPose = pose;
    aim();
    const r = ray.ray,
      dir = r.direction,
      pt = r.origin;
    let candidate: Move | undefined;
    if (p.mode === "wall") {
      candidate = wallTarget(p);
    } else {
      const len = Math.hypot(dir.x, dir.y) || 1;
      const dx = dir.x / len,
        dy = dir.y / len;
      const top = p.mode === "ceiling";
      const distance = Math.min(
        reach,
        (top ? dir.z : -dir.z) > 0.05
          ? (Math.abs((top ? 2.75 : 0) - pt.z) * len) / Math.abs(dir.z)
          : reach,
      );
      const step = (v: number) => Math.round(v * 100) / 100;
      const horizontal = new T.Ray(pt, new T.Vector3(dx, dy, 0));
      const hit = new T.Vector3();
      let limit = distance,
        nearest = Infinity;
      const c = Math.abs(Math.cos(radians(turn))),
        s = Math.abs(Math.sin(radians(turn)));
      for (const box of boxes) {
        if (!horizontal.intersectBox(box, hit) || hit.distanceTo(pt) >= nearest)
          continue;
        nearest = hit.distanceTo(pt);
        const side =
          Math.abs(hit.x - box.min.x) < 0.0001 ||
          Math.abs(hit.x - box.max.x) < 0.0001;
        const half =
          (p.size[0] * (side ? c : s) + p.size[1] * (side ? s : c)) * 0.5;
        limit =
          nearest > distance + half + 0.045
            ? distance
            : Math.min(
                distance,
                nearest -
                  (half + 0.045) / Math.max(0.001, Math.abs(side ? dx : dy)),
              );
      }
      if (limit > 0.18)
        candidate = [
          step(pt.x + dx * limit),
          step(pt.y + dy * limit),
          p.center[2],
          turn,
        ];
    }
    const bad = !candidate || !fits(p, candidate, layout);
    const changed = invalid !== bad;
    invalid = bad;
    const previous = hover;
    hover = bad ? undefined : candidate;
    if (hover && (!previous || hover.some((v, i) => v !== previous[i])))
      apply(p, hover);
    else if (!hover && previous) apply(p, layout[p.id]);
    if (changed) update();
    show(candidate ?? layout[p.id] ?? origin(p));
  }
  function lift(fromList = false) {
    if (!p || carrying) return;
    cancel();
    const m = layout[p.id] ?? origin(p);
    reach = fromList
      ? 1.65
      : T.MathUtils.clamp(
          Math.hypot(m[0] - camera.position.x, m[1] - camera.position.y),
          1.15,
          5,
        );
    turn = m[3];
    carrying = true;
    invalid = false;
    update();
    preview(true);
  }
  function use() {
    if (!active) return;
    if (carrying) {
      preview(true);
      if (!hover) return;
      const destination = hover;
      carrying = false;
      hover = undefined;
      commit(destination);
    } else {
      clear();
      aim();
      pick();
      if (p) {
        grab = undefined;
        lift();
      }
    }
  }
  function range(delta: number) {
    if (!carrying) return false;
    reach = T.MathUtils.clamp(reach + delta, 0.35, 7);
    preview(true);
    return true;
  }
  function rotate(by: number) {
    if (!p || grab || p.mode === "wall") return;
    if (carrying) {
      turn = (turn + by + 360) % 360;
      update();
      preview(true);
      return;
    }
    const [x, y, z, a] = layout[p.id] ?? origin(p);
    commit([x, y, z, (a + by + 360) % 360]);
  }
  return {
    use,
    preview,
    range,
    lift,
    position(item: Piece) {
      return item === p
        ? (hover ?? grab?.preview ?? layout[item.id])
        : layout[item.id];
    },
    select(id: string) {
      const item = catalog.get(id);
      if (!active || item?.unit !== unit()) return;
      clear();
      p = item;
      lift(true);
    },
    get carrying() {
      return carrying;
    },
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
      for (const id of zones.keys()) settle(id, next);
      save = fn;
      update();
    },
    zone(id: number) {
      settle(id, layout);
      for (const [key, m] of Object.entries(layout)) {
        const item = catalog.get(key)!;
        if (item.unit === id) apply(item, m);
      }
    },
    key(e: KeyboardEvent) {
      if (!active) return;
      if (e.code === "Escape") clear();
      if (!e.repeat && e.code === "KeyE") use();
      if (!e.repeat && e.code === "KeyQ") rotate(-15);
      if (!e.repeat && e.code === "KeyX") clear();
      if (
        !e.repeat &&
        e.code === "KeyF" &&
        "requestPointerLock" in canvas &&
        !document.pointerLockElement
      )
        canvas.requestPointerLock()?.catch(() => {});
      if (e.code === "KeyY" && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        history(false);
      }
      if (e.code === "KeyR" && !e.ctrlKey && !e.metaKey)
        rotate(e.shiftKey ? -15 : 15);
      if (e.code === "KeyZ" && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        history(!e.shiftKey);
      }
    },
  };
}
