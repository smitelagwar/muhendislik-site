import type { Tour } from "../tour";
import { receiver, type Transport } from "../../../lib/canli-tur/transport";
import { laserLayer } from "./laser";
export async function connectTours(
  app: Tour,
  canvas: HTMLCanvasElement,
  wire: Transport,
  sessionId: string,
  epoch: number,
  self: string,
  host: string,
  names: Map<string, string>,
  revision: () => number,
  sync: () => void,
  signal: AbortSignal,
) {
  let seq = 0,
    poseSeq = 0,
    last = "",
    lastAt = 0;
  const laser = laserLayer(app, canvas);
  const base = () => ({ v: 1 as const, sessionId, epoch, seq: ++seq });
  function broadcast(force = false) {
    if (self !== host || signal.aborted) return;
    const camera = app.cameraState();
    const key = JSON.stringify({ ...camera, seq: 0 });
    if (!force && last === key && performance.now() - lastAt < 2000) return;
    last = key;
    lastAt = performance.now();
    camera.seq = ++poseSeq;
    wire.send({ ...base(), type: "pose", camera });
  }
  const off = wire.onEvent(
    receiver(sessionId, epoch, host, new Set(names.keys()), (sender, p) => {
      if (sender === self || signal.aborted) return;
      if (p.type === "pose" && self !== host) {
        void app
          .follow(p.camera)
          .then((ok) => {
            if (!ok || signal.aborted) return;
            poseSeq = p.camera.seq;
            requestAnimationFrame(() => {
              if (!document.hidden && !signal.aborted && poseSeq === p.camera.seq)
                wire.send({ ...base(), type: "ready", revision: revision(), poseSeq });
            });
          })
          .catch(sync);
      }
      if (p.type === "laser") laser.show(sender, names.get(sender)!, p, poseSeq);
      if (p.type === "changed" && p.revision > revision()) sync();
      if (p.type === "sync") broadcast(true);
    }),
  );
  const close = () => {
    off();
    laser.clear();
    wire.disconnect();
  };
  signal.addEventListener("abort", close, { once: true });
  try {
    await wire.connect();
  } catch (e) {
    close();
    throw e;
  }
  if (signal.aborted) {
    close();
    return;
  }
  if (self === host) {
    const timer = setInterval(broadcast, 1000 / 15);
    signal.addEventListener("abort", () => clearInterval(timer), { once: true });
    broadcast(true);
  } else {
    wire.send({ ...base(), type: "sync" });
    canvas.addEventListener(
      "pointerdown",
      (e) => {
        const p = laser.target(e.clientX, e.clientY, poseSeq);
        if (!p || !poseSeq) return;
        laser.show(self, names.get(self) ?? "Ben", p, poseSeq);
        wire.send({ ...base(), type: "laser", ...p });
      },
      { signal },
    );
  }
  return () => {
    if (self === host && !signal.aborted)
      wire.send({ ...base(), type: "changed", revision: revision() });
  };
}
