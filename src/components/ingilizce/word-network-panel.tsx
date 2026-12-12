"use client";

import { memo, useEffect, useMemo, useState } from "react";
import { ArrowUpRight, ChevronRight, GitBranch, X } from "lucide-react";
import { isPhraseTrack } from "@/lib/ingilizce/phrase-drill";
import type {
  LexiconBundle,
  LexiconItem,
  MasteryStatus,
  ProgressRecord,
  SentenceReadingMode,
} from "@/lib/ingilizce/types";
import {
  formatShortGloss,
  getWordNetwork,
  isWordNetworkReady,
  prepareWordNetwork,
  type WordNetworkResult,
  type NetworkJumpReason,
  type WordContextExample,
} from "@/lib/ingilizce/word-network";
import { cn } from "@/lib/utils";
import { SpeakButton } from "./speak-button";
import { useSentenceSpeechProgress } from "./use-speech-progress";
import {
  AlignedTurkishSentence,
  InteractiveSentence,
  useWordLookup,
} from "./word-lookup-popover";

const numberFmt = new Intl.NumberFormat("tr-TR");
const INITIAL_CONTEXT_COUNT = 5;
const EMPTY_NETWORK: WordNetworkResult = {
  family: [],
  relatedPhrases: [],
  phraseSiblings: [],
  contextExamples: [],
  totalContextCount: 0,
  totalRelatedPhraseCount: 0,
  totalLinks: 0,
};

function StatusDot({ status }: { status: MasteryStatus | undefined }) {
  if (!status || status === "none") return null;
  return (
    <span
      aria-label={status === "biliyorum" ? "Biliyorum" : "Bilmiyorum"}
      className={cn(
        "h-2 w-2 shrink-0 rounded-full",
        status === "biliyorum"
          ? "bg-emerald-600 dark:bg-emerald-400"
          : "bg-rose-600 dark:bg-rose-400"
      )}
    />
  );
}

const ContextSentenceRow = memo(function ContextSentenceRow({
  ctx,
  currentItem,
  accent,
  rate,
  readingMode,
  sourceStatus,
  onSelectCard,
  onManualSpeak,
}: {
  ctx: WordContextExample;
  currentItem: LexiconItem;
  accent: "en-US" | "en-GB";
  rate: 0.75 | 1;
  readingMode: SentenceReadingMode;
  sourceStatus?: MasteryStatus;
  onSelectCard: (item: LexiconItem, via: NetworkJumpReason) => void;
  onManualSpeak?: () => void;
}) {
  const wordLookup = useWordLookup();
  const scopeKey = `net-ctx-${ctx.id}`;
  const speechProgress = useSentenceSpeechProgress({
    trackingId: scopeKey,
    text: ctx.en,
    enabled: readingMode !== "off",
  });

  return (
    <div
      data-testid="network-context-row"
      className="glass-panel rounded-[18px] px-3.5 py-2.5 transition-colors"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1 pt-0.5">
          <p className="text-[13.5px] leading-relaxed text-foreground/92">
            <InteractiveSentence
              sentence={ctx.en}
              turkishSentence={ctx.tr}
              targetWord={currentItem.w}
              contextItem={currentItem}
              accent={accent}
              rate={rate}
              scopeKey={scopeKey}
              readingMode={readingMode}
              activeWordIndex={speechProgress.activeWordIndex}
              readingSpeedMode={speechProgress.speedMode}
            />
          </p>
          {ctx.tr ? (
            <p className="mt-0.5 text-[12.5px] leading-relaxed text-muted-foreground">
              <AlignedTurkishSentence
                text={ctx.tr}
                scopeKey={scopeKey}
                englishSentence={ctx.en}
                targetWord={currentItem.w}
                contextItem={currentItem}
                accent={accent}
                rate={rate}
                readingMode={readingMode}
              />
            </p>
          ) : null}
        </div>
        <SpeakButton
          text={ctx.en}
          trackingId={scopeKey}
          accent={accent}
          rate={rate}
          size="sm"
          ariaLabel="Bağlam cümlesini dinle"
          title="Cümleyi dinle"
          onBeforeSpeak={onManualSpeak}
          className="shrink-0"
        />
      </div>

      <div className="mt-2 flex items-center justify-between gap-2 border-t border-border/50 pt-1.5">
        <button
          type="button"
          data-testid="network-context-source"
          onClick={(event) => {
            event.stopPropagation();
            wordLookup?.closeLookup();
            onSelectCard(ctx.sourceItem, "context");
          }}
          className="group inline-flex min-h-[34px] min-w-0 max-w-full items-center gap-1.5 rounded-lg px-1.5 -ml-1.5 text-left text-[12px] text-muted-foreground transition-colors hover:bg-foreground/[0.05] hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          <StatusDot status={sourceStatus} />
          <span className="shrink-0 opacity-75">Kart:</span>
          <span className="truncate font-medium text-foreground/88 group-hover:text-foreground">
            {ctx.sourceItem.w}
          </span>
          <span className="shrink-0 font-mono text-[10.5px] text-muted-foreground">
            {ctx.sourceItem.t}
          </span>
          <ArrowUpRight
            className="h-3.5 w-3.5 shrink-0 text-amber-700 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 dark:text-amber-400"
            aria-hidden="true"
          />
        </button>
      </div>
    </div>
  );
});

