"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  Plus,
  Power,
  RefreshCw,
  RotateCcw,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserPlus,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import type {
  ActiveOtpPreview,
  SiteAuthAuditRecord,
  SiteAuthSettings,
  SiteAuthUserPublic,
} from "@/lib/site-auth/store";
import type { EmailProviderStatus } from "@/lib/site-auth/email";

export interface AdminOverviewData {
  currentUser: { username: string; role: string };
  users: SiteAuthUserPublic[];
  settings: SiteAuthSettings;
  emailProvider: EmailProviderStatus;
  activeOtps: ActiveOtpPreview[];
  audits: SiteAuthAuditRecord[];
}

function generateReadablePassword(): string {
  const digits = "23456789";
  const letters = "abcdefghjkmnpqrstuvwxyz";
  const pick = (pool: string) => {
    const arr = new Uint32Array(1);
    crypto.getRandomValues(arr);
    return pool[arr[0] % pool.length];
  };
  return `${pick(letters)}${pick(letters)}${pick(digits)}${pick(digits)}${pick(digits)}${pick(digits)}`;
}

function formatTrDate(iso: string | null): string {
  if (!iso) return "Henüz yok";
  try {
    return new Intl.DateTimeFormat("tr-TR", {
      dateStyle: "short",
      timeStyle: "short",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

const EVENT_LABELS: Record<string, string> = {
  login_success: "Doğrudan Giriş",
  login_success_otp: "4 Haneli Kodla Giriş",
  login_failed: "Hatalı Şifre / Kullanıcı",
  login_blocked: "Engellenen Giriş",
  otp_issued: "4 Haneli Kod Üretildi",
  otp_resent: "Kod Yeniden Gönderildi",
  otp_failed: "Hatalı 4 Haneli Kod",
  user_created: "Kullanıcı Eklendi",
  user_updated: "Kullanıcı Güncellendi",
  user_deleted: "Kullanıcı Silindi",
  settings_updated: "Ayarlar Güncellendi",
  sessions_revoked_all: "Tüm Geçici Oturumlar Kapatıldı",
};

export function AdminSettingsPanel({
  initialData,
}: {
  initialData: AdminOverviewData;
}) {
  const [data, setData] = useState<AdminOverviewData>(initialData);
  const [refreshing, setRefreshing] = useState(false);

  // Yeni kullanıcı ekleme formu
  const [newUsername, setNewUsername] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [newSingleUse, setNewSingleUse] = useState(true);
  const [newRequireOtp, setNewRequireOtp] = useState(true);
  const [newExpiryHours, setNewExpiryHours] = useState<string>("0");
  const [newNote, setNewNote] = useState("");
  const [creating, setCreating] = useState(false);
  const [justCreated, setJustCreated] = useState<{
    username: string;
    password: string;
    singleUse: boolean;
  } | null>(null);

  // Satır içi şifre değiştirme ve silme onayı
  const [passwordEditId, setPasswordEditId] = useState<string | null>(null);
  const [passwordEditValue, setPasswordEditValue] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [busyUserId, setBusyUserId] = useState<string | null>(null);

  // E-posta ayarları
  const [alertEmail, setAlertEmail] = useState(initialData.settings.alertEmail);
  const [savingEmail, setSavingEmail] = useState(false);
  const [sendingTest, setSendingTest] = useState(false);
  const [revokingAll, setRevokingAll] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const fetchOverviewData = useCallback(async (showErrorToast: boolean) => {
    try {
      const res = await fetch("/api/site-auth/admin/overview", { cache: "no-store" });
      if (!res.ok) throw new Error("Veriler yüklenemedi.");
      const json = (await res.json()) as AdminOverviewData;
      setData(json);
    } catch {
      if (showErrorToast) toast.error("Yönetici ayarları yüklenemedi.");
    } finally {
      setRefreshing(false);
    }
  }, []);

  const loadOverview = useCallback(
    async (silent = false) => {
      if (!silent) setRefreshing(true);
      await fetchOverviewData(!silent);
    },
    [fetchOverviewData],
  );

  useEffect(() => {
    const interval = window.setInterval(() => {
      void fetchOverviewData(false);
    }, 10000);
    return () => window.clearInterval(interval);
  }, [fetchOverviewData]);

  const copyText = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      toast.success("Panoya kopyalandı.");
      window.setTimeout(() => setCopiedId((curr) => (curr === id ? null : curr)), 1800);
    } catch {
      toast.error("Kopyalanamadı.");
    }
  };

  const handleCreateUser = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (creating) return;
    const u = newUsername.trim().toLowerCase();
    const p = newPassword;
    if (!u || !p) {
      toast.error("Kullanıcı adı ve şifre gerekli.");
      return;
    }

    setCreating(true);
    try {
      const hours = Number(newExpiryHours);
      const res = await fetch("/api/site-auth/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: u,
          password: p,
          singleUse: newSingleUse,
          requireEmailOtp: newRequireOtp,
          expiresInHours: hours > 0 ? hours : null,
          note: newNote.trim() || null,
        }),
      });
      const json = (await res.json()) as { success?: boolean; error?: string };
      if (!res.ok || !json.success) {
        toast.error(json.error || "Kullanıcı eklenemedi.");
        return;
      }

      setJustCreated({ username: u, password: p, singleUse: newSingleUse });
      setNewUsername("");
      setNewPassword("");
      setNewNote("");
      toast.success(`"${u}" hesabı oluşturuldu.`);
      await loadOverview(true);
    } finally {
      setCreating(false);
    }
  };

  const handlePatchUser = async (
    userId: string,
    patch: Record<string, unknown>,
    successMsg: string,
  ) => {
    setBusyUserId(userId);
    try {
      const res = await fetch(`/api/site-auth/admin/users/${userId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      const json = (await res.json()) as { success?: boolean; error?: string };
      if (!res.ok || !json.success) {
        toast.error(json.error || "İşlem başarısız.");
        return;
      }
      toast.success(successMsg);
      setPasswordEditId(null);
      setPasswordEditValue("");
      await loadOverview(true);
    } finally {
      setBusyUserId(null);
    }
  };

  const handleDeleteUser = async (userId: string, username: string) => {
    setBusyUserId(userId);
    try {
      const res = await fetch(`/api/site-auth/admin/users/${userId}`, {
        method: "DELETE",
      });
      const json = (await res.json()) as { success?: boolean; error?: string };
      if (!res.ok || !json.success) {
        toast.error(json.error || "Kullanıcı silinemedi.");
        return;
      }
      toast.success(`"${username}" hesabı silindi.`);
      setConfirmDeleteId(null);
      await loadOverview(true);
    } finally {
      setBusyUserId(null);
    }
  };

  const handleSaveSettings = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (savingEmail) return;
    setSavingEmail(true);
    try {
      const res = await fetch("/api/site-auth/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ alertEmail: alertEmail.trim() }),
      });
      const json = (await res.json()) as { success?: boolean; error?: string };
      if (!res.ok || !json.success) {
        toast.error(json.error || "E-posta ayarı kaydedilemedi.");
        return;
      }
      toast.success("Doğrulama e-posta adresi güncellendi.");
      await loadOverview(true);
    } finally {
      setSavingEmail(false);
    }
  };

  const handleSendTestEmail = async () => {
    if (sendingTest) return;
    setSendingTest(true);
    try {
      const res = await fetch("/api/site-auth/admin/test-email", {
        method: "POST",
      });
      const json = (await res.json()) as {
        success?: boolean;
        error?: string;
        to?: string;
      };
      if (!res.ok || !json.success) {
        toast.error(json.error || "Test e-postası gönderilemedi.");
        return;
      }
      toast.success(`Test e-postası ${json.to} adresine gönderildi.`);
    } finally {
      setSendingTest(false);
    }
  };

  const handleRevokeAll = async () => {
    if (revokingAll) return;
    setRevokingAll(true);
    try {
      const res = await fetch("/api/site-auth/admin/revoke-all", { method: "POST" });
      const json = (await res.json()) as { success?: boolean; affected?: number; error?: string };
      if (!res.ok || !json.success) {
        toast.error(json.error || "Oturumlar kapatılamadı.");
        return;
      }
      toast.success(`${json.affected ?? 0} geçici hesabın tüm oturumları anında kapatıldı.`);
      await loadOverview(true);
    } finally {
      setRevokingAll(false);
    }
  };

  const activeNonAdminCount = data.users.filter(
    (u) => u.role !== "admin" && u.status === "active",
  ).length;
  const singleUseCount = data.users.filter((u) => u.singleUse).length;

  return (
    <div
      data-testid="admin-settings-panel"
      className="mx-auto w-full max-w-6xl space-y-8 px-4 py-8 sm:px-6 lg:px-8"
    >
      {/* Üst Başlık ve Acil Kapatma Aksiyonu */}
      <div className="flex flex-col gap-4 border-b border-border pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.2em] text-amber-600 dark:text-amber-400">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            <span>YÖNETİCİ GÜVENLİK MERKEZİ</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Kullanıcılar ve Giriş Ayarları
          </h1>
          <p className="text-sm text-muted-foreground">
            Yalnızca <code className="font-mono font-semibold text-foreground">admin</code> hesabına
            özeldir. Geçici hesapları, tek kullanımlık erişimleri ve 4 haneli e-posta doğrulamasını
            buradan yönet.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/"
            className="inline-flex h-10 items-center gap-1.5 rounded-md border border-border bg-card px-3.5 text-xs font-medium text-foreground transition-colors hover:border-amber-500/45"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Ana Sayfa</span>
          </Link>

          <button
            type="button"
            onClick={() => void loadOverview(false)}
            disabled={refreshing}
            className="inline-flex h-10 items-center gap-1.5 rounded-md border border-border bg-card px-3.5 text-xs font-medium text-foreground transition-colors hover:border-amber-500/45 cursor-pointer"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`}
              aria-hidden="true"
            />
            <span>Yenile</span>
          </button>

          <button
            type="button"
            onClick={handleRevokeAll}
            disabled={revokingAll}
            data-testid="admin-revoke-all-btn"
            className="inline-flex h-10 items-center gap-1.5 rounded-md border border-red-500/35 bg-red-500/10 px-3.5 text-xs font-semibold text-red-600 transition-colors hover:bg-red-500/20 dark:text-red-400 cursor-pointer"
          >
            {revokingAll ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Power className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>Tüm Geçici Oturumları Kapat</span>
          </button>
        </div>
      </div>

      {/* Özet Kartları */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-border bg-card p-5">
          <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
            <span>Toplam Hesap</span>
            <Users className="h-4 w-4 text-amber-500" aria-hidden="true" />
          </div>
          <div className="mt-2 font-mono text-2xl font-bold text-foreground">
            {data.users.length}
          </div>
          <div className="mt-1 text-xs text-muted-foreground">
            {activeNonAdminCount} aktif geçici hesap
          </div>
        </div>

        <div className="rounded-xl border border-border bg-card p-5">
          <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
            <span>Tek Kullanımlık</span>
            <KeyRound className="h-4 w-4 text-blue-500" aria-hidden="true" />
          </div>
          <div className="mt-2 font-mono text-2xl font-bold text-foreground">
            {singleUseCount}
          </div>
          <div className="mt-1 text-xs text-muted-foreground">
            1 girişten sonra otomatik kilitlenir
          </div>
        </div>

        <div className="rounded-xl border border-border bg-card p-5">
          <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
            <span>E-posta Doğrulama</span>
            <Mail
              className={`h-4 w-4 ${data.emailProvider.configured ? "text-emerald-500" : "text-amber-500"}`}
              aria-hidden="true"
            />
          </div>
          <div className="mt-2 text-base font-bold text-foreground">
            {data.emailProvider.configured ? "Aktif" : "Kurulum Bekliyor"}
          </div>
          <div className="mt-1 truncate font-mono text-[11px] text-muted-foreground">
            {data.settings.alertEmail}
          </div>
        </div>

        <div className="rounded-xl border border-border bg-card p-5">
          <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
            <span>Bekleyen 4 Haneli Kod</span>
            <Clock className="h-4 w-4 text-violet-500" aria-hidden="true" />
          </div>
          <div className="mt-2 font-mono text-2xl font-bold text-foreground">
            {data.activeOtps.length}
          </div>
          <div className="mt-1 text-xs text-muted-foreground">
            Anlık doğrulama bekleyen girişler
          </div>
        </div>
      </div>

      {/* CANLI BEKLEYEN 4 HANELİ KODLAR (Yedek Anlık Onay Kutusu) */}
      {data.activeOtps.length > 0 ? (
        <section
          data-testid="admin-active-otps"
          className="rounded-xl border border-blue-500/40 bg-blue-500/[0.06] p-5"
        >
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400">
            <KeyRound className="h-4 w-4" aria-hidden="true" />
            <span>Şu An Bekleyen 4 Haneli Doğrulama Kodları</span>
          </div>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {data.activeOtps.map((otp) => (
              <div
                key={otp.challengeId}
                className="flex items-center justify-between rounded-lg border border-border bg-card px-4 py-3"
              >
                <div>
                  <div className="text-xs text-muted-foreground">
                    Hesap: <strong className="text-foreground">{otp.username}</strong>
                  </div>
                  <div
                    data-testid={`active-otp-code-${otp.username}`}
                    className="mt-1 font-mono text-2xl font-bold tracking-[0.35em] text-blue-600 dark:text-blue-400"
                  >
                    {otp.code}
                  </div>
                  <div className="mt-0.5 text-[11px] text-muted-foreground">
                    Bitiş: {formatTrDate(otp.expiresAt)}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void copyText(otp.challengeId, otp.code)}
                  className="inline-flex h-9 items-center gap-1.5 rounded-md border border-border bg-secondary/50 px-3 text-xs font-medium text-foreground hover:bg-secondary cursor-pointer"
                >
                  {copiedId === otp.challengeId ? (
                    <Check className="h-3.5 w-3.5 text-emerald-500" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  <span>Kopyala</span>
                </button>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {/* ANA İKİ SÜTUN: KULLANICILAR + YENİ KULLANICI EKLEME */}
      <div className="grid gap-6 lg:grid-cols-[1.45fr_0.95fr]">
        {/* KAYITLI KULLANICILAR */}
        <section className="rounded-xl border border-border bg-card">
          <div className="flex items-center justify-between border-b border-border px-5 py-4">
            <h2 className="text-base font-semibold text-foreground">Kayıtlı Kullanıcılar</h2>
            <span className="font-mono text-[11px] text-muted-foreground">
              Herkese açık kayıt kapalı
            </span>
          </div>

          <div className="divide-y divide-border">
            {data.users.map((user) => {
              const isAdmin = user.role === "admin";
              const isBusy = busyUserId === user.id;

              return (
                <div
                  key={user.id}
                  data-testid={`admin-user-row-${user.username}`}
                  className="space-y-3 p-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-base font-bold text-foreground">
                          {user.username}
                        </span>

                        {isAdmin ? (
                          <span className="rounded-full border border-emerald-500/35 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                            Ana Yönetici · 180 Gün Hatırla
                          </span>
                        ) : (
                          <span className="rounded-full border border-border bg-secondary px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground">
                            Tarayıcı Kapanınca Çıkar
                          </span>
                        )}

                        {user.singleUse ? (
                          <span className="rounded-full border border-blue-500/35 bg-blue-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-blue-700 dark:text-blue-300">
                            Tek Kullanımlık
                          </span>
                        ) : null}

                        {user.requireEmailOtp ? (
                          <span className="rounded-full border border-amber-500/35 bg-amber-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                            4 Haneli Kod
                          </span>
                        ) : null}
                      </div>

                      {user.note ? (
                        <p className="text-xs text-muted-foreground">{user.note}</p>
                      ) : null}

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-muted-foreground">
                        <span>Giriş sayısı: {user.usesCount}</span>
                        <span>Son giriş: {formatTrDate(user.lastLoginAt)}</span>
                        {user.expiresAt ? (
                          <span>Son tarih: {formatTrDate(user.expiresAt)}</span>
                        ) : null}
                      </div>
                    </div>

                    {/* Durum etiketi */}
                    <span
                      className={`shrink-0 rounded-md px-2.5 py-1 font-mono text-[11px] font-semibold uppercase ${
                        user.status === "active"
                          ? "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300"
                          : user.status === "used"
                            ? "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                            : "bg-red-500/12 text-red-700 dark:text-red-300"
                      }`}
                    >
                      {user.status === "active"
                        ? "Aktif"
                        : user.status === "used"
                          ? "Kullanıldı"
                          : user.status === "expired"
                            ? "Süresi Doldu"
                            : "Pasif"}
                    </span>
                  </div>

                  {/* Aksiyon butonları */}
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    {passwordEditId === user.id ? (
                      <div className="flex w-full flex-wrap items-center gap-2 rounded-lg border border-border bg-secondary/40 p-2.5">
                        <input
                          type="text"
                          value={passwordEditValue}
                          onChange={(e) => setPasswordEditValue(e.target.value)}
                          placeholder="Yeni şifre (en az 4 karakter)"
                          className="h-9 min-w-[170px] flex-1 rounded-md border border-border bg-background px-3 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-amber-500/40"
                        />
                        <button
                          type="button"
                          onClick={() => setPasswordEditValue(generateReadablePassword())}
                          className="inline-flex h-9 items-center gap-1 rounded-md border border-border bg-card px-2.5 text-xs text-muted-foreground hover:text-foreground cursor-pointer"
                        >
                          <Sparkles className="h-3.5 w-3.5" />
                          <span>Üret</span>
                        </button>
                        <button
                          type="button"
                          disabled={isBusy || passwordEditValue.length < 4}
                          onClick={() =>
                            void handlePatchUser(
                              user.id,
                              { password: passwordEditValue },
                              `"${user.username}" şifresi güncellendi.`,
                            )
                          }
                          className="inline-flex h-9 items-center rounded-md bg-amber-500 px-3 text-xs font-semibold text-zinc-950 hover:bg-amber-400 disabled:opacity-50 cursor-pointer"
                        >
                          Kaydet
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setPasswordEditId(null);
                            setPasswordEditValue("");
                          }}
                          className="inline-flex h-9 items-center rounded-md border border-border px-2.5 text-xs text-muted-foreground hover:text-foreground cursor-pointer"
                        >
                          Vazgeç
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setPasswordEditId(user.id);
                          setPasswordEditValue("");
                        }}
                        className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border bg-background px-2.5 text-xs font-medium text-foreground hover:border-amber-500/45 cursor-pointer"
                      >
                        <Lock className="h-3.5 w-3.5" />
                        <span>Şifre Değiştir</span>
                      </button>
                    )}

                    {!isAdmin ? (
                      <>
                        {user.status === "used" || user.status === "expired" ? (
                          <button
                            type="button"
                            disabled={isBusy}
                            data-testid={`reset-single-use-${user.username}`}
                            onClick={() =>
                              void handlePatchUser(
                                user.id,
                                { resetSingleUse: true, isActive: true },
                                `"${user.username}" tekrar 1 girişlik aktif edildi.`,
                              )
                            }
                            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-emerald-500/40 bg-emerald-500/10 px-2.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-500/20 dark:text-emerald-300 cursor-pointer"
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                            <span>Tekrar Aktifleştir</span>
                          </button>
                        ) : null}

                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() =>
                            void handlePatchUser(
                              user.id,
                              { requireEmailOtp: !user.requireEmailOtp },
                              user.requireEmailOtp
                                ? `"${user.username}" için 4 haneli e-posta kodu kapatıldı.`
                                : `"${user.username}" için 4 haneli e-posta kodu açıldı.`,
                            )
                          }
                          className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border bg-background px-2.5 text-xs font-medium text-foreground hover:border-amber-500/45 cursor-pointer"
                        >
                          <Mail className="h-3.5 w-3.5" />
                          <span>{user.requireEmailOtp ? "Kodu Kapat" : "4 Haneli Kod Aç"}</span>
                        </button>

                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() =>
                            void handlePatchUser(
                              user.id,
                              { singleUse: !user.singleUse, ...(user.singleUse ? { resetSingleUse: true } : {}) },
                              user.singleUse
                                ? `"${user.username}" çoklu kullanımlı geçici hesaba çevrildi.`
                                : `"${user.username}" tek kullanımlık yapıldı.`,
                            )
                          }
                          className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border bg-background px-2.5 text-xs font-medium text-foreground hover:border-amber-500/45 cursor-pointer"
                        >
                          <KeyRound className="h-3.5 w-3.5" />
                          <span>{user.singleUse ? "Çoklu Kullanım Yap" : "Tek Kullanımlık Yap"}</span>
                        </button>

                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() =>
                            void handlePatchUser(
                              user.id,
                              { revokeSessions: true },
                              `"${user.username}" hesabının aktif oturumları kapatıldı.`,
                            )
                          }
                          className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border bg-background px-2.5 text-xs font-medium text-foreground hover:border-amber-500/45 cursor-pointer"
                        >
                          <Power className="h-3.5 w-3.5" />
                          <span>Oturumu Kapat</span>
                        </button>

                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() =>
                            void handlePatchUser(
                              user.id,
                              { isActive: !user.isActive },
                              user.isActive
                                ? `"${user.username}" devre dışı bırakıldı.`
                                : `"${user.username}" aktif edildi.`,
                            )
                          }
                          className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border bg-background px-2.5 text-xs font-medium text-foreground hover:border-amber-500/45 cursor-pointer"
                        >
                          <span>{user.isActive ? "Pasif Yap" : "Aktif Yap"}</span>
                        </button>

                        {confirmDeleteId === user.id ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={isBusy}
                              data-testid={`confirm-delete-${user.username}`}
                              onClick={() => void handleDeleteUser(user.id, user.username)}
                              className="inline-flex h-8 items-center rounded-md bg-red-600 px-2.5 text-xs font-semibold text-white hover:bg-red-500 cursor-pointer"
                            >
                              Silmeyi Onayla
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="inline-flex h-8 items-center rounded-md border border-border px-2 text-xs text-muted-foreground cursor-pointer"
                            >
                              İptal
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            disabled={isBusy}
                            data-testid={`delete-user-${user.username}`}
                            onClick={() => setConfirmDeleteId(user.id)}
                            className="inline-flex h-8 items-center gap-1 rounded-md border border-red-500/30 bg-red-500/10 px-2.5 text-xs font-medium text-red-600 hover:bg-red-500/20 dark:text-red-400 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>Sil</span>
                          </button>
                        )}
                      </>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* SAĞ SÜTUN: YENİ KULLANICI EKLE + E-POSTA AYARLARI */}
        <div className="space-y-6">
          {/* YENİ KULLANICI / TEK KULLANIMLIK HESAP OLUŞTUR */}
          <section className="rounded-xl border border-border bg-card p-5">
            <div className="flex items-center gap-2 text-base font-semibold text-foreground">
              <UserPlus className="h-4 w-4 text-amber-500" aria-hidden="true" />
              <h2>Yeni Kullanıcı Ekle</h2>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              Buradan eklenen tüm hesaplar başkasının bilgisayarı için güvenlidir: cihazda
              hatırlanmaz, tarayıcı kapanınca otomatik çıkış yapar.
            </p>

            {/* Hızlı Şablon Seçimi */}
            <div className="mt-4 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setNewSingleUse(true);
                  setNewRequireOtp(true);
                }}
                className={`rounded-lg border px-3 py-2 text-left text-xs transition-colors cursor-pointer ${
                  newSingleUse
                    ? "border-blue-500 bg-blue-500/10 font-semibold text-foreground"
                    : "border-border bg-background text-muted-foreground hover:text-foreground"
                }`}
              >
                <div>Tek Kullanımlık</div>
                <div className="mt-0.5 text-[10px] font-normal opacity-80">
                  1 giriş sonrası kilitlenir
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setNewSingleUse(false);
                  setNewRequireOtp(true);
                }}
                className={`rounded-lg border px-3 py-2 text-left text-xs transition-colors cursor-pointer ${
                  !newSingleUse
                    ? "border-amber-500 bg-amber-500/10 font-semibold text-foreground"
                    : "border-border bg-background text-muted-foreground hover:text-foreground"
                }`}
              >
                <div>Geçici Hesap</div>
                <div className="mt-0.5 text-[10px] font-normal opacity-80">
                  Tekrarlı · Kapanınca çıkar
                </div>
              </button>
            </div>

            <form onSubmit={handleCreateUser} className="mt-4 space-y-3.5">
              <div>
                <label
                  htmlFor="new-username"
                  className="mb-1 block text-xs font-medium text-foreground"
                >
                  Kullanıcı adı
                </label>
                <input
                  id="new-username"
                  type="text"
                  required
                  value={newUsername}
                  onChange={(e) => setNewUsername(e.target.value)}
                  placeholder="ör. hsyn2 veya misafir-ofis"
                  className="h-10 w-full rounded-md border border-border bg-background px-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-amber-500/40"
                />
              </div>

              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label
                    htmlFor="new-password"
                    className="text-xs font-medium text-foreground"
                  >
                    Şifre
                  </label>
                  <button
                    type="button"
                    onClick={() => setNewPassword(generateReadablePassword())}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-600 hover:underline dark:text-amber-400 cursor-pointer"
                  >
                    <Sparkles className="h-3 w-3" />
                    <span>Rastgele üret</span>
                  </button>
                </div>
                <input
                  id="new-password"
                  type="text"
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="En az 4 karakter"
                  className="h-10 w-full rounded-md border border-border bg-background px-3 font-mono text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-amber-500/40"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="new-expiry"
                    className="mb-1 block text-xs font-medium text-foreground"
                  >
                    Geçerlilik süresi
                  </label>
                  <select
                    id="new-expiry"
                    value={newExpiryHours}
                    onChange={(e) => setNewExpiryHours(e.target.value)}
                    className="h-10 w-full rounded-md border border-border bg-background px-2.5 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-amber-500/40"
                  >
                    <option value="0">Süresiz</option>
                    <option value="1">1 Saat</option>
                    <option value="6">6 Saat</option>
                    <option value="24">24 Saat</option>
                    <option value="168">7 Gün</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="new-note"
                    className="mb-1 block text-xs font-medium text-foreground"
                  >
                    Not (isteğe bağlı)
                  </label>
                  <input
                    id="new-note"
                    type="text"
                    value={newNote}
                    onChange={(e) => setNewNote(e.target.value)}
                    placeholder="Ör. Şantiye PC"
                    className="h-10 w-full rounded-md border border-border bg-background px-3 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-amber-500/40"
                  />
                </div>
              </div>

              <label className="flex cursor-pointer items-center gap-2.5 text-xs text-foreground select-none">
                <input
                  type="checkbox"
                  checked={newRequireOtp}
                  onChange={(e) => setNewRequireOtp(e.target.checked)}
                  className="h-4 w-4 accent-amber-500"
                />
                <span>Girişte e-postama 4 haneli doğrulama kodu gelsin</span>
              </label>

              <button
                type="submit"
                disabled={creating}
                data-testid="admin-create-user-submit"
                className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-md bg-amber-500 px-4 text-sm font-semibold text-zinc-950 transition-colors hover:bg-amber-400 disabled:opacity-60 cursor-pointer"
              >
                {creating ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Plus className="h-4 w-4" />
                )}
                <span>Kullanıcıyı Oluştur</span>
              </button>
            </form>

            {justCreated ? (
              <div
                data-testid="just-created-banner"
                className="mt-4 rounded-lg border border-emerald-500/35 bg-emerald-500/10 p-3.5 text-xs"
              >
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700 dark:text-emerald-300">
                    <CheckCircle2 className="h-4 w-4" />
                    Hesap hazır
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      void copyText(
                        "created",
                        `Kullanıcı: ${justCreated.username}\nŞifre: ${justCreated.password}`,
                      )
                    }
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-foreground hover:underline cursor-pointer"
                  >
                    <Copy className="h-3 w-3" />
                    <span>Bilgileri kopyala</span>
                  </button>
                </div>
                <div className="mt-2 font-mono text-foreground">
                  ID: <strong>{justCreated.username}</strong> · Şifre:{" "}
                  <strong>{justCreated.password}</strong>
                </div>
              </div>
            ) : null}
          </section>

          {/* E-POSTA DOĞRULAMA AYARLARI */}
          <section className="rounded-xl border border-border bg-card p-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-base font-semibold text-foreground">
                <Mail className="h-4 w-4 text-blue-500" aria-hidden="true" />
                <h2>4 Haneli Kod E-postası</h2>
              </div>
              <span
                className={`rounded-full px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase ${
                  data.emailProvider.configured
                    ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                    : "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                }`}
              >
                {data.emailProvider.configured ? data.emailProvider.provider : "Kurulum Gerekli"}
              </span>
            </div>

            <form onSubmit={handleSaveSettings} className="mt-4 space-y-3">
              <div>
                <label
                  htmlFor="alert-email-input"
                  className="mb-1 block text-xs font-medium text-foreground"
                >
                  Doğrulama kodlarının gideceği adres
                </label>
                <div className="flex gap-2">
                  <input
                    id="alert-email-input"
                    type="email"
                    required
                    value={alertEmail}
                    onChange={(e) => setAlertEmail(e.target.value)}
                    className="h-10 flex-1 rounded-md border border-border bg-background px-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                  />
                  <button
                    type="submit"
                    disabled={savingEmail}
                    className="inline-flex h-10 items-center rounded-md border border-border bg-secondary px-3.5 text-xs font-semibold text-foreground hover:bg-secondary/80 cursor-pointer"
                  >
                    {savingEmail ? "Kaydediliyor…" : "Kaydet"}
                  </button>
                </div>
              </div>

              <button
                type="button"
                onClick={handleSendTestEmail}
                disabled={sendingTest}
                className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-md border border-border bg-background px-3 text-xs font-medium text-foreground hover:border-blue-500/45 cursor-pointer"
              >
                {sendingTest ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Send className="h-3.5 w-3.5" />
                )}
                <span>Test E-postası Gönder</span>
              </button>
            </form>

            {!data.emailProvider.configured ? (
              <div className="mt-4 rounded-lg border border-amber-500/30 bg-amber-500/[0.07] p-3.5 text-xs leading-relaxed text-muted-foreground">
                <div className="flex items-center gap-1.5 font-semibold text-amber-700 dark:text-amber-300">
                  <ShieldAlert className="h-4 w-4 shrink-0" />
                  <span>Gerçek e-posta gönderimini 1 dakikada aç:</span>
                </div>
                <p className="mt-1.5">
                  Vercel → Project Settings → Environment Variables bölümüne aşağıdakilerden{" "}
                  <strong>birini</strong> ekleyip redeploy etmen yeterli:
                </p>
                <ul className="mt-2 space-y-1 font-mono text-[11px] text-foreground">
                  <li>
                    • <strong>Gmail (Ücretsiz):</strong> <code>GMAIL_USER=hsyn188@gmail.com</code>{" "}
                    ve <code>GMAIL_APP_PASSWORD=&lt;16 haneli uygulama şifresi&gt;</code>
                  </li>
                  <li>
                    • <strong>veya Resend API:</strong> <code>RESEND_API_KEY=re_...</code>
                  </li>
                </ul>
              </div>
            ) : (
              <p className="mt-3 font-mono text-[11px] text-muted-foreground">
                Aktif gönderici: {data.emailProvider.senderLabel}
              </p>
            )}
          </section>
        </div>
      </div>

      {/* SON GÜVENLİK VE GİRİŞ GÜNLÜĞÜ */}
      <section className="rounded-xl border border-border bg-card">
        <div className="border-b border-border px-5 py-4">
          <h2 className="text-base font-semibold text-foreground">Son Giriş ve Güvenlik Kayıtları</h2>
        </div>
        {data.audits.length === 0 ? (
          <div className="p-6 text-center text-xs text-muted-foreground">
            Henüz kayıtlı güvenlik olayı yok.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-border bg-secondary/35 text-[11px] uppercase tracking-wider text-muted-foreground">
                <tr>
                  <th className="px-4 py-2.5 font-semibold">Zaman</th>
                  <th className="px-4 py-2.5 font-semibold">Kullanıcı</th>
                  <th className="px-4 py-2.5 font-semibold">Olay</th>
                  <th className="px-4 py-2.5 font-semibold">IP</th>
                  <th className="px-4 py-2.5 font-semibold">Detay</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {data.audits.map((row) => (
                  <tr key={row.id} className="hover:bg-secondary/20">
                    <td className="whitespace-nowrap px-4 py-2.5 font-mono text-[11px] text-muted-foreground">
                      {formatTrDate(row.createdAt)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-2.5 font-mono font-semibold text-foreground">
                      {row.username}
                    </td>
                    <td className="whitespace-nowrap px-4 py-2.5 text-foreground">
                      {EVENT_LABELS[row.eventType] || row.eventType}
                    </td>
                    <td className="whitespace-nowrap px-4 py-2.5 font-mono text-[11px] text-muted-foreground">
                      {row.ipSummary}
                    </td>
                    <td className="px-4 py-2.5 text-muted-foreground">{row.detail || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
