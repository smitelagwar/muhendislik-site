"use client";

import { memo, useEffect, useRef, useState } from "react";
import {
  AnimatePresence,
  m,
  useDragControls,
  type PanInfo,
} from "motion/react";
import {
  HardDrive,
  Loader2,
  Monitor,
  Moon,
  Square,
  Sun,
  Volume2,
  WifiOff,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { getDeckMeta, getDeckSections } from "@/lib/ingilizce/deck";
import { isLexiconCachedOffline } from "@/lib/ingilizce/lexicon-loader";
import {
  isLocalNeuralSupported,
  listStoredLocalNeuralVoices,
  subscribeLocalNeuralStorage,
} from "@/lib/ingilizce/local-neural-tts";
import {
  EASE_OUT_EXPO,
  shouldDismissSheetDrag,
  SPRING_BUTTON,
  SPRING_SHEET,
  SPRING_TAB,
} from "@/lib/ingilizce/motion-presets";
import { useOnlineStatus } from "@/lib/ingilizce/pwa";
import {
  clearCachedAudio,
  getCachedAudioStats,
  listBrowserEnglishVoices,
  speakText,
  stopSpeech,
  subscribeSpeechVoices,
  unlockAudioPlayback,
  type BrowserVoiceInfo,
  type CachedAudioStats,
} from "@/lib/ingilizce/speech";
import {
  getDefaultVoiceForEngine,
  getLocalNeuralVoiceMeta,
  resolveLocalNeuralTurkishVoiceId,
  resolveVoiceForEngine,
  TTS_ENGINES,
  TTS_PREVIEW_SINGLE_TEXT,
  type TtsEngineId,
} from "@/lib/ingilizce/tts-catalog";
import type {
  DeckId,
  EnglishSettings,
  LexiconBundle,
} from "@/lib/ingilizce/types";
import { cn } from "@/lib/utils";
import { PWAInstallButton } from "./pwa-controls";
import { VoiceManager, type VoiceManagerTab } from "./voice-manager";

export interface SettingsSheetProps {
  open: boolean;
  onClose: () => void;
  bundle: LexiconBundle | null;
  activeDeck: DeckId | null;
  settings: EnglishSettings;
  onUpdateSettings: (patch: Partial<EnglishSettings>) => void;
  onJumpToSection: (section: string) => void;
  onRestartDeck: () => void;
  onResetAll: () => void;
}

interface ToggleRowProps {
  label: string;
  description?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  testId: string;
}

const ToggleRow = memo(function ToggleRow({
  label,
  description,
  checked,
  onChange,
  testId,
}: ToggleRowProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      data-testid={testId}
      onClick={() => onChange(!checked)}
      className="flex min-h-[52px] w-full items-center justify-between gap-4 py-2 text-left touch-manipulation"
    >
      <div className="min-w-0">
        <div className="text-sm font-medium text-foreground">{label}</div>
        {description ? (
          <div className="text-xs text-muted-foreground">{description}</div>
        ) : null}
      </div>
      <span
        aria-hidden="true"
        className={cn(
          "relative inline-flex h-7 w-12 shrink-0 items-center rounded-full p-0.5 transition-colors duration-200",
          checked
            ? "bg-amber-500 shadow-[0_0_12px_var(--dial-glow)]"
            : "bg-foreground/14"
        )}
      >
        <m.span
          initial={false}
          animate={{ x: checked ? 20 : 0 }}
          transition={SPRING_TAB}
          className="inline-block h-6 w-6 rounded-full bg-white shadow-sm"
        />
      </span>
    </button>
  );
});

export function SettingsSheet(props: SettingsSheetProps) {
  return (
    <AnimatePresence>
      {props.open ? (
        <SettingsSheetContent key="settings-sheet-open" {...props} />
      ) : null}
    </AnimatePresence>
  );
}