export interface WordNetworkPanelProps {
  item: LexiconItem;
  bundle: LexiconBundle;
  progress?: Record<string, ProgressRecord>;
  accent: "en-US" | "en-GB";
  rate: 0.75 | 1;
  readingMode: SentenceReadingMode;
  onSelectCard: (item: LexiconItem, via: NetworkJumpReason) => void;
  onManualSpeak?: () => void;
  onClose?: () => void;
  variant?: "overlay" | "inline";
}

export const WordNetworkPanel = memo(function WordNetworkPanel({
  item,
  bundle,
  progress,
  accent,
  rate,
  readingMode,
  onSelectCard,
  onManualSpeak,
  onClose,
  variant = "overlay",
}: WordNetworkPanelProps) {
  const wordLookup = useWordLookup();
  const [expandedContextFor, setExpandedContextFor] = useState<string | null>(null);
  const showAllContext = expandedContextFor === item.id;

  const [loaded, setLoaded] = useState<{
    item: LexiconItem;
    bundle: LexiconBundle;
    network?: WordNetworkResult;
  } | null>(null);
  const indexReady = isWordNetworkReady(bundle);
  const syncNetwork = useMemo(
    () => (indexReady ? getWordNetwork(item, bundle, { maxContext: 16 }) : null),
    [indexReady, item, bundle]
  );
  const asyncResult = loaded?.item === item && loaded.bundle === bundle ? loaded : null;
  const resolvedNetwork = syncNetwork ?? asyncResult?.network ?? null;
  const network = resolvedNetwork ?? EMPTY_NETWORK;
  const hasSettled = syncNetwork !== null || asyncResult !== null;

  useEffect(() => {
    if (indexReady) return;
    let active = true;
    void prepareWordNetwork(bundle).then(() => {
      if (active) {
        setLoaded({
          item,
          bundle,
          network: getWordNetwork(item, bundle, { maxContext: 16 }),
        });
      }
    }).catch(() => {
      if (active) setLoaded({ item, bundle });
    });
    return () => { active = false; };
  }, [indexReady, item, bundle]);

  const isPhrase = isPhraseTrack(item.t);
  const visibleContexts = showAllContext
    ? network.contextExamples
    : network.contextExamples.slice(0, INITIAL_CONTEXT_COUNT);
  const hiddenContextCount = Math.max(
    0,
    network.contextExamples.length - visibleContexts.length
  );

  const summaryParts: string[] = [];
  if (network.family.length > 0) {
    summaryParts.push(`${numberFmt.format(network.family.length)} akraba`);
  }
  if (network.relatedPhrases.length > 0) {
    summaryParts.push(
      isPhrase
        ? `${numberFmt.format(network.relatedPhrases.length)} kelime`
        : `${numberFmt.format(network.relatedPhrases.length)} kalıp`
    );
  }
  if (network.totalContextCount > 0) {
    summaryParts.push(`${numberFmt.format(network.totalContextCount)} cümle`);
  }

  const handleJump = (target: LexiconItem, via: NetworkJumpReason) => {
    wordLookup?.closeLookup();
    onSelectCard(target, via);
  };

  const isEmpty =
    network.family.length === 0 &&
    network.relatedPhrases.length === 0 &&
    network.phraseSiblings.length === 0 &&
    network.contextExamples.length === 0;

  return (
    <div
      data-testid={
        variant === "overlay" ? "card-network-overlay" : "card-network-inline"
      }
      onClick={(event) => event.stopPropagation()}
      onPointerDown={(event) => event.stopPropagation()}
      className={cn(
        variant === "overlay"
          ? "flex h-full flex-col text-left"
          : "mt-3 space-y-4 text-left"
      )}
    >
      {variant === "overlay" ? (
        <div className="mb-2.5 flex shrink-0 items-center justify-between gap-2 border-b border-border/60 pb-2">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <GitBranch
                className="h-3.5 w-3.5 shrink-0 text-amber-700 dark:text-amber-400"
                aria-hidden="true"
              />
              <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-foreground">
                Kelime ağı
              </p>
            </div>
            {summaryParts.length > 0 ? (
              <p className="mt-0.5 font-mono text-[11px] tabular-nums text-muted-foreground">
                {summaryParts.join(" · ")}
              </p>
            ) : null}
          </div>

          {onClose ? (
            <button
              type="button"
              data-testid="card-network-close"
              onClick={onClose}
              aria-label="Kelime ağını kapat"
              className="inline-flex h-10 w-10 min-h-[40px] min-w-[40px] shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted/70 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          ) : null}
        </div>
      ) : null}

      <div
        className={cn(
          variant === "overlay" &&
            "app-scroll min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-y-contain pr-0.5 pb-1"
        )}
      >
        {!resolvedNetwork ? (
          <p className="py-6 text-center text-[13px] text-muted-foreground" role="status">
            {!hasSettled ? "Kelime bağlantıları aranıyor…" : "Kelime bağlantıları yüklenemedi."}
          </p>
        ) : null}
        {resolvedNetwork && isEmpty ? (
          <p
            data-testid="network-empty-state"
            className="py-6 text-center text-[13px] text-muted-foreground"
          >
            Bu kart için ek sözlük bağlantısı bulunamadı.
          </p>
        ) : null}

        {/* 1. Kelime ailesi (Aynı kökten türevler + eşyazımlı farklı türler) */}
        {network.family.length > 0 ? (
          <section data-testid="network-section-family" className="space-y-2">
            <div className="flex items-baseline justify-between gap-2">
              <p className="font-mono text-[11px] font-medium uppercase tracking-wider text-amber-700 dark:text-amber-400">
                Kelime ailesi
              </p>
              <span className="font-mono text-[10.5px] tabular-nums text-muted-foreground">
                {numberFmt.format(network.family.length)}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {network.family.map((link) => {
                const status = progress?.[link.item.id]?.status;
                const metaText = [link.item.p, link.item.t]
                  .filter(Boolean)
                  .join(" · ");
                return (
                  <button
                    key={link.item.id}
                    type="button"
                    data-testid="network-family-card"
                    data-target-word={link.item.w}
                    onClick={() =>
                      handleJump(
                        link.item,
                        link.relation === "same-headword"
                          ? "same-headword"
                          : "family"
                      )
                    }
                    className="glass-panel group flex min-h-[58px] w-full items-center justify-between gap-2 rounded-[16px] px-3 py-2 text-left transition-colors hover:border-amber-500/45 hover:bg-amber-500/[0.05] active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline gap-1.5">
                        <span className="truncate text-[14px] font-semibold text-foreground">
                          {link.item.w}
                        </span>
                        {link.relation === "same-headword" ? (
                          <span className="shrink-0 font-mono text-[10px] text-amber-700 dark:text-amber-400">
                            farklı tür
                          </span>
                        ) : null}
                      </div>
                      {metaText ? (
                        <p className="font-mono text-[10.5px] text-muted-foreground">
                          {metaText}
                        </p>
                      ) : null}
                      <p className="mt-0.5 truncate text-[12px] text-foreground/78">
                        {link.shortTr}
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5">
                      <StatusDot status={status} />
                      <ChevronRight
                        className="h-4 w-4 text-muted-foreground/65 transition-transform group-hover:translate-x-0.5 group-hover:text-foreground"
                        aria-hidden="true"
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        ) : null}

        {/* 2. İlgili kalıplar (CEFR → PV/ED/GK) veya Çekirdek kelimeler (PV/ED/GK → CEFR) */}
        {network.relatedPhrases.length > 0 ? (
          <section data-testid="network-section-phrases" className="space-y-2">
            <div className="flex items-baseline justify-between gap-2">
              <p className="font-mono text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                {isPhrase ? "İçindeki çekirdek kelimeler" : "İlgili kalıplar"}
              </p>
              <span className="font-mono text-[10.5px] tabular-nums text-muted-foreground">
                {numberFmt.format(network.totalRelatedPhraseCount)}
              </span>
            </div>

            <div className="space-y-1.5">
              {network.relatedPhrases.map((rel) => {
                const status = progress?.[rel.id]?.status;
                return (
                  <button
                    key={rel.id}
                    type="button"
                    data-testid="network-phrase-card"
                    data-target-word={rel.w}
                    onClick={() =>
                      handleJump(rel, isPhrase ? "core-word" : "phrase")
                    }
                    className="glass-panel group flex min-h-[46px] w-full items-center justify-between gap-2.5 rounded-[15px] px-3 py-2 text-left transition-colors hover:border-amber-500/45 hover:bg-amber-500/[0.05] active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline gap-2">
                        <span className="truncate text-[13.5px] font-semibold text-foreground">
                          {rel.w}
                        </span>
                        <span className="shrink-0 font-mono text-[10.5px] text-muted-foreground">
                          {[rel.p, rel.t].filter(Boolean).join(" · ")}
                        </span>
                      </div>
                      <p className="mt-0.5 truncate text-[12px] text-muted-foreground">
                        {formatShortGloss(rel.tr, 60)}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <StatusDot status={status} />
                      <ChevronRight
                        className="h-4 w-4 text-muted-foreground/65 transition-transform group-hover:translate-x-0.5 group-hover:text-foreground"
                        aria-hidden="true"
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        ) : null}

        {/* 2b. Kardeş kalıplar (yalnızca PV/ED/GK için) */}
        {network.phraseSiblings.length > 0 ? (
          <section data-testid="network-section-siblings" className="space-y-2">
            <div className="flex items-baseline justify-between gap-2">
              <p className="font-mono text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                {item.t === "PV" ? "Aynı fiil ailesinden" : "Aynı gruptan"}
              </p>
              <span className="font-mono text-[10.5px] tabular-nums text-muted-foreground">
                {numberFmt.format(network.phraseSiblings.length)}
              </span>
            </div>

            <div className="space-y-1.5">
              {network.phraseSiblings.map((sib) => {
                const status = progress?.[sib.id]?.status;
                return (
                  <button
                    key={sib.id}
                    type="button"
                    data-testid="network-sibling-card"
                    data-target-word={sib.w}
                    onClick={() => handleJump(sib, "sibling")}
                    className="glass-panel group flex min-h-[44px] w-full items-center justify-between gap-2.5 rounded-[15px] px-3 py-2 text-left transition-colors hover:border-amber-500/45 hover:bg-amber-500/[0.05] active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                  >
                    <span className="min-w-0 truncate text-[13.5px] font-medium text-foreground">
                      {sib.w}
                    </span>
                    <div className="flex min-w-0 shrink items-center gap-1.5">
                      <span className="max-w-[170px] truncate text-right text-[12px] text-muted-foreground">
                        {formatShortGloss(sib.tr, 44)}
                      </span>
                      <StatusDot status={status} />
                      <ChevronRight
                        className="h-3.5 w-3.5 shrink-0 text-muted-foreground/65 transition-transform group-hover:translate-x-0.5 group-hover:text-foreground"
                        aria-hidden="true"
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        ) : null}

        {/* 3. Başka kartlarda kullanımı (Bağlam Köprüsü) */}
        {network.contextExamples.length > 0 ? (
          <section data-testid="network-section-context" className="space-y-2">
            <div className="flex items-baseline justify-between gap-2">
              <p className="font-mono text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                Başka kartlarda kullanımı
              </p>
              <span className="font-mono text-[10.5px] tabular-nums text-muted-foreground">
                {numberFmt.format(network.totalContextCount)} cümle
              </span>
            </div>

            <div className="space-y-2">
              {visibleContexts.map((ctx) => (
                <ContextSentenceRow
                  key={ctx.id}
                  ctx={ctx}
                  currentItem={item}
                  accent={accent}
                  rate={rate}
                  readingMode={readingMode}
                  sourceStatus={progress?.[ctx.sourceItem.id]?.status}
                  onSelectCard={handleJump}
                  onManualSpeak={onManualSpeak}
                />
              ))}
            </div>

            {hiddenContextCount > 0 ? (
              <button
                type="button"
                data-testid="network-context-more"
                onClick={() => setExpandedContextFor(item.id)}
                className="glass-control inline-flex min-h-[40px] w-full items-center justify-center rounded-xl px-3 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                Daha fazla örnek göster (+{numberFmt.format(hiddenContextCount)})
              </button>
            ) : null}
          </section>
        ) : null}
      </div>
    </div>
  );
});
