import * as T from "three/src/Three.js";
import { radians, type Move, type Piece } from "./layout-data";

// A second view of just the held triangles. Share GPU buffers, materials and
// textures with the walk-through, restoring the renderer before the next frame.
export function inspection() {
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.005, 40);
  camera.up.set(0, 0, 1);
  const mesh = new T.Mesh();
  mesh.frustumCulled = false;
  const size = new T.Vector2(),
    color = new T.Color();
  const look = new T.Vector3(),
    viewport = new T.Vector4(),
    scissor = new T.Vector4();
  return function draw(
    renderer: T.WebGLRenderer,
    group: T.Group,
    parts: Piece[],
    actual: Move,
    angle: number,
    clones: Map<string, T.Group>,
  ) {
    const p = parts[0];
    const radius = Math.hypot(...p.size) * 0.56;
    camera.zoom = 1 / radius;
    camera.updateProjectionMatrix();
    look.fromArray(actual);
    const t = radians(
      (p.mode === "wall" ? actual[3] : actual[3] - angle) + p.facing + 24,
    );
    camera.position
      .set(
        Math.cos(t) * 8,
        Math.sin(t) * 8,
        p.mode === "ceiling" ? -10 : p.mode === "rug" ? 12 : 2.6,
      )
      .add(look);
    camera.lookAt(look);
    renderer.getSize(size);
    renderer.getClearColor(color);
    renderer.getViewport(viewport);
    renderer.getScissor(scissor);
    const clear = renderer.autoClear,
      alpha = renderer.getClearAlpha(),
      clip = renderer.getScissorTest();
    const side = Math.floor(Math.min(194, size.x * 0.31, size.y * 0.31)),
      left = size.x - side - 16,
      bottom = size.y - side - (size.y < 520 ? 54 : 84);
    renderer.setViewport(left, bottom, side, side);
    renderer.setScissor(left, bottom, side, side);
    renderer.setScissorTest(true);
    renderer.autoClear = false;
    renderer.setClearColor(0x222824, 1);
    renderer.clear();
    try {
      if (clones.has(p.id)) {
        for (const part of parts) {
          const group = clones.get(part.id);
          if (group) renderer.render(group, camera);
        }
        return;
      }
      for (const pass of [0, 1]) {
        const source = group.children[pass] as T.Mesh;
        if (!source?.isMesh) continue;
        mesh.geometry = source.geometry;
        mesh.material = source.material;
        const { start, count } = mesh.geometry.drawRange;
        try {
          for (const part of parts)
            for (const [k, i, n] of part.ranges)
              if (k === pass) {
                mesh.geometry.setDrawRange(i * 3, n * 3);
                renderer.render(mesh, camera);
              }
        } finally {
          mesh.geometry.setDrawRange(start, count);
        }
      }
    } finally {
      renderer.setViewport(viewport);
      renderer.setScissor(scissor);
      renderer.setScissorTest(clip);
      renderer.autoClear = clear;
      renderer.setClearColor(color, alpha);
    }
  };
}
