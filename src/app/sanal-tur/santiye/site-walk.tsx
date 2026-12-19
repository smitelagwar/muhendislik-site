"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  Box,
  ChevronDown,
  CircleHelp,
  HardHat,
  Map as MapIcon,
  Sun,
  X,
} from "lucide-react";
import type { Room } from "../tour";
import type { startWalk } from "./walk";
import { SahnePlanSvg } from "../sahne/plan-svg";
import { CircuitPanel } from "../elektrik/circuit-panel";
import css from "./site.module.css";

const units = [10, 11, 12, 13, 14, 15, 0];
const unitName = (u: number) => (u ? "Daire " + u : "Ortak hol");

export function SiteWalk({
  rooms,
  initial,
  electric = false,
}: {
  rooms: Room[];
  initial: Room;
  electric?: boolean;
}) {
  const [room, setRoom] = useState(initial),
    [status, setStatus] = useState("loading"),
    [material, setMaterial] = useState("");
  const [popup, setPopup] = useState<"plan" | "help" | null>(null);
  const [unit, setUnit] = useState(room.unit),
    [level, setLevel] = useState(1.12);
  const canvas = useRef<HTMLCanvasElement>(null),
    mark = useRef<HTMLSpanElement>(null),
    stick = useRef<HTMLDivElement>(null),
    dialog = useRef<HTMLDialogElement>(null);
  const walk = useRef<Awaited<ReturnType<typeof startWalk>> | null>(null);
  useEffect(() => {
    const ctrl = new AbortController();
    void import("./walk")
      .then(async (m) => {
        if (ctrl.signal.aborted) return;
        const w = await m.startWalk(
          canvas.current!,
          ctrl.signal,
          rooms,
          initial,
          setRoom,
          setMaterial,
          mark.current!,
          stick.current!,
          electric,
        );
        if (ctrl.signal.aborted) return;
        walk.current = w;
        setStatus("ready");
      })
      .catch(() => {
        if (!ctrl.signal.aborted) {
          ctrl.abort();
          setStatus("error");
        }
      });
    return () => {
      ctrl.abort();
      walk.current = null;
    };
  }, [rooms, initial, electric]);
  useEffect(() => {
    walk.current?.pause(!!popup);
    if (popup) dialog.current?.showModal();
    else dialog.current?.close();
  }, [popup]);
  function go(next: Room) {
    walk.current?.go(next);
    setPopup(null);
  }
  const [inspecting, setInspecting] = useState(false);
  useEffect(() => {
    walk.current?.pause(inspecting || !!popup);
  }, [inspecting, popup]);
  const loaded = status === "ready";
  return (
    <section className={css.stage} data-walk={status}>
      <canvas
        ref={canvas}
        aria-label={
          electric
            ? "Mustafa Selvi elektrik turu"
            : "Mustafa Selvi ikinci kat şantiye turu"
        }
      />
      <div className={css.shade} />
      {electric && loaded && walk.current?.layout && (
        <CircuitPanel
          app={walk.current}
          data={walk.current.layout}
          room={room}
          rooms={rooms}
          onOpen={setInspecting}
        />
      )}
      <header className={css.top}>
        <Link href="/sanal-tur" title="Sanal Tur" aria-label="Kataloğa dön">
          <ArrowLeft size={20} />
        </Link>
        <div className={css.name}>
          <small>Mustafa Selvi · 2. Kat</small>
          <b>
            <HardHat size={19} /> {electric ? "Elektrik turu" : "Şantiye turu"}
          </b>
        </div>
        <Link
          href="/sanal-tur/tasiyici"
          className={css.structure}
          aria-label="Taşıyıcı sistem"
        >
          <Box size={18} />
          <span>Taşıyıcı sistem</span>
        </Link>
        <button
          aria-label="Tur kontrolleri"
          onClick={() => setPopup("help")}
          disabled={!loaded}
        >
          <CircleHelp size={20} />
        </button>
      </header>
      <div className={css.reticle} hidden={!loaded} />
      <div ref={stick} className={css.stick}>
        <i />
      </div>
      <div
        className={css.bottom}
        style={{ visibility: loaded ? "visible" : "hidden" }}
      >
        <div className={css.location}>
          <button
            className={css.map}
            onClick={() => {
              setUnit(room.unit);
              setPopup("plan");
            }}
            aria-label="Kat planını aç"
          >
            <SahnePlanSvg room={{ x: -200, y: -200 }} unit={room.unit} />
            <span ref={mark} />
            <MapIcon size={19} />
          </button>
          <label className={css.room}>
            <small>{unitName(room.unit)}</small>
            <strong>
              {room.label}
              <ChevronDown size={16} />
            </strong>
            <select
              aria-label="Oda"
              value={room.id}
              onChange={(e) => {
                go(rooms[+e.target.value - 1]);
                e.currentTarget.blur();
              }}
            >
              {units.map((u) => (
                <optgroup key={u} label={unitName(u)}>
                  {rooms
                    .filter((r) => r.unit === u)
                    .map((r) => (
                      <option value={r.id} key={r.id}>
                        {r.label}
                      </option>
                    ))}
                </optgroup>
              ))}
            </select>
          </label>
        </div>
        <span
          className={css.instructions}
          style={electric ? { display: "none" } : undefined}
        >
          <span>WASD ile yürü · Sürükle ve bak · Esc ile imleci bırak</span>
          <span>Solda yürü · Sağda bak</span>
        </span>
        {material && (
          <span className={css.tag}>
            <i />
            {material}
          </span>
        )}
      </div>
      {!loaded && (
        <div className={css.load} role="status">
          {status === "error" ? (
            <>
              3B sahne açılamadı.
              <button onClick={() => location.reload()}>Yeniden dene</button>
            </>
          ) : (
            <>
              <HardHat size={42} /> {electric ? "Elektrik turu" : "Şantiye"}{" "}
              hazırlanıyor…
            </>
          )}
        </div>
      )}
      <dialog
        ref={dialog}
        className={css.panel}
        onCancel={() => setPopup(null)}
        onClick={(e) => {
          if (e.target === dialog.current) setPopup(null);
        }}
      >
        <div>
          <div className={css.panelHead}>
            <h2>{popup === "plan" ? "Kat planı" : "Tur kontrolleri"}</h2>
            <button onClick={() => setPopup(null)} aria-label="Kapat">
              <X size={19} />
            </button>
          </div>
          {popup === "plan" ? (
            <>
              <SahnePlanSvg
                interactive
                unit={unit}
                room={room}
                onSelectUnit={setUnit}
              />
              <nav>
                {units.map((u) => (
                  <button
                    key={u}
                    aria-pressed={unit === u}
                    onClick={() => setUnit(u)}
                  >
                    {u ? "D" + u : "Hol"}
                  </button>
                ))}
              </nav>
              <div className={css.rooms}>
                {rooms
                  .filter((r) => r.unit === unit)
                  .map((r) => (
                    <button key={r.id} onClick={() => go(r)}>
                      {r.label}
                    </button>
                  ))}
              </div>
            </>
          ) : (
            <>
              <p>
                WASD veya yön tuşlarıyla yürü. Shift ile hızlan. Sürükleyerek
                bak veya sahneye tıkla ve fareyi serbestçe hareket ettir. Esc
                ile imleci geri al.
              </p>
              <p>
                Dokunmatik ekranda sol tarafta yürü, sağda bak. Kat planından
                daire, oda listesinden başlangıç noktası seç.
              </p>
              <p>
                Ortadaki noktayı kirişe getirince bölüm ve kiriş numarası, diğer
                yüzeylerde malzeme görünür. 20 cm duvarlar bims, 10 cm duvarlar
                tuğladır. Dokular ve dış manzara temsilidir.
              </p>
              {electric && (
                <p>
                  Hatlar ile devreyi seç. Renkli çizgi bağlantı şemasıdır. Nokta
                  listesiyle panoya ve alıcılara yaklaş. Montaj ve saha kontrolü
                  için proje notlarını incele.
                </p>
              )}
              <label className={css.light}>
                <Sun size={20} /> Aydınlık
                <input
                  type="range"
                  min=".6"
                  max="2.3"
                  step=".02"
                  value={level}
                  onChange={(e) => {
                    setLevel(+e.target.value);
                    walk.current?.light(+e.target.value);
                  }}
                />
              </label>
            </>
          )}
        </div>
      </dialog>
    </section>
  );
}
