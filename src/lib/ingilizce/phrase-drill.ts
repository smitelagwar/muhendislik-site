import { splitHighlightedExample } from "./highlight";
import type { LexiconExample, LexiconItem, LexiconTrack } from "./types";

export type PhraseTrack = "PV" | "GK" | "ED";

export function isPhraseTrack(track: LexiconTrack | string): track is PhraseTrack {
  return track === "PV" || track === "GK" || track === "ED";
}

export interface DialogueTurn {
  speaker: "A" | "B";
  en: string;
  tr: string;
}

/**
 * Mini diyalog metinlerini ("A: ... / B: ..." veya "Cümle 1 — Cümle 2")
 * iki konuşmacılı temiz satırlara ayırır.
 */
export function parseDialogueTurns(en: string, tr: string): DialogueTurn[] | null {
  const splitPair = (text: string): [string, string] | null => {
    const trimmed = text.trim();
    // "A: ... B: ..." veya "A: ... / B: ..."
    const abMatch = /^A:\s*(.+?)\s*(?:\/|\n|\s+)\s*B:\s*(.+)$/i.exec(trimmed);
    if (abMatch) {
      return [abMatch[1].trim(), abMatch[2].trim()];
    }
    // "Soru veya cümle — Yanıt"
    const dashIdx = trimmed.indexOf(" — ");
    if (dashIdx > 0 && dashIdx < trimmed.length - 3) {
      return [trimmed.slice(0, dashIdx).trim(), trimmed.slice(dashIdx + 3).trim()];
    }
    return null;
  };

  const enPair = splitPair(en);
  const trPair = splitPair(tr);
  if (!enPair || !trPair) return null;

  return [
    { speaker: "A", en: enPair[0], tr: trPair[0] },
    { speaker: "B", en: enPair[1], tr: trPair[1] },
  ];
}

export const PARTICLE_INTUITION: Record<string, string> = {
  up: "tamamlama · yükseltme · ortaya çıkma",
  down: "azaltma · durdurma · kaydetme",
  out: "çözme · bitme · dışa vurma",
  off: "kopma · erteleme · kapatma",
  over: "aşma · gözden geçirme · devretme",
  on: "devam etme · sürdürme · açma",
  in: "içeri girme · teslim etme · katılma",
  into: "dönüşüm · içine dalma · inceleme",
  back: "geri dönme · karşılık verme",
  away: "uzaklaşma · ortadan kalkma",
  through: "baştan sona geçme · dayanma",
  around: "etrafta dolaşma · erteleme",
  by: "idare etme · uğrama",
  along: "uyum · birlikte ilerleme",
  for: "arama · yönelme · destekleme",
  after: "ilgilenme · peşinden gitme",
  with: "başa çıkma · uyum sağlama",
  across: "karşılaşma · aktarabilme",
  apart: "parçalanma · ayırma",
  ahead: "öne geçme · ilerleme",
  about: "yol açma · civarında",
  to: "yönelme · sonuçlanma",
};

export interface PhraseSibling {
  id: string;
  w: string;
  shortTr: string;
}

export interface PhraseDna {
  track: PhraseTrack;
  /** Üst meta satırı parçaları (pil kutusu olmadan `·` ile birleştirilir) */
  metaParts: string[];
  /** PV edat sezgisi veya ED/GK bağlam ipucu */
  intuition?: string;
  /** Aynı fiil veya kalıp ailesinden karşılaştırmalı kardeş ifadeler */
  siblings: PhraseSibling[];
}

function detectPvSeparability(tip?: string): string | null {
  if (!tip) return null;
  const lower = tip.toLocaleLowerCase("tr-TR");
  if (lower.includes("3 parçalı")) return "3 parçalı · ayrılmaz";
  if (lower.includes("ayrılmaz") && lower.includes("ayrılır")) {
    return "Anlama göre ayrılır";
  }
  if (lower.includes("ayrılmaz")) return "Ayrılmaz";
  if (lower.includes("ayrılır") || lower.includes("ayrılabilir")) {
    return "Ayrılabilir";
  }
  if (lower.includes("geçişsiz")) return "Geçişsiz";
  return null;
}

function shortGloss(tr: string): string {
  const first = tr.split(",")[0]?.split("/")[0]?.trim() ?? tr.trim();
  const cleaned = first.replace(/\s*\([^)]*\)\s*/g, " ").trim();
  return cleaned.length > 36 ? `${cleaned.slice(0, 35).trim()}…` : cleaned;
}

function shortSectionName(section: string): string {
  return section
    .replace(/^\d+\.\s*/, "")
    .replace(/\s*\([^)]*\)/g, "")
    .replace(/^Diğer Çok Sık Kullanılanlar.*/i, "Günlük & Film PV")
    .replace(/^Diğer Çekirdek Fiil Eşdizimleri.*/i, "Çekirdek Fiiller")
    .replace(/^Fiil Desenleri ve İngilizce Düşünme İskeleti.*/i, "Fiil Desenleri")
    .replace(/^Altyazısız Film İçin Konuşma Kısaltmaları.*/i, "Hızlı Konuşma")
    .replace(/^Film ve Dizilerde Çok Sık Geçen Deyimler.*/i, "Film & Dizi Deyimleri")
    .replace(/^Günlük Tepki ve Sohbet Kalıpları.*/i, "Günlük Tepkiler")
    .replace(/^Doğal Konuşma Yapıları ve Geçiş Kalıpları.*/i, "Konuşma Geçişleri")
    .trim();
}

