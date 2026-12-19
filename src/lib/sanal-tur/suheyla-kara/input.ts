export type KaraAction = "inspect" | "map" | "editor" | "electric" | "help" | "undo" | "redo" | "reset" | "rotate" | "rotateBack" | "cancelEdit";

type ControlsOptions = {
  signal: AbortSignal;
  canvas: HTMLCanvasElement;
  stick: HTMLDivElement;
  locked: (active: boolean) => void;
  unavailable: () => void;
  turn: (yawDelta: number, pitchDelta: number) => void;
  action: (action: KaraAction) => void;
  wheel: (step: number) => void;
  travel: (clientX: number, clientY: number) => void;
  interrupt?: () => void;
  editing?: () => boolean;
};

const movement = new Set([
  "KeyW","KeyA","KeyS","KeyD","ArrowUp","ArrowDown","ArrowLeft","ArrowRight",
  "KeyQ","KeyT","ShiftLeft","ShiftRight",
]);
const actionByKey: Record<string, KaraAction> = {
  KeyE: "inspect", KeyM: "map", KeyB: "editor", KeyL: "electric", KeyH: "help", KeyR:"rotate", Home: "reset",
};
const isControl = (e: KeyboardEvent) =>
  e.target instanceof HTMLElement && !!e.target.closest("input,select,textarea,button,[contenteditable='true'],[role='slider'],a");

