"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowUpRight,
  Download,
  FileUp,
  Link2,
  Radio,
  X,
} from "lucide-react";
import { parseSupportedInvite } from "@/lib/sanal-tur/catalog";
import styles from "../sahne.module.css";

export type LiveMeetingSummary = {
  id: string;
  title: string;
  state: "live" | "closed";
  revision: number;
  started_at: string;
  owner: boolean;
};

function formatDate(iso: string): string {
  if (!iso) return "";
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "";
    return d.toLocaleString("tr-TR", {
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

export function GorusmelerimDrawer({
  ownerId,
  onStartLive,
  onRequestLoginForInvite,
  onRequestLogin,
  onClose,
}: {
  ownerId: string | undefined;
  onStartLive: () => void;
  onRequestLoginForInvite: (inviteToken: string) => void;
  onRequestLogin: () => void;
  onClose: () => void;
}) {
  const router = useRouter();
  const drawerRef = useRef<HTMLDivElement>(null);
  const [meetings, setMeetings] = useState<LiveMeetingSummary[]>([]);
  const [loading, setLoading] = useState(Boolean(ownerId));
  const [error, setError] = useState<string | null>(null);
  const [inviteInput, setInviteInput] = useState("");
  const [inviteBusy, setInviteBusy] = useState(false);
  const [inviteError, setInviteError] = useState<string | null>(null);
  const [downloadBusyId, setDownloadBusyId] = useState<string | null>(null);

  const [importDoc, setImportDoc] = useState<Record<string, unknown> | null>(
    null,
  );
  const [importTitle, setImportTitle] = useState<string>("");
  const [importError, setImportError] = useState<string | null>(null);
  const [importBusy, setImportBusy] = useState(false);

  useEffect(() => {
    drawerRef.current?.focus();
  }, []);

  useEffect(() => {
    if (!ownerId) return;
    let cancelled = false;
    fetch("/api/sanal-tur/canli", { cache: "no-store" })
      .then((res) => {
        if (res.status === 401) return [];
        if (!res.ok) throw new Error();
        return res.json() as Promise<LiveMeetingSummary[]>;
      })
      .then((rows) => {
        if (cancelled) return;
        setMeetings(Array.isArray(rows) ? rows : []);
        setError(null);
        setLoading(false);
      })
      .catch(() => {
        if (cancelled) return;
        setError("Görüşme listesi şu an alınamadı.");
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [ownerId]);

  async function handleJoinByInvite() {
    setInviteError(null);
    const origin =
      typeof window !== "undefined" ? window.location.origin : undefined;
    const token = parseSupportedInvite(inviteInput, origin);
    if (!token) {
      setInviteError(
        "Geçersiz davet bağlantısı veya kodu. Bu siteden alınmış bir /sanal-tur/katil bağlantısı veya 64 karakterli kod girin.",
      );
      return;
    }
    if (!ownerId) {
      onRequestLoginForInvite(token);
      return;
    }
    setInviteBusy(true);
    try {
      const res = await fetch("/api/sanal-tur/canli/join", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ invite: token }),
      });
      if (!res.ok) {
        setInviteError(
          res.status === 404
            ? "Davet süresi dolmuş, iptal edilmiş veya başka bir hesap tarafından kullanılmış."
            : "Görüşmeye katılım tamamlanamadı.",
        );
        return;
      }
      const data = (await res.json()) as { id: string };
      setInviteInput("");
      router.push(`/sanal-tur/canli?id=${encodeURIComponent(data.id)}`);
    } catch {
      setInviteError("Bağlantı hatası nedeniyle katılım yapılamadı.");
    } finally {
      setInviteBusy(false);
    }
  }

  async function handleDownloadMeeting(meeting: LiveMeetingSummary) {
    setDownloadBusyId(meeting.id);
    setError(null);
    try {
      const res = await fetch(
        `/api/sanal-tur/canli/${encodeURIComponent(meeting.id)}`,
        { cache: "no-store" },
      );
      if (!res.ok) throw new Error();
      const json = (await res.json()) as { document: Record<string, unknown> };
      const blob = new Blob([JSON.stringify(json.document, null, 2)], {
        type: "application/json",
      });
      const href = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = href;
      a.download = `selvi-gorusme-${meeting.started_at.slice(0, 10)}.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(href), 1500);
    } catch {
      setError("Görüşme JSON dosyası indirilemedi.");
    } finally {
      setDownloadBusyId(null);
    }
  }

  async function handleFileSelected(file: File | null) {
    setImportError(null);
    setImportDoc(null);
    setImportTitle("");
    if (!file) return;
    if (file.size > 4_000_000) {
      setImportError("Dosya boyutu 4 MB sınırını aşıyor.");
      return;
    }
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as Record<string, unknown>;
      if (parsed?.schema === "selvi-layout-v1") {
        setImportError(
          "Bu dosya kişisel düzen dışa aktarımıdır (selvi-layout-v1). Görüşme arşivi içe aktarma yalnızca canli-tur-v1 dosyalarını kabul eder.",
        );
        return;
      }
      if (parsed?.schema !== "canli-tur-v1") {
        setImportError(
          "Desteklenmeyen JSON biçimi. Yalnızca canli-tur-v1 görüşme arşivi dosyaları içe aktarılabilir.",
        );
        return;
      }
      setImportDoc(parsed);
      setImportTitle(
        typeof parsed.title === "string" && parsed.title.trim()
          ? parsed.title.trim()
          : file.name,
      );
    } catch {
      setImportError("JSON dosyası okunamadı.");
    }
  }

  async function handleImportAsArchive() {
    if (!importDoc) return;
    if (!ownerId) {
      onRequestLogin();
      return;
    }
    setImportBusy(true);
    setImportError(null);
    try {
      const operationId =
        typeof crypto !== "undefined" && "randomUUID" in crypto
          ? crypto.randomUUID()
          : "00000000-0000-4000-8000-" + Date.now().toString(16).slice(-12);
      const res = await fetch("/api/sanal-tur/canli/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ operationId, document: importDoc }),
      });
      if (!res.ok) {
        setImportError(
          res.status === 422
            ? "Arşiv dosyası doğrulanamadı (yalnızca tamamlanmış görüşme arşivleri içe aktarılabilir)."
            : "İçe aktarma tamamlanamadı.",
        );
        return;
      }
      const data = (await res.json()) as { id: string };
      router.push(`/sanal-tur/canli?id=${encodeURIComponent(data.id)}`);
    } catch {
      setImportError("İçe aktarma sırasında bağlantı hatası oluştu.");
    } finally {
      setImportBusy(false);
    }
  }

  const liveMeetings = meetings.filter((m) => m.state === "live");
  const closedMeetings = meetings.filter((m) => m.state === "closed");

  return (
    <div
      className={`${styles.backdrop} ${styles.backdropDrawer}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={drawerRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="gorusmelerim-title"
        className={styles.drawer}
      >
        <div className={styles.drawerWrap}>
          <div className={`${styles.modalTop} ${styles.drawerTop}`}>
            <h2 id="gorusmelerim-title" className={styles.drawerTitle}>
              Görüşmelerim
            </h2>
            <button
              type="button"
              className={`${styles.ico} ${styles.modalClose}`}
              aria-label="Kapat"
              onClick={onClose}
            >
              <X size={22} strokeWidth={1.7} />
            </button>
          </div>

          <button
            type="button"
            className={`${styles.primary} ${styles.modalPrimary}`}
            style={{ marginTop: 0 }}
            onClick={onStartLive}
          >
            <span style={{ display: "inline-flex", alignItems: "center", gap: 10 }}>
              <Radio size={20} strokeWidth={1.8} />
              Canlı tur başlat
            </span>
            <ArrowUpRight size={20} strokeWidth={1.7} />
          </button>

          {error && (
            <div className={`${styles.notice} ${styles.noticeError}`}>
              {error}
            </div>
          )}

          {!ownerId ? (
            <div className={styles.notice} style={{ marginTop: 22 }}>
              Açık görüşmelerinizi ve tamamlanan arşivinizi görmek için giriş
              yapın.
              <div style={{ marginTop: 12 }}>
                <button
                  type="button"
                  className={styles.secondaryBtn}
                  onClick={onRequestLogin}
                >
                  Giriş yap
                </button>
              </div>
            </div>
          ) : loading ? (
            <p className={styles.modalText}>Görüşmeleriniz yükleniyor…</p>
          ) : (
            <>
              <div className={styles.sectionHeading}>
                Açık görüşmeler ({liveMeetings.length})
              </div>
              {liveMeetings.length === 0 ? (
                <p className={styles.modalSmall}>
                  Şu an devam eden bir canlı görüşmeniz yok.
                </p>
              ) : (
                liveMeetings.map((m) => (
                  <Link
                    key={m.id}
                    prefetch={false}
                    href={`/sanal-tur/canli?id=${encodeURIComponent(m.id)}`}
                    className={styles.entry}
                  >
                    <span className={styles.entryBody}>
                      <span className={styles.entryTitle}>{m.title}</span>
                      <span className={styles.entryMeta}>
                        {m.owner ? "Ev sahibi" : "Katılımcı"} ·{" "}
                        {formatDate(m.started_at)} · Görüşmeye dön
                      </span>
                    </span>
                    <ArrowUpRight size={20} strokeWidth={1.7} />
                  </Link>
                ))
              )}

              <div className={styles.sectionHeading}>
                Tamamlanan görüşmeler ({closedMeetings.length})
              </div>
              {closedMeetings.length === 0 ? (
                <p className={styles.modalSmall}>
                  Tamamlanmış görüşme kaydınız henüz yok.
                </p>
              ) : (
                closedMeetings.map((m) => (
                  <div
                    key={m.id}
                    className={styles.snapshotRow}
                    style={{ paddingBlock: 14 }}
                  >
                    <Link
                      prefetch={false}
                      href={`/sanal-tur/canli?id=${encodeURIComponent(m.id)}`}
                      className={styles.entry}
                      style={{ borderTop: "none", padding: 0 }}
                    >
                      <span className={styles.entryBody}>
                        <span className={styles.entryTitle}>{m.title}</span>
                        <span className={styles.entryMeta}>
                          {m.owner ? "Ev sahibi" : "Paylaşılan arşiv"} ·{" "}
                          {formatDate(m.started_at)} · İncele
                        </span>
                      </span>
                      <ArrowUpRight size={19} strokeWidth={1.7} />
                    </Link>
                    {m.owner && (
                      <div className={styles.subActions} style={{ marginTop: 4 }}>
                        <button
                          type="button"
                          className={styles.textAction}
                          disabled={downloadBusyId === m.id}
                          onClick={() => void handleDownloadMeeting(m)}
                        >
                          <Download size={14} strokeWidth={1.7} />
                          {downloadBusyId === m.id
                            ? "İndiriliyor…"
                            : "JSON indir"}
                        </button>
                      </div>
                    )}
                  </div>
                ))
              )}
            </>
          )}

          <div className={styles.sectionHeading}>
            <Link2
              size={14}
              strokeWidth={1.8}
              style={{ display: "inline", marginRight: 6 }}
            />
            Davetle katıl
          </div>
          <label htmlFor="davet-baglanti" className={styles.fieldLabel}>
            Davet bağlantısı veya kodu
          </label>
          <input
            id="davet-baglanti"
            type="text"
            value={inviteInput}
            onChange={(e) => {
              setInviteInput(e.target.value);
              setInviteError(null);
            }}
            placeholder="/sanal-tur/katil#davet=… veya 64 karakterli kod"
            className={styles.fieldInput}
            autoComplete="off"
          />
          {inviteError && (
            <div className={`${styles.notice} ${styles.noticeError}`}>
              {inviteError}
            </div>
          )}
          <div style={{ marginTop: 10 }}>
            <button
              type="button"
              className={styles.secondaryBtn}
              disabled={inviteBusy || !inviteInput.trim()}
              onClick={() => void handleJoinByInvite()}
            >
              {inviteBusy ? "Katılınıyor…" : "Görüşmeye katıl"}
            </button>
          </div>

          <div className={styles.sectionHeading}>
            <FileUp
              size={14}
              strokeWidth={1.8}
              style={{ display: "inline", marginRight: 6 }}
            />
            JSON içe aktar
          </div>
          <p className={styles.modalSmall}>
            Tamamlanmış bir <code>canli-tur-v1</code> görüşme arşivini
            hesabınıza özel arşiv olarak aktarabilir veya Canlı Tur
            stüdyosunda dosyadan açabilirsiniz.
          </p>
          <div className={styles.subActions} style={{ marginTop: 10 }}>
            <label
              className={styles.secondaryBtn}
              style={{ cursor: "pointer" }}
            >
              JSON dosyası seç
              <input
                type="file"
                accept=".json,application/json"
                style={{ display: "none" }}
                onChange={(e) => {
                  const file = e.target.files?.[0] ?? null;
                  void handleFileSelected(file);
                  e.target.value = "";
                }}
              />
            </label>
            <Link
              prefetch={false}
              href="/sanal-tur/canli"
              className={styles.textAction}
            >
              Dosyadan aç (Canlı Tur stüdyosu)
              <ArrowUpRight size={15} strokeWidth={1.7} />
            </Link>
          </div>

          {importError && (
            <div className={`${styles.notice} ${styles.noticeError}`}>
              {importError}
            </div>
          )}

          {importDoc && (
            <div className={styles.confirmBox}>
              <strong>{importTitle}</strong>
              <span className={styles.modalSmall}>
                Geçerli bir <code>canli-tur-v1</code> görüşme arşivi algılandı.
              </span>
              <div className={styles.confirmActions}>
                <button
                  type="button"
                  className={styles.primary}
                  style={{ height: 44, paddingInline: 18, fontSize: 14, gap: 10 }}
                  disabled={importBusy}
                  onClick={() => void handleImportAsArchive()}
                >
                  {importBusy
                    ? "Aktarılıyor…"
                    : "Yeni özel görüşme olarak içe aktar"}
                  <ArrowUpRight size={16} strokeWidth={1.7} />
                </button>
                <button
                  type="button"
                  className={styles.secondaryBtn}
                  onClick={() => {
                    setImportDoc(null);
                    setImportTitle("");
                  }}
                >
                  Temizle
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
