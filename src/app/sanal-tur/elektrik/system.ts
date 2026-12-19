import * as T from "three/src/Three.js";
import { conflict, type Phase } from "./evidence";
export type Device = [
  number,
  number,
  string,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
];
export type Layout = { objects: Device[]; paths: number[][]; runs: number[][] };
export const names: Record<string, string> = {
  switch: "Anahtar",
  double: "Komütatör",
  socket: "Priz",
  dish: "Bulaşık makinesi",
  oven: "Fırın",
  wash: "Çamaşır makinesi",
  data: "TV · CAT6",
  fiber: "TV · CAT6 · Fiber",
  panel: "Daire panosu",
  dtk: "Zayıf akım kutusu",
  J: "J · Tavan çıkışı",
  C: "C · Armatür",
  B: "B · Balkon",
  N: "N · Salon armatürü",
  H: "Hol · Hareket sensörlü",
  shaft: "Asansör boşluğu · B-40W",
};
export const boards: Record<number, string> = {
  10: "T7",
  11: "T8",
  12: "T9",
  13: "T10",
  14: "T11",
  15: "T12",
};
export const middle = (u: number) => u === 12 || u === 15;
export function title(u: number, i: number) {
  if (i === 11) return "Zayıf akım";
  if (!i) return "Tüm hatlar";
  if (i === 1 || i === (middle(u) ? 8 : 6)) return "Aydınlatma";
  return (
    (middle(u)
      ? ({ 4: names.dish, 5: names.oven, 6: names.wash } as Record<
          number,
          string
        >)
      : ({ 5: names.wash, 8: names.oven, 9: names.dish } as Record<
          number,
          string
        >))[i] || "Priz"
  );
}
export function color(u: number, i: number) {
  return i === 11
    ? "#19c6b7"
    : title(u, i) === "Aydınlatma"
      ? "#ffb51f"
      : title(u, i) === "Priz"
        ? "#3898ff"
        : "#ff623e";
}
export const descr = (o: Device) =>
  [boards[o[0]], o[1] && o[1] !== 11 ? "L" + o[1] : "", names[o[2]]]
    .filter(Boolean)
    .join(" · ");
