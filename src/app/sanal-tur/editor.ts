import { instances } from "./instances";
import { inspection } from "./inspection";
import { contacts } from "./shadows";
import { grounded } from "./contact";
import * as T from "three/src/Three.js";
import {
  canPark,
  parked,
  parkingZ,
  hidden,
  deleted,
  removed,
  lookup,
  copies,
  sourceId,
  isCopy,
  family,
  surfaceHeights,
  allowed,
  childrenOf,
  parentOf,
  dimensions,
  relative,
  positionOf,
  quarterTurn,
  kitchenItem,
  kitchenPositions,
  magnet,
  supportAt,
  fits,
  validLayout,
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
  reason: string;
  narrow: boolean;
  freestanding: boolean;
  forced: boolean;
  library: boolean;
  pendingCopy: boolean;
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
        const width = dimensions(p, [x, y, z, a])[0] / p.size[0];
        const c = Math.cos(radians(a)),
          s = Math.sin(radians(a));
        for (let i = 0, j = 0; i < ids.length; i++, j += 5) {
          const u = base[j] * width,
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
  ensure: (id: number) => Promise<void>,
) {
  let active = false,
    p: Piece | undefined,
    grab: Grab | undefined,
    invalid = false,
    layout: Layout = {};
  const past: Change[][] = [],
    future: Change[][] = [],
    cache = new Map<string, ReturnType<typeof bind>>();
  let notify = (state: Selection) => {
      void state;
    },
    save = (value: Layout) => {
      void value;
    };
  let library = false,
    free = false,
    ticket = 0;
  let pending: Piece | undefined;
  const rendered = new Map<string, Move>();
  const clones = instances(
    zones,
    (q, fn) => {
      const restore = rendered.get(q.id);
      const move = cache.get(q.id);
      if (restore && move) move?.(origin(q));
      try {
        return fn();
      } finally {
        if (restore) move?.(restore);
      }
    },
    signal,
  );
  const draw = inspection();
  let reason = "",
    display: Move | undefined;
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
      outline.scale.fromArray(dimensions(p, m)).addScalar(0.016);
      outline.material.color.set(invalid ? 0xff523a : 0x65ffe0);
    }
    dirty();
  }
  function update() {
    const m = p ? (hover ?? grab?.preview ?? positionOf(p, layout)) : undefined;
    show(p ? (m ?? origin(p)) : undefined);
    notify({
      piece: p,
      library,
      pendingCopy: !!pending,
      forced: free,
      freestanding: free || !!(p && display && parked(p, display)),
      carrying,
      angle: carrying ? (hover?.[3] ?? turn) : (m?.[3] ?? 0),
      reason: invalid ? reason : "",
      narrow: !!(p && m && dimensions(p, m) !== p.size),
      invalid,
      undo: !!past.length,
      redo: !!future.length,
      changed: !!p && !!layout[p.id],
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
        hidden(item, arrangement) ||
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
      rendered.set(item.id, actual);
    }
  }
  function attached(item: Piece) {
    const children = family(item).filter((child) => !layout[child.id]);
    if (item.mode !== "floor") return children;
    for (const [id, [x, y]] of Object.entries(layout)) {
      const child = lookup(id)!;
      if (deleted(layout[id]) || parked(child, layout[id])) continue;
      if (
        child.mode === "surface" &&
        supportAt(child, x, y, layout)?.base.id === item.id
      )
        children.push(child);
    }
    return children;
  }
  function follow(parent: Piece, child: Piece, m: Move): Move {
    if (!layout[child.id]) return relative(child.center, parent.center, m);
    const prev = positionOf(parent, layout),
      old = layout[child.id],
      angle = m[3] - prev[3];
    const t = relative(old, prev, [m[0], m[1], m[2], angle]);
    return [
      Math.round(t[0] * 10000) / 10000,
      Math.round(t[1] * 10000) / 10000,
      old[2],
      (old[3] + angle + 360) % 360,
    ];
  }
  function apply(item: Piece, m?: Move) {
    const zone = zones.get(item.unit);
    if (!zone) return;
    if (isCopy(item)) {
      const source = catalog.get(sourceId(item))!;
      if (!zones.has(source.unit)) {
        if (!deleted(m) && m)
          void ensure(source.unit)
            .then(() => {
              if (!signal.aborted && layout[item.id])
                apply(item, layout[item.id]);
            })
            .catch(() => {});
        return;
      }
    } else if (!cache.has(item.id)) cache.set(item.id, bind(zone, item));
    const parent = parentOf(item);
    const absent =
      isCopy(item) && !m && !layout[item.id] && (!parent || !layout[parent.id]);
    if (absent || deleted(m) || (!m && hidden(item, layout))) {
      for (const child of family(item))
        if (!layout[child.id]) apply(child, removed);
      if (isCopy(item)) clones.remove(item);
      else {
        const below: Move = [item.center[0], item.center[1], -50, 0];
        cache.get(item.id)!(below);
        rendered.set(item.id, below);
        shadows.hide(item);
        lastHeight.delete(item.id);
        if (item.label === "Alaturka tuvalet") {
          const material = (
            zone.children[0] as T.Mesh<T.BufferGeometry, T.ShaderMaterial>
          ).material;
          material.uniforms.openings.value[item.unit - 10].set(
            -100,
            -100,
            1,
            0,
          );
        }
      }
      if (item.mode === "rug") settle(item.unit, layout);
      dirty();
      return;
    }
    const pose = m ?? positionOf(item, layout);
    const actual = grounded(item, pose, layout);
    if (item === p) display = actual;
    for (const child of attached(item))
      apply(child, follow(item, child, actual));
    if (isCopy(item)) {
      clones.move(item, actual);
      if (item.mode === "rug")
        settle(item.unit, { ...layout, [item.id]: pose });
      dirty();
      return;
    }
    rendered.set(item.id, actual);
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
    ticket++;
    cancel();
    pending = undefined;
    free = false;
    library = false;
    reason = "";
    p = undefined;
    invalid = false;
    update();
  }
  // A layout action (including all accessories on a moving table) is one
  // undo entry, one autosave and one visible update.
  function change(changes: Change[], back = false) {
    layout = { ...layout };
    for (const entry of changes) {
      const m = back ? entry.from : entry.to;
      if (m) layout[entry.p.id] = m;
      else delete layout[entry.p.id];
    }
    for (const entry of changes) apply(entry.p, layout[entry.p.id]);
    const first = changes[0].p;
    pending = undefined;
    free = false;
    p =
      first.unit === unit() &&
      !hidden(first, layout) &&
      (!isCopy(first) || layout[first.id])
        ? first
        : undefined;
    invalid = false;
    reason = "";
    update();
    save(layout);
  }
  function record(changes: Change[]) {
    // Refuse an unsupported dependent item before writing a broken draft.
    const next = { ...layout };
    for (const { p: item, to } of changes) {
      if (to) next[item.id] = to;
      else delete next[item.id];
    }
    if (!validLayout(next) || JSON.stringify(next).length > 59500) {
      const large = JSON.stringify(next).length > 59500;
      for (const { p: item } of changes) apply(item, layout[item.id]);
      if (pending) {
        pending = undefined;
        p = undefined;
      }
      invalid = true;
      reason = large
        ? "Kayıt dolu · Birkaç kopyayı kaldır"
        : "Bu konumda aksesuarlar sığmıyor";
      update();
      return;
    }
    past.push(changes);
    if (past.length > 40) past.shift();
    future.length = 0;
    change(changes);
  }
  function planKitchen() {
    if (!p || !active || !kitchenItem(p)) return;
    const { cabinet, opposite, fridge, slot } = kitchenPositions(p.unit);
    const boiler = childrenOf.get(cabinet.id)![0];
    const switchPiece = items.find(
      (q) => q.unit === cabinet.unit && q.label === "Kombi şalteri",
    )!;
    const nx = cabinet.facing === 0 ? -1 : 1;
    const side: Move = [
      Math.round((opposite[0] - nx * (0.304 - standOff(switchPiece))) * 1000) /
        1000,
      Math.round((opposite[1] + (opposite[1] < 10 ? 0.47 : -0.47)) * 1000) /
        1000,
      1.39,
      (cabinet.facing + 540 - switchPiece.facing) % 360,
    ];
    const next = {
      ...layout,
      [cabinet.id]: opposite,
      [fridge.id]: slot,
      [switchPiece.id]: side,
    };
    delete next[boiler.id];
    if (
      !fits(cabinet, opposite, next) ||
      !fits(fridge, slot, next) ||
      !fits(switchPiece, side, next)
    ) {
      reason = "Hedef dolu · Önce alanı boşalt";
      invalid = true;
      update();
      return;
    }
    cancel();
    record(
      [cabinet, fridge, boiler, switchPiece].map((q) => ({
        p: q,
        from: layout[q.id],
        to: next[q.id],
      })),
    );
  }
  function toggleGroup() {
    if (!p || isCopy(p)) return;
    const other =
      p.label === "Kombi dolabı" ? childrenOf.get(p.id)?.[0] : parentOf(p);
    if (!other) return;
    clear();
    p = other;
    lift();
  }
  function commit(m?: Move) {
    if (!p) return;
    const piece = p;
    if (
      !isCopy(piece) &&
      m &&
      m.every((v, i) => v === origin(piece)[i]) &&
      !parentOf(piece)
    )
      m = undefined;
    if (m && !fits(piece, m, layout)) {
      invalid = true;
      reason = "Buraya sığmıyor";
      update();
      return;
    }
    if (JSON.stringify(m) === JSON.stringify(layout[piece.id])) {
      invalid = false;
      reason = "";
      update();
      return;
    }
    const changes: Change[] = [{ p: piece, from: layout[piece.id], to: m }];
    for (const accessory of attached(piece)) {
      if (!layout[accessory.id]) continue;
      changes.push({
        p: accessory,
        from: layout[accessory.id],
        to: follow(piece, accessory, m ?? origin(piece)),
      });
    }
    record(changes);
  }
  function history(back: boolean) {
    if (pending) clear();
    else cancel();
    const entry = (back ? past : future).pop();
    if (!entry) return;
    (back ? future : past).push(entry);
    change(entry, back);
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
    const hit = ray.intersectObjects(group.children, true)[0];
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
    p =
      hit.object.userData.piece ??
      items.find(
        (item) =>
          item.unit === unit() &&
          item.ranges.some(
            ([k, start, count]) =>
              pass === k && index >= start && index < start + count,
          ),
      );
    if (p) {
      grab = {
        start: positionOf(p, layout),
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
    if (item.mode !== "wall" || free || parked(item, g.start)) {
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
    const mount: Move = [
      round(pt.x + nx * standOff(item) - ny * offset),
      round(pt.y + ny * standOff(item) + nx * offset),
      round(
        g
          ? z + pt.z - g.point.z
          : Math.max(
              item.size[2] / 2 + 0.051,
              Math.min(pt.z, 2.49 - item.size[2] / 2),
            ),
      ),
      (angle - item.facing + 360) % 360,
    ];
    // At a corner slide sideways along this face, never through an opening.
    if (!allowed(item, mount)) {
      for (let i = 1; i <= 12; i++)
        for (const sign of [-1, 1]) {
          const d = 0.02 * i * sign;
          const candidate: Move = [
            round(mount[0] + ny * d),
            round(mount[1] - nx * d),
            mount[2],
            mount[3],
          ];
          if (allowed(item, candidate) && fits(item, candidate, layout))
            return candidate;
        }
    }
    return mount;
  }
  function onTop(item: Piece, m: Move): Move | undefined {
    const support = supportAt(item, m[0], m[1], layout);
    if (support) return [m[0], m[1], support.z, m[3]];
  }
  function surfaceTarget(item: Piece): Move | undefined {
    const r = ray.ray;
    if (r.direction.z >= -0.01) return;
    const point = new T.Vector3();
    for (const z of surfaceHeights) {
      const dist = (z - r.origin.z) / r.direction.z;
      if (dist < 0 || dist > 7) continue;
      r.at(dist, point);
      const m = onTop(item, [
        Math.round(point.x * 1000) / 1000,
        Math.round(point.y * 1000) / 1000,
        0,
        turn,
      ]);
      if (
        !m ||
        Math.abs(
          m[2] -
            (item.label === "Ocak" ? item.center[2] - 0.9 : item.size[2] / 2) -
            z,
        ) > 0.001
      )
        continue;
      const h = new T.Vector3();
      if (
        !boxes.some(
          (b) => r.intersectBox(b, h) && r.origin.distanceTo(h) < dist - 0.01,
        )
      )
        return m;
    }
  }
  function reject(item: Piece, m?: Move) {
    if (!m || !allowed(item, m))
      return item.mode === "wall"
        ? "Düz bir duvar seç"
        : item.mode === "surface"
          ? "Tezgâh veya masa üstüne bak"
          : "Duvar sınırı · Biraz yaklaş";
    if (!fits(item, m, layout)) return "Başka eşya var · Boş alan seç";
    return "";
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
    const raw = target(p, grab, e);
    const m =
      raw &&
      (p.mode === "surface"
        ? (onTop(p, raw) ?? ([raw[0], raw[1], parkingZ(p), raw[3]] as Move))
        : magnet(p, raw));
    const message = reject(p, m),
      bad = !!message;
    if (invalid !== bad || reason !== message) {
      reason = message;
      invalid = bad;
      update();
    }
    grab.preview = bad ? undefined : m;
    apply(p, m ?? grab.start);
    show(m ?? grab.start);
    return true;
  }
  // Only commit on drop. Walking, looking and using the map never write a save.
  let carrying = false,
    snap = true,
    manual = false,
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
    if (p.mode === "wall" && !free) {
      const wall = wallTarget(p);
      if (
        wall &&
        (!canPark(p) ||
          !manual ||
          Math.hypot(wall[0] - pt.x, wall[1] - pt.y) <= reach + 0.28)
      )
        candidate = wall;
    } else if (p.mode === "surface" && !free) candidate = surfaceTarget(p);
    if (!candidate && (p.mode !== "wall" || canPark(p))) {
      const len = Math.hypot(dir.x, dir.y) || 1;
      const dx = dir.x / len,
        dy = dir.y / len;
      const top = p.mode === "ceiling";
      const distance = Math.min(
        !manual && canPark(p) && dir.z < -0.22 ? 6 : reach,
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
          canPark(p) ? parkingZ(p) : p.center[2],
          turn,
        ];
    }
    if (candidate && snap) candidate = magnet(p, candidate);
    if (
      candidate &&
      parked(p, candidate) &&
      !manual &&
      !fits(p, candidate, layout)
    ) {
      // A small chair or appliance in the line of sight should not block the
      // usable floor just in front of it. Stay on the near side of the wall.
      const dx = candidate[0] - pt.x,
        dy = candidate[1] - pt.y;
      const length = Math.hypot(dx, dy);
      for (let d = 0.12; d < Math.min(length - 0.35, 0.72); d += 0.12) {
        const test: Move = [
          Math.round((candidate[0] - (dx * d) / length) * 100) / 100,
          Math.round((candidate[1] - (dy * d) / length) * 100) / 100,
          candidate[2],
          turn,
        ];
        if (fits(p, test, layout)) {
          candidate = test;
          break;
        }
      }
    }
    const message = reject(p, candidate),
      bad = !!message;
    const changed =
      invalid !== bad ||
      reason !== message ||
      (!bad && candidate?.[3] !== hover?.[3]) ||
      !!hover === bad ||
      (!!candidate &&
        !!hover &&
        (parked(p, candidate) !== parked(p, hover) ||
          dimensions(p, hover)[0] !== dimensions(p, candidate)[0]));
    reason = message;
    invalid = bad;
    hover = bad ? undefined : candidate;
    // Never show a wire box alone. An invalid pose is visual only, and
    // automatically rolls back on cancel, loss of selection or a room change.
    if (candidate) apply(p, candidate);
    else apply(p, layout[p.id] ?? positionOf(p, layout));
    if (changed) update();
    show(candidate ?? positionOf(p, layout));
  }
  function lift(fromList = false) {
    if (!p || carrying) return;
    cancel();
    const m = positionOf(p, layout);
    display = grounded(p, m, layout);
    reason = "";
    reach = fromList
      ? 1.65
      : T.MathUtils.clamp(
          Math.hypot(m[0] - camera.position.x, m[1] - camera.position.y),
          1.15,
          5,
        );
    turn = m[3];
    snap = true;
    free = false;
    manual = false;
    carrying = true;
    invalid = false;
    update();
    preview(true);
  }
  function pickOrPlace() {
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
    manual = true;
    reach = T.MathUtils.clamp(reach + delta, 0.35, 7);
    preview(true);
    return true;
  }
  function rotate(by: number) {
    if (!p || grab || (p.mode === "wall" && !canPark(p))) return;
    if (p.mode === "wall" && carrying) free = true;
    if (carrying) {
      snap = false;
      turn = quarterTurn(hover?.[3] ?? turn, by);
      update();
      preview(true);
      return;
    }
    const [x, y, z, a] = positionOf(p, layout);
    commit([x, y, z, quarterTurn(a, by)]);
  }
  function openLibrary() {
    if (library) {
      library = false;
      update();
      return;
    }
    if (document.pointerLockElement) document.exitPointerLock();
    clear();
    library = true;
    update();
  }
  function park() {
    if (!p || !canPark(p)) return;
    if (!carrying) lift();
    free = !free;
    manual = false;
    if (free) reach = Math.min(reach, 1.65);
    preview(true);
    update();
  }
  async function add(id: string) {
    const source = lookup(id),
      target = unit();
    if (!source || !active || target < 10) return;
    const model = catalog.get(sourceId(source))!;
    const rotation = positionOf(source, layout)[3];
    clear();
    const request = ticket;
    if (!zones.has(model.unit)) {
      try {
        await ensure(model.unit);
      } catch {
        reason = "Model yüklenemedi";
        invalid = true;
        update();
        return;
      }
    }
    if (signal.aborted || ticket !== request || target !== unit() || !active)
      return;
    const token = Array.from(crypto.getRandomValues(new Uint8Array(6)), (n) =>
      n.toString(16).padStart(2, "0"),
    ).join("");
    p = pending = lookup(model.id + "~" + target + token)!;
    lift(true);
    turn = rotation;
    preview(true);
  }
  function duplicate() {
    if (p) void add(p.id);
  }
  function erase() {
    if (!p || !active) return;
    if (pending) {
      clear();
      return;
    }
    const item = p;
    cancel();
    const changes: Change[] = [];
    function drop(q: Piece) {
      const parent = parentOf(q);
      const keepMarker = !isCopy(q) || !!(parent && layout[parent.id]);
      changes.push({
        p: q,
        from: layout[q.id],
        to: keepMarker ? removed : undefined,
      });
    }
    drop(item);
    // A surface alone cannot support accessories once removed.
    for (const q of attached(item)) if (layout[q.id]) drop(q);
    for (const q of family(item))
      if (isCopy(item) && deleted(layout[q.id]))
        changes.push({ p: q, from: layout[q.id], to: undefined });
    record(changes);
  }
  function restore(id: string) {
    const item = lookup(id);
    if (!active || !item || item.unit !== unit() || !deleted(layout[id]))
      return;
    clear();
    record([{ p: item, from: removed, to: undefined }]);
  }
  function inventory() {
    return [...items, ...copies(layout)].filter(
      (q) => q.unit === unit() && !hidden(q, layout),
    );
  }
  return {
    livePreview(): Layout | null {
      const candidate = hover ?? grab?.preview;
      return p && candidate && !invalid ? { ...layout, [p.id]: candidate } : null;
    },
    inScope(next:Layout, units:number[]){
      return Object.keys(next).every(key=>units.includes(lookup(key)?.unit??-1));
    },
    use: pickOrPlace,
    planKitchen,
    toggleGroup,
    openLibrary,
    inventory,
    add,
    duplicate,
    erase,
    restore,
    park,
    trash: () =>
      Object.keys(layout)
        .filter((id) => deleted(layout[id]))
        .map((id) => lookup(id)!)
        .filter((q) => q.unit === unit()),
    inspect(renderer: T.WebGLRenderer) {
      if (!p || !carrying || !display) return;
      const zone = zones.get(p.unit);
      if (zone)
        draw(
          renderer,
          zone,
          [p, ...attached(p)],
          display,
          hover?.[3] ?? turn,
          clones.active,
        );
    },
    preview,
    range,
    lift,
    position(item: Piece) {
      return item === p
        ? (hover ?? grab?.preview ?? positionOf(item, layout))
        : positionOf(item, layout);
    },
    select(id: string) {
      const item = lookup(id);
      if (!active || item?.unit !== unit() || hidden(item, layout)) return;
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
      if (!p || isCopy(p)) return;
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
      const touched = new Set([...Object.keys(layout), ...Object.keys(next)]);
      layout = next;
      for (const id of touched) apply(lookup(id)!, next[id]);
      for (const id of zones.keys()) settle(id, next);
      save = fn;
      update();
    },
    zone(id: number) {
      settle(id, layout);
      for (const [key, m] of Object.entries(layout)) {
        const item = lookup(key)!;
        if (item.unit === id) apply(item, m);
      }
    },
    key(e: KeyboardEvent) {
      if (!active) return;
      if (e.code === "Escape") clear();
      if (e.altKey || e.metaKey || e.ctrlKey) {
        if (e.code === "KeyZ" || e.code === "KeyY") {
          e.preventDefault();
          history(e.code === "KeyZ" && !e.shiftKey);
        }
        return;
      }
      if (!e.repeat && e.code === "KeyI") {
        openLibrary();
        return;
      }
      if (library) return;
      if (!e.repeat && e.code === "KeyC" && p) duplicate();
      if (!e.repeat && e.code === "KeyT" && carrying) park();
      if (!e.repeat && e.code === "Delete" && p) erase();
      if (!e.repeat && e.code === "KeyE") pickOrPlace();
      if (!e.repeat && e.code === "KeyQ") rotate(90);
      if (!e.repeat && e.code === "KeyK" && carrying) planKitchen();
      if (!e.repeat && e.code === "KeyG" && carrying) toggleGroup();
      if (!e.repeat && e.code === "KeyX") clear();
      if (
        !e.repeat &&
        e.code === "KeyF" &&
        "requestPointerLock" in canvas &&
        !document.pointerLockElement
      )
        canvas.requestPointerLock()?.catch(() => {});
      if (!e.repeat && e.code === "KeyR") rotate(-90);
    },
  };
}
