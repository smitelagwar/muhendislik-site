import * as T from "three/src/Three.js";
import { fragment, skyFragment, vertex } from "./surfaces";
import { conflict } from "../elektrik/evidence";
import type { Room } from "../tour";

import beamBounds from "./beams.json";
const root = "/selvi-santiye/";
const tags = [
  "Betonarme",
  "Beton döşeme",
  "Bims · 20 cm",
  "Tuğla · 10 cm",
  "Lento",
  "Kiriş",
  "Betonarme perde",
  "Beton döşeme",
  "Tuğla parapet · 15 cm",
];
// Match only beam triangles. The original schedule restarts its numbering in K2.
// Split spans share a name and intersections can identify two beams.
function identify(kind: number, point: T.Vector3) {
  if (kind !== 5) return tags[kind] ?? "";
  const { x, y } = point;
  const names = (beamBounds as [string, number, number, number, number][])
    .filter(
      ([, a, b, c, d]) =>
        x >= a - 0.001 && x <= c + 0.001 && y >= b - 0.001 && y <= d + 0.001,
    )
    .map(([name]) => name);
  return names.length ? "Kiriş " + [...new Set(names)].join(" / ") : tags[5];
}
async function binary(path: string, signal: AbortSignal) {
  const res = await fetch(path, { signal });
  if (!res.ok || !res.body) throw Error(path);
  return new Response(
    res.body.pipeThrough(new DecompressionStream("gzip")),
  ).arrayBuffer();
}