export async function mount(
  scene: T.Scene,
  signal: AbortSignal,
  rooms: { label: string }[],
) {
  const res = await fetch("/selvi-santiye/elektrik.json", { signal });
  if (!res.ok) throw Error("Elektrik planı");
  const data: Layout = await res.json();
  signal.throwIfAborted();
  const root = new T.Group(),
    trace = new T.Group();
  scene.add(root, trace);
  root.scale.setScalar(0.01);
  trace.scale.setScalar(0.01);
  const light = new T.DirectionalLight(0xfff1df, 1.7);
  light.position.set(4, -7, 10);
  root.add(light, new T.HemisphereLight(0xfffbf1, 0xdecab8, 1.85));
  const cube = new T.BoxGeometry(),
    round = new T.CylinderGeometry(0.5, 0.5, 1, 14),
    pin = new T.OctahedronGeometry(0.5);
  const solid = new T.MeshStandardMaterial({ roughness: 0.64 }),
    glow = new T.MeshBasicMaterial();
  const temp = new T.Object3D(),
    up = new T.Vector3(0, 1, 0);
  type Part = { matrix: T.Matrix4; c: T.Color; o: Device };
  // Phase mask: 1 = exposed ceiling outlet, 2 = rough-in, 4 = finished hardware.
  const groups = new Map<number, Map<T.BufferGeometry, Part[]>>();
  let mask = 2;
  let o: Device;
  const V = (x: number, y: number, z: number) => new T.Vector3(x, y, z);
  function part(
    g: T.BufferGeometry,
    c: string,
    sx: number,
    sy: number,
    sz: number,
  ) {
    temp.scale.set(sx, sy, sz);
    temp.updateMatrix();
    let group = groups.get(mask);
    if (!group) groups.set(mask, (group = new Map()));
    if (!group.has(g)) group.set(g, []);
    group.get(g)!.push({ matrix: temp.matrix.clone(), c: new T.Color(c), o });
  }
  function pipe(a: T.Vector3, b: T.Vector3, d: number, c: string) {
    const v = b.clone().sub(a);
    if (v.length() < 0.01) return;
    temp.position.copy(a).lerp(b, 0.5);
    temp.quaternion.setFromUnitVectors(up, v.clone().normalize());
    part(round, c, d, v.length(), d);
  }
  const dark = "#202933",
    ivory = "#f2efe6",
    metal = "#66665e";
  const luminous = new T.SphereGeometry(0.5, 14, 10);
  for (o of data.objects) {
    const [u, i, k, x, y, z, n, m, , , , , top] = o;
    const col = color(u, i);
    const at = (s: number, h: number, a: number) =>
      V(x + m * s + n * a, y - n * s + m * a, h);
    function box(
      s: number,
      h: number,
      a: number,
      w: number,
      height: number,
      depth: number,
      c: string,
    ) {
      temp.position.copy(at(s, h, a));
      temp.rotation.set(0, 0, Math.atan2(-n, m));
      part(cube, c, w, depth, height);
    }
    function disc(
      s: number,
      h: number,
      a: number,
      d: number,
      len: number,
      c: string,
    ) {
      pipe(at(s, h, a), at(s, h, a + len), d, c);
    }
    mask = 2;
    if (conflict(o, rooms[o[8] - 1]?.label ?? "")) {
      // Educational diamond, not installed equipment. Never invent a mounting height
      // behind the countertop, refrigerator or tall cabinet.
      mask = 14;
      temp.position.copy(at(0, z + 14, 5));
      temp.rotation.set(0, 0, 0);
      part(pin, "#6fe6cd", 8, 8, 12);
      continue;
    }
    if (k === "shaft") {
      mask = 4;
      box(0, z, 2, 21, 14, 4, dark);
      box(0, z, 5, 18, 11, 5, "#fff1c7");
      continue;
    }
    if (!n && !m) {
      mask = 3;
      pipe(V(x, y, z), V(x, y, z - 2.7), 6.8, "#aab0a7");
      pipe(V(x, y, z - 2.7), V(x, y, z - 3.15), 4.6, dark);
      mask = 4;
      const stem = k === "N" ? 26 : k === "J" ? 16 : 4;
      pipe(V(x, y, z), V(x, y, z - 3), 13, dark);
      pipe(V(x, y, z - 2), V(x, y, z - stem), 1.1, "#37332a");
      pipe(V(x, y, z - stem), V(x, y, z - stem - 4), 6.5, ivory);
      if (k === "N")
        pipe(V(x, y, z - stem - 4), V(x, y, z - stem - 5), 24, dark);
      for (let j = 0; j < (k === "N" ? 3 : 1); j++) {
        const t = (j * 2 * Math.PI) / 3,
          r = k === "N" ? 8 : 0;
        temp.position.set(
          x + r * Math.cos(t),
          y + r * Math.sin(t),
          z - stem - 7,
        );
        temp.rotation.set(0, 0, 0);
        const size = stem === 4 ? 19 : 8;
        part(luminous, "#fff3cc", size, size, stem === 4 ? 6 : 10);
      }
      continue;
    }
    if (k === "panel" || k === "dtk") {
      const main = k === "panel",
        w = main ? 39 : 32,
        h = main ? 35 : 39;
      mask = 6;
      box(0, z, 4, w, h, 8, ivory);
      box(0, z, 8.2, w - 3, h - 3, 0.7, dark);
      for (let j = 0; j < (main ? 10 : 6); j++) {
        const a = (j - (main ? 4.5 : 2.5)) * (main ? 3 : 4);
        const tint = main
          ? color(u, j + 1)
          : j === 5
            ? "#79de6b"
            : color(u, 11);
        if (!(main && middle(u) && j === 9)) {
          // An equipment layout is illustrative, not a map of conduits in concrete.
          mask = 2;
          if (o[11] !== 6) pipe(at(a, z + h / 2, 2), at(a, top, 2), 1.72, tint);
          mask = 4;
          box(a, z + 1, 9, main ? 2.72 : 3.2, main ? 10 : 4, 1.5, ivory);
          box(a, z + 1, 10, 2, 2.8, 1.5, main ? "#282d31" : tint);
          box(a, z - 6, 9, 2.4, 1, 1, tint);
          if (!main)
            pipe(
              at(a, z + 3, 9),
              at(a * 0.55, z + 14, 9),
              0.75,
              j === 5 ? "#ffbd42" : tint,
            );
        }
      }
      mask = 4;
      box(0, z - 11, 9, 20, 3, 1, main ? ivory : metal);
      continue;
    }
    const weak = i === 11;
    const offsets = weak ? (k === "fiber" ? [-6.5, 0, 6.5] : [-4, 4]) : [0];
    if (o[11] !== 6)
      for (const [j, s] of offsets.entries()) {
        const tint = weak && j === 2 ? "#79de6b" : col;
        box(s, (top + z) / 2, 0.07, 2.75, top - z, 0.2, "#514840");
        pipe(at(s, z, 1.05), at(s, top, 1.05), 1.72, tint);
        for (let h = z + 20; h < top - 4; h += 53)
          box(s, h, 1.13, 2.5, 1.35, 2.1, metal);
      }
    // A socket symbol alone does not prove a junction box high on this wall.
    for (const s of offsets) {
      if (o[11] === 6) {
        // This is a location reference, not a chase or an embedded box in shear concrete.
        box(s, z, 0.55, 7.2, 7.2, 0.65, "#67736e");
        box(s, z, 1.0, 4.5, 0.9, 0.2, "#daebbb");
      } else {
        disc(s, z, 0, 7.4, 2.5, weak ? "#356063" : "#815546");
        disc(s, z, 2.5, 5.8, 0.25, "#24282b");
      }
    }
    mask = 4;
    const w = weak ? offsets.length * 7.5 : 8.8;
    box(0, z, 1.25, w + 0.6, 9.3, 2.5, dark);
    box(0, z, 2.85, w, 8.8, 1.5, ivory);
    box(0, z + 3.72, 3.68, w - 0.9, 0.45, 0.26, col);
    if (weak) {
      for (const [j, s] of offsets.entries()) {
        if (!j) {
          disc(s, z, 3.6, 3.2, 1, metal);
          disc(s, z, 4.6, 1, 0.26, dark);
        } else {
          box(s, z, 3.8, 4.6, 4.6, 0.6, j === 2 ? "#4ba65e" : metal);
          box(s, z, 4.1, 3.1, 2.8, 0.5, dark);
        }
      }
    } else if (k === "double" || k === "switch") {
      box(0, z, 3.7, 7, 6.8, 0.55, metal);
      for (const s of k === "double" ? [-1.73, 1.73] : [0])
        box(s, z, 4.2, s ? 3.23 : 6.5, 6.36, 0.9, ivory);
    } else {
      disc(0, z, 3.6, 5.9, 0.31, metal);
      disc(0, z, 3.91, 5.2, 0.28, "#d5d2c7");
      for (const s of [-1, 1]) disc(s, z, 4.18, 0.68, 0.25, dark);
    }
  }
  // The old horizontal 220 cm runs were nearest-neighbour guesses, not CAD routes.
  const meshes: T.InstancedMesh[] = [];
  for (const [phaseMask, batch] of groups)
    for (const [g, parts] of batch) {
      const inst = new T.InstancedMesh(
        g,
        g === luminous ? glow : solid,
        parts.length,
      );
      parts.forEach((p, i) => {
        inst.setMatrixAt(i, p.matrix);
        inst.setColorAt(i, p.c);
      });
      inst.userData.parts = parts;
      inst.userData.mask = phaseMask;
      inst.visible = !!(phaseMask & 2) && !(phaseMask & 8);
      inst.computeBoundingSphere();
      root.add(inst);
      meshes.push(inst);
    }
  // Only the 2D plan carries circuit edges. The 3D layer marks associated endpoints,
  // with normal depth testing: walls stop the highlight just as they stop sight.
  const ringGeometry = new T.TorusGeometry(1, 0.075, 8, 40);
  const ringMaterial = new T.MeshBasicMaterial({ color: 0xffffff });
  const marker = new T.Mesh(ringGeometry, ringMaterial);
  trace.add(marker);
  marker.visible = false;
  const faded = new T.Color("#434846"),
    mixed = new T.Color();
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let remaining = 0,
    radius = 12,
    activePhase: Phase = "rough";
  const off = new T.Matrix4().makeScale(0, 0, 0);
  function describe(o: Device) {
    const loc = conflict(o, rooms[o[8] - 1]?.label ?? "");
    if (loc) return descr(o) + " · Montaj değil / tefriş teyidi";
    if (!o[6] && !o[7] && activePhase !== "finish")
      return "Tavan çıkışı · Pafta " + o[2];
    if (o[11] === 6) return descr(o) + " · Perde yüzü / detay teyidi";
    if (
      activePhase === "rough" &&
      (o[6] || o[7]) &&
      !["panel", "dtk", "shaft"].includes(o[2])
    )
      return descr(o) + " · Sıva öncesi kasa";
    return descr(o);
  }
  function show(
    u: number,
    i: number,
    phase: Phase = "rough",
    selected?: Device,
  ) {
    activePhase = phase;
    const flag = phase === "slab" ? 1 : phase === "rough" ? 2 : 4;
    for (const mesh of meshes) {
      mesh.visible =
        !!(mesh.userData.mask & flag) &&
        (!(mesh.userData.mask & 8) || i === 11);
      if (!mesh.visible) continue;
      (mesh.userData.parts as Part[]).forEach((p, idx) => {
        const v = p.o,
          belongs =
            v[0] === u && (v[1] === i || (v[2] === "panel" && i !== 11));
        if (mesh.userData.mask & 8)
          mesh.setMatrixAt(idx, v[0] === u ? p.matrix : off);
        mesh.setColorAt(
          idx,
          !i || belongs ? p.c : mixed.copy(p.c).lerp(faded, 0.76),
        );
      });
      if (mesh.userData.mask & 8) mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }
    marker.visible = !!(
      selected &&
      (flag !== 1 || (!selected[6] && !selected[7]))
    );
    remaining = motion.matches ? 0 : 0.5;
    if (selected && marker.visible) {
      const [, , k, x, y, z, n, m] = selected;
      const pending = !!conflict(selected, rooms[selected[8] - 1]?.label ?? "");
      radius = k === "panel" || k === "dtk" ? 28 : pending ? 10 : 12;
      marker.position.set(
        x + n * 12,
        y + m * 12,
        z + (pending ? 14 : 0) - (n || m ? 0 : 4),
      );
      marker.quaternion.setFromUnitVectors(
        V(0, 0, 1),
        n || m ? V(n, m, 0) : V(0, 0, -1),
      );
      marker.scale.setScalar(radius);
      ringMaterial.color.set(color(u, i));
    }
  }
  function animate(dt: number) {
    if (!marker.visible || remaining <= 0) return false;
    remaining = motion.matches ? 0 : Math.max(0, remaining - dt);
    marker.scale.setScalar(radius * (1 + 0.65 * (remaining / 0.5) ** 2));
    return true;
  }
  signal.addEventListener(
    "abort",
    () => {
      scene.remove(root, trace);
      for (const mesh of meshes) mesh.dispose();
      for (const g of [round, cube, pin, luminous, ringGeometry]) g.dispose();
      ringMaterial.dispose();
      solid.dispose();
      glow.dispose();
    },
    { once: true },
  );
  return {
    data,
    show,
    animate,
    describe,
    pick(ray: T.Raycaster, max: number) {
      ray.far = Math.min(15, max + 0.006);
      const hit = ray.intersectObjects(
        meshes.filter((m) => m.visible),
        false,
      )[0];
      ray.far = Infinity;
      return hit
        ? (hit.object.userData.parts[hit.instanceId!].o as Device)
        : undefined;
    },
  };
}
