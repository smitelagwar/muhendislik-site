"use client";
import { useEffect, useRef, useState } from "react";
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
  app: { show: (u: number, i: number) => void; focus: (o: Device) => void };
  data: Layout;
  room: Room;
  rooms: Room[];
  onOpen: (b: boolean) => void;
};
export function CircuitPanel({ app, data, room, rooms, onOpen }: Props) {
  const [unit, setUnit] = useState(room.unit || 10),
    [line, setLine] = useState(0);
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
  function close() {
    ref.current?.close();
    onOpen(false);
  }
  function open() {
    ref.current?.showModal();
    onOpen(true);
  }
  function jump(o: Device) {
    setLine(o[1] || line);
    app.focus(o);
    close();
  }
  function select(u: number) {
    setUnit(u);
    setLine(0);
  }
  useEffect(() => {
    if (room.unit && room.unit !== unit) select(room.unit);
  }, [room.unit]);
  useEffect(() => {
    app.show(unit, line);
    return () => app.show(unit, 0);
  }, [unit, line, app]);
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
      open();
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
          <button aria-label="Hat seçimini temizle" onClick={() => setLine(0)}>
            <X size={16} />
          </button>
        )}
        <small>
          {line
            ? "Şematik iz · Uygulama güzergâhı değildir"
            : "Duvar inişleri · Temsili montaj"}
        </small>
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
          <div className={s.grid}>
            <div className={s.left}>
              <div className={s.choices}>
                {choices.map((i) => (
                  <button
                    key={i}
                    aria-pressed={i === line}
                    onClick={() => setLine(i)}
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
                        opacity={line ? 1 : 0.8}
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
                  {devices.map((o, i) => (
                    <g
                      key={i}
                      transform={"translate(" + o[9] + " " + o[10] + ")"}
                      onClick={() => jump(o)}
                    >
                      <title>
                        {names[o[2]]} · {rooms[o[8] - 1].label}
                      </title>
                      <circle r="22" fill="transparent" />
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
                Şema bağlantıyı gösterir. Montaj yerleri temsilidir. Noktaya
                dokunarak yaklaş.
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
              {rows.map((o, i) => (
                <button key={i} onClick={() => jump(o)}>
                  <i style={{ background: color(unit, o[1]) }} />
                  <span>
                    {names[o[2]]}
                    <small>
                      {rooms[o[8] - 1].label} ·{" "}
                      {o[1] === 11 ? "DTK" : "L" + o[1]}
                      {o[11] === 6 ? " · Perde yüzü" : ""}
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
            <button onClick={close}>
              <Route size={17} />
              {line ? "Hattı 3B izle" : "Tura dön"}
            </button>
          </footer>
        </article>
      </dialog>
    </>
  );
}