export async function startWalk(
  canvas: HTMLCanvasElement,
  signal: AbortSignal,
  rooms: Room[],
  initial: Room,
  onRoom: (r: Room) => void,
  onMaterial: (label: string) => void,
  marker: HTMLElement,
  stick: HTMLElement,
  electric = false,
) {
  const loader = new T.TextureLoader();
  const mats: Record<string, { value: T.Texture }> = {};
  const maps = ["beton", "zemin", "bims", "kil"]
    .flatMap((n) => [n, n + "-n"])
    .concat(["isik", "horizon"]);
  const dispose = () =>
    Object.values(mats).forEach(({ value }) => value.dispose());
  signal.addEventListener("abort", dispose, { once: true });
  const [bytes, mask] = await Promise.all([
    binary(root + "kat.bin", signal),
    binary("/selvi/map.bin", signal),
    Promise.all(
      maps.map(async (id) => {
        const tex = await loader.loadAsync(
          id === "horizon" ? "/selvi/hillside.webp" : root + id + ".webp",
        );
        if (signal.aborted) {
          tex.dispose();
          return;
        }
        if (id === "isik") {
          tex.flipY = false;
          tex.generateMipmaps = false;
          tex.minFilter = T.LinearFilter;
        } else {
          tex.wrapS = T.RepeatWrapping;
          if (id !== "horizon") tex.wrapT = T.RepeatWrapping;
          tex.anisotropy = 4;
        }
        mats[id.replace("-n", "N")] = { value: tex };
      }),
    ),
  ]);
  signal.throwIfAborted();
  const grid = new Uint8Array(mask);
  if (grid.length !== 1190 * 590 || bytes.byteLength % 72)
    throw Error("Sahne verisi eksik");
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: "high-performance",
  });
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(65, 1, 0.027, 135);
  camera.up.set(0, 0, 1);
  const data = new T.InterleavedBuffer(new Float32Array(bytes), 6);
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.InterleavedBufferAttribute(data, 3, 0));
  geo.setAttribute("uv", new T.InterleavedBufferAttribute(data, 2, 3));
  geo.setAttribute("kind", new T.InterleavedBufferAttribute(data, 1, 5));
  geo.computeVertexNormals();
  const exposure = { value: 1.12 };
  const mat = new T.ShaderMaterial({
    vertexShader: vertex,
    fragmentShader: fragment,
    side: T.DoubleSide,
    uniforms: { ...mats, exposure },
  });
  const building = new T.Mesh(geo, mat);
  const sky = new T.Mesh(
    new T.SphereGeometry(80, 32, 18),
    new T.ShaderMaterial({
      uniforms: { horizon: mats.horizon },
      side: T.BackSide,
      depthWrite: false,
      vertexShader:
        "varying vec3 direction; void main(){direction=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: skyFragment,
    }),
  );
  scene.add(building, sky);
  const equipment = electric
    ? await import("../elektrik/system").then((m) =>
        m.mount(scene, signal, rooms),
      )
    : undefined;
  const ray = new T.Raycaster(),
    center = new T.Vector2();
  let { x, y, yaw } = initial,
    room = initial,
    pitch = -0.08,
    dirty = true,
    paused = false;
  let jx = 0,
    jy = 0,
    last = performance.now(),
    frame = 0,
    look = -1,
    joy = -1,
    px = 0,
    py = 0,
    bx = 0,
    by = 0,
    previous = "",
    lastPick = 0;
  const keys = new Set<string>(),
    opts = { signal };
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let aim:
    | {
        fromYaw: number;
        fromPitch: number;
        yaw: number;
        pitch: number;
        t: number;
      }
    | undefined;
  function reset() {
    keys.clear();
    jx = jy = 0;
    look = joy = -1;
    stick.style.display = "none";
  }
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(
      Math.min(devicePixelRatio, 2, Math.sqrt(3800000 / (w * h))),
    );
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = w < h ? 84 : 65;
    camera.updateProjectionMatrix();
    dirty = true;
  }
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();
  const at = (xx: number, yy: number) =>
    grid[Math.round(yy * 25) * 1190 + Math.round(xx * 25)] ?? 0;
  function move(dx: number, dy: number) {
    aim = undefined;
    const count = Math.ceil(Math.hypot(dx, dy) / 0.021);
    for (let i = 0; i < count; i++) {
      if (at(x + dx / count, y) >= 128) x += dx / count;
      if (at(x, y + dy / count) >= 128) y += dy / count;
    }
    const next = rooms[at(x, y) - 129];
    if (next && next.id !== room.id) {
      room = next;
      onRoom(room);
    }
    dirty = true;
  }
  window.addEventListener("blur", reset, opts);
  window.addEventListener(
    "keydown",
    (e) => {
      if (
        paused ||
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        e.target instanceof HTMLSelectElement ||
        e.target instanceof HTMLInputElement
      )
        return;
      if (
        /^(Key[WASD]|Arrow(Up|Down|Right|Left)|Shift(Left|Right))$/.test(e.code)
      ) {
        e.preventDefault();
        keys.add(e.code);
      }
      if (e.code === "Escape" && document.pointerLockElement === canvas)
        document.exitPointerLock();
    },
    opts,
  );
  window.addEventListener("keyup", (e) => keys.delete(e.code), opts);
  function turn(dx: number, dy: number) {
    aim = undefined;
    yaw += dx;
    pitch = T.MathUtils.clamp(pitch + dy, -1.42, 1.42);
    dirty = true;
  }
  document.addEventListener(
    "mousemove",
    (e) => {
      if (!paused && document.pointerLockElement === canvas)
        turn(e.movementX * 0.0022, -e.movementY * 0.0022);
    },
    opts,
  );
  let distance = 0;
  canvas.addEventListener(
    "pointerdown",
    (e) => {
      if (paused || e.button !== 0 || document.pointerLockElement === canvas)
        return;
      canvas.setPointerCapture(e.pointerId);
      if (
        e.pointerType === "touch" &&
        e.clientX < canvas.clientWidth * 0.46 &&
        joy === -1
      ) {
        joy = e.pointerId;
        bx = e.clientX;
        by = e.clientY;
        Object.assign(stick.style, {
          display: "grid",
          left: bx + "px",
          top: by + "px",
        });
        stick.style.setProperty("--dx", "0px");
        stick.style.setProperty("--dy", "0px");
      } else if (look === -1) {
        look = e.pointerId;
        px = e.clientX;
        py = e.clientY;
        distance = 0;
      }
    },
    opts,
  );
  canvas.addEventListener(
    "pointermove",
    (e) => {
      if (paused) return;
      if (e.pointerId === joy) {
        const dx = e.clientX - bx,
          dy = e.clientY - by,
          r = Math.max(35, Math.hypot(dx, dy));
        jx = dx / r;
        jy = -dy / r;
        stick.style.setProperty("--dx", jx * 30 + "px");
        stick.style.setProperty("--dy", -jy * 30 + "px");
      } else if (e.pointerId === look) {
        const dx = e.clientX - px,
          dy = e.clientY - py;
        distance += Math.abs(dx) + Math.abs(dy);
        turn(-dx * (e.pointerType === "touch" ? 0.005 : 0.0035), dy * 0.0038);
        px = e.clientX;
        py = e.clientY;
      }
    },
    opts,
  );
  function up(e: PointerEvent) {
    if (e.pointerId === joy) {
      joy = -1;
      jx = jy = 0;
      stick.style.display = "none";
    }
    if (e.pointerId === look) {
      look = -1;
      if (
        e.type === "pointerup" &&
        e.pointerType === "mouse" &&
        distance < 4 &&
        canvas.requestPointerLock
      )
        void Promise.resolve(canvas.requestPointerLock()).catch(() => {});
    }
  }
  for (const event of [
    "pointerup",
    "pointercancel",
    "lostpointercapture",
  ] as const)
    canvas.addEventListener(event, up, opts);
  canvas.addEventListener(
    "wheel",
    (e) => {
      if (paused) return;
      e.preventDefault();
      const step = -Math.sign(e.deltaY) * 0.28;
      move(step * Math.sin(yaw), step * Math.cos(yaw));
    },
    { signal, passive: false },
  );
  function tick(now: number) {
    frame = requestAnimationFrame(tick);
    const dt = Math.min(0.07, (now - last) / 1000);
    last = now;
    if (paused || document.hidden) return;
    const k = (code: string) => Number(keys.has(code));
    const angle = k("ArrowRight") - k("ArrowLeft");
    if (angle) turn(angle * dt * 1.7, 0);
    const f = k("KeyW") + k("ArrowUp") - k("KeyS") - k("ArrowDown") + jy,
      s = k("KeyD") - k("KeyA") + jx;
    if (f || s) {
      const step =
        (dt * (k("ShiftLeft") || k("ShiftRight") ? 4 : 1.95)) /
        Math.max(1, Math.hypot(f, s));
      move(
        (f * Math.sin(yaw) + s * Math.cos(yaw)) * step,
        (f * Math.cos(yaw) - s * Math.sin(yaw)) * step,
      );
    }
    if (aim) {
      aim.t = motion.matches ? 1 : Math.min(1, aim.t + dt / 0.36);
      const ease = 1 - (1 - aim.t) ** 3;
      yaw = aim.fromYaw + (aim.yaw - aim.fromYaw) * ease;
      pitch = aim.fromPitch + (aim.pitch - aim.fromPitch) * ease;
      if (aim.t >= 1) aim = undefined;
      dirty = true;
    }
    if (equipment?.animate(dt)) dirty = true;
    if (!dirty) return;
    camera.position.set(x, y, 1.64);
    camera.lookAt(x + Math.sin(yaw), y + Math.cos(yaw), 1.64 + Math.tan(pitch));
    sky.position.copy(camera.position);
    renderer.render(scene, camera);
    marker.style.left = (x / 47.6) * 100 + "%";
    marker.style.top = 100 - (y / 23.6) * 100 + "%";
    marker.style.transform = "translate(-50%,-50%) rotate(" + yaw + "rad)";
    if (now - lastPick > 105 || lastPick === 0) {
      ray.setFromCamera(center, camera);
      const hit = ray.intersectObject(building, false)[0];
      const point = equipment?.pick(ray, hit?.distance ?? Infinity);
      const label =
        point && equipment
          ? equipment.describe(point)
          : hit?.face
            ? identify(geo.getAttribute("kind").getX(hit.face.a), hit.point)
            : "";
      if (label !== previous) {
        previous = label;
        onMaterial(label);
      }
      lastPick = now;
      dirty = false;
    }
  }
  signal.addEventListener(
    "abort",
    () => {
      if (document.pointerLockElement === canvas) document.exitPointerLock();
      cancelAnimationFrame(frame);
      observer.disconnect();
      geo.dispose();
      mat.dispose();
      sky.geometry.dispose();
      sky.material.dispose();
      renderer.dispose();
    },
    { once: true },
  );
  tick(performance.now());
  return {
    layout: equipment?.data,
    show(
      u: number,
      i: number,
      phase?: import("../elektrik/evidence").Phase,
      selected?: import("../elektrik/system").Device,
    ) {
      equipment?.show(u, i, phase, selected);
      dirty = true;
    },
    focus(o: import("../elektrik/system").Device) {
      const [, , kind, X, Y, Z, n, m, id] = o;
      const r = rooms[id - 1];
      if (!r) return;
      const pending = !!conflict(o, r.label);
      const tx = (X + (pending ? 5 * n : 0)) / 100,
        ty = (Y + (pending ? 5 * m : 0)) / 100,
        tz = (Z + (pending ? 14 : 0)) / 100;
      let best = Infinity;
      for (let a = 0; a < 32; a++)
        for (let d = 0.6; d < 2.8; d += 0.12) {
          const dx = Math.sin((a * Math.PI) / 16),
            dy = Math.cos((a * Math.PI) / 16);
          const facing = dx * n + dy * m;
          if ((n || m) && facing < 0.35) continue;
          const xx = tx + dx * d,
            yy = ty + dy * d;
          if (at(xx, yy) !== id + 128) continue;
          const score =
            Math.abs(d - (kind === "panel" ? 1.4 : 1.62)) -
            facing +
            Math.hypot(xx - r.x, yy - r.y) * 0.06;
          if (score >= best) continue;
          const from = new T.Vector3(xx, yy, 1.64);
          const delta = new T.Vector3(tx, ty, tz).sub(from);
          const check = new T.Raycaster(
            from,
            delta.clone().normalize(),
            0.02,
            delta.length() - 0.05,
          );
          if (check.intersectObject(building, false).length) continue;
          best = score;
          x = xx;
          y = yy;
        }
      if (!Number.isFinite(best)) {
        x = r.x;
        y = r.y;
      }
      reset();
      room = r;
      onRoom(r);
      // Warp position only to the existing visibility-tested stand point. Do
      // not interpolate positions through doors/walls. Settle the last degrees
      // optically at that same point; keyboard, touch or mouse cancels it.
      const endYaw = Math.atan2(tx - x, ty - y);
      const endPitch = Math.atan2(tz - 1.64, Math.hypot(tx - x, ty - y));
      const deltaYaw = Math.atan2(
        Math.sin(yaw - endYaw),
        Math.cos(yaw - endYaw),
      );
      const fromYaw = endYaw + T.MathUtils.clamp(deltaYaw, -0.21, 0.21);
      const fromPitch =
        endPitch + T.MathUtils.clamp(pitch - endPitch, -0.1, 0.1);
      aim = motion.matches
        ? undefined
        : { fromYaw, fromPitch, yaw: endYaw, pitch: endPitch, t: 0 };
      yaw = aim ? fromYaw : endYaw;
      pitch = aim ? fromPitch : endPitch;
      dirty = true;
      lastPick = 0;
    },
    go(r: Room) {
      aim = undefined;
      reset();
      room = r;
      x = r.x;
      y = r.y;
      yaw = r.yaw;
      pitch = -0.08;
      onRoom(r);
      dirty = true;
      lastPick = 0;
    },
    pause(v: boolean) {
      reset();
      paused = v;
      dirty = true;
    },
    light(value: number) {
      exposure.value = value;
      dirty = true;
    },
  };
}
