"use client";

import { memo, useCallback, useEffect, useRef, useState } from "react";
import {
  Check,
  Keyboard,
  Loader2,
  Mic,
  Square,
  Volume2,
} from "lucide-react";
import type { ResolvedSpeakerVoice } from "@/lib/ingilizce/dialogue-types";
import {
  decodeBlobTo16kMono,
  inspectOfflineSttCache,
  isBrowserSpeechRecognitionSupported,
  loadSttPreferences,
  startBrowserSpeechRecognition,
  transcribeWithOfflineWhisper,
  type BrowserSpeechSession,
  type WhisperModelKey,
} from "@/lib/ingilizce/offline-stt";
import {
  evaluateSpokenSentence,
  type SentencePronunciationReport,
} from "@/lib/ingilizce/pronunciation-evaluator";
import { speakText, stopSpeech, unlockAudioPlayback } from "@/lib/ingilizce/speech";
import { cn } from "@/lib/utils";

export interface DialogueShadowRecorderProps {
  targetSentence: string;
  keyPhrase?: string;
  voiceConfig?: ResolvedSpeakerVoice;
  onBeforeInteract?: () => void;
  onPlayModel: () => void;
  onScored: (score: number) => void;
}

type RecorderPhase = "idle" | "recording" | "analyzing";

