import * as T from "three/src/Three.js";
import type { Snapshot } from "../../../lib/canli-tur/document";
export function draw(scene: T.Scene, marks: Snapshot["annotations"]) {
  const group = new T.Group();
  const cleanup: Array<() => void> = [];
  for (const a of marks) {
    const color = { electrical: 0xffbb22, site: 0xf05a64, decor: 0x31dbcf }[
      a.layer
    ];
    const offset = new T.Vector3(...a.anchor.normal).multiplyScalar(0.008);
    const dot = new T.Mesh(
      new T.SphereGeometry(0.043),
      new T.MeshBasicMaterial({ color }),
    );
    dot.position.set(...a.anchor.world).add(offset);
    dot.userData.mark = true;
    group.add(dot);
    const badge = document.createElement("canvas");
    badge.width = 256;
    badge.height = 64;
    const ctx = badge.getContext("2d")!;
    ctx.fillStyle = "#122b39";
    ctx.fillRect(0, 0, 256, 64);
    ctx.fillStyle = "#" + color.toString(16).padStart(6, "0");
    ctx.font = "bold 39px system-ui";
    ctx.textAlign = "center";
    ctx.fillText(a.code, 128, 46, 244);
    const texture = new T.CanvasTexture(badge);
    const label = new T.Sprite(
      new T.SpriteMaterial({
        map: texture,
        depthTest: true,
        depthWrite: false,
      }),
    );
    label.position.copy(dot.position);
    label.position.z += 0.11;
    label.scale.set(0.32, 0.08, 1);
    group.add(label);
    cleanup.push(() => {
      label.material.dispose();
      texture.dispose();
    });
    cleanup.push(() => {
      dot.geometry.dispose();
      dot.material.dispose();
    });
    if (a.points) {
      const path = new T.BufferGeometry().setFromPoints(
        a.points.map((p) => new T.Vector3(...p).add(offset)),
      );
      const line = new T.Line(path, new T.LineBasicMaterial({ color }));
      group.add(line);
      cleanup.push(() => {
        path.dispose();
        line.material.dispose();
      });
    }
  }
  scene.add(group);
  return () => {
    scene.remove(group);
    cleanup.forEach((fn) => fn());
  };
}
