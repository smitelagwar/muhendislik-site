import * as ThreeRuntime from "three";
import type * as FullThree from "three/src/Three.js";
import type { Material, Object3D } from "three/src/Three.js";
import {
  ASSETS_BY_MODE, assetUrl, walker, walkStep,
  type Asset, type Manifest, type Mode, type Point2, type Room,
} from "./manifest";

const {
  ACESFilmicToneMapping, AmbientLight, Box3, Color, DirectionalLight, HemisphereLight,
  LoadingManager, Mesh, PerspectiveCamera, PMREMGenerator, Scene, SRGBColorSpace, Texture, Vector3, WebGLRenderer,
} = ThreeRuntime as unknown as typeof FullThree;

interface KaraGltfLoader {
  setMeshoptDecoder(decoder: unknown): KaraGltfLoader;
  parseAsync(bytes: ArrayBuffer, resourcePath: string): Promise<{ scene: Object3D }>;
}

// Runtime only: the add-ons' upstream declaration graph imports global WebGPU
// context overloads for the whole Next project, although this viewer uses WebGL.
// The DOM/CAD project's existing global types must stay unchanged.
/* eslint-disable @typescript-eslint/no-require-imports */
const GLTFLoader: new (manager: InstanceType<typeof LoadingManager>) => KaraGltfLoader =
  require("three/addons/loaders/GLTFLoader.js").GLTFLoader;
const RoomEnvironment: new () => InstanceType<typeof Scene> & { dispose(): void } =
  require("three/addons/environments/RoomEnvironment.js").RoomEnvironment;
const MeshoptDecoder: unknown = require("three/addons/libs/meshopt_decoder.module.js").MeshoptDecoder;
/* eslint-enable @typescript-eslint/no-require-imports */

type Quality = "otomatik" | "akici" | "detayli";
type Facing = { x: number; z: number; yaw: number };
type Events = {
  progress: (n: number) => void;
  frame: (facing: Facing) => void;
  failure: (message: string) => void;
};

const EYE = 1.64;
const TAU = Math.PI * 2;
const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));
const wrapAngle = (n: number) => Math.atan2(Math.sin(n), Math.cos(n));
const hash = /^[0-9a-f]{64}$/;

function disposeTree(root: Object3D) {
  const materials = new Set<Material>();
  const textures = new Set<InstanceType<typeof Texture>>();
  root.traverse((node) => {
    if (!(node instanceof Mesh)) return;
    node.geometry.dispose();
    (Array.isArray(node.material) ? node.material : [node.material]).forEach((m) => materials.add(m));
  });
  for (const m of materials) {
    for (const value of Object.values(m)) if (value instanceof Texture) textures.add(value);
    m.dispose();
  }
  for (const t of textures) t.dispose();
}

async function modelBytes(asset: Asset, signal: AbortSignal, progress: (loaded: number) => void) {
  const response = await fetch(assetUrl(asset), { signal, credentials: "same-origin", redirect: "error" });
  if (!response.ok || !response.body) throw Error("Sahne dosyası yüklenemedi.");
  const buffer = new Uint8Array(asset.bytes);
  const reader = response.body.getReader();
  let offset = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (offset + value.byteLength > buffer.length) throw Error("Sahne dosyası beklenenden büyük.");
      buffer.set(value, offset);
      offset += value.byteLength;
      progress(offset);
    }
  } finally {
    await reader.cancel().catch(() => {});
    reader.releaseLock();
  }
  signal.throwIfAborted();
  if (offset !== buffer.length || !hash.test(asset.sha256) || !globalThis.crypto?.subtle) {
    throw Error("Sahne dosyasının bütünlüğü doğrulanamadı.");
  }
  const digest = await crypto.subtle.digest("SHA-256", buffer);
  const actual = Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
  if (actual !== asset.sha256) throw Error("Sahne dosyasının bütünlüğü doğrulanamadı.");
  return buffer.buffer;
}

