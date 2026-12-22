"use client";

import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  Check,
  Download,
  Loader2,
  Play,
  RotateCcw,
  Square,
  Volume2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import type {
  DialogueSpeaker,
  DialogueVoiceOverrides,
  ResolvedDialogueVoicePair,
} from "@/lib/ingilizce/dialogue-types";
import {
  downloadLocalNeuralVoice,
  isLocalNeuralSupported,
  type LocalNeuralDownloadProgress,
} from "@/lib/ingilizce/local-neural-tts";
import {
  playVoiceSample,
  speakText,
  stopSpeech,
  unlockAudioPlayback,
  type BrowserVoiceInfo,
} from "@/lib/ingilizce/speech";
import {
  LOCAL_NEURAL_VOICES,
  type TtsEngineId,
} from "@/lib/ingilizce/tts-catalog";
import { cn } from "@/lib/utils";

export interface DialogueVoiceSheetProps {
  open: boolean;
  onClose: () => void;
  speakers: { A: DialogueSpeaker; B: DialogueSpeaker };
  resolvedPair: ResolvedDialogueVoicePair;
  overrides: DialogueVoiceOverrides;
  preferredEngine: TtsEngineId;
  storedPiperVoices: readonly string[];
  browserVoices: readonly BrowserVoiceInfo[];
  onChangeOverrides: (next: DialogueVoiceOverrides) => void;
  onStoredVoicesChanged: () => void;
}

const US_PIPER_VOICES = LOCAL_NEURAL_VOICES.filter((v) => v.lang === "en-US");

