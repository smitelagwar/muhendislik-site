export type ListeningLevel = "A1" | "A2" | "B1" | "B2" | "C1" | "C2";

export type ListeningSkillId =
  | "self-correction"
  | "real-cause"
  | "contrast"
  | "negation-scope"
  | "condition-time"
  | "speaker-attitude"
  | "precision-detail";

export interface ListeningSentence {
  /** Doğal akışlı Amerikan İngilizcesi cümle (TTS ile cümle cümle seslendirilir) */
  en: string;
  /**
   * Ana dili İngilizce olan bir konuşmacının tane tane ve doğal okurken kullandığı
   * anlam ve nefes öbekleri (Thought Groups / Rhythm Groups).
   * Öbeklerin boşlukla birleştirilmiş hâli `en` metniyle birebir örtüşmelidir.
   */
  breathGroups: readonly string[];
  /** Cümlenin doğal Türkçe karşılığı (cevap sonrası transkriptte gösterilir) */
  tr: string;
}

export interface ListeningOption {
  /** Kullanıcıya gösterilen yakın anlamlı Türkçe seçenek */
  textTr: string;
  /** Öğretmen notu: Bu seçeneğin neden doğru ya da neden çeldirici olduğu */
  whyTr: string;
}

export interface ListeningPassage {
  id: string;
  level: ListeningLevel;
  topicTr: string;
  skill: ListeningSkillId;
  /** Dinlemeden önce isteğe bağlı açılabilecek odak ipucu (cevabı ele vermez) */
  listeningLensTr: string;
  /** 2–4 bağlantılı, doğal İngilizce cümle */
  sentences: readonly ListeningSentence[];
  /** Dinleme sonrası sorulan kavrama sorusu */
  questionTr: string;
  /** Tam olarak 3 adet birbirine yakın, özenle kurulmuş seçenek */
  options: readonly [ListeningOption, ListeningOption, ListeningOption];
  /** Doğru seçeneğin indeksi (0, 1 veya 2) */
  correctIndex: 0 | 1 | 2;
  /** Cevabı belirleyen kritik İngilizce parça (transkriptte vurgulanır) */
  keyEvidenceEn: string;
  /** Kısa, net öğretmen özeti */
  teacherNoteTr: string;
}

export interface ListeningLevelMeta {
  level: ListeningLevel;
  titleTr: string;
  subtitleTr: string;
}

export const LISTENING_LEVEL_ORDER: readonly ListeningLevel[] = [
  "A1",
  "A2",
  "B1",
  "B2",
  "C1",
  "C2",
] as const;

export const LISTENING_LEVEL_META: Record<ListeningLevel, ListeningLevelMeta> = {
  A1: {
    level: "A1",
    titleTr: "Temel",
    subtitleTr: "Kafe, market, otobüs, saatler ve günlük ev işleri",
  },
  A2: {
    level: "A2",
    titleTr: "Günlük",
    subtitleTr: "Kısa planlar, randevular, alışveriş ve ulaşım",
  },
  B1: {
    level: "B1",
    titleTr: "Orta",
    subtitleTr: "İş yeri, kira, seyahat, sağlık ve iade kuralları",
  },
  B2: {
    level: "B2",
    titleTr: "Orta-İleri",
    subtitleTr: "Şehir projeleri, bütçe kararları, haber ve analiz",
  },
  C1: {
    level: "C1",
    titleTr: "İleri",
    subtitleTr: "Akademik eleştiri, politika, hukuk ve ince ayrıntılar",
  },
  C2: {
    level: "C2",
    titleTr: "Ustalık",
    subtitleTr: "Örtülü ima, paradoks ve incelikli analiz",
  },
};

export const LISTENING_SKILL_LABELS: Record<ListeningSkillId, string> = {
  "self-correction": "Fikir Değiştirme",
  "real-cause": "Asıl Neden",
  contrast: "Zıtlık ve Denge",
  "negation-scope": "İstisna ve Sınır",
  "condition-time": "Koşul ve Zaman",
  "speaker-attitude": "Tutum ve İma",
  "precision-detail": "Ayrıntı Kesinliği",
};
