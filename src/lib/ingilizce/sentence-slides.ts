import { parseDialogueTurns, type DialogueTurn } from "./phrase-drill";
import type { ExampleKind, LexiconItem } from "./types";

export interface SentenceSlide {
  id: string;
  kind: ExampleKind;
  isPrimary: boolean;
  /** Kısa kategori etiketi (ör. "Örnek", "Farklı anlam", "Mini diyalog", "Dikkat") */
  kindLabel: string;
  /** Varsa alt bağlam etiketi (ör. "Otobüs, tren, uçak veya vapura binmek") */
  subLabel?: string;
  en: string;
  tr?: string;
  speakText: string;
  dialogueTurns?: DialogueTurn[];
  bad?: string;
  good?: string;
  note?: string;
}

const KIND_LABELS: Record<ExampleKind, string> = {
  ex: "Örnek",
  q: "Soru",
  warn: "Dikkat",
  sense: "Farklı anlam",
  dial: "Mini diyalog",
};

/**
 * Kartın ana örneğini (item.ex) ve tüm ek örneklerini (item.exs)
 * yatay slayt şeridi için tek, tutarlı bir slayt dizisinde birleştirir.
 */
export function buildSentenceSlides(item: LexiconItem): SentenceSlide[] {
  const slides: SentenceSlide[] = [];

  if (item.ex && item.ex.trim()) {
    slides.push({
      id: `${item.id}-slide-primary`,
      kind: "ex",
      isPrimary: true,
      kindLabel: KIND_LABELS.ex,
      en: item.ex,
      tr: item.ext,
      speakText: item.ex,
    });
  }

  if (item.exs && item.exs.length > 0) {
    item.exs.forEach((example, idx) => {
      const dialogueTurns =
        example.k === "dial"
          ? parseDialogueTurns(example.en, example.tr)
          : null;
      const speakText = dialogueTurns
        ? dialogueTurns.map((t) => t.en).join(" ")
        : example.en;

      slides.push({
        id: `${item.id}-slide-extra-${idx}`,
        kind: example.k,
        isPrimary: false,
        kindLabel: KIND_LABELS[example.k],
        subLabel: example.l,
        en: example.en,
        tr: example.tr,
        speakText,
        ...(dialogueTurns ? { dialogueTurns } : {}),
        ...(example.bad ? { bad: example.bad } : {}),
        ...(example.good ? { good: example.good } : {}),
        ...(example.n ? { note: example.n } : {}),
      });
    });
  }

  return slides;
}

export function clampSlideIndex(index: number, total: number): number {
  if (total <= 0) return 0;
  return Math.max(0, Math.min(total - 1, Math.floor(index)));
}
