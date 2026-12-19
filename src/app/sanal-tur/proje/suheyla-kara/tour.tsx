"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft, Box, ChevronDown, CircleHelp, Compass, Gauge, HardHat,
  LoaderCircle, Map as MapIcon, RotateCcw, X, Zap,
} from "lucide-react";
import {
  MODES, assetUrl, inPolygon, routeFor, titleByMode, unitName,
  type Category, type ElectricalDevice, type Manifest, type Mode, type Room,
} from "@/lib/sanal-tur/suheyla-kara/manifest";
import type { Walking } from "@/lib/sanal-tur/suheyla-kara/walk";
import styles from "./kara.module.css";

type Status = { type: "loading"; percent: number } | { type: "ready" } | { type: "error"; message: string };
type Panel = "map" | "settings" | "electric" | null;
type Quality = "otomatik" | "akici" | "detayli";
type Marker = { x: number; z: number; yaw: number };

const icons = { normal: Box, santiye: HardHat, elektrik: Zap };
const categories = ["kuvvetli", "zayif", "aydinlatma"] as const;
const color: Record<Category, string> = { kuvvetli: "#f59e62", zayif: "#75cef0", aydinlatma: "#f3d16b" };
const categoryNames: Record<Category, string> = {
  kuvvetli: "Kuvvetli akım", zayif: "Zayıf akım", aydinlatma: "Aydınlatma",
};
const sourceNames = { paftadan: "Paftada gösterilen", temsili: "Temsili", "teyit-bekliyor": "Teyit bekliyor" };

