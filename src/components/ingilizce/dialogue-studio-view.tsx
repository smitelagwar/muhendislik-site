"use client";

import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  ArrowLeft,
  ArrowRight,
  ArrowLeftRight,
  Check,
  ChevronRight,
  Eye,
  EyeOff,
  Gauge,
  GitBranch,
  Headphones,
  Lightbulb,
  Loader2,
  MessagesSquare,
  Moon,
  MoreHorizontal,
  Play,
  RotateCcw,
  SlidersHorizontal,
  Square,
  Sun,
  Volume2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import {
  DIALOGUE_SCENARIOS,
  DIALOGUE_TWIST_COUNT,
  filterDialogueScenarios,
  resolveScenarioCulturalNote,
  resolveScenarioTurns,
  type DialogueLevelFilter,
} from "@/lib/ingilizce/dialogue-data";
import {
  DIALOGUE_CATEGORY_LABELS,
  DIALOGUE_LEVEL_META,
  type DialogueMode,
  type DialoguePlaybackSpeed,
  type DialogueScenario,
  type DialogueSpeakerRole,
  type DialogueTurn,
  type DialogueVoiceOverrides,
  type ResolvedSpeakerVoice,
} from "@/lib/ingilizce/dialogue-types";
import {
  computeBreathGroupWordOffsets,
  computeDialogueLevelSummaries,
  computeDialogueStats,
  computeShadowingPauseMs,
  getDialoguePlaybackMode,
  getNextDialoguePlaybackSpeed,
  isDialogueScenarioCompleted,
  loadDialogueProgress,
  loadDialogueVoiceOverrides,
  recordDialogueCompletion,
  resolveDialogueVoicePair,
  saveDialogueVoiceOverrides,
  subscribeDialogueProgress,
} from "@/lib/ingilizce/dialogue-voices";
import { triggerHaptic } from "@/lib/ingilizce/haptics";
import {
  listStoredLocalNeuralEnglishVoices,
  subscribeLocalNeuralStorage,
} from "@/lib/ingilizce/local-neural-tts";
import {
  listBrowserEnglishVoices,
  prefetchSpeech,
  speakText,
  stopSpeech,
  subscribeSpeechVoices,
  unlockAudioPlayback,
  type BrowserVoiceInfo,
} from "@/lib/ingilizce/speech";
import type { ResolvedTheme } from "@/lib/ingilizce/theme";
import type { EnglishSettings } from "@/lib/ingilizce/types";
import { cn } from "@/lib/utils";
import { DialogueShadowRecorder } from "./dialogue-shadow-recorder";
import { DialogueVoiceSheet } from "./dialogue-voice-sheet";
import { useSentenceSpeechProgress } from "./use-speech-progress";
import { InteractiveSentence } from "./word-lookup-popover";

export interface DialogueStudioViewProps {
  settings: EnglishSettings;
  resolvedTheme?: ResolvedTheme;
  onToggleTheme?: () => void;
  onBackToHome?: () => void;
  onSwitchToWordQuiz?: () => void;
  onSwitchToComprehension?: () => void;
  onOpenSettings: () => void;
}

type StudioPlaybackState = "idle" | "playing" | "echo";

interface DialogueTurnBubbleProps {
  turn: DialogueTurn;
  turnIndex: number;
  speakerName: string;
  speakerRoleTr: string;
  voiceConfig: ResolvedSpeakerVoice;
  mode: DialogueMode;
  roleplayStarted: boolean;
  isUserTurnInRoleplay: boolean;
  isCurrentTurn: boolean;
  isSpeakingThisTurn: boolean;
  isEchoingThisTurn: boolean;
  echoDurationMs: number;
  isBlurredEnglish: boolean;
  isHintRevealed: boolean;
  showTranslation: boolean;
  showConnectedTips: boolean;
  showThoughtSlashes: boolean;
  playbackRate: number;
  onRegisterRef: (index: number, el: HTMLDivElement | null) => void;
  onPlayTurn: (turnIndex: number) => void;
  onBeforeRecorderInteract: () => void;
  onRevealTurn: () => void;
  onRevealHint: () => void;
  onTurnScored: (turnId: string, score: number) => void;
  turnScore: number | null;
}

