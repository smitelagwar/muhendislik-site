/**
 * “Türkçe Beyin” Tuzak Avcısı — Turklish Dedektörü
 *
 * İki entegre motor:
 *  1. Av Modu (45 küratörlü Turklish vakası · 8 ana aktarım kategorisi):
 *     Bozuk cümlede hatalı kelimeyi/öbeği tıkla -> doğru İngilizce karşılığı seç ->
 *     Türkçe beynin neden bu hatayı ürettiğini ve 2 ek doğal örneği gör.
 *  2. Serbest Cümle Tarayıcı (45 çevrimdışı kural):
 *     Kullanıcının yazdığı herhangi bir İngilizce cümledeki Türkçe kaynaklı kalıp
 *     hatalarını anında yakalar, altını çizer ve doğal İngilizce öneri üretir.
 */

export type TurklishCategoryId =
  | "extra-preposition"
  | "wrong-verb"
  | "to-be-trap"
  | "uncountable"
  | "tense-bridge"
  | "clause-order"
  | "adjective-adverb"
  | "agreement-pronoun";

export interface TurklishCategoryMeta {
  id: TurklishCategoryId;
  labelTr: string;
  shortTr: string;
}

export const TURKLISH_CATEGORIES: readonly TurklishCategoryMeta[] = [
  { id: "extra-preposition", labelTr: "Fazla / Eksik Edat", shortTr: "Edat" },
  { id: "wrong-verb", labelTr: "Birebir Çeviri Fiil", shortTr: "Fiil" },
  { id: "to-be-trap", labelTr: "Gizli “to be” Tuzağı", shortTr: "To Be" },
  { id: "uncountable", labelTr: "Sayılamayan İsimler", shortTr: "İsimler" },
  { id: "tense-bridge", labelTr: "Türkçe Zaman Kayması", shortTr: "Zaman" },
  { id: "clause-order", labelTr: "Bağlaç & Yapı", shortTr: "Bağlaç" },
  { id: "adjective-adverb", labelTr: "Sıfat & Zarf", shortTr: "Sıfat/Zarf" },
  { id: "agreement-pronoun", labelTr: "Uyum & Kalıp", shortTr: "Uyum" },
] as const;

export interface TurklishCase {
  id: string;
  level: "A1" | "A2" | "B1" | "B2" | "C1";
  category: TurklishCategoryId;
  /** Tıklanabilir kelime/öbek token dizisi */
  brokenTokens: string[];
  /** Hatalı token indeks(ler)i */
  culpritIndices: number[];
  /** Bozuk cümle (brokenTokens birleşimiyle birebir eşleşir) */
  brokenEn: string;
  /** Doğal İngilizce düzeltme */
  correctEn: string;
  /** Düzeltilen kritik vurgu */
  highlightCorrect: string;
  /** Türkçe anlamı */
  meaningTr: string;
  /** Hatalı kısım yakalandıktan sonra 3 düzeltme seçeneği */
  fixChoices: [string, string, string];
  correctFixIndex: 0 | 1 | 2;
  /** Türkçe beyin haritası: neden bu hatayı yaptık? */
  turkishBrainTr: string;
  /** İngilizce ana kural */
  nativeRuleTr: string;
  /** Aynı aileden 2 bonus örnek */
  bonusExamples: { en: string; tr: string }[];
}

