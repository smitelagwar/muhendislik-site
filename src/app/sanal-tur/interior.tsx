"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowUpRight,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleHelp,
  Expand,
  Images,
  Map as Plan,
  Moon,
  RotateCcw,
  Sun,
  X,
} from "lucide-react";
import type { Room, Pose, Tour } from "./tour";
import type { Layout } from "./layout-data";
import { useBelgeAccountOptional } from "@/components/belge-hesap/account-provider";
import {
  readSahneSettings,
  writeRememberedRoom,
} from "@/lib/sanal-tur/settings";
import { EditorBar, type TourMode } from "./editor-bar";
import styles from "./tour.module.css";

type Panel = "plan" | "help" | "gallery" | null;

type VersionSnapshot = {
  id: string;
  name: string;
  kind: "named" | "recovery";
  lastRoomId: number | null;
  changeCount: number;
  layout: Layout;
};

const gallery = [
  ["Salon", "Salon"],
  ["Kiler", "Kiler ve çamaşır bölümü"],
  ["Mutfak", "Mutfak"],
  ["Ankastre", "Mutfak · Ankastre detayı"],
  ["Oturma", "Oturma odası"],
  ["Yatak", "Yatak odası"],
  ["Genc", "Daire 10 · Çocuk odası"],
  ["D14", "Daire 14 · Çocuk odası"],
  ["Antre", "Antre"],
  ["Banyo", "Banyo"],
  ["Balkon", "Balkon"],
  ["MutfakB", "Daire 15 · Mutfak"],
  ["SalonB", "Daire 15 · Salon"],
  ["Raf", "Daire 15 · Kiler"],
  ["Makineler", "Daire 15 · Gece holü"],
  ["Asansor", "Kat holü · Asansör"],
  ["Kapi", "Daire 12 · Çelik kapı"],
  ["Yangin", "Ortak hol · Yangın dolabı"],
  ["Tavan", "Banyo · Clip-in tavan"],
  ["WC", "Daire 10 · WC"],
  ["Lavabo", "Daire 10 · Lavabo"],
  ["WC2", "Daire 15 · WC"],
  ["Avize", "Salon · Aydınlatma"],
  ["GencB", "Daire 15 · Çocuk odası"],
  ["YatakB", "Daire 15 · Yatak odası"],
  ["Aksam", "Yatak odası · Akşam"],
  ["SalonAksam", "Salon · Akşam"],
  ["MutfakAksam", "Daire 15 · Mutfak · Akşam"],
];
const units = [10, 11, 12, 13, 14, 15, 0];
function unitName(id: number) {
  return id ? "Daire " + id : "Ortak alan";
}
function area(room: Room) {
  return (
    room.area.toLocaleString("tr-TR", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }) + " m²"
  );
}

function Floor({
  grid,
  rooms,
  room,
  unit,
  choose,
}: {
  grid: Uint8Array;
  rooms: Room[];
  room: Room;
  unit: number;
  choose: (room: Room) => void;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current!,
      ctx = c.getContext("2d")!,
      img = ctx.createImageData(1190, 590);
    const palette = [
      [245, 241, 233],
      [45, 52, 49],
      [181, 164, 138],
      [213, 206, 192],
      [189, 208, 194],
      [220, 138, 82],
    ];
    for (let i = 0; i < grid.length; i++) {
      const id = grid[i] & 127;
      const color =
        palette[
          id === 99
            ? 1
            : id === 100
              ? 2
              : id === room.id
                ? 5
                : rooms[id - 1]?.unit === unit
                  ? 4
                  : id
                    ? 3
                    : 0
        ];
      const j = ((i % 1190) + (589 - Math.floor(i / 1190)) * 1190) * 4;
      img.data[j] = color[0];
      img.data[j + 1] = color[1];
      img.data[j + 2] = color[2];
      img.data[j + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    ctx.font = "bold 23px system-ui";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (const [num, x, y] of [
      [11, 278, 153],
      [12, 588, 145],
      [13, 916, 153],
      [10, 278, 436],
      [15, 588, 445],
      [14, 916, 436],
    ]) {
      ctx.fillStyle = num === unit ? "#225749" : "#3d413d";
      ctx.beginPath();
      ctx.roundRect(x - 36, y - 21, 72, 42, 12);
      ctx.fill();
      ctx.fillStyle = "#fff";
      ctx.fillText("D" + num, x, y);
    }
  }, [grid, room, rooms, unit]);
  return (
    <canvas
      ref={ref}
      width={1190}
      height={590}
      aria-label="İkinci kat planı"
      onClick={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        const x = ((e.clientX - r.left) / r.width) * 1190,
          y = 589 - ((e.clientY - r.top) / r.height) * 590;
        for (let d = 0; d <= 25; d += 2)
          for (let a = 0; a < 6.28; a += 0.39) {
            const i =
              Math.round(x + d * Math.cos(a)) +
              1190 * Math.round(y + d * Math.sin(a));
            const target = rooms[(grid[i] & 127) - 1];
            if (target) {
              choose(target);
              return;
            }
          }
      }}
    />
  );
}