export function Tour({ mode, manifest, initial }: { mode: Mode; manifest: Manifest; initial: Room }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const stick = useRef<HTMLDivElement>(null);
  const walk = useRef<Walking | null>(null);
  const chosen = useRef(initial);
  const openButton = useRef<HTMLButtonElement | null>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const [room, setRoom] = useState(initial);
  const [retry, setRetry] = useState(0);
  const [panel, setPanel] = useState<Panel>(null);
  const [marker, setMarker] = useState<Marker | null>(null);
  const [status, setStatus] = useState<Status>({ type: "loading", percent: 0 });
  const [speed, setSpeed] = useState(1);
  const [quality, setQuality] = useState<Quality>("otomatik");
  const [category, setCategory] = useState<Category | "all">("all");
  const [schematic, setSchematic] = useState(false);
  const [hint, setHint] = useState(true);
  const [masonry, setMasonry] = useState(true);
  const [unit, setUnit] = useState(initial.unit);
  const [selection, setSelection] = useState<string>();

  useEffect(() => {
    const abort = new AbortController();
    let lastProgress = -1;
    function failure(message: string) {
      if (abort.signal.aborted) return;
      setStatus({ type: "error", message });
      abort.abort();
    }
    void import("@/lib/sanal-tur/suheyla-kara/walk")
      .then(async ({ createWalk }) => {
        if (abort.signal.aborted) return;
        const engine = await createWalk(
          canvas.current!, stick.current!, manifest, mode, chosen.current, abort.signal,
          {
            progress(percent) {
              if (!abort.signal.aborted && percent !== lastProgress) {
                lastProgress = percent;
                setStatus({ type: "loading", percent });
              }
            },
            frame: setMarker,
            failure,
          },
        );
        if (abort.signal.aborted) return;
        walk.current = engine;
        if (process.env.NODE_ENV === "development") {
          const w = window as Window & { __karaQaView?: Walking["qaView"] };
          w.__karaQaView = engine.qaView;
          abort.signal.addEventListener("abort", () => { delete w.__karaQaView; }, { once: true });
        }
        setStatus({ type: "ready" });
      })
      .catch((error: unknown) => failure(
        error instanceof Error && !/webgl|context|renderer/i.test(error.message)
          ? "Bu turun sahne verileri yüklenemedi."
          : "Bu tarayıcıda 3B sahne başlatılamadı.",
      ));
    return () => {
      abort.abort();
      walk.current = null;
    };
  }, [manifest, mode, retry]);

  useEffect(() => {
    if (status.type !== "ready") return;
    walk.current?.pause(panel !== null);
    walk.current?.setSpeed(speed);
    walk.current?.setQuality(quality);
    walk.current?.setMasonry(masonry);
  }, [panel, speed, quality, masonry, status]);

  useEffect(() => {
    if (panel) closeButton.current?.focus();
    const close = (e: KeyboardEvent) => {
      if (e.key === "Escape" && panel) {
        setPanel(null);
        openButton.current?.focus();
      }
    };
    document.addEventListener("keydown", close);
    return () => document.removeEventListener("keydown", close);
  }, [panel]);

  useEffect(() => {
    if (status.type !== "ready") return;
    const t = setTimeout(() => setHint(false), 9_000);
    return () => clearTimeout(t);
  }, [status.type]);

  const unitRooms = manifest.rooms.filter((r) => r.unit === unit);
  const units = [...new Set(manifest.rooms.map((r) => r.unit))];
  const ordered = [...units].sort((a, b) => a === "ortak" ? -1 : b === "ortak" ? 1 : a.localeCompare(b, "tr", { numeric: true }));
  const devices = manifest.electrical.devices.filter((d) => category === "all" || d.category === category);
  const roomDevices = devices.filter((d) => d.roomId === room.id);
  const list = roomDevices.length ? roomDevices : devices;
  const selected = devices.find((d) => d.id === selection);
  const localRoom = useMemo(() => {
    if (!marker) return null;
    const p: [number, number] = [marker.x, marker.z];
    return manifest.rooms.find((r) => r.roomOutline?.some(
      (area) => inPolygon(p, area.outer) && !area.holes.some((h) => inPolygon(p, h)),
    )) ?? null;
  }, [marker, manifest.rooms]);

  function choose(r: Room) {
    if (!walk.current?.go(r, true)) return;
    chosen.current = r;
    setRoom(r);
    setUnit(r.unit);
    setPanel(null);
    window.history.replaceState(null, "", routeFor(mode, r.id));
    canvas.current?.focus({ preventScroll: true });
  }
  function showPanel(next: Panel, trigger: HTMLButtonElement) {
    openButton.current = trigger;
    setPanel((prev) => prev === next ? null : next);
  }
  function closePanel() {
    setPanel(null);
    openButton.current?.focus();
  }
  function lookAtDevice(d: ElectricalDevice) {
    setSelection(d.id);
    if (!d.render3D) return;
    if (d.roomId && d.roomId !== room.id) {
      const match = manifest.rooms.find((r) => r.id === d.roomId);
      if (match) choose(match);
    }
    setPanel(null);
    walk.current?.inspect(d.position);
    canvas.current?.focus({ preventScroll: true });
  }

  return (
    <main className={styles.stage} data-kara-state={status.type} data-kara-mode={mode} data-kara-revision={manifest.revision}>
      <canvas key={retry} ref={canvas} className={styles.canvas} tabIndex={0} data-kara-x={marker?.x.toFixed(4)} data-kara-z={marker?.z.toFixed(4)} data-kara-yaw={marker?.yaw.toFixed(4)} aria-label={titleByMode[mode] + " sanal turu. Fareyle bak, W A S D veya yön tuşlarıyla yürü."} />
      <div className={styles.edgeShade} aria-hidden="true" />
      <header className={styles.header}>
        <Link href={routeFor()} prefetch={false} className={styles.back} aria-label="Projenin girişine dön"><ArrowLeft size={18} /></Link>
        <div className={styles.projectIdentity}><span>Süheyla Kara</span><small>2. Kat / Tipik Kat</small></div>
        <nav className={styles.modeBar} aria-label="Tur modu">
          {MODES.map((m) => {
            const Icon = icons[m];
            return <Link prefetch={false} key={m} href={routeFor(m, room.id)} aria-current={m === mode ? "page" : undefined}>
              <Icon size={15} /><span>{titleByMode[m]}</span>
            </Link>;
          })}
        </nav>
      </header>

      {status.type !== "ready" && (
        <section className={styles.loading} aria-live="polite" role={status.type === "error" ? "alert" : "status"}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className={styles.loadImage} src={assetUrl(manifest.cover)} alt="" />
          <div className={styles.loadCard}>
            <p className={styles.overline}>Süheyla Kara · 2. Kat</p>
            {status.type === "loading" ? <>
              <p className={styles.loadTitle}><LoaderCircle className={styles.spinner} size={20} /> {titleByMode[mode]} hazırlanıyor</p>
              <progress value={status.percent} max={100} aria-label="Sahne yükleme durumu" />
            </> : <>
              <p className={styles.loadTitle}>{status.message}</p>
              <button type="button" onClick={() => {
                setStatus({ type: "loading", percent: 0 });
                setRetry((r) => r + 1);
              }} className={styles.control}><RotateCcw size={17} /> Yeniden dene</button>
            </>}
          </div>
        </section>
      )}

      <div ref={stick} data-kara-stick className={styles.stick} aria-hidden="true" hidden={status.type !== "ready" || panel !== null}><span /></div>
      {status.type === "ready" && <>
        <div className={styles.tools}>
          {mode === "santiye" && <button type="button" className={styles.control} aria-pressed={!masonry}
            onClick={() => setMasonry((shown) => !shown)}><HardHat size={18} /><span>Yalnız taşıyıcılar</span></button>}
          {mode === "elektrik" && <button type="button" className={styles.control} aria-expanded={panel === "electric"}
            onClick={(e) => showPanel("electric", e.currentTarget)}><Zap size={18} /> <span>Elemanlar</span></button>}
          <button type="button" className={styles.control} aria-expanded={panel === "map"} onClick={(e) => showPanel("map", e.currentTarget)}>
            <MapIcon size={18} /><span>Mekânlar</span>
          </button>
          <button type="button" className={styles.control} aria-expanded={panel === "settings"}
            title="Tur ayarları" aria-label="Tur ayarları" onClick={(e) => showPanel("settings", e.currentTarget)}><Gauge size={18} /></button>
        </div>
        {mode === "santiye" && !masonry && panel === null && <p className={styles.electricalNote}>Dolgu duvarları gizlendi. Yürüyüş sınırları gerçek kattaki konumlarını korur.</p>}
        <p className={styles.location}><Compass size={14} /> {localRoom ? <>{unitName(localRoom.unit)} <span> / </span> {localRoom.label}{localRoom.access === "viewpoint-only" && " · Bakış noktası"}</> : <>Başlangıç <span> / </span> {room.label}</>}</p>
        {hint && panel === null && <p className={styles.hint}><CircleHelp size={15} /><span className={styles.desktopHelp}>Fareyle bak · W A S D ile yürü</span><span className={styles.touchHelp}>Sürükleyerek bak · Soldaki kol ile yürü</span></p>}
        {mode === "elektrik" && panel === null && selected && (
          <p className={styles.electricalNote}>{selected.label}</p>
        )}
      </>}

      {status.type === "ready" && panel && (
        <aside className={styles.panel} aria-label={panel === "map" ? "Mekân seçimi" : panel === "electric" ? "Elektrik katmanları" : "Tur ayarları"}>
          <div className={styles.panelHead}>
            <h2>{panel === "map" ? "Mekânlar" : panel === "electric" ? "Elektrik elemanları" : "Tur ayarları"}</h2>
            <button type="button" ref={closeButton} className={styles.close} onClick={closePanel} aria-label="Paneli kapat"><X size={18} /></button>
          </div>
          {panel === "map" && <>
            <Map manifest={manifest} marker={marker} mode={mode} devices={devices} schematic={schematic} category={category} room={room} />
            <label className={styles.field}>
              <span>Daire / ortak alan</span>
              <span className={styles.selectWrap}><select value={unit} onChange={(e) => setUnit(e.target.value)}>
                {ordered.map((u) => <option key={u} value={u}>{unitName(u)}</option>)}</select><ChevronDown size={15} /></span>
            </label>
            <div className={styles.roomGrid}>{unitRooms.map((r) => (
              <button type="button" aria-pressed={r.id === room.id} key={r.id} onClick={() => choose(r)}>{r.label}{r.access === "viewpoint-only" && <small className={styles.accessNote}>Bakış noktası</small>}</button>
            ))}</div>
            <p className={styles.helpNote}>Bu harita yürünebilen alanları gösterir; resmî kat planı değildir. Bakış noktaları için geçiş kapısı varsayılmadı.</p>
          </>}
          {panel === "settings" && <>
            <label className={styles.field}><span>Görüntü kalitesi</span>
              <span className={styles.selectWrap}><select value={quality} onChange={(e) => setQuality(e.target.value as Quality)}>
                <option value="otomatik">Otomatik</option><option value="akici">Akıcı</option><option value="detayli">Detaylı</option>
              </select><ChevronDown size={15} /></span>
            </label>
            <label htmlFor="kara-pace" className={styles.field}><span>Yürüme hızı <output htmlFor="kara-pace" aria-hidden="true">{speed.toLocaleString("tr-TR")}×</output></span>
              <input id="kara-pace" type="range" min=".65" max="1.65" step=".05" value={speed} onChange={(e) => setSpeed(Number(e.target.value))} />
            </label>
            <p className={styles.helpNote}>Otomatik kalite, hareket sırasında görüntü çözünürlüğünü cihazın hızına göre ayarlar.</p>
            <button type="button" className={styles.control} onClick={() => choose(initial)}><RotateCcw size={15} /> İlk konuma dön</button>
          </>}
          {panel === "electric" && <>
            <p className={styles.helpNote}>Paftadaki semboller kaynak kabul edilir. Gösterilen yükseklik ve tesisat güzergâhları uygulama talimatı değildir.</p>
            <label className={styles.field}><span>Eleman türü</span>
              <span className={styles.selectWrap}><select value={category} onChange={(e) => setCategory(e.target.value as Category | "all")}>
                <option value="all">Tümü</option>{categories.map((c) => <option key={c} value={c}>{categoryNames[c]}</option>)}
              </select><ChevronDown size={15} /></span>
            </label>
            {manifest.electrical.routes.length > 0 && (
              <label className={styles.toggle}><input type="checkbox" checked={schematic} onChange={(e) => setSchematic(e.target.checked)} /> Şematik hatlar</label>
            )}
            <Map manifest={manifest} marker={marker} mode={mode} devices={devices} schematic={schematic} category={category} room={room} />
            {selected && !selected.render3D && <p className={styles.helpNote} role="status"><strong>{selected.label}: 3B görünümde gösterilmiyor.</strong> {selected.notes?.slice(0, 2).join(" ")}</p>}
            <div className={styles.deviceList}>
              {list.map((d) => <button key={d.id} type="button" onClick={() => lookAtDevice(d)}>
                <span aria-hidden="true" className={styles.dot} style={{ background: color[d.category] }} />
                <span>{d.label}<small>{sourceNames[d.sourceStatus]}{!d.render3D && " · Yalnız haritada"}</small></span><Compass size={15} />
              </button>)}
              {list.length === 0 && <p className={styles.helpNote}>Bu filtreye uygun eleman yok.</p>}
            </div>
          </>}
        </aside>
      )}
    </main>
  );
}

