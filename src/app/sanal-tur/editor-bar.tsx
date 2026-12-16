import { useEffect, useRef, useState } from "react";
import {
  Check,
  Download,
  Map,
  PenLine,
  Redo2,
  RotateCcw,
  RotateCw,
  Undo2,
  UserRound,
  Home,
  X,
} from "lucide-react";
import { useBelgeAccountOptional } from "@/components/belge-hesap/account-provider";
import type { Tour } from "./tour";
import { items } from "./layout-data";
import rooms from "../../../public/selvi/rooms.json";
import type { Selection } from "./editor";
import { connect, type Status } from "./storage";
import styles from "./tour.module.css";

const labels = {
  loading: "Açılıyor…",
  failed: "Kayıt açılamadı · Tekrar dene",
  pending: "Kaydediliyor…",
  saved: "Kaydedildi",
  offline: "Kayıt bekliyor · Tekrar dene",
  conflict: "Kayıt uyuşmuyor · Yenile",
};
export function EditorBar({
  editor,
  fps,
  locked,
  unit,
  grid,
  editing,
  setEditing,
  plan,
}: {
  unit: number;
  grid?: Uint8Array;
  editor: Tour["editor"];
  fps: () => void;
  locked: boolean;
  editing: boolean;
  setEditing: (on: boolean) => void;
  plan: () => void;
}) {
  const account = useBelgeAccountOptional()!,
    owner = account.user?.id;
  const [status, setStatus] = useState<Status>("loading");
  const [view, setView] = useState<Selection>();
  const link = useRef<ReturnType<typeof connect> | null>(null),
    requested = useRef(false);
  useEffect(() => editor.subscribe(setView), [editor]);
  useEffect(() => {
    editor.enable(false);
    setEditing(false);
    if (!owner) return;
    const connection = connect(editor, owner, setStatus);
    link.current = connection;
    return () => {
      connection.close();
      link.current = null;
    };
  }, [editor, owner, setEditing]);
  useEffect(() => {
    if (
      requested.current &&
      owner &&
      status !== "loading" &&
      status !== "failed"
    ) {
      requested.current = false;
      setEditing(true);
    }
  }, [owner, status, setEditing]);
  useEffect(() => {
    editor.enable(editing);
  }, [editing, editor]);
  const p = view?.piece,
    wall = p?.mode === "wall";
  if (!editing)
    return (
      <div className={styles.enter}>
        <button
          disabled={
            account.status === "loading" || (!!owner && status === "loading")
          }
          onClick={() => {
            if (!owner) {
              requested.current = true;
              account.openDialog();
            } else if (status === "failed") link.current?.retry();
            else {
              requested.current = false;
              setEditing(true);
              if (matchMedia("(pointer:fine)").matches) fps();
            }
          }}
          title="Eşyaları düzenle"
        >
          <PenLine />
          {owner && status === "failed"
            ? labels.failed
            : owner && status === "loading"
              ? "Açılıyor…"
              : status === "offline" && owner
                ? "Kayıt bekliyor"
                : status === "conflict" && owner
                  ? "Kayıt uyuşmuyor"
                  : "Düzenle"}
        </button>
        {owner && (
          <button
            aria-label="Hesabım"
            title={account.user?.username}
            onClick={account.openDialog}
          >
            <UserRound />
          </button>
        )}
      </div>
    );
  if (locked)
    return (
      <>
        <span className={styles.dot} data-warn={view?.invalid} />
        <div className={styles.fps} data-warn={view?.invalid} role="status">
          <strong>{view?.carrying ? p?.label : "Düzenleme"}</strong>
          {view?.carrying
            ? view.invalid
              ? "Yer uygun değil"
              : "Tıkla veya E · Bırak"
            : "Tıkla veya E · Al"}
          <span>
            {view?.carrying
              ? (wall
                  ? "Duvara hizala"
                  : "Q / R · Döndür　 Tekerlek · Mesafe") +
                "　 M · Oda　 Sağ tık · İptal"
              : "WASD · Yürü　 M · Plan"}
            　 Esc · Menü
          </span>
        </div>
        <span className={styles.saveBadge}>{labels[status]}</span>
      </>
    );
  return (
    <>
      {unit > 0 && !view?.carrying && (
        <select
          className={styles.inventory}
          value=""
          aria-label="Dairedeki eşyalar"
          onChange={(e) => {
            editor.select(e.target.value);
            e.target.blur();
          }}
        >
          <option value="" disabled>
            Eşya seç · Daire {unit}
          </option>
          {items
            .filter((i) => i.unit === unit)
            .map((i) => {
              const [x, y, z] = editor.position(i) ?? i.center;
              const room =
                rooms[
                  ((grid?.[Math.round(y * 25) * 1190 + Math.round(x * 25)] ??
                    0) &
                    127) -
                    1
                ];
              return (
                <option value={i.id} key={i.id}>
                  {i.label} ·{" "}
                  {room?.unit === unit ? room.label : "Daire " + unit} ·{" "}
                  {Math.round(z * 100)} cm · {i.id.split("-")[1]}
                </option>
              );
            })}
        </select>
      )}
      {view?.carrying && (
        <span className={styles.dot} data-warn={view.invalid} />
      )}
      <div className={styles.tools}>
        <button
          title={account.user?.username}
          aria-label="Hesabım"
          onClick={account.openDialog}
        >
          <UserRound />
        </button>
        <button
          className={styles.state}
          data-warn={["offline", "conflict", "failed"].includes(status)}
          disabled={["saved", "loading", "pending"].includes(status)}
          onClick={() => link.current?.retry()}
        >
          <span aria-live="polite">{labels[status]}</span>
        </button>
        <button aria-label="Kat planı" title="Kat planı" onClick={plan}>
          <Map />
        </button>
        <button
          aria-label="JSON indir"
          title="Değişiklikleri JSON olarak indir"
          onClick={() => link.current?.download()}
        >
          <Download /> JSON
        </button>
        <button
          className={styles.done}
          aria-label="Düzenlemeyi bitir"
          title="Tura dön"
          onClick={() => setEditing(false)}
        >
          <Check />
        </button>
      </div>
      <div className={styles.dock}>
        <div role="status" data-warn={view?.invalid}>
          <strong>{p ? p.label : "Düzenleme"}</strong>
          {view?.carrying ? (
            <button onClick={editor.use} disabled={view.invalid}>
              {view.invalid ? "Yer uygun değil" : "Buraya bırak"}
            </button>
          ) : view?.invalid ? (
            "Buraya sığmıyor · Başka bir yer dene"
          ) : p ? (
            wall ? (
              "Duvar boyunca sürükle"
            ) : (
              (p.mode === "ceiling" ? "Tavan · " : "Zemin · ") +
              view?.angle +
              "°"
            )
          ) : (
            "Eşyayı sürükle · Boşlukta bakışı çevir"
          )}
        </div>
        <div>
          <button
            className={styles.fpsButton}
            title="FPS moduna gir (F)"
            onClick={fps}
          >
            FPS
          </button>
          {p && !view?.carrying && (
            <button onClick={() => editor.lift()}>Taşı</button>
          )}
          <button
            title="Geri al"
            aria-label="Geri al"
            disabled={!view?.undo}
            onClick={() => editor.history(true)}
          >
            <Undo2 />
          </button>
          <button
            title="Yinele"
            aria-label="Yinele"
            disabled={!view?.redo}
            onClick={() => editor.history(false)}
          >
            <Redo2 />
          </button>
          {p && (
            <>
              {!wall && (
                <>
                  <button
                    title="Sola 15°"
                    aria-label="Sola 15°"
                    onClick={() => editor.rotate(15)}
                  >
                    <RotateCcw />
                  </button>
                  <button
                    title="Sağa 15°"
                    aria-label="Sağa 15°"
                    onClick={() => editor.rotate(-15)}
                  >
                    <RotateCw />
                  </button>
                  <button title="Çeyrek tur" onClick={() => editor.rotate(90)}>
                    90°
                  </button>
                </>
              )}
              <button
                disabled={!view?.changed}
                aria-label="İlk konuma getir"
                title="İlk konuma getir"
                onClick={() => editor.reset()}
              >
                <Home />
              </button>
              <button
                title="Seçimi kaldır"
                aria-label="Seçimi kaldır"
                onClick={editor.clear}
              >
                <X />
              </button>
            </>
          )}
        </div>
      </div>
    </>
  );
}
