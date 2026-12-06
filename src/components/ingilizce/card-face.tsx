"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { splitHighlightedExample } from "@/lib/ingilizce/highlight";
import type { LexiconItem } from "@/lib/ingilizce/types";
import { cn } from "@/lib/utils";
import { SpeakButton } from "./speak-button";

export interface CardFaceProps {
  item: LexiconItem;
  revealed: boolean;
  accent: "en-US" | "en-GB";
  rate: 0.75 | 1;
  compact?: boolean;
}

export function CardFace({
  item,
  revealed,
  accent,
  rate,
  compact = false,
}: CardFaceProps) {
  const [tipOpen, setTipOpen] = useState(false);

  const highlighted = item.ex ? splitHighlightedExample(item.ex, item.w) : null;

  const wordSizeClass =
    item.w.length > 26
      ? "text-2xl sm:text-3xl"
      : item.w.length > 16
        ? "text-[1.75rem] sm:text-4xl"
        : "text-3xl sm:text-[2.5rem]";

  return (
    <div
      className={cn(
        "relative flex h-full w-full flex-col",
        compact ? "px-5 py-5" : "px-6 py-6 sm:px-8 sm:py-8"
      )}
    >
      {/* Sağ üst köşede tek ses düğmesi */}
      <div className="flex justify-end">
        <SpeakButton text={item.w} accent={accent} rate={rate} />
      </div>

      {/* Ön yüz: yalnızca kelime ve sözcük türü */}
      <div
        className={cn(
          "flex flex-col items-center text-center transition-all duration-150",
          revealed ? "pt-2 pb-5" : "my-auto pb-8"
        )}
      >
        <h2
          data-testid="study-card-word"
          className={cn(
            "max-w-full break-words font-semibold leading-tight tracking-tight text-foreground",
            wordSizeClass
          )}
        >
          {item.w}
        </h2>
        {item.p ? (
          <p className="mt-2 text-sm text-muted-foreground">{item.p}</p>
        ) : null}
      </div>

      {/* Arka yüz: dokununca aynı kartın içinde açılır */}
      {revealed ? (
        <div
          data-testid="study-card-back"
          className="min-h-0 flex-1 overflow-y-auto overscroll-y-contain border-t border-border/70 pt-5 text-left"
        >
          <p
            data-testid="study-card-meaning"
            className="text-center text-xl font-medium leading-snug text-foreground sm:text-2xl"
          >
            {item.tr}
          </p>

          {item.ex ? (
            <div
              data-testid="study-card-example"
              className="mt-5 space-y-1.5 text-center"
            >
              <p className="text-[15px] leading-relaxed text-foreground/85">
                &ldquo;
                {highlighted ? (
                  <>
                    {highlighted.before}
                    <strong className="font-semibold text-foreground">
                      {highlighted.match}
                    </strong>
                    {highlighted.after}
                  </>
                ) : (
                  item.ex
                )}
                &rdquo;
              </p>
              {item.ext ? (
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {item.ext}
                </p>
              ) : null}
            </div>
          ) : null}

          {item.tip ? (
            <div className="mt-5">
              <button
                type="button"
                data-testid="study-card-tip-toggle"
                onClick={(event) => {
                  event.stopPropagation();
                  setTipOpen((prev) => !prev);
                }}
                onPointerDown={(event) => event.stopPropagation()}
                aria-expanded={tipOpen}
                className="inline-flex min-h-[44px] items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                <span>Not</span>
                {tipOpen ? (
                  <ChevronUp className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <ChevronDown className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
              {tipOpen ? (
                <p
                  data-testid="study-card-tip"
                  className="mt-1.5 text-sm leading-relaxed text-muted-foreground"
                >
                  {item.tip}
                </p>
              ) : null}
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
