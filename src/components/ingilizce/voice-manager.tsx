"use client";

import { discardPiperWorker, preparePiperWorker } from "@/lib/ingilizce/piper-worker-client";
import { memo, useEffect, useRef, useState } from "react";
import { m } from "motion/react";
import {
  Check,
  Download,
  Loader2,
  Play,
  Square,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import {
  downloadLocalNeuralVoice,
  listStoredLocalNeuralVoices,
  removeLocalNeuralVoice,
  type LocalNeuralDownloadProgress,
} from "@/lib/ingilizce/local-neural-tts";
import { SPRING_TAB } from "@/lib/ingilizce/motion-presets";
import {
  clearCachedAudioForVoice,
  playVoiceSample,
  speakText,
  stopSpeech,
  unlockAudioPlayback,
} from "@/lib/ingilizce/speech";
import {
  DOWNLOADABLE_LOCAL_NEURAL_VOICES,
  LOCAL_NEURAL_TR_VOICES,
  resolveLocalNeuralTurkishVoiceId,
  resolveLocalNeuralVoiceId,
  summarizeDownloadedVoices,
  TTS_PREVIEW_SINGLE_TEXT,
  TTS_PREVIEW_TURKISH_TEXT,
  type TtsAccent,
  type TtsVoiceOption,
} from "@/lib/ingilizce/tts-catalog";
import { cn } from "@/lib/utils";

export type VoiceManagerTab = "en" | "tr";

export interface VoiceManagerProps {
  activeTab: VoiceManagerTab;
  onTabChange: (tab: VoiceManagerTab) => void;
  activeEnglishVoice: string;
  activeTurkishVoice: string;
  accent: TtsAccent;
  storedVoices: readonly string[];
  onStoredVoicesChange: (ids: string[]) => void;
  onSelectEnglishVoice: (voiceId: string, accent: TtsAccent) => void;
  onSelectTurkishVoice: (voiceId: string) => void;
  isOnline: boolean;
  isSupported: boolean;
}

export const VoiceManager = memo(function VoiceManager({
  activeTab,
  onTabChange,
  activeEnglishVoice,
  activeTurkishVoice,
  accent,
  storedVoices,
  onStoredVoicesChange,
  onSelectEnglishVoice,
  onSelectTurkishVoice,
  isOnline,
  isSupported,
}: VoiceManagerProps) {
  const [previewingId, setPreviewingId] = useState<string | null>(null);
  const [previewLoadingId, setPreviewLoadingId] = useState<string | null>(null);
  const [downloadProgress, setDownloadProgress] =
    useState<LocalNeuralDownloadProgress | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const mountedRef = useRef(true);
  const onStoredVoicesChangeRef = useRef(onStoredVoicesChange);
  const onSelectEnglishVoiceRef = useRef(onSelectEnglishVoice);
  const onSelectTurkishVoiceRef = useRef(onSelectTurkishVoice);

  onStoredVoicesChangeRef.current = onStoredVoicesChange;
  onSelectEnglishVoiceRef.current = onSelectEnglishVoice;
  onSelectTurkishVoiceRef.current = onSelectTurkishVoice;

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const storedEnglish = storedVoices.filter((id) => !id.startsWith("tr_TR-"));
  const storedTurkish = storedVoices.filter((id) => id.startsWith("tr_TR-"));

  const resolvedActiveEn =
    storedEnglish.length > 0
      ? resolveLocalNeuralVoiceId(activeEnglishVoice, accent, storedEnglish)
      : null;
  const resolvedActiveTr =
    storedTurkish.length > 0
      ? resolveLocalNeuralTurkishVoiceId(activeTurkishVoice, storedTurkish)
      : null;

  const summary = summarizeDownloadedVoices(storedVoices);
  const visibleVoices: readonly TtsVoiceOption[] =
    activeTab === "en"
      ? DOWNLOADABLE_LOCAL_NEURAL_VOICES
      : LOCAL_NEURAL_TR_VOICES;
  const tabStoredCount =
    activeTab === "en" ? summary.englishCount : summary.turkishCount;

  const handleTogglePreview = (voice: TtsVoiceOption) => {
    if (previewingId === voice.id || previewLoadingId === voice.id) {
      stopSpeech();
      setPreviewingId(null);
      setPreviewLoadingId(null);
      return;
    }

    unlockAudioPlayback();
    setPreviewLoadingId(voice.id);
    setPreviewingId(null);

    const clearPreview = () => {
      if (mountedRef.current) {
        setPreviewLoadingId((prev) => (prev === voice.id ? null : prev));
        setPreviewingId((prev) => (prev === voice.id ? null : prev));
      }
    };

    const isInstalled = storedVoices.includes(voice.id);
    const started = isInstalled
      ? speakText(
          voice.lang === "tr-TR"
            ? TTS_PREVIEW_TURKISH_TEXT
            : TTS_PREVIEW_SINGLE_TEXT,
          {
            accent: voice.lang ?? accent,
            rate: 1,
            engine: "local-neural",
            voice: voice.id,
            strict: true,
            onLoading: () => {
              if (mountedRef.current) {
                setPreviewLoadingId(voice.id);
              }
            },
            onStart: () => {
              if (mountedRef.current) {
                setPreviewLoadingId(null);
                setPreviewingId(voice.id);
              }
            },
            onEnd: clearPreview,
            onCancel: clearPreview,
            onError: (message) => {
              clearPreview();
              toast.error(message);
            },
          }
        )
      : playVoiceSample(voice.id, {
          rate: 1,
          onLoading: () => {
            if (mountedRef.current) {
              setPreviewLoadingId(voice.id);
            }
          },
          onStart: () => {
            if (mountedRef.current) {
              setPreviewLoadingId(null);
              setPreviewingId(voice.id);
            }
          },
          onEnd: clearPreview,
          onCancel: clearPreview,
          onError: (message) => {
            clearPreview();
            toast.error(message);
          },
        });

    if (!started) {
      setPreviewLoadingId(null);
      setPreviewingId(null);
    }
  };

  const handleSelectVoice = (voice: TtsVoiceOption) => {
    if (voice.lang === "tr-TR") {
      onSelectTurkishVoiceRef.current(voice.id);
    } else {
      const nextAccent: TtsAccent = voice.lang === "en-GB" ? "en-GB" : "en-US";
      onSelectEnglishVoiceRef.current(voice.id, nextAccent);
    }
  };

  const handleDownloadVoice = async (voice: TtsVoiceOption) => {
    if (!isSupported) {
      toast.error("Bu tarayıcı yerel ses depolamasını desteklemiyor.");
      return;
    }
    if (!isOnline) {
      toast.error("Ses paketini indirmek için geçici internet bağlantısı gerekir.");
      return;
    }
    if (downloadProgress) return;

    try {
      const prepare = preparePiperWorker();
      await downloadLocalNeuralVoice(voice.id, (progress) => {
        if (mountedRef.current) {
          setDownloadProgress(progress);
        }
      });
      await prepare;
      await preparePiperWorker(voice.id);

      const ids = await listStoredLocalNeuralVoices();
      if (mountedRef.current) {
        setDownloadProgress(null);
        onStoredVoicesChangeRef.current(ids);
      }
      // Ayarlar penceresi indirme bitmeden kapatılsa bile indirilen sesi etkinleştir.
      handleSelectVoice(voice);
      toast.success(`${voice.shortName} indirildi ve aktif edildi.`);
    } catch (err: unknown) {
      if (mountedRef.current) {
        setDownloadProgress(null);
      }
      toast.error(
        err instanceof Error ? err.message : "Ses paketi indirilemedi."
      );
    }
  };

  const handleDeleteVoice = async (voice: TtsVoiceOption) => {
    if (deletingId) return;
    if (previewingId === voice.id || previewLoadingId === voice.id) {
      stopSpeech();
      setPreviewingId(null);
      setPreviewLoadingId(null);
    }

    setDeletingId(voice.id);
    try {
      await removeLocalNeuralVoice(voice.id);
      await clearCachedAudioForVoice(voice.id);
      discardPiperWorker();
      const ids = await listStoredLocalNeuralVoices();
      if (mountedRef.current) {
        onStoredVoicesChangeRef.current(ids);
      }

      if (voice.lang === "tr-TR") {
        const remainingTr = ids.filter((id) => id.startsWith("tr_TR-"));
        if (activeTurkishVoice === voice.id || resolvedActiveTr === voice.id) {
          onSelectTurkishVoiceRef.current(
            resolveLocalNeuralTurkishVoiceId(undefined, remainingTr)
          );
        }
      } else {
        const remainingEn = ids.filter((id) => !id.startsWith("tr_TR-"));
        if (activeEnglishVoice === voice.id || resolvedActiveEn === voice.id) {
          const fallbackId = remainingEn[0] ?? "auto";
          const fallbackAccent: TtsAccent = fallbackId.startsWith("en_GB-")
            ? "en-GB"
            : fallbackId.startsWith("en_US-")
              ? "en-US"
              : accent;
          onSelectEnglishVoiceRef.current(fallbackId, fallbackAccent);
        }
      }
      toast.success(`${voice.shortName} cihazdan silindi.`);
    } finally {
      if (mountedRef.current) {
        setDeletingId(null);
      }
    }
  };

  return (
    <div data-testid="voice-manager" className="space-y-2.5">
      {/* Başlık ve sade, kutusuz depolama özeti */}
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-sm font-medium text-foreground">Ses yönetimi</span>
        <span
          data-testid="voice-manager-summary"
          className="font-mono text-[11px] tabular-nums text-muted-foreground"
        >
          {summary.count > 0
            ? `${summary.count} indirilmiş · ~${summary.estimatedMb} MB`
            : "Henüz indirilen yok"}
        </span>
      </div>

      {/* İngilizce / Türkçe filtre sekmeleri */}
      <div
        role="tablist"
        aria-label="Ses dili"
        className="glass-track relative grid grid-cols-2 gap-1 rounded-2xl p-1 text-xs"
      >
        {(
          [
            {
              id: "en" as const,
              label: "İngilizce",
              count: DOWNLOADABLE_LOCAL_NEURAL_VOICES.length,
              installed: summary.englishCount,
            },
            {
              id: "tr" as const,
              label: "Türkçe",
              count: LOCAL_NEURAL_TR_VOICES.length,
              installed: summary.turkishCount,
            },
          ] as const
        ).map((tab) => {
          const selected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={selected}
              data-testid={`voice-tab-${tab.id}`}
              onClick={() => onTabChange(tab.id)}
              className={cn(
                "relative z-10 inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl px-2.5 font-medium whitespace-nowrap transition-colors touch-manipulation select-none",
                selected
                  ? "text-foreground"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {selected ? (
                <m.span
                  layoutId="voice-manager-tab-bg"
                  transition={SPRING_TAB}
                  className="absolute inset-0 -z-10 rounded-xl bg-background/95 shadow-xs ring-1 ring-border/90 dark:bg-white/12 dark:ring-white/14"
                />
              ) : null}
              <span>{tab.label}</span>
              <span className="font-mono text-[11px] tabular-nums text-muted-foreground">
                {tab.installed > 0 ? `${tab.installed}/${tab.count}` : tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Ses listesi: tek katmanlı, ince ayırıcı çizgili satırlar */}
      <div
        role="tabpanel"
        className="divide-y divide-border/65 overflow-hidden rounded-2xl border border-border/75 bg-background/55"
      >
        {visibleVoices.map((voice) => {
          const isStored = storedVoices.includes(voice.id);
          const isActive =
            isStored &&
            (voice.lang === "tr-TR"
              ? resolvedActiveTr === voice.id
              : resolvedActiveEn === voice.id);
          const isDownloading = downloadProgress?.voiceId === voice.id;
          const isAnotherDownloading =
            downloadProgress !== null && downloadProgress.voiceId !== voice.id;
          const isPreviewLoading = previewLoadingId === voice.id;
          const isPreviewing = previewingId === voice.id;
          const isDeleting = deletingId === voice.id;
          const genderLabel =
            voice.gender === "F"
              ? "Kadın"
              : voice.gender === "M"
                ? "Erkek"
                : null;

          return (
            <div
              key={voice.id}
              data-testid={`voice-row-${voice.id}`}
              data-stored={isStored ? "true" : "false"}
              data-active={isActive ? "true" : "false"}
              className={cn(
                "px-3 py-2.5 transition-colors",
                isActive && "bg-amber-500/[0.07]"
              )}
            >
              <div className="flex items-center gap-2.5">
                {/* Anında önizleme düğmesi (indirmeden gerçek sesi çalar) */}
                <button
                  type="button"
                  data-testid={`voice-preview-${voice.id}`}
                  onClick={() => handleTogglePreview(voice)}
                  aria-label={
                    isPreviewing
                      ? `${voice.shortName} önizlemesini durdur`
                      : `${voice.shortName} sesini indirmeden dinle`
                  }
                  aria-pressed={isPreviewing}
                  title="İndirmeden sesi dinle"
                  className={cn(
                    "inline-flex h-10 w-10 min-h-[40px] min-w-[40px] shrink-0 items-center justify-center rounded-full border transition-colors touch-manipulation active:scale-95",
                    isPreviewing || isPreviewLoading
                      ? "border-amber-500/70 bg-amber-500/18 text-amber-800 dark:text-amber-300"
                      : "border-border/80 bg-background/70 text-foreground/85 hover:border-foreground/30 hover:text-foreground"
                  )}
                >
                  {isPreviewLoading ? (
                    <Loader2
                      className="h-4 w-4 animate-spin"
                      aria-hidden="true"
                    />
                  ) : isPreviewing ? (
                    <Square
                      className="h-3.5 w-3.5 fill-current"
                      aria-hidden="true"
                    />
                  ) : (
                    <Play
                      className="h-3.5 w-3.5 translate-x-[0.5px] fill-current"
                      aria-hidden="true"
                    />
                  )}
                </button>

                {/* Ses kimliği ve meta satırı */}
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline gap-1.5">
                    <span className="truncate text-[13.5px] font-semibold text-foreground">
                      {voice.shortName}
                    </span>
                    <span className="shrink-0 font-mono text-[10.5px] text-muted-foreground">
                      {[voice.regionTag, genderLabel].filter(Boolean).join(" · ")}
                    </span>
                  </div>
                  <div className="mt-0.5 flex items-center gap-1.5 text-[11.5px] text-muted-foreground">
                    <span className="truncate">{voice.tone}</span>
                    <span aria-hidden="true" className="shrink-0 opacity-50">
                      ·
                    </span>
                    {isDownloading && downloadProgress ? (
                      <span className="shrink-0 font-mono text-[11px] tabular-nums text-amber-700 dark:text-amber-300">
                        {downloadProgress.stage === "runtime"
                          ? `Hazırlanıyor %${downloadProgress.percent}`
                          : `%${downloadProgress.percent}`}
                      </span>
                    ) : (
                      <span
                        className={cn(
                          "shrink-0 font-mono text-[11px] tabular-nums",
                          isStored && "text-emerald-700 dark:text-emerald-300"
                        )}
                      >
                        ~{voice.sizeMb ?? 63} MB
                      </span>
                    )}
                  </div>
                </div>

                {/* Sağ işlem alanı: İndir veya Seç / Aktif + Sil */}
                <div className="flex shrink-0 items-center gap-1">
                  {isDownloading ? (
                    <span
                      data-testid={`voice-downloading-${voice.id}`}
                      className="inline-flex min-h-[38px] items-center gap-1.5 px-2 font-mono text-xs tabular-nums text-amber-700 dark:text-amber-300"
                    >
                      <Loader2
                        className="h-3.5 w-3.5 animate-spin"
                        aria-hidden="true"
                      />
                      <span>%{downloadProgress.percent}</span>
                    </span>
                  ) : isStored ? (
                    <>
                      {isActive ? (
                        <span
                          data-testid={`voice-active-${voice.id}`}
                          aria-label={`${voice.shortName} aktif ses`}
                          className="inline-flex min-h-[38px] items-center gap-1 px-2 text-xs font-medium text-amber-700 dark:text-amber-300"
                        >
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Aktif</span>
                        </span>
                      ) : (
                        <button
                          type="button"
                          data-testid={`voice-select-${voice.id}`}
                          onClick={() => handleSelectVoice(voice)}
                          className="inline-flex min-h-[38px] items-center justify-center rounded-xl border border-border/80 bg-background/80 px-2.5 text-xs font-medium text-foreground whitespace-nowrap transition-colors hover:border-amber-500/60 hover:text-amber-700 dark:hover:text-amber-300 touch-manipulation active:scale-95"
                        >
                          Seç
                        </button>
                      )}
                      <button
                        type="button"
                        data-testid={`voice-delete-${voice.id}`}
                        disabled={isDeleting}
                        onClick={() => {
                          void handleDeleteVoice(voice);
                        }}
                        aria-label={`${voice.shortName} sesini sil`}
                        title="Cihazdan sil"
                        className="inline-flex h-10 w-10 min-h-[40px] min-w-[40px] items-center justify-center rounded-xl text-muted-foreground transition-colors hover:bg-rose-500/12 hover:text-rose-600 disabled:opacity-45 dark:hover:text-rose-300 touch-manipulation active:scale-95"
                      >
                        {isDeleting ? (
                          <Loader2
                            className="h-3.5 w-3.5 animate-spin"
                            aria-hidden="true"
                          />
                        ) : (
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        )}
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      data-testid={`voice-download-${voice.id}`}
                      disabled={!isSupported || !isOnline || isAnotherDownloading}
                      onClick={() => {
                        void handleDownloadVoice(voice);
                      }}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-amber-500/50 bg-amber-500/12 px-3 text-xs font-medium text-amber-900 whitespace-nowrap transition-colors hover:bg-amber-500/20 disabled:opacity-40 dark:text-amber-200 touch-manipulation active:scale-95"
                    >
                      <Download className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>İndir</span>
                    </button>
                  )}
                </div>
              </div>

              {/* İndirme ilerleme çubuğu (GPU scaleX, sıfır layout reflow) */}
              {isDownloading && downloadProgress ? (
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-foreground/10">
                  <div
                    className="h-full w-full origin-left rounded-full bg-amber-500 transition-transform duration-200 ease-out"
                    style={{
                      transform: `scaleX(${Math.max(0.04, Math.min(1, downloadProgress.percent / 100))})`,
                    }}
                  />
                </div>
              ) : null}
            </div>
          );
        })}
      </div>

      {/* Yönlendirici kısa not */}
      {tabStoredCount === 0 ? (
        <p className="text-[11px] leading-relaxed text-muted-foreground">
          {!isOnline
            ? "Çevrimdışısın. İndirilmiş yapay zekâ sesi olmadığı için Cihaz Sesi kullanılıyor."
            : "Önce ▶ düğmesiyle sesleri indirmeden dinleyebilir, beğendiklerini indirip internetsiz kullanabilirsin. İndirilen yoksa Cihaz Sesi kullanılır."}
        </p>
      ) : null}
    </div>
  );
});