const DialogueTurnBubble = memo(function DialogueTurnBubble({
  turn,
  turnIndex,
  speakerName,
  speakerRoleTr,
  voiceConfig,
  mode,
  roleplayStarted,
  isUserTurnInRoleplay,
  isCurrentTurn,
  isSpeakingThisTurn,
  isEchoingThisTurn,
  echoDurationMs,
  isBlurredEnglish,
  isHintRevealed,
  showTranslation,
  showConnectedTips,
  showThoughtSlashes,
  playbackRate,
  onRegisterRef,
  onPlayTurn,
  onBeforeRecorderInteract,
  onRevealTurn,
  onRevealHint,
  onTurnScored,
  turnScore,
}: DialogueTurnBubbleProps) {
  const trackingId = `dialogue-turn-${turn.id}`;
  const speechProgress = useSentenceSpeechProgress({
    trackingId,
    text: turn.en,
    enabled: isSpeakingThisTurn,
  });

  const breathOffsets = useMemo(
    () => computeBreathGroupWordOffsets(turn.breathGroups),
    [turn.breathGroups]
  );

  const isSpeakerB = turn.speaker === "B";
  const showRecorder =
    isCurrentTurn &&
    ((mode === "roleplay" && roleplayStarted && isUserTurnInRoleplay) ||
      mode === "shadowing");

  const handleScored = useCallback(
    (score: number) => {
      onTurnScored(turn.id, score);
    },
    [onTurnScored, turn.id]
  );

  const handlePlayModel = useCallback(() => {
    onPlayTurn(turnIndex);
  }, [onPlayTurn, turnIndex]);

  const setContainerRef = useCallback(
    (el: HTMLDivElement | null) => {
      onRegisterRef(turnIndex, el);
    },
    [onRegisterRef, turnIndex]
  );

  const showConnectedStrip =
    !isBlurredEnglish &&
    Boolean(turn.connectedSpeechTip) &&
    (showConnectedTips || mode === "shadowing");
  const showKeyExprStrip = !isBlurredEnglish && Boolean(turn.keyExpression);

  return (
    <div
      ref={setContainerRef}
      data-testid={`dialogue-turn-${turnIndex}`}
      className={cn(
        "flex w-full scroll-mt-24",
        isSpeakerB ? "justify-end" : "justify-start"
      )}
    >
      <div
        className={cn(
          "w-full max-w-[92%] rounded-2xl border p-4 transition-[border-color,background-color,box-shadow] duration-200 sm:max-w-[84%]",
          isSpeakerB
            ? "rounded-br-md border-teal-600/22 bg-teal-500/[0.045] dark:border-teal-400/22 dark:bg-teal-400/[0.06]"
            : "rounded-bl-md border-border bg-card",
          isCurrentTurn &&
            (isSpeakerB
              ? "border-teal-600/60 shadow-sm ring-1 ring-teal-600/20 dark:border-teal-400/60 dark:ring-teal-400/25"
              : "border-foreground/35 shadow-sm ring-1 ring-foreground/10")
        )}
      >
        {/* Speaker Metadata Row */}
        <div className="mb-2 flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
            <span
              aria-hidden="true"
              className={cn(
                "h-2 w-2 shrink-0 rounded-full",
                isSpeakerB
                  ? "bg-teal-600 dark:bg-teal-400"
                  : "bg-foreground/75"
              )}
            />
            <span className="shrink-0 text-[12.5px] font-semibold text-foreground">
              {speakerName}
            </span>
            <span className="hidden truncate text-[11.5px] text-muted-foreground sm:inline">
              · {speakerRoleTr}
            </span>
            <span className="min-w-0 truncate font-mono text-[11px] text-muted-foreground">
              · {voiceConfig.displayName}
            </span>
            {mode === "roleplay" && isUserTurnInRoleplay ? (
              <span className="shrink-0 whitespace-nowrap font-mono text-[11px] font-semibold text-teal-700 dark:text-teal-300">
                · Sıran
              </span>
            ) : null}
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            {turnScore !== null ? (
              <span className="font-mono text-[11.5px] font-semibold text-teal-700 tabular-nums dark:text-teal-300">
                %{turnScore}
              </span>
            ) : null}
            <button
              type="button"
              data-testid={`dialogue-turn-play-${turnIndex}`}
              onClick={() => onPlayTurn(turnIndex)}
              aria-label={`${speakerName} cümlesini dinle`}
              className={cn(
                "inline-flex h-8 w-8 items-center justify-center rounded-full border transition-colors touch-manipulation",
                isSpeakingThisTurn
                  ? "border-teal-600/50 bg-teal-600 text-white dark:border-teal-400/50 dark:bg-teal-400 dark:text-zinc-950"
                  : "border-border/80 bg-background/70 text-foreground/75 hover:bg-secondary hover:text-foreground"
              )}
            >
              {speechProgress.isLoading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : isSpeakingThisTurn ? (
                <Square className="h-3 w-3 fill-current" aria-hidden="true" />
              ) : (
                <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {/* English Line (Interactive word-lookup + live reading highlight OR spoiler-free hidden cue in Roleplay) */}
        {isBlurredEnglish ? (
          <div
            data-testid={`dialogue-turn-blurred-${turnIndex}`}
            className="space-y-2.5 rounded-xl border border-dashed border-border bg-background/55 px-3.5 py-3"
          >
            <p className="text-[14px] font-medium leading-relaxed text-foreground">
              {turn.tr}
            </p>
            {isHintRevealed && turn.keyExpression ? (
              <p
                data-testid={`dialogue-turn-hint-${turnIndex}`}
                className="font-mono text-[12px] text-teal-700 dark:text-teal-300"
              >
                Kalıp ipucu: {turn.keyExpression.en}
              </p>
            ) : null}
            <div className="flex flex-wrap items-center gap-3 pt-0.5">
              {turn.keyExpression && !isHintRevealed ? (
                <button
                  type="button"
                  data-testid={`dialogue-reveal-hint-${turnIndex}`}
                  onClick={onRevealHint}
                  className="inline-flex items-center gap-1 text-[12px] font-medium text-teal-700 underline-offset-4 hover:underline dark:text-teal-300"
                >
                  <Lightbulb className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Kalıp ipucu göster</span>
                </button>
              ) : null}
              <button
                type="button"
                data-testid={`dialogue-reveal-turn-${turnIndex}`}
                onClick={onRevealTurn}
                className="inline-flex items-center gap-1 text-[12px] font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
              >
                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                <span>İngilizce metni göster</span>
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="text-[16px] leading-[1.6] font-medium tracking-[-0.01em] text-foreground sm:text-[17px]">
              {showThoughtSlashes && turn.breathGroups.length > 1 ? (
                <span className="inline" data-testid={`dialogue-thought-groups-${turnIndex}`}>
                  {turn.breathGroups.map((grp, gIdx) => {
                    const startOffset = breathOffsets[gIdx] ?? 0;
                    const nextOffset =
                      breathOffsets[gIdx + 1] ?? Number.POSITIVE_INFINITY;
                    const rawIdx = isSpeakingThisTurn
                      ? speechProgress.activeWordIndex
                      : null;
                    const localActiveIdx =
                      rawIdx !== null && rawIdx >= startOffset && rawIdx < nextOffset
                        ? rawIdx - startOffset
                        : null;
                    return (
                      <span key={`${turn.id}-g-${gIdx}`}>
                        <InteractiveSentence
                          sentence={grp}
                          turkishSentence={turn.tr}
                          accent="en-US"
                          rate={playbackRate < 0.9 ? 0.75 : 1}
                          scopeKey={`${turn.id}-g-${gIdx}`}
                          readingMode="color-sync"
                          activeWordIndex={localActiveIdx}
                          readingSpeedMode={playbackRate < 0.9 ? "slow" : "normal"}
                        />
                        {gIdx < turn.breathGroups.length - 1 ? (
                          <span
                            aria-hidden="true"
                            className="mx-1.5 font-mono text-[13px] text-teal-600/70 dark:text-teal-400/70"
                          >
                            /
                          </span>
                        ) : null}
                      </span>
                    );
                  })}
                </span>
              ) : (
                <InteractiveSentence
                  sentence={turn.en}
                  turkishSentence={turn.tr}
                  accent="en-US"
                  rate={playbackRate < 0.9 ? 0.75 : 1}
                  scopeKey={turn.id}
                  readingMode="color-sync"
                  activeWordIndex={
                    isSpeakingThisTurn ? speechProgress.activeWordIndex : null
                  }
                  readingSpeedMode={playbackRate < 0.9 ? "slow" : "normal"}
                />
              )}
            </div>

            {showTranslation ? (
              <p className="mt-1.5 text-[13.5px] leading-relaxed text-muted-foreground">
                {turn.tr}
              </p>
            ) : null}
          </>
        )}

        {/* Key Expression / Connected Speech Tip (hidden while English is blurred to prevent spoilers) */}
        {showConnectedStrip || showKeyExprStrip ? (
          <div className="mt-2.5 space-y-1.5 border-t border-border/55 pt-2.5">
            {showConnectedStrip && turn.connectedSpeechTip ? (
              <div className="text-[12px] leading-relaxed text-muted-foreground">
                <span className="font-mono font-semibold text-teal-700 dark:text-teal-300">
                  {turn.connectedSpeechTip.written} → {turn.connectedSpeechTip.spokenHint}
                </span>
                <span className="mx-1.5 opacity-50">·</span>
                <span>{turn.connectedSpeechTip.noteTr}</span>
              </div>
            ) : null}

            {showKeyExprStrip && turn.keyExpression ? (
              <div className="text-[12px] text-muted-foreground">
                <span className="font-medium text-foreground/85">
                  {turn.keyExpression.en}
                </span>
                <span className="mx-1.5 opacity-50">—</span>
                <span>{turn.keyExpression.tr}</span>
              </div>
            ) : null}
          </div>
        ) : null}

        {/* Shadowing Echo Progress Bar */}
        {isEchoingThisTurn ? (
          <div
            data-testid="dialogue-echo-banner"
            className="mt-3 space-y-1.5 rounded-xl bg-teal-500/10 px-3 py-2.5 dark:bg-teal-400/12"
          >
            <div className="flex items-center justify-between text-[12px] font-semibold text-teal-800 dark:text-teal-200">
              <span>Şimdi sen aynı ritimle yüksek sesle tekrarla</span>
              <span className="font-mono text-[11px] tabular-nums">
                ~{(echoDurationMs / 1000).toFixed(1)} sn
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-teal-900/15 dark:bg-teal-100/15">
              <div
                style={{
                  animationDuration: `${echoDurationMs}ms`,
                }}
                className="h-full w-full origin-left animate-[shrink-x_linear_forwards] rounded-full bg-teal-600 dark:bg-teal-400"
              />
            </div>
          </div>
        ) : null}

        {/* Inline Roleplay / Shadowing Mic & Recall Evaluator */}
        {showRecorder ? (
          <DialogueShadowRecorder
            targetSentence={turn.en}
            keyPhrase={turn.keyExpression?.en}
            voiceConfig={voiceConfig}
            onBeforeInteract={onBeforeRecorderInteract}
            onPlayModel={handlePlayModel}
            onScored={handleScored}
          />
        ) : null}
      </div>
    </div>
  );
});

export const DialogueStudioView = memo(function DialogueStudioView({
  settings,
  resolvedTheme,
  onToggleTheme,
  onBackToHome,
  onSwitchToWordQuiz,
  onSwitchToComprehension,
  onOpenSettings,
}: DialogueStudioViewProps) {
  const [viewMode, setViewMode] = useState<"catalog" | "stage">("catalog");
  const [levelFilter, setLevelFilter] = useState<DialogueLevelFilter>("ALL");
  const [activeScenarioId, setActiveScenarioId] = useState<string>(
    DIALOGUE_SCENARIOS[0].id
  );
  const [mode, setMode] = useState<DialogueMode>("listen");
  const [speed, setSpeed] = useState<DialoguePlaybackSpeed>("normal");
  const [userRole, setUserRole] = useState<DialogueSpeakerRole>(
    DIALOGUE_SCENARIOS[0].defaultUserRole
  );
  const [roleplayStarted, setRoleplayStarted] = useState(false);
  const [showTranslation, setShowTranslation] = useState(true);
  const [hideMyEnglishInRoleplay, setHideMyEnglishInRoleplay] = useState(false);
  const [showConnectedTips, setShowConnectedTips] = useState(true);
  const [revealedTurnIds, setRevealedTurnIds] = useState<Record<string, boolean>>({});
  const [revealedHintIds, setRevealedHintIds] = useState<Record<string, boolean>>({});
  const [turnScores, setTurnScores] = useState<Record<string, number>>({});
  const [useTwistBranch, setUseTwistBranch] = useState(false);

  const [progress, setProgress] = useState(() => loadDialogueProgress());
  const [voiceOverrides, setVoiceOverrides] = useState<DialogueVoiceOverrides>(
    () => loadDialogueVoiceOverrides()
  );
  const [storedPiperVoices, setStoredPiperVoices] = useState<string[]>([]);
  const [browserVoices, setBrowserVoices] = useState<BrowserVoiceInfo[]>(() =>
    listBrowserEnglishVoices("en-US")
  );

  const [playbackState, setPlaybackState] = useState<StudioPlaybackState>("idle");
  const [activeTurnIdx, setActiveTurnIdx] = useState<number>(0);
  const [speakingTurnIdx, setSpeakingTurnIdx] = useState<number | null>(null);
  const [echoTurnIdx, setEchoTurnIdx] = useState<number | null>(null);
  const [echoDurationMs, setEchoDurationMs] = useState<number>(3000);
  const [sessionComplete, setSessionComplete] = useState(false);

  const [optionsOpen, setOptionsOpen] = useState(false);
  const [voiceSheetOpen, setVoiceSheetOpen] = useState(false);

  const playRunRef = useRef(0);
  const pauseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mountedRef = useRef(true);
  const turnScoresRef = useRef<Record<string, number>>({});
  const turnRefs = useRef<Map<number, HTMLDivElement>>(new Map());

  const handleRegisterTurnRef = useCallback(
    (index: number, el: HTMLDivElement | null) => {
      if (el) {
        turnRefs.current.set(index, el);
      } else {
        turnRefs.current.delete(index);
      }
    },
    []
  );

  const scrollToTurn = useCallback((index: number) => {
    const el = turnRefs.current.get(index);
    if (el && typeof el.scrollIntoView === "function") {
      el.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }, []);

  const refreshStoredVoices = useCallback(() => {
    void listStoredLocalNeuralEnglishVoices()
      .then((list) => {
        if (mountedRef.current) setStoredPiperVoices(list);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    const unsubProgress = subscribeDialogueProgress(() => {
      setProgress(loadDialogueProgress());
    });
    const unsubVoices = subscribeSpeechVoices(() => {
      setBrowserVoices(listBrowserEnglishVoices("en-US"));
    });
    refreshStoredVoices();
    const unsubStorage = subscribeLocalNeuralStorage(refreshStoredVoices);
    return () => {
      mountedRef.current = false;
      unsubProgress();
      unsubVoices();
      unsubStorage();
      playRunRef.current += 1;
      if (pauseTimerRef.current !== null) {
        clearTimeout(pauseTimerRef.current);
        pauseTimerRef.current = null;
      }
      stopSpeech();
    };
  }, [refreshStoredVoices]);

  useEffect(() => {
    if (!optionsOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        setOptionsOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [optionsOpen]);

  const activeScenario: DialogueScenario = useMemo(
    () =>
      DIALOGUE_SCENARIOS.find((s) => s.id === activeScenarioId) ??
      DIALOGUE_SCENARIOS[0],
    [activeScenarioId]
  );

  const isTwistActive = Boolean(activeScenario.twist && useTwistBranch);
  const activeTurns = useMemo(
    () => resolveScenarioTurns(activeScenario, isTwistActive),
    [activeScenario, isTwistActive]
  );
  const activeCulturalNote = useMemo(
    () => resolveScenarioCulturalNote(activeScenario, isTwistActive),
    [activeScenario, isTwistActive]
  );

  const filteredScenarios = useMemo(
    () => filterDialogueScenarios(levelFilter),
    [levelFilter]
  );

  const levelSummaries = useMemo(
    () => computeDialogueLevelSummaries(progress, DIALOGUE_SCENARIOS),
    [progress]
  );

  const globalStats = useMemo(
    () => computeDialogueStats(progress, DIALOGUE_SCENARIOS),
    [progress]
  );

  const resolvedVoicePair = useMemo(
    () =>
      resolveDialogueVoicePair({
        speakers: activeScenario.speakers,
        preferredEngine: settings.ttsEngine,
        storedPiperVoices,
        browserVoices,
        overrides: voiceOverrides,
      }),
    [
      activeScenario.speakers,
      browserVoices,
      settings.ttsEngine,
      storedPiperVoices,
      voiceOverrides,
    ]
  );

  const playbackConfig = useMemo(
    () => getDialoguePlaybackMode(speed),
    [speed]
  );

  const stopAllPlayback = useCallback(() => {
    playRunRef.current += 1;
    if (pauseTimerRef.current !== null) {
      clearTimeout(pauseTimerRef.current);
      pauseTimerRef.current = null;
    }
    stopSpeech();
    setPlaybackState("idle");
    setSpeakingTurnIdx(null);
    setEchoTurnIdx(null);
  }, []);

  const handleChangeVoiceOverrides = useCallback(
    (next: DialogueVoiceOverrides) => {
      setVoiceOverrides(next);
      saveDialogueVoiceOverrides(next);
    },
    []
  );

  const handleOpenScenario = useCallback(
    (scenario: DialogueScenario) => {
      stopAllPlayback();
      triggerHaptic("tap", settings.haptics);
      turnRefs.current.clear();
      turnScoresRef.current = {};
      setActiveScenarioId(scenario.id);
      setUserRole(scenario.defaultUserRole);
      setUseTwistBranch(false);
      setRoleplayStarted(false);
      setActiveTurnIdx(0);
      setRevealedTurnIds({});
      setRevealedHintIds({});
      setTurnScores({});
      setSessionComplete(false);
      setViewMode("stage");
    },
    [settings.haptics, stopAllPlayback]
  );

  const handleToggleTwistBranch = useCallback(
    (nextTwist: boolean) => {
      if (nextTwist === useTwistBranch) return;
      stopAllPlayback();
      triggerHaptic("tap", settings.haptics);
      turnRefs.current.clear();
      setUseTwistBranch(nextTwist);
      setRoleplayStarted(false);
      setActiveTurnIdx(0);
      setRevealedTurnIds({});
      setRevealedHintIds({});
      setSessionComplete(false);
    },
    [settings.haptics, stopAllPlayback, useTwistBranch]
  );

  const handleBackToCatalog = useCallback(() => {
    stopAllPlayback();
    setViewMode("catalog");
  }, [stopAllPlayback]);

  const computeAverageTurnScore = useCallback(
    (scores: Record<string, number>): number | null => {
      const vals = Object.values(scores);
      if (vals.length === 0) return null;
      return Math.round(vals.reduce((a, b) => a + b, 0) / vals.length);
    },
    []
  );

  const finishScenario = useCallback(
    (finishedMode: DialogueMode) => {
      setPlaybackState("idle");
      setSpeakingTurnIdx(null);
      setEchoTurnIdx(null);
      setSessionComplete(true);
      recordDialogueCompletion(activeScenario.id, {
        mode: finishedMode,
        pronunciationScore: computeAverageTurnScore(turnScoresRef.current),
      });
    },
    [activeScenario.id, computeAverageTurnScore]
  );

  const speakSingleTurnPromise = useCallback(
    (
      turn: DialogueTurn,
      turnIdx: number,
      runId: number,
      options?: { updateCursor?: boolean }
    ): Promise<boolean> => {
      return new Promise((resolve) => {
        if (!mountedRef.current || runId !== playRunRef.current) {
          resolve(false);
          return;
        }
        const resolvedVoice: ResolvedSpeakerVoice = resolvedVoicePair[turn.speaker];
        if (options?.updateCursor !== false) {
          setActiveTurnIdx(turnIdx);
          scrollToTurn(turnIdx);
        }
        setSpeakingTurnIdx(turnIdx);
        setEchoTurnIdx(null);
        setPlaybackState("playing");

        // Bir sonraki cümleyi kendi konuşmacısının Piper sesiyle 0 ms geçiş için önden ısıt
        const nextTurn = activeTurns[turnIdx + 1];
        if (nextTurn) {
          const nextVoice = resolvedVoicePair[nextTurn.speaker];
          if (nextVoice.engine === "local-neural") {
            prefetchSpeech(
              nextTurn.en,
              "en-US",
              undefined,
              playbackConfig.rate,
              playbackConfig.delivery,
              nextTurn.breathGroups,
              nextVoice.voiceId
            );
          }
        }

        let settled = false;
        const done = (ok: boolean) => {
          if (settled) return;
          settled = true;
          resolve(ok && mountedRef.current && runId === playRunRef.current);
        };

        const started = speakText(turn.en, {
          accent: "en-US",
          rate: playbackConfig.rate,
          delivery: playbackConfig.delivery,
          breathGroups: turn.breathGroups,
          engine: resolvedVoice.engine,
          voice: resolvedVoice.voiceId,
          pitch: resolvedVoice.pitch,
          trackingId: `dialogue-turn-${turn.id}`,
          onEnd: () => done(true),
          onCancel: () => done(false),
          onError: () => {
            if (mountedRef.current && runId === playRunRef.current) {
              setPlaybackState("idle");
              setSpeakingTurnIdx(null);
              toast.error(
                "Ses oynatılamadı. Cihaz sesini veya konuşmacı ses ayarını kontrol et."
              );
            }
            done(false);
          },
        });

        if (!started) {
          if (mountedRef.current && runId === playRunRef.current) {
            setPlaybackState("idle");
            setSpeakingTurnIdx(null);
            toast.error("Bu tarayıcıda ses sentezi başlatılamadı.");
          }
          done(false);
        }
      });
    },
    [activeTurns, playbackConfig, resolvedVoicePair, scrollToTurn]
  );

  const waitDelay = useCallback((ms: number, runId: number): Promise<boolean> => {
    return new Promise((resolve) => {
      if (!mountedRef.current || runId !== playRunRef.current) {
        resolve(false);
        return;
      }
      pauseTimerRef.current = setTimeout(() => {
        pauseTimerRef.current = null;
        resolve(mountedRef.current && runId === playRunRef.current);
      }, ms);
    });
  }, []);

  const handlePlaySingleTurn = useCallback(
    (turnIndex: number) => {
      unlockAudioPlayback();
      if (speakingTurnIdx === turnIndex && playbackState === "playing") {
        stopAllPlayback();
        return;
      }
      stopAllPlayback();
      const turn = activeTurns[turnIndex];
      if (!turn) return;
      const runId = playRunRef.current;
      // Rol Yap modunda başka bir balonu tekrar dinlerken kullanıcının aktif sırasını bozma
      const shouldUpdateCursor = mode !== "roleplay";
      void speakSingleTurnPromise(turn, turnIndex, runId, {
        updateCursor: shouldUpdateCursor,
      }).then((ok) => {
        if (ok && mountedRef.current && runId === playRunRef.current) {
          setPlaybackState("idle");
          setSpeakingTurnIdx(null);
        }
      });
    },
    [
      activeTurns,
      mode,
      playbackState,
      speakSingleTurnPromise,
      speakingTurnIdx,
      stopAllPlayback,
    ]
  );

  // Dinle (Tam Diyalog Çift Ses) veya Gölgeleme (Dinle → Yankı Penceresi) Oynatıcı
  const startSequentialMode = useCallback(
    (targetMode: "listen" | "shadowing", fromIndex = 0) => {
      unlockAudioPlayback();
      stopAllPlayback();
      setSessionComplete(false);
      const runId = playRunRef.current;

      void (async () => {
        for (let i = fromIndex; i < activeTurns.length; i += 1) {
          const turn = activeTurns[i];
          const spokeOk = await speakSingleTurnPromise(turn, i, runId);
          if (!spokeOk) return;

          if (targetMode === "shadowing") {
            const echoMs = computeShadowingPauseMs(turn.en, playbackConfig.rate);
            setSpeakingTurnIdx(null);
            setEchoTurnIdx(i);
            setEchoDurationMs(echoMs);
            setPlaybackState("echo");
            const echoDone = await waitDelay(echoMs, runId);
            if (!echoDone) return;
          } else if (i < activeTurns.length - 1) {
            setSpeakingTurnIdx(null);
            const pausedOk = await waitDelay(playbackConfig.turnPauseMs, runId);
            if (!pausedOk) return;
          }
        }

        if (mountedRef.current && runId === playRunRef.current) {
          finishScenario(targetMode);
        }
      })();
    },
    [
      activeTurns,
      finishScenario,
      playbackConfig.rate,
      playbackConfig.turnPauseMs,
      speakSingleTurnPromise,
      stopAllPlayback,
      waitDelay,
    ]
  );

  // Rol Yap (Partner konuşur → Kullanıcı sırasında bekler)
  const runRoleplayFrom = useCallback(
    (startIdx: number) => {
      unlockAudioPlayback();
      stopAllPlayback();
      setSessionComplete(false);
      setRoleplayStarted(true);
      const runId = playRunRef.current;

      void (async () => {
        for (let i = startIdx; i < activeTurns.length; i += 1) {
          const turn = activeTurns[i];
          setActiveTurnIdx(i);
          scrollToTurn(i);
          if (turn.speaker === userRole) {
            // Kullanıcı sırası: bekle (mikrofonla konuşabilir, modeli dinleyebilir veya geçebilir)
            setPlaybackState("idle");
            setSpeakingTurnIdx(null);
            return;
          }
          const ok = await speakSingleTurnPromise(turn, i, runId);
          if (!ok) return;
          if (i < activeTurns.length - 1) {
            setSpeakingTurnIdx(null);
            const cont = await waitDelay(420, runId);
            if (!cont) return;
          }
        }
        if (mountedRef.current && runId === playRunRef.current) {
          finishScenario("roleplay");
        }
      })();
    },
    [
      activeTurns,
      finishScenario,
      scrollToTurn,
      speakSingleTurnPromise,
      stopAllPlayback,
      userRole,
      waitDelay,
    ]
  );

  const handleAdvanceRoleplay = useCallback(() => {
    const nextIdx = activeTurnIdx + 1;
    if (nextIdx >= activeTurns.length) {
      finishScenario("roleplay");
      return;
    }
    runRoleplayFrom(nextIdx);
  }, [
    activeTurns.length,
    activeTurnIdx,
    finishScenario,
    runRoleplayFrom,
  ]);

  const handleChangeMode = useCallback(
    (nextMode: DialogueMode) => {
      if (nextMode === mode) return;
      stopAllPlayback();
      setMode(nextMode);
      setRoleplayStarted(false);
      setActiveTurnIdx(0);
      setSessionComplete(false);
    },
    [mode, stopAllPlayback]
  );

  const handleSwapRole = useCallback(() => {
    stopAllPlayback();
    turnScoresRef.current = {};
    setUserRole((r) => (r === "B" ? "A" : "B"));
    setRoleplayStarted(false);
    setActiveTurnIdx(0);
    setRevealedTurnIds({});
    setRevealedHintIds({});
    setTurnScores({});
    setSessionComplete(false);
  }, [stopAllPlayback]);

  const handleRestartFromBeginning = useCallback(() => {
    stopAllPlayback();
    setSessionComplete(false);
    setActiveTurnIdx(0);
    if (mode === "listen") {
      startSequentialMode("listen", 0);
    } else if (mode === "shadowing") {
      startSequentialMode("shadowing", 0);
    } else {
      runRoleplayFrom(0);
    }
  }, [mode, runRoleplayFrom, startSequentialMode, stopAllPlayback]);

  const handleCycleSpeed = useCallback(() => {
    triggerHaptic("tap", settings.haptics);
    setSpeed((prev) => getNextDialoguePlaybackSpeed(prev));
  }, [settings.haptics]);

  const handleTurnScored = useCallback((turnId: string, score: number) => {
    setTurnScores((prev) => {
      const next = {
        ...prev,
        [turnId]:
          prev[turnId] !== undefined ? Math.max(prev[turnId], score) : score,
      };
      turnScoresRef.current = next;
      return next;
    });
  }, []);

  const currentTurn = activeTurns[activeTurnIdx];
  const isWaitingForUserInRoleplay =
    mode === "roleplay" &&
    roleplayStarted &&
    playbackState === "idle" &&
    !sessionComplete &&
    currentTurn?.speaker === userRole;

  const isLastTurn = activeTurnIdx >= activeTurns.length - 1;
  const showRestartButton =
    playbackState === "idle" &&
    !sessionComplete &&
    (activeTurnIdx > 0 || (mode === "roleplay" && roleplayStarted));

  const handlePrimaryAction = useCallback(() => {
    if (playbackState !== "idle") {
      stopAllPlayback();
      return;
    }
    if (mode === "listen") {
      startSequentialMode("listen", sessionComplete ? 0 : activeTurnIdx);
    } else if (mode === "shadowing") {
      startSequentialMode("shadowing", sessionComplete ? 0 : activeTurnIdx);
    } else if (isWaitingForUserInRoleplay) {
      handleAdvanceRoleplay();
    } else {
      runRoleplayFrom(sessionComplete || !roleplayStarted ? 0 : activeTurnIdx);
    }
  }, [
    activeTurnIdx,
    handleAdvanceRoleplay,
    isWaitingForUserInRoleplay,
    mode,
    playbackState,
    roleplayStarted,
    runRoleplayFrom,
    sessionComplete,
    startSequentialMode,
    stopAllPlayback,
  ]);

  const nextScenario = useMemo(() => {
    const idx = DIALOGUE_SCENARIOS.findIndex((s) => s.id === activeScenario.id);
    if (idx < 0 || idx >= DIALOGUE_SCENARIOS.length - 1) return null;
    return DIALOGUE_SCENARIOS[idx + 1];
  }, [activeScenario.id]);

  const modeIdx = mode === "listen" ? 0 : mode === "roleplay" ? 1 : 2;

  // =========================================================================
  // VIEW 1: A1–C2 Senaryo & Seviye Merkezi
  // =========================================================================
  if (viewMode === "catalog") {
    return (
      <div data-testid="dialogue-catalog-view" className="space-y-5">
        {/* Clean Focused Top Bar */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2.5">
            {onBackToHome ? (
              <button
                type="button"
                data-testid="dialogue-back-home-btn"
                onClick={() => {
                  stopAllPlayback();
                  onBackToHome();
                }}
                aria-label="Anasayfaya dön"
                className="glass-control inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-foreground/80 transition-[transform,color] hover:text-foreground active:scale-[0.92]"
              >
                <ArrowLeft className="h-[18px] w-[18px]" aria-hidden="true" />
              </button>
            ) : null}
            <div className="min-w-0">
              <h2 className="truncate text-[19px] font-semibold tracking-[-0.02em] text-foreground">
                Diyalog & Rol Yapma
              </h2>
              <p className="truncate font-mono text-[11.5px] text-muted-foreground tabular-nums">
                {globalStats.completedCount > 0
                  ? `${globalStats.completedCount}/${globalStats.totalScenarios} tamamlandı · Gerçek ABD diyaloğu`
                  : `${globalStats.totalScenarios} gerçek ABD diyaloğu · A1–C2 · Çift ses`}
              </p>
            </div>
          </div>

          <button
            type="button"
            data-testid="dialogue-catalog-menu-btn"
            onClick={() => setOptionsOpen(true)}
            aria-label="Seçenekler"
            className="glass-control inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-foreground/80 transition-[transform,color] hover:text-foreground active:scale-[0.92]"
          >
            <MoreHorizontal className="h-[18px] w-[18px]" aria-hidden="true" />
          </button>
        </div>

        {/* A1–C2 Level Selector Grid */}
        <section aria-label="Seviye seçimi" className="space-y-2.5">
          <div className="flex items-baseline justify-between gap-2 px-1">
            <h3 className="text-[13px] font-medium text-muted-foreground">
              Seviye seç
            </h3>
            <div className="flex items-center gap-3">
              <button
                type="button"
                data-testid="dialogue-filter-TWIST"
                onClick={() =>
                  setLevelFilter((prev) => (prev === "TWIST" ? "ALL" : "TWIST"))
                }
                className={cn(
                  "inline-flex items-center gap-1 font-mono text-[11.5px] transition-colors",
                  levelFilter === "TWIST"
                    ? "font-semibold text-amber-700 dark:text-amber-300"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <GitBranch className="h-3 w-3" aria-hidden="true" />
                <span>Sürpriz / B Planı ({DIALOGUE_TWIST_COUNT})</span>
              </button>
              <button
                type="button"
                data-testid="dialogue-filter-ALL"
                onClick={() => setLevelFilter("ALL")}
                className={cn(
                  "font-mono text-[11.5px] transition-colors",
                  levelFilter === "ALL"
                    ? "font-semibold text-teal-700 dark:text-teal-300"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                Tümü ({DIALOGUE_SCENARIOS.length})
              </button>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 sm:grid-cols-6 sm:gap-2.5">
            {levelSummaries.map((item) => {
              const active = levelFilter === item.level;
              const ratio = item.total > 0 ? item.completed / item.total : 0;
              return (
                <button
                  key={item.level}
                  type="button"
                  data-testid={`dialogue-filter-${item.level}`}
                  onClick={() =>
                    setLevelFilter((prev) =>
                      prev === item.level ? "ALL" : item.level
                    )
                  }
                  className={cn(
                    "glass-card flex min-h-[72px] flex-col justify-between rounded-2xl p-3 text-left transition-[transform,border-color,background-color] duration-150 active:scale-[0.97] touch-manipulation",
                    active &&
                      "border-teal-600/55 ring-1 ring-teal-600/20 dark:border-teal-400/55 dark:ring-teal-400/25"
                  )}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span
                      className={cn(
                        "font-mono text-[13px] font-semibold",
                        active
                          ? "text-teal-700 dark:text-teal-300"
                          : "text-foreground"
                      )}
                    >
                      {item.level}
                    </span>
                    <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
                      {item.completed}/{item.total}
                    </span>
                  </div>
                  <div className="space-y-1.5">
                    <div className="truncate text-[11.5px] text-muted-foreground">
                      {DIALOGUE_LEVEL_META[item.level].labelTr}
                    </div>
                    <div className="h-[2.5px] w-full overflow-hidden rounded-full bg-foreground/[0.08]">
                      {ratio > 0 ? (
                        <div
                          style={{ transform: `scaleX(${Math.max(0.08, ratio)})` }}
                          className="h-full w-full origin-left rounded-full bg-teal-600 dark:bg-teal-400"
                        />
                      ) : null}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Scenario Cards Grid */}
        <section aria-label="Diyalog senaryoları" className="space-y-2.5">
          <div className="flex items-baseline justify-between px-1">
            <h3 className="text-[13px] font-medium text-muted-foreground">
              {levelFilter === "ALL"
                ? "Tüm senaryolar"
                : levelFilter === "TWIST"
                  ? "Sürpriz / B Planı dallanmalı senaryolar"
                  : `${levelFilter} · ${DIALOGUE_LEVEL_META[levelFilter].subtitleTr}`}
            </h3>
            <span className="font-mono text-[11.5px] text-muted-foreground tabular-nums">
              {filteredScenarios.length} senaryo
            </span>
          </div>

          <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2 lg:gap-3">
            {filteredScenarios.map((scenario) => {
              const rec = progress.records[scenario.id];
              const done = isDialogueScenarioCompleted(rec);
              return (
                <button
                  key={scenario.id}
                  type="button"
                  data-testid={`dialogue-card-${scenario.id}`}
                  onClick={() => handleOpenScenario(scenario)}
                  className="glass-card group flex min-h-[104px] flex-col justify-between rounded-2xl p-4 text-left transition-[transform,border-color,background-color] duration-150 hover:border-foreground/22 active:scale-[0.985] focus-visible:outline-2 focus-visible:outline-ring touch-manipulation"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5 font-mono text-[11px] text-muted-foreground">
                        <span className="font-semibold text-foreground/85">
                          {scenario.level}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{DIALOGUE_CATEGORY_LABELS[scenario.category]}</span>
                        <span aria-hidden="true">·</span>
                        <span>~{scenario.durationSec} sn</span>
                        {scenario.twist ? (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-semibold text-amber-700 dark:text-amber-300">
                              B Planı
                            </span>
                          </>
                        ) : null}
                      </div>
                      <div className="text-[15.5px] font-semibold tracking-[-0.015em] text-foreground">
                        {scenario.titleTr}
                      </div>
                      <p className="line-clamp-1 text-[12.5px] text-muted-foreground">
                        {scenario.settingTr}
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5 pt-0.5">
                      {done ? (
                        <span
                          aria-label="Tamamlandı"
                          className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-teal-500/15 text-teal-700 dark:bg-teal-400/15 dark:text-teal-300"
                        >
                          <Check className="h-3.5 w-3.5" />
                        </span>
                      ) : null}
                      <ChevronRight
                        className="h-4 w-4 text-muted-foreground/50 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-foreground"
                        aria-hidden="true"
                      />
                    </div>
                  </div>

                  <div className="mt-3 flex items-center justify-between gap-2 border-t border-border/55 pt-2.5 text-[12px] text-muted-foreground">
                    <span className="truncate">
                      {scenario.speakers.A.name} ({scenario.speakers.A.roleTr}) ↔{" "}
                      {scenario.speakers.B.name} ({scenario.speakers.B.roleTr})
                    </span>
                    {rec?.bestPronunciationScore !== null &&
                    rec?.bestPronunciationScore !== undefined ? (
                      <span className="shrink-0 font-mono text-[11.5px] font-semibold text-teal-700 tabular-nums dark:text-teal-300">
                        %{rec.bestPronunciationScore}
                      </span>
                    ) : (
                      <span className="shrink-0 font-mono text-[11px] tabular-nums">
                        {scenario.turns.length} tur
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Options Drawer for Catalog */}
        {optionsOpen && typeof document !== "undefined"
          ? createPortal(
              <div
                data-testid="dialogue-options-drawer"
                role="dialog"
                aria-modal="true"
                aria-label="Diyalog seçenekleri"
                className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center sm:p-4 md:backdrop-blur-xs"
                onClick={(e) => {
                  if (e.target === e.currentTarget) setOptionsOpen(false);
                }}
              >
                <div className="w-full max-w-[420px] overflow-hidden rounded-t-3xl border border-border bg-card shadow-2xl sm:rounded-3xl">
                  <div className="flex items-center justify-between border-b border-border/80 px-5 py-4">
                    <h3 className="text-[15px] font-semibold text-foreground">
                      Diyalog Seçenekleri
                    </h3>
                    <button
                      type="button"
                      onClick={() => setOptionsOpen(false)}
                      aria-label="Kapat"
                      className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-secondary text-foreground/80"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="divide-y divide-border/70 p-2">
                    <button
                      type="button"
                      onClick={() => {
                        setOptionsOpen(false);
                        setVoiceSheetOpen(true);
                      }}
                      className="flex min-h-[50px] w-full items-center justify-between rounded-xl px-3.5 text-left text-[14px] font-medium text-foreground hover:bg-secondary/70"
                    >
                      <span className="flex items-center gap-2.5">
                        <Volume2 className="h-4 w-4 text-teal-600 dark:text-teal-400" />
                        <span>Konuşmacı Seslerini Ayarla (A / B)</span>
                      </span>
                      <ChevronRight className="h-4 w-4 text-muted-foreground" />
                    </button>
                    {onSwitchToComprehension ? (
                      <button
                        type="button"
                        onClick={() => {
                          setOptionsOpen(false);
                          onSwitchToComprehension();
                        }}
                        className="flex min-h-[50px] w-full items-center justify-between rounded-xl px-3.5 text-left text-[14px] font-medium text-foreground hover:bg-secondary/70"
                      >
                        <span className="flex items-center gap-2.5">
                          <Headphones className="h-4 w-4 text-muted-foreground" />
                          <span>Dinle ve Anla bölümüne geç</span>
                        </span>
                        <ChevronRight className="h-4 w-4 text-muted-foreground" />
                      </button>
                    ) : null}
                    {onSwitchToWordQuiz ? (
                      <button
                        type="button"
                        onClick={() => {
                          setOptionsOpen(false);
                          onSwitchToWordQuiz();
                        }}
                        className="flex min-h-[50px] w-full items-center justify-between rounded-xl px-3.5 text-left text-[14px] font-medium text-foreground hover:bg-secondary/70"
                      >
                        <span className="flex items-center gap-2.5">
                          <MessagesSquare className="h-4 w-4 text-muted-foreground" />
                          <span>Kelime Tanıma testine geç</span>
                        </span>
                        <ChevronRight className="h-4 w-4 text-muted-foreground" />
                      </button>
                    ) : null}
                    {onToggleTheme ? (
                      <button
                        type="button"
                        onClick={() => {
                          onToggleTheme();
                          setOptionsOpen(false);
                        }}
                        className="flex min-h-[50px] w-full items-center justify-between rounded-xl px-3.5 text-left text-[14px] font-medium text-foreground hover:bg-secondary/70"
                      >
                        <span className="flex items-center gap-2.5">
                          {resolvedTheme === "dark" ? (
                            <Sun className="h-4 w-4 text-muted-foreground" />
                          ) : (
                            <Moon className="h-4 w-4 text-muted-foreground" />
                          )}
                          <span>
                            {resolvedTheme === "dark" ? "Açık temaya geç" : "Koyu temaya geç"}
                          </span>
                        </span>
                      </button>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => {
                        setOptionsOpen(false);
                        onOpenSettings();
                      }}
                      className="flex min-h-[50px] w-full items-center justify-between rounded-xl px-3.5 text-left text-[14px] font-medium text-foreground hover:bg-secondary/70"
                    >
                      <span className="flex items-center gap-2.5">
                        <SlidersHorizontal className="h-4 w-4 text-muted-foreground" />
                        <span>Tüm Ayarlar</span>
                      </span>
                      <ChevronRight className="h-4 w-4 text-muted-foreground" />
                    </button>
                  </div>
                </div>
              </div>,
              document.body
            )
          : null}

        <DialogueVoiceSheet
          open={voiceSheetOpen}
          onClose={() => setVoiceSheetOpen(false)}
          speakers={activeScenario.speakers}
          resolvedPair={resolvedVoicePair}
          overrides={voiceOverrides}
          preferredEngine={settings.ttsEngine}
          storedPiperVoices={storedPiperVoices}
          browserVoices={browserVoices}
          onChangeOverrides={handleChangeVoiceOverrides}
          onStoredVoicesChanged={refreshStoredVoices}
        />
      </div>
    );
  }

  // =========================================================================
  // VIEW 2: Aktif Çift Sesli Diyalog & Rol Yapma Sahnesi
  // =========================================================================
  return (
    <div data-testid="dialogue-stage-view" className="space-y-4 pb-24">
      {/* Focused Single-Row Top Bar */}
      <div className="flex items-center justify-between gap-2.5">
        <div className="flex min-w-0 items-center gap-2.5">
          <button
            type="button"
            data-testid="dialogue-back-catalog-btn"
            onClick={handleBackToCatalog}
            aria-label="Senaryo listesine dön"
            className="glass-control inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-foreground/80 transition-[transform,color] hover:text-foreground active:scale-[0.92]"
          >
            <ArrowLeft className="h-[18px] w-[18px]" aria-hidden="true" />
          </button>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 font-mono text-[11px] text-muted-foreground">
              <span className="font-semibold text-teal-700 dark:text-teal-300">
                {activeScenario.level}
              </span>
              <span aria-hidden="true">·</span>
              <span className="truncate">{activeScenario.settingTr}</span>
            </div>
            <h2 className="truncate text-[17.5px] font-semibold tracking-[-0.02em] text-foreground">
              {activeScenario.titleTr}
            </h2>
          </div>
        </div>

        <button
          type="button"
          data-testid="dialogue-stage-menu-btn"
          onClick={() => setOptionsOpen(true)}
          aria-label="Seçenekler"
          className="glass-control inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-foreground/80 transition-[transform,color] hover:text-foreground active:scale-[0.92]"
        >
          <MoreHorizontal className="h-[18px] w-[18px]" aria-hidden="true" />
        </button>
      </div>

      {/* Mode Switcher (Dinle | Rol Yap | Gölgeleme) */}
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <div
          role="tablist"
          aria-label="Diyalog çalışma modu"
          className="relative isolate grid w-full grid-cols-3 rounded-2xl border border-border/80 bg-background/60 p-1 sm:w-auto sm:min-w-[330px]"
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-1 right-1 left-1 z-0"
          >
            <span
              style={{ transform: `translate3d(${modeIdx * 100}%, 0, 0)` }}
              className="block h-full w-1/3 rounded-xl bg-card shadow-xs ring-1 ring-border/75 transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]"
            />
          </span>
          {(
            [
              { id: "listen" as const, label: "Dinle" },
              { id: "roleplay" as const, label: "Rol Yap" },
              { id: "shadowing" as const, label: "Gölgeleme" },
            ] as const
          ).map((tab) => {
            const active = mode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                data-testid={`dialogue-mode-${tab.id}`}
                onClick={() => handleChangeMode(tab.id)}
                className={cn(
                  "relative z-10 min-h-[38px] rounded-xl px-3 text-[13px] font-medium whitespace-nowrap transition-colors touch-manipulation",
                  active
                    ? "font-semibold text-foreground"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Compact Dual-Voice Strip (tap to configure Speaker A / B voices) */}
        <button
          type="button"
          data-testid="dialogue-open-voices-btn"
          onClick={() => setVoiceSheetOpen(true)}
          className="glass-card inline-flex min-h-[40px] items-center justify-between gap-2.5 rounded-2xl px-3.5 py-2 text-left text-[12px] transition-colors hover:border-foreground/25 touch-manipulation"
        >
          <span className="flex min-w-0 items-center gap-2 truncate">
            <span className="inline-flex items-center gap-1.5 truncate text-foreground">
              <span className="h-2 w-2 shrink-0 rounded-full bg-foreground/75" />
              <span className="font-medium">{activeScenario.speakers.A.name}</span>
              <span className="font-mono text-[11px] text-muted-foreground">
                ({resolvedVoicePair.A.displayName})
              </span>
            </span>
            <span className="text-muted-foreground/50">↔</span>
            <span className="inline-flex items-center gap-1.5 truncate text-foreground">
              <span className="h-2 w-2 shrink-0 rounded-full bg-teal-600 dark:bg-teal-400" />
              <span className="font-medium">{activeScenario.speakers.B.name}</span>
              <span className="font-mono text-[11px] text-teal-700 dark:text-teal-300">
                ({resolvedVoicePair.B.displayName})
              </span>
            </span>
          </span>
          <Volume2
            className="h-3.5 w-3.5 shrink-0 text-muted-foreground"
            aria-hidden="true"
          />
        </button>
      </div>

      {/* Roleplay Quick Control Strip */}
      {mode === "roleplay" ? (
        <div
          data-testid="dialogue-roleplay-bar"
          className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border/80 bg-card/70 px-3.5 py-2.5 text-[12.5px]"
        >
          <div className="flex items-center gap-2">
            <span className="text-muted-foreground">Rolün:</span>
            <strong className="font-semibold text-foreground">
              {activeScenario.speakers[userRole].name} (
              {activeScenario.speakers[userRole].roleTr})
            </strong>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              data-testid="dialogue-swap-role-btn"
              onClick={handleSwapRole}
              className="inline-flex min-h-[34px] items-center gap-1.5 rounded-xl border border-border bg-background/80 px-2.5 text-[12px] font-medium text-foreground transition-colors hover:bg-secondary"
            >
              <ArrowLeftRight className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Rol Değiştir</span>
            </button>
            <button
              type="button"
              data-testid="dialogue-toggle-blur-btn"
              onClick={() => setHideMyEnglishInRoleplay((v) => !v)}
              className={cn(
                "inline-flex min-h-[34px] items-center gap-1.5 rounded-xl border px-2.5 text-[12px] font-medium transition-colors",
                hideMyEnglishInRoleplay
                  ? "border-teal-600/45 bg-teal-500/10 text-teal-800 dark:border-teal-400/45 dark:text-teal-200"
                  : "border-border bg-background/80 text-muted-foreground hover:text-foreground"
              )}
            >
              {hideMyEnglishInRoleplay ? (
                <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>{hideMyEnglishInRoleplay ? "Metnim Gizli" : "Metnimi Gizle"}</span>
            </button>
          </div>
        </div>
      ) : null}

      {/* Surprise / Plan B Branch Switcher (when scenario has a real-life twist) */}
      {activeScenario.twist ? (
        <div
          data-testid="dialogue-twist-switcher"
          className="flex flex-col gap-2 rounded-2xl border border-border/80 bg-card/75 p-3 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="min-w-0 space-y-0.5">
            <div className="flex items-center gap-1.5 text-[12px] font-semibold text-foreground">
              <GitBranch
                className={cn(
                  "h-3.5 w-3.5 shrink-0",
                  isTwistActive
                    ? "text-amber-600 dark:text-amber-400"
                    : "text-muted-foreground"
                )}
                aria-hidden="true"
              />
              <span>
                {isTwistActive
                  ? `B Planı: ${activeScenario.twist.labelTr}`
                  : "Akış Varyasyonu"}
              </span>
            </div>
            <p className="text-[12px] leading-snug text-muted-foreground">
              {isTwistActive
                ? activeScenario.twist.summaryTr
                : `Plan dışı sürpriz dene: ${activeScenario.twist.labelTr}`}
            </p>
          </div>
          <div className="grid shrink-0 grid-cols-2 rounded-xl border border-border/80 bg-background/70 p-0.5">
            <button
              type="button"
              data-testid="dialogue-branch-standard"
              onClick={() => handleToggleTwistBranch(false)}
              className={cn(
                "min-h-[34px] rounded-[10px] px-3 text-[12px] font-medium whitespace-nowrap transition-colors touch-manipulation",
                !isTwistActive
                  ? "bg-card font-semibold text-foreground shadow-xs ring-1 ring-border/75"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              Standart Akış
            </button>
            <button
              type="button"
              data-testid="dialogue-branch-twist"
              onClick={() => handleToggleTwistBranch(true)}
              className={cn(
                "min-h-[34px] rounded-[10px] px-3 text-[12px] font-medium whitespace-nowrap transition-colors touch-manipulation",
                isTwistActive
                  ? "bg-amber-500/15 font-semibold text-amber-900 ring-1 ring-amber-600/35 dark:text-amber-200 dark:ring-amber-400/35"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              Sürpriz / B Planı
            </button>
          </div>
        </div>
      ) : null}

      {/* Two-Speaker Conversation Transcript */}
      <div className="space-y-3">
        {activeTurns.map((turn, idx) => {
          const sp = activeScenario.speakers[turn.speaker];
          const resVoice = resolvedVoicePair[turn.speaker];
          const isUserTurn = mode === "roleplay" && turn.speaker === userRole;
          const isBlurred =
            isUserTurn && hideMyEnglishInRoleplay && !revealedTurnIds[turn.id];
          const showDivergenceBanner =
            isTwistActive &&
            activeScenario.twist &&
            idx === activeScenario.twist.triggerTurnIndex;
          return (
            <div key={turn.id} className="space-y-3">
              {showDivergenceBanner && activeScenario.twist ? (
                <div
                  data-testid="dialogue-twist-banner"
                  className="flex items-start gap-2.5 rounded-2xl border border-amber-600/35 bg-amber-500/[0.08] px-3.5 py-2.5 text-[12.5px] text-amber-950 dark:border-amber-400/35 dark:bg-amber-400/[0.09] dark:text-amber-100"
                >
                  <GitBranch
                    className="mt-0.5 h-4 w-4 shrink-0 text-amber-700 dark:text-amber-300"
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <span className="font-semibold">
                      Sürpriz Kırılma: {activeScenario.twist.labelTr}
                    </span>
                    <span className="mx-1.5 opacity-55">·</span>
                    <span className="text-amber-900/85 dark:text-amber-100/85">
                      {activeScenario.twist.summaryTr}
                    </span>
                  </div>
                </div>
              ) : null}
              <DialogueTurnBubble
                turn={turn}
                turnIndex={idx}
                speakerName={sp.name}
                speakerRoleTr={sp.roleTr}
                voiceConfig={resVoice}
                mode={mode}
                roleplayStarted={roleplayStarted}
                isUserTurnInRoleplay={isUserTurn}
                isCurrentTurn={
                  activeTurnIdx === idx &&
                  (mode !== "roleplay" || roleplayStarted)
                }
                isSpeakingThisTurn={speakingTurnIdx === idx}
                isEchoingThisTurn={echoTurnIdx === idx}
                echoDurationMs={echoDurationMs}
                isBlurredEnglish={isBlurred}
                isHintRevealed={Boolean(revealedHintIds[turn.id])}
                showTranslation={showTranslation}
                showConnectedTips={showConnectedTips}
                showThoughtSlashes={speed === "articulated"}
                playbackRate={playbackConfig.rate}
                onRegisterRef={handleRegisterTurnRef}
                onPlayTurn={handlePlaySingleTurn}
                onBeforeRecorderInteract={stopAllPlayback}
                onRevealTurn={() =>
                  setRevealedTurnIds((prev) => ({ ...prev, [turn.id]: true }))
                }
                onRevealHint={() =>
                  setRevealedHintIds((prev) => ({ ...prev, [turn.id]: true }))
                }
                onTurnScored={handleTurnScored}
                turnScore={turnScores[turn.id] ?? null}
              />
            </div>
          );
        })}
      </div>

      {/* Cultural / American Pragmatics Note */}
      <div className="rounded-2xl border border-border/80 bg-card/75 p-4">
        <div className="text-[12px] font-semibold text-foreground">
          {isTwistActive
            ? "B Planı & Amerikan Konuşma Kültürü Notu"
            : "Amerikan Konuşma Kültürü Notu"}
        </div>
        <p className="mt-1 text-[13px] leading-relaxed text-muted-foreground">
          {activeCulturalNote}
        </p>
      </div>

      {/* Session Completion Banner */}
      {sessionComplete ? (
        <div
          data-testid="dialogue-complete-card"
          className="flex flex-col gap-3 rounded-2xl border border-teal-600/35 bg-teal-500/[0.07] p-4 sm:flex-row sm:items-center sm:justify-between dark:border-teal-400/35 dark:bg-teal-400/[0.09]"
        >
          <div className="space-y-0.5">
            <div className="text-[14.5px] font-semibold text-foreground">
              Diyalog tamamlandı
            </div>
            <p className="text-[12.5px] text-muted-foreground">
              {mode === "roleplay"
                ? "Şimdi karşı tarafın rolüne geçip tekrar pratik yapabilir veya sıradaki senaryoya geçebilirsin."
                : "Şimdi Rol Yap modunda gerçek sıraya girip konuşabilir veya sıradaki senaryoya geçebilirsin."}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {mode === "roleplay" ? (
              <button
                type="button"
                onClick={handleSwapRole}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-border bg-card px-3.5 text-[12.5px] font-semibold text-foreground hover:bg-secondary"
              >
                <ArrowLeftRight className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Rol Değiştirip Tekrar Yap</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  stopAllPlayback();
                  setActiveTurnIdx(0);
                  setRoleplayStarted(false);
                  setSessionComplete(false);
                  setMode("roleplay");
                }}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-border bg-card px-3.5 text-[12.5px] font-semibold text-foreground hover:bg-secondary"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Rol Yap</span>
              </button>
            )}
            {nextScenario ? (
              <button
                type="button"
                data-testid="dialogue-next-scenario-btn"
                onClick={() => handleOpenScenario(nextScenario)}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-primary px-3.5 text-[12.5px] font-semibold text-primary-foreground hover:opacity-92"
              >
                <span>Sonraki Diyalog</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            ) : null}
          </div>
        </div>
      ) : null}

      {/* Clean Focused Bottom Control Bar (Zero mobile backdrop-blur, flush above 58px mobile nav) */}
      <div className="fixed right-0 bottom-[calc(58px+env(safe-area-inset-bottom))] left-0 z-30 border-t border-border/80 bg-background px-4 py-2.5 lg:bottom-0 lg:bg-background/95 lg:backdrop-blur-md">
        <div className="mx-auto flex w-full max-w-[560px] items-center justify-between gap-2 lg:max-w-[1040px]">
          <div className="flex min-w-0 flex-1 items-center gap-2 sm:max-w-[360px]">
            <button
              type="button"
              data-testid="dialogue-primary-play-btn"
              onClick={handlePrimaryAction}
              className={cn(
                "inline-flex min-h-[44px] min-w-0 flex-1 items-center justify-center gap-2 rounded-xl px-4 text-[13.5px] font-semibold transition-[transform,opacity] active:scale-[0.98] touch-manipulation",
                playbackState !== "idle"
                  ? "bg-rose-600 text-white dark:bg-rose-500"
                  : isWaitingForUserInRoleplay
                    ? "bg-teal-600 text-white hover:opacity-92 dark:bg-teal-500 dark:text-zinc-950"
                    : "bg-primary text-primary-foreground hover:opacity-92"
              )}
            >
              {playbackState !== "idle" ? (
                <>
                  <Square className="h-3.5 w-3.5 shrink-0 fill-current" aria-hidden="true" />
                  <span className="truncate">Durdur</span>
                </>
              ) : mode === "listen" ? (
                <>
                  <Play className="h-3.5 w-3.5 shrink-0 fill-current" aria-hidden="true" />
                  <span className="truncate">
                    {sessionComplete
                      ? "Baştan Dinle"
                      : activeTurnIdx > 0
                        ? `${activeTurnIdx + 1}. Turdan Devam Et`
                        : "Diyalogu Oynat"}
                  </span>
                </>
              ) : mode === "shadowing" ? (
                <>
                  <Play className="h-3.5 w-3.5 shrink-0 fill-current" aria-hidden="true" />
                  <span className="truncate">
                    {sessionComplete
                      ? "Baştan Gölgele"
                      : activeTurnIdx > 0
                        ? `${activeTurnIdx + 1}. Turdan Gölgele`
                        : "Gölgelemeyi Başlat"}
                  </span>
                </>
              ) : isWaitingForUserInRoleplay ? (
                <>
                  <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span className="truncate">
                    {isLastTurn ? "Diyalogu Tamamla" : "Sıradaki Tura Geç"}
                  </span>
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5 shrink-0 fill-current" aria-hidden="true" />
                  <span className="truncate">
                    {sessionComplete
                      ? "Baştan Rol Yap"
                      : roleplayStarted && activeTurnIdx > 0
                        ? `${activeTurnIdx + 1}. Turdan Devam Et`
                        : "Rol Yapmayı Başlat"}
                  </span>
                </>
              )}
            </button>

            {showRestartButton ? (
              <button
                type="button"
                data-testid="dialogue-restart-btn"
                onClick={handleRestartFromBeginning}
                aria-label="Baştan başlat"
                title="Baştan başlat"
                className="inline-flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-xl border border-border bg-card text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground active:scale-[0.96] touch-manipulation"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
              </button>
            ) : null}
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              data-testid="dialogue-speed-cycle-btn"
              onClick={handleCycleSpeed}
              aria-label="Konuşma hızını değiştir"
              className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl border border-border bg-card px-3 text-[12.5px] font-medium text-foreground transition-colors hover:bg-secondary active:scale-[0.97] touch-manipulation"
            >
              <Gauge className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" aria-hidden="true" />
              <span className="whitespace-nowrap">{playbackConfig.shortLabel}</span>
            </button>

            <button
              type="button"
              onClick={() => setShowTranslation((v) => !v)}
              aria-label={showTranslation ? "Türkçe çeviriyi gizle" : "Türkçe çeviriyi göster"}
              className="hidden min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl border border-border bg-card px-3 text-[12.5px] font-medium text-muted-foreground transition-colors hover:text-foreground sm:inline-flex"
            >
              {showTranslation ? (
                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>TR</span>
            </button>
          </div>
        </div>
      </div>

      {/* Stage Options Drawer (`⋯`) */}
      {optionsOpen && typeof document !== "undefined"
        ? createPortal(
            <div
              data-testid="dialogue-options-drawer"
              role="dialog"
              aria-modal="true"
              aria-label="Sahne seçenekleri"
              className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center sm:p-4 md:backdrop-blur-xs"
              onClick={(e) => {
                if (e.target === e.currentTarget) setOptionsOpen(false);
              }}
            >
              <div className="w-full max-w-[420px] overflow-hidden rounded-t-3xl border border-border bg-card shadow-2xl sm:rounded-3xl">
                <div className="flex items-center justify-between border-b border-border/80 px-5 py-4">
                  <h3 className="text-[15px] font-semibold text-foreground">
                    Diyalog Seçenekleri
                  </h3>
                  <button
                    type="button"
                    onClick={() => setOptionsOpen(false)}
                    aria-label="Kapat"
                    className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-secondary text-foreground/80"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <div className="divide-y divide-border/70 p-2">
                  <button
                    type="button"
                    onClick={() => {
                      setOptionsOpen(false);
                      setVoiceSheetOpen(true);
                    }}
                    className="flex min-h-[50px] w-full items-center justify-between rounded-xl px-3.5 text-left text-[14px] font-medium text-foreground hover:bg-secondary/70"
                  >
                    <span className="flex items-center gap-2.5">
                      <Volume2 className="h-4 w-4 text-teal-600 dark:text-teal-400" />
                      <span>Konuşmacı Seslerini Değiştir (A / B)</span>
                    </span>
                    <ChevronRight className="h-4 w-4 text-muted-foreground" />
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowTranslation((v) => !v)}
                    className="flex min-h-[50px] w-full items-center justify-between rounded-xl px-3.5 text-left text-[14px] font-medium text-foreground hover:bg-secondary/70"
                  >
                    <span>Türkçe Çevirileri Göster</span>
                    <span className="font-mono text-[12px] text-teal-700 dark:text-teal-300">
                      {showTranslation ? "Açık" : "Kapalı"}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowConnectedTips((v) => !v)}
                    className="flex min-h-[50px] w-full items-center justify-between rounded-xl px-3.5 text-left text-[14px] font-medium text-foreground hover:bg-secondary/70"
                  >
                    <span>Bağlantılı Konuşma İpuçları</span>
                    <span className="font-mono text-[12px] text-teal-700 dark:text-teal-300">
                      {showConnectedTips ? "Açık" : "Kapalı"}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      handleSwapRole();
                      setOptionsOpen(false);
                    }}
                    className="flex min-h-[50px] w-full items-center justify-between rounded-xl px-3.5 text-left text-[14px] font-medium text-foreground hover:bg-secondary/70"
                  >
                    <span>Rol Değiştir (A ↔ B)</span>
                    <span className="font-mono text-[12px] text-muted-foreground">
                      {activeScenario.speakers[userRole].name}
                    </span>
                  </button>

                  {onToggleTheme ? (
                    <button
                      type="button"
                      onClick={() => {
                        onToggleTheme();
                        setOptionsOpen(false);
                      }}
                      className="flex min-h-[50px] w-full items-center justify-between rounded-xl px-3.5 text-left text-[14px] font-medium text-foreground hover:bg-secondary/70"
                    >
                      <span>
                        {resolvedTheme === "dark" ? "Açık temaya geç" : "Koyu temaya geç"}
                      </span>
                      {resolvedTheme === "dark" ? (
                        <Sun className="h-4 w-4 text-muted-foreground" />
                      ) : (
                        <Moon className="h-4 w-4 text-muted-foreground" />
                      )}
                    </button>
                  ) : null}

                  <button
                    type="button"
                    onClick={() => {
                      setOptionsOpen(false);
                      onOpenSettings();
                    }}
                    className="flex min-h-[50px] w-full items-center justify-between rounded-xl px-3.5 text-left text-[14px] font-medium text-foreground hover:bg-secondary/70"
                  >
                    <span>Tüm Ayarlar</span>
                    <ChevronRight className="h-4 w-4 text-muted-foreground" />
                  </button>
                </div>
              </div>
            </div>,
            document.body
          )
        : null}

      {/* Dual-Voice Picker Sheet */}
      <DialogueVoiceSheet
        open={voiceSheetOpen}
        onClose={() => setVoiceSheetOpen(false)}
        speakers={activeScenario.speakers}
        resolvedPair={resolvedVoicePair}
        overrides={voiceOverrides}
        preferredEngine={settings.ttsEngine}
        storedPiperVoices={storedPiperVoices}
        browserVoices={browserVoices}
        onChangeOverrides={handleChangeVoiceOverrides}
        onStoredVoicesChanged={refreshStoredVoices}
      />
    </div>
  );
});