export const DialogueShadowRecorder = memo(function DialogueShadowRecorder({
  targetSentence,
  keyPhrase,
  voiceConfig,
  onBeforeInteract,
  onPlayModel,
  onScored,
}: DialogueShadowRecorderProps) {
  const [phase, setPhase] = useState<RecorderPhase>("idle");
  const [interimText, setInterimText] = useState("");
  const [report, setReport] = useState<SentencePronunciationReport | null>(null);
  const [errorTr, setErrorTr] = useState<string | null>(null);
  const [typeMode, setTypeMode] = useState(false);
  const [typedInput, setTypedInput] = useState("");
  const [elapsedSec, setElapsedSec] = useState(0);

  const browserSessionRef = useRef<BrowserSpeechSession | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const cachedWhisperKeyRef = useRef<WhisperModelKey | null>(null);
  const latestInterimRef = useRef("");
  const evaluatedRef = useRef(false);

  const cleanupRecording = useCallback(() => {
    if (timerRef.current !== null) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (browserSessionRef.current) {
      browserSessionRef.current.abort();
      browserSessionRef.current = null;
    }
    if (mediaRecorderRef.current) {
      try {
        if (mediaRecorderRef.current.state !== "inactive") {
          mediaRecorderRef.current.stop();
        }
      } catch {
        // Sessiz geç.
      }
      mediaRecorderRef.current = null;
    }
    if (mediaStreamRef.current) {
      for (const track of mediaStreamRef.current.getTracks()) {
        track.stop();
      }
      mediaStreamRef.current = null;
    }
  }, []);

  // Sıra değiştiğinde aktif kaydı ve önceki değerlendirmeyi temizle
  useEffect(() => {
    cleanupRecording();
    latestInterimRef.current = "";
    evaluatedRef.current = false;
    setReport(null);
    setInterimText("");
    setErrorTr(null);
    setTypedInput("");
    setPhase("idle");
    setElapsedSec(0);
  }, [cleanupRecording, targetSentence]);

  useEffect(() => cleanupRecording, [cleanupRecording]);

  const applyEvaluation = useCallback(
    (transcript: string) => {
      const clean = transcript.trim();
      if (!clean) {
        setErrorTr("Konuşma algılanmadı. Mikrofona yakın ve anlaşılır biçimde tekrar dene.");
        setPhase("idle");
        return;
      }
      const nextReport = evaluateSpokenSentence(targetSentence, clean, keyPhrase);
      setReport(nextReport);
      setErrorTr(null);
      setPhase("idle");
      onScored(nextReport.score);
    },
    [keyPhrase, onScored, targetSentence]
  );

  const stopActiveRecording = useCallback(() => {
    if (timerRef.current !== null) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (browserSessionRef.current) {
      browserSessionRef.current.stop();
      browserSessionRef.current = null;
      return;
    }
    if (
      mediaRecorderRef.current &&
      mediaRecorderRef.current.state !== "inactive"
    ) {
      mediaRecorderRef.current.stop();
    }
  }, []);

  const handleToggleRecord = useCallback(async () => {
    if (phase === "recording") {
      stopActiveRecording();
      return;
    }
    if (phase === "analyzing") return;

    // Gölgeleme yankı sayacını ve çalan TTS'i durdur ki sıradaki tur kaydı kesmesin
    onBeforeInteract?.();
    stopSpeech();
    latestInterimRef.current = "";
    evaluatedRef.current = false;
    setErrorTr(null);
    setInterimText("");
    setReport(null);
    setElapsedSec(0);

    // Önce cihazda indirilmiş çevrimdışı Whisper modeli var mı sessizce kontrol et (0 MB ağ çağrısı)
    let whisperKey: WhisperModelKey | null = cachedWhisperKeyRef.current;
    if (!whisperKey) {
      try {
        const prefs = loadSttPreferences();
        const cache = await inspectOfflineSttCache();
        if (cache[prefs.modelKey]?.downloaded) {
          whisperKey = prefs.modelKey;
        } else if (cache["whisper-tiny-en"]?.downloaded) {
          whisperKey = "whisper-tiny-en";
        } else if (cache["whisper-base-en"]?.downloaded) {
          whisperKey = "whisper-base-en";
        }
        cachedWhisperKeyRef.current = whisperKey;
      } catch {
        whisperKey = null;
      }
    }

    // Yol 1: İndirilmiş %100 çevrimdışı Whisper varsa MediaRecorder ile kaydet
    if (
      whisperKey &&
      typeof navigator !== "undefined" &&
      navigator.mediaDevices?.getUserMedia &&
      typeof MediaRecorder !== "undefined"
    ) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        mediaStreamRef.current = stream;
        chunksRef.current = [];
        const recorder = new MediaRecorder(stream);
        mediaRecorderRef.current = recorder;

        recorder.ondataavailable = (ev) => {
          if (ev.data && ev.data.size > 0) {
            chunksRef.current.push(ev.data);
          }
        };

        const modelToUse = whisperKey;
        recorder.onstop = () => {
          for (const track of stream.getTracks()) track.stop();
          mediaStreamRef.current = null;
          mediaRecorderRef.current = null;

          const blob = new Blob(chunksRef.current, {
            type: recorder.mimeType || "audio/webm",
          });
          chunksRef.current = [];
          if (blob.size < 400) {
            setErrorTr("Kayıt çok kısaydı. Cümleyi bitirdikten sonra durdur.");
            setPhase("idle");
            return;
          }

          setPhase("analyzing");
          void (async () => {
            try {
              const pcm = await decodeBlobTo16kMono(blob);
              const res = await transcribeWithOfflineWhisper(pcm, modelToUse);
              applyEvaluation(res.text);
            } catch {
              setErrorTr("Ses analizi tamamlanamadı. Tekrar deneyebilir veya yazarak pratik yapabilirsin.");
              setPhase("idle");
            }
          })();
        };

        recorder.start();
        setPhase("recording");
        timerRef.current = setInterval(() => {
          setElapsedSec((s) => s + 1);
        }, 1000);
        return;
      } catch {
        cleanupRecording();
        setErrorTr(
          "Mikrofon izni verilmedi veya cihazda mikrofon bulunamadı. Aşağıdaki 'Yazarak dene' seçeneğini kullanabilirsin."
        );
        setPhase("idle");
        return;
      }
    }

    // Yol 2: Tarayıcı yerleşik SpeechRecognition
    if (isBrowserSpeechRecognitionSupported()) {
      setPhase("recording");
      timerRef.current = setInterval(() => {
        setElapsedSec((s) => s + 1);
      }, 1000);

      const session = startBrowserSpeechRecognition("en-US", {
        onInterim: (txt) => {
          latestInterimRef.current = txt;
          setInterimText(txt);
        },
        onFinal: (txt) => {
          evaluatedRef.current = true;
          if (timerRef.current !== null) {
            clearInterval(timerRef.current);
            timerRef.current = null;
          }
          browserSessionRef.current = null;
          applyEvaluation(txt);
        },
        onError: (msg) => {
          if (timerRef.current !== null) {
            clearInterval(timerRef.current);
            timerRef.current = null;
          }
          browserSessionRef.current = null;
          setErrorTr(msg);
          setPhase("idle");
        },
        onEnd: () => {
          if (timerRef.current !== null) {
            clearInterval(timerRef.current);
            timerRef.current = null;
          }
          browserSessionRef.current = null;
          if (!evaluatedRef.current && latestInterimRef.current.trim()) {
            evaluatedRef.current = true;
            applyEvaluation(latestInterimRef.current);
            return;
          }
          setPhase((prev) => (prev === "recording" ? "idle" : prev));
        },
      });

      if (!session) {
        setPhase("idle");
        setErrorTr("Bu tarayıcıda ses tanıma başlatılamadı. 'Yazarak dene' ile devam edebilirsin.");
      } else {
        browserSessionRef.current = session;
      }
      return;
    }

    setErrorTr(
      "Bu tarayıcıda canlı mikrofon tanıma desteklenmiyor. 'Yazarak dene' ile telaffuz/hatırlama kontrolü yapabilirsin."
    );
    setTypeMode(true);
  }, [applyEvaluation, cleanupRecording, onBeforeInteract, phase, stopActiveRecording]);

  const handlePlayModelClick = useCallback(() => {
    // Kayıt sırasında "Modeli Duy"a basılırsa hoparlörü mikrofona kaydetmemek için kaydı durdur
    if (phase === "recording") {
      cleanupRecording();
      setPhase("idle");
    }
    onPlayModel();
  }, [cleanupRecording, onPlayModel, phase]);

  const handleToggleTypeMode = useCallback(() => {
    setTypeMode((prev) => {
      const next = !prev;
      if (next) {
        onBeforeInteract?.();
      }
      return next;
    });
  }, [onBeforeInteract]);

  const handleSubmitTyped = useCallback(() => {
    if (!typedInput.trim()) return;
    onBeforeInteract?.();
    applyEvaluation(typedInput);
  }, [applyEvaluation, onBeforeInteract, typedInput]);

  const handleHearWord = useCallback(
    (word: string) => {
      onBeforeInteract?.();
      unlockAudioPlayback();
      speakText(word, {
        accent: "en-US",
        rate: 0.78,
        engine: voiceConfig?.engine,
        voice: voiceConfig?.voiceId,
        pitch: voiceConfig?.pitch,
      });
    },
    [onBeforeInteract, voiceConfig]
  );

  return (
    <div
      data-testid="dialogue-shadow-recorder"
      className="mt-3 space-y-2.5 border-t border-border/60 pt-3"
    >
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          data-testid="dialogue-mic-btn"
          onClick={() => void handleToggleRecord()}
          disabled={phase === "analyzing"}
          className={cn(
            "inline-flex min-h-[40px] items-center gap-2 rounded-xl px-3.5 text-[13px] font-semibold transition-[transform,background-color] active:scale-[0.98] disabled:opacity-60 touch-manipulation",
            phase === "recording"
              ? "bg-rose-600 text-white dark:bg-rose-500"
              : "bg-primary text-primary-foreground hover:opacity-92"
          )}
        >
          {phase === "analyzing" ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              <span>Analiz ediliyor…</span>
            </>
          ) : phase === "recording" ? (
            <>
              <Square className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
              <span>Durdur</span>
              <span className="font-mono text-[11.5px] tabular-nums opacity-90">
                0:{String(elapsedSec).padStart(2, "0")}
              </span>
            </>
          ) : (
            <>
              <Mic className="h-4 w-4" aria-hidden="true" />
              <span>Mikrofonla Konuş</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={handlePlayModelClick}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-border bg-background/70 px-3 text-[12.5px] font-medium text-foreground transition-colors hover:bg-secondary touch-manipulation"
        >
          <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Modeli Duy</span>
        </button>

        <button
          type="button"
          data-testid="dialogue-type-toggle"
          onClick={handleToggleTypeMode}
          className={cn(
            "inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3 text-[12.5px] font-medium transition-colors touch-manipulation",
            typeMode
              ? "border-foreground/30 bg-secondary text-foreground"
              : "border-border bg-background/70 text-muted-foreground hover:text-foreground"
          )}
        >
          <Keyboard className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Yazarak Dene</span>
        </button>
      </div>

      {phase === "recording" && interimText ? (
        <p className="rounded-xl bg-background/70 px-3 py-2 text-[12.5px] text-muted-foreground">
          “{interimText}”
        </p>
      ) : null}

      {typeMode ? (
        <div className="flex items-center gap-2">
          <input
            type="text"
            data-testid="dialogue-type-input"
            value={typedInput}
            onFocus={() => onBeforeInteract?.()}
            onChange={(e) => setTypedInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                handleSubmitTyped();
              }
            }}
            placeholder="Cümleyi aklından İngilizce yaz…"
            aria-label="Cümleyi İngilizce yaz"
            className="min-h-[40px] min-w-0 flex-1 rounded-xl border border-border bg-background px-3 text-[13.5px] text-foreground placeholder:text-muted-foreground/70 focus:border-foreground/40 focus:outline-none"
          />
          <button
            type="button"
            data-testid="dialogue-type-check-btn"
            onClick={handleSubmitTyped}
            disabled={!typedInput.trim()}
            className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-xl bg-teal-600 px-3.5 text-[12.5px] font-semibold text-white transition-opacity hover:opacity-92 disabled:opacity-45 dark:bg-teal-500 dark:text-zinc-950"
          >
            <Check className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Kontrol Et</span>
          </button>
        </div>
      ) : null}

      {errorTr ? (
        <p className="text-[12px] leading-relaxed text-amber-700 dark:text-amber-300">
          {errorTr}
        </p>
      ) : null}

      {report ? (
        <div
          data-testid="dialogue-pronunciation-report"
          className="space-y-2 rounded-2xl border border-border/80 bg-background/70 p-3"
        >
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-[13px] font-semibold text-foreground">
              {report.headlineTr}
            </span>
            <span
              className={cn(
                "font-mono text-[13px] font-semibold tabular-nums",
                report.score >= 85
                  ? "text-teal-700 dark:text-teal-300"
                  : report.score >= 60
                    ? "text-amber-700 dark:text-amber-300"
                    : "text-rose-700 dark:text-rose-400"
              )}
            >
              %{report.score}
            </span>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {report.words.map((w) => (
              <button
                key={`${w.index}-${w.targetClean}`}
                type="button"
                onClick={() => handleHearWord(w.targetDisplay)}
                title={w.tipTr ?? "Dinlemek için dokun"}
                className={cn(
                  "rounded-lg px-2 py-0.5 text-[12.5px] font-medium transition-opacity hover:opacity-85",
                  w.status === "correct"
                    ? "bg-teal-500/12 text-teal-800 dark:bg-teal-400/15 dark:text-teal-200"
                    : w.status === "unclear"
                      ? "bg-amber-500/15 text-amber-800 dark:bg-amber-400/18 dark:text-amber-200"
                      : "bg-rose-500/12 text-rose-800 line-through decoration-rose-500/50 dark:bg-rose-400/15 dark:text-rose-200"
                )}
              >
                {w.targetDisplay}
              </button>
            ))}
          </div>

          <p className="text-[11.5px] leading-relaxed text-muted-foreground">
            {report.summaryTipTr}
          </p>
        </div>
      ) : null}
    </div>
  );
});