export default function Interior({
  rooms,
  initialRoomId,
  mode = "personal",
  versionId,
  initialCompare = false,
  initialNight = false,
  initialShowHint = true,
  returnHref = "/sanal-tur",
  projectTitle = "Mustafa Selvi",
  projectFloor = "02. KAT",
}: {
  rooms: Room[];
  initialRoomId?: number;
  mode?: TourMode;
  versionId?: string;
  initialCompare?: boolean;
  initialNight?: boolean;
  initialShowHint?: boolean;
  returnHref?: string;
  projectTitle?: string;
  projectFloor?: string;
}) {
  const first = useMemo(
    () =>
      (initialRoomId ? rooms.find((r) => r.id === initialRoomId) : undefined) ??
      rooms.find((r) => r.unit === 10 && r.label === "Salon") ??
      rooms[0],
    [initialRoomId, rooms],
  );

  const [activeMode, setActiveMode] = useState<TourMode>(mode);
  const [compareOriginal, setCompareOriginal] = useState(initialCompare);
  const [versionMeta, setVersionMeta] = useState<VersionSnapshot | null>(null);
  const [versionError, setVersionError] = useState<string | null>(null);
  const [restoreOpen, setRestoreOpen] = useState(false);
  const [restoreBusy, setRestoreBusy] = useState(false);
  const [restoreErr, setRestoreErr] = useState<string | null>(null);
  const [editorModalOpen, setEditorModalOpen] = useState(false);

  const [room, setRoom] = useState(first);
  const [unit, setUnit] = useState(first.unit);
  const [panel, setPanel] = useState<Panel>(null);
  const [image, setImage] = useState(0);
  const [busy, setBusy] = useState(true);
  const [failed, setFailed] = useState(false);
  const [night, setNight] = useState(false);
  const [app, setApp] = useState<Tour | null>(null);
  const [editing, setEditing] = useState(false);
  const account = useBelgeAccountOptional()!;
  const [grid, setGrid] = useState<Uint8Array>();
  const [locked, setLocked] = useState(false);
  const [fallback, setFallback] = useState(false);
  const [hint, setHint] = useState(initialShowHint);
  const canvas = useRef<HTMLCanvasElement>(null),
    marker = useRef<HTMLSpanElement>(null),
    tour = useRef<Tour | null>(null),
    stick = useRef<HTMLSpanElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const panelRef = useRef<Panel>(null);
  const initialNightApplied = useRef(false);

  useEffect(() => {
    const abort = new AbortController();
    const pose = (p: Pose) => {
      if (!marker.current) return;
      marker.current.style.left = (p.x * 25) / 11.9 + "%";
      marker.current.style.top = 100 - (p.y * 25) / 5.9 + "%";
      marker.current.style.transform =
        "translate(-50%,-50%) rotate(" + p.yaw + "rad)";
    };
    const error = () => {
      if (!abort.signal.aborted) {
        setBusy(false);
        setFailed(true);
      }
    };
    const view = canvas.current!;
    const opts = { signal: abort.signal };
    const unavailable = () => {
      setFallback(true);
      setHint(true);
    };
    document.addEventListener(
      "pointerlockchange",
      () => {
        const active = document.pointerLockElement === view;
        setLocked(active);
        setFallback(false);
        setHint(!active);
      },
      opts,
    );
    view.addEventListener("lookfallback", unavailable, opts);
    document.addEventListener("pointerlockerror", unavailable, opts);
    window.addEventListener(
      "keydown",
      (event) => {
        if (document.pointerLockElement !== view || event.repeat) return;
        if (event.code === "Escape") document.exitPointerLock();
        if (event.code === "KeyM") setPanel("plan");
      },
      opts,
    );
    view.addEventListener("webglcontextlost", error, { signal: abort.signal });
    import("./tour")
      .then(async ({ createTour }) => {
        if (abort.signal.aborted) return;
        const instance = await createTour(
          view,
          rooms,
          first,
          abort.signal,
          (r) => {
            setRoom(r);
            setUnit(r.unit);
          },
          pose,
          setGrid,
          setBusy,
          error,
        );
        if (abort.signal.aborted) return;
        tour.current = instance;
        if (initialNight && !initialNightApplied.current) {
          initialNightApplied.current = true;
          setNight(instance.toggle());
        }
        setApp(instance);
        instance.pause(!!panelRef.current);
        pose(first);
      })
      .catch(error);
    return () => {
      abort.abort();
      tour.current = null;
    };
  }, [first, rooms, initialNight]);

  // Load read-only version snapshot in version mode (ZERO writes)
  useEffect(() => {
    if (activeMode !== "version" || !versionId) return;
    if (account.status === "loading" || !account.user?.id) return;
    let cancelled = false;
    fetch(`/api/sanal-tur/surumler/${encodeURIComponent(versionId)}`, {
      cache: "no-store",
    })
      .then((r) => {
        if (!r.ok) throw new Error(String(r.status));
        return r.json();
      })
      .then((json: VersionSnapshot) => {
        if (!cancelled) {
          setVersionError(null);
          setVersionMeta(json);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setVersionError("Kayıtlı sürüm bulunamadı veya bu hesaba ait değil.");
        }
      });
    return () => {
      cancelled = true;
    };
  }, [activeMode, versionId, account.status, account.user?.id]);

  const effectiveVersionError =
    activeMode === "version" &&
    account.status !== "loading" &&
    !account.user?.id
      ? "Kayıtlı sürümü görmek için hesabınızla giriş yapın."
      : versionError;

  // Apply read-only version layout or original {} on same camera
  useEffect(() => {
    if (!app || activeMode !== "version" || !versionMeta) return;
    app.editor.enable(false);
    app.editor.load(compareOriginal ? {} : versionMeta.layout, () => {});
    app.redraw();
  }, [app, activeMode, versionMeta, compareOriginal]);

  // Persist remembered room (for catalog only, never auto-starts 3D) and touch-room in personal mode
  useEffect(() => {
    if (busy) return;
    if (readSahneSettings().rememberLastRoom) {
      writeRememberedRoom("mustafa-selvi", room.id);
    }
    if (activeMode === "personal" && account.user?.id) {
      fetch("/api/sanal-tur/surumler", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "touch-room",
          projectId: "mustafa-selvi",
          lastRoomId: room.id,
        }),
      }).catch(() => {});
    }
  }, [room.id, busy, activeMode, account.user?.id]);

  useEffect(() => {
    if (busy) return;
    const timer = setTimeout(() => setHint(false), 6500);
    return () => clearTimeout(timer);
  }, [busy, hint, fallback]);

  useEffect(() => {
    panelRef.current = panel;
    app?.pause(!!panel || account.dialogOpen || restoreOpen || editorModalOpen);
    const modal = dialog.current!;
    if (panel) {
      if (!modal.open) modal.showModal();
    } else modal.close();
  }, [panel, app, account.dialogOpen, restoreOpen, editorModalOpen]);

  const appRedraw = useCallback(() => {
    tour.current?.redraw();
  }, []);

  async function handleConfirmVersionRestore() {
    if (!versionMeta || !account.user?.id) return;
    setRestoreBusy(true);
    setRestoreErr(null);
    try {
      const curRes = await fetch("/api/sanal-tur", { cache: "no-store" });
      if (!curRes.ok) throw new Error("Güncel sürüm bilgisi alınamadı.");
      const curJson = (await curRes.json()) as { version: number };
      const res = await fetch("/api/sanal-tur/surumler", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "restore",
          projectId: "mustafa-selvi",
          source: "version",
          versionId: versionMeta.id,
          expectedVersion: curJson.version,
          lastRoomId: room.id,
        }),
      });
      if (res.status === 409) {
        setRestoreErr(
          "Güncel düzeniniz başka bir yerde değişmiş. Lütfen tekrar deneyin.",
        );
        return;
      }
      if (!res.ok) throw new Error("Geri yükleme tamamlanamadı.");
      try {
        window.localStorage.removeItem("selvi.v1." + account.user.id);
      } catch {
        // ignore
      }
      setRestoreOpen(false);
      setCompareOriginal(false);
      setActiveMode("personal");
    } catch (e) {
      setRestoreErr(
        e instanceof Error ? e.message : "Sürümden devam edilemedi.",
      );
    } finally {
      setRestoreBusy(false);
    }
  }

  function choose(next: Room) {
    setPanel(null);
    setHint(false);
    void tour.current?.go(next);
  }
  function step(delta: number) {
    const i = rooms.indexOf(room);
    choose(rooms[(i + delta + rooms.length) % rooms.length]);
  }
  const pad = useRef<HTMLButtonElement>(null);
  const origin = useRef<{ id: number; x: number; y: number } | null>(null);
  function releaseStick() {
    origin.current = null;
    tour.current?.stick(0, 0);
    if (stick.current) stick.current.style.transform = "none";
    if (pad.current) {
      pad.current.style.transform = "none";
      delete pad.current.dataset.active;
    }
  }
  useEffect(() => {
    window.addEventListener("blur", releaseStick);
    window.addEventListener("resize", releaseStick);
    return () => {
      window.removeEventListener("blur", releaseStick);
      window.removeEventListener("resize", releaseStick);
    };
  }, []);
  useEffect(() => {
    if (panel || busy) releaseStick();
  }, [panel, busy]);
  function startStick(e: PointerEvent<HTMLDivElement>) {
    if (origin.current || !pad.current || e.button !== 0) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    setHint(false);
    const rect = pad.current.getBoundingClientRect();
    const cx = rect.left + rect.width / 2,
      cy = rect.top + rect.height / 2;
    const fixed = Math.hypot(e.clientX - cx, e.clientY - cy) <= rect.width / 2;
    const x = fixed ? cx : e.clientX,
      y = fixed ? cy : e.clientY;
    origin.current = { id: e.pointerId, x, y };
    pad.current.style.transform =
      "translate(" + (x - cx) + "px," + (y - cy) + "px)";
    pad.current.dataset.active = "true";
    moveStick(e);
  }
  function moveStick(e: PointerEvent<HTMLDivElement>) {
    const start = origin.current;
    if (!start || start.id !== e.pointerId || !stick.current) return;
    let dx = e.clientX - start.x,
      dy = e.clientY - start.y;
    if (Math.abs(dx) < Math.abs(dy) * 0.31) dx = 0;
    if (Math.abs(dy) < Math.abs(dx) * 0.31) dy = 0;
    const length = Math.hypot(dx, dy);
    const power = Math.min(1, Math.max(0, (length - 5) / 34));
    const x = (dx * power) / (length || 1),
      y = (dy * power) / (length || 1);
    stick.current.style.transform =
      "translate(" + x * 34 + "px," + y * 34 + "px)";
    tour.current?.stick(x, -y);
  }
  function endStick(e: PointerEvent<HTMLDivElement>) {
    if (origin.current?.id === e.pointerId) releaseStick();
  }
  const showPlan = () => {
    setUnit(room.unit);
    setPanel("plan");
  };
  const photo = (d: number) =>
    setImage((i) => (i + d + gallery.length) % gallery.length);

  return (
    <div
      className={styles.studio}
      data-ready={!busy && !failed}
      data-locked={locked}
      data-editing={editing}
    >
      <canvas
        className={styles.view}
        ref={canvas}
        aria-label="Üç boyutlu daire turu"
        tabIndex={0}
        onPointerDown={() => setHint(false)}
      />
      {(busy || failed) && (
        <div className={styles.cover}>
          <Image src="/selvi/Salon.webp" alt="" fill unoptimized priority />
          <div role="status">
            {failed ? (
              <>
                <strong>3B görünüm açılamadı</strong>
                <p>WebGL 2 destekli bir tarayıcıda yeniden deneyin.</p>
                <button onClick={() => location.reload()}>
                  Yeniden dene
                </button>{" "}
                <button onClick={() => setPanel("gallery")}>
                  Renderları gör
                </button>
              </>
            ) : (
              <>
                <i />
                Sahne hazırlanıyor
              </>
            )}
          </div>
        </div>
      )}
      <header className={styles.header}>
        <div className={styles.brand}>
          <Link prefetch={false} href={returnHref} aria-label="Kataloğa dön">
            <ArrowLeft />
          </Link>
          <div>
            <small>{projectFloor} &nbsp; / &nbsp; SANAL TUR</small>
            <h1>{projectTitle}</h1>
          </div>
        </div>
        <div className={styles.actions}>
          <Link prefetch={false} href="/sanal-tur?sekme=gorusmelerim">
            Canlı Tur
          </Link>
          <button
            aria-label={night ? "Gündüz" : "Akşam"}
            title={night ? "Gündüz" : "Akşam"}
            disabled={busy || failed}
            onClick={() => setNight(tour.current?.toggle() ?? false)}
          >
            {night ? <Sun /> : <Moon />}
          </button>
          <button
            aria-label="Render galerisi"
            title="Render galerisi"
            onClick={() => setPanel("gallery")}
          >
            <Images />
          </button>
          <button
            aria-label="Kontroller"
            title="Kontroller"
            onClick={() => setPanel("help")}
          >
            <CircleHelp />
          </button>
          <button
            title="Tam ekran"
            aria-label="Tam ekran"
            onClick={() => {
              if (document.fullscreenElement) void document.exitFullscreen();
              else
                void document.documentElement
                  .requestFullscreen?.()
                  .catch(() => setPanel("help"));
            }}
          >
            <Expand />
          </button>
        </div>
      </header>

      {/* Mode & Same-Camera Comparison Banner */}
      {!busy && !failed && !locked && !editing && (
        <>
          {activeMode === "original" && (
            <div className={styles.modeBanner} role="status">
              <strong>Orijinal görünüm</strong>
              <span>Salt okunur · Kişisel kaydınız etkilenmez</span>
            </div>
          )}

          {activeMode === "personal" && compareOriginal && (
            <div className={styles.modeBanner} role="status">
              <strong>Karşılaştırma</strong>
              <button
                type="button"
                className={`${styles.modeBtn} ${styles.modeBtnActive}`}
                onClick={() => setCompareOriginal(true)}
              >
                Orijinal
              </button>
              <button
                type="button"
                className={styles.modeBtn}
                onClick={() => setCompareOriginal(false)}
              >
                Güncel düzenim
              </button>
            </div>
          )}

          {activeMode === "version" && (
            <div className={styles.modeBanner} role="status">
              {effectiveVersionError ? (
                <>
                  <span>{effectiveVersionError}</span>
                  {!account.user?.id && (
                    <button
                      type="button"
                      className={`${styles.modeBtn} ${styles.modeBtnActive}`}
                      onClick={() => account.openDialog()}
                    >
                      Giriş yap
                    </button>
                  )}
                </>
              ) : versionMeta ? (
                <>
                  <strong>{versionMeta.name}</strong>
                  <button
                    type="button"
                    className={`${styles.modeBtn} ${compareOriginal ? styles.modeBtnActive : ""}`}
                    onClick={() => setCompareOriginal(true)}
                  >
                    Orijinal
                  </button>
                  <button
                    type="button"
                    className={`${styles.modeBtn} ${!compareOriginal ? styles.modeBtnActive : ""}`}
                    onClick={() => setCompareOriginal(false)}
                  >
                    Seçilen sürüm
                  </button>
                  <button
                    type="button"
                    className={styles.modeBtn}
                    onClick={() => {
                      setRestoreErr(null);
                      setRestoreOpen(true);
                    }}
                  >
                    Bu sürümden devam et
                  </button>
                </>
              ) : (
                <span>Sürüm yükleniyor…</span>
              )}
            </div>
          )}
        </>
      )}

      {restoreOpen && versionMeta && (
        <div
          className={styles.versionModalBackdrop}
          onClick={(e) => {
            if (e.target === e.currentTarget && !restoreBusy) {
              setRestoreOpen(false);
            }
          }}
        >
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="restore-version-title"
            className={styles.versionModal}
          >
            <h3 id="restore-version-title">
              “{versionMeta.name}” sürümünden devam edilsin mi?
            </h3>
            <p>
              Bu sürüm güncel kişisel düzeniniz olacak. Mevcut düzeniniz
              otomatik olarak kurtarma kopyası şeklinde saklanacaktır.
            </p>
            {restoreErr && <p style={{ color: "#fca5a5" }}>{restoreErr}</p>}
            <div className={styles.versionModalActions}>
              <button
                type="button"
                className={styles.versionModalSecondary}
                disabled={restoreBusy}
                onClick={() => setRestoreOpen(false)}
              >
                Vazgeç
              </button>
              <button
                type="button"
                className={styles.versionModalPrimary}
                disabled={restoreBusy}
                onClick={() => void handleConfirmVersionRestore()}
              >
                {restoreBusy ? "Geri yükleniyor…" : "Onayla ve düzenle"}
              </button>
            </div>
          </div>
        </div>
      )}

      {app && (
        <EditorBar
          unit={room.unit}
          grid={grid}
          fps={app.captureMouse}
          locked={locked}
          editor={app.editor}
          editing={editing}
          setEditing={setEditing}
          plan={() => setPanel("plan")}
          mode={activeMode}
          currentRoomId={room.id}
          compareOriginal={compareOriginal}
          onToggleCompare={() => setCompareOriginal((v) => !v)}
          onSwitchToPersonal={() => {
            setCompareOriginal(false);
            setActiveMode("personal");
          }}
          onModalChange={setEditorModalOpen}
          appRedraw={appRedraw}
        />
      )}
      {!failed && !busy && (
        <>
          <button
            className={styles.map}
            onClick={showPlan}
            aria-label="Kat planını büyüt"
          >
            <span className={styles.mapBoard}>
              <span ref={marker} className={styles.pin} />
            </span>
            <span>
              Kat planı <ArrowUpRight />
            </span>
          </button>
          <div
            className={styles.moveZone}
            onPointerDown={startStick}
            onPointerMove={moveStick}
            onPointerUp={endStick}
            onPointerCancel={endStick}
            onLostPointerCapture={endStick}
            onContextMenu={(e) => e.preventDefault()}
          >
            <button
              ref={pad}
              type="button"
              className={styles.pad}
              aria-label="Yürümek için sürükle"
            >
              <i />
              <i />
              <i />
              <i />
              <span ref={stick} />
            </button>
          </div>
          {locked && !editing && (
            <>
              <span className={styles.dot} aria-hidden="true" />
              <div className={styles.keys}>
                WASD · Yürü　 Shift · Koş　 M · Plan　 Esc · Çık
              </div>
            </>
          )}
          {hint && !locked && (
            <div className={styles.hint}>
              <span className={styles.mouseHint}>
                {fallback
                  ? "Fareyle sürükle · WASD ile yürü"
                  : "Serbest bakış için tıkla · WASD ile yürü"}
              </span>
              <span className={styles.touchHint}>
                Sol tarafı sürükle ve yürü · Sağda bak
              </span>
            </div>
          )}
          <nav aria-label="Tur konumu" className={styles.bar}>
            <button aria-label="Önceki oda" onClick={() => step(-1)}>
              <ChevronLeft />
            </button>
            <button
              className={styles.room}
              aria-label="Daire ve oda seç"
              onClick={showPlan}
            >
              <span>
                <small>
                  {unitName(room.unit)} &nbsp; · &nbsp; {area(room)}
                </small>
                <strong>{room.label}</strong>
              </span>
              <ChevronDown />
            </button>
            <button aria-label="Sonraki oda" onClick={() => step(1)}>
              <ChevronRight />
            </button>
            <button aria-label="Kat planı" title="Kat planı" onClick={showPlan}>
              <Plan />
            </button>
          </nav>
          <button
            className={styles.reset}
            title="Bakışı sıfırla"
            aria-label="Bakışı sıfırla"
            onClick={() => tour.current?.reset()}
          >
            <RotateCcw />
          </button>
        </>
      )}
      <dialog
        ref={dialog}
        aria-label={
          panel === "gallery"
            ? "Render galerisi"
            : panel === "help"
              ? "Kontroller"
              : "Kat planı"
        }
        className={styles.dialog}
        onCancel={() => setPanel(null)}
        onClick={(e) => {
          if (e.target === dialog.current) setPanel(null);
        }}
        onKeyDown={(e) => {
          if (
            panel === "gallery" &&
            ["ArrowLeft", "ArrowRight"].includes(e.key)
          )
            photo(e.key === "ArrowRight" ? 1 : -1);
        }}
      >
        <section
          className={
            panel === "gallery"
              ? styles.gallery
              : panel === "plan"
                ? styles.plan
                : styles.help
          }
        >
          <button
            className={styles.close}
            onClick={() => setPanel(null)}
            aria-label="Kapat"
          >
            <X />
          </button>
          {panel === "plan" && grid && (
            <>
              <small>MUSTAFA SELVİ &nbsp; / &nbsp; 02</small>
              <h2>Kat planı</h2>
              <p>
                {app?.editor.carrying
                  ? "Aynı dairede oda seçerek eşyayı yanında götür. Başka daireye geçmek taşımayı iptal eder."
                  : "Plandan bir odaya dokunun veya listeden seçim yapın."}
              </p>
              <div className={styles.planGrid}>
                <Floor
                  grid={grid}
                  room={room}
                  rooms={rooms}
                  unit={unit}
                  choose={choose}
                />
                <div>
                  <select
                    aria-label="Daire"
                    value={unit}
                    onChange={(e) => setUnit(+e.target.value)}
                  >
                    {units.map((u) => (
                      <option key={u} value={u}>
                        {unitName(u)}
                      </option>
                    ))}
                  </select>
                  <div className={styles.list}>
                    {rooms
                      .filter((r) => r.unit === unit)
                      .map((r) => (
                        <button
                          key={r.id}
                          aria-current={r === room}
                          onClick={() => choose(r)}
                        >
                          {r.label}
                          <span>{area(r)}</span>
                        </button>
                      ))}
                  </div>
                </div>
              </div>
              <p>
                Alanlar modeldeki zemin yüzeylerinden alınmıştır. Turda iç
                kapılar açık kabul edilir.
              </p>
            </>
          )}
          {panel === "help" && (
            <>
              <small>SANAL TUR</small>
              <h2>Kontroller</h2>
              <p>
                <b>Bakış</b> Sahneye tıklayın ve fareyi serbestçe hareket
                ettirin. Esc ile imleci geri alın. Telefonda sol tarafta
                istediğiniz noktadan ileri, geri veya yana sürükleyin. Sağ
                tarafta kaydırarak çevrenize bakın.
              </p>
              <p>
                <b>Yürüyüş</b> W A S D tuşlarını, yön tuşlarını veya dokunmatik
                kumandayı kullanın. Shift ile hızlanın. Shift basılıyken zemine
                tıklayarak da ilerleyebilirsiniz. Mobilyaların içinden
                geçebilirsiniz.
              </p>
              <p>
                <b>Konum</b> Serbest bakışta M tuşuyla veya alttaki oda adına
                dokunarak kat planını açın. Daire girişleri yaklaşınca açılır.
              </p>
              <p>
                <b>Işık</b> Ay simgesi akşam aydınlatmasına geçer. Galeride
                güncel 3B turdan alınan görüntüler bulunur.
              </p>
              <p>Manzara temsilidir. Model ikinci katla sınırlıdır.</p>
            </>
          )}
          {panel === "gallery" && (
            <>
              <Image
                src={"/selvi/" + gallery[image][0] + ".webp"}
                alt={gallery[image][1]}
                width={1920}
                height={1200}
                unoptimized
              />
              <div>
                <button aria-label="Önceki render" onClick={() => photo(-1)}>
                  <ChevronLeft />
                </button>
                <div>
                  <small>
                    THREE.JS &nbsp; / &nbsp; {image + 1} – {gallery.length}
                  </small>
                  <h2>{gallery[image][1]}</h2>
                </div>
                <button aria-label="Sonraki render" onClick={() => photo(1)}>
                  <ChevronRight />
                </button>
              </div>
            </>
          )}
        </section>
      </dialog>
    </div>
  );
}
