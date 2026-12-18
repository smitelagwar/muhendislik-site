"use client";

import { useEffect, useRef, useState } from "react";
import {
  BookmarkPlus,
  Check,
  Columns2,
  Copy,
  Trash2,
  LibraryBig,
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
import {
  canPark,
  isCopy,
  kitchenItem,
  parentOf,
  type Layout,
} from "./layout-data";
import rooms from "../../../public/selvi/rooms.json";
import { Library } from "./library";
import type { Selection } from "./editor";
import { connect, type Status } from "./storage";
import styles from "./tour.module.css";

export type TourMode = "original" | "personal" | "version";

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
  mode = "personal",
  currentRoomId,
  compareOriginal = false,
  onToggleCompare,
  onSwitchToPersonal,
  onModalChange,
  appRedraw,
}: {
  unit: number;
  grid?: Uint8Array;
  editor: Tour["editor"];
  fps: () => void;
  locked: boolean;
  editing: boolean;
  setEditing: (on: boolean) => void;
  plan: () => void;
  mode?: TourMode;
  currentRoomId?: number;
  compareOriginal?: boolean;
  onToggleCompare?: () => void;
  onSwitchToPersonal?: () => void;
  onModalChange?: (open: boolean) => void;
  appRedraw?: () => void;
}) {
  const account = useBelgeAccountOptional()!;
  const owner = account.user?.id;
  const [status, setStatus] = useState<Status>("loading");
  const [view, setView] = useState<Selection>();
  const link = useRef<ReturnType<typeof connect> | null>(null);
  const requested = useRef(false);

  // Track latest personal layout & save callback for safe read-only compare and named snapshots
  const latestLayoutRef = useRef<Layout>({});
  const latestSaveRef = useRef<(next: Layout) => void>(() => {});
  const compareRef = useRef(compareOriginal);
  const connectedRef = useRef(false);

  // Save named version modal state
  const [saveDialogOpen, setSaveDialogOpen] = useState(false);
  const [versionName, setVersionName] = useState("");
  const [saveBusy, setSaveBusy] = useState(false);
  const [saveFeedback, setSaveFeedback] = useState<{
    kind: "ok" | "err";
    text: string;
  } | null>(null);

  useEffect(() => {
    onModalChange?.(saveDialogOpen);
  }, [saveDialogOpen, onModalChange]);

  useEffect(() => {
    compareRef.current = compareOriginal;
    if (mode !== "personal" || !connectedRef.current) return;
    if (compareOriginal) {
      setEditing(false);
      editor.enable(false);
      editor.load({}, () => {});
      appRedraw?.();
    } else {
      editor.load(latestLayoutRef.current, latestSaveRef.current);
      appRedraw?.();
    }
  }, [compareOriginal, editor, mode, setEditing, appRedraw]);

  useEffect(() => editor.subscribe(setView), [editor]);

  // Connect to storage ONLY in personal mode when signed in.
  // Original and version modes strictly NEVER call connect() or PUT /api/sanal-tur.
  useEffect(() => {
    editor.enable(false);
    setEditing(false);
    connectedRef.current = false;
    if (mode !== "personal" || !owner) return;

    const proxyEditor: Tour["editor"] = {
      ...editor,
      load(next: Layout, fn: (updated: Layout) => void) {
        latestLayoutRef.current = next;
        const wrappedSave = (updated: Layout) => {
          latestLayoutRef.current = updated;
          fn(updated);
        };
        latestSaveRef.current = wrappedSave;
        connectedRef.current = true;
        if (!compareRef.current) {
          editor.load(next, wrappedSave);
          appRedraw?.();
        }
      },
    };

    const connection = connect(proxyEditor, owner, setStatus);
    link.current = connection;
    return () => {
      connectedRef.current = false;
      connection.close();
      link.current = null;
    };
  }, [editor, mode, owner, setEditing, appRedraw]);

  useEffect(() => {
    if (
      mode === "personal" &&
      requested.current &&
      owner &&
      status !== "loading" &&
      status !== "failed"
    ) {
      requested.current = false;
      setEditing(true);
    }
  }, [mode, owner, status, setEditing]);

  useEffect(() => {
    editor.enable(mode === "personal" && !compareOriginal && editing);
  }, [compareOriginal, editing, editor, mode]);

  async function handleSaveVersion() {
    const clean = versionName.trim();
    if (!clean) {
      setSaveFeedback({ kind: "err", text: "Lütfen bir sürüm adı yazın." });
      return;
    }
    setSaveBusy(true);
    setSaveFeedback(null);
    try {
      const res = await fetch("/api/sanal-tur/surumler", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "save",
          projectId: "mustafa-selvi",
          name: clean,
          lastRoomId: currentRoomId ?? null,
          layout: latestLayoutRef.current,
        }),
      });
      if (!res.ok) {
        const err = (await res.json().catch(() => ({}))) as { error?: string };
        setSaveFeedback({
          kind: "err",
          text: err.error || "Sürüm kaydedilemedi.",
        });
        return;
      }
      setSaveFeedback({
        kind: "ok",
        text: `“${clean}” sürümü Düzenlerim listesine eklendi.`,
      });
      setVersionName("");
      setTimeout(() => {
        setSaveDialogOpen(false);
        setSaveFeedback(null);
      }, 950);
    } catch {
      setSaveFeedback({
        kind: "err",
        text: "Bağlantı hatası nedeniyle sürüm kaydedilemedi.",
      });
    } finally {
      setSaveBusy(false);
    }
  }

  // Version inspection mode uses its own read-only banner inside Interior
  if (mode === "version") {
    return null;
  }

  // Strictly read-only original tour mode
  if (mode === "original") {
    return (
      <div className={styles.enter}>
        <button
          onClick={() => {
            if (!owner) {
              account.openDialog();
              onSwitchToPersonal?.();
            } else {
              onSwitchToPersonal?.();
            }
          }}
          title="Kendi kişisel düzenini aç ve eşyaları düzenle"
        >
          <PenLine />
          Kendi düzenimle düzenle
        </button>
        {owner && (
          <button
            aria-label="Hesabım"
            title={account.user?.username}
            onClick={() => account.openDialog()}
          >
            <UserRound />
          </button>
        )}
      </div>
    );
  }

  const saveModal = saveDialogOpen && (
    <div
      className={styles.versionModalBackdrop}
      onClick={(e) => {
        if (e.target === e.currentTarget && !saveBusy) {
          setSaveDialogOpen(false);
          setSaveFeedback(null);
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="surum-kaydet-title"
        className={styles.versionModal}
      >
        <h3 id="surum-kaydet-title">Sürüm olarak kaydet</h3>
        <p>
          Güncel yerleşiminizin değişmez bir kopyasını adlandırarak saklayın
          (ör. Mutfak A, Salon B). Mevcut düzeniniz çalışmaya devam eder.
        </p>
        <input
          type="text"
          maxLength={80}
          value={versionName}
          placeholder="Örn. Mutfak A"
          autoFocus
          onChange={(e) => setVersionName(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              void handleSaveVersion();
            } else if (e.key === "Escape" && !saveBusy) {
              setSaveDialogOpen(false);
            }
          }}
        />
        {saveFeedback && (
          <p
            style={{
              color: saveFeedback.kind === "ok" ? "#e1ff74" : "#fca5a5",
            }}
          >
            {saveFeedback.text}
          </p>
        )}
        <div className={styles.versionModalActions}>
          <button
            type="button"
            className={styles.versionModalSecondary}
            disabled={saveBusy}
            onClick={() => {
              setSaveDialogOpen(false);
              setSaveFeedback(null);
            }}
          >
            Vazgeç
          </button>
          <button
            type="button"
            className={styles.versionModalPrimary}
            disabled={saveBusy || !versionName.trim()}
            onClick={() => void handleSaveVersion()}
          >
            {saveBusy ? "Kaydediliyor…" : "Sürümü kaydet"}
          </button>
        </div>
      </div>
    </div>
  );

  const p = view?.piece;
  const wall = p?.mode === "wall";

  if (!editing) {
    return (
      <>
        {saveModal}
        <div className={styles.enter}>
          <button
            disabled={
              account.status === "loading" || (!!owner && status === "loading")
            }
            onClick={() => {
              if (!owner) {
                requested.current = true;
                account.openDialog();
              } else if (status === "failed") {
                link.current?.retry();
              } else {
                if (compareOriginal && onToggleCompare) onToggleCompare();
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
          {owner && status !== "loading" && status !== "failed" && (
            <button
              aria-label="Sürüm olarak kaydet"
              title="Adlandırılmış sürüm olarak kaydet"
              onClick={() => {
                setSaveFeedback(null);
                setSaveDialogOpen(true);
              }}
            >
              <BookmarkPlus />
            </button>
          )}
          {owner && onToggleCompare && status !== "loading" && (
            <button
              aria-label="Orijinalle karşılaştır"
              title={
                compareOriginal
                  ? "Kişisel düzenime dön"
                  : "Aynı kameradan orijinalle karşılaştır"
              }
              onClick={onToggleCompare}
            >
              <Columns2 />
            </button>
          )}
          {owner && (
            <button
              aria-label="Hesabım"
              title={account.user?.username}
              onClick={() => account.openDialog()}
            >
              <UserRound />
            </button>
          )}
        </div>
      </>
    );
  }

  const kitchen = p && kitchenItem(p);
  const group = p && !isCopy(p) && (p.label === "Kombi dolabı" || parentOf(p));
  const angle = view?.angle + "°" + (view?.narrow ? " · 58 cm" : "");
  const preview = view?.carrying && p && (
    <div className={styles.inspector} data-warn={view.invalid}>
      <span>{p.label}</span>
      <b>{angle}</b>
    </div>
  );
  const groupHint =
    p?.label === "Kombi dolabı" ? "Sadece kombi" : p && parentOf(p)?.label;

  if (locked)
    return (
      <>
        {preview}
        <span className={styles.dot} data-warn={view?.invalid} />
        <div className={styles.fps} data-warn={view?.invalid} role="status">
          <strong>{view?.carrying ? p?.label : "Düzenleme"}</strong>
          {view?.carrying
            ? view.invalid
              ? view.reason || "Yer uygun değil"
              : "Tıkla veya E · Bırak"
            : view?.invalid
              ? view.reason
              : "Tıkla veya E · Al"}
          <span>
            {view?.carrying
              ? (wall
                  ? view.freestanding
                    ? "Zemin · Q / R · 90°"
                    : "Duvara hizala"
                  : p?.mode === "surface"
                    ? "Q / R · 90°　 Masa veya tezgâha bak"
                    : "Q / R · 90°　 Tekerlek · Mesafe") +
                "　 M · Oda　 Sağ tık · İptal"
              : view?.undo
                ? "WASD · Yürü　 Ctrl + Z · Geri al"
                : "WASD · Yürü　 M · Plan"}
            　 Esc · Menü
          </span>
          <span>
            {view?.carrying
              ? (view.pendingCopy ? "Yeni kopya" : "C · Kopyala　 Del · Sil") +
                (p && canPark(p) ? "　 T · Zemin / Otomatik" : "")
              : p
                ? p.label + " · C Kopyala　Del Sil　I Kütüphane"
                : "I · Kütüphane"}
          </span>
          {view?.carrying && (group || kitchen) && (
            <span className={styles.shortcuts}>
              {group && <>G · {groupHint}　</>}
              {kitchen && <>K · Kombi karşıya, buzdolabı nişe (58 cm)</>}
            </span>
          )}
        </div>
        <span className={styles.saveBadge}>{labels[status]}</span>
      </>
    );

  return (
    <>
      {saveModal}
      {preview}
      {unit > 0 && !view?.carrying && !view?.library && (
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
          {editor
            .inventory()
            .sort((a, b) => a.label.localeCompare(b.label, "tr"))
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
      {unit > 0 && (
        <button
          className={styles.libraryToggle}
          onClick={editor.openLibrary}
          aria-label="Eşya kütüphanesi"
          title="Eşya kütüphanesi (I)"
        >
          <LibraryBig />
          Kütüphane
        </button>
      )}
      {view?.library && <Library editor={editor} unit={unit} />}
      <div className={styles.tools}>
        <button
          title={account.user?.username}
          aria-label="Hesabım"
          onClick={() => account.openDialog()}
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
        <button
          aria-label="Sürüm olarak kaydet"
          title="Sürüm olarak kaydet"
          onClick={() => {
            setSaveFeedback(null);
            setSaveDialogOpen(true);
          }}
        >
          <BookmarkPlus /> Sürüm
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
      {p && (
        <div className={styles.placement}>
          {!view?.pendingCopy && (
            <button
              aria-label="Kopyala"
              title="Kopyala (C)"
              onClick={editor.duplicate}
            >
              <Copy />
              Kopyala
            </button>
          )}
          {!view?.pendingCopy && (
            <button
              aria-label="Sil"
              title="Sil (Delete)"
              onClick={editor.erase}
            >
              <Trash2 />
              Sil
            </button>
          )}
          {canPark(p) && (
            <button onClick={editor.park}>
              {view?.forced ? "Otomatik hizala" : "Zemine al"}
            </button>
          )}
          {group && <button onClick={editor.toggleGroup}>{groupHint}</button>}
          {kitchen && (
            <button onClick={editor.planKitchen}>
              Kombi karşıya · Buzdolabı nişe (58 cm)
            </button>
          )}
        </div>
      )}
      <div className={styles.dock}>
        <div role="status" data-warn={view?.invalid}>
          <strong>{p ? p.label : "Düzenleme"}</strong>
          {view?.carrying ? (
            <button onClick={editor.use} disabled={view.invalid}>
              {view.invalid ? view.reason || "Yer uygun değil" : "Buraya bırak"}
            </button>
          ) : view?.invalid ? (
            view.reason || "Buraya sığmıyor · Başka bir yer dene"
          ) : p ? (
            wall ? (
              "Duvar boyunca sürükle"
            ) : (
              (p.mode === "ceiling"
                ? "Tavan · "
                : p.mode === "surface"
                  ? "Yüzey · "
                  : "Zemin · ") +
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
              {(!wall || canPark(p)) && (
                <>
                  <button
                    title="Sola 90°"
                    aria-label="Sola 90°"
                    onClick={() => editor.rotate(90)}
                  >
                    <RotateCcw />
                  </button>
                  <button
                    title="Sağa 90°"
                    aria-label="Sağa 90°"
                    onClick={() => editor.rotate(-90)}
                  >
                    <RotateCw />
                  </button>
                </>
              )}
              <button
                disabled={!view?.changed || isCopy(p)}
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