export async function createWalk(
  canvas: HTMLCanvasElement,
  stick: HTMLDivElement,
  manifest: Manifest,
  mode: Mode,
  initial: Room,
  signal: AbortSignal,
  events: Events,
) {
  const scene = new Scene();
  const altMode = mode !== "normal";
  scene.background = new Color(altMode ? "#b1b6b7" : "#bcc7cf");
  const manager = new LoadingManager();
  manager.setURLModifier((url) => {
    if (url.startsWith("blob:") || url.startsWith("data:")) return url;
    throw Error("Sahne haricî kaynaktan veri yükleyemez.");
  });
  const loader = new GLTFLoader(manager).setMeshoptDecoder(MeshoptDecoder);
  const assetNames = ASSETS_BY_MODE[mode];
  const total = assetNames.reduce((sum, name) => sum + manifest.assets[name].bytes, 0);
  const loaded = new Map<string, number>();
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = altMode ? 1.03 : 1.07;
  let environmentTarget: ReturnType<InstanceType<typeof PMREMGenerator>["fromScene"]> | undefined;
  let disposed = false;
  let frame = 0;
  let reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const canStand = walker(manifest.triangles, mode === "normal" ? manifest.obstacles : [], true);
  const opts = { signal };
  const resize = new ResizeObserver(() => reflow());
  const cleanup = () => {
    if (disposed) return;
    disposed = true;
    cancelAnimationFrame(frame);
    resize.disconnect();
    disposeTree(scene);
    environmentTarget?.dispose();
    renderer.dispose();
  };
  signal.addEventListener("abort", cleanup, { once: true });
  try {
    await Promise.all(assetNames.map(async (name) => {
      const bytes = await modelBytes(manifest.assets[name], signal, (n) => {
        loaded.set(name, n);
        events.progress(Math.floor(94 * [...loaded.values()].reduce((a, b) => a + b, 0) / total));
      });
      signal.throwIfAborted();
      const { scene: layer } = await loader.parseAsync(bytes, "");
      if (signal.aborted || disposed) {
        disposeTree(layer);
        signal.throwIfAborted();
        return;
      }
      let meshes = 0;
      layer.traverse((o) => { if (o instanceof Mesh && o.geometry.getAttribute("position")?.count > 2) meshes++; });
      if (!meshes || new Box3().setFromObject(layer).isEmpty()) {
        disposeTree(layer);
        throw Error("Sahne katmanı boş.");
      }
      scene.add(layer);
    }));
  } catch (e) {
    cleanup();
    throw e;
  }
  signal.throwIfAborted();

  const ambient = new HemisphereLight("#d4e6fb", "#b0a396", altMode ? 2.3 : 1.14);
  const sun = new DirectionalLight("#ffead4", altMode ? 1.6 : 2.2);
  sun.position.set(-7, 8, 4);
  scene.add(ambient, sun);
  if (!altMode) {
    // Local neutral fill/reflections: no HDR fetch or changing the authored material color.
    const studio = new RoomEnvironment();
    const pmrem = new PMREMGenerator(renderer);
    environmentTarget = pmrem.fromScene(studio, .05, .1, 100);
    studio.dispose();
    pmrem.dispose();
    scene.environment = environmentTarget.texture;
    scene.environmentIntensity = .92;
    const fill = new DirectionalLight("#e0e9ff", .47);
    fill.position.set(5, 4, -5);
    scene.add(fill, new AmbientLight("#fff3e7", .28));
  }

  const eye = new PerspectiveCamera(63, 1, .035, 150);
  const euler = eye.rotation;
  euler.order = "YXZ";
  const aim = new Vector3();
  let feet: Point2 = [initial.spawn[0], initial.spawn[2]];
  let groundY = initial.spawn[1], yaw = 0, pitch = 0, targetYaw = 0, targetPitch = 0;
  let speed = 1;
  let paused = false, invalidated = true;
  let quality: Quality = "otomatik", scale = 1, last = performance.now(), nextReport = 0;
  let slowFrames = 0, recoverFrames = 0;
  let look: { id: number; x: number; y: number } | undefined;
  let joystick: { id: number; x: number; y: number; dx: number; dy: number } | undefined;
  const keys = new Set<string>();
  const moveCodes = new Set(["KeyW", "KeyA", "KeyS", "KeyD", "KeyQ", "KeyE", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"]);
  const pressed = (...codes: string[]) => codes.some((c) => keys.has(c));
  const stop = () => {
    keys.clear();
    look = undefined;
    joystick = undefined;
    stick.style.setProperty("--x", "0px");
    stick.style.setProperty("--y", "0px");
  };

  let qaFov: number | undefined;
  let transition: { from: Point2; to: Point2; t: number; time: number } | undefined;
  function go(room: Room, animate = false) {
    const next: Point2 = [room.spawn[0], room.spawn[2]];
    if (!canStand(next)) return false;
    const dx = next[0] - feet[0], dz = next[1] - feet[1];
    const distance = Math.hypot(dx, dz);
    const straight = animate && !reduceMotion && distance > .15 && distance < 2.2 &&
      Math.abs(groundY - room.spawn[1]) < .025 &&
      Array.from({ length: Math.ceil(distance / .035) }, (_, i) => (i + 1) / Math.ceil(distance / .035))
        .every((a) => canStand([feet[0] + dx * a, feet[1] + dz * a]));
    transition = straight ? { from: feet, to: next, t: 0, time: .42 } : undefined;
    if (!transition) feet = next;
    groundY = room.spawn[1];
    aim.fromArray(room.lookAt).sub(eye.position.set(next[0], groundY + EYE, next[1]));
    targetYaw = Math.atan2(-aim.x, -aim.z);
    targetPitch = Math.atan2(aim.y, Math.hypot(aim.x, aim.z));
    if (!transition) { yaw = targetYaw; pitch = targetPitch; }
    invalidated = true;
    stop();
    return true;
  }

  function reflow() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h || disposed) return;
    const pixelBudget = quality === "akici" ? 1_200_000 : quality === "detayli" ? 3_250_000 : 2_050_000;
    const maxDpr = quality === "akici" ? 1.1 : quality === "detayli" ? 2 : 1.6;
    renderer.setPixelRatio(clamp(Math.min(devicePixelRatio, maxDpr, Math.sqrt(pixelBudget / (w * h))) * scale, .62, 2));
    renderer.setSize(w, h, false);
    eye.aspect = w / h;
    eye.fov = qaFov ?? (w < h ? 75 : 63);
    eye.updateProjectionMatrix();
    invalidated = true;
  }

  function view() {
    eye.position.set(feet[0], groundY + EYE, feet[1]);
    euler.set(pitch, yaw, 0);
    renderer.render(scene, eye);
    invalidated = false;
  }

  function tick(now: number) {
    if (disposed) return;
    frame = requestAnimationFrame(tick);
    const uncapped = (now - last) / 1000;
    const dt = clamp(uncapped, 0, .055);
    last = now;
    if (document.hidden) return;
    let moving = false;
    if (transition) {
      transition.t += dt / transition.time;
      const progress = Math.min(1, transition.t);
      const smooth = progress * progress * (3 - 2 * progress);
      const { from, to } = transition;
      feet = [from[0] + (to[0] - from[0]) * smooth, from[1] + (to[1] - from[1]) * smooth];
      if (progress === 1) transition = undefined;
      moving = true;
    }
    if (!paused && !transition) {
      if (pressed("KeyQ", "KeyE")) targetYaw += (Number(pressed("KeyQ")) - Number(pressed("KeyE"))) * dt * 1.4;
      const side = Number(pressed("KeyD", "ArrowRight")) - Number(pressed("KeyA", "ArrowLeft")) + (joystick?.dx ?? 0);
      const ahead = Number(pressed("KeyW", "ArrowUp")) - Number(pressed("KeyS", "ArrowDown")) - (joystick?.dy ?? 0);
      if (side || ahead) {
        const distance = 1.60 * speed * dt / Math.max(1, Math.hypot(side, ahead));
        const c = Math.cos(yaw), s = Math.sin(yaw);
        const next = walkStep(feet, (side * c - ahead * s) * distance, (-side * s - ahead * c) * distance, canStand);
        moving = next[0] !== feet[0] || next[1] !== feet[1];
        feet = next;
      }
    }
    const dy = wrapAngle(targetYaw - yaw), dp = targetPitch - pitch;
    if (Math.abs(dy) > .0004 || Math.abs(dp) > .0004) {
      const mix = reduceMotion ? 1 : 1 - Math.exp(-24 * dt);
      yaw = (yaw + dy * mix) % TAU;
      pitch += dp * mix;
      moving = true;
    }
    if (moving && quality === "otomatik") {
      slowFrames = uncapped > .027 ? slowFrames + 1 : Math.max(0, slowFrames - 1);
      recoverFrames = uncapped < .0175 ? recoverFrames + 1 : 0;
      if (slowFrames >= 18 && scale > .66) {
        scale = Math.max(.65, scale - .14);
        slowFrames = 0;
        reflow();
      } else if (recoverFrames >= 210 && scale < .99) {
        scale = Math.min(1, scale + .08);
        recoverFrames = 0;
        reflow();
      }
    }
    if (invalidated || moving) {
      view();
      if (now >= nextReport) {
        events.frame({ x: feet[0], z: feet[1], yaw });
        nextReport = now + 120;
      }
    }
  }

  canvas.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    events.failure("WebGL bağlantısı kesildi. Sahneyi yeniden açabilirsin.");
  }, opts);
  window.addEventListener("blur", stop, opts);
  document.addEventListener("visibilitychange", stop, opts);
  motion.addEventListener("change", (e) => { reduceMotion = e.matches; }, opts);
  canvas.addEventListener("keydown", (e) => {
    if (paused || !moveCodes.has(e.code) || e.ctrlKey || e.altKey || e.metaKey) return;
    e.preventDefault();
    keys.add(e.code);
  }, opts);
  window.addEventListener("keyup", (e) => { keys.delete(e.code); }, opts);
  canvas.addEventListener("pointerdown", (e) => {
    if (paused || look || e.button !== 0) return;
    if (e.pointerType !== "touch") canvas.focus({ preventScroll: true });
    canvas.setPointerCapture(e.pointerId);
    look = { id: e.pointerId, x: e.clientX, y: e.clientY };
  }, opts);
  canvas.addEventListener("pointermove", (e) => {
    if (paused || !look || e.pointerId !== look.id) return;
    targetYaw = (targetYaw - (e.clientX - look.x) * .0035) % TAU;
    targetPitch = clamp(targetPitch - (e.clientY - look.y) * .0040, -1.25, 1.25);
    look.x = e.clientX;
    look.y = e.clientY;
  }, opts);
  const stopLook = (e: PointerEvent) => { if (look?.id === e.pointerId) look = undefined; };
  canvas.addEventListener("pointerup", stopLook, opts);
  canvas.addEventListener("pointercancel", stopLook, opts);
  canvas.addEventListener("lostpointercapture", stopLook, opts);
  canvas.addEventListener("blur", stop, opts);

  stick.addEventListener("pointerdown", (e) => {
    if (paused || joystick || e.button !== 0) return;
    e.preventDefault();
    stick.setPointerCapture(e.pointerId);
    const r = stick.getBoundingClientRect();
    joystick = { id: e.pointerId, x: r.left + r.width / 2, y: r.top + r.height / 2, dx: 0, dy: 0 };
  }, opts);
  stick.addEventListener("pointermove", (e) => {
    if (paused || !joystick || joystick.id !== e.pointerId) return;
    const dx = e.clientX - joystick.x, dy = e.clientY - joystick.y;
    const range = Math.max(31, Math.hypot(dx, dy));
    joystick.dx = dx / range;
    joystick.dy = dy / range;
    stick.style.setProperty("--x", (joystick.dx * 27) + "px");
    stick.style.setProperty("--y", (joystick.dy * 27) + "px");
  }, opts);
  const stopStick = (e: PointerEvent) => {
    if (joystick?.id !== e.pointerId) return;
    joystick = undefined;
    stick.style.setProperty("--x", "0px");
    stick.style.setProperty("--y", "0px");
  };
  stick.addEventListener("pointerup", stopStick, opts);
  stick.addEventListener("pointercancel", stopStick, opts);
  stick.addEventListener("lostpointercapture", stopStick, opts);

  if (!go(initial)) throw Error("Oda yürüyüş alanına bağlanamadı.");
  resize.observe(canvas);
  reflow();
  view();
  events.frame({ x: feet[0], z: feet[1], yaw });
  events.progress(100);
  frame = requestAnimationFrame(tick);
  return {
    go,
    pause(next: boolean) { paused = next; if (paused) stop(); },
    setSpeed(next: number) { speed = clamp(next, .65, 1.65); },
    setQuality(next: Quality) { if (quality === next) return; quality = next; scale = 1; reflow(); },
    setMasonry(show: boolean) {
      let hidden = 0;
      scene.traverse((node) => {
        if (node.userData.karaPhase === "construction" && node.userData.karaLayer === "masonry") {
          node.visible = show;
          if (!show) hidden++;
        }
      });
      canvas.dataset.karaMasonry = String(show);
      canvas.dataset.karaMasonryHidden = String(hidden);
      invalidated = true;
    },
    qaView(from: [number, number, number], target: [number, number, number], fov: number) {
      if (process.env.NODE_ENV !== "development") return;
      stop();
      transition = undefined;
      feet = [from[0], from[2]];
      groundY = from[1] - EYE;
      qaFov = fov;
      aim.fromArray(target).sub(eye.position.set(...from));
      yaw = targetYaw = Math.atan2(-aim.x, -aim.z);
      pitch = targetPitch = Math.atan2(aim.y, Math.hypot(aim.x, aim.z));
      reflow();
      view();
    },
    inspect(position: [number, number, number]) {
      aim.fromArray(position).sub(eye.position);
      targetYaw = Math.atan2(-aim.x, -aim.z);
      targetPitch = clamp(Math.atan2(aim.y, Math.hypot(aim.x, aim.z)), -1.25, 1.25);
      invalidated = true;
    },
  };
}
export type Walking = Awaited<ReturnType<typeof createWalk>>;