export const TURKLISH_CASES: TurklishCase[] = [
  // ── 1. FAZLA / EKSİK EDAT (6) ──
  {
    id: "tk-prep-01",
    level: "A2",
    category: "extra-preposition",
    brokenTokens: ["We", "discussed", "about", "the", "new", "budget", "yesterday."],
    culpritIndices: [2],
    brokenEn: "We discussed about the new budget yesterday.",
    correctEn: "We discussed the new budget yesterday.",
    highlightCorrect: "discussed the new budget",
    meaningTr: "Dün yeni bütçe hakkında tartıştık.",
    fixChoices: [
      "discussed the new budget",
      "discussed on the new budget",
      "discussed with the new budget",
    ],
    correctFixIndex: 0,
    turkishBrainTr:
      "Türkçede 'bütçe HAKKINDA tartıştık' dediğimiz için beyin 'discuss' fiiline refleks olarak 'about' ekler.",
    nativeRuleTr:
      "'discuss' geçişli (transitive) bir fiildir; 'about' anlamı zaten fiilin içindedir. 'talk about' ama 'discuss Ø'!",
    bonusExamples: [
      {
        en: "Let's discuss the schedule after lunch.",
        tr: "Öğle yemeğinden sonra programı konuşalım.",
      },
      {
        en: "They rarely discuss politics at work.",
        tr: "İşte nadiren siyaset konuşurlar.",
      },
    ],
  },
  {
    id: "tk-prep-02",
    level: "A2",
    category: "extra-preposition",
    brokenTokens: ["My", "cousin", "married", "with", "a", "cardiologist", "last", "June."],
    culpritIndices: [3],
    brokenEn: "My cousin married with a cardiologist last June.",
    correctEn: "My cousin married a cardiologist last June.",
    highlightCorrect: "married a cardiologist",
    meaningTr: "Kuzenim geçen haziranda bir kardiyologla evlendi.",
    fixChoices: [
      "married a cardiologist",
      "married to a cardiologist",
      "married by a cardiologist",
    ],
    correctFixIndex: 0,
    turkishBrainTr:
      "Türkçede 'biriYLE evlenmek' (-le/-la) kullandığımız için İngilizcede 'marry with' söyleme refleksi doğar.",
    nativeRuleTr:
      "Fiil olarak 'marry someone' (edatsız!). Sıfat kalıbında ise 'be/get married TO someone' ('with' değil!).",
    bonusExamples: [
      {
        en: "She married her university classmate.",
        tr: "Üniversite sınıf arkadaşıyla evlendi.",
      },
      {
        en: "He has been married to Elena for ten years.",
        tr: "On yıldır Elena ile evli.",
      },
    ],
  },
  {
    id: "tk-prep-03",
    level: "A1",
    category: "extra-preposition",
    brokenTokens: ["I", "always", "listen", "jazz", "music", "while", "cooking."],
    culpritIndices: [2],
    brokenEn: "I always listen jazz music while cooking.",
    correctEn: "I always listen to jazz music while cooking.",
    highlightCorrect: "listen to jazz music",
    meaningTr: "Yemek yaparken hep caz müziği dinlerim.",
    fixChoices: [
      "listen to jazz music",
      "listen at jazz music",
      "listen for jazz music",
    ],
    correctFixIndex: 0,
    turkishBrainTr:
      "Türkçede 'müzik dinlemek' edatsız olduğu için İngilizcede 'to' edatını yutmak en yaygın A1–B1 hatasıdır.",
    nativeRuleTr:
      "Bir şeye kulak veriyorsan 'listen' tek başına kalmaz; mutlaka 'listen TO + nesne' alır.",
    bonusExamples: [
      {
        en: "Are you listening to me?",
        tr: "Beni dinliyor musun?",
      },
      {
        en: "She listens to podcasts on the train.",
        tr: "Trende podcast dinler.",
      },
    ],
  },
  {
    id: "tk-prep-04",
    level: "B1",
    category: "extra-preposition",
    brokenTokens: ["Please", "explain", "me", "why", "the", "server", "crashed."],
    culpritIndices: [1, 2],
    brokenEn: "Please explain me why the server crashed.",
    correctEn: "Please explain to me why the server crashed.",
    highlightCorrect: "explain to me",
    meaningTr: "Lütfen bana sunucunun neden çöktüğünü açıkla.",
    fixChoices: [
      "explain to me",
      "explain for me",
      "explain at me",
    ],
    correctFixIndex: 0,
    turkishBrainTr:
      "'Tell me' ve 'show me' edatsız çalıştığı için beyin 'explain me' kalıbını da aynı sanır.",
    nativeRuleTr:
      "'explain', 'suggest' ve 'describe' fiillerinden sonra doğrudan kişi gelmez: 'explain something TO someone' veya 'explain TO me why...'.",
    bonusExamples: [
      {
        en: "Could you explain this rule to the new intern?",
        tr: "Bu kuralı yeni stajyere açıklayabilir misin?",
      },
      {
        en: "He explained to us how the pricing works.",
        tr: "Fiyatlandırmanın nasıl işlediğini bize açıkladı.",
      },
    ],
  },
  {
    id: "tk-prep-05",
    level: "A2",
    category: "extra-preposition",
    brokenTokens: ["When", "she", "entered", "to", "the", "hall,", "everyone", "clapped."],
    culpritIndices: [3],
    brokenEn: "When she entered to the hall, everyone clapped.",
    correctEn: "When she entered the hall, everyone clapped.",
    highlightCorrect: "entered the hall",
    meaningTr: "Salona girdiğinde herkes alkışladı.",
    fixChoices: [
      "entered the hall",
      "entered into the hall",
      "entered at the hall",
    ],
    correctFixIndex: 0,
    turkishBrainTr:
      "Türkçede 'salonA girmek' (-e/-a yönelme eki) olduğu için 'enter' fiiline 'to' eklenir.",
    nativeRuleTr:
      "Fiziksel bir mekana girerken 'enter + yer' edatsız kullanılır ('go into the hall' ama 'enter the hall').",
    bonusExamples: [
      {
        en: "Knock before you enter the studio.",
        tr: "Stüdyoya girmeden önce kapıyı çal.",
      },
      {
        en: "We entered the museum through the east gate.",
        tr: "Müzeye doğu kapısından girdik.",
      },
    ],
  },
  {
    id: "tk-prep-06",
    level: "B1",
    category: "extra-preposition",
    brokenTokens: ["Our", "final", "decision", "depends", "of", "the", "client's", "feedback."],
    culpritIndices: [4],
    brokenEn: "Our final decision depends of the client's feedback.",
    correctEn: "Our final decision depends on the client's feedback.",
    highlightCorrect: "depends on",
    meaningTr: "Nihai kararımız müşterinin geri bildirimine bağlı.",
    fixChoices: [
      "depends on",
      "depends from",
      "depends to",
    ],
    correctFixIndex: 0,
    turkishBrainTr:
      "Türkçedeki '-e bağlı' veya Fransızca/genel çağrışım nedeniyle 'depend' yanlış edatlarla eşleştirilir.",
    nativeRuleTr:
      "'depend' ve 'rely' fiilleri İngilizcede daima 'ON' edatıyla sabit eşdizim kurar: 'depend on'.",
    bonusExamples: [
      {
        en: "It depends on the weather tomorrow.",
        tr: "Yarınki havaya bağlı.",
      },
      {
        en: "Success depends on consistent daily practice.",
        tr: "Başarı düzenli günlük pratiğe bağlıdır.",
      },
    ],
  },

  // ── 2. BİREBİR ÇEVİRİ FİİL (5) ──
  {
    id: "tk-verb-01",
    level: "A1",
    category: "wrong-verb",
    brokenTokens: ["Could", "you", "open", "the", "light?", "It's", "getting", "dark."],
    culpritIndices: [2],
    brokenEn: "Could you open the light? It's getting dark.",
    correctEn: "Could you turn on the light? It's getting dark.",
    highlightCorrect: "turn on the light",
    meaningTr: "Işığı açabilir misin? Hava kararıyor.",
    fixChoices: [
      "turn on the light",
      "start the light",
      "push the light",
    ],
    correctFixIndex: 0,
    turkishBrainTr:
      "Türkçede hem kapı hem ışık hem televizyon 'açılır/kapatılır'. İngilizcede ise elektrikli cihazlar 'open/close' edilmez!",
    nativeRuleTr:
      "Kapı/pencere/kutu: 'open / close'. Işık/TV/bilgisayar/klima: 'turn on / turn off' (veya 'switch on / switch off').",
    bonusExamples: [
      {
        en: "Don't forget to turn off the oven.",
        tr: "Fırını kapatmayı unutma.",
      },
      {
        en: "She switched on the desk lamp and started reading.",
        tr: "Masa lambasını açıp okumaya başladı.",
      },
    ],
  },
  {
    id: "tk-verb-02",
    level: "A2",
    category: "wrong-verb",
    brokenTokens: ["Let's", "make", "a", "photo", "in", "front", "of", "the", "bridge."],
    culpritIndices: [1],
    brokenEn: "Let's make a photo in front of the bridge.",
    correctEn: "Let's take a photo in front of the bridge.",
    highlightCorrect: "take a photo",
    meaningTr: "Köprünün önünde bir fotoğraf çekelim.",
    fixChoices: [
      "take a photo",
      "do a photo",
      "pull a photo",
    ],
    correctFixIndex: 0,
    turkishBrainTr:
      "Genel eylem fiili olarak 'make' fazla geniş kullanılır; oysa İngilizcede fotoğraf 'alınır' ('take').",
    nativeRuleTr:
      "Sabit eşdizim: 'take a photo / take a picture / take a screenshot'.",
    bonusExamples: [
      {
        en: "Could you take a quick picture of us?",
        tr: "Bizi hızlıca bir kare çekebilir misin?",
      },
      {
        en: "He took dozens of photos during the hike.",
        tr: "Yürüyüş boyunca onlarca fotoğraf çekti.",
      },
    ],
  },
  {
    id: "tk-verb-03",
    level: "A2",
    category: "wrong-verb",
    brokenTokens: ["I", "have", "to", "enter", "an", "important", "exam", "on", "Monday."],
    culpritIndices: [3],
    brokenEn: "I have to enter an important exam on Monday.",
    correctEn: "I have to take an important exam on Monday.",
    highlightCorrect: "take an important exam",
    meaningTr: "Pazartesi önemli bir sınava girmem gerekiyor.",
    fixChoices: [
      "take an important exam",
      "join an important exam",
      "make an important exam",
    ],
    correctFixIndex: 0,
    turkishBrainTr:
      "Türkçede 'sınava GİRMEK' dediğimiz için kelime kelime 'enter an exam' çevirisi yapılır.",
    nativeRuleTr:
      "İngilizcede sınava girilmez, sınav 'alınır/oturulur': 'take an exam' (US/UK) veya 'sit an exam' (UK).",
    bonusExamples: [
      {
        en: "She is taking her driving test next Tuesday.",
        tr: "Gelecek salı ehliyet sınavına giriyor.",
      },
      {
        en: "Thousands of students sit the national exam each June.",
        tr: "Her haziran binlerce öğrenci ulusal sınava girer.",
      },
    ],
  },
  {
    id: "tk-verb-04",
    level: "B1",
    category: "wrong-verb",
    brokenTokens: ["He", "works", "hard", "to", "win", "enough", "money", "for", "college."],
    culpritIndices: [4],
    brokenEn: "He works hard to win enough money for college.",
    correctEn: "He works hard to earn enough money for college.",
    highlightCorrect: "earn enough money",
    meaningTr: "Üniversite için yeterince para kazanmak adına çok çalışıyor.",
    fixChoices: [
      "earn enough money",
      "gain enough money",
      "catch enough money",
    ],
    correctFixIndex: 0,
    turkishBrainTr:
      "Türkçede hem piyangodan hem maaştan 'para KAZANMAK' tek fiildir; İngilizcede şans ile emek ayrılır!",
    nativeRuleTr:
      "Piyango/yarışma: 'win money'. Çalışarak maaş/gelir elde etmek: 'earn money' veya 'make money'.",
    bonusExamples: [
      {
        en: "She earns a steady income as a freelance illustrator.",
        tr: "Serbest illüstratör olarak düzenli gelir kazanıyor.",
      },
      {
        en: "They won a small prize in the design contest.",
        tr: "Tasarım yarışmasında küçük bir ödül kazandılar.",
      },
    ],
  },
  {
    id: "tk-verb-05",
    level: "A2",
    category: "wrong-verb",
    brokenTokens: ["Can", "you", "say", "me", "where", "the", "nearest", "pharmacy", "is?"],
    culpritIndices: [2],
    brokenEn: "Can you say me where the nearest pharmacy is?",
    correctEn: "Can you tell me where the nearest pharmacy is?",
    highlightCorrect: "tell me",
    meaningTr: "Bana en yakın eczanenin nerede olduğunu söyleyebilir misin?",
    fixChoices: [
      "tell me",
      "speak me",
      "talk me",
    ],
    correctFixIndex: 0,
    turkishBrainTr:
      "Türkçede 'bana söyle' tek fiille ('söylemek') kurulur; İngilizcede 'say' ve 'tell' farklı gramer ister.",
    nativeRuleTr:
      "'tell + kişi' ('tell me / tell him'). 'say' doğrudan kişi almaz; kişi ekleyeceksen 'say TO me' gerekir.",
    bonusExamples: [
      {
        en: "She told me the meeting was moved to Friday.",
        tr: "Bana toplantının cumaya alındığını söyledi.",
      },
      {
        en: "He said that he would call back soon.",
        tr: "Yakında geri arayacağını söyledi.",
      },
    ],
  },

  // ── 3. GİZLİ “TO BE” TUZAĞI (4) ──
  {
    id: "tk-be-01",
    level: "A2",
    category: "to-be-trap",
    brokenTokens: ["I", "am", "completely", "agree", "with", "your", "suggestion."],
    culpritIndices: [1],
    brokenEn: "I am completely agree with your suggestion.",
    correctEn: "I completely agree with your suggestion.",
    highlightCorrect: "I completely agree",
    meaningTr: "Önerine tamamen katılıyorum.",
    fixChoices: [
      "I completely agree",
      "I am agreeing",
      "I do am agree",
    ],
    correctFixIndex: 0,
    turkishBrainTr:
      "Türkçede 'aynı fikirDEYİM' (-yım ek-fiili) yüzünden beyin 'agree' kelimesini sıfat sanıp başına 'am' koyar.",
    nativeRuleTr:
      "'agree' sıfat değil, normal bir EYLEM FİİLİDİR! Başına 'am/is/are' almaz: 'I agree / I don't agree / Do you agree?'.",
    bonusExamples: [
      {
        en: "Do you agree with the committee's decision?",
        tr: "Komitenin kararına katılıyor musun?",
      },
      {
        en: "Most doctors agree that sleep is crucial.",
        tr: "Çoğu doktor uykunun hayati olduğuna katılır.",
      },
    ],
  },
  {
    id: "tk-be-02",
    level: "A2",
    category: "to-be-trap",
    brokenTokens: ["My", "grandmother", "was", "borned", "in", "a", "small", "coastal", "town."],
    culpritIndices: [3],
    brokenEn: "My grandmother was borned in a small coastal town.",
    correctEn: "My grandmother was born in a small coastal town.",
    highlightCorrect: "was born",
    meaningTr: "Anneannem küçük bir sahil kasabasında doğdu.",
    fixChoices: [
      "was born",
      "borned",
      "has borned",
    ],
    correctFixIndex: 0,
    turkishBrainTr:
      "Geçmiş zaman refleksiyle 'born' kelimesine fazladan '-ed' eklenir — oysa 'born' zaten 'bear' fiilinin V3 halidir!",
    nativeRuleTr:
      "İngilizcede 'borned' diye bir kelime yoktur. Doğum her zaman edilgen 'was/were born' ile anlatılır.",
    bonusExamples: [
      {
        en: "Where were you born?",
        tr: "Nerede doğdun?",
      },
      {
        en: "Their twins were born in early April.",
        tr: "İkizleri nisan başında doğdu.",
      },
    ],
  },
  {
    id: "tk-be-03",
    level: "A2",
    category: "to-be-trap",
    brokenTokens: ["This", "vintage", "camera", "is", "belong", "to", "my", "uncle."],
    culpritIndices: [3, 4],
    brokenEn: "This vintage camera is belong to my uncle.",
    correctEn: "This vintage camera belongs to my uncle.",
    highlightCorrect: "belongs to",
    meaningTr: "Bu eski fotoğraf makinesi amcama ait.",
    fixChoices: [
      "belongs to",
      "is belonging to",
      "belong to",
    ],
    correctFixIndex: 0,
    turkishBrainTr:
      "Türkçede 'amcama AİT(tir)' isim/sıfat cümlesi olduğu için İngilizcede 'is belong' kalıbı üretilir.",
    nativeRuleTr:
      "'belong' bir durum fiilidir (stative verb): başına 'is' almaz ve '-ing' ile kullanılmaz → 'belongs to'.",
    bonusExamples: [
      {
        en: "Does this scarf belong to anyone here?",
        tr: "Bu atkı burada birine mi ait?",
      },
      {
        en: "Those keys belong to the studio manager.",
        tr: "O anahtarlar stüdyo yöneticisine ait.",
      },
    ],
  },
  {
    id: "tk-be-04",
    level: "B1",
    category: "to-be-trap",
    brokenTokens: ["It", "is", "depend", "on", "how", "many", "guests", "confirm."],
    culpritIndices: [1, 2],
    brokenEn: "It is depend on how many guests confirm.",
    correctEn: "It depends on how many guests confirm.",
    highlightCorrect: "It depends on",
    meaningTr: "Kaç misafirin onay vereceğine bağlı.",
    fixChoices: [
      "It depends on",
      "It is depending on",
      "It depend on",
    ],
    correctFixIndex: 0,
    turkishBrainTr:
      "Türkçede 'bağlı(dır)' sıfat olduğu için İngilizcede 'is depend' deme eğilimi çok güçlüdür.",
    nativeRuleTr:
      "'depend' fiildir ('It depends on...'). Sıfat kullanmak istersen 'It is dependent on...' dersin.",
    bonusExamples: [
      {
        en: "That depends on your schedule.",
        tr: "Bu senin programına bağlı.",
      },
      {
        en: "Everything depends on the final test results.",
        tr: "Her şey son test sonuçlarına bağlı.",
      },
    ],
  },

  // ── 4. SAYILAMAYAN İSİMLER (5) ──
  {
    id: "tk-unc-01",
    level: "A2",
    category: "uncountable",
    brokenTokens: ["Thank", "you", "for", "sending", "all", "those", "useful", "informations."],
    culpritIndices: [7],
    brokenEn: "Thank you for sending all those useful informations.",
    correctEn: "Thank you for sending all that useful information.",
    highlightCorrect: "useful information",
    meaningTr: "Tüm o faydalı bilgileri gönderdiğin için teşekkürler.",
    fixChoices: [
      "useful information",
      "useful informationes",
      "a useful information",
    ],
    correctFixIndex: 0,
    turkishBrainTr:
      "Türkçede 'bilgi → bilgiler' rahatça çoğul yapılır; İngilizcede 'information' kütle isimdir ve asla '-s' almaz!",
    nativeRuleTr:
      "'information', 'advice', 'equipment', 'furniture', 'luggage' sayılamaz: çoğul '-s' ve 'a/an' almazlar. Tekil için 'a piece of information' kullanılır.",
    bonusExamples: [
      {
        en: "We need more information before making a decision.",
        tr: "Karar vermeden önce daha fazla bilgiye ihtiyacımız var.",
      },
      {
        en: "Here is a helpful piece of information.",
        tr: "İşte faydalı bir bilgi.",
      },
    ],
  },
  {
    id: "tk-unc-02",
    level: "B1",
    category: "uncountable",
    brokenTokens: ["My", "mentor", "gave", "me", "an", "excellent", "advice", "before", "the", "interview."],
    culpritIndices: [4, 5, 6],
    brokenEn: "My mentor gave me an excellent advice before the interview.",
    correctEn: "My mentor gave me excellent advice before the interview.",
    highlightCorrect: "excellent advice",
    meaningTr: "Mentorum mülakattan önce bana harika bir tavsiye verdi.",
    fixChoices: [
      "excellent advice",
      "excellent advices",
      "many excellent advice",
    ],
    correctFixIndex: 0,
    turkishBrainTr:
      "Türkçede 'harika BİR tavsiye' dediğimiz için 'an advice' kulağa doğal gelir ama İngilizcede yanlıştır.",
    nativeRuleTr:
      "'advice' sayılamaz! 'an advice' yerine 'some advice', 'excellent advice' veya 'a piece of advice' kullan.",
    bonusExamples: [
      {
        en: "Let me give you a piece of advice.",
        tr: "Sana bir tavsiye vereyim.",
      },
      {
        en: "She always offers practical advice.",
        tr: "Her zaman pratik tavsiyeler sunar.",
      },
    ],
  },
  {
    id: "tk-unc-03",
    level: "B1",
    category: "uncountable",
    brokenTokens: ["The", "lab", "ordered", "new", "equipments", "for", "the", "chemistry", "wing."],
    culpritIndices: [4],
    brokenEn: "The lab ordered new equipments for the chemistry wing.",
    correctEn: "The lab ordered new equipment for the chemistry wing.",
    highlightCorrect: "new equipment",
    meaningTr: "Laboratuvar kimya kanadı için yeni ekipmanlar sipariş etti.",
    fixChoices: [
      "new equipment",
      "a new equipment",
      "many equipments",
    ],
    correctFixIndex: 0,
    turkishBrainTr:
      "Türkçede 'ekipmanlar' ve 'mobilyalar' çoğul kullanılır; İngilizcede her ikisi de tekil sayılamayan isimdir.",
    nativeRuleTr:
      "'equipment' ve 'furniture' asla '-s' almaz. Saymak istersen 'pieces of equipment' / 'items of furniture' dersin.",
    bonusExamples: [
      {
        en: "Safety equipment must be checked daily.",
        tr: "Güvenlik ekipmanı her gün kontrol edilmelidir.",
      },
      {
        en: "All the office furniture arrived on Friday.",
        tr: "Tüm ofis mobilyaları cuma günü geldi.",
      },
    ],
  },
  {
    id: "tk-unc-04",
    level: "B1",
    category: "uncountable",
    brokenTokens: ["There", "were", "less", "people", "at", "the", "concert", "than", "expected."],
    culpritIndices: [2],
    brokenEn: "There were less people at the concert than expected.",
    correctEn: "There were fewer people at the concert than expected.",
    highlightCorrect: "fewer people",
    meaningTr: "Konserde beklenenden daha az insan vardı.",
    fixChoices: [
      "fewer people",
      "lesser people",
      "fewest people",
    ],
    correctFixIndex: 0,
    turkishBrainTr:
      "Türkçede hem su hem insan için tek kelime ('daha az') kullanılır; İngilizcede sayılabilir/sayılamaz ayrımı vardır.",
    nativeRuleTr:
      "Sayılabilen çoğul isimler: 'fewer' ('fewer people / fewer mistakes'). Sayılamayanlar: 'less' ('less water / less time').",
    bonusExamples: [
      {
        en: "This version has far fewer bugs.",
        tr: "Bu sürümde çok daha az hata var.",
      },
      {
        en: "We have less time than we thought.",
        tr: "Sandığımızdan daha az zamanımız var.",
      },
    ],
  },
  {
    id: "tk-unc-05",
    level: "A2",
    category: "uncountable",
    brokenTokens: ["That", "is", "a", "very", "good", "news", "for", "the", "whole", "team!"],
    culpritIndices: [2],
    brokenEn: "That is a very good news for the whole team!",
    correctEn: "That is very good news for the whole team!",
    highlightCorrect: "very good news",
    meaningTr: "Bu bütün ekip için çok iyi bir haber!",
    fixChoices: [
      "very good news",
      "very good newses",
      "many good news",
    ],
    correctFixIndex: 0,
    turkishBrainTr:
      "Türkçede 'çok iyi BİR haber' dediğimiz için 'a good news' refleksi çalışır.",
    nativeRuleTr:
      "'news' sonu '-s' ile bitse de tekil ve sayılamazdır: 'a news' olmaz; 'good news' veya 'a piece of good news' de!",
    bonusExamples: [
      {
        en: "No news is good news.",
        tr: "Haber olmaması iyi haberdir.",
      },
      {
        en: "The news was announced at noon.",
        tr: "Haber öğlen duyuruldu.",
      },
    ],
  },

  // ── 5. TÜRKÇE ZAMAN KAYMASI (5) ──
  {
    id: "tk-tense-01",
    level: "B1",
    category: "tense-bridge",
    brokenTokens: ["I", "live", "in", "Izmir", "since", "five", "years."],
    culpritIndices: [1, 4],
    brokenEn: "I live in Izmir since five years.",
    correctEn: "I have lived in Izmir for five years.",
    highlightCorrect: "have lived...for five years",
    meaningTr: "Beş yıldır İzmir'de yaşıyorum.",
    fixChoices: [
      "have lived ... for five years",
      "am living ... since five years",
      "lived ... since five years",
    ],
    correctFixIndex: 0,
    turkishBrainTr:
      "Türkçede 'beş yıldır yaşıyorum' şimdiki zamanla kurulur; ayrıca 'since' ile 'for' sıkça karıştırılır.",
    nativeRuleTr:
      "Geçmişte başlayıp hâlâ süren durumlar için Present Perfect ('have lived') + süre uzunluğu için 'FOR' ('for five years'), başlangıç noktası için 'SINCE' ('since 2021')!",
    bonusExamples: [
      {
        en: "She has worked at that studio for six years.",
        tr: "Altı yıldır o stüdyoda çalışıyor.",
      },
      {
        en: "We have known each other since high school.",
        tr: "Liseden beri birbirimizi tanıyoruz.",
      },
    ],
  },
  {
    id: "tk-tense-02",
    level: "A2",
    category: "tense-bridge",
    brokenTokens: ["When", "I", "will", "arrive", "at", "the", "airport,", "I'll", "text", "you."],
    culpritIndices: [2],
    brokenEn: "When I will arrive at the airport, I'll text you.",
    correctEn: "When I arrive at the airport, I'll text you.",
    highlightCorrect: "When I arrive",
    meaningTr: "Havalimanına vardığımda sana mesaj atacağım.",
    fixChoices: [
      "When I arrive",
      "When I am arriving",
      "When I would arrive",
    ],
    correctFixIndex: 0,
    turkishBrainTr:
      "Gelecekten bahsettiğimiz için iki tarafa da 'will' koyma dürtüsü oluşur.",
    nativeRuleTr:
      "Zaman bağlaçlarının ('when, as soon as, before, after, until, if') içine ASLA 'will' girmez; Present Simple kullanılır!",
    bonusExamples: [
      {
        en: "Call me as soon as the train reaches the station.",
        tr: "Tren istasyona ulaşır ulaşmaz beni ara.",
      },
      {
        en: "We won't start until everyone gets here.",
        tr: "Herkes buraya gelene kadar başlamayacağız.",
      },
    ],
  },
  {
    id: "tk-tense-03",
    level: "A1",
    category: "tense-bridge",
    brokenTokens: ["She", "didn't", "went", "to", "the", "conference", "last", "week."],
    culpritIndices: [2],
    brokenEn: "She didn't went to the conference last week.",
    correctEn: "She didn't go to the conference last week.",
    highlightCorrect: "didn't go",
    meaningTr: "Geçen hafta konferansa gitmedi.",
    fixChoices: [
      "didn't go",
      "didn't gone",
      "wasn't went",
    ],
    correctFixIndex: 0,
    turkishBrainTr:
      "Cümle geçmiş zaman olduğu için beyin hem 'didn't' hem 'went' ile geçmişi iki kez işaretlemek ister.",
    nativeRuleTr:
      "'did / didn't' geçmiş zaman yükünü tek başına taşır; arkasındaki ana fiil her zaman yalın (V1: 'go') döner.",
    bonusExamples: [
      {
        en: "Did you see the documentary last night?",
        tr: "Dün gece belgeseli izledin mi?",
      },
      {
        en: "He didn't buy the tickets in time.",
        tr: "Biletleri zamanında almadı.",
      },
    ],
  },
  {
    id: "tk-tense-04",
    level: "B1",
    category: "tense-bridge",
    brokenTokens: ["I", "have", "visited", "Lisbon", "two", "years", "ago."],
    culpritIndices: [1, 2],
    brokenEn: "I have visited Lisbon two years ago.",
    correctEn: "I visited Lisbon two years ago.",
    highlightCorrect: "visited...two years ago",
    meaningTr: "İki yıl önce Lizbon'u ziyaret ettim.",
    fixChoices: [
      "visited ... two years ago",
      "had visited ... two years ago",
      "was visiting ... two years ago",
    ],
    correctFixIndex: 0,
    turkishBrainTr:
      "'Ziyaret ettim' deneyimi anlatıldığı için Present Perfect seçilir ama cümle sonuna kapalı geçmiş zaman ('ago') eklenir.",
    nativeRuleTr:
      "'yesterday, last year, in 2019, ... ago' gibi bitmiş geçmiş zaman işaretleri Present Perfect ile YAN YANA GELEMEZ → Past Simple!",
    bonusExamples: [
      {
        en: "I have visited Lisbon twice. (ne zaman belli değil)",
        tr: "Lizbon'u iki kez ziyaret ettim.",
      },
      {
        en: "We moved to this neighborhood in 2022.",
        tr: "Bu mahalleye 2022'de taşındık.",
      },
    ],
  },
  {
    id: "tk-tense-05",
    level: "B2",
    category: "tense-bridge",
    brokenTokens: ["I", "am", "knowing", "her", "since", "our", "first", "project."],
    culpritIndices: [1, 2],
    brokenEn: "I am knowing her since our first project.",
    correctEn: "I have known her since our first project.",
    highlightCorrect: "have known",
    meaningTr: "İlk projemizden beri onu tanıyorum.",
    fixChoices: [
      "have known",
      "have been knowing",
      "know",
    ],
    correctFixIndex: 0,
    turkishBrainTr:
      "Türkçede 'tanıYORUM' (-yor eki) olduğu için İngilizcede de '-ing' ekleme dürtüsü oluşur.",
    nativeRuleTr:
      "'know, believe, own, understand, prefer' durum fiilleridir (stative verbs); '-ing' almazlar → 'have known'.",
    bonusExamples: [
      {
        en: "How long have you owned this bike?",
        tr: "Bu bisiklete ne zamandır sahipsin?",
      },
      {
        en: "I have understood the nuance now.",
        tr: "Artık nüansı anladım.",
      },
    ],
  },

  // ── 6. BAĞLAÇ & YAPI (5) ──
  {
    id: "tk-cls-01",
    level: "B1",
    category: "clause-order",
    brokenTokens: ["Although", "it", "was", "raining", "heavily,", "but", "we", "walked", "home."],
    culpritIndices: [5],
    brokenEn: "Although it was raining heavily, but we walked home.",
    correctEn: "Although it was raining heavily, we walked home.",
    highlightCorrect: "Although..., we walked",
    meaningTr: "Şiddetli yağmur yağmasına rağmen eve yürüdük.",
    fixChoices: [
      "we walked home",
      "however we walked home",
      "yet but we walked home",
    ],
    correctFixIndex: 0,
    turkishBrainTr:
      "Türkçede bazen 'Her ne kadar yağsa da AMA yürüdük' gibi çift zıtlık hissi taşırız.",
    nativeRuleTr:
      "İngilizcede tek cümlede iki zıtlık bağlacı üst üste binmez: Ya 'Although ..., ...' ya da '..., but ...' seç!",
    bonusExamples: [
      {
        en: "Although the ticket was pricey, the concert was worth it.",
        tr: "Bilet pahalı olsa da konsere değdi.",
      },
      {
        en: "The ticket was pricey, but the concert was worth it.",
        tr: "Bilet pahalıydı ama konsere değdi.",
      },
    ],
  },
  {
    id: "tk-cls-02",
    level: "B1",
    category: "clause-order",
    brokenTokens: ["Despite", "of", "the", "heavy", "traffic,", "we", "arrived", "on", "time."],
    culpritIndices: [1],
    brokenEn: "Despite of the heavy traffic, we arrived on time.",
    correctEn: "Despite the heavy traffic, we arrived on time.",
    highlightCorrect: "Despite the heavy traffic",
    meaningTr: "Yoğun trafiğe rağmen zamanında vardık.",
    fixChoices: [
      "Despite the heavy traffic",
      "Despite that the heavy traffic",
      "Although the heavy traffic",
    ],
    correctFixIndex: 0,
    turkishBrainTr:
      "'in spite OF' ile 'despite' zihinde birbirine karışıp 'despite of' melezi üretilir.",
    nativeRuleTr:
      "Altın kural: 'in spite OF' (3 kelime) veya 'despite' (tek kelime, ASLA 'of' almaz!).",
    bonusExamples: [
      {
        en: "In spite of the delay, everyone stayed calm.",
        tr: "Gecikmeye rağmen herkes sakin kaldı.",
      },
      {
        en: "Despite his exhaustion, he finished the chapter.",
        tr: "Yorgunluğuna rağmen bölümü bitirdi.",
      },
    ],
  },
  {
    id: "tk-cls-03",
    level: "B2",
    category: "clause-order",
    brokenTokens: ["The", "doctor", "suggested", "me", "to", "drink", "more", "water."],
    culpritIndices: [3, 4],
    brokenEn: "The doctor suggested me to drink more water.",
    correctEn: "The doctor suggested that I drink more water.",
    highlightCorrect: "suggested that I drink",
    meaningTr: "Doktor daha fazla su içmemi önerdi.",
    fixChoices: [
      "suggested that I drink",
      "suggested me drinking",
      "suggested for me to drink",
    ],
    correctFixIndex: 0,
    turkishBrainTr:
      "'advise me to...' ve 'tell me to...' kalıpları yüzünden 'suggest' de aynı sanılır.",
    nativeRuleTr:
      "'suggest' ve 'recommend' ASLA 'kişi + to V1' almaz! Doğrusu: 'suggest + V-ing' veya 'suggest (that) + özne + V1'.",
    bonusExamples: [
      {
        en: "She suggested taking the earlier ferry.",
        tr: "Daha erken feribota binmeyi önerdi.",
      },
      {
        en: "I recommend that you back up your files.",
        tr: "Dosyalarını yedeklemeni öneririm.",
      },
    ],
  },
  {
    id: "tk-cls-04",
    level: "B1",
    category: "clause-order",
    brokenTokens: ["We", "canceled", "the", "picnic", "because", "of", "it", "was", "windy."],
    culpritIndices: [5],
    brokenEn: "We canceled the picnic because of it was windy.",
    correctEn: "We canceled the picnic because it was windy.",
    highlightCorrect: "because it was windy",
    meaningTr: "Hava rüzgarlı olduğu için pikniği iptal ettik.",
    fixChoices: [
      "because it was windy",
      "due to it was windy",
      "because of being it windy",
    ],
    correctFixIndex: 0,
    turkishBrainTr:
      "'because' ile 'because of' anlamca aynı olduğu için arkasındaki gramer farkı gözden kaçar.",
    nativeRuleTr:
      "'because + tam cümle (özne + fiil)'. 'because of + isim/öbek' ('because of the wind').",
    bonusExamples: [
      {
        en: "The flight was delayed because of thick fog.",
        tr: "Yoğun sis nedeniyle uçuş ertelendi.",
      },
      {
        en: "The flight was delayed because the fog was thick.",
        tr: "Sis yoğun olduğu için uçuş ertelendi.",
      },
    ],
  },
  {
    id: "tk-cls-05",
    level: "B2",
    category: "clause-order",
    brokenTokens: ["I", "am", "really", "looking", "forward", "to", "meet", "your", "team."],
    culpritIndices: [6],
    brokenEn: "I am really looking forward to meet your team.",
    correctEn: "I am really looking forward to meeting your team.",
    highlightCorrect: "looking forward to meeting",
    meaningTr: "Ekibinle tanışmayı gerçekten dört gözle bekliyorum.",
    fixChoices: [
      "looking forward to meeting",
      "looking forward for meeting",
      "looking forward meet",
    ],
    correctFixIndex: 0,
    turkishBrainTr:
      "Göz 'to' görünce hemen arkasına yalın fiil ('to meet') koyar; oysa buradaki 'to' mastar değil EDATTIR!",
    nativeRuleTr:
      "'look forward to', 'be used to', 'object to', 'be committed to' kalıplarında 'to' edat olduğu için arkasından V-ing gelir!",
    bonusExamples: [
      {
        en: "I'm looking forward to hearing from you.",
        tr: "Senden haber almayı dört gözle bekliyorum.",
      },
      {
        en: "She is used to waking up before sunrise.",
        tr: "Gün doğmadan uyanmaya alışkın.",
      },
    ],
  },

  // ── 7. SIFAT & ZARF (3) ──
  {
    id: "tk-adj-01",
    level: "A2",
    category: "adjective-adverb",
    brokenTokens: ["This", "new", "espresso", "machine", "is", "more", "better", "than", "the", "old", "one."],
    culpritIndices: [5],
    brokenEn: "This new espresso machine is more better than the old one.",
    correctEn: "This new espresso machine is much better than the old one.",
    highlightCorrect: "much better",
    meaningTr: "Bu yeni espresso makinesi eskisinden çok daha iyi.",
    fixChoices: [
      "much better",
      "very better",
      "more good",
    ],
    correctFixIndex: 0,
    turkishBrainTr:
      "Türkçedeki 'DAHA iyi' hissi güçlendirilmek istendiğinde İngilizcede 'more' ile 'better' üst üste biner.",
    nativeRuleTr:
      "'better' zaten 'daha iyi' demektir; önüne 'more' konmaz! Dereceyi artırmak için 'much better' veya 'far better' kullanılır.",
    bonusExamples: [
      {
        en: "The second draft is far clearer than the first.",
        tr: "İkinci taslak ilkinden çok daha net.",
      },
      {
        en: "It feels much warmer indoors.",
        tr: "İçerisi çok daha sıcak hissettiriyor.",
      },
    ],
  },
  {
    id: "tk-adj-02",
    level: "A2",
    category: "adjective-adverb",
    brokenTokens: ["I", "was", "so", "boring", "during", "the", "three-hour", "lecture."],
    culpritIndices: [3],
    brokenEn: "I was so boring during the three-hour lecture.",
    correctEn: "I was so bored during the three-hour lecture.",
    highlightCorrect: "so bored",
    meaningTr: "Üç saatlik ders boyunca çok sıkıldım.",
    fixChoices: [
      "so bored",
      "so bore",
      "so boringly",
    ],
    correctFixIndex: 0,
    turkishBrainTr:
      "Türkçede 'sıkıcı / sıkılmış' ayrımı net olsa da İngilizcede '-ing' ve '-ed' sıfatları sıkça yer değiştirir.",
    nativeRuleTr:
      "Duyguyu HİSSEDEN kişi: '-ed' ('I was bored'). O duyguyu YARATAN şey/kişi: '-ing' ('The lecture was boring'). 'I am boring' = 'Ben sıkıcı bir insanım' demektir!",
    bonusExamples: [
      {
        en: "The documentary was fascinating, so we were totally absorbed.",
        tr: "Belgesel büyüleyiciydi, bu yüzden tamamen içine çekildik.",
      },
      {
        en: "Are you excited about the trip?",
        tr: "Gezi için heyecanlı mısın?",
      },
    ],
  },
  {
    id: "tk-adj-03",
    level: "A2",
    category: "adjective-adverb",
    brokenTokens: ["I", "very", "like", "watching", "classic", "sci-fi", "films."],
    culpritIndices: [1, 2],
    brokenEn: "I very like watching classic sci-fi films.",
    correctEn: "I really like watching classic sci-fi films.",
    highlightCorrect: "really like",
    meaningTr: "Klasik bilim kurgu filmleri izlemeyi çok severim.",
    fixChoices: [
      "really like",
      "very much like",
      "too like",
    ],
    correctFixIndex: 0,
    turkishBrainTr:
      "Türkçede 'ÇOK seviyorum' fiilin hemen önüne geldiği için İngilizcede 'very like' kurulur.",
    nativeRuleTr:
      "'very' sadece sıfat/zarfları güçlendirir ('very good'), fiilleri güçlendirmez! Fiiller için 'really like' veya cümle sonunda 'like ... very much' kullan.",
    bonusExamples: [
      {
        en: "She really enjoys morning runs.",
        tr: "Sabah koşularından gerçekten çok keyif alır.",
      },
      {
        en: "Thank you very much for your help.",
        tr: "Yardımın için çok teşekkür ederim.",
      },
    ],
  },

  // ── 8. UYUM & KALIP (3) ──
  {
    id: "tk-agr-01",
    level: "A2",
    category: "agreement-pronoun",
    brokenTokens: ["Everyone", "in", "the", "office", "are", "excited", "about", "the", "retreat."],
    culpritIndices: [4],
    brokenEn: "Everyone in the office are excited about the retreat.",
    correctEn: "Everyone in the office is excited about the retreat.",
    highlightCorrect: "Everyone...is excited",
    meaningTr: "Ofisteki herkes kamp için heyecanlı.",
    fixChoices: [
      "is excited",
      "were excited",
      "be excited",
    ],
    correctFixIndex: 0,
    turkishBrainTr:
      "'Everyone' anlam olarak birden fazla kişiyi anlattığı için beyin çoğul 'are' seçer.",
    nativeRuleTr:
      "'everyone, everybody, someone, nobody, each' dilbilgisi olarak DAİMA TEKİLDİR → 'is / has / works'.",
    bonusExamples: [
      {
        en: "Everybody knows how strict the deadline is.",
        tr: "Teslim tarihinin ne kadar katı olduğunu herkes bilir.",
      },
      {
        en: "Nobody has seen my notebook.",
        tr: "Kimse defterimi görmedi.",
      },
    ],
  },
  {
    id: "tk-agr-02",
    level: "B1",
    category: "agreement-pronoun",
    brokenTokens: ["One", "of", "my", "closest", "friend", "lives", "in", "Amsterdam."],
    culpritIndices: [4],
    brokenEn: "One of my closest friend lives in Amsterdam.",
    correctEn: "One of my closest friends lives in Amsterdam.",
    highlightCorrect: "One of my closest friends lives",
    meaningTr: "En yakın arkadaşlarımdan biri Amsterdam'da yaşıyor.",
    fixChoices: [
      "closest friends lives",
      "closest friend live",
      "closest friends live",
    ],
    correctFixIndex: 0,
    turkishBrainTr:
      "'Bir arkadaş' tekil düşünüldüğü için 'friend' tekil bırakılır; oysa 'arkadaşlarımDAN biri' çoğul küme gerektirir!",
    nativeRuleTr:
      "'One of + ÇOĞUL İSİM (friends) + TEKİL FİİL (lives)'. Çünkü küme çoğul, seçilen kişi tekildir!",
    bonusExamples: [
      {
        en: "One of the best cafes in town is around the corner.",
        tr: "Şehirdeki en iyi kafelerden biri köşeyi dönünce.",
      },
      {
        en: "One of our engineers speaks four languages.",
        tr: "Mühendislerimizden biri dört dil konuşuyor.",
      },
    ],
  },
  {
    id: "tk-agr-03",
    level: "A1",
    category: "agreement-pronoun",
    brokenTokens: ["I'm", "exhausted,", "so", "I", "think", "I'll", "go", "to", "home", "early."],
    culpritIndices: [7],
    brokenEn: "I'm exhausted, so I think I'll go to home early.",
    correctEn: "I'm exhausted, so I think I'll go home early.",
    highlightCorrect: "go home",
    meaningTr: "Çok yorgunum, sanırım eve erken gideceğim.",
    fixChoices: [
      "go home",
      "go at home",
      "go in home",
    ],
    correctFixIndex: 0,
    turkishBrainTr:
      "'go to school', 'go to work' kalıbına alışan beyin otomatik olarak 'go to home' üretir.",
    nativeRuleTr:
      "'home' hareket fiilleriyle ('go, come, get, arrive') yön zarfı gibi çalışır ve 'to' ALMAZ: 'go home / get home'!",
    bonusExamples: [
      {
        en: "What time did you get home last night?",
        tr: "Dün gece eve saat kaçta geldin?",
      },
      {
        en: "Let's head home before the storm hits.",
        tr: "Fırtına bastırmadan eve yönelelim.",
      },
    ],
  },
  // ── EK ZENGİN VAKALAR (TOPLAM 45 VAKA · C1 & GERÇEK HAYAT TUZAKLARI) ──
  {
    id: "tk-prep-07",
    level: "B1",
    category: "extra-preposition",
    brokenTokens: ["She", "is", "really", "good", "in", "solving", "complex", "puzzles."],
    culpritIndices: [4],
    brokenEn: "She is really good in solving complex puzzles.",
    correctEn: "She is really good at solving complex puzzles.",
    highlightCorrect: "good at solving",
    meaningTr: "Karmaşık bulmacaları çözmekte gerçekten çok iyi.",
    fixChoices: [
      "good at solving",
      "good on solving",
      "good for solving",
    ],
    correctFixIndex: 0,
    turkishBrainTr:
      "Türkçede 'matematikTE / çözmekTE iyi' (-de/-da) olduğu için 'good in' söylenir.",
    nativeRuleTr:
      "Yetenek ve beceri için her zaman 'good AT / bad AT + V-ing/isim' kullanılır!",
    bonusExamples: [
      {
        en: "He is surprisingly good at public speaking.",
        tr: "Topluluk önünde konuşmada şaşırtıcı derecede iyi.",
      },
      {
        en: "I'm terrible at remembering names.",
        tr: "İsimleri hatırlamakta berbatım.",
      },
    ],
  },
  {
    id: "tk-prep-08",
    level: "B1",
    category: "extra-preposition",
    brokenTokens: ["Many", "beginners", "are", "afraid", "from", "making", "mistakes", "aloud."],
    culpritIndices: [4],
    brokenEn: "Many beginners are afraid from making mistakes aloud.",
    correctEn: "Many beginners are afraid of making mistakes aloud.",
    highlightCorrect: "afraid of making",
    meaningTr: "Birçok yeni başlayan sesli hata yapmaktan korkar.",
    fixChoices: [
      "afraid of making",
      "afraid about making",
      "afraid with making",
    ],
    correctFixIndex: 0,
    turkishBrainTr:
      "Türkçedeki '-den/-dan korkmak' ayrılma eki birebir 'from' olarak çevrilir.",
    nativeRuleTr:
      "Korku ve gurur sıfatları İngilizcede 'OF' ister: 'afraid of', 'scared of', 'proud of', 'tired of'.",
    bonusExamples: [
      {
        en: "Don't be afraid of asking questions.",
        tr: "Soru sormaktan korkma.",
      },
      {
        en: "We are proud of the progress you've made.",
        tr: "Kaydettiğin ilerlemeyle gurur duyuyoruz.",
      },
    ],
  },
  {
    id: "tk-prep-09",
    level: "B1",
    category: "extra-preposition",
    brokenTokens: ["Are", "you", "interested", "with", "learning", "architectural", "sketching?"],
    culpritIndices: [3],
    brokenEn: "Are you interested with learning architectural sketching?",
    correctEn: "Are you interested in learning architectural sketching?",
    highlightCorrect: "interested in learning",
    meaningTr: "Mimari eskiz öğrenmekle ilgileniyor musun?",
    fixChoices: [
      "interested in learning",
      "interested about learning",
      "interested on learning",
    ],
    correctFixIndex: 0,
    turkishBrainTr:
      "Türkçede 'bir şeyLE ilgilenmek' (-le/-la) olduğu için 'interested with' kalıbı çıkar.",
    nativeRuleTr:
      "Sabit eşdizim: 'interested IN + isim / V-ing'.",
    bonusExamples: [
      {
        en: "She has always been interested in astronomy.",
        tr: "Astronomiye her zaman ilgi duymuştur.",
      },
      {
        en: "Investors are interested in scalable tools.",
        tr: "Yatırımcılar ölçeklenebilir araçlarla ilgileniyor.",
      },
    ],
  },
  {
    id: "tk-verb-06",
    level: "B1",
    category: "wrong-verb",
    brokenTokens: ["You", "must", "to", "submit", "the", "signed", "form", "by", "five."],
    culpritIndices: [2],
    brokenEn: "You must to submit the signed form by five.",
    correctEn: "You must submit the signed form by five.",
    highlightCorrect: "must submit",
    meaningTr: "İmzalı formu saat beşe kadar teslim etmelisin.",
    fixChoices: [
      "must submit",
      "must submitting",
      "must submitted",
    ],
    correctFixIndex: 0,
    turkishBrainTr:
      "'have to submit' kalıbındaki 'to' refleksi 'must / can / should' modallarına sıçrar.",
    nativeRuleTr:
      "Temel modallar ('can, must, should, will, might') arkasından ASLA 'to' almaz: doğrudan yalın fiil (V1)!",
    bonusExamples: [
      {
        en: "You should check the numbers once more.",
        tr: "Sayıları bir kez daha kontrol etmelisin.",
      },
      {
        en: "We must leave before traffic peaks.",
        tr: "Trafik zirve yapmadan çıkmamız gerek.",
      },
    ],
  },
  {
    id: "tk-verb-07",
    level: "B2",
    category: "wrong-verb",
    brokenTokens: ["He", "was", "not", "can", "attend", "the", "workshop", "because", "of", "flu."],
    culpritIndices: [1, 2, 3],
    brokenEn: "He was not can attend the workshop because of flu.",
    correctEn: "He couldn't attend the workshop because of the flu.",
    highlightCorrect: "couldn't attend",
    meaningTr: "Grip yüzünden atölyeye katılamadı.",
    fixChoices: [
      "couldn't attend",
      "didn't can attend",
      "wasn't could attend",
    ],
    correctFixIndex: 0,
    turkishBrainTr:
      "Geçmişte yapamamak için 'was/didn't' ile 'can' birleştirilir; oysa modal fiiller yardımcı fiille birleşmez.",
    nativeRuleTr:
      "'can' geçmişte 'could / couldn't' veya 'was/were able to' olur; asla 'didn't can / was can' denmez!",
    bonusExamples: [
      {
        en: "We couldn't reach her on the phone.",
        tr: "Ona telefondan ulaşamadık.",
      },
      {
        en: "Luckily, they were able to catch the last ferry.",
        tr: "Neyse ki son feribotu yakalayabildiler.",
      },
    ],
  },
  {
    id: "tk-unc-06",
    level: "A2",
    category: "uncountable",
    brokenTokens: ["There", "are", "too", "much", "people", "waiting", "at", "the", "gate."],
    culpritIndices: [3],
    brokenEn: "There are too much people waiting at the gate.",
    correctEn: "There are too many people waiting at the gate.",
    highlightCorrect: "too many people",
    meaningTr: "Kapıda bekleyen çok fazla insan var.",
    fixChoices: [
      "too many people",
      "very much people",
      "too much peoples",
    ],
    correctFixIndex: 0,
    turkishBrainTr:
      "'people' sonu '-s' ile bitmediği için beyin onu tekil/sayılamaz sanıp 'too much' seçer.",
    nativeRuleTr:
      "'people' düzensiz ÇOĞUL ve sayılabilir bir isimdir: 'too many people / a few people / people are'.",
    bonusExamples: [
      {
        en: "Too many emails can ruin deep focus.",
        tr: "Çok fazla e-posta derin odağı bozabilir.",
      },
      {
        en: "There is too much noise in the lobby.",
        tr: "Lobide çok fazla gürültü var.",
      },
    ],
  },
  {
    id: "tk-adj-04",
    level: "A2",
    category: "adjective-adverb",
    brokenTokens: ["Your", "sister", "speaks", "English", "very", "good."],
    culpritIndices: [5],
    brokenEn: "Your sister speaks English very good.",
    correctEn: "Your sister speaks English very well.",
    highlightCorrect: "very well",
    meaningTr: "Kız kardeşin İngilizceyi çok iyi konuşuyor.",
    fixChoices: [
      "very well",
      "very goodly",
      "so good",
    ],
    correctFixIndex: 0,
    turkishBrainTr:
      "Türkçede hem 'iyi insan' hem 'iyi konuşuyor' aynı kelime ('iyi') ile kurulur; İngilizcede sıfat ve zarf ayrılır!",
    nativeRuleTr:
      "İsmi niteleyen sıfat: 'good' ('good English'). Fiili (nasıl yaptığını) niteleyen zarf: 'well' ('speaks well').",
    bonusExamples: [
      {
        en: "The team performed remarkably well under pressure.",
        tr: "Ekip baskı altında dikkate değer ölçüde iyi performans gösterdi.",
      },
      {
        en: "She has a really good ear for accents.",
        tr: "Aksanlar konusunda gerçekten iyi bir kulağı var.",
      },
    ],
  },
  {
    id: "tk-cls-06",
    level: "C1",
    category: "clause-order",
    brokenTokens: ["The", "committee", "emphasized", "about", "the", "urgency", "of", "the", "reform."],
    culpritIndices: [3],
    brokenEn: "The committee emphasized about the urgency of the reform.",
    correctEn: "The committee emphasized the urgency of the reform.",
    highlightCorrect: "emphasized the urgency",
    meaningTr: "Komite reformun aciliyetini vurguladı.",
    fixChoices: [
      "emphasized the urgency",
      "emphasized on the urgency",
      "emphasized to the urgency",
    ],
    correctFixIndex: 0,
    turkishBrainTr:
      "Türkçede 'aciliyet ÜZERİNDE durdu' ifadesi yüzünden 'emphasize' fiiline 'on' veya 'about' yapıştırılır.",
    nativeRuleTr:
      "Fiil olarak 'emphasize something' (edatsız!). İsim olarak kullanırsan 'put emphasis ON something'.",
    bonusExamples: [
      {
        en: "The report emphasizes the need for transparency.",
        tr: "Rapor şeffaflık ihtiyacını vurguluyor.",
      },
      {
        en: "The school places strong emphasis on speaking.",
        tr: "Okul konuşmaya güçlü vurgu yapıyor.",
      },
    ],
  },
  {
    id: "tk-agr-04",
    level: "B2",
    category: "agreement-pronoun",
    brokenTokens: ["The", "number", "of", "remote", "applicants", "have", "doubled", "this", "year."],
    culpritIndices: [5],
    brokenEn: "The number of remote applicants have doubled this year.",
    correctEn: "The number of remote applicants has doubled this year.",
    highlightCorrect: "The number...has doubled",
    meaningTr: "Uzaktan başvuranların sayısı bu yıl iki katına çıktı.",
    fixChoices: [
      "has doubled",
      "are doubled",
      "were doubling",
    ],
    correctFixIndex: 0,
    turkishBrainTr:
      "Fiile en yakın kelime ('applicants') çoğul olduğu için göz ona uyup 'have' seçer.",
    nativeRuleTr:
      "'THE number of + çoğul isim' → TEKİL fiil ('has doubled', çünkü özne 'sayı'dır). 'A number of + çoğul isim' (= birçok) → ÇOĞUL fiil!",
    bonusExamples: [
      {
        en: "The number of active users is rising steadily.",
        tr: "Aktif kullanıcı sayısı istikrarlı biçimde artıyor.",
      },
      {
        en: "A number of users have requested dark mode.",
        tr: "Birçok kullanıcı koyu tema talep etti.",
      },
    ],
  },
  {
    id: "tk-prep-10",
    level: "A2",
    category: "extra-preposition",
    brokenTokens: ["I", "will", "wait", "you", "outside", "the", "subway", "station."],
    culpritIndices: [2, 3],
    brokenEn: "I will wait you outside the subway station.",
    correctEn: "I will wait for you outside the subway station.",
    highlightCorrect: "wait for you",
    meaningTr: "Seni metro istasyonunun dışında bekleyeceğim.",
    fixChoices: [
      "wait for you",
      "wait to you",
      "waiting you",
    ],
    correctFixIndex: 0,
    turkishBrainTr:
      "Türkçede 'seni beklemek' doğrudan nesne aldığı için İngilizcedeki 'for' edatı düşürülür.",
    nativeRuleTr:
      "'wait' geçişsizdir; birini/bir şeyi beklerken mutlaka 'wait FOR + kişi/şey' gerekir. Edatsız kullanmak istersen 'await' kullanılır.",
    bonusExamples: [
      {
        en: "We waited for the downtown bus for twenty minutes.",
        tr: "Şehir merkezi otobüsünü yirmi dakika bekledik.",
      },
      {
        en: "I'm still waiting for her reply to my email.",
        tr: "E-postama cevabını hâlâ bekliyorum.",
      },
    ],
  },
  {
    id: "tk-prep-11",
    level: "B1",
    category: "extra-preposition",
    brokenTokens: ["We", "finally", "arrived", "to", "Chicago", "around", "midnight."],
    culpritIndices: [2, 3],
    brokenEn: "We finally arrived to Chicago around midnight.",
    correctEn: "We finally arrived in Chicago around midnight.",
    highlightCorrect: "arrived in Chicago",
    meaningTr: "Sonunda gece yarısı civarında Şikago'ya vardık.",
    fixChoices: [
      "arrived in Chicago",
      "arrived into Chicago",
      "reached to Chicago",
    ],
    correctFixIndex: 0,
    turkishBrainTr:
      "Türkçede 'Şikago'ya varmak' yönelme eki (-e/-a) taşıdığı için refleksle 'to' yazılır.",
    nativeRuleTr:
      "'arrive' asla 'to' almaz! Şehir/ülke için 'arrive IN', bina/nokta için 'arrive AT' kullanılır ('arrive at the gate').",
    bonusExamples: [
      {
        en: "The package arrived at our office before noon.",
        tr: "Paket öğleden önce ofisimize ulaştı.",
      },
      {
        en: "She arrived in Seattle just in time for dinner.",
        tr: "Akşam yemeğine tam zamanında Seattle'a vardı.",
      },
    ],
  },
  {
    id: "tk-prep-12",
    level: "B1",
    category: "extra-preposition",
    brokenTokens: ["Our", "team", "is", "responsible", "from", "customer", "onboarding."],
    culpritIndices: [3, 4],
    brokenEn: "Our team is responsible from customer onboarding.",
    correctEn: "Our team is responsible for customer onboarding.",
    highlightCorrect: "responsible for",
    meaningTr: "Ekibimiz müşteri uyum sürecinden sorumlu.",
    fixChoices: [
      "responsible for",
      "responsible of",
      "responsible about",
    ],
    correctFixIndex: 0,
    turkishBrainTr:
      "Türkçedeki '-den sorumlu' ayrılma eki (-den) birebir 'from' olarak çevrilir.",
    nativeRuleTr:
      "İngilizcede sorumluluk daima 'responsible FOR something' kalıbıyla kurulur.",
    bonusExamples: [
      {
        en: "Who is responsible for updating the pricing sheet?",
        tr: "Fiyat listesini güncellemekten kim sorumlu?",
      },
      {
        en: "Each manager is responsible for their own budget.",
        tr: "Her yönetici kendi bütçesinden sorumludur.",
      },
    ],
  },
  {
    id: "tk-prep-13",
    level: "B1",
    category: "extra-preposition",
    brokenTokens: ["Let's", "reach", "to", "a", "fair", "agreement", "before", "Friday."],
    culpritIndices: [1, 2],
    brokenEn: "Let's reach to a fair agreement before Friday.",
    correctEn: "Let's reach a fair agreement before Friday.",
    highlightCorrect: "reach a fair agreement",
    meaningTr: "Cumadan önce adil bir anlaşmaya varalım.",
    fixChoices: [
      "reach a fair agreement",
      "reach at a fair agreement",
      "reach in a fair agreement",
    ],
    correctFixIndex: 0,
    turkishBrainTr:
      "Türkçede 'anlaşmaya ulaşmak' (-e/-a) dendiği için 'reach' fiiline gereksiz 'to' yapıştırılır.",
    nativeRuleTr:
      "'reach' geçişli fiildir; doğrudan nesne alır ('reach a decision', 'reach the summit', 'reach the airport').",
    bonusExamples: [
      {
        en: "We reached the cabin before the snowstorm started.",
        tr: "Kar fırtınası başlamadan kulübeye ulaştık.",
      },
      {
        en: "You can reach me on my cell phone anytime.",
        tr: "Bana cep telefonumdan istediğin zaman ulaşabilirsin.",
      },
    ],
  },
  {
    id: "tk-verb-08",
    level: "A2",
    category: "wrong-verb",
    brokenTokens: ["We", "need", "to", "give", "a", "quick", "decision", "today."],
    culpritIndices: [3, 4, 5, 6],
    brokenEn: "We need to give a quick decision today.",
    correctEn: "We need to make a quick decision today.",
    highlightCorrect: "make a quick decision",
    meaningTr: "Bugün hızlı bir karar vermemiz gerekiyor.",
    fixChoices: [
      "make a quick decision",
      "do a quick decision",
      "take a quick decision",
    ],
    correctFixIndex: 0,
    turkishBrainTr:
      "Türkçede 'karar VERMEK' dendiği için fiil doğrudan 'give' olarak seçilir.",
    nativeRuleTr:
      "Amerikan İngilizcesinde karar verilirken her zaman 'MAKE a decision' (veya doğrudan 'decide') kullanılır.",
    bonusExamples: [
      {
        en: "She made the tough decision to relocate to Austin.",
        tr: "Austin'e taşınma konusunda zor bir karar verdi.",
      },
      {
        en: "Don't make a decision until you read the full contract.",
        tr: "Sözleşmenin tamamını okumadan karar verme.",
      },
    ],
  },
  {
    id: "tk-verb-09",
    level: "A1",
    category: "wrong-verb",
    brokenTokens: ["Please", "make", "your", "homework", "before", "playing", "video", "games."],
    culpritIndices: [1, 2, 3],
    brokenEn: "Please make your homework before playing video games.",
    correctEn: "Please do your homework before playing video games.",
    highlightCorrect: "do your homework",
    meaningTr: "Lütfen bilgisayar oyunu oynamadan önce ödevini yap.",
    fixChoices: [
      "do your homework",
      "work your homework",
      "create your homework",
    ],
    correctFixIndex: 0,
    turkishBrainTr:
      "Türkçede hem 'make' hem 'do' 'yapmak' diye çevrildiği için görev/iş fiilleri karışır.",
    nativeRuleTr:
      "Görev, ödev, iş ve ev işleri için 'DO' ('do homework', 'do the dishes', 'do laundry'); yeni bir şey üretmek veya karar için 'MAKE' kullanılır.",
    bonusExamples: [
      {
        en: "I usually do my laundry on Sunday afternoons.",
        tr: "Çamaşırlarımı genelde pazar öğleden sonraları yıkarım.",
      },
      {
        en: "He did a great job on the quarterly presentation.",
        tr: "Çeyreklik sunumda harika bir iş çıkardı.",
      },
    ],
  },
  {
    id: "tk-verb-10",
    level: "A1",
    category: "wrong-verb",
    brokenTokens: ["Can", "you", "close", "the", "TV", "before", "going", "to", "bed?"],
    culpritIndices: [2, 3, 4],
    brokenEn: "Can you close the TV before going to bed?",
    correctEn: "Can you turn off the TV before going to bed?",
    highlightCorrect: "turn off the TV",
    meaningTr: "Yatmadan önce televizyonu kapatabilir misin?",
    fixChoices: [
      "turn off the TV",
      "shut the TV",
      "stop the TV",
    ],
    correctFixIndex: 0,
    turkishBrainTr:
      "Türkçede kapı da televizyon da 'kapatmak' fiiliyle söylendiği için cihazlara 'close' denir.",
    nativeRuleTr:
      "Kapı, pencere, kitap ve dizüstü kapağı için 'close'; elektrikli cihazlar (TV, ışık, klima, telefon) için 'turn off / switch off' kullanılır.",
    bonusExamples: [
      {
        en: "Please turn off the AC when you leave the apartment.",
        tr: "Daireden çıkarken lütfen klimayı kapat.",
      },
      {
        en: "Don't forget to turn off the stove after cooking.",
        tr: "Yemek pişirdikten sonra ocağı kapatmayı unutma.",
      },
    ],
  },
  {
    id: "tk-be-05",
    level: "A2",
    category: "to-be-trap",
    brokenTokens: ["I", "am", "graduated", "from", "Boston", "University", "in", "2021."],
    culpritIndices: [1, 2],
    brokenEn: "I am graduated from Boston University in 2021.",
    correctEn: "I graduated from Boston University in 2021.",
    highlightCorrect: "I graduated",
    meaningTr: "2021 yılında Boston Üniversitesinden mezun oldum.",
    fixChoices: [
      "I graduated",
      "I was graduated",
      "I have graduated",
    ],
    correctFixIndex: 0,
    turkishBrainTr:
      "Türkçede 'mezunum / mezun oldum' ifadesi durum/edilgen gibi algılanıp 'am graduated' kurulur.",
    nativeRuleTr:
      "Modern İngilizcede 'graduate' aktif fiildir: 'I graduated from college in 2021.' (Geçmiş tarih 'in 2021' olduğu için Past Simple gerekir!)",
    bonusExamples: [
      {
        en: "My sister graduated from the University of Michigan last May.",
        tr: "Kız kardeşim geçen mayısta Michigan Üniversitesinden mezun oldu.",
      },
      {
        en: "She graduated with a degree in computer science.",
        tr: "Bilgisayar bilimi derecesiyle mezun oldu.",
      },
    ],
  },
  {
    id: "tk-be-06",
    level: "B1",
    category: "to-be-trap",
    brokenTokens: ["My", "younger", "brother", "wants", "to", "be", "architect."],
    culpritIndices: [5, 6],
    brokenEn: "My younger brother wants to be architect.",
    correctEn: "My younger brother wants to be an architect.",
    highlightCorrect: "an architect",
    meaningTr: "Küçük kardeşim mimar olmak istiyor.",
    fixChoices: [
      "an architect",
      "the architect",
      "architects",
    ],
    correctFixIndex: 0,
    turkishBrainTr:
      "Türkçede meslek söylerken 'bir' kelimesi gerekmediği için ('mimar olmak') belirsiz artikel ('a/an') unutulur.",
    nativeRuleTr:
      "İngilizcede tekil meslek adlarının önünde daima 'a' veya 'an' bulunur: 'a nurse', 'an engineer', 'an architect'.",
    bonusExamples: [
      {
        en: "Her father has been a high school teacher for twenty years.",
        tr: "Babası yirmi yıldır lise öğretmeni.",
      },
      {
        en: "Are you training to become a commercial pilot?",
        tr: "Ticari pilot olmak için mi eğitim alıyorsun?",
      },
    ],
  },
  {
    id: "tk-unc-07",
    level: "B1",
    category: "uncountable",
    brokenTokens: ["The", "technology", "has", "changed", "how", "people", "work", "remotely."],
    culpritIndices: [0, 1],
    brokenEn: "The technology has changed how people work remotely.",
    correctEn: "Technology has changed how people work remotely.",
    highlightCorrect: "Technology",
    meaningTr: "Teknoloji insanların uzaktan çalışma biçimini değiştirdi.",
    fixChoices: [
      "Technology",
      "A technology",
      "Technologies",
    ],
    correctFixIndex: 0,
    turkishBrainTr:
      "Soyut kavramı büyük ve önemli hissettiğimizde önüne fazladan 'The' ekleme eğilimi oluşur.",
    nativeRuleTr:
      "Genel anlamdaki soyut ve sayılamayan isimler (technology, music, education, freedom, life) başında 'the' olmadan kullanılır.",
    bonusExamples: [
      {
        en: "Education opens doors that talent alone cannot.",
        tr: "Eğitim, tek başına yeteneğin açamadığı kapıları açar.",
      },
      {
        en: "Good communication builds trust across remote teams.",
        tr: "İyi iletişim uzaktan çalışan ekipler arasında güven inşa eder.",
      },
    ],
  },
  {
    id: "tk-tense-06",
    level: "B1",
    category: "tense-bridge",
    brokenTokens: ["We", "have", "been", "waiting", "here", "since", "three", "hours."],
    culpritIndices: [5, 6, 7],
    brokenEn: "We have been waiting here since three hours.",
    correctEn: "We have been waiting here for three hours.",
    highlightCorrect: "for three hours",
    meaningTr: "Üç saattir burada bekliyoruz.",
    fixChoices: [
      "for three hours",
      "from three hours",
      "during three hours",
    ],
    correctFixIndex: 0,
    turkishBrainTr:
      "Türkçede '-dir/-dır' eki hem başlangıç noktası hem uzunluk için kullanıldığından 'since' süreyle eşleştirilir.",
    nativeRuleTr:
      "Süre uzunluğu için 'FOR' ('for three hours / for two weeks'); başlangıç noktası için 'SINCE' ('since noon / since 2022') kullanılır.",
    bonusExamples: [
      {
        en: "I've been working on this prototype for four days.",
        tr: "Dört gündür bu prototip üzerinde çalışıyorum.",
      },
      {
        en: "She has lived in Denver since last September.",
        tr: "Geçen eylülden beri Denver'da yaşıyor.",
      },
    ],
  },
  {
    id: "tk-tense-07",
    level: "A2",
    category: "tense-bridge",
    brokenTokens: ["My", "daughter", "was", "born", "in", "May", "5th."],
    culpritIndices: [4, 5, 6],
    brokenEn: "My daughter was born in May 5th.",
    correctEn: "My daughter was born on May 5th.",
    highlightCorrect: "on May 5th",
    meaningTr: "Kızım 5 Mayıs'ta doğdu.",
    fixChoices: [
      "on May 5th",
      "at May 5th",
      "to May 5th",
    ],
    correctFixIndex: 0,
    turkishBrainTr:
      "Ay görünce refleks olarak 'in' seçilir ('in May'), fakat yanında gün sayısı olduğu gözden kaçar.",
    nativeRuleTr:
      "Sadece ay veya yıl için 'IN' ('in May', 'in 2020'), ama belirli bir gün/tarih girdiğinde daima 'ON' ('on May 5th', 'on Monday') kullanılır.",
    bonusExamples: [
      {
        en: "The new store opens on October 12th.",
        tr: "Yeni mağaza 12 Ekim'de açılıyor.",
      },
      {
        en: "We usually take our family trip in July.",
        tr: "Aile tatilimizi genellikle temmuzda yaparız.",
      },
    ],
  },
  {
    id: "tk-cls-07",
    level: "B1",
    category: "clause-order",
    brokenTokens: ["According", "to", "me,", "remote", "work", "improves", "focus."],
    culpritIndices: [0, 1, 2],
    brokenEn: "According to me, remote work improves focus.",
    correctEn: "In my opinion, remote work improves focus.",
    highlightCorrect: "In my opinion,",
    meaningTr: "Bana göre uzaktan çalışma odaklanmayı artırıyor.",
    fixChoices: [
      "In my opinion,",
      "According to my view,",
      "For my opinion,",
    ],
    correctFixIndex: 0,
    turkishBrainTr:
      "Türkçedeki 'bana göre' ifadesi kelime kelime 'according to me' diye çevrilir.",
    nativeRuleTr:
      "'According to' yalnızca başkalarının/raporların görüşü için kullanılır ('according to the study'). Kendi fikrin için 'In my opinion' veya 'I think' de!",
    bonusExamples: [
      {
        en: "In my opinion, smaller classes help students speak more.",
        tr: "Bana göre daha küçük sınıflar öğrencilerin daha fazla konuşmasına yardımcı olur.",
      },
      {
        en: "According to the latest survey, commuting times are dropping.",
        tr: "Son ankete göre işe gidiş geliş süreleri azalıyor.",
      },
    ],
  },
  {
    id: "tk-cls-08",
    level: "B2",
    category: "clause-order",
    brokenTokens: ["My", "advisor", "recommended", "me", "to", "apply", "for", "the", "grant."],
    culpritIndices: [2, 3, 4],
    brokenEn: "My advisor recommended me to apply for the grant.",
    correctEn: "My advisor recommended that I apply for the grant.",
    highlightCorrect: "recommended that I apply",
    meaningTr: "Danışmanım hibe programına başvurmamı tavsiye etti.",
    fixChoices: [
      "recommended that I apply",
      "recommended to me apply",
      "recommended me applying",
    ],
    correctFixIndex: 0,
    turkishBrainTr:
      "'advise me to' kalıbı yüzünden 'recommend' fiiline de aynı yapı ('me to') uygulanır.",
    nativeRuleTr:
      "'recommend' asla 'kişi + to V1' almaz! Doğrusu: 'recommend that + özne + V1' veya 'recommend + V-ing' ('recommended applying').",
    bonusExamples: [
      {
        en: "She recommended booking the cabin at least a month ahead.",
        tr: "Kulübeyi en az bir ay önceden ayırtmamızı tavsiye etti.",
      },
      {
        en: "The dentist recommended that he floss every night.",
        tr: "Diş hekimi her gece diş ipi kullanmasını tavsiye etti.",
      },
    ],
  },
  {
    id: "tk-adj-05",
    level: "B1",
    category: "adjective-adverb",
    brokenTokens: ["We", "didn't", "have", "no", "time", "to", "grab", "lunch."],
    culpritIndices: [1, 2, 3],
    brokenEn: "We didn't have no time to grab lunch.",
    correctEn: "We didn't have any time to grab lunch.",
    highlightCorrect: "didn't have any",
    meaningTr: "Öğle yemeği kapmak için hiç vaktimiz yoktu.",
    fixChoices: [
      "didn't have any",
      "didn't have none",
      "hadn't no",
    ],
    correctFixIndex: 0,
    turkishBrainTr:
      "Türkçede 'hiç vaktimiz yoktu' çift olumsuzluk taşıdığı için İngilizcede de 'didn't + no' yan yana yazılır.",
    nativeRuleTr:
      "Standart İngilizcede tek cümlecikte çift olumsuzluk olmaz: ya 'didn't have ANY time' ya da 'had NO time' seçilir.",
    bonusExamples: [
      {
        en: "There wasn't any parking left near the stadium.",
        tr: "Stadyumun yakınında hiç park yeri kalmamıştı.",
      },
      {
        en: "She had no idea the flight had been moved up.",
        tr: "Uçuşun öne alındığından hiç haberi yoktu.",
      },
    ],
  },
];

