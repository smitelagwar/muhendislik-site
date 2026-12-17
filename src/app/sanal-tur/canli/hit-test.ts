import * as T from "three/src/Three.js";
import { walls } from "../layout-data";
import type { Snapshot } from "../../../lib/canli-tur/document";
export function nearest(
  canvas: HTMLCanvasElement,
  camera: T.PerspectiveCamera,
  scene: T.Scene,
  x: number,
  y: number,
) {
  const r = canvas.getBoundingClientRect(),
    w = Math.min(r.width, r.height * camera.aspect),
    h = w / camera.aspect;
  const ndc = new T.Vector2(
    ((x - r.left - r.width / 2) * 2) / w,
    ((r.top + r.height / 2 - y) * 2) / h,
  );
  if (Math.max(Math.abs(ndc.x), Math.abs(ndc.y)) > 1) return;
  const ray = new T.Raycaster();
  ray.setFromCamera(ndc, camera);
  const meshes: T.Object3D[] = [];
  scene.traverseVisible((o) => {
    if (o instanceof T.Mesh && !o.userData.mark) meshes.push(o);
  });
  const hit = ray.intersectObjects(meshes, false)[0];
  if (!hit) return;
  if(hit.distance>55)return;
  return {world:hit.point.toArray(),direction:ray.ray.direction};
}

export function hitTest(...args: Parameters<typeof nearest>) {
  const hit=nearest(...args);
  if(!hit)return;
  const {world,direction}=hit;
  for (const b of walls) {
    if (!world.every((v, i) => v >= b[i] - 0.003 && v <= b[i + 3] + 0.003)) continue;
    for (const axis of [0, 1])
      for (const sign of [-1, 1]) {
        const plane = b[axis + (sign > 0 ? 3 : 0)];
        if (
          Math.abs(world[axis] - plane) > 0.003 ||
          direction.getComponent(axis) * sign >= 0
        )
          continue;
        world[axis] = plane;
        const normal: [number, number, number] = [0, 0, 0];
        normal[axis] = sign;
        const faceKey = b.join(",") + "/" + (axis ? "y" : "x") + (sign > 0 ? "+" : "-");
        return {
          world,
          normal,
          faceKey,
          surface: "wall",
        } as Snapshot["annotations"][number]["anchor"];
      }
  }
}
