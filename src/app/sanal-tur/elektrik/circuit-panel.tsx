"use client";
import { useEffect, useEffectEvent, useMemo, useRef, useState } from "react";
import {
  Zap,
  X,
  ArrowUpRight,
  CircuitBoard,
  Route,
  BookOpen,
  Crosshair,
} from "lucide-react";
import { SELVI_WALL_PATHS } from "@/lib/sanal-tur/plan-svg";
import type { Room } from "../tour";
import type { Device, Layout } from "./system";
import { names, boards, color, middle, title } from "./system";
import {
  conflict,
  isCeiling,
  offset,
  phases,
  placement,
  schematicRoute,
  type Phase,
} from "./evidence";
import { PlacementDetail } from "./placement-detail";
import { PhaseSection } from "./phase-section";
import s from "./panel.module.css";
const bounds: Record<number, number[]> = {
  10: [0, 0, 1460, 1165],
  11: [0, 1165, 1460, 1165],
  12: [1460, 1165, 1810, 1165],
  13: [3270, 1165, 1460, 1165],
  14: [3270, 0, 1460, 1165],
  15: [1460, 0, 1810, 1165],
};
type Props = {
  app: {
    show: (u: number, i: number, phase: Phase, selected?: Device) => void;
    focus: (o: Device) => void;
  };
  data: Layout;
  room: Room;
  rooms: Room[];
  onOpen: (b: boolean) => void;
};
export function CircuitPanel({ app, data, room, rooms, onOpen }: Props) {
  const [unit, setUnit] = useState(room.unit || 10),
    [line, setLine] = useState(0),
    [phase, setPhase] = useState<Phase>("rough"),
    [selected, setSelected] = useState<Device>(),
    [revision, setRevision] = useState(0),
    [playing, setPlaying] = useState(false);
  const ref = useRef<HTMLDialogElement>(null);
  const code = boards[unit];
  const [x, y, w, h] = bounds[unit];
  const view = [x - 32, 2330 - y - h - 32, w + 64, h + 64].join(" ");
  const area = data.objects.filter((o) => o[0] === unit);
  const devices = area.filter(
    (o) => !line || o[1] === line || (o[2] === "panel" && line !== 11),
  );
  const target = devices.find((o) => o[2] === (line === 11 ? "dtk" : "panel"));
  const rows = devices
    .filter((o) => o !== target)
    .sort((a, b) => a[1] - b[1] || a[8] - b[8]);
  const choices = [
    0,
    ...Array.from({ length: middle(unit) ? 9 : 10 }, (_, k) => k + 1),
    11,
  ];
  const tint = line ? color(unit, line) : "#dfff74";
  const focusPoint =
    selected &&
    selected[0] === unit &&
    (selected[1] === line || (selected[2] === "panel" && line !== 11))
      ? selected
      : undefined;
  const active = focusPoint || (line ? rows[0] : undefined);
  const route = useMemo(
    () => schematicRoute(data.paths, target, active, line),
    [data.paths, target, active, line],
  );
  const issue = active ? conflict(active, rooms[active[8] - 1].label) : "";
  function choose(i: number) {
    setLine(i);
    setSelected(undefined);
    setPlaying(false);
  }
  function choosePoint(o: Device) {
    setSelected(o);
    setLine(o[1] || line);
    setPlaying(false);
  }
  function play() {
    setRevision((v) => v + 1);
    setPlaying(true);
  }
  function close() {
    // A different apartment can be previewed while the map is open. Closing
    // without a 3D jump must restore the real camera's apartment and room.
    if (room.unit && room.unit !== unit) select(room.unit);
    else if (selected && selected[8] !== room.id) setSelected(undefined);
    ref.current?.close();
    onOpen(false);
  }
  function open() {
    ref.current?.showModal();
    onOpen(true);
  }
  function jump(o: Device) {
    choosePoint(o);
    if (phase === "slab" && !isCeiling(o)) setPhase("rough");
    app.focus(o);
    ref.current?.close();
    onOpen(false);
  }
  function select(u: number) {
    setUnit(u);
    choose(0);
  }
  const syncRoomUnit = useEffectEvent((actual: number) => {
    if (actual && actual !== unit) select(actual);
  });
  const openFromKeyboard = useEffectEvent(open);
  useEffect(() => {
    syncRoomUnit(room.unit);
  }, [room.unit]);
  useEffect(() => {
    app.show(unit, line, phase, focusPoint);
    return () => app.show(unit, 0, phase);
  }, [unit, line, phase, focusPoint, app]);
  useEffect(() => {
    const fn = (e: KeyboardEvent) => {
      if (
        e.code !== "KeyL" ||
        e.repeat ||
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        document.querySelector("dialog[open]")
      )
        return;
      if (document.pointerLockElement) document.exitPointerLock();
      openFromKeyboard();
    };
    document.addEventListener("keydown", fn);
    return () => document.removeEventListener("keydown", fn);
  }, []);
  return (
    <>
      <div className={s.bar}>
        <button onClick={open} aria-label="Hatları incele">
          <Zap size={17} color={tint} />
          {line ? (
            <>
              {code} ·{" "}
              {line === 11
                ? "Zayıf akım"
                : "L" + line + " " + title(unit, line)}
            </>
          ) : (
            "Hatları incele"
          )}
          <span>L</span>
        </button>
        {!!line && (
          <button aria-label="Hat seçimini temizle" onClick={() => choose(0)}>
            <X size={16} />
          </button>
        )}
        <div className={s.phases} role="group" aria-label="3B tesisat evresi">
          {(Object.keys(phases) as Phase[]).map((ph) => (
            <button
              key={ph}
              aria-pressed={phase === ph}
              onClick={() => setPhase(ph)}
              title={phases[ph].note}
            >
              <i>{phases[ph].key}</i>
              {phases[ph].name}
            </button>
          ))}
        </div>
        {focusPoint &&
        focusPoint[8] === room.id &&
        (phase !== "slab" || isCeiling(focusPoint)) ? (
          <small className={s.detailTag} role="status">
            <b>
              {names[focusPoint[2]]} · {rooms[focusPoint[8] - 1].label}
            </b>
            <br />
            {placement(focusPoint, rooms[focusPoint[8] - 1].label)}
          </small>
        ) : (
          <small>{phases[phase].note}</small>
        )}
      </div>
      <dialog
        className={s.dialog}
        ref={ref}
        onCancel={close}
        onClick={(e) => {
          if (e.target === ref.current) close();
        }}
      >
        <article>
          <header>
            <h2>
              <CircuitBoard size={22} /> Elektrik hatları
            </h2>
            <select
              aria-label="Elektrik panosu"
              value={unit}
              onChange={(e) => select(+e.target.value)}
            >
              {Object.keys(boards).map((n) => (
                <option key={n} value={n}>
                  Daire {n} · {boards[+n]}
                </option>
              ))}
            </select>
            <button aria-label="Kapat" onClick={close}>
              <X size={19} />
            </button>
          </header>
          <PhaseSection phase={phase} choose={setPhase} />
          <div className={s.grid}>
            <div className={s.left}>
              {room.unit === unit && room.label === "Mutfak" && !line && (
                <nav className={s.context} aria-label="Bu mutfağı incele">
                  <b>Bu mutfakta</b>
                  {["oven", "dish", "data"].map((k) => {
                    const o = area.find((v) => v[8] === room.id && v[2] === k);
                    return o ? (
                      <button key={k} onClick={() => choosePoint(o)}>
                        {k === "data"
                          ? "TV / veri"
                          : k === "oven"
                            ? "Fırın"
                            : "Bulaşık"}
                      </button>
                    ) : null;
                  })}
                </nav>
              )}
              <div className={s.eyebrow}>
                DAİRE {unit} / {code} <span>ELEKTRİK ATLASI</span>
              </div>
              <div className={s.choices}>
                {choices.map((i) => (
                  <button
                    key={i}
                    aria-pressed={i === line}
                    onClick={() => choose(i)}
                  >
                    <i style={{ background: i ? color(unit, i) : "#cee6b7" }} />
                    {i && i !== 11 ? "L" + i + " · " : ""}
                    {title(unit, i)}
                  </button>
                ))}
              </div>
              <svg
                viewBox={view}
                aria-label="Daire bağlantı şeması"
                className={s.plan}
              >
                <g transform="translate(0 2330) scale(1 -1)">
                  <g transform="scale(4)" fill="#88969c">
                    {SELVI_WALL_PATHS.map((d, i) => (
                      <path key={i} d={d} />
                    ))}
                  </g>
                  <g className={s.roomLabels} pointerEvents="none">
                    {rooms
                      .filter((r) => r.unit === unit)
                      .map((r) => (
                        <text
                          key={r.id}
                          transform={`translate(${r.x * 100} ${r.y * 100}) scale(1 -1)`}
                          textAnchor="middle"
                        >
                          {r.label}
                        </text>
                      ))}
                  </g>
                  {choices
                    .filter((i) => i && (!line || i === line))
                    .map((i) => (
                      <path
                        key={i}
                        d={data.paths
                          .filter((a) => a[0] === unit && a[1] === i)
                          .map(
                            (a) =>
                              "M" + a[2] + " " + a[3] + "L" + a[4] + " " + a[5],
                          )
                          .join(" ")}
                        fill="none"
                        stroke={color(unit, i)}
                        strokeWidth={line ? 6 : 3}
                        opacity={line ? (active ? 0.48 : 0.9) : 0.68}
                      />
                    ))}
                  {line > 0 &&
                    line < 11 &&
                    data.paths
                      .filter((a) => a[0] === unit && a[1] === line && a[6])
                      .map((a, i) => (
                        <path
                          key={"branch" + i}
                          d={"M" + a[2] + " " + a[3] + "L" + a[4] + " " + a[5]}
                          fill="none"
                          stroke="#fff"
                          strokeDasharray="9 8"
                          strokeWidth="4"
                          pointerEvents="none"
                        />
                      ))}
                  {route && (
                    <g className={s.routeInk} pointerEvents="none">
                      <path
                        d={route}
                        stroke={tint}
                        strokeWidth="8"
                        fill="none"
                      />
                      {playing && (
                        <path
                          key={revision}
                          d={route}
                          pathLength="1"
                          fill="none"
                          stroke="#fff6c7"
                          strokeWidth="8"
                          className={s.drawPath}
                        />
                      )}
                    </g>
                  )}
                  {devices.map((o, i) => (
                    <g
                      key={i}
                      transform={"translate(" + o[9] + " " + o[10] + ")"}
                      onClick={() => choosePoint(o)}
                    >
                      <title>
                        {names[o[2]]} · {rooms[o[8] - 1].label}
                      </title>
                      <circle r="22" fill="transparent" />
                      {o === active && (
                        <circle
                          r="23"
                          fill="none"
                          stroke="#fff"
                          strokeWidth="3"
                        />
                      )}
                      {conflict(o, rooms[o[8] - 1].label) && (
                        <path
                          d="M0,-22L22,0L0,22L-22,0Z"
                          fill="#192825"
                          stroke="#80ebd9"
                          strokeWidth="4"
                        />
                      )}
                      {o[2] === "panel" || o[2] === "dtk" ? (
                        <rect
                          x="-22"
                          y="-22"
                          width="44"
                          height="44"
                          fill={o[2] === "panel" ? "white" : "#19c6b7"}
                        />
                      ) : (
                        <circle
                          r={line ? 14 : 10}
                          fill={color(unit, o[1])}
                          stroke="#131c24"
                          strokeWidth="3"
                        />
                      )}
                    </g>
                  ))}
                </g>
              </svg>
              <p>
                {line === 11
                  ? "TV, veri ve fiber uçları. Gruplar tek simgeyle gösterilir."
                  : line
                    ? "Kesintisiz çizgi linye, beyaz kesikler uç dalları (sorti) gösterir."
                    : "Sarı aydınlatma, mavi priz, turuncu özel linye, turkuaz zayıf akım."}{" "}
                Çizgiler pafta bağlantısıdır; borunun beton içindeki 3B yolu
                değildir. Baklava işareti: tefrişle teyit gerekli.
              </p>
            </div>
            <div className={s.list} key={unit + "-" + line}>
              <h3>
                {code} · {line > 0 && line < 11 ? "L" + line + " " : ""}
                {title(unit, line)} <small>{rows.length} nokta</small>
              </h3>
              {target && (
                <button onClick={() => jump(target)}>
                  <CircuitBoard size={17} />
                  {line === 11 ? "Zayıf akım kutusuna git" : "Panoya git"}
                  <ArrowUpRight size={16} />
                </button>
              )}
              {line > 0 && line < 11 && (
                <p>
                  {line === 1 || line === (middle(unit) ? 8 : 6)
                    ? "Aydınlatma noktaları ve kumandalar aynı devrede listelenir."
                    : title(unit, line) === "Priz"
                      ? "Aynı linyeye bağlı prizler."
                      : "Tek cihaza ayrılmış bağımsız linye."}
                </p>
              )}
              {middle(unit) && (!line || line === 3) && (
                <p>
                  Planda 25 priz, cetvelde 24 var. L3 eşleştirmesi teyit
                  gerektirir.
                </p>
              )}
              {line === 11 && (
                <p>
                  5 TV ve veri grubu, salonda fiber ucu. Renkler hat türünü
                  gösterir.
                </p>
              )}
              {active && (
                <section className={s.inspector} aria-label="Seçili uç">
                  <div className={s.eyebrow}>
                    {issue ? "MONTAJ TEYİDİ GEREKLİ" : "PAFTA NOKTASI"}
                  </div>
                  <strong>
                    {names[active[2]]} <em>· {rooms[active[8] - 1].label}</em>
                  </strong>
                  {issue && <PlacementDetail o={active} />}
                  <p>{placement(active, rooms[active[8] - 1].label)}</p>
                  {!isCeiling(active) && (
                    <p>
                      Pafta sembolü → model yüzü: {Math.round(offset(active))}{" "}
                      cm (yatay).
                    </p>
                  )}
                  {route ? (
                    <button
                      onClick={playing ? () => setPlaying(false) : play}
                      aria-pressed={playing}
                    >
                      <Route size={15} />
                      {playing ? "İzi kapat" : "Bağlantıyı çiz"}
                    </button>
                  ) : active !== target ? (
                    <p>
                      Bu uç için kesintisiz pafta bağlantısı bulunamadı. Eksik
                      bölüm tamamlanmadı.
                    </p>
                  ) : null}
                  <button onClick={() => jump(active)}>
                    <Crosshair size={15} />
                    {issue ? "3B denetim işaretini gör" : "Ucu 3B’de gör"}
                  </button>
                </section>
              )}
              {rows.map((o, i) => (
                <button
                  key={i}
                  aria-pressed={o === active}
                  onClick={() => choosePoint(o)}
                >
                  <i style={{ background: color(unit, o[1]) }} />
                  <span>
                    {names[o[2]]}
                    <small>
                      {rooms[o[8] - 1].label} ·{" "}
                      {o[1] === 11 ? "DTK" : "L" + o[1]}
                      {conflict(o, rooms[o[8] - 1].label)
                        ? " · Montaj teyidi"
                        : o[11] === 6
                          ? " · Perde yüzü"
                          : ""}
                    </small>
                  </span>
                  <Crosshair size={16} />
                </button>
              ))}
            </div>
          </div>
          <footer>
            <a
              href="/selvi-santiye/elektrik-notlari.html"
              target="_blank"
              rel="noreferrer"
            >
              <BookOpen size={16} /> Proje notları
            </a>
            <button onClick={() => (active ? jump(active) : close())}>
              <Route size={17} />
              {active ? "Seçili ucu 3B’de gör" : "Tura dön"}
            </button>
          </footer>
        </article>
      </dialog>
    </>
  );
}
