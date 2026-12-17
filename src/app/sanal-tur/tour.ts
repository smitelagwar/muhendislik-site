import { createEditor } from "./editor";
import {items,radians} from "./layout-data"
import mirrors from "./mirrors.json";
import * as T from "three/src/Three.js";
import { binary, decode, surfaces } from "./surface";

export type Room = {
  id: number;
  unit: number;
  label: string;
  x: number;
  y: number;
  yaw: number;
  area: number;
};
export type Pose = { x: number; y: number; yaw: number };
const width = 1190,
  scale = 25;
const at = (x: number, y: number) =>
  Math.round(x * scale) + width * Math.round(y * scale);
const portals = [
  [10, 14.5, 10.94, -1, 0],
  [11, 14.5, 12.36, -1, 0],
  [12, 23.49, 13.25, 0, 1],
  [13, 32.8, 12.36, 1, 0],
  [14, 32.8, 10.94, 1, 0],
  [15, 23.49, 10.05, 0, -1],
];

function entrances(scene: T.Scene) {
  const wood = new T.MeshStandardMaterial({ color: 0x604231, roughness: 0.45 });
  const metal = new T.MeshStandardMaterial({
    color: 0xb59863,
    metalness: 0.45,
    roughness: 0.32,
  });
  // Keep the recessed sanitary ware clear of the backing slab.
  const stone = new T.MeshStandardMaterial({
    color: 0xb8ac9d,
    roughness: 0.62,
  });
  const slab = new T.Mesh(new T.PlaneGeometry(47.3, 23.3), stone);
  slab.position.set(23.65, 11.65, -0.19);
  scene.add(slab);
  const doors = portals.map(([unit, x, y, dx, dy]) => {
    const pivot = new T.Group();
    pivot.position.set(x - dy * 0.45, y + dx * 0.45, 0);
    const angle = Math.atan2(-dx, dy);
    pivot.rotation.z = angle;
    const sill = new T.Mesh(new T.BoxGeometry(1, 0.24, 0.016), stone);
    sill.position.set(x, y, 0.008);
    sill.rotation.z = angle;
    scene.add(sill);
    const add = (
      w: number,
      h: number,
      d: number,
      m: T.Material,
      u: number,
      v: number,
      z: number,
    ) => {
      const panel = new T.Mesh(new T.BoxGeometry(w, h, d), m);
      panel.position.set(u, v, z);
      pivot.add(panel);
    };
    add(0.91, 0.048, 2.035, wood, 0.45, 0, 1.03);
    for (const side of [-1, 1]) {
      add(0.026, 0.044, 0.45, metal, 0.79, side * 0.043, 1.06);
      for (const h of [0.45, 0.98, 1.51])
        add(0.905, 0.0025, 0.006, metal, 0.45, side * 0.025, h);
    }
    const canvas = document.createElement("canvas");
    canvas.width = 256;
    canvas.height = 128;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#302923";
    ctx.fillRect(0, 0, 256, 128);
    ctx.fillStyle = "#ebcea0";
    ctx.font = "500 86px Georgia";
    ctx.textAlign = "center";
    ctx.fillText(String(unit), 128, 93);
    const map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    const plate = new T.Mesh(
      new T.PlaneGeometry(0.23, 0.115),
      new T.MeshBasicMaterial({ map }),
    );
    plate.rotation.x = Math.PI / 2;
    plate.position.set(0.45, -0.028, 1.69);
    pivot.add(plate);
    scene.add(pivot);
    return { pivot, angle, x, y, map, plate };
  });
  scene.add(new T.AmbientLight(0xffefe0, 2.3));
  const light = new T.DirectionalLight(0xffedd2, 1.2);
  light.position.set(-2, 3, 5);
  scene.add(light);
  return {
    update(x: number, y: number) {
      for (const door of doors) {
        const distance = Math.hypot(door.x - x, door.y - y);
        door.pivot.rotation.z =
          door.angle +
          Math.PI * 0.5 * (1 - T.MathUtils.smoothstep(distance, 0.78, 1.56));
      }
    },
    dispose() {
      stone.dispose();
      wood.dispose();
      metal.dispose();
      doors.forEach((d) => {
        d.map.dispose();
        d.plate.material.dispose();
      });
    },
  };
}

