import type { TtsEngineId } from "./tts-catalog";

export type DialogueLevel = "A1" | "A2" | "B1" | "B2" | "C1" | "C2";

export type DialogueCategory = "daily" | "travel" | "work" | "social" | "pro";

export type DialogueSpeakerRole = "A" | "B";

export type DialogueMode = "listen" | "roleplay" | "shadowing";

export type DialoguePlaybackSpeed = "normal" | "slow" | "articulated";

export interface DialogueSpeaker {
  name: string;
  roleTr: string;
  gender: "F" | "M";
  /** Tercih edilen çevrimdışı Amerikan Piper nöral ses kimliği */
  preferredVoiceId: string;
}

export interface ConnectedSpeechTip {
  /** Yazılı biçim (ör. "want to") */
  written: string;
  /** Doğal Amerikan konuşma akışı (ör. "wanna") */
  spokenHint: string;
  /** Kısa Türkçe telaffuz / akış açıklaması */
  noteTr: string;
}

export interface DialogueTurn {
  id: string;
  speaker: DialogueSpeakerRole;
  en: string;
  tr: string;
  /** Tane tane (Thought Groups) nefes durakları */
  breathGroups: readonly string[];
  connectedSpeechTip?: ConnectedSpeechTip;
  keyExpression?: {
    en: string;
    tr: string;
  };
}

export interface DialogueTwist {
  id: string;
  /** Kısa Türkçe sürpriz başlığı (ör. "Yulaf sütü bitmiş") */
  labelTr: string;
  /** Akışın hangi noktada değiştiğini anlatan tek cümlelik özet */
  summaryTr: string;
  /** Standart diyalogdaki hangi tur indeksinden itibaren B Planına dallanılacağı (0-tabanlı) */
  triggerTurnIndex: number;
  /** triggerTurnIndex ve sonrasının yerini alan alternatif turlar */
  branchTurns: readonly DialogueTurn[];
  /** B Planına özel Amerikan kültür / çözüm notu */
  culturalNoteTr: string;
}

export interface DialogueScenario {
  id: string;
  level: DialogueLevel;
  category: DialogueCategory;
  titleTr: string;
  settingTr: string;
  durationSec: number;
  speakers: {
    A: DialogueSpeaker;
    B: DialogueSpeaker;
  };
  /** Rol Yap modunda kullanıcının varsayılan olarak üstleneceği gerçek rol (genellikle müşteri/yolcu/aday) */
  defaultUserRole: DialogueSpeakerRole;
  turns: readonly DialogueTurn[];
  culturalNoteTr: string;
  /** Opsiyonel "Sürpriz / B Planı" gerçek hayat kırılması */
  twist?: DialogueTwist;
}

export interface ResolvedSpeakerVoice {
  speaker: DialogueSpeakerRole;
  engine: TtsEngineId;
  /** Piper ses kimliği veya tarayıcı ses adı ("auto" olabilir) */
  voiceId: string;
  /** Kullanıcıya gösterilecek kısa temiz ses adı (ör. "Lessac", "Ryan", "Samantha") */
  displayName: string;
  /** Tarayıcı sesi tekse ton ayrımı için perde (varsayılan 1) */
  pitch: number;
  /** İkinci Piper sesi henüz indirilmediği için farklı cihaz sesine mi düşüldü? */
  isBrowserFallback: boolean;
}

export interface ResolvedDialogueVoicePair {
  A: ResolvedSpeakerVoice;
  B: ResolvedSpeakerVoice;
  /** İki konuşmacı gerçekten farklı ses kimliği / perde ile mi ayrıldı? */
  areDistinct: boolean;
  /** Kullanıcı Piper kullanıyorsa ama 2. Amerikan sesi henüz indirilmediyse önerilen ses */
  suggestedSecondPiperVoiceId: string | null;
}

export interface DialogueVoiceOverrides {
  /** Kullanıcı "auto" seçerse senaryonun kadın/erkek eşleştirmesi otomatik yapılır */
  voiceA: string;
  voiceB: string;
}

export interface DialogueScenarioRecord {
  completedListen: boolean;
  completedRoleplay: boolean;
  completedShadowing: boolean;
  /** Mikrofonla konuşmada alınan en iyi ortalama telaffuz puanı (0–100) */
  bestPronunciationScore: number | null;
  practiceCount: number;
  updatedAt: number;
}

export interface DialogueProgressSnapshot {
  version: 1;
  records: Record<string, DialogueScenarioRecord>;
  lastDialogueId: string | null;
}

export interface DialogueStats {
  totalScenarios: number;
  practicedCount: number;
  completedCount: number;
  roleplayCount: number;
  shadowingCount: number;
  avgPronunciationScore: number | null;
}

export interface DialogueLevelSummary {
  level: DialogueLevel;
  total: number;
  completed: number;
  practiced: number;
}

export const DIALOGUE_LEVEL_ORDER: readonly DialogueLevel[] = [
  "A1",
  "A2",
  "B1",
  "B2",
  "C1",
  "C2",
] as const;

export const DIALOGUE_CATEGORY_LABELS: Record<DialogueCategory, string> = {
  daily: "Günlük Yaşam",
  travel: "Seyahat",
  work: "İş & Kariyer",
  social: "Sosyal & Sohbet",
  pro: "Strateji & İleri",
};

export const DIALOGUE_LEVEL_META: Record<
  DialogueLevel,
  { labelTr: string; subtitleTr: string }
> = {
  A1: {
    labelTr: "Temel",
    subtitleTr: "Starbucks, McDonald's, Pizzacı, Dunkin', Walmart",
  },
  A2: {
    labelTr: "Günlük",
    subtitleTr: "Chipotle, Subway, Uber, Target, Otel Check-in",
  },
  B1: {
    labelTr: "Orta",
    subtitleTr: "Berber, Diner, CVS Eczane, Uçuş, TSA Güvenlik",
  },
  B2: {
    labelTr: "Orta-İleri",
    subtitleTr: "Daire, Oto servis, Mülakat, Araç kiralama, Urgent Care",
  },
  C1: {
    labelTr: "İleri",
    subtitleTr: "Terfi, Mimari, Geri bildirim, Pazarlık, DMV REAL ID",
  },
  C2: {
    labelTr: "Ustalık",
    subtitleTr: "Yönetim kurulu, Podcast, Sözleşme, Post-mortem, Fatura",
  },
};