function SettingsSheetContent({
  onClose,
  bundle,
  activeDeck,
  settings,
  onUpdateSettings,
  onJumpToSection,
  onRestartDeck,
  onResetAll,
}: SettingsSheetProps) {
  const [confirmReset, setConfirmReset] = useState(false);
  const [browserPreviewState, setBrowserPreviewState] = useState<
    "idle" | "loading" | "playing"
  >("idle");
  const [browserVoices, setBrowserVoices] = useState<BrowserVoiceInfo[]>(() =>
    listBrowserEnglishVoices(settings.accent)
  );
  const [storedLocalVoices, setStoredLocalVoices] = useState<string[]>([]);
  const [voiceManagerTab, setVoiceManagerTab] = useState<VoiceManagerTab>("en");
  const [audioCacheStats, setAudioCacheStats] = useState<CachedAudioStats>({
    count: 0,
    bytes: 0,
  });
  const [lexiconOfflineReady, setLexiconOfflineReady] = useState(false);
  const isOnline = useOnlineStatus();
  const localNeuralSupported = isLocalNeuralSupported();
  const mountedRef = useRef(true);
  const voiceManagerAnchorRef = useRef<HTMLDivElement | null>(null);
  const dragControls = useDragControls();
  const [isMobileViewport, setIsMobileViewport] = useState(() =>
    typeof window !== "undefined"
      ? window.matchMedia("(max-width: 767px)").matches
      : true
  );

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(max-width: 767px)");
    const onChange = (event: MediaQueryListEvent) =>
      setIsMobileViewport(event.matches);
    const syncTimer = window.setTimeout(() => {
      setIsMobileViewport(mq.matches);
    }, 0);
    mq.addEventListener("change", onChange);
    return () => {
      window.clearTimeout(syncTimer);
      mq.removeEventListener("change", onChange);
    };
  }, []);

  const handleSheetDragEnd = (
    _event: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo
  ) => {
    if (
      shouldDismissSheetDrag(info.offset.y, info.velocity.y, {
        distanceThreshold: 90,
        velocityThreshold: 420,
      })
    ) {
      onClose();
    }
  };

  useEffect(() => {
    mountedRef.current = true;
    const refresh = window.setTimeout(() => {
      setBrowserVoices(listBrowserEnglishVoices(settings.accent));
    }, 0);
    const unsubscribe = subscribeSpeechVoices(() => {
      if (mountedRef.current) {
        setBrowserVoices(listBrowserEnglishVoices(settings.accent));
      }
    });
    return () => {
      mountedRef.current = false;
      window.clearTimeout(refresh);
      unsubscribe();
      stopSpeech();
    };
  }, [settings.accent]);

  // Yerel indirilen Nöral sesleri ve çevrimdışı depolama istatistiklerini yükle.
  useEffect(() => {
    let active = true;

    const refreshLocalState = () => {
      void listStoredLocalNeuralVoices().then((ids) => {
        if (active) setStoredLocalVoices(ids);
      });
      void getCachedAudioStats().then((stats) => {
        if (active) setAudioCacheStats(stats);
      });
      void isLexiconCachedOffline().then((ready) => {
        if (active) setLexiconOfflineReady(ready);
      });
    };

    refreshLocalState();
    const unsubStorage = subscribeLocalNeuralStorage(refreshLocalState);

    return () => {
      active = false;
      unsubStorage();
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  const handleSelectEngine = (nextEngine: TtsEngineId) => {
    if (nextEngine === settings.ttsEngine) return;
    stopSpeech();
    setBrowserPreviewState("idle");
    onUpdateSettings({
      ttsEngine: nextEngine,
      ttsVoice: getDefaultVoiceForEngine(nextEngine),
    });
  };

  const handleClearAudioCache = async () => {
    await clearCachedAudio();
    if (mountedRef.current) {
      setAudioCacheStats({ count: 0, bytes: 0 });
    }
    toast.success("Ses önbelleği temizlendi.");
  };

  const handlePreviewBrowserVoice = () => {
    if (browserPreviewState !== "idle") {
      stopSpeech();
      setBrowserPreviewState("idle");
      return;
    }

    unlockAudioPlayback();
    const started = speakText(TTS_PREVIEW_SINGLE_TEXT, {
      accent: settings.accent,
      rate: settings.rate,
      engine: "browser",
      voice: settings.ttsVoice,
      strict: true,
      onLoading: () => {
        if (mountedRef.current) {
          setBrowserPreviewState("loading");
        }
      },
      onStart: () => {
        if (mountedRef.current) {
          setBrowserPreviewState("playing");
        }
      },
      onEnd: () => {
        if (mountedRef.current) {
          setBrowserPreviewState("idle");
        }
      },
      onError: (message) => {
        if (mountedRef.current) {
          setBrowserPreviewState("idle");
        }
        toast.error(message);
      },
    });

    if (started) {
      setBrowserPreviewState((prev) => (prev === "idle" ? "playing" : prev));
    } else {
      setBrowserPreviewState("idle");
    }
  };

  const handleOpenTurkishVoicesInManager = () => {
    if (settings.ttsEngine !== "local-neural") {
      onUpdateSettings({ ttsEngine: "local-neural" });
    }
    setVoiceManagerTab("tr");
    requestAnimationFrame(() => {
      voiceManagerAnchorRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "nearest",
      });
    });
  };

  const storedTurkishVoices = storedLocalVoices.filter((id) =>
    id.startsWith("tr_TR-")
  );
  const resolvedTurkishId = resolveLocalNeuralTurkishVoiceId(
    settings.ttsTurkishVoice,
    storedTurkishVoices
  );
  const resolvedTurkishMeta = getLocalNeuralVoiceMeta(resolvedTurkishId);
  const isTurkishVoiceStored = storedTurkishVoices.includes(resolvedTurkishId);

  const resolvedBrowserVoice = resolveVoiceForEngine(
    "browser",
    settings.ttsVoice
  );
  const activeEngineMeta = TTS_ENGINES.find((e) => e.id === settings.ttsEngine);

  const deckSections =
    bundle && activeDeck && activeDeck !== "WEAK"
      ? getDeckSections(bundle, activeDeck)
      : [];
  const isCefrDeck =
    activeDeck !== null &&
    activeDeck !== "WEAK" &&
    activeDeck !== "PV" &&
    activeDeck !== "GK" &&
    activeDeck !== "ED";
  const deckMeta = activeDeck ? getDeckMeta(activeDeck) : null;

  return (
    <m.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.18 }}
      className="fixed inset-0 z-[130] flex items-end justify-center bg-black/45 md:items-stretch md:justify-end md:bg-black/40 md:backdrop-blur-[6px]"
      onClick={onClose}
    >
      <m.div
        role="dialog"
        aria-modal="true"
        aria-label="Ayarlar"
        data-testid="settings-sheet"
        initial={isMobileViewport ? { opacity: 0, y: 44 } : { opacity: 0, x: 40 }}
        animate={{ opacity: 1, y: 0, x: 0 }}
        exit={isMobileViewport ? { opacity: 0, y: 36 } : { opacity: 0, x: 32 }}
        transition={SPRING_SHEET}
        drag={isMobileViewport ? "y" : false}
        dragControls={dragControls}
        dragListener={false}
        dragConstraints={{ top: 0, bottom: 0 }}
        dragElastic={{ top: 0.05, bottom: 0.48 }}
        onDragEnd={handleSheetDragEnd}
        onClick={(event) => event.stopPropagation()}
        className="glass-sheet flex max-h-[88dvh] w-full flex-col overflow-hidden rounded-t-[30px] md:h-full md:max-h-none md:w-[412px] md:rounded-l-[28px] md:rounded-tr-none"
      >
        {/* Sürüklenebilir başlık ve tutamaç */}
        <div
          onPointerDown={(event) => {
            if (isMobileViewport) {
              dragControls.start(event);
            }
          }}
          className="shrink-0 touch-none md:touch-auto"
        >
          <div
            aria-hidden="true"
            className="mx-auto mt-2.5 h-1.5 w-11 shrink-0 rounded-full bg-foreground/20 md:hidden"
          />
          <div className="flex h-14 shrink-0 items-center justify-between border-b border-border/75 px-5">
            <h2 className="text-[17px] font-semibold tracking-tight text-foreground">
              Ayarlar
            </h2>
            <m.button
              type="button"
              whileTap={{ scale: 0.9 }}
              transition={SPRING_BUTTON}
              data-testid="settings-close-btn"
              onClick={onClose}
              aria-label="Ayarları kapat"
              className="glass-control inline-flex h-10 w-10 min-h-[44px] min-w-[44px] items-center justify-center rounded-full text-muted-foreground hover:text-foreground"
            >
              <X className="h-4.5 w-4.5" aria-hidden="true" />
            </m.button>
          </div>
        </div>

        {/* İçerik */}
        <div className="app-scroll min-h-0 flex-1 space-y-6 overflow-y-auto overscroll-y-contain px-5 py-5 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
          {/* Görünüm (Tema: Sistem / Açık / Koyu) */}
          <section className="space-y-3">
            <h3 className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
              Görünüm
            </h3>
            <div
              role="radiogroup"
              aria-label="Tema seçimi"
              className="glass-track relative grid grid-cols-3 gap-1 rounded-2xl p-1 text-xs"
            >
              {(
                [
                  { id: "system", label: "Sistem", Icon: Monitor },
                  { id: "light", label: "Açık", Icon: Sun },
                  { id: "dark", label: "Koyu", Icon: Moon },
                ] as const
              ).map(({ id, label, Icon }) => {
                const active = settings.theme === id;
                return (
                  <button
                    key={id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    data-testid={`setting-theme-${id}`}
                    onClick={() => onUpdateSettings({ theme: id })}
                    className={cn(
                      "relative z-10 inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl px-2 font-medium whitespace-nowrap transition-colors touch-manipulation select-none",
                      active
                        ? "text-foreground"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {active ? (
                      <m.span
                        layoutId="setting-theme-pill"
                        transition={SPRING_TAB}
                        className="absolute inset-0 -z-10 rounded-xl bg-background/95 shadow-xs ring-1 ring-border/90 dark:bg-white/12 dark:ring-white/14"
                      />
                    ) : null}
                    <Icon
                      className={cn(
                        "h-3.5 w-3.5 shrink-0",
                        active && "text-amber-600 dark:text-amber-300"
                      )}
                      aria-hidden="true"
                    />
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Ses */}
          <section className="space-y-4 border-t border-border/70 pt-4">
            <h3 className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
              Ses
            </h3>

            {/* Çevrimdışı Ses Motoru Seçimi (yalnızca internetsiz & anahtarsız 2 motor) */}
            <div className="space-y-2">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-sm text-foreground">Ses motoru</span>
                {activeEngineMeta ? (
                  <span className="font-mono text-[11px] text-muted-foreground">
                    {activeEngineMeta.shortBadge}
                  </span>
                ) : null}
              </div>

              <div
                role="radiogroup"
                aria-label="Ses motoru"
                className="grid grid-cols-2 gap-2"
              >
                {TTS_ENGINES.map((engine) => {
                  const selected = settings.ttsEngine === engine.id;
                  return (
                    <button
                      key={engine.id}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      data-testid={`setting-tts-engine-${engine.id}`}
                      onClick={() => handleSelectEngine(engine.id)}
                      className={cn(
                        "flex min-h-[76px] flex-col items-start justify-between rounded-2xl border px-3.5 py-2.5 text-left transition-all touch-manipulation active:scale-[0.985]",
                        selected
                          ? "border-amber-500/65 bg-amber-500/14 text-foreground shadow-xs"
                          : "glass-panel text-foreground/90 hover:border-foreground/20"
                      )}
                    >
                      <div className="flex w-full items-center justify-between gap-1.5">
                        <span className="text-[13px] font-semibold leading-tight">
                          {engine.label}
                        </span>
                        {engine.id === "local-neural" ? (
                          <WifiOff
                            className={cn(
                              "h-3.5 w-3.5 shrink-0",
                              storedLocalVoices.length > 0
                                ? "text-emerald-600 dark:text-emerald-400"
                                : "text-muted-foreground/75"
                            )}
                            aria-hidden="true"
                          />
                        ) : null}
                      </div>
                      <span className="mt-1 text-[11px] leading-snug text-muted-foreground">
                        {engine.description}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Nöral Çevrimdışı için tam Ses Yönetimi / Cihaz Sesi için ses seçici */}
            <div ref={voiceManagerAnchorRef}>
              {settings.ttsEngine === "local-neural" ? (
                <VoiceManager
                  activeTab={voiceManagerTab}
                  onTabChange={setVoiceManagerTab}
                  activeEnglishVoice={settings.ttsVoice}
                  activeTurkishVoice={settings.ttsTurkishVoice}
                  accent={settings.accent}
                  storedVoices={storedLocalVoices}
                  onStoredVoicesChange={setStoredLocalVoices}
                  onSelectEnglishVoice={(voiceId, nextAccent) => {
                    stopSpeech();
                    onUpdateSettings({
                      ttsVoice: voiceId,
                      accent: nextAccent,
                    });
                  }}
                  onSelectTurkishVoice={(voiceId) => {
                    stopSpeech();
                    onUpdateSettings({ ttsTurkishVoice: voiceId });
                  }}
                  isOnline={isOnline}
                  isSupported={localNeuralSupported}
                />
              ) : (
                <div className="space-y-2">
                  <label
                    htmlFor="tts-voice-select"
                    className="block text-sm text-foreground"
                  >
                    Cihaz sesi
                  </label>
                  <div className="flex items-center gap-2">
                    <select
                      id="tts-voice-select"
                      data-testid="setting-tts-voice"
                      value={resolvedBrowserVoice}
                      onChange={(event) => {
                        stopSpeech();
                        setBrowserPreviewState("idle");
                        onUpdateSettings({ ttsVoice: event.target.value });
                      }}
                      className="glass-control h-11 min-h-[44px] min-w-0 flex-1 rounded-2xl px-3.5 text-sm text-foreground outline-none focus-visible:border-amber-500/80"
                    >
                      <option
                        value="auto"
                        className="bg-background text-foreground"
                      >
                        Otomatik (en doğal ses)
                      </option>
                      {browserVoices.map((voice) => (
                        <option
                          key={voice.name}
                          value={voice.name}
                          className="bg-background text-foreground"
                        >
                          {voice.name} ({voice.lang})
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      data-testid="setting-tts-preview-btn"
                      onClick={handlePreviewBrowserVoice}
                      aria-busy={browserPreviewState === "loading"}
                      className={cn(
                        "inline-flex h-11 min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-2xl px-3.5 text-xs font-medium whitespace-nowrap transition-colors touch-manipulation active:scale-95",
                        browserPreviewState !== "idle"
                          ? "border border-amber-500/65 bg-amber-500/16 text-amber-800 dark:text-amber-300"
                          : "glass-control text-foreground"
                      )}
                    >
                      {browserPreviewState === "loading" ? (
                        <Loader2
                          className="h-3.5 w-3.5 animate-spin"
                          aria-hidden="true"
                        />
                      ) : browserPreviewState === "playing" ? (
                        <>
                          <Square
                            className="h-3.5 w-3.5 fill-current"
                            aria-hidden="true"
                          />
                          <span>Durdur</span>
                        </>
                      ) : (
                        <>
                          <Volume2 className="h-4 w-4" aria-hidden="true" />
                          <span>Sesi dene</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-center justify-between gap-3">
              <span className="text-sm text-foreground">Aksan</span>
              <div className="glass-track relative inline-flex rounded-2xl p-1 font-mono text-xs">
                {(
                  [
                    { id: "en-US" as const, label: "US" },
                    { id: "en-GB" as const, label: "UK" },
                  ] as const
                ).map((opt) => {
                  const active = settings.accent === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onUpdateSettings({ accent: opt.id })}
                      aria-pressed={active}
                      className={cn(
                        "relative z-10 min-h-[36px] min-w-[48px] rounded-xl px-3 font-medium transition-colors",
                        active
                          ? "text-foreground"
                          : "text-muted-foreground hover:text-foreground"
                      )}
                    >
                      {active ? (
                        <m.span
                          layoutId="setting-accent-pill"
                          transition={SPRING_TAB}
                          className="absolute inset-0 -z-10 rounded-xl bg-background/95 shadow-xs ring-1 ring-border/90 dark:bg-white/12 dark:ring-white/12"
                        />
                      ) : null}
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between gap-3">
                <span className="text-sm text-foreground">Dinleme hızı</span>
                <div className="glass-track relative inline-flex rounded-2xl p-1 font-mono text-xs">
                  {(
                    [
                      { value: 0.75 as const, label: "0.75×" },
                      { value: 1 as const, label: "1×" },
                    ] as const
                  ).map((opt) => {
                    const active = settings.rate === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => onUpdateSettings({ rate: opt.value })}
                        aria-pressed={active}
                        className={cn(
                          "relative z-10 min-h-[36px] min-w-[54px] rounded-xl px-3 font-medium transition-colors",
                          active
                            ? "text-foreground"
                            : "text-muted-foreground hover:text-foreground"
                        )}
                      >
                        {active ? (
                          <m.span
                            layoutId="setting-rate-pill"
                            transition={SPRING_TAB}
                            className="absolute inset-0 -z-10 rounded-xl bg-background/95 shadow-xs ring-1 ring-border/90 dark:bg-white/12 dark:ring-white/12"
                          />
                        ) : null}
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
              <p className="text-[11px] leading-snug text-muted-foreground">
                Karttaki hoparlör simgesi her dokunuşta otomatik olarak normal ve
                yavaş telaffuz arasında geçiş yapar.
              </p>
            </div>

            <ToggleRow
              label="Otomatik seslendir"
              description="Kart gelince kelimeyi okur"
              checked={settings.autoSpeak}
              onChange={(autoSpeak) => onUpdateSettings({ autoSpeak })}
              testId="setting-auto-speak"
            />

            <div className="border-t border-border/60 pt-1">
              <ToggleRow
                label="Dinleme modu"
                description="İngilizce kelime → Türkçe anlam → İngilizce cümle"
                checked={settings.listeningMode}
                onChange={(listeningMode) =>
                  onUpdateSettings({ listeningMode })
                }
                testId="setting-listening-mode"
              />

              <AnimatePresence initial={false}>
                {settings.listeningMode ? (
                  <m.div
                    key="listening-options-panel"
                    initial={{ opacity: 0, y: -6, scale: 0.985 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -6, scale: 0.985 }}
                    transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
                    data-testid="setting-listening-options"
                    className="mt-1 space-y-2.5 rounded-xl border border-border/70 bg-background/60 px-3.5 py-3"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-sm text-foreground">Bekleme süresi</span>
                      <div className="relative inline-flex rounded-xl border border-border bg-muted/60 p-0.5 font-mono text-xs">
                        {([2, 3, 4] as const).map((sec) => {
                          const active = settings.listeningPauseSec === sec;
                          return (
                            <button
                              key={sec}
                              type="button"
                              data-testid={`setting-pause-${sec}`}
                              onClick={() =>
                                onUpdateSettings({ listeningPauseSec: sec })
                              }
                              aria-pressed={active}
                              className={cn(
                                "relative z-10 min-h-[34px] min-w-[44px] rounded-lg px-2.5 font-medium whitespace-nowrap transition-colors",
                                active
                                  ? "text-foreground"
                                  : "text-muted-foreground hover:text-foreground"
                              )}
                            >
                              {active ? (
                                <m.span
                                  layoutId="setting-pause-pill"
                                  transition={SPRING_TAB}
                                  className="absolute inset-0 -z-10 rounded-lg bg-card shadow-2xs"
                                />
                              ) : null}
                              {sec} sn
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="divide-y divide-border/60 border-t border-border/60 pt-1">
                      <ToggleRow
                        label="Türkçe anlamı seslendir"
                        description="Kelimenin ardından Türkçe karşılığını okur"
                        checked={settings.listeningSpeakTurkish}
                        onChange={(listeningSpeakTurkish) =>
                          onUpdateSettings({ listeningSpeakTurkish })
                        }
                        testId="setting-listening-turkish"
                      />
                      <ToggleRow
                        label="Örnek cümleyi oku"
                        description="Türkçe anlamın ardından İngilizce cümleyi okur"
                        checked={settings.listeningSpeakExample}
                        onChange={(listeningSpeakExample) =>
                          onUpdateSettings({ listeningSpeakExample })
                        }
                        testId="setting-listening-example"
                      />
                    </div>

                    {settings.listeningSpeakTurkish ? (
                      <div className="flex items-center justify-between gap-2 border-t border-border/60 pt-2.5 text-xs">
                        <span className="min-w-0 truncate text-muted-foreground">
                          Türkçe ses:{" "}
                          <strong className="font-medium text-foreground">
                            {isTurkishVoiceStored && resolvedTurkishMeta
                              ? `${resolvedTurkishMeta.shortName} (İnternetsiz)`
                              : "Cihaz Sesi"}
                          </strong>
                        </span>
                        <button
                          type="button"
                          data-testid="listening-manage-tr-voices-btn"
                          onClick={handleOpenTurkishVoicesInManager}
                          className="shrink-0 font-medium text-amber-700 underline-offset-2 hover:underline dark:text-amber-300"
                        >
                          {isTurkishVoiceStored ? "Değiştir" : "AI sesi indir"}
                        </button>
                      </div>
                    ) : null}
                  </m.div>
                ) : null}
              </AnimatePresence>
            </div>
          </section>

          {/* Çalışma */}
          <section className="space-y-3 border-t border-border/70 pt-4">
            <h3 className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
              Çalışma
            </h3>

            <div className="flex items-center justify-between gap-3">
              <span className="text-sm text-foreground">Kart yönü</span>
              <div className="glass-track relative inline-flex rounded-2xl p-1 font-mono text-xs">
                {(
                  [
                    { id: "en-tr" as const, label: "EN → TR", testId: "setting-dir-en-tr" },
                    { id: "tr-en" as const, label: "TR → EN", testId: "setting-dir-tr-en" },
                  ] as const
                ).map((opt) => {
                  const active = settings.direction === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      data-testid={opt.testId}
                      onClick={() => onUpdateSettings({ direction: opt.id })}
                      aria-pressed={active}
                      className={cn(
                        "relative z-10 min-h-[36px] rounded-xl px-2.5 font-medium whitespace-nowrap transition-colors",
                        active
                          ? "text-foreground"
                          : "text-muted-foreground hover:text-foreground"
                      )}
                    >
                      {active ? (
                        <m.span
                          layoutId="setting-dir-pill"
                          transition={SPRING_TAB}
                          className="absolute inset-0 -z-10 rounded-xl bg-background/95 shadow-xs ring-1 ring-border/90 dark:bg-white/12 dark:ring-white/12"
                        />
                      ) : null}
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-between gap-3">
              <span className="text-sm text-foreground">Kart sırası</span>
              <div className="glass-track relative inline-flex rounded-2xl p-1 text-xs">
                {(
                  [
                    { id: "sequential" as const, label: "Sıralı", testId: "setting-order-sequential" },
                    { id: "shuffle" as const, label: "Karışık", testId: "setting-order-shuffle" },
                  ] as const
                ).map((opt) => {
                  const active = settings.order === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      data-testid={opt.testId}
                      onClick={() => onUpdateSettings({ order: opt.id })}
                      aria-pressed={active}
                      className={cn(
                        "relative z-10 min-h-[36px] rounded-xl px-3 font-medium whitespace-nowrap transition-colors",
                        active
                          ? "text-foreground"
                          : "text-muted-foreground hover:text-foreground"
                      )}
                    >
                      {active ? (
                        <m.span
                          layoutId="setting-order-pill"
                          transition={SPRING_TAB}
                          className="absolute inset-0 -z-10 rounded-xl bg-background/95 shadow-xs ring-1 ring-border/90 dark:bg-white/12 dark:ring-white/12"
                        />
                      ) : null}
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <span className="block text-sm text-foreground">
                  Örnek cümle düzeni
                </span>
                <span className="block text-xs text-muted-foreground">
                  {settings.exampleLayout === "carousel"
                    ? "Kaydırmalı ve tıklamalı slaytlar"
                    : "Tüm cümleler alt alta listelenir"}
                </span>
              </div>
              <div className="glass-track relative inline-flex shrink-0 rounded-2xl p-1 text-xs">
                {(
                  [
                    { id: "carousel" as const, label: "Yatay slayt", testId: "setting-layout-carousel" },
                    { id: "list" as const, label: "Dikey liste", testId: "setting-layout-list" },
                  ] as const
                ).map((opt) => {
                  const active = settings.exampleLayout === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      data-testid={opt.testId}
                      onClick={() => onUpdateSettings({ exampleLayout: opt.id })}
                      aria-pressed={active}
                      className={cn(
                        "relative z-10 min-h-[36px] rounded-xl px-2.5 font-medium whitespace-nowrap transition-colors touch-manipulation",
                        active
                          ? "text-foreground"
                          : "text-muted-foreground hover:text-foreground"
                      )}
                    >
                      {active ? (
                        <m.span
                          layoutId="setting-layout-pill"
                          transition={SPRING_TAB}
                          className="absolute inset-0 -z-10 rounded-xl bg-background/95 shadow-xs ring-1 ring-border/90 dark:bg-white/12 dark:ring-white/12"
                        />
                      ) : null}
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2 pt-1">
              <div className="min-w-0">
                <span className="block text-sm text-foreground">
                  Cümle okuma rehberi
                </span>
                <span className="block text-xs text-muted-foreground">
                  {settings.sentenceReadingMode === "color-sync"
                    ? "Önemli kelimeler renklenir, dinlerken okunan kelime canlı aydınlanır"
                    : settings.sentenceReadingMode === "sync-only"
                      ? "Cümle sade kalır, yalnızca dinlerken okunan kelime takip edilir"
                      : "Cümlede renk ve canlı kelime takibi kapalıdır"}
                </span>
              </div>
              <div
                role="radiogroup"
                aria-label="Cümle okuma rehberi"
                className="glass-track relative grid grid-cols-3 gap-1 rounded-2xl p-1 text-xs"
              >
                {(
                  [
                    {
                      id: "color-sync" as const,
                      label: "Renkli + Takip",
                      testId: "setting-reading-color-sync",
                    },
                    {
                      id: "sync-only" as const,
                      label: "Yalnızca takip",
                      testId: "setting-reading-sync-only",
                    },
                    {
                      id: "off" as const,
                      label: "Kapalı",
                      testId: "setting-reading-off",
                    },
                  ] as const
                ).map((opt) => {
                  const active = settings.sentenceReadingMode === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      data-testid={opt.testId}
                      onClick={() =>
                        onUpdateSettings({ sentenceReadingMode: opt.id })
                      }
                      className={cn(
                        "relative z-10 min-h-[38px] rounded-xl px-2 font-medium whitespace-nowrap transition-colors touch-manipulation select-none",
                        active
                          ? "text-foreground"
                          : "text-muted-foreground hover:text-foreground"
                      )}
                    >
                      {active ? (
                        <m.span
                          layoutId="setting-reading-mode-pill"
                          transition={SPRING_TAB}
                          className="absolute inset-0 -z-10 rounded-xl bg-background/95 shadow-xs ring-1 ring-border/90 dark:bg-white/12 dark:ring-white/12"
                        />
                      ) : null}
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="divide-y divide-border/60 pt-1">
              <ToggleRow
                label="Anlamı hemen göster"
                description="Kart doğrudan açık gelir (alt butonlarla geçilir)"
                checked={settings.revealImmediate}
                onChange={(revealImmediate) =>
                  onUpdateSettings({ revealImmediate })
                }
                testId="setting-reveal-immediate"
              />
              <ToggleRow
                label="Bildiklerimi atla"
                description="Sırada biliyorum işaretli kartları gösterme"
                checked={settings.skipKnown}
                onChange={(skipKnown) => onUpdateSettings({ skipKnown })}
                testId="setting-skip-known"
              />
            </div>
          </section>

          {/* Aktif deste işlemleri (yalnız bir deste açıkken görünür) */}
          {activeDeck && deckMeta ? (
            <section className="space-y-3 border-t border-border/70 pt-4">
              <h3 className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                {deckMeta.label}
              </h3>

              {deckSections.length > 0 ? (
                <div className="space-y-1.5">
                  <label
                    htmlFor="settings-section-jump"
                    className="block text-sm text-foreground"
                  >
                    {isCefrDeck ? "Harfe atla" : "Bölüme atla"}
                  </label>
                  <select
                    id="settings-section-jump"
                    data-testid="setting-section-jump"
                    defaultValue=""
                    onChange={(event) => {
                      const val = event.target.value;
                      if (!val) return;
                      onJumpToSection(val);
                      event.target.value = "";
                      onClose();
                    }}
                    className="h-11 w-full rounded-xl border border-border bg-background px-3 text-sm text-foreground focus:border-amber-600 focus:outline-none dark:focus:border-amber-500"
                  >
                    <option value="">
                      {isCefrDeck ? "Harf seçin..." : "Bölüm seçin..."}
                    </option>
                    {deckSections.map((sec) => (
                      <option key={sec} value={sec}>
                        {sec}
                      </option>
                    ))}
                  </select>
                  {settings.order === "shuffle" ? (
                    <p className="text-xs text-muted-foreground">
                      Bölüm seçildiğinde sıralı moda geçilir.
                    </p>
                  ) : null}
                </div>
              ) : null}

              <button
                type="button"
                data-testid="setting-restart-deck"
                onClick={() => {
                  onRestartDeck();
                  onClose();
                }}
                className="glass-control flex min-h-[48px] w-full items-center justify-center rounded-2xl px-4 text-sm font-medium text-foreground active:scale-[0.985]"
              >
                {settings.order === "shuffle"
                  ? "Desteyi yeniden karıştır"
                  : "Bu destede baştan başla"}
              </button>
            </section>
          ) : null}

          {/* Çevrimdışı ve Uygulama */}
          <section
            data-testid="setting-offline-section"
            className="space-y-3 border-t border-border/70 pt-4"
          >
            <h3 className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
              Çevrimdışı & Uygulama
            </h3>

            <div className="space-y-2 rounded-2xl border border-border/75 bg-background/55 px-3.5 py-3 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                  <HardDrive
                    className="h-3.5 w-3.5 shrink-0"
                    aria-hidden="true"
                  />
                  <span>Sözlük verisi</span>
                </span>
                <span className="font-medium text-emerald-700 dark:text-emerald-300">
                  {lexiconOfflineReady
                    ? "9.452 kayıt cihazda hazır"
                    : "Önbelleğe alınıyor"}
                </span>
              </div>

              <div className="flex items-center justify-between gap-2 border-t border-border/55 pt-2">
                <span className="text-muted-foreground">
                  Dinlenen ses önbelleği
                </span>
                <span className="font-mono tabular-nums text-foreground">
                  {audioCacheStats.count} kayıt
                  {audioCacheStats.bytes > 0
                    ? ` · ${(audioCacheStats.bytes / (1024 * 1024)).toFixed(1)} MB`
                    : ""}
                </span>
              </div>

              {audioCacheStats.count > 0 ? (
                <button
                  type="button"
                  data-testid="setting-clear-audio-cache"
                  onClick={() => {
                    void handleClearAudioCache();
                  }}
                  className="mt-1 inline-flex min-h-[36px] w-full items-center justify-center rounded-xl border border-border/80 bg-foreground/[0.04] px-3 text-xs font-medium text-muted-foreground transition-colors hover:bg-foreground/[0.08] hover:text-foreground"
                >
                  Ses önbelleğini temizle
                </button>
              ) : null}
            </div>

            <PWAInstallButton variant="full" />
          </section>

          {/* Tüm ilerlemeyi sıfırla (iki adımlı onay) */}
          <section className="border-t border-border/70 pt-4">
            <AnimatePresence mode="wait" initial={false}>
              {!confirmReset ? (
                <m.button
                  key="reset-trigger"
                  type="button"
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.16, ease: EASE_OUT_EXPO }}
                  data-testid="setting-reset-all"
                  onClick={() => setConfirmReset(true)}
                  className="flex min-h-[48px] w-full items-center justify-center rounded-2xl border border-rose-500/35 bg-rose-500/[0.06] px-4 text-sm font-medium text-rose-700 transition-colors hover:bg-rose-500/14 active:scale-[0.985] dark:border-rose-400/35 dark:text-rose-300 dark:hover:bg-rose-500/18"
                >
                  Tüm ilerlemeyi sıfırla
                </m.button>
              ) : (
                <m.div
                  key="reset-confirm-box"
                  initial={{ opacity: 0, y: 6, scale: 0.985 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -4, scale: 0.985 }}
                  transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
                  className="space-y-2.5 rounded-2xl border border-rose-500/40 bg-rose-500/[0.06] p-3.5"
                >
                  <p className="text-xs text-muted-foreground">
                    Tüm işaretlemeler ve deste konumları silinecek. Emin misiniz?
                  </p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      data-testid="setting-reset-confirm"
                      onClick={() => {
                        onResetAll();
                        setConfirmReset(false);
                        onClose();
                      }}
                      className="flex min-h-[44px] flex-1 items-center justify-center rounded-xl bg-rose-600 px-3 text-sm font-medium text-white transition-colors hover:bg-rose-700"
                    >
                      Evet, sıfırla
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmReset(false)}
                      className="glass-control flex min-h-[44px] flex-1 items-center justify-center rounded-xl px-3 text-sm font-medium text-foreground"
                    >
                      Vazgeç
                    </button>
                  </div>
                </m.div>
              )}
            </AnimatePresence>
          </section>

          {/* Kaynak bilgisi */}
          <p className="pt-2 text-center text-xs text-muted-foreground/80">
            CEFR-J v1.6 ve Octanove C1/C2 (CC BY-SA 4.0)
          </p>
        </div>
      </m.div>
    </m.div>
  );
}