export function getShortSectionLabel(section: string): string {
  return shortSectionName(section);
}

/**
 * PV, GK ve ED kartları için sade, pil kutusuz pedagojik DNA bilgisi üretir.
 */
export function getPhraseDna(
  item: LexiconItem,
  sameDeckItems: readonly LexiconItem[]
): PhraseDna | null {
  if (!isPhraseTrack(item.t)) return null;

  if (item.t === "PV") {
    const parts: string[] = [shortSectionName(item.s)];
    const particle = item.pt?.trim().toLowerCase();
    if (particle) {
      parts.push(`edat: ${particle}`);
    }
    const sep = detectPvSeparability(item.tip);
    if (sep) {
      parts.push(sep);
    }

    const baseVerb = item.w.trim().toLowerCase().split(/\s+/)[0] ?? "";
    const siblings = sameDeckItems
      .filter(
        (other) =>
          other.id !== item.id &&
          (other.s === item.s ||
            other.w.trim().toLowerCase().split(/\s+/)[0] === baseVerb)
      )
      .slice(0, 4)
      .map((other) => ({
        id: other.id,
        w: other.w,
        shortTr: shortGloss(other.tr),
      }));

    return {
      track: "PV",
      metaParts: parts,
      intuition: particle ? PARTICLE_INTUITION[particle] : undefined,
      siblings,
    };
  }

  if (item.t === "GK") {
    const parts = [shortSectionName(item.s)];
    if (item.s.includes("Kısaltmaları")) {
      parts.push("Doğal konuşma akışı");
    } else if (item.s.includes("Deyimler")) {
      parts.push("Konuşma & ekran dili");
    } else if (item.s.includes("Tepki")) {
      parts.push("Anlık yanıt kalıbı");
    } else {
      parts.push("Cümle kurma iskeleti");
    }
    return {
      track: "GK",
      metaParts: parts,
      siblings: [],
    };
  }

  // ED
  const parts = [shortSectionName(item.s)];
  if (item.tg === "make-do") {
    parts.push("make / do ayrımı");
  } else if (item.s.includes("Edat")) {
    parts.push("Sabit edat");
  } else if (item.s.includes("Fiil Desenleri")) {
    parts.push("Yapı iskeleti");
  }

  const siblings = sameDeckItems
    .filter((other) => other.id !== item.id && other.s === item.s)
    .slice(0, 3)
    .map((other) => ({
      id: other.id,
      w: other.w,
      shortTr: shortGloss(other.tr),
    }));

  return {
    track: "ED",
    metaParts: parts,
    siblings,
  };
}

export interface ClozeDrillQuestion {
  id: string;
  before: string;
  after: string;
  /** Cümlede boşluğa tam oturan doğru ifade (çekimli hâli dahil) */
  answer: string;
  /** Kullanıcının seçeceği 4 seçenek */
  options: string[];
  tr: string;
  fullSentence: string;
  kindLabel: string;
}

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function deterministicShuffle<T>(arr: readonly T[], seed: number): T[] {
  const out = [...arr];
  let s = seed || 1;
  for (let i = out.length - 1; i > 0; i -= 1) {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    const j = s % (i + 1);
    const tmp = out[i];
    out[i] = out[j];
    out[j] = tmp;
  }
  return out;
}

const KIND_LABELS: Record<LexiconExample["k"] | "primary", string> = {
  primary: "Temel cümle",
  ex: "Örnek",
  q: "Soru",
  sense: "Farklı anlam",
  warn: "Dikkat",
  dial: "Mini diyalog",
};

function cleanOptionLabel(raw: string): string {
  return raw
    .replace(/\s*\+\s*(?:-ing|to\b|yalın fiil|olumlu fiil|fiil|isim\/-ing|isim|şey|cümle)/gi, "")
    .replace(/\s+/g, " ")
    .trim();
}

function extractWrongFromText(text?: string): string[] {
  if (!text) return [];
  const results: string[] = [];
  const regex = /['‘’"]([^'‘’"]{2,38})['‘’"]\s*❌/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(text)) !== null) {
    const candidate = match[1].trim();
    if (candidate && !results.includes(candidate)) {
      results.push(candidate);
    }
  }
  return results;
}

/**
 * PV, GK ve ED kartları için kart içindeki gerçek cümlelerden
 * deterministik "Boşluğu Doldur" (Cloze) alıştırmaları üretir.
 */
