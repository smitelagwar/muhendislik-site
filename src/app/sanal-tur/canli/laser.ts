import * as T from "three/src/Three.js";
import type { Tour } from "../tour";
import { nearest } from "./hit-test";

export type Laser = { world: [number, number, number]; roomId: number; poseSeq: number };
export function laserLayer(app: Tour, canvas: HTMLCanvasElement) {
  const active = new Map<string, () => void>();
  const last = new Map<string, number>();
  const { camera, scene } = app.projection();
  function target(x: number, y: number, poseSeq: number): Laser | undefined {
    const hit = nearest(canvas, camera, scene, x, y);
    if (hit) return { world: hit.world, roomId: app.cameraState().roomId, poseSeq };
  }
  function show(sender: string, label: string, p: Laser, current: number) {
    const now = performance.now();
    if (
      p.roomId !== app.cameraState().roomId ||
      p.poseSeq > current ||
      current - p.poseSeq > 15 ||
      now - (last.get(sender) ?? -Infinity) < 120
    )
      return;
    last.set(sender, now);
    active.get(sender)?.();
    const badge = document.createElement("canvas");
    badge.width = 256;
    badge.height = 96;
    const ctx = badge.getContext("2d")!;
    ctx.textAlign = "center";
    ctx.font = "bold 25px system-ui";
    ctx.fillStyle = "#132330";
    ctx.fillRect(0, 0, 256, 36);
    ctx.fillStyle = "white";
    ctx.fillText(label.slice(0, 18), 128, 27, 246);
    ctx.strokeStyle = "#ff5722";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(128, 48, 10, 0, 2 * Math.PI);
    ctx.stroke();
    const map = new T.CanvasTexture(badge);
    const sprite = new T.Sprite(new T.SpriteMaterial({ map, depthTest: true, depthWrite: false }));
    sprite.position.set(...p.world);
    sprite.position.lerp(camera.position, 0.003);
    sprite.scale.set(0.64, 0.24, 1);
    scene.add(sprite);
    app.redraw();
    const clear = () => {
      clearTimeout(timer);
      scene.remove(sprite);
      map.dispose();
      sprite.material.dispose();
      active.delete(sender);
      app.redraw();
    };
    const timer = setTimeout(clear, 2000);
    active.set(sender, clear);
  }
  return {
    target,
    show,
    clear: () => {
      for (const stop of active.values()) stop();
      last.clear();
    },
  };
}
