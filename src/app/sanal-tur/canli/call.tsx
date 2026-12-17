import { useEffect, useRef, useState } from "react";
import { LiveRoom, type Peer } from "../../../lib/canli-tur/transport";
import type { Meeting } from "../../../lib/canli-tur/document";
import type { Tour } from "../tour";
import { validLayout } from "../layout-data";
import { laserLayer } from "./laser";

type Layer = Meeting["scope"]["layers"][number];
type Props = {
  app: Tour;
  canvas: HTMLCanvasElement;
  id: string;
  epoch: number;
  host: boolean;
  revision: number;
  doc: Meeting;
  layer: Layer;
  select: (l: Layer) => void;
  refresh: () => void;
  post: (path: string, body: unknown) => Promise<unknown>;
};
export function Call(props: Props) {
  const { app, canvas, id, epoch, host } = props;
  const current = useRef(props),
    room = useRef<LiveRoom | null>(null);
  const [status, setStatus] = useState("Bağlanıyor…"),
    [audio, setAudio] = useState("Ses kapalı"),
    [peers, setPeers] = useState<Peer[]>([]),
    [ready, setReady] = useState<Record<string, number>>({});
  const [attempt, retry] = useState(0);
  useEffect(() => {
    current.current = props;
  });
  useEffect(() => {
    let active = true,
      seq = 0,
      poseSeq = 0,
      localSeq = 0,
      last = "",
      lastSent = 0,
      rev = -1,
      preview = "",
      restore = 0;
    const names = new Map<string, string>(),
      laser = laserLayer(app, canvas);
    const abort = new AbortController(),
      signal = abort.signal;
    const base = () => ({ v: 1 as const, sessionId: id, epoch, seq: ++seq });
    function resetPreview() {
      clearTimeout(restore);
      app.editor.load(current.current.doc.after.layout, () => {});
      app.redraw();
    }
    function broadcast(force = false) {
      if (!host || !active) return;
      const camera = app.cameraState(),
        { revision, layer } = current.current;
      const key = JSON.stringify([{ ...camera, seq: 0 }, layer]);
      if (rev !== revision) {
        rev = revision;
        wire.send({ ...base(), type: "changed", revision });
        force = true;
      }
      if (force || key !== last || performance.now() - lastSent > 1500) {
        lastSent = performance.now();
        last = key;
        camera.seq = ++poseSeq;
        wire.send({ ...base(), type: "pose", camera, layer });
      }
      const layout = app.editor.livePreview(),
        next = JSON.stringify(layout);
      if (next !== preview) {
        preview = next;
        wire.send({ ...base(), type: "preview", layout, layer });
      }
    }
    const wire = new LiveRoom({
      sessionId: id,
      epoch,
      host: host
        ? (sessionStorage.getItem("host-" + id) ?? undefined)
        : undefined,
      post: (action, body) =>
        current.current.post("/" + id + "/" + action, body),
      onStatus: (s) => {
        if (active) setStatus(s);
      },
      onAudio: (s) => {
        if (active) setAudio(s);
      },
      onRevision: (r) => {
        if (active && r > current.current.revision) current.current.refresh();
      },
      onExit: (reason) => {
        if (active) {
          setStatus(reason);
          current.current.refresh();
        }
      },
      onPeers: (all) => {
        if (active) {
          setPeers(all);
          names.clear();
          for (const peer of all) names.set(peer.id, peer.username);
        }
      },
      onEvent: (sender, p) => {
        if (!active) return;
        const c = current.current;
        if (p.type === "sync") broadcast(true);
        if (p.type === "changed" && p.revision > c.revision) c.refresh();
        if (p.type === "ready" && host)
          setReady((old) =>
            old[sender] === p.revision ? old : { ...old, [sender]: p.revision },
          );
        if (p.type === "laser")
          laser.show(sender, names.get(sender) ?? "Katılımcı", p, poseSeq);
        if (p.type === "preview" && !host) {
          const layout = p.layout;
          if (layout === null) {
            resetPreview();
            return;
          }
          if (
            !validLayout(layout) ||
            !app.editor.inScope(layout, c.doc.scope.units)
          )
            return;
          clearTimeout(restore);
          app.editor.load(layout, () => {});
          app.redraw();
          restore = window.setTimeout(resetPreview, 2000);
        }
        if (p.type === "pose" && !host) {
          if (p.layer && c.doc.scope.layers.includes(p.layer))
            c.select(p.layer);
          const tick = ++localSeq;
          void app
            .follow({ ...p.camera, seq: tick })
            .then((ok) => {
              if (!active || !ok || tick !== localSeq) return;
              poseSeq = p.camera.seq;
              requestAnimationFrame(() =>
                requestAnimationFrame(() => {
                  if (active && !document.hidden && poseSeq === p.camera.seq)
                    wire.send({
                      ...base(),
                      type: "ready",
                      revision: current.current.revision,
                      poseSeq,
                    });
                }),
              );
            })
            .catch(() => {
              if (active) setStatus("Oda yüklenemedi");
            });
        }
      },
    });
    app.resetRemote();
    room.current = wire;
    function sync() {
      current.current.refresh();
      if (host) broadcast(true);
      else wire.send({ ...base(), type: "sync" });
    }
    function close() {
      if (!active) return;
      active = false;
      abort.abort();
      clearTimeout(restore);
      laser.clear();
      wire.disconnect();
      room.current = null;
    }
    window.addEventListener("pagehide", close, { signal });
    document.addEventListener(
      "visibilitychange",
      () => {
        if (!document.hidden) sync();
      },
      { signal },
    );
    window.addEventListener("online", sync, { signal });
    if (!host)
      canvas.addEventListener(
        "pointerdown",
        (e) => {
          if (!poseSeq) return;
          const hit = laser.target(e.clientX, e.clientY, poseSeq);
          if (!hit) return;
          laser.show("self", "Ben", hit, poseSeq);
          wire.send({ ...base(), type: "laser", ...hit });
        },
        { signal },
      );
    void wire
      .connect()
      .then(() => {
        if (!active) return;
        sync();
        const interval = setInterval(() => broadcast(), 1000 / 15);
        signal.addEventListener("abort", () => clearInterval(interval));
      })
      .catch(() => {
        if (active) setStatus("Bağlantı kurulamadı");
      });
    return close;
  }, [app, canvas, id, host, epoch, attempt]);
  function sound(task?: Promise<void>) {
    void task?.catch((e) =>
      setAudio(e instanceof Error ? e.message : "Ses başlatılamadı"),
    );
  }
  const mic = audio === "Mikrofon açık";
  return (
    <div>
      <span data-live-status>{status}</span> · {audio}
      <button onClick={() => sound(room.current?.listen())}>Sesi aç</button>
      <button
        aria-pressed={mic}
        onClick={() => sound(room.current?.microphone(!mic))}
      >
        {mic ? "Mikrofonu kapat" : "Mikrofonu aç"}
      </button>
      <button onClick={() => room.current?.leaveAudio()}>
        Sesli görüşmeden çık
      </button>
      <button onClick={() => retry((a) => a + 1)}>Yeniden bağlan</button>
      <details>
        <summary>Bağlantılar ({peers.length})</summary>
        {peers.map((p) => (
          <p key={p.id}>
            {p.username} ·{" "}
            {p.connected
              ? p.host
                ? "Mühendis"
                : ready[p.id] === props.revision
                  ? "Sahne hazır"
                  : "Bağlı"
              : "Bağlanıyor"}
            {host && (
              <button onClick={() => room.current?.mute(p.id, !p.muted)}>
                {p.muted ? "Susturmayı kaldır" : "Sustur"}
              </button>
            )}
          </p>
        ))}
      </details>
    </div>
  );
}