export function buildClozeDrills(
  item: LexiconItem,
  sameDeckItems: readonly LexiconItem[]
): ClozeDrillQuestion[] {
  if (!isPhraseTrack(item.t)) return [];

  const candidates: Array<{
    en: string;
    tr: string;
    kind: LexiconExample["k"] | "primary";
  }> = [];

  // Önce ek cümleleri (çeşitlilik için), sonra ana cümleyi ekle
  if (item.exs && item.exs.length > 0) {
    for (const ex of item.exs) {
      candidates.push({ en: ex.en, tr: ex.tr, kind: ex.k });
    }
  }
  if (item.ex && item.ext) {
    candidates.push({ en: item.ex, tr: item.ext, kind: "primary" });
  }

  // Aynı bölümdeki/fiil ailesindeki çeldirici havuzu
  const sameSection = sameDeckItems.filter(
    (other) => other.id !== item.id && other.s === item.s
  );
  const sameDeckFallback = sameDeckItems.filter(
    (other) => other.id !== item.id && other.s !== item.s
  );

  // Eğer item.exs içinde kısa öbek biçiminde bad veya tip içinde ❌ örneği varsa gerçekçi çeldirici olur;
  // tam cümleleri (noktalama/uzun cümle) eleriz ki seçenekler daima doğal öbek boyutunda kalsın.
  const isPhraseLengthTrap = (candidate: string): boolean => {
    const t = candidate.trim();
    if (!t || t.length > 30) return false;
    if (/[.!?,;:]/.test(t)) return false;
    const wordCount = t.split(/\s+/).length;
    return wordCount >= 1 && wordCount <= 5;
  };

  const trapDistractors: string[] = [];
  if (item.exs) {
    for (const ex of item.exs) {
      if (ex.bad && isPhraseLengthTrap(ex.bad)) {
        const trimmed = ex.bad.trim();
        if (!trapDistractors.includes(trimmed)) trapDistractors.push(trimmed);
      }
    }
  }
  for (const w of extractWrongFromText(item.tip)) {
    if (isPhraseLengthTrap(w) && !trapDistractors.includes(w)) {
      trapDistractors.push(w);
    }
  }

  const drills: ClozeDrillQuestion[] = [];
  const usedSentences = new Set<string>();

  for (let idx = 0; idx < candidates.length; idx += 1) {
    const cand = candidates[idx];
    const key = cand.en.trim().toLowerCase();
    if (usedSentences.has(key)) continue;

    // Diyaloglarda B yanıtını (hedef ifade oradaysa) kullan; yoksa tam cümleyi
    let targetSentence = cand.en;
    let targetTr = cand.tr;
    if (cand.kind === "dial") {
      const turns = parseDialogueTurns(cand.en, cand.tr);
      if (turns) {
        const bHit = splitHighlightedExample(turns[1].en, item.w);
        const aHit = splitHighlightedExample(turns[0].en, item.w);
        if (bHit) {
          targetSentence = turns[1].en;
          targetTr = `${turns[0].tr} → ${turns[1].tr}`;
        } else if (aHit) {
          targetSentence = turns[0].en;
          targetTr = turns[0].tr;
        }
      }
    }

    const split = splitHighlightedExample(targetSentence, item.w);
    if (!split) continue;

    // Boşluk cümlenin neredeyse tamamını yutuyorsa (tek kelimelik ünlem gibi) atla
    if (split.before.trim().length === 0 && split.after.replace(/[.!?]/g, "").trim().length === 0) {
      continue;
    }

    const answer = split.match.trim();
    const answerLower = answer.toLowerCase();
    const headLower = cleanOptionLabel(item.w).toLowerCase();

    const seed = hashString(`${item.id}:${idx}:${answerLower}`);
    const distractorPool: string[] = [];

    const tryPush = (raw: string) => {
      const cleaned = cleanOptionLabel(raw);
      if (!cleaned) return;
      const low = cleaned.toLowerCase();
      if (low === answerLower || low === headLower) return;
      if (distractorPool.some((d) => d.toLowerCase() === low)) return;
      distractorPool.push(cleaned);
    };

    // 1. Önce varsa 1 gerçek Türkçe tuzağı (ED / PV için muazzam öğretici!)
    if (trapDistractors.length > 0) {
      const shuffledTraps = deterministicShuffle(trapDistractors, seed + 7);
      tryPush(shuffledTraps[0]);
    }

    // 2. Aynı aile / bölüm kardeşleri
    const shuffledSection = deterministicShuffle(sameSection, seed + 19);
    for (const sib of shuffledSection) {
      if (distractorPool.length >= 3) break;
      tryPush(sib.w);
    }

    // 3. Yeterli değilse aynı desteden tamamla
    if (distractorPool.length < 3) {
      const shuffledFallback = deterministicShuffle(sameDeckFallback, seed + 37);
      for (const other of shuffledFallback) {
        if (distractorPool.length >= 3) break;
        tryPush(other.w);
      }
    }

    if (distractorPool.length < 3) continue;

    const options = deterministicShuffle(
      [answer, ...distractorPool.slice(0, 3)],
      seed + 53
    );

    usedSentences.add(key);
    drills.push({
      id: `${item.id}-drill-${drills.length}`,
      before: split.before,
      after: split.after,
      answer,
      options,
      tr: targetTr,
      fullSentence: targetSentence,
      kindLabel: KIND_LABELS[cand.kind],
    });

    if (drills.length >= 4) break;
  }

  return drills;
}