function Map({ manifest, marker, mode, devices, schematic, category, room }: {
  manifest: Manifest; marker: Marker | null; mode: Mode;
  devices: ElectricalDevice[]; schematic: boolean; category: Category | "all"; room: Room;
}) {
  const { viewBox, surface } = useMemo(() => {
    let minX = Infinity, minZ = Infinity, maxX = -Infinity, maxZ = -Infinity;
    const paths = manifest.triangles.map((t) => {
      for (const [x, z] of t) {
        minX = Math.min(x, minX); minZ = Math.min(z, minZ);
        maxX = Math.max(x, maxX); maxZ = Math.max(z, maxZ);
      }
      return "M" + t.map(([x, z]) => x.toFixed(3) + "," + z.toFixed(3)).join("L") + "Z";
    });
    return { viewBox: [minX - .8, minZ - .8, maxX - minX + 1.6, maxZ - minZ + 1.6].join(" "), surface: paths.join("") };
  }, [manifest.triangles]);
  return (
    <svg className={styles.map} viewBox={viewBox} role="img" aria-label={mode === "elektrik" ? "Elektrik elemanları dolaşım haritası" : "Kat dolaşım haritası"}>
      <path d={surface} fill="#a6b0b4" fillRule="nonzero" />
      {room.roomOutline?.map((r, i) => <path key={i}
        d={[r.outer, ...r.holes].map((a) => "M" + a.map(([x, z]) => x.toFixed(3) + "," + z.toFixed(3)).join("L") + "Z").join("")}
        fill="#d3e3cb2e" fillRule="evenodd" stroke="#d3e3cb" strokeWidth=".06" />)}
      {mode === "normal" && manifest.obstacles.map((o) => <polygon key={o.id} points={o.footprint.map(([x, z]) => x + "," + z).join(" ")} fill="#68757a" />)}
      {mode === "elektrik" && schematic && manifest.electrical.routes.filter((r) => category === "all" || r.category === category).map((r) => (
        <polyline key={r.id} points={r.points.map(([x, z]) => x + "," + z).join(" ")} stroke={color[r.category]} strokeWidth=".10" strokeDasharray=".24 .18" fill="none" />
      ))}
      {mode === "elektrik" && devices.map((d) => <circle key={d.id} cx={d.planPosition[0]} cy={d.planPosition[2]} r=".13" fill={color[d.category]} />)}
      <g transform={"translate(" + (marker?.x ?? room.spawn[0]) + " " + (marker?.z ?? room.spawn[2]) + ") rotate(" + (-(marker?.yaw ?? 0) * 180 / Math.PI) + ")"}>
        <path d="M-.24,.16 L0,-.37 L.24,.16 Z" fill="#f6f5ed" stroke="#263e82" strokeWidth=".09" />
      </g>
    </svg>
  );
}