function skyline() {
  const material = new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    uniforms: { dusk: { value: 0 }, hillside: { value: null as T.Texture | null } },
    vertexShader: `varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec3 dir;
 uniform float dusk;
 uniform sampler2D hillside;
 void main(){
   vec3 d=normalize(dir);
   vec2 q=vec2(.5+atan(d.y,d.x)/6.2831853,.49+asin(clamp(d.z,-1.,1.))/.83/3.14159);
   vec3 panorama=texture2D(hillside,vec2(q.x,clamp(q.y,.001,.999))).rgb;
   vec3 day=mix(panorama,vec3(.98,.964,.93),.23)*1.12;
   gl_FragColor=vec4(mix(day,panorama*vec3(.19,.26,.41),dusk),1.);
 }`,
  });
  return new T.Mesh(new T.SphereGeometry(75, 48, 24), material);
}

export type CameraState = Pose & {
  z:number; pitch:number; aspect:number; fovDeg:number; roomId:number;
  unit:number; night:boolean; seq:number;
};
export async function createTour(
  canvas: HTMLCanvasElement,
  rooms: Room[],
  initial: Room,
  signal: AbortSignal,
  onRoom: (room: Room) => void,
  onPose: (p: Pose) => void,
  onGrid: (grid: Uint8Array) => void,
  onLoad: (busy: boolean) => void,
  onError: () => void,
  session?: { mode:"viewer"|"host"|"review"; units:number[]; read?:import("./surface").AssetReader },
) {
  const viewer=session?.mode==="viewer";
  const permitted=(unit:number)=>!session || session.units.includes(unit);
  let sent=0, received=-1, remote:CameraState|undefined;
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: "high-performance",
  });
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(63, 1, 0.035, 108);
  camera.up.set(0, 0, 1);
  const sky = skyline();
  scene.add(sky);
  const doors = entrances(scene);
  const virtual = new T.PerspectiveCamera();
  const target = new T.WebGLRenderTarget(768, 576);
  const zones = new Map<number, T.Group>(),
    tasks = new Map<number, Promise<void>>();
  const textures = surfaces(session?.read);
  // A single reusable probe. Capture on room or lighting changes only.
  const probeTarget = new T.WebGLCubeRenderTarget(matchMedia("(pointer: coarse)").matches ? 64 : 128, {
    generateMipmaps: true,
    minFilter: T.LinearMipmapLinearFilter,
  });
  const probe = new T.CubeCamera(.09, 65, probeTarget);
  let capturedRoom = -1, capturedDusk = -1;
  let frame = 0,
    dirty = true,
    paused = false;
  const keys = new Set<string>();
  let velocityX = 0,
    velocityY = 0;
  let joyX = 0,
    joyY = 0,
    targetX = 0,
    targetY = 0,
    travel = false;
  const clear = () => {
    keys.clear();
    velocityX = velocityY = 0;
    joyX = joyY = 0;
    travel = false;
  };
  let wide = false;
  const resize = () => {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(
      Math.min(devicePixelRatio, 2, Math.sqrt((matchMedia("(pointer: coarse)").matches ? 2500000 : 4600000) / (w * h))),
    );
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = wide ? (w < h ? 94 : 84) : w < h ? 81 : 62;
    if(remote && viewer){
      camera.aspect=remote.aspect;
      camera.fov=remote.fovDeg;
      canvas.style.objectFit="contain";
      renderer.setSize(Math.min(w,h*remote.aspect),Math.min(h,w/remote.aspect),false);
    }
    camera.updateProjectionMatrix();
    dirty = true;
  };
  const observer = new ResizeObserver(resize);
  signal.addEventListener(
    "abort",
    () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      scene.traverse((o) => {
        if (o instanceof T.Mesh) o.geometry.dispose();
      });
      target.dispose();
      probeTarget.dispose();
      sky.material.dispose();
      doors.dispose();
      void textures.then((t) => t.dispose()).catch(() => {});
      renderer.dispose();
    },
    { once: true },
  );
  let pendingEditor: ReturnType<typeof createEditor> | undefined;
  const ensure = (id: number) => {
    const existing = tasks.get(id);
    if (existing) return existing;
    const task = Promise.all([binary("kat-" + id, signal,session?.read), textures])
      .then(([buf, style]) => {
        if (signal.aborted) return;
        const group = decode(buf, style.materials,id===0);
        zones.set(id, group);
        pendingEditor?.zone(id);
        scene.add(group);
        dirty = true;
      })
      .catch((e) => {
        tasks.delete(id);
        throw e;
      });
    tasks.set(id, task);
    return task;
  };
  const [style, bytes] = await Promise.all([
    textures,
    binary("map", signal,session?.read),
    ensure(0),
    ensure(initial.unit),
  ]);
  signal.throwIfAborted();
  sky.material.uniforms.hillside.value = style.hillside.value;
  const grid = new Uint8Array(bytes);
  onGrid(grid);
  let { x, y, yaw } = initial,
    pitch = -0.13,
    current = initial.id,
    dusk = 0,
    night = false;
  const editor = createEditor(canvas, camera, scene, zones, () => rooms[current - 1].unit, () => { dirty = true; }, signal, ensure);
  pendingEditor = editor;
  editor.zone(initial.unit);
  const reflective=mirrors.map(([roomId,axis,x0,x1,y0,y1])=>{
    const cx=(x0+x1)/2,cy=(y0+y1)/2
    const item=items.find(p=>p.unit===rooms[roomId-1].unit&&/ayna|Makyaj/i.test(p.label)&&Math.abs(p.center[0]-cx)<p.size[0]/2+.02&&Math.abs(p.center[1]-cy)<p.size[1]/2+.02)
    return {roomId,axis,cx,cy,item,half:(axis?y1-y0:x1-x0)/2}
  })
  const open = (xx: number, yy: number) => {
    const cell = grid[at(xx, yy)];
    if (!cell || cell < 128) return false;
    const room = rooms[cell - 129];
    return room ? permitted(room.unit) && zones.has(room.unit) : !session;
  };
  let serial = 0;
  async function go(room: Room) {
    if(viewer || !permitted(room.unit)) return;
    if (!editor.carrying || room.unit!==rooms[current-1].unit) editor.clear();
    const tick = ++serial;
    clear();
    onLoad(!zones.has(room.unit));
    try {
      await ensure(room.unit);
      if (tick !== serial || signal.aborted) return;
      x = room.x;
      y = room.y;
      yaw = room.yaw;
      pitch =
        room.unit === 0
          ? -0.06
          : room.label === "WC"
            ? -0.93
            : room.label === "Kiler"
              ? -0.14
              : room.area < 7
                ? -0.36
                : -0.13;
      if (wide !== (room.unit === 0)) {
        wide = room.unit === 0;
        resize();
      }
      current = room.id;
      onRoom(room);
      onLoad(false);
      dirty = true;
    } catch {
      if (!signal.aborted) onError();
    }
  }
  function move(dx: number, dy: number) {
    const count = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 0.025));
    for (let i = 0; i < count; i++) {
      if (open(x + dx / count, y)) x += dx / count;
      if (open(x, y + dy / count)) y += dy / count;
    }
    const id = grid[at(x, y)] - 128;
    if (id !== current && rooms[id - 1]) {
      if (rooms[current - 1].unit !== rooms[id - 1].unit) editor.clear();
      current = id;
      onRoom(rooms[id - 1]);
    }
    dirty = true;
  }
  const opts = { signal: viewer ? AbortSignal.abort() : signal };
  const valid = /^(Key[WASD]|Arrow(Up|Down|Right|Left)|Shift(Left|Right))$/;
  window.addEventListener(
    "keydown",
    (e) => {
      if(e.target instanceof HTMLSelectElement||e.target instanceof HTMLInputElement)return;
      if (!paused) editor.key(e);
      if (paused || !valid.test(e.code) || e.ctrlKey || e.metaKey || e.altKey)
        return;
      e.preventDefault();
      keys.add(e.code);
      travel = false;
    },
    opts,
  );
  window.addEventListener("keyup", (e) => keys.delete(e.code), opts);
  window.addEventListener("blur", clear, opts);
  let drag: number | null = null,
    px = 0,
    py = 0,
    moved = 0;
  const locked = () => document.pointerLockElement === canvas;
  const unlock = () => {
    if (locked()) document.exitPointerLock();
  };
  signal.addEventListener("abort", unlock, { once: true });
  window.addEventListener("blur", unlock, opts);
  document.addEventListener(
    "pointerlockchange",
    () => {
      drag = null;
      clear();
      if (paused) { if(!editor.carrying) editor.cancel(); unlock(); }
    },
    opts,
  );
  document.addEventListener(
    "mousemove",
    (e) => {
      if (!locked() || paused) return;
      yaw += e.movementX * 0.0023;
      pitch = T.MathUtils.clamp(pitch - e.movementY * 0.0023, -1.3, 1.25);
      dirty = true;
    },
    opts,
  );
  function captureMouse() {
    if(viewer)return;
    try {
      const pending = canvas.requestPointerLock();
      pending?.catch(() => canvas.dispatchEvent(new Event("lookfallback")));
    } catch {
      canvas.dispatchEvent(new Event("lookfallback"));
    }
  }
  canvas.addEventListener(
    "pointerdown",
    (e) => {
      if (locked()&&editor.active&&!paused) {
        if(e.button===0)editor.use()
        if(e.button===2)editor.clear()
        return
      }
      if (locked() || e.button !== 0 || paused || drag !== null) return;
      canvas.setPointerCapture(e.pointerId);
      editor.down(e);
      drag = e.pointerId;
      px = e.clientX;
      py = e.clientY;
      moved = 0;
      travel = false;
    },
    opts,
  );
  canvas.addEventListener(
    "pointermove",
    (e) => {
      if (drag !== e.pointerId || paused) return;
      if (editor.drag(e)) return;
      const dx = e.clientX - px,
        dy = e.clientY - py;
      const speed = 0.0035;
      if (e.pointerType === "touch") {
        yaw += dx * 0.0062;
        pitch = T.MathUtils.clamp(pitch - dy * 0.0042, -1.3, 1.25);
      } else {
        yaw -= dx * speed;
        pitch = T.MathUtils.clamp(pitch + dy * speed, -1.3, 1.25);
      }
      px = e.clientX;
      py = e.clientY;
      moved += Math.hypot(dx, dy);
      dirty = true;
    },
    opts,
  );
  canvas.addEventListener(
    "lostpointercapture",
    (e) => {
      if (e.pointerId === drag) { editor.cancel(); drag = null; }
    },
    opts,
  );
  canvas.addEventListener(
    "pointerup",
    (e) => {
      if (drag !== e.pointerId || paused) return;
      drag = null;
      if (editor.active) { if(editor.carrying&&moved<5)editor.use();else editor.end(); return; }
      if (e.pointerType === "touch" || moved > 6) return;
      if (
        e.pointerType === "mouse" &&
        !e.shiftKey &&
        "requestPointerLock" in canvas
      ) {
        captureMouse();
        return;
      }
      if (joyX || joyY) return;
      const box = canvas.getBoundingClientRect();
      const ray = new T.Vector3(
        ((e.clientX - box.left) * 2) / box.width - 1,
        1 - ((e.clientY - box.top) * 2) / box.height,
        0.5,
      )
        .unproject(camera)
        .sub(camera.position)
        .normalize();
      const reach = ray.z < -0.25 ? Math.min(5, 1.54 / -ray.z) : 1.1;
      targetX = x + ray.x * reach;
      targetY = y + ray.y * reach;
      travel = true;
    },
    opts,
  );
  canvas.addEventListener("contextmenu",e=>{if(editor.active)e.preventDefault()},opts)
  canvas.addEventListener(
    "wheel",
    (e) => {
      if (!paused) {
        e.preventDefault();
        const d = -Math.sign(e.deltaY) * 0.23;
        if(editor.range(d))return
        move(d * Math.sin(yaw), d * Math.cos(yaw));
      }
    },
    { ...opts, passive: false },
  );
  let last = performance.now();
  function loop(now: number) {
    frame = requestAnimationFrame(loop);
    const dt = Math.min(0.08, (now - last) / 1000);
    last = now;
    if ((!viewer && paused) || document.hidden) return;
    const held = (key: string) => Number(keys.has(key));
    const turning = held("ArrowRight") - held("ArrowLeft");
    if (turning) {
      yaw += turning * dt * 1.75;
      dirty = true;
    }
    const forward =
      held("KeyW") + held("ArrowUp") - held("KeyS") - held("ArrowDown") + joyY;
    const right = held("KeyD") - held("KeyA") + joyX;
    if (
      forward ||
      right ||
      (!travel && Math.hypot(velocityX, velocityY) > 0.01)
    ) {
      const stride =
        (held("ShiftLeft") || held("ShiftRight") ? 4.1 : 2.25) /
        Math.max(1, Math.hypot(right, forward));
      const ease = 1 - Math.exp(-dt * (forward || right ? 18 : 26));
      velocityX +=
        ((Math.sin(yaw) * forward + Math.cos(yaw) * right) * stride -
          velocityX) *
        ease;
      velocityY +=
        ((Math.cos(yaw) * forward - Math.sin(yaw) * right) * stride -
          velocityY) *
        ease;
      move(velocityX * dt, velocityY * dt);
    } else if (travel) {
      const dx = targetX - x,
        dy = targetY - y,
        d = Math.hypot(dx, dy);
      const q = Math.min(1, (dt * 2) / Math.max(0.001, d)),
        ox = x,
        oy = y;
      move(dx * q, dy * q);
      travel = d > 0.035 && Math.hypot(x - ox, y - oy) > 0.0001;
    }
    if (dusk !== Number(night)) {
      dusk = T.MathUtils.clamp(dusk + dt * (night ? 2 : -2), 0, 1);
      style.dusk.value = dusk;
      sky.material.uniforms.dusk.value = dusk;
      dirty = true;
    }
    if (!dirty) return;
    dirty = false;
    const unit = rooms[current - 1].unit;
    for (const [id, group] of zones) {
      const portal = portals.find((p) => p[0] === id);
      group.visible =
        !id ||
        id === unit ||
        (!!portal && Math.hypot(x - portal[1], y - portal[2]) < 3.3);
    }
    for (const [id, xx, yy] of portals) {
      if (!tasks.has(id) && Math.hypot(x - xx, y - yy) < 5)
        void ensure(id).catch(() => {
          if (!signal.aborted) onError();
        });
    }
    doors.update(x, y);
    camera.position.set(x, y, remote?.z ?? 1.54);
    sky.position.copy(camera.position);
    camera.lookAt(x + Math.sin(yaw), y + Math.cos(yaw), camera.position.z + Math.tan(pitch));
    if(editor.carrying&&!paused){camera.updateMatrixWorld();editor.preview()}
    // Render only the nearest visible mirror in the current room.
    const dir = camera.getWorldDirection(new T.Vector3());
    let best = Infinity;
    style.mirrorPlane.value.set(0, 0, 0, 100);
    if (capturedRoom !== current || (capturedDusk !== dusk && (dusk === 0 || dusk === 1))) {
      style.roomMap.value = null;
      style.hasRoom.value = 0;
      probe.position.copy(camera.position);
      probe.update(renderer, scene);
      style.roomMap.value = probeTarget.texture;
      style.hasRoom.value = 1;
      capturedRoom = current;
      capturedDusk = dusk;
    }
    for (const {roomId,axis,cx,cy,item,half} of reflective) {
      const m=item&&editor.position(item)
      let xx=cx,yy=cy
      const angle=radians(m?.[3]??0),c=Math.cos(angle),s=Math.sin(angle)
      if(m&&item){
        const u=cx-item.center[0],v=cy-item.center[1]
        xx=m[0]+c*u-s*v;yy=m[1]+s*u+c*v
        if((grid[at(xx,yy)]&127)!==current)continue
      }else if(roomId!==current)continue
      const dx=xx-x,dy=yy-y,distance=Math.hypot(dx,dy)
      if(distance>best||dir.x*dx+dir.y*dy<-.1)continue
      const nx=axis?-s:c,ny=axis?c:s,sign=dx*nx+dy*ny<0?1:-1
      style.mirrorPlane.value.set(sign*nx,sign*ny,0,-sign*(nx*xx+ny*yy)-half)
      best = distance;
    }
    if (best < Infinity) {
      const plane = style.mirrorPlane.value;
      const normal = new T.Vector3(plane.x, plane.y, 0);
      virtual.copy(camera);
      virtual.position.addScaledVector(
        normal,
        -2 * (normal.dot(camera.position) + plane.w),
      );
      virtual.lookAt(dir.reflect(normal).add(virtual.position));
      virtual.updateMatrixWorld();
      style.mirrorProjection.value.multiplyMatrices(
        virtual.projectionMatrix,
        virtual.matrixWorldInverse,
      );
      style.reflecting.value = 1;
      style.reflection.value = null;
      renderer.setRenderTarget(target);
      renderer.render(scene, virtual);
      renderer.setRenderTarget(null);
      style.reflecting.value = 0;
      style.reflection.value = target.texture;
    }
    renderer.render(scene, camera);
    editor.inspect(renderer);
    onPose({ x, y, yaw });
  }
  observer.observe(canvas);
  resize();
  loop(performance.now());
  onLoad(false);
  return {
    go, editor, captureMouse,
    changeWide(){if(!viewer){wide=!wide;resize()}},
    resetRemote(){received=-1;serial++},
    cameraState():CameraState{
      return {x,y,z:camera.position.z,yaw,pitch,aspect:camera.aspect,fovDeg:camera.fov,
        roomId:current,unit:rooms[current-1].unit,night,seq:++sent};
    },
    async follow(p:CameraState){
      const room=rooms[p.roomId-1];
      if(!session || !room || room.unit!==p.unit || !permitted(p.unit) ||
        p.seq<=received || (grid[at(p.x,p.y)]&127)!==p.roomId) return false;
      received=p.seq;
      const tick=++serial;
      await ensure(p.unit);
      if(signal.aborted||tick!==serial)return false;
      clear();
      x=p.x;y=p.y;yaw=p.yaw;pitch=p.pitch;night=p.night;
      current=p.roomId;
      if(viewer)remote=p;
      resize();onRoom(room);dirty=true;
      return true;
    },
    redraw(){dirty=true},
    projection(){return {camera,scene}},
    stick(dx: number, dy: number) {
      if(viewer)return;
      if (!dx && !dy) velocityX = velocityY = 0;
      joyX = dx;
      joyY = dy;
      travel = false;
    },
    pause(value: boolean) {
      paused = value;
      if (paused) unlock();
      clear();
      dirty = true;
    },
    toggle() {
      if(viewer)return night;
      night = !night;
      return night;
    },
    reset() {
      void go(rooms[current - 1]);
    },
  };
}
export type Tour = Awaited<ReturnType<typeof createTour>>;
