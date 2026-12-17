import * as T from "three/src/Three.js";
import {
  dimensions,
  items,
  radians,
  type Move,
  type Piece,
} from "./layout-data";
import offsets from "./contact.json";
const depths: Record<string, number> = offsets;

// One transparent draw per apartment. Each contact patch follows its own object.
export function contacts(signal: AbortSignal) {
  const groups = new Map<number, T.InstancedMesh>();
  const slots = new Map<string, number>();
  const supports = new Map<string, T.Mesh>();
  const baseMaterial = new T.MeshStandardMaterial({
    color: 0x74685a,
    roughness: 0.84,
  });
  signal.addEventListener("abort", () => baseMaterial.dispose(), {
    once: true,
  });
  const matrix = new T.Matrix4();
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
    vertexShader: `varying vec2 q;
 void main(){q=(uv-.5)*2.;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 q;
 void main(){
 vec2 edge=max(abs(q)-vec2(.56),0.);
 float fade=1.-smoothstep(.03,.44,length(edge));
 gl_FragColor=vec4(.055,.032,.018,.43*fade);
 }`,
  });
  signal.addEventListener(
    "abort",
    () => {
      material.dispose();
      groups.forEach((g) => g.dispose());
    },
    { once: true },
  );
  function zone(id: number, group: T.Group) {
    if (!id || groups.has(id)) return;
    const pieces = items.filter(
      (p) =>
        p.unit === id &&
        (p.mode === "floor" || p.label === "Tablo") &&
        p.label !== "Alaturka tuvalet",
    );
    const mesh = new T.InstancedMesh(
      new T.PlaneGeometry(),
      material,
      pieces.length,
    );
    pieces.forEach((p, i) => {
      slots.set(p.id, i);
      mesh.setMatrixAt(i, new T.Matrix4().makeScale(0, 0, 0));
    });
    mesh.frustumCulled = false;
    mesh.renderOrder = -1;
    mesh.raycast = () => {};
    group.add(mesh);
    groups.set(id, mesh);
    for (const p of pieces) {
      const height = p.center[2] - depths[p.id] - 0.012;
      if (p.mode !== "floor" || height < 0.033) continue;
      const base = new T.Mesh(
        new T.BoxGeometry(p.size[0] * 0.89, p.size[1] * 0.89, height + 0.001),
        baseMaterial,
      );
      base.visible = false;
      base.raycast = () => {};
      group.add(base);
      supports.set(p.id, base);
    }
  }
  function move(p: Piece, [x, y, z, a]: Move) {
    const mesh = groups.get(p.unit),
      slot = slots.get(p.id);
    if (!mesh || slot === undefined) return;
    const [w, d, h] = dimensions(p, [x, y, z, a]);
    if (p.mode === "wall") {
      const r = radians(a + p.facing);
      matrix
        .makeRotationZ(r + Math.PI / 2)
        .multiply(new T.Matrix4().makeRotationX(Math.PI / 2));
      matrix.scale(new T.Vector3(Math.max(w, d) * 1.13, h * 1.11, 1));
      matrix.setPosition(
        x - Math.cos(r) * (depths[p.id] - 0.001),
        y - Math.sin(r) * (depths[p.id] - 0.001),
        z,
      );
    } else {
      matrix
        .makeRotationZ(radians(a))
        .scale(new T.Vector3(w * 1.15 + 0.09, d * 1.15 + 0.09, 1));
      const base = supports.get(p.id);
      if (base) {
        base.visible = x !== p.center[0] || y !== p.center[1] || a !== 0;
        base.position.set(x, y, (0.012 + z - depths[p.id]) / 2);
        base.rotation.z = radians(a);
      }
      matrix.setPosition(x, y, base ? 0.0129 : z - depths[p.id] + 0.0009);
    }
    mesh.setMatrixAt(slot, matrix);
    mesh.instanceMatrix.needsUpdate = true;
  }
  function hide(p: Piece) {
    const mesh = groups.get(p.unit),
      slot = slots.get(p.id);
    if (mesh && slot !== undefined) {
      mesh.setMatrixAt(slot, matrix.makeScale(0, 0, 0));
      mesh.instanceMatrix.needsUpdate = true;
    }
    const base = supports.get(p.id);
    if (base) base.visible = false;
  }
  return { zone, move, hide };
}