// ─────────────────────────────────────────────────────────────────────────────
// BÖLÜM 2: ÇEVRİMDIŞI CANLI TURKLISH TARAYICI MOTORU (42 Hassas Kural)
// ─────────────────────────────────────────────────────────────────────────────

interface TurklishScannerRule {
  id: string;
  category: TurklishCategoryId;
  pattern: RegExp;
  replace: string | ((match: string, ...args: string[]) => string);
  labelTr: string;
  turkishBrainTr: string;
  ruleTr: string;
}

const TURKLISH_SCANNER_RULES: TurklishScannerRule[] = [
  {
    id: "rule-discuss-about",
    category: "extra-preposition",
    pattern: /\b(discuss(?:ed|ing|es)?)\s+about\b/gi,
    replace: "$1",
    labelTr: "discuss + about",
    turkishBrainTr: "Türkçede 'hakkında tartışmak' dendiği için 'about' fazladan eklenmiş.",
    ruleTr: "'discuss' geçişlidir; 'about' olmadan doğrudan nesne alır ('discuss the plan').",
  },
  {
    id: "rule-emphasize-on",
    category: "extra-preposition",
    pattern: /\b(?:(emphasiz(?:e|ed|es|ing))\s+(?:on|about)|(stress(?:ed|es|ing)?)\s+on)\b/gi,
    replace: (_, e: string, s: string) => e || s,
    labelTr: "emphasize + on/about",
    turkishBrainTr: "'Üzerinde durmak' çağrışımı 'emphasize' fiiline fazladan edat ekletmiş.",
    ruleTr: "Fiil olarak 'emphasize something' edatsızdır; isim olarak 'put emphasis ON'.",
  },
  {
    id: "rule-married-with",
    category: "extra-preposition",
    pattern: /(?<=(?:\b(?:am|is|are|was|were|be|been|being|get|gets|got|getting)|'(?:m|s|re))\s+)\bmarried\s+with(?!\s+(?:a\s+(?:child|baby|son|daughter|kid)|one|two|three|four|five|six|seven|eight|nine|ten|\d+|no|several|many|young|grown)\s+(?:kid|kids|child|children|son|sons|daughter|daughters|baby|babies)\b)\b/gi,
    replace: "married to",
    labelTr: "be married with",
    turkishBrainTr: "'Biriyle evli olmak' ifadesinden birebir 'with' aktarılmış.",
    ruleTr: "İngilizcede 'be/get married TO someone' kullanılır.",
  },
  {
    id: "rule-marry-with",
    category: "extra-preposition",
    pattern: /\b(marr(?:y|ied|ies|ying))\s+with(?!\s+(?:a\s+(?:child|baby|son|daughter|kid)|one|two|three|four|five|six|seven|eight|nine|ten|\d+|no|several|many|young|grown)\s+(?:kid|kids|child|children|son|sons|daughter|daughters|baby|babies)\b)\b/gi,
    replace: "$1",
    labelTr: "marry + with",
    turkishBrainTr: "Türkçede 'biriYLE evlenmek' olduğu için 'with' eklenmiş.",
    ruleTr: "Fiil: 'marry someone' (edatsız). Sıfat: 'be married TO someone'.",
  },
  {
    id: "rule-enter-to",
    category: "extra-preposition",
    pattern: /\b(enter(?:ed|s|ing)?)\s+to\s+(the|a|an|my|our|this|that)\b/gi,
    replace: "$1 $2",
    labelTr: "enter + to",
    turkishBrainTr: "'OdayA girmek' (-e/-a) eki yüzünden 'to' eklenmiş.",
    ruleTr: "Mekana girmek için 'enter + yer' edatsız kullanılır ('enter the room').",
  },
  {
    id: "rule-explain-me",
    category: "extra-preposition",
    pattern: /\b(explain(?:ed|s|ing)?)\s+(?:(me|him|us)\b|(her|them)(?=\s+(?:the|a|an|this|that|these|those|it|what|why|how|where|when|everything|nothing|something|all)\b))/gi,
    replace: (_, v: string, p1: string, p2: string) => `${v} to ${p1 || p2}`,
    labelTr: "explain + kişi (to eksik)",
    turkishBrainTr: "'Tell me' kalıbına benzetilerek 'explain me' kurulmuş.",
    ruleTr: "'explain' kişiyi 'to' ile alır: 'explain to me'.",
  },
  {
    id: "rule-say-me",
    category: "wrong-verb",
    pattern: /\b(say|said)\s+(me|him|her|us|them)\b/gi,
    replace: (_, v: string, p: string) =>
      `${v.toLowerCase() === "said" ? "told" : "tell"} ${p}`,
    labelTr: "say + kişi",
    turkishBrainTr: "'Bana söyle' ifadesi doğrudan 'say me' olarak çevrilmiş.",
    ruleTr: "Kişi hemen ardından geliyorsa 'tell me / told him' kullan; 'say' ise 'say to me' ister.",
  },
  {
    id: "rule-listen-no-to",
    category: "extra-preposition",
    pattern: /(?<!\b(?:daily|weekly|monthly|english|active|good|great|extra|more|audio)\s+)\b(listen(?:ed|s|ing)?)\s+(music|jazz|rock|pop|podcasts?|radio|me|him|her|us|them|the\s+(?:music|radio|teacher|song|news))\b/gi,
    replace: "$1 to $2",
    labelTr: "listen (to eksik)",
    turkishBrainTr: "Türkçede 'müzik dinlemek' edatsız olduğu için 'to' düşmüş.",
    ruleTr: "'listen' nesne alırken daima 'listen TO' ile kullanılır.",
  },
  {
    id: "rule-depend-of",
    category: "extra-preposition",
    pattern: /\b(depend(?:s|ed|ing)?)\s+(?:of|from|to(?!\s+(?:a\s+)?(?:large|great|certain|significant|huge|lesser|less|some)\s+(?:extent|degree)\b))\b/gi,
    replace: "$1 on",
    labelTr: "depend + yanlış edat",
    turkishBrainTr: "'Depend' için yanlış edat seçilmiş.",
    ruleTr: "Sabit kalıp: 'depend ON'.",
  },
  {
    id: "rule-good-in",
    category: "extra-preposition",
    pattern: /\b(good|bad|great|terrible)\s+in\s+([a-z]+ing|math|english|coding|sports|chess|swimming|cooking)\b/gi,
    replace: "$1 at $2",
    labelTr: "good in (at yerine)",
    turkishBrainTr: "Türkçede 'matematikTE / yüzmekTE iyi' (-de) olduğu için 'in' kullanılmış.",
    ruleTr: "Beceri ve yetenek için 'good AT / bad AT' kullanılır.",
  },
  {
    id: "rule-afraid-from",
    category: "extra-preposition",
    pattern: /\b(afraid|scared|tired|proud)\s+from\b/gi,
    replace: "$1 of",
    labelTr: "afraid from",
    turkishBrainTr: "Türkçedeki '-den korkmak/yorulmak' eki 'from' olarak aktarılmış.",
    ruleTr: "Doğru eşdizim: 'afraid / scared / tired / proud OF'.",
  },
  {
    id: "rule-interested-with",
    category: "extra-preposition",
    pattern: /\binterested\s+with\b/gi,
    replace: "interested in",
    labelTr: "interested with",
    turkishBrainTr: "'Bir şeyLE ilgilenmek' yüzünden 'with' seçilmiş.",
    ruleTr: "Doğru eşdizim: 'interested IN'.",
  },
  {
    id: "rule-go-to-home",
    category: "agreement-pronoun",
    pattern: /\b(go|went|gone|going|come|came|coming|get|got|getting|arrive|arrived)\s+to\s+home\b/gi,
    replace: "$1 home",
    labelTr: "go to home",
    turkishBrainTr: "'EvE gitmek' yüzünden 'go to home' kurulmuş.",
    ruleTr: "'home' yön zarfıdır; hareket fiilleriyle 'to' almaz ('go home / get home').",
  },
  {
    id: "rule-i-am-agree",
    category: "to-be-trap",
    pattern: /\b(I\s+am|I'm|he\s+is|she\s+is|we\s+are|they\s+are|you\s+are)\s+(?:totally\s+|completely\s+)?agree\b/gi,
    replace: (match: string) => {
      const hasCompletely = /completely/i.test(match);
      const hasTotally = /totally/i.test(match);
      const adv = hasCompletely ? "completely " : hasTotally ? "totally " : "";
      const subj = match.split(/\s+/)[0].replace(/'m$/i, "");
      const verb = /^(he|she)$/i.test(subj) ? "agrees" : "agree";
      return `${subj} ${adv}${verb}`;
    },
    labelTr: "am/is/are agree",
    turkishBrainTr: "Türkçede 'aynı fikirdeyim' ek-fiilli olduğu için 'agree' başına 'am/is/are' gelmiş.",
    ruleTr: "'agree' eylem fiilidir, 'be' almaz: 'I agree / She agrees'.",
  },
  {
    id: "rule-it-is-depend",
    category: "to-be-trap",
    pattern: /\b(it|this|that)\s+is\s+depend\b/gi,
    replace: "$1 depends",
    labelTr: "is depend",
    turkishBrainTr: "'Bağlıdır' sıfat gibi düşünülüp 'is depend' kurulmuş.",
    ruleTr: "'depend' fiildir: 'It depends on...'.",
  },
  {
    id: "rule-borned",
    category: "to-be-trap",
    pattern: /\bborned\b/gi,
    replace: "born",
    labelTr: "borned",
    turkishBrainTr: "Geçmiş zaman için fazladan '-ed' eklenmiş.",
    ruleTr: "'born' zaten V3 halidir; doğrusu 'was/were born'.",
  },
  {
    id: "rule-is-belong",
    category: "to-be-trap",
    pattern: /\b(is|are|was|were)\s+belong(?:ing)?\s+to\b/gi,
    replace: (_, aux: string) =>
      /^(was|were)$/i.test(aux)
        ? "belonged to"
        : /^are$/i.test(aux)
          ? "belong to"
          : "belongs to",
    labelTr: "is belong to",
    turkishBrainTr: "'Aittir' ifadesinden 'is belong' aktarılmış.",
    ruleTr: "'belong' durum fiilidir; 'be' almaz ('belongs to').",
  },
  {
    id: "rule-open-light",
    category: "wrong-verb",
    pattern: /(?<!\b(?:the|an|a|flipped|wide|half)\s+)\b(open(?:ed|s|ing)?)\s+(the\s+)?(light|lights|tv|television|computer|radio|ac|air\s+conditioner|heater|lamp)\b/gi,
    replace: (_, v: string, art: string, noun: string) => {
      const low = v.toLowerCase();
      const mapped =
        low === "opened"
          ? "turned on"
          : low === "opens"
            ? "turns on"
            : low === "opening"
              ? "turning on"
              : "turn on";
      return `${mapped} ${art ?? ""}${noun}`;
    },
    labelTr: "open the light/TV",
    turkishBrainTr: "Türkçede elektrikli cihazlar 'açılır'; İngilizcede 'open' edilmez.",
    ruleTr: "Elektrikli cihazlar için 'turn on / switch on' kullanılır.",
  },
  {
    id: "rule-close-light",
    category: "wrong-verb",
    pattern: /\b(close(?:d|s|ing)?)\s+(the\s+)?(light|lights|computer|lamp|air\s+conditioner)\b/gi,
    replace: (_, v: string, art: string, noun: string) => {
      const low = v.toLowerCase();
      const mapped =
        low === "closed"
          ? "turned off"
          : low === "closes"
            ? "turns off"
            : low === "closing"
              ? "turning off"
              : "turn off";
      return `${mapped} ${art ?? ""}${noun}`;
    },
    labelTr: "close the light",
    turkishBrainTr: "Türkçede 'ışığı/bilgisayarı kapat' birebir 'close' ile çevrilmiş.",
    ruleTr: "Işık ve elektrikli cihazlar için 'turn off / switch off' kullanılır.",
  },
  {
    id: "rule-make-photo",
    category: "wrong-verb",
    pattern: /\b(make|made|making)\s+(a\s+)?(photo|photos|picture|pictures|screenshot)\b/gi,
    replace: (_, v: string, art: string, noun: string) => {
      const mapped =
        v.toLowerCase() === "made"
          ? "took"
          : v.toLowerCase() === "making"
            ? "taking"
            : "take";
      return `${mapped} ${art ?? ""}${noun}`;
    },
    labelTr: "make a photo",
    turkishBrainTr: "Genel 'yapmak' fiili fotoğrafa uygulanmış.",
    ruleTr: "Doğru eşdizim: 'take a photo / take a picture'.",
  },
  {
    id: "rule-enter-exam",
    category: "wrong-verb",
    pattern: /\b(enter(?:ed|ing|s)?)\s+(a|an|the|my|this)\s+((?:(?:very\s+)?(?:important|hard|difficult|big|final|math|english|driving)\s+)?)?(exam|test|quiz)\b/gi,
    replace: (_, v: string, art: string, adj: string, noun: string) => {
      const low = v.toLowerCase();
      const mapped =
        low === "entered"
          ? "took"
          : low === "enters"
            ? "takes"
            : low === "entering"
              ? "taking"
              : "take";
      return `${mapped} ${art} ${adj ?? ""}${noun}`;
    },
    labelTr: "enter an exam",
    turkishBrainTr: "'Sınava girmek' birebir 'enter an exam' çevrilmiş.",
    ruleTr: "İngilizcede 'take an exam' veya 'sit an exam' kullanılır.",
  },
  {
    id: "rule-win-money",
    category: "wrong-verb",
    pattern: /\b(win|won|wins|winning)\s+((?:enough|good|more|a\s+lot\s+of|some|much)\s+)?money\b/gi,
    replace: (_, v: string, quant: string) => {
      const low = v.toLowerCase();
      const mapped =
        low === "won"
          ? "earned"
          : low === "wins"
            ? "earns"
            : low === "winning"
              ? "earning"
              : "earn";
      return `${mapped} ${quant ?? ""}money`;
    },
    labelTr: "win money (çalışarak)",
    turkishBrainTr: "Türkçede çalışıp para 'kazanmak' da piyango 'kazanmak' da aynı fiil; İngilizcede ayrıdır.",
    ruleTr: "Çalışarak kazanılan para için 'earn money / make money' kullanılır ('win' şans/yarışma içindir).",
  },
  {
    id: "rule-was-not-can",
    category: "wrong-verb",
    pattern: /\b(?:was|were)\s+not\s+can\b|\b(?:wasn't|weren't)\s+can\b/gi,
    replace: "couldn't",
    labelTr: "was not can",
    turkishBrainTr: "'Yapamadım' geçmiş olumsuzunu kurmak için 'was not' ile 'can' birleştirilmiş.",
    ruleTr: "'can' geçmişte 'could / couldn't' veya 'wasn't able to' olur; asla 'was not can' denmez.",
  },
  {
    id: "rule-informations",
    category: "uncountable",
    pattern: /\binformations\b/gi,
    replace: "information",
    labelTr: "informations",
    turkishBrainTr: "'Bilgiler' çoğul olduğu için '-s' eklenmiş.",
    ruleTr: "'information' sayılamaz; asla '-s' almaz.",
  },
  {
    id: "rule-advices",
    category: "uncountable",
    pattern: /\b(?:an?\s+((?:(?:very|really)\s+)?(?:good|great|bad|useful|helpful|excellent|valuable|important)\s+)?advice|advices)\b/gi,
    replace: (_, adj: string) => `${adj ?? ""}advice`,
    labelTr: "a(n) advice / advices",
    turkishBrainTr: "'Bir tavsiye / tavsiyeler' sayılamayan isme uygulanmış.",
    ruleTr: "'advice' sayılamaz: 'some advice' veya 'a piece of advice' kullan.",
  },
  {
    id: "rule-equipments",
    category: "uncountable",
    pattern: /\bequipments\b/gi,
    replace: "equipment",
    labelTr: "equipments",
    turkishBrainTr: "'Ekipmanlar' çoğulu İngilizceye taşınmış.",
    ruleTr: "'equipment' sayılamaz; tekil kalır ('new equipment').",
  },
  {
    id: "rule-furnitures",
    category: "uncountable",
    pattern: /\bfurnitures\b/gi,
    replace: "furniture",
    labelTr: "furnitures",
    turkishBrainTr: "'Mobilyalar' çoğulu İngilizceye taşınmış.",
    ruleTr: "'furniture' sayılamaz; tekil kalır ('pieces of furniture').",
  },
  {
    id: "rule-a-good-news",
    category: "uncountable",
    pattern: /\ba\s+(very\s+)?(good|bad|great)\s+news\b/gi,
    replace: "$1$2 news",
    labelTr: "a good news",
    turkishBrainTr: "'İyi BİR haber' yüzünden 'a' eklenmiş.",
    ruleTr: "'news' sayılamaz; 'good news' veya 'a piece of good news' de.",
  },
  {
    id: "rule-less-people",
    category: "uncountable",
    pattern: /\bless\s+(people|students|users|mistakes|cars|friends|books|hours|days)\b/gi,
    replace: "fewer $1",
    labelTr: "less + sayılabilir isim",
    turkishBrainTr: "Türkçede 'daha az' ayrım yapmadığı için 'less' seçilmiş.",
    ruleTr: "Sayılabilen çoğul isimlerde 'fewer' kullanılır ('fewer people').",
  },
  {
    id: "rule-too-much-people",
    category: "uncountable",
    pattern: /\btoo\s+much\s+(people|students|users|friends|things|cars|emails)\b/gi,
    replace: "too many $1",
    labelTr: "too much + çoğul",
    turkishBrainTr: "'people' sonunda '-s' olmadığı için sayılamaz sanılmış.",
    ruleTr: "Sayılabilen çoğullarda 'too many' kullanılır ('too many people').",
  },
  {
    id: "rule-since-duration",
    category: "tense-bridge",
    pattern: /\bsince\s+(\d+|one|two|three|four|five|six|seven|eight|nine|ten|many|several|a\s+few)\s+(years?|months?|weeks?|days?|hours?)\b/gi,
    replace: "for $1 $2",
    labelTr: "since + süre uzunluğu",
    turkishBrainTr: "'5 yıldan beri' ifadesi yüzünden süre uzunluğuna 'since' konmuş.",
    ruleTr: "Süre uzunluğu için 'FOR' ('for 5 years'), başlangıç noktası için 'SINCE' ('since 2021')!",
  },
  {
    id: "rule-didnt-past",
    category: "tense-bridge",
    pattern: /\b(didn't|did\s+not)\s+(went|saw|came|did|bought|worked|played|ate|wrote|spoke|took|made|gave|knew|told|had)\b/gi,
    replace: (_, aux: string, badVerb: string) => {
      const map: Record<string, string> = {
        went: "go",
        saw: "see",
        came: "come",
        did: "do",
        bought: "buy",
        worked: "work",
        played: "play",
        ate: "eat",
        wrote: "write",
        spoke: "speak",
        took: "take",
        made: "make",
        gave: "give",
        knew: "know",
        told: "tell",
        had: "have",
      };
      return `${aux} ${map[badVerb.toLowerCase()] ?? badVerb}`;
    },
    labelTr: "didn't + V2",
    turkishBrainTr: "Geçmiş zaman iki kez (hem didn't hem V2) işaretlenmiş.",
    ruleTr: "'didn't' geçmişi taşır; ana fiil daima yalın (V1) döner.",
  },
  {
    id: "rule-when-will",
    category: "tense-bridge",
    pattern: /\b(when|as\s+soon\s+as|until|before|after)\s+(I|you|he|she|it|we|they)\s+will\s+([a-z]+)\b/gi,
    replace: (_, conj: string, subj: string, verb: string) => {
      let conjugated = verb;
      if (/^(he|she|it)$/i.test(subj)) {
        const low = verb.toLowerCase();
        if (low === "have") conjugated = "has";
        else if (low === "go") conjugated = "goes";
        else if (low === "do") conjugated = "does";
        else if (/(?:s|sh|ch|x|z)$/i.test(low)) conjugated = `${verb}es`;
        else if (/[^aeiou]y$/i.test(low)) conjugated = `${verb.slice(0, -1)}ies`;
        else conjugated = `${verb}s`;
      }
      return `${conj} ${subj} ${conjugated}`;
    },
    labelTr: "when/until + will",
    turkishBrainTr: "Gelecek anlamı yüzünden zaman yan cümlesine 'will' girmiş.",
    ruleTr: "Zaman bağlaçlarından sonra 'will' gelmez; Present Simple kullanılır.",
  },
  {
    id: "rule-am-knowing",
    category: "tense-bridge",
    pattern: /(?:\b(?:am|is|are)|'(?:m|s|re))\s+knowing\b/gi,
    replace: (match: string) =>
      /^(?:is|'s)\b/i.test(match) ? "knows" : "know",
    labelTr: "be knowing",
    turkishBrainTr: "'Biliyorum / tanıyorum' (-yor) yüzünden '-ing' eklenmiş.",
    ruleTr: "'know' durum fiilidir; '-ing' almaz ('know' veya süre için 'have known').",
  },
  {
    id: "rule-although-but",
    category: "clause-order",
    pattern: /,\s*but\b/gi,
    replace: ",",
    labelTr: "Although ... but",
    turkishBrainTr: "İki zıtlık bağlacı tek cümlede üst üste kullanılmış.",
    ruleTr: "Aynı cümlede hem 'although' hem 'but' olmaz; sadece birini kullan.",
  },
  {
    id: "rule-despite-of",
    category: "clause-order",
    pattern: /\bdespite\s+of\b/gi,
    replace: "despite",
    labelTr: "despite of",
    turkishBrainTr: "'in spite of' ile 'despite' birbirine karışmış.",
    ruleTr: "'despite' asla 'of' almaz ('despite the rain' veya 'in spite of the rain').",
  },
  {
    id: "rule-because-of-clause",
    category: "clause-order",
    pattern: /\bbecause\s+of\s+(I|you|he|she|it|we|they)\s+(am|is|are|was|were|have|has|had|can|could|didn't|don't|doesn't)\b/gi,
    replace: "because $1 $2",
    labelTr: "because of + tam cümle",
    turkishBrainTr: "'because' yerine tam cümlenin önüne 'because of' gelmiş.",
    ruleTr: "Özne+fiil varsa 'because', sadece isim öbeği varsa 'because of' kullanılır.",
  },
  {
    id: "rule-suggest-me-to",
    category: "clause-order",
    pattern: /\b(suggest(?:ed|s|ing)?)\s+(me|him|her|us|them|you)\s+to\s+([a-z]+)\b/gi,
    replace: (_, v: string, pron: string, base: string) => {
      const subjMap: Record<string, string> = {
        me: "I",
        him: "he",
        her: "she",
        us: "we",
        them: "they",
        you: "you",
      };
      return `${v} that ${subjMap[pron.toLowerCase()] ?? pron} ${base}`;
    },
    labelTr: "suggest + kişi + to V1",
    turkishBrainTr: "'advise me to' kalıbı 'suggest' fiiline taşınmış.",
    ruleTr: "'suggest' arkasından 'V-ing' veya 'that + özne + V1' alır.",
  },
  {
    id: "rule-look-forward-to-v1",
    category: "clause-order",
    pattern: /\blook(?:ing|s)?\s+forward\s+to\s+(see|meet|hear|work|visit|join|start|talk|come|have|receive|get|speak|read|learn|attend|travel|collaborate)\b/gi,
    replace: (match: string, v: string) => {
      const low = v.toLowerCase();
      const irregularIng: Record<string, string> = {
        see: "seeing",
        come: "coming",
        have: "having",
        receive: "receiving",
        get: "getting",
        collaborate: "collaborating",
      };
      const ing = irregularIng[low] ?? `${v}ing`;
      return match.replace(new RegExp(`${v}$`, "i"), ing);
    },
    labelTr: "look forward to + V1",
    turkishBrainTr: "'to' mastar sanılıp arkasına yalın fiil getirilmiş.",
    ruleTr: "'look forward to' içindeki 'to' edattır; arkasından V-ing ('meeting / hearing') gelir!",
  },
  {
    id: "rule-more-better",
    category: "adjective-adverb",
    pattern: /\bmore\s+(better|worse|bigger|faster|easier|cheaper|smarter)\b/gi,
    replace: "much $1",
    labelTr: "more + -er / better",
    turkishBrainTr: "'Daha' vurgusu çift karşılaştırmaya yol açmış.",
    ruleTr: "Çift comparative olmaz; vurgu için 'much better / far easier' kullan.",
  },
  {
    id: "rule-very-like",
    category: "adjective-adverb",
    pattern: /\bvery\s+(like|love|enjoy|hate|want)(?!-)\b/gi,
    replace: "really $1",
    labelTr: "very + fiil",
    turkishBrainTr: "Türkçede 'çok seviyorum' doğrudan fiil önüne geldiği için 'very like' kurulmuş.",
    ruleTr: "'very' fiil önüne gelmez; 'really like' veya sonda 'like ... very much' kullan.",
  },
  {
    id: "rule-speak-very-good",
    category: "adjective-adverb",
    pattern: /\b(speak(?:s|ing)?|spoke|play(?:s|ed|ing)?|cook(?:s|ed|ing)?|drive(?:s)?|drove|sing(?:s|ing)?|write(?:s)?|wrote)\s+([a-z]+\s+)?very\s+good\b/gi,
    replace: "$1 $2very well",
    labelTr: "fiil + very good",
    turkishBrainTr: "Türkçede 'iyi' hem sıfat hem zarftır; İngilizcede fiili nitelemek için zarf gerekir.",
    ruleTr: "İsimleri 'good' niteler ('good English'), fiilleri ise zarf olan 'well' niteler ('speaks English very well').",
  },
  {
    id: "rule-must-to",
    category: "wrong-verb",
    pattern: /\b(must|should|can|could|might)\s+to(?=\s+[a-z]+)/gi,
    replace: "$1",
    labelTr: "modal + to",
    turkishBrainTr: "'have to' alışkanlığı temel modal fiillere sıçramış.",
    ruleTr: "'must/should/can' sonrasında 'to' gelmez; yalın fiil (V1) gelir.",
  },
  {
    id: "rule-everyone-are",
    category: "agreement-pronoun",
    pattern: /\b(everyone|everybody|someone|somebody|nobody|no\s+one)((?:\s+(?:in|at|on|of)\s+(?:the\s+|my\s+|our\s+|this\s+)?[a-z]+)?)\s+(are|were|have)\b/gi,
    replace: (_, subj: string, prepPhrase: string, verb: string) => {
      const map: Record<string, string> = {
        are: "is",
        were: "was",
        have: "has",
      };
      return `${subj}${prepPhrase ?? ""} ${map[verb.toLowerCase()] ?? verb}`;
    },
    labelTr: "everyone + çoğul fiil",
    turkishBrainTr: "'Herkes' anlamca kalabalık olduğu için çoğul fiil seçilmiş.",
    ruleTr: "'everyone / everybody / nobody' daima TEKİL fiil alır ('is / was / has').",
  },
  {
    id: "rule-one-of-my-singular",
    category: "agreement-pronoun",
    pattern: /\bone\s+of\s+(my|our|the|these|those)\s+((?:(?:closest|best|oldest|favorite|favourite|good|main|biggest)\s+)?)(friend|teacher|student|colleague|book|movie|problem|reason)\b/gi,
    replace: "one of $1 $2$3s",
    labelTr: "one of + tekil isim",
    turkishBrainTr: "'Bir arkadaş' düşüncesiyle isim tekil bırakılmış.",
    ruleTr: "'one of + ÇOĞUL İSİM' gerekir ('one of my friends'), ama fiil tekil kalır!",
  },
  {
    id: "rule-according-to-me",
    category: "clause-order",
    pattern: /\baccording\s+to\s+me\b/gi,
    replace: "in my opinion",
    labelTr: "according to me",
    turkishBrainTr: "'Bana göre' ifadesi birebir 'according to me' diye çevrilmiş.",
    ruleTr: "Kendi fikrin için 'in my opinion' veya 'I think' kullan; 'according to' yalnızca dış kaynaklar içindir.",
  },
  {
    id: "rule-wait-you",
    category: "extra-preposition",
    pattern: /\b(wait(?:ed|ing|s)?)\s+(me|you|him|her|us|them)\b/gi,
    replace: "$1 for $2",
    labelTr: "wait + for eksik",
    turkishBrainTr: "Türkçede 'seni beklemek' edatsız olduğu için 'for' düşmüş.",
    ruleTr: "'wait' birini beklerken daima 'for' alır ('wait for you').",
  },
  {
    id: "rule-arrive-to",
    category: "extra-preposition",
    pattern: /\b([Aa]rriv(?:e|ed|es|ing))\s+to\s+(?:(the|a|an|my|our|your|his|her|their|this|that)\s+([a-z]+)|(work|school|home|class|office|airport|station|hotel|hospital|downtown)\b|([A-Z][a-z]+)\b)/g,
    replace: (_, v: string, det: string, noun: string, place: string, city: string) => {
      if (city) return `${v} in ${city}`;
      if (place) return place.toLowerCase() === "home" ? `${v} home` : `${v} at ${place}`;
      return `${v} at ${det} ${noun}`;
    },
    labelTr: "arrive + to",
    turkishBrainTr: "Türkçedeki '-e varmak' eki yüzünden 'to' eklenmiş.",
    ruleTr: "'arrive' asla 'to' almaz; küçük mekânlar için 'arrive at', şehir/ülke için 'arrive in' kullanılır.",
  },
  {
    id: "rule-reach-to",
    category: "extra-preposition",
    pattern: /\b(reach(?:ed|es|ing)?)\s+to\s+(a|an|the|our|my|your)(?!\s+(?:top|shelf|ceiling|sky|floor|ground|back|side|bottom|upper|lower|highest|handle|switch|knob)\b)\b/gi,
    replace: "$1 $2",
    labelTr: "reach + to",
    turkishBrainTr: "'ulaşmak' fiilindeki '-e/-a' yüzünden 'reach' sonrasına 'to' eklenmiş.",
    ruleTr: "'reach' geçişlidir; edatsız doğrudan nesne alır ('reach an agreement').",
  },
  {
    id: "rule-responsible-from",
    category: "extra-preposition",
    pattern: /\bresponsible\s+from\b/gi,
    replace: "responsible for",
    labelTr: "responsible from",
    turkishBrainTr: "Türkçedeki '-den sorumlu' eki 'from' olarak çevrilmiş.",
    ruleTr: "Doğru kalıp her zaman 'responsible FOR something' şeklindedir.",
  },
  {
    id: "rule-give-decision",
    category: "wrong-verb",
    pattern: /\b(giv(?:e|es|ing)|gave)\s+(a|an|the|my|your|our)?\s*((?:quick|tough|final|big|good|bad)\s+)?(decision)\b/gi,
    replace: (_, v: string, det: string, adj: string, noun: string) => {
      const low = v.toLowerCase();
      const mapped =
        low === "gave" ? "made" : low === "giving" ? "making" : low === "gives" ? "makes" : "make";
      const d = det ? `${det} ` : "";
      const a = adj ?? "";
      return `${mapped} ${d}${a}${noun}`;
    },
    labelTr: "give a decision",
    turkishBrainTr: "Türkçedeki 'karar vermek' fiili birebir 'give' olarak kurulmuş.",
    ruleTr: "İngilizcede karar verirken 'make a decision' kullanılır.",
  },
  {
    id: "rule-make-homework",
    category: "wrong-verb",
    pattern: /\b(mak(?:e|es|ing)|made)\s+(my|your|his|her|our|their|the)?\s*(homework|housework|laundry)\b/gi,
    replace: (_, v: string, det: string, noun: string) => {
      const low = v.toLowerCase();
      const mapped =
        low === "made" ? "did" : low === "making" ? "doing" : low === "makes" ? "does" : "do";
      const d = det ? `${det} ` : "";
      return `${mapped} ${d}${noun}`;
    },
    labelTr: "make homework",
    turkishBrainTr: "'yapmak' fiili görev/ödev bağlamında 'make' ile karıştırılmış.",
    ruleTr: "Ödev ve ev işleri için 'do' kullanılır ('do your homework', 'do laundry').",
  },
  {
    id: "rule-close-tv",
    category: "wrong-verb",
    pattern: /\b(clos(?:e|ed|es|ing))\s+(the\s+)?(tv|television|radio|ac|heater|stove)\b/gi,
    replace: (_, v: string, det: string, noun: string) => {
      const low = v.toLowerCase();
      const mapped =
        low === "closed"
          ? "turned off"
          : low === "closing"
            ? "turning off"
            : low === "closes"
              ? "turns off"
              : "turn off";
      return `${mapped} ${det ?? ""}${noun}`;
    },
    labelTr: "close the TV",
    turkishBrainTr: "Türkçede cihaz kapatmak için de 'kapatmak' dendiğinden 'close' seçilmiş.",
    ruleTr: "Elektrikli cihazlar için 'turn off / switch off' kullanılır.",
  },
  {
    id: "rule-am-graduated",
    category: "to-be-trap",
    pattern: /\b(I)\s+(?:am|was)\s+graduated\b/gi,
    replace: "$1 graduated",
    labelTr: "am graduated",
    turkishBrainTr: "'Mezunum / mezun oldum' ifadesi edilgen gibi kurulmuş.",
    ruleTr: "'graduate' aktif fiildir: 'I graduated from...' kullanılır.",
  },
  {
    id: "rule-recommend-me-to",
    category: "clause-order",
    pattern: /\b(recommend(?:ed|s|ing)?)\s+(me|him|her|us|them)\s+to\s+([a-z]+)\b/gi,
    replace: (_, verb: string, obj: string, base: string) => {
      const subjMap: Record<string, string> = {
        me: "I",
        him: "he",
        her: "she",
        us: "we",
        them: "they",
      };
      return `${verb} that ${subjMap[obj.toLowerCase()] ?? obj} ${base}`;
    },
    labelTr: "recommend + kişi + to",
    turkishBrainTr: "'advise me to' kalıbı 'recommend' fiiline de taşınmış.",
    ruleTr: "'recommend' sonrasında 'that + özne + V1' veya 'V-ing' kullanılır.",
  },
];

export const TURKLISH_SCANNER_RULE_COUNT = TURKLISH_SCANNER_RULES.length;

export interface TurklishScanHit {
  ruleId: string;
  category: TurklishCategoryId;
  start: number;
  end: number;
  matchedText: string;
  replacementEn: string;
  labelTr: string;
  turkishBrainTr: string;
  ruleTr: string;
}

export interface TurklishScanReport {
  originalText: string;
  hits: TurklishScanHit[];
  suggestedRewriteEn: string;
  clean: boolean;
}

export const TURKLISH_SCANNER_PRESETS: readonly {
  id: string;
  labelTr: string;
  text: string;
}[] = [
  {
    id: "preset-meeting",
    labelTr: "Toplantı E-postası (4 tuzak)",
    text: "I am agree that we must to discuss about the new informations tomorrow.",
  },
  {
    id: "preset-daily",
    labelTr: "Günlük Sohbet (3 tuzak)",
    text: "I very like to listen music after I go to home.",
  },
  {
    id: "preset-ielts",
    labelTr: "IELTS Paragrafı (4 tuzak)",
    text: "Although there are too much people in the city, but everyone are looking forward to meet the mayor.",
  },
  {
    id: "preset-story",
    labelTr: "Geçmiş Anı (4 tuzak)",
    text: "Despite of the rain, she didn't went early and explained me why she married with him.",
  },
  {
    id: "preset-career",
    labelTr: "Kariyer & İş (4 tuzak)",
    text: "According to me, I am graduated early and I am responsible from helping teams give a decision.",
  },
  {
    id: "preset-errands",
    labelTr: "Ev & Seyahat (4 tuzak)",
    text: "I will wait you until we arrive to the hotel, then please close the TV and make your homework.",
  },
] as const;

/**
 * Verilen herhangi bir İngilizce metni çevrimdışı olarak tüm Turklish kurallarıyla tarar.
 */
export function scanTurklishText(input: string): TurklishScanReport {
  const originalText = input.trim();
  if (!originalText) {
    return {
      originalText: "",
      hits: [],
      suggestedRewriteEn: "",
      clean: true,
    };
  }

  const rawHits: TurklishScanHit[] = [];

  for (const rule of TURKLISH_SCANNER_RULES) {
    const flags = rule.pattern.flags.includes("g")
      ? rule.pattern.flags
      : `${rule.pattern.flags}g`;
    const re = new RegExp(rule.pattern.source, flags);
    let m: RegExpExecArray | null;
    while ((m = re.exec(originalText)) !== null) {
      if (m[0].length === 0) break;
      if (
        rule.id === "rule-although-but" &&
        !/\b(?:although|though|even\s+though)\b[^.!?]*$/i.test(
          originalText.slice(0, m.index)
        )
      ) {
        continue;
      }
      if (
        rule.id === "rule-when-will" &&
        /^when\b/i.test(m[0]) &&
        !/\bthat\s*$/i.test(originalText.slice(0, m.index)) &&
        /\b(?:know|knows|knew|known|knowing|sure|certain|ask|asks|asked|asking|wonder|wonders|wondered|wondering|tell|tells|told|telling|check|checks|checked|decide|decides|decided|confirm|confirms|explain|explains|see|remember|forget|predict|clarify|curious|idea|matter)\b(?:\s+(?:me|us|him|her|them|you|out|about))?\s*$/i.test(
          originalText.slice(0, m.index)
        )
      ) {
        continue;
      }
      const matchedText = m[0];
      const captureArgs = m.slice(1).map((g) => g ?? "");
      let replacementEn =
        typeof rule.replace === "string"
          ? rule.replace.replace(/\$(\d+)/g, (_, idxStr: string) => {
              const i = Number(idxStr) - 1;
              return captureArgs[i] ?? "";
            })
          : rule.replace(matchedText, ...captureArgs);

      replacementEn = replacementEn.replace(/\s+/g, " ").trim();
      if (
        matchedText.length > 0 &&
        /^[A-Z]/.test(matchedText) &&
        /^[a-z]/.test(replacementEn)
      ) {
        replacementEn =
          replacementEn.charAt(0).toUpperCase() + replacementEn.slice(1);
      }

      rawHits.push({
        ruleId: rule.id,
        category: rule.category,
        start: m.index,
        end: m.index + matchedText.length,
        matchedText,
        replacementEn,
        labelTr: rule.labelTr,
        turkishBrainTr: rule.turkishBrainTr,
        ruleTr: rule.ruleTr,
      });
    }
  }

  // Çakışan eşleşmeleri en erken ve en uzun lehine temizle
  rawHits.sort((a, b) => a.start - b.start || b.end - a.end);
  const hits: TurklishScanHit[] = [];
  let lastEnd = -1;
  for (const hit of rawHits) {
    if (hit.start >= lastEnd) {
      hits.push(hit);
      lastEnd = hit.end;
    }
  }

  // Temiz öneri cümlesini oluştur
  let suggestedRewriteEn = originalText;
  if (hits.length > 0) {
    let cursor = 0;
    const chunks: string[] = [];
    for (const hit of hits) {
      chunks.push(originalText.slice(cursor, hit.start));
      chunks.push(hit.replacementEn);
      cursor = hit.end;
    }
    chunks.push(originalText.slice(cursor));
    suggestedRewriteEn = chunks
      .join("")
      .replace(/\s+/g, " ")
      .replace(/\s+([?.!,])/g, "$1")
      .trim();
    if (suggestedRewriteEn.length > 0) {
      suggestedRewriteEn =
        suggestedRewriteEn.charAt(0).toUpperCase() +
        suggestedRewriteEn.slice(1);
    }
  }

  return {
    originalText,
    hits,
    suggestedRewriteEn,
    clean: hits.length === 0,
  };
}

export function filterTurklishCases(
  category: TurklishCategoryId | "ALL"
): TurklishCase[] {
  if (category === "ALL") return TURKLISH_CASES;
  return TURKLISH_CASES.filter((c) => c.category === category);
}

/**
 * Her vaka için seçenekleri deterministik olarak karıştırır ki doğru cevap
 * hep ilk düğmede kalmasın.
 */
export function getOrderedFixChoices(item: TurklishCase): {
  choices: string[];
  correctIndex: number;
} {
  let hash = 0;
  for (let i = 0; i < item.id.length; i++) {
    hash = (hash * 31 + item.id.charCodeAt(i)) >>> 0;
  }
  const shift = hash % item.fixChoices.length;
  const indexed = item.fixChoices.map((text, origIdx) => ({ text, origIdx }));
  const rotated = [...indexed.slice(shift), ...indexed.slice(0, shift)];
  const correctIndex = rotated.findIndex(
    (x) => x.origIdx === item.correctFixIndex
  );
  return {
    choices: rotated.map((x) => x.text),
    correctIndex: correctIndex >= 0 ? correctIndex : 0,
  };
}
