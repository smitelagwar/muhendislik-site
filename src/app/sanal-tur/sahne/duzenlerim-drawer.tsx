"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowUpRight,
  ChevronDown,
  ChevronUp,
  Columns2,
  Download,
  History,
  RotateCcw,
  Trash2,
  X,
} from "lucide-react";
import {
  findExactGalleryIndexForRoom,
  roomDisplayLocation,
  type TourProject,
} from "@/lib/sanal-tur/catalog";
import type {
  DiffOperation,
  LayoutDiffSummary,
} from "@/lib/sanal-tur/layout-diff";
import styles from "../sahne.module.css";

export type LayoutVersionItem = {
  id: string;
  projectId: string;
  sceneVersion: string;
  name: string;
  kind: "named" | "recovery";
  lastRoomId: number | null;
  changeCount: number;
  createdAt: string;
};

export type LayoutOverviewResponse = {
  owner: string;
  projectId: string;
  ephemeralStorage: boolean;
  current: {
    hasLayout: boolean;
    version: number;
    updatedAt: string | null;
    lastRoomId: number | null;
    changeCount: number;
    diff?: LayoutDiffSummary;
  };
  versions: LayoutVersionItem[];
};

function formatDate(iso: string | null): string {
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

function opLabel(op: DiffOperation): string {
  switch (op) {
    case "added":
      return "Eklendi";
    case "deleted":
      return "Silindi";
    case "rotated":
      return "Döndürüldü";
    default:
      return "Taşındı";
  }
}

function previewForRoom(project: TourProject, roomId: number | null): string {
  if (!roomId) return project.coverImage;
  const room = project.rooms.find((r) => r.id === roomId);
  if (!room) return project.coverImage;
  const idx = findExactGalleryIndexForRoom(project.gallery, room);
  return idx >= 0 ? project.gallery[idx].src : project.coverImage;
}

function roomTextForId(project: TourProject, roomId: number | null): string {
  if (!roomId) return "";
  const room = project.rooms.find((r) => r.id === roomId);
  return room ? roomDisplayLocation(room) : "";
}

function hasPendingLocalDraft(ownerId: string | undefined): boolean {
  if (!ownerId) return false;
  try {
    return Boolean(window.localStorage.getItem("selvi.v1." + ownerId));
  } catch {
    return false;
  }
}

export function DuzenlerimDrawer({
  project,
  ownerId,
  selectedRoomId,
  onRequestLogin,
  onDataChanged,
  onClose,
}: {
  project: TourProject;
  ownerId: string | undefined;
  selectedRoomId: number;
  onRequestLogin: () => void;
  onDataChanged: () => void;
  onClose: () => void;
}) {
  const router = useRouter();
  const drawerRef = useRef<HTMLDivElement>(null);
  const [data, setData] = useState<LayoutOverviewResponse | null>(null);
  const [loading, setLoading] = useState(Boolean(ownerId));
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [showCurrentDiff, setShowCurrentDiff] = useState(false);
  const [openDiffVersionId, setOpenDiffVersionId] = useState<string | null>(
    null,
  );
  const [versionDiffs, setVersionDiffs] = useState<
    Record<string, LayoutDiffSummary>
  >({});
  const [diffLoadingId, setDiffLoadingId] = useState<string | null>(null);

  const [restoreTarget, setRestoreTarget] = useState<LayoutVersionItem | null>(
    null,
  );
  const [restoreBusy, setRestoreBusy] = useState(false);
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [exportBusyId, setExportBusyId] = useState<string | null>(null);

  const fetchOverview = useCallback(async () => {
    if (!ownerId) {
      setData(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/sanal-tur/surumler?projectId=${encodeURIComponent(project.id)}&diff=1`,
        { cache: "no-store" },
      );
      if (!res.ok) {
        if (res.status === 401) {
          setData(null);
          return;
        }
        throw new Error("Düzen bilgileri alınamadı.");
      }
      const json = (await res.json()) as LayoutOverviewResponse;
      setData(json);
    } catch {
      setError("Kayıtlı düzenler şu an yüklenemedi. Lütfen tekrar deneyin.");
    } finally {
      setLoading(false);
    }
  }, [ownerId, project.id]);

  useEffect(() => {
    drawerRef.current?.focus();
  }, []);

  useEffect(() => {
    if (!ownerId) return;
    let cancelled = false;
    fetch(
      `/api/sanal-tur/surumler?projectId=${encodeURIComponent(project.id)}&diff=1`,
      { cache: "no-store" },
    )
      .then((res) => {
        if (res.status === 401) return null;
        if (!res.ok) throw new Error();
        return res.json() as Promise<LayoutOverviewResponse>;
      })
      .then((json) => {
        if (cancelled) return;
        setData(json);
        setError(null);
        setLoading(false);
      })
      .catch(() => {
        if (cancelled) return;
        setError("Kayıtlı düzenler şu an yüklenemedi. Lütfen tekrar deneyin.");
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [ownerId, project.id]);

  async function handleToggleVersionDiff(versionId: string) {
    if (openDiffVersionId === versionId) {
      setOpenDiffVersionId(null);
      return;
    }
    setOpenDiffVersionId(versionId);
    if (versionDiffs[versionId]) return;
    setDiffLoadingId(versionId);
    try {
      const res = await fetch(`/api/sanal-tur/surumler/${versionId}`, {
        cache: "no-store",
      });
      if (!res.ok) throw new Error();
      const json = (await res.json()) as {
        diff: LayoutDiffSummary;
      };
      setVersionDiffs((prev) => ({ ...prev, [versionId]: json.diff }));
    } catch {
      setError("Sürüm farkları yüklenemedi.");
    } finally {
      setDiffLoadingId(null);
    }
  }

  async function handleExport(versionId?: string) {
    const key = versionId ?? "current";
    setExportBusyId(key);
    setError(null);
    try {
      const url = versionId
        ? `/api/sanal-tur/disa-aktar?versionId=${encodeURIComponent(versionId)}`
        : "/api/sanal-tur/disa-aktar";
      const res = await fetch(url, { cache: "no-store" });
      if (!res.ok) throw new Error();
      const blob = await res.blob();
      const href = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = href;
      a.download = `mustafa-selvi-${versionId ? "surum" : "duzenim"}-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(href), 1500);
    } catch {
      setError("JSON dışa aktarma tamamlanamadı.");
    } finally {
      setExportBusyId(null);
    }
  }

  async function handleConfirmRestore() {
    if (!restoreTarget || !data) return;
    setRestoreBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch("/api/sanal-tur/surumler", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "restore",
          projectId: project.id,
          source: "version",
          versionId: restoreTarget.id,
          expectedVersion: data.current.version,
          lastRoomId: restoreTarget.lastRoomId ?? selectedRoomId,
        }),
      });
      if (res.status === 409) {
        setError(
          "Güncel düzeniniz başka bir sekmede değişmiş. Liste yenilendi, lütfen tekrar kontrol edin.",
        );
        setRestoreTarget(null);
        await fetchOverview();
        return;
      }
      if (!res.ok) {
        const errBody = (await res.json().catch(() => ({}))) as {
          error?: string;
        };
        throw new Error(errBody.error || "Geri yükleme başarısız oldu.");
      }
      const targetRoom = restoreTarget.lastRoomId ?? selectedRoomId;
      if (ownerId) {
        try {
          window.localStorage.removeItem("selvi.v1." + ownerId);
        } catch {
          // ignore
        }
      }
      setRestoreTarget(null);
      onDataChanged();
      setNotice("Seçilen sürüm güncel düzeniniz yapıldı. Önceki düzeniniz kurtarma kopyası olarak saklandı.");
      await fetchOverview();
      router.push(
        `/sanal-tur/proje/${project.slug}?mod=duzenim&oda=${targetRoom}`,
      );
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Sürümden devam etme başarısız oldu.",
      );
    } finally {
      setRestoreBusy(false);
    }
  }

  async function handleDeleteVersion(id: string) {
    setDeleteBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/sanal-tur/surumler/${id}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error();
      setDeleteTargetId(null);
      if (openDiffVersionId === id) setOpenDiffVersionId(null);
      await fetchOverview();
      onDataChanged();
    } catch {
      setError("Kayıtlı sürüm silinemedi.");
    } finally {
      setDeleteBusy(false);
    }
  }

  const currentRoomId = data?.current.lastRoomId ?? selectedRoomId;
  const currentRoomLabel =
    roomTextForId(project, data?.current.lastRoomId ?? null) ||
    roomTextForId(project, selectedRoomId);
  const currentHasChanges = Boolean(
    data && (data.current.hasLayout || data.current.changeCount > 0),
  );
  const namedVersions = (data?.versions ?? []).filter((v) => v.kind === "named");
  const recoveryVersions = (data?.versions ?? []).filter(
    (v) => v.kind === "recovery",
  );
  const localDraftPending = hasPendingLocalDraft(ownerId);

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
        aria-labelledby="duzenlerim-title"
        className={styles.drawer}
      >
        <div className={styles.drawerWrap}>
          <div className={`${styles.modalTop} ${styles.drawerTop}`}>
            <h2 id="duzenlerim-title" className={styles.drawerTitle}>
              Düzenlerim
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

          {!ownerId ? (
            <>
              <p className={styles.modalText}>
                Kendi eşya düzeninizi saklamak, adlandırılmış sürümler
                oluşturmak ve orijinalle karşılaştırmak için hesabınızla giriş
                yapın.
              </p>
              <button
                type="button"
                className={`${styles.primary} ${styles.modalPrimary}`}
                onClick={onRequestLogin}
              >
                Giriş yap
                <ArrowUpRight size={20} strokeWidth={1.7} />
              </button>
              <div style={{ marginTop: "auto", paddingTop: 28 }}>
                <Link
                  prefetch={false}
                  href={`/sanal-tur/proje/${project.slug}?mod=orijinal&oda=${selectedRoomId}`}
                  className={styles.entry}
                >
                  <span className={styles.entryBody}>
                    <span className={styles.entryTitle}>Orijinali gez</span>
                    <span className={styles.entryMeta}>
                      Giriş yapmadan salt okunur incele
                    </span>
                  </span>
                  <ArrowUpRight size={20} strokeWidth={1.7} />
                </Link>
              </div>
            </>
          ) : loading && !data ? (
            <p className={styles.modalText}>Düzenleriniz yükleniyor…</p>
          ) : (
            <>
              {error && (
                <div className={`${styles.notice} ${styles.noticeError}`}>
                  {error}
                </div>
              )}
              {notice && (
                <div className={`${styles.notice} ${styles.noticeSuccess}`}>
                  {notice}
                </div>
              )}

              <div className={styles.demohead}>
                <span>Güncel düzenim</span>
                <span className={styles.demoheadMeta}>
                  {data?.current.updatedAt
                    ? formatDate(data.current.updatedAt)
                    : "Henüz kayıt yok"}
                </span>
              </div>

              <div className={styles.previewBox}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={previewForRoom(project, data?.current.lastRoomId ?? null)}
                  alt={project.title}
                  className={styles.previewImg}
                  referrerPolicy="no-referrer"
                />
                <span className={styles.previewTag}>Proje görseli</span>
              </div>

              <div className={styles.descrip}>
                <strong>{project.title}</strong>
                <span>
                  {currentHasChanges
                    ? `${currentRoomLabel} · ${data?.current.changeCount ?? 0} değişiklik`
                    : "Henüz düzenlenmedi"}
                </span>
              </div>

              <Link
                prefetch={false}
                href={`/sanal-tur/proje/${project.slug}?mod=duzenim&oda=${currentRoomId}`}
                className={`${styles.primary} ${styles.modalPrimary}`}
              >
                {currentHasChanges
                  ? "Düzenime devam et"
                  : "Kendi düzenimi oluştur"}
                <ArrowUpRight size={20} strokeWidth={1.7} />
              </Link>

              {currentHasChanges && (
                <div className={styles.subActions}>
                  <button
                    type="button"
                    className={styles.textAction}
                    onClick={() => setShowCurrentDiff((v) => !v)}
                  >
                    {showCurrentDiff ? (
                      <ChevronUp size={15} strokeWidth={1.8} />
                    ) : (
                      <ChevronDown size={15} strokeWidth={1.8} />
                    )}
                    Ne değişti?
                  </button>
                  <Link
                    prefetch={false}
                    href={`/sanal-tur/proje/${project.slug}?mod=duzenim&karsilastir=1&oda=${currentRoomId}`}
                    className={styles.textAction}
                  >
                    <Columns2 size={15} strokeWidth={1.7} />
                    Orijinalle karşılaştır
                  </Link>
                  <button
                    type="button"
                    className={styles.textAction}
                    disabled={exportBusyId === "current"}
                    onClick={() => void handleExport()}
                  >
                    <Download size={15} strokeWidth={1.7} />
                    {exportBusyId === "current" ? "Hazırlanıyor…" : "JSON indir"}
                  </button>
                </div>
              )}

              {showCurrentDiff && data?.current.diff && (
                <div className={styles.diffBox}>
                  {data.current.diff.groups.length === 0 ? (
                    <span className={styles.modalSmall}>
                      Orijinal yerleşimden farklı bir eşya değişikliği yok.
                    </span>
                  ) : (
                    data.current.diff.groups.map((group) => (
                      <div key={group.key}>
                        <div className={styles.diffGroupTitle}>
                          <span>{group.title}</span>
                          {group.roomId && (
                            <Link
                              prefetch={false}
                              href={`/sanal-tur/proje/${project.slug}?mod=duzenim&oda=${group.roomId}`}
                              className={styles.textAction}
                              style={{ minHeight: 28 }}
                            >
                              Odaya git
                              <ArrowUpRight size={14} strokeWidth={1.7} />
                            </Link>
                          )}
                        </div>
                        <ul className={styles.diffList}>
                          {group.items.map((item) => (
                            <li key={item.id} className={styles.diffItem}>
                              <span>{item.label}</span>
                              <span className={styles.diffOp}>
                                {opLabel(item.operation)}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))
                  )}
                </div>
              )}

              <div className={styles.sectionHeading}>
                Kaydettiğim sürümler ({namedVersions.length})
              </div>

              {namedVersions.length === 0 ? (
                <p className={styles.modalSmall}>
                  Henüz adlandırılmış sürüm yok. 3B düzenleyici içinde “Sürüm
                  olarak kaydet” ile alternatif düzenler (ör. Mutfak A, Mutfak
                  B) saklayabilirsiniz.
                </p>
              ) : (
                namedVersions.map((ver) => (
                  <VersionRow
                    key={ver.id}
                    project={project}
                    version={ver}
                    selectedRoomId={selectedRoomId}
                    isDiffOpen={openDiffVersionId === ver.id}
                    diff={versionDiffs[ver.id]}
                    diffLoading={diffLoadingId === ver.id}
                    exportBusy={exportBusyId === ver.id}
                    isDeleteConfirming={deleteTargetId === ver.id}
                    deleteBusy={deleteBusy}
                    onToggleDiff={() => void handleToggleVersionDiff(ver.id)}
                    onRequestRestore={() => {
                      setDeleteTargetId(null);
                      setRestoreTarget(ver);
                    }}
                    onExport={() => void handleExport(ver.id)}
                    onRequestDelete={() => {
                      setRestoreTarget(null);
                      setDeleteTargetId(
                        deleteTargetId === ver.id ? null : ver.id,
                      );
                    }}
                    onConfirmDelete={() => void handleDeleteVersion(ver.id)}
                  />
                ))
              )}

              {recoveryVersions.length > 0 && (
                <>
                  <div className={styles.sectionHeading}>
                    <History
                      size={14}
                      strokeWidth={1.8}
                      style={{ display: "inline", marginRight: 6 }}
                    />
                    Kurtarma kopyaları ({recoveryVersions.length})
                  </div>
                  {recoveryVersions.map((ver) => (
                    <VersionRow
                      key={ver.id}
                      project={project}
                      version={ver}
                      selectedRoomId={selectedRoomId}
                      isDiffOpen={openDiffVersionId === ver.id}
                      diff={versionDiffs[ver.id]}
                      diffLoading={diffLoadingId === ver.id}
                      exportBusy={exportBusyId === ver.id}
                      isDeleteConfirming={deleteTargetId === ver.id}
                      deleteBusy={deleteBusy}
                      onToggleDiff={() => void handleToggleVersionDiff(ver.id)}
                      onRequestRestore={() => {
                        setDeleteTargetId(null);
                        setRestoreTarget(ver);
                      }}
                      onExport={() => void handleExport(ver.id)}
                      onRequestDelete={() => {
                        setRestoreTarget(null);
                        setDeleteTargetId(
                          deleteTargetId === ver.id ? null : ver.id,
                        );
                      }}
                      onConfirmDelete={() => void handleDeleteVersion(ver.id)}
                    />
                  ))}
                </>
              )}

              {restoreTarget && (
                <div className={styles.confirmBox} role="alertdialog">
                  <strong>“{restoreTarget.name}” sürümünden devam edilsin mi?</strong>
                  <span className={styles.modalSmall}>
                    Bu işlem seçilen sürümü güncel düzeniniz yapar. Mevcut
                    düzeniniz kaybolmaz; otomatik olarak Kurtarma kopyası
                    şeklinde saklanır.
                  </span>
                  {localDraftPending && (
                    <span className={styles.modalSmall} style={{ color: "#fde68a" }}>
                      Uyarı: Bu tarayıcıda sunucuya henüz gönderilmemiş yerel
                      bir taslak bulunuyor. Devam ederseniz yerel taslak
                      temizlenir.
                    </span>
                  )}
                  <div className={styles.confirmActions}>
                    <button
                      type="button"
                      className={styles.primary}
                      style={{ height: 44, paddingInline: 18, fontSize: 14, gap: 10 }}
                      disabled={restoreBusy}
                      onClick={() => void handleConfirmRestore()}
                    >
                      <RotateCcw size={16} strokeWidth={1.8} />
                      {restoreBusy ? "Geri yükleniyor…" : "Onayla ve aç"}
                    </button>
                    <button
                      type="button"
                      className={styles.secondaryBtn}
                      disabled={restoreBusy}
                      onClick={() => setRestoreTarget(null)}
                    >
                      Vazgeç
                    </button>
                  </div>
                </div>
              )}

              {data?.ephemeralStorage && (
                <p className={styles.modalSmall} style={{ marginTop: 18 }}>
                  Önizleme oturumunda kayıtlar yerel geçici depoda saklanır.
                </p>
              )}

              <div style={{ marginTop: "auto", paddingTop: 28 }}>
                <Link
                  prefetch={false}
                  href={`/sanal-tur/proje/${project.slug}?mod=orijinal&oda=${selectedRoomId}`}
                  className={styles.entry}
                >
                  <span className={styles.entryBody}>
                    <span className={styles.entryTitle}>Orijinali gez</span>
                    <span className={styles.entryMeta}>
                      Kişisel düzeninize dokunmadan ilk hali incele
                    </span>
                  </span>
                  <ArrowUpRight size={20} strokeWidth={1.7} />
                </Link>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function VersionRow({
  project,
  version,
  selectedRoomId,
  isDiffOpen,
  diff,
  diffLoading,
  exportBusy,
  isDeleteConfirming,
  deleteBusy,
  onToggleDiff,
  onRequestRestore,
  onExport,
  onRequestDelete,
  onConfirmDelete,
}: {
  project: TourProject;
  version: LayoutVersionItem;
  selectedRoomId: number;
  isDiffOpen: boolean;
  diff?: LayoutDiffSummary;
  diffLoading: boolean;
  exportBusy: boolean;
  isDeleteConfirming: boolean;
  deleteBusy: boolean;
  onToggleDiff: () => void;
  onRequestRestore: () => void;
  onExport: () => void;
  onRequestDelete: () => void;
  onConfirmDelete: () => void;
}) {
  const roomId = version.lastRoomId ?? selectedRoomId;
  const roomLoc = roomTextForId(project, version.lastRoomId);
  return (
    <div className={styles.snapshotRow}>
      <Link
        prefetch={false}
        href={`/sanal-tur/proje/${project.slug}?mod=surum&surum=${encodeURIComponent(version.id)}&oda=${roomId}`}
        className={styles.snapshotMain}
      >
        <div className={styles.snapshotThumbWrap}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={previewForRoom(project, version.lastRoomId)}
            alt=""
            className={styles.snapshotImg}
            referrerPolicy="no-referrer"
          />
        </div>
        <div className={styles.snapshotInfo}>
          <span className={styles.snapshotTitle}>{version.name}</span>
          <span className={styles.snapshotMeta}>
            {version.kind === "recovery"
              ? "Kurtarma kopyası"
              : "Adlandırılmış sürüm"}{" "}
            · {version.changeCount} değişiklik
            {roomLoc ? ` · ${roomLoc}` : ""}
          </span>
          <span className={styles.snapshotMeta}>
            {formatDate(version.createdAt)}
          </span>
        </div>
        <ArrowUpRight size={18} strokeWidth={1.7} />
      </Link>

      <div className={styles.snapshotActions}>
        <Link
          prefetch={false}
          href={`/sanal-tur/proje/${project.slug}?mod=surum&surum=${encodeURIComponent(version.id)}&karsilastir=1&oda=${roomId}`}
          className={styles.textAction}
        >
          <Columns2 size={14} strokeWidth={1.7} />
          Karşılaştır
        </Link>
        <button
          type="button"
          className={styles.textAction}
          onClick={onToggleDiff}
        >
          {isDiffOpen ? (
            <ChevronUp size={14} strokeWidth={1.8} />
          ) : (
            <ChevronDown size={14} strokeWidth={1.8} />
          )}
          Ne değişti?
        </button>
        <button
          type="button"
          className={styles.textAction}
          onClick={onRequestRestore}
        >
          <RotateCcw size={14} strokeWidth={1.7} />
          Bu sürümden devam et
        </button>
        <button
          type="button"
          className={styles.textAction}
          disabled={exportBusy}
          onClick={onExport}
        >
          <Download size={14} strokeWidth={1.7} />
          JSON
        </button>
        <button
          type="button"
          className={styles.textAction}
          onClick={onRequestDelete}
          aria-label={`${version.name} sürümünü sil`}
        >
          <Trash2 size={14} strokeWidth={1.7} />
          Sil
        </button>
      </div>

      {isDeleteConfirming && (
        <div className={styles.confirmBox}>
          <span className={styles.modalSmall}>
            “{version.name}” sürümü kalıcı olarak silinsin mi?
          </span>
          <div className={styles.confirmActions}>
            <button
              type="button"
              className={styles.secondaryBtn}
              disabled={deleteBusy}
              onClick={onConfirmDelete}
            >
              {deleteBusy ? "Siliniyor…" : "Evet, sil"}
            </button>
            <button
              type="button"
              className={styles.secondaryBtn}
              disabled={deleteBusy}
              onClick={onRequestDelete}
            >
              İptal
            </button>
          </div>
        </div>
      )}

      {isDiffOpen && (
        <div className={styles.diffBox}>
          {diffLoading ? (
            <span className={styles.modalSmall}>Değişiklikler yükleniyor…</span>
          ) : !diff || diff.groups.length === 0 ? (
            <span className={styles.modalSmall}>
              Bu sürümde orijinalden farklı değişiklik yok.
            </span>
          ) : (
            diff.groups.map((group) => (
              <div key={group.key}>
                <div className={styles.diffGroupTitle}>
                  <span>{group.title}</span>
                  {group.roomId && (
                    <Link
                      prefetch={false}
                      href={`/sanal-tur/proje/${project.slug}?mod=surum&surum=${encodeURIComponent(version.id)}&oda=${group.roomId}`}
                      className={styles.textAction}
                      style={{ minHeight: 28 }}
                    >
                      Odaya git
                      <ArrowUpRight size={14} strokeWidth={1.7} />
                    </Link>
                  )}
                </div>
                <ul className={styles.diffList}>
                  {group.items.map((item) => (
                    <li key={item.id} className={styles.diffItem}>
                      <span>{item.label}</span>
                      <span className={styles.diffOp}>
                        {opLabel(item.operation)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