export const DialogueVoiceSheet = memo(function DialogueVoiceSheet({
  open,
  onClose,
  speakers,
  resolvedPair,
  overrides,
  preferredEngine,
  storedPiperVoices,
  browserVoices,
  onChangeOverrides,
  onStoredVoicesChanged,
}: DialogueVoiceSheetProps) {
  const [activeSlot, setActiveSlot] = useState<"A" | "B">("A");
  const [previewingId, setPreviewingId] = useState<string | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [downloadPct, setDownloadPct] = useState(0);
  const previewRunRef = useRef(0);

  const storedSet = useMemo(
    () => new Set(storedPiperVoices),
    [storedPiperVoices]
  );
  const piperSupported = useMemo(() => isLocalNeuralSupported(), []);

  useEffect(() => {
    if (!open) {
      previewRunRef.current += 1;
      return;
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        previewRunRef.current += 1;
        stopSpeech();
        setPreviewingId(null);
        onClose();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, open]);

  const handleClose = useCallback(() => {
    previewRunRef.current += 1;
    stopSpeech();
    setPreviewingId(null);
    onClose();
  }, [onClose]);

  const handleSelectVoice = useCallback(
    (voiceKey: string) => {
      if (activeSlot === "A") {
        // İki konuşmacı aynı sese çakışmasın: B zaten aynı sesi seçtiyse otomatik değiştir
        const nextB =
          voiceKey !== "auto" && overrides.voiceB === voiceKey
            ? overrides.voiceA !== voiceKey
              ? overrides.voiceA
              : "auto"
            : overrides.voiceB;
        onChangeOverrides({ voiceA: voiceKey, voiceB: nextB });
      } else {
        const nextA =
          voiceKey !== "auto" && overrides.voiceA === voiceKey
            ? overrides.voiceB !== voiceKey
              ? overrides.voiceB
              : "auto"
            : overrides.voiceA;
        onChangeOverrides({ voiceA: nextA, voiceB: voiceKey });
      }
    },
    [activeSlot, onChangeOverrides, overrides]
  );

  const handlePreviewPiper = useCallback(
    (voiceId: string) => {
      unlockAudioPlayback();
      previewRunRef.current += 1;
      if (previewingId === voiceId) {
        stopSpeech();
        setPreviewingId(null);
        return;
      }
      const runId = previewRunRef.current;
      setPreviewingId(voiceId);
      playVoiceSample(voiceId, {
        onEnd: () => {
          if (previewRunRef.current === runId) setPreviewingId(null);
        },
        onCancel: () => {
          if (previewRunRef.current === runId) setPreviewingId(null);
        },
        onError: () => {
          if (previewRunRef.current === runId) setPreviewingId(null);
        },
      });
    },
    [previewingId]
  );

  const handlePreviewBrowser = useCallback(
    (voiceName: string) => {
      unlockAudioPlayback();
      previewRunRef.current += 1;
      if (previewingId === voiceName) {
        stopSpeech();
        setPreviewingId(null);
        return;
      }
      const runId = previewRunRef.current;
      setPreviewingId(voiceName);
      speakText("Morning! What can I get started for you today?", {
        accent: "en-US",
        rate: 1,
        engine: "browser",
        voice: voiceName,
        onEnd: () => {
          if (previewRunRef.current === runId) setPreviewingId(null);
        },
        onCancel: () => {
          if (previewRunRef.current === runId) setPreviewingId(null);
        },
        onError: () => {
          if (previewRunRef.current === runId) setPreviewingId(null);
        },
      });
    },
    [previewingId]
  );

  const handleDownloadPiper = useCallback(
    async (voiceId: string, label: string) => {
      if (downloadingId) return;
      setDownloadingId(voiceId);
      setDownloadPct(0);
      try {
        await downloadLocalNeuralVoice(
          voiceId,
          (prog: LocalNeuralDownloadProgress) => {
            setDownloadPct(Math.round(prog.percent));
          }
        );
        onStoredVoicesChanged();
        toast.success(`${label} sesi indirildi ve çevrimdışına hazır.`);
      } catch (err) {
        toast.error(
          err instanceof Error && err.message
            ? err.message
            : "Ses indirilemedi. İnternet bağlantısını kontrol et."
        );
      } finally {
        setDownloadingId(null);
        setDownloadPct(0);
      }
    },
    [downloadingId, onStoredVoicesChanged]
  );

  const handleTestPair = useCallback(() => {
    unlockAudioPlayback();
    previewRunRef.current += 1;
    if (previewingId === "pair-test") {
      stopSpeech();
      setPreviewingId(null);
      return;
    }
    stopSpeech();
    const runId = previewRunRef.current;
    setPreviewingId("pair-test");
    speakText("Morning! What can I get started for you?", {
      accent: "en-US",
      rate: 1,
      engine: resolvedPair.A.engine,
      voice: resolvedPair.A.voiceId,
      pitch: resolvedPair.A.pitch,
      onEnd: () => {
        if (previewRunRef.current !== runId) return;
        speakText("Hey! Can I get a grande iced latte with oat milk?", {
          accent: "en-US",
          rate: 1,
          engine: resolvedPair.B.engine,
          voice: resolvedPair.B.voiceId,
          pitch: resolvedPair.B.pitch,
          onEnd: () => {
            if (previewRunRef.current === runId) setPreviewingId(null);
          },
          onCancel: () => {
            if (previewRunRef.current === runId) setPreviewingId(null);
          },
          onError: () => {
            if (previewRunRef.current === runId) setPreviewingId(null);
          },
        });
      },
      onCancel: () => {
        if (previewRunRef.current === runId) setPreviewingId(null);
      },
      onError: () => {
        if (previewRunRef.current === runId) setPreviewingId(null);
      },
    });
  }, [previewingId, resolvedPair]);

  if (!open || typeof document === "undefined") return null;

  const currentOverride =
    activeSlot === "A" ? overrides.voiceA : overrides.voiceB;
  const otherResolved = activeSlot === "A" ? resolvedPair.B : resolvedPair.A;
  const suggestedMeta = resolvedPair.suggestedSecondPiperVoiceId
    ? US_PIPER_VOICES.find(
        (v) => v.id === resolvedPair.suggestedSecondPiperVoiceId
      ) ?? null
    : null;

  const usBrowserVoices = browserVoices.filter((v) =>
    v.lang.toLowerCase().startsWith("en")
  );

  return createPortal(
    <div
      data-testid="dialogue-voice-sheet"
      role="dialog"
      aria-modal="true"
      aria-label="Konuşmacı sesleri"
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 p-0 sm:items-center sm:p-4 md:backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
    >
      <div className="flex max-h-[86dvh] w-full max-w-[520px] flex-col overflow-hidden rounded-t-3xl border border-border bg-card shadow-2xl sm:rounded-3xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-border/80 px-5 py-4">
          <div className="min-w-0">
            <h2 className="text-[16px] font-semibold tracking-[-0.015em] text-foreground">
              Çift Konuşmacı Sesleri
            </h2>
            <p className="mt-0.5 text-[12px] text-muted-foreground">
              Her iki konuşmacı farklı sesle okunur ·{" "}
              {preferredEngine === "local-neural" ? "Yerel YZ (US)" : "Cihaz Sesi (US)"}
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Kapat"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-secondary text-foreground/80 transition-colors hover:bg-foreground/10 hover:text-foreground"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Active Pair Summary + Live 2-Speaker Preview */}
        <div className="border-b border-border/70 bg-background/50 px-5 py-3.5">
          <div className="grid grid-cols-2 gap-2">
            {(["A", "B"] as const).map((slot) => {
              const sp = speakers[slot];
              const res = resolvedPair[slot];
              const isSelected = activeSlot === slot;
              return (
                <button
                  key={slot}
                  type="button"
                  data-testid={`voice-slot-${slot}`}
                  onClick={() => setActiveSlot(slot)}
                  className={cn(
                    "flex flex-col rounded-2xl border p-3 text-left transition-colors touch-manipulation",
                    isSelected
                      ? slot === "A"
                        ? "border-foreground/30 bg-card shadow-xs"
                        : "border-teal-600/45 bg-card shadow-xs dark:border-teal-400/45"
                      : "border-border/70 bg-card/50 hover:bg-card"
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 text-[11.5px] font-semibold text-muted-foreground">
                      <span
                        aria-hidden="true"
                        className={cn(
                          "h-2 w-2 rounded-full",
                          slot === "A"
                            ? "bg-foreground/75"
                            : "bg-teal-600 dark:bg-teal-400"
                        )}
                      />
                      Konuşmacı {slot}
                    </span>
                    <span className="font-mono text-[10.5px] text-muted-foreground">
                      {sp.gender === "F" ? "Kadın" : "Erkek"}
                    </span>
                  </div>
                  <div className="mt-1 truncate text-[13.5px] font-semibold text-foreground">
                    {sp.name} · {sp.roleTr}
                  </div>
                  <div className="mt-0.5 truncate font-mono text-[11.5px] text-teal-700 dark:text-teal-300">
                    {res.displayName}
                    {res.engine === "local-neural" ? " · YZ" : " · Cihaz"}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="mt-2.5 flex items-center justify-between gap-2">
            <button
              type="button"
              data-testid="dialogue-voice-test-pair"
              onClick={handleTestPair}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-border bg-card px-3 text-[12px] font-medium text-foreground transition-colors hover:bg-secondary active:scale-[0.98]"
            >
              {previewingId === "pair-test" ? (
                <Square className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
              ) : (
                <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>İki sesi arka arkaya dene</span>
            </button>

            {(overrides.voiceA !== "auto" || overrides.voiceB !== "auto") ? (
              <button
                type="button"
                onClick={() => onChangeOverrides({ voiceA: "auto", voiceB: "auto" })}
                className="inline-flex min-h-[36px] items-center gap-1 rounded-xl px-2.5 text-[12px] font-medium text-muted-foreground transition-colors hover:text-foreground"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Otomatiğe dön</span>
              </button>
            ) : null}
          </div>
        </div>

        {/* Scrollable Voice Catalog */}
        <div className="app-scroll min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-4">
          {/* Smart Piper voice download banner when user has 0 or 1 Piper US voice */}
          {piperSupported && suggestedMeta ? (
            <div className="rounded-2xl border border-teal-600/25 bg-teal-500/[0.06] p-3.5 dark:border-teal-400/25 dark:bg-teal-400/[0.08]">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-[13px] font-semibold text-foreground">
                    {storedPiperVoices.length === 0
                      ? "Stüdyo kalitesi çevrimdışı YZ sesleri indir"
                      : "İki taraf da stüdyo kalitesi YZ ses olsun"}
                  </div>
                  <p className="mt-0.5 text-[12px] leading-relaxed text-muted-foreground">
                    {storedPiperVoices.length === 0 ? (
                      <>
                        Şu an iki taraf ayrı Cihaz Sesleriyle okunuyor. İlk adım olarak{" "}
                        <strong className="font-medium text-foreground">
                          {suggestedMeta.shortName} ({suggestedMeta.sizeMb ?? 63} MB)
                        </strong>{" "}
                        ve ardından bir erkek sesi indirerek iki konuşmacıyı da %100 çevrimdışı nöral sese geçirebilirsin.
                      </>
                    ) : (
                      <>
                        Bir konuşmacı YZ sesinde, diğer taraf Cihaz Sesiyle ayrılıyor.{" "}
                        <strong className="font-medium text-foreground">
                          {suggestedMeta.shortName} ({suggestedMeta.sizeMb ?? 63} MB)
                        </strong>{" "}
                        sesini de indirirsen iki taraf da %100 çevrimdışı nöral sesle konuşur.
                      </>
                    )}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={downloadingId !== null}
                  onClick={() =>
                    void handleDownloadPiper(
                      suggestedMeta.id,
                      suggestedMeta.shortName
                    )
                  }
                  className="inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-xl bg-primary px-3 text-[12px] font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-60"
                >
                  {downloadingId === suggestedMeta.id ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                      <span className="font-mono tabular-nums">%{downloadPct}</span>
                    </>
                  ) : (
                    <>
                      <Download className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>İndir</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          ) : null}

          {/* Auto option */}
          <button
            type="button"
            onClick={() => handleSelectVoice("auto")}
            className={cn(
              "flex min-h-[52px] w-full items-center justify-between gap-3 rounded-2xl border px-3.5 py-2.5 text-left transition-colors",
              currentOverride === "auto"
                ? "border-teal-600/45 bg-teal-500/[0.07] dark:border-teal-400/45 dark:bg-teal-400/[0.09]"
                : "border-border bg-background/40 hover:bg-secondary/60"
            )}
          >
            <div className="min-w-0">
              <div className="text-[13.5px] font-medium text-foreground">
                Otomatik eşleştir (Önerilen)
              </div>
              <div className="text-[11.5px] text-muted-foreground">
                Senaryodaki {speakers[activeSlot].name} karakterinin cinsiyetine göre ayrı ses seçer
              </div>
            </div>
            {currentOverride === "auto" ? (
              <Check className="h-4 w-4 shrink-0 text-teal-600 dark:text-teal-400" />
            ) : null}
          </button>

          {/* US Piper Neural Voices */}
          {piperSupported ? (
            <section className="space-y-2">
              <div className="flex items-baseline justify-between px-1">
                <h3 className="text-[12px] font-medium text-muted-foreground">
                  Amerikan Çevrimdışı YZ Sesleri (Piper)
                </h3>
                <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
                  {US_PIPER_VOICES.filter((v) => storedSet.has(v.id)).length}/{US_PIPER_VOICES.length} yüklü
                </span>
              </div>
              <div className="divide-y divide-border/70 overflow-hidden rounded-2xl border border-border">
                {US_PIPER_VOICES.map((voice) => {
                  const isStored = storedSet.has(voice.id);
                  const isSelected = currentOverride === voice.id;
                  const isUsedByOther =
                    otherResolved.engine === "local-neural" &&
                    otherResolved.voiceId === voice.id;
                  const isDownloading = downloadingId === voice.id;
                  const isPreviewing = previewingId === voice.id;

                  return (
                    <div
                      key={voice.id}
                      className={cn(
                        "flex items-center gap-2.5 px-3.5 py-3",
                        isSelected && "bg-teal-500/[0.06] dark:bg-teal-400/[0.08]"
                      )}
                    >
                      <button
                        type="button"
                        disabled={!isStored}
                        onClick={() => handleSelectVoice(voice.id)}
                        className="min-w-0 flex-1 text-left disabled:opacity-75"
                      >
                        <div className="flex items-center gap-2">
                          <span className="truncate text-[13.5px] font-semibold text-foreground">
                            {voice.shortName}
                          </span>
                          <span className="font-mono text-[11px] text-muted-foreground">
                            {voice.gender === "F" ? "Kadın" : "Erkek"} · US
                          </span>
                          {isUsedByOther ? (
                            <span className="font-mono text-[10.5px] text-muted-foreground">
                              · Diğer konuşmacı
                            </span>
                          ) : null}
                        </div>
                        <p className="mt-0.5 truncate text-[11.5px] text-muted-foreground">
                          {voice.tone}
                        </p>
                      </button>

                      <button
                        type="button"
                        onClick={() => handlePreviewPiper(voice.id)}
                        aria-label={`${voice.shortName} sesini önizle`}
                        className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border bg-background/70 text-foreground/80 transition-colors hover:bg-secondary hover:text-foreground"
                      >
                        {isPreviewing ? (
                          <Square className="h-3.5 w-3.5 fill-current" />
                        ) : (
                          <Play className="h-3.5 w-3.5 fill-current" />
                        )}
                      </button>

                      {isStored ? (
                        <button
                          type="button"
                          onClick={() => handleSelectVoice(voice.id)}
                          className={cn(
                            "inline-flex min-h-[36px] min-w-[68px] shrink-0 items-center justify-center rounded-xl px-2.5 text-[12px] font-semibold transition-colors",
                            isSelected
                              ? "bg-teal-600 text-white dark:bg-teal-500 dark:text-zinc-950"
                              : "bg-secondary text-foreground hover:bg-foreground/10"
                          )}
                        >
                          {isSelected ? "Seçili" : "Seç"}
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={downloadingId !== null}
                          onClick={() =>
                            void handleDownloadPiper(voice.id, voice.shortName)
                          }
                          className="inline-flex min-h-[36px] min-w-[74px] shrink-0 items-center justify-center gap-1 rounded-xl border border-border bg-background/70 px-2.5 text-[12px] font-medium text-foreground transition-colors hover:bg-secondary disabled:opacity-50"
                        >
                          {isDownloading ? (
                            <span className="font-mono tabular-nums">%{downloadPct}</span>
                          ) : (
                            <>
                              <Download className="h-3.5 w-3.5" aria-hidden="true" />
                              <span className="font-mono text-[11px] tabular-nums">
                                {voice.sizeMb ?? 63}M
                              </span>
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          ) : null}

          {/* Device / Browser US Voices */}
          {usBrowserVoices.length > 0 ? (
            <section className="space-y-2">
              <div className="flex items-baseline justify-between px-1">
                <h3 className="text-[12px] font-medium text-muted-foreground">
                  Cihaz Sesleri (Anında Hazır)
                </h3>
                <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
                  {usBrowserVoices.length} ses
                </span>
              </div>
              <div className="divide-y divide-border/70 overflow-hidden rounded-2xl border border-border">
                {usBrowserVoices.slice(0, 10).map((voice) => {
                  const isSelected = currentOverride === voice.name;
                  const isUsedByOther =
                    otherResolved.engine === "browser" &&
                    otherResolved.voiceId === voice.name;
                  const isPreviewing = previewingId === voice.name;
                  return (
                    <div
                      key={voice.name}
                      className={cn(
                        "flex items-center gap-2.5 px-3.5 py-2.5",
                        isSelected && "bg-teal-500/[0.06] dark:bg-teal-400/[0.08]"
                      )}
                    >
                      <button
                        type="button"
                        onClick={() => handleSelectVoice(voice.name)}
                        className="min-w-0 flex-1 text-left"
                      >
                        <div className="flex items-center gap-1.5">
                          <span className="truncate text-[13px] font-medium text-foreground">
                            {voice.name}
                          </span>
                          {isUsedByOther ? (
                            <span className="shrink-0 font-mono text-[10.5px] text-muted-foreground">
                              · Diğer konuşmacı
                            </span>
                          ) : null}
                        </div>
                        <div className="font-mono text-[11px] text-muted-foreground">
                          {voice.lang}
                          {voice.isNatural ? " · Doğal" : ""}
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => handlePreviewBrowser(voice.name)}
                        aria-label={`${voice.name} sesini dene`}
                        className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-border bg-background/70 text-foreground/80 hover:bg-secondary"
                      >
                        {isPreviewing ? (
                          <Square className="h-3 w-3 fill-current" />
                        ) : (
                          <Play className="h-3 w-3 fill-current" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSelectVoice(voice.name)}
                        className={cn(
                          "inline-flex min-h-[32px] min-w-[60px] shrink-0 items-center justify-center rounded-xl px-2.5 text-[11.5px] font-semibold",
                          isSelected
                            ? "bg-teal-600 text-white dark:bg-teal-500 dark:text-zinc-950"
                            : "bg-secondary text-foreground hover:bg-foreground/10"
                        )}
                      >
                        {isSelected ? "Seçili" : "Seç"}
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>
          ) : null}
        </div>
      </div>
    </div>,
    document.body
  );
});