export function createControls({ signal, canvas, stick, locked, unavailable, turn, action, editing, wheel, travel, interrupt }: ControlsOptions) {
  const pressed = new Set<string>();
  const opts = { signal };
  let paused = false, lockPending = false;
  let looking: { id: number; x: number; y: number; rough: number } | null = null;
  let touch: { id: number; x: number; y: number; sx: number; sy: number } | null = null;
  const captured = () => document.pointerLockElement === canvas;
  const reset = () => {
    interrupt?.();
    pressed.clear();
    looking = null;
    touch = null;
    stick.classList.remove("karaStickActive");
    stick.style.removeProperty("left");
    stick.style.removeProperty("top");
    stick.style.removeProperty("bottom");
    stick.style.setProperty("--x", "0px");
    stick.style.setProperty("--y", "0px");
  };
  function release() {
    if (captured()) document.exitPointerLock();
  }
  function enter() {
    if (paused || lockPending || captured()) return;
    canvas.focus({ preventScroll: true });
    if (typeof canvas.requestPointerLock !== "function") { unavailable(); return; }
    lockPending = true;
    try {
      const request = canvas.requestPointerLock();
      if (request && typeof request.catch === "function") void request.catch(() => {
        lockPending = false;
        if (!signal.aborted) unavailable();
      });
    } catch {
      lockPending = false;
      if (!signal.aborted) unavailable();
    }
  }
  signal.addEventListener("abort", release, { once: true });
  window.addEventListener("blur", () => { reset(); release(); }, opts);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) { reset(); release(); }
  }, opts);
  document.addEventListener("pointerlockchange", () => {
    lockPending = false;
    reset();
    if (paused && captured()) release();
    locked(captured());
  }, opts);
  document.addEventListener("pointerlockerror", () => {
    lockPending = false;
    if (!paused) unavailable();
  }, opts);
  document.addEventListener("mousemove", (e) => {
    if (paused || !captured()) return;
    const bound = (n: number, lim: number) => Math.max(-lim, Math.min(lim, n));
    turn(-bound(e.movementX, 250) * .0022, -bound(e.movementY, 250) * .0022);
  }, opts);
  window.addEventListener("keydown", (e) => {
    if (e.code === "Escape" && captured()) { release(); return; }
    const onButton = e.target instanceof HTMLElement && e.target.closest("button") && !e.target.closest("input,textarea,select,[contenteditable='true']");
    if (e.repeat || (isControl(e) && !(onButton && (e.code === "KeyM" || e.code === "KeyB")))) return;
    // Ctrl+Z is local-only. Do not steal the browser undo from a control or text input.
    if (!paused&&editing?.()&&(e.ctrlKey||e.metaKey)&&!e.altKey&&(e.code==="KeyZ"||e.code==="KeyY")) {
      e.preventDefault();action(e.code==="KeyY"||e.shiftKey?"redo":"undo");return;
    }
    if (e.ctrlKey || e.metaKey || e.altKey || paused) return;
    if (e.code === "KeyF" || (e.code === "Enter" && e.target === canvas)) {
      e.preventDefault(); if (captured()) release(); else enter(); return;
    }
    if (editing?.() && (e.code === "KeyQ" || e.code === "KeyX")) {
      e.preventDefault(); action(e.code === "KeyQ" ? "rotateBack" : "cancelEdit"); return;
    }
    if (movement.has(e.code)) { e.preventDefault(); interrupt?.(); pressed.add(e.code); }
    else if (e.code in actionByKey) { e.preventDefault(); action(actionByKey[e.code]); }
  }, opts);
  window.addEventListener("keyup", (e) => pressed.delete(e.code), opts);

  const startTouch = (e: PointerEvent, anchored: boolean) => {
    if (touch || paused || e.button !== 0) return;
    e.preventDefault();
    interrupt?.();
    const root = canvas.getBoundingClientRect();
    const b = stick.getBoundingClientRect();
    const x = anchored ? b.left + b.width / 2 : e.clientX;
    const y = anchored ? b.top + b.height / 2 : e.clientY;
    const owner = e.currentTarget as HTMLElement;
    owner.setPointerCapture(e.pointerId);
    touch = { id: e.pointerId, x, y, sx: 0, sy: 0 };
    stick.classList.add("karaStickActive");
    if (!anchored) {
      stick.style.left = (x - root.left - b.width / 2) + "px";
      stick.style.top = (y - root.top - b.height / 2) + "px";
      stick.style.bottom = "auto";
    }
  };
  const moveTouch = (e: PointerEvent) => {
    if (!touch || touch.id !== e.pointerId || paused) return false;
    const dx = e.clientX - touch.x, dy = e.clientY - touch.y;
    const r = Math.max(35, Math.hypot(dx, dy));
    touch.sx = dx / r;
    touch.sy = dy / r;
    stick.style.setProperty("--x", (touch.sx * 25) + "px");
    stick.style.setProperty("--y", (touch.sy * 25) + "px");
    return true;
  };
  const stopTouch = (e: PointerEvent) => {
    if (touch?.id !== e.pointerId) return;
    touch = null;
    stick.classList.remove("karaStickActive");
    stick.style.removeProperty("left");
    stick.style.removeProperty("top");
    stick.style.removeProperty("bottom");
    stick.style.setProperty("--x", "0px");
    stick.style.setProperty("--y", "0px");
  };
  stick.addEventListener("pointerdown", (e) => startTouch(e, true), opts);
  stick.addEventListener("pointermove", moveTouch, opts);
  canvas.addEventListener("pointerdown", (e) => {
    if (paused || e.button !== 0 || e.ctrlKey || e.metaKey || e.altKey) return;
    interrupt?.();
    if (captured()) {
      if (e.pointerType === "mouse") {
        if (editing?.()) action("inspect");
        else if (e.shiftKey) {
          const box = canvas.getBoundingClientRect();
          travel(box.left + box.width / 2, box.top + box.height / 2);
        }
      }
      return;
    }
    if (e.pointerType === "touch" && e.clientX - canvas.getBoundingClientRect().left < canvas.clientWidth * .5) {
      if (!touch) startTouch(e, false);
      return;
    }
    if (looking) return;
    canvas.setPointerCapture(e.pointerId);
    if (e.pointerType === "mouse") canvas.focus({ preventScroll: true });
    looking = { id: e.pointerId, x: e.clientX, y: e.clientY, rough: 0 };
  }, opts);
  canvas.addEventListener("pointermove", (e) => {
    if (moveTouch(e) || paused || !looking || e.pointerId !== looking.id) return;
    const dx = e.clientX - looking.x, dy = e.clientY - looking.y;
    looking.rough += Math.abs(dx) + Math.abs(dy);
    if (e.pointerType === "touch") turn(-dx * .0062, -dy * .0042);
    else turn(-dx * .0035, -dy * .0038);
    looking.x = e.clientX; looking.y = e.clientY;
  }, opts);
  const up = (e: PointerEvent) => {
    stopTouch(e);
    if (!looking || looking.id !== e.pointerId) return;
    const click = looking.rough < 5;
    looking = null;
    if (paused || e.type !== "pointerup" || e.pointerType !== "mouse" || !click || e.ctrlKey || e.metaKey || e.altKey) return;
    if (editing?.()) action("inspect");
    else if (e.shiftKey) travel(e.clientX, e.clientY);
    else enter();
  };
  for (const event of ["pointerup","pointercancel","lostpointercapture"] as const) {
    stick.addEventListener(event, stopTouch, opts);
    canvas.addEventListener(event, up, opts);
  }
  canvas.addEventListener("wheel", (e) => {
    // Leave browser zoom and modified wheel gestures alone.
    if (paused || e.ctrlKey || e.metaKey || e.altKey || e.deltaY === 0) return;
    e.preventDefault(); wheel(-Math.sign(e.deltaY));
  }, { ...opts, passive: false });
  return {
    enter, release, reset, captured,
    pause(value: boolean) { paused = value; if (paused) { release(); reset(); } },
    move() {
      const has = (...keys: string[]) => keys.some((key) => pressed.has(key));
      return {
        yaw: Number(has("ArrowLeft")) - Number(has("ArrowRight")),
        side: Number(has("KeyD")) - Number(has("KeyA")) + (touch?.sx ?? 0),
        ahead: Number(has("KeyW","ArrowUp")) - Number(has("KeyS","ArrowDown")) - (touch?.sy ?? 0),
        rotation: editing?.() ? 0 : Number(has("KeyQ")) - Number(has("KeyT")),
        sprint: has("ShiftLeft","ShiftRight"),
      };
    },
  };
}
