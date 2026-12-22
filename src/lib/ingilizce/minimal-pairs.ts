export type MinimalPairGroupId =
  | "can-cant"
  | "short-long-i"
  | "ae-eh"
  | "v-w"
  | "th-s"
  | "dh-d"
  | "oo-u"
  | "er-aw"
  | "uh-ah"
  | "ch-sh"
  | "final-voicing"
  | "word-stress";

export type MinimalPairSide = "A" | "B";

export interface MinimalPairGroupMeta {
  id: MinimalPairGroupId;
  labelTr: string;
  shortLabelTr: string;
  contrastLabel: string;
  ipaContrast: string;
  descriptionTr: string;
  /** Vurgu veya zayıf formun yalnızca cümle içinde doğru duyulduğu gruplar (ör. can/can't, isim/fiil vurgusu) */
  requiresSentenceContext?: boolean;
}

export interface MinimalPairVariant {
  word: string;
  ipa: string;
  tr: string;
  sentenceEn: string;
  sentenceTr: string;
  breathGroups: readonly string[];
}

export interface MinimalPairItem {
  id: string;
  group: MinimalPairGroupId;
  sideA: MinimalPairVariant;
  sideB: MinimalPairVariant;
  /** Dil, dudak ve çene pozisyonu rehberi */
  mouthTipTr: string;
  /** Amerikan İngilizcesinde bu ikiliyi ayıran asıl akustik ipucu */
  usKeyRuleTr: string;
}

export const MINIMAL_PAIR_GROUPS: readonly MinimalPairGroupMeta[] = [
  {
    id: "can-cant",
    labelTr: "can / can't Vurgusu",
    shortLabelTr: "can / can't",
    contrastLabel: "can ↔ can't",
    ipaContrast: "/kən/ ↔ /kænt/",
    descriptionTr: "Amerikan konuşmasında 'can't' sonundaki t çoğu zaman duyulmaz; ayrımı ünlü kalitesi ve ritim belirler.",
    requiresSentenceContext: true,
  },
  {
    id: "short-long-i",
    labelTr: "Kısa /ɪ/ ↔ Uzun /iː/",
    shortLabelTr: "ship / sheep",
    contrastLabel: "ship ↔ sheep",
    ipaContrast: "/ɪ/ ↔ /iː/",
    descriptionTr: "Türkçedeki tek 'i' sesi İngilizcede iki ayrı ünlüdür: gevşek kısa /ɪ/ ve gergin gülümseyen /iː/.",
  },
  {
    id: "ae-eh",
    labelTr: "Geniş /æ/ ↔ Orta /ɛ/",
    shortLabelTr: "bad / bed",
    contrastLabel: "bad ↔ bed",
    ipaContrast: "/æ/ ↔ /ɛ/",
    descriptionTr: "'bad' derken çene aşağı açılır ve ses genişler; 'bed' derken ağız daha dar ve nötr kalır.",
  },
  {
    id: "v-w",
    labelTr: "Dişli /v/ ↔ Yuvarlak /w/",
    shortLabelTr: "very / wary",
    contrastLabel: "very ↔ wary",
    ipaContrast: "/v/ ↔ /w/",
    descriptionTr: "/v/ üst dişin alt dudağa değmesiyle çıkar; /w/ sesinde dişler asla dudağa değmez, dudaklar öpücük gibi yuvarlanır.",
  },
  {
    id: "th-s",
    labelTr: "Peltek /θ/ ↔ Keskin /s/",
    shortLabelTr: "think / sink",
    contrastLabel: "think ↔ sink",
    ipaContrast: "/θ/ ↔ /s/",
    descriptionTr: "/θ/ için dil ucu üst ve alt ön dişlerin tam arasına hafifçe dokunur ve hava sessizce akar.",
  },
  {
    id: "dh-d",
    labelTr: "Ötümlü /ð/ ↔ Sert /d/",
    shortLabelTr: "they / day",
    contrastLabel: "they ↔ day",
    ipaContrast: "/ð/ ↔ /d/",
    descriptionTr: "'they, then, there' başındaki /ð/ sesinde dil ucu dişlere yaslanıp boğazdan titreşir; sert Türkçedeki 'd' gibi patlamaz.",
  },
  {
    id: "oo-u",
    labelTr: "Gevşek /ʊ/ ↔ Uzun /uː/",
    shortLabelTr: "full / fool",
    contrastLabel: "full ↔ fool",
    ipaContrast: "/ʊ/ ↔ /uː/",
    descriptionTr: "'full' ve 'look' kısa, gevşek dudakla çıkar; 'fool' ve 'pool' dudakları öne uzatarak uzun söylenir.",
  },
  {
    id: "er-aw",
    labelTr: "Amerikan /ɜːr/ ↔ Açık /ɔː/",
    shortLabelTr: "work / walk",
    contrastLabel: "work ↔ walk",
    ipaContrast: "/ɜːr/ ↔ /ɔː/",
    descriptionTr: "Amerikan R'si ('work, word') dil ortasını geriye kıvırır; 'walk' kelimesindeki 'l' ise tamamen sessizdir.",
  },
  {
    id: "uh-ah",
    labelTr: "Kısa /ʌ/ ↔ Açık /ɑː/",
    shortLabelTr: "cup / cop",
    contrastLabel: "cup ↔ cop",
    ipaContrast: "/ʌ/ ↔ /ɑː/",
    descriptionTr: "Amerikan İngilizcesinde 'cup' merkezde kısa ve gevşek çıkar; 'cop' ve 'hot' çeneyi indirerek açık /ɑː/ ile söylenir.",
  },
  {
    id: "ch-sh",
    labelTr: "Patlamalı /tʃ/ ↔ Akıcı /ʃ/",
    shortLabelTr: "cheap / sheep",
    contrastLabel: "cheap ↔ sheep",
    ipaContrast: "/tʃ/ ↔ /ʃ/",
    descriptionTr: "/tʃ/ ('cheap, watch') havayı önce durdurup sonra patlatır; /ʃ/ ('sheep, wash') hiç durmadan kesintisiz akar.",
  },
  {
    id: "final-voicing",
    labelTr: "Sondaki Ötümlü Ünsüz",
    shortLabelTr: "back / bag",
    contrastLabel: "back ↔ bag",
    ipaContrast: "/k, t, p/ ↔ /ɡ, d, b/",
    descriptionTr: "Amerikan kulağı sondaki harften çok önceki ünlünün süresini dinler: 'bag' ve 'ride' belirgin biçimde daha uzun akar.",
  },
  {
    id: "word-stress",
    labelTr: "İsim ↔ Fiil Vurgusu",
    shortLabelTr: "REcord / reCORD",
    contrastLabel: "İsim ↔ Fiil",
    ipaContrast: "1. hece ↔ 2. hece",
    descriptionTr: "Aynı yazılan iki heceli kelimelerde vurgu baştaysa isim (REcord), sondaysa fiil (reCORD) olur ve ilk ünlü zayıflar.",
    requiresSentenceContext: true,
  },
] as const;

export function requiresMinimalPairSentenceContext(
  groupId: MinimalPairGroupId
): boolean {
  const meta = MINIMAL_PAIR_GROUPS.find((g) => g.id === groupId);
  return Boolean(meta?.requiresSentenceContext);
}

export const MINIMAL_PAIR_ITEMS: readonly MinimalPairItem[] = [
  // =========================================================================
  // 1. can / can't (4)
  // =========================================================================
  {
    id: "mp-cc-01",
    group: "can-cant",
    sideA: {
      word: "can",
      ipa: "/kən/",
      tr: "yapabilirim (zayıf, hızlı)",
      sentenceEn: "I can drive you to the airport tomorrow morning.",
      sentenceTr: "Yarın sabah seni havalimanına arabayla bırakabilirim.",
      breathGroups: ["I can drive you to the airport", "tomorrow morning."],
    },
    sideB: {
      word: "can't",
      ipa: "/kænt/",
      tr: "yapamam (vurgulu, geniş æ)",
      sentenceEn: "I can't drive you to the airport tomorrow morning.",
      sentenceTr: "Yarın sabah seni havalimanına arabayla bırakamam.",
      breathGroups: ["I can't drive you to the airport", "tomorrow morning."],
    },
    mouthTipTr: "Olumlu 'can' cümle içinde 'k'n' gibi küçülüp geçer; olumsuz 'can't' geniş 'æ' ünlüsüyle vurgulanır ve sonunda boğazda ani bir durakla (glottal stop) kesilir.",
    usKeyRuleTr: "ABD'de sondaki 't' harfini arama; 'can' hızlı ve zayıf (k'n), 'can't' ise vurgulu ve açık (kænt) duyulur.",
  },
  {
    id: "mp-cc-02",
    group: "can-cant",
    sideA: {
      word: "can",
      ipa: "/kən/",
      tr: "karşılayabiliriz (hızlı)",
      sentenceEn: "We can afford a bigger place near downtown.",
      sentenceTr: "Şehir merkezine yakın daha büyük bir yeri karşılayabiliriz.",
      breathGroups: ["We can afford a bigger place", "near downtown."],
    },
    sideB: {
      word: "can't",
      ipa: "/kænt/",
      tr: "karşılayamayız (vurgulu)",
      sentenceEn: "We can't afford a bigger place near downtown.",
      sentenceTr: "Şehir merkezine yakın daha büyük bir yeri karşılayamayız.",
      breathGroups: ["We can't afford a bigger place", "near downtown."],
    },
    mouthTipTr: "'We can afford' derken asıl vurgu 'afford' üzerindedir. 'We can't afford' derken ise hem 'can't' hem 'afford' baskılı çıkar.",
    usKeyRuleTr: "Olumsuz 'can't' cümlede neredeyse her zaman ana fiil kadar güçlü vurgulanır.",
  },
  {
    id: "mp-cc-03",
    group: "can-cant",
    sideA: {
      word: "can",
      ipa: "/kən/",
      tr: "kalabilir (zayıf)",
      sentenceEn: "She can stay until the end of the meeting.",
      sentenceTr: "Toplantının sonuna kadar kalabilir.",
      breathGroups: ["She can stay", "until the end of the meeting."],
    },
    sideB: {
      word: "can't",
      ipa: "/kænt/",
      tr: "kalamaz (vurgulu)",
      sentenceEn: "She can't stay until the end of the meeting.",
      sentenceTr: "Toplantının sonuna kadar kalamaz.",
      breathGroups: ["She can't stay", "until the end of the meeting."],
    },
    mouthTipTr: "Dudaklarını 'can' için neredeyse hiç açma (k'n stay); 'can't' için çeneni hafifçe aşağı indir (kæn' stay).",
    usKeyRuleTr: "Ünsüzden önce ('can't stay') sondaki t tamamen yutulur; tek ipucu uzun ve açık /æ/ sesidir.",
  },
  {
    id: "mp-cc-04",
    group: "can-cant",
    sideA: {
      word: "can",
      ipa: "/kən/",
      tr: "yetişebilirim (zayıf)",
      sentenceEn: "I can make it to dinner by seven.",
      sentenceTr: "Saat yediye kadar akşam yemeğine yetişebilirim.",
      breathGroups: ["I can make it to dinner", "by seven."],
    },
    sideB: {
      word: "can't",
      ipa: "/kænt/",
      tr: "yetişemem (vurgulu)",
      sentenceEn: "I can't make it to dinner by seven.",
      sentenceTr: "Saat yediye kadar akşam yemeğine yetişemem.",
      breathGroups: ["I can't make it to dinner", "by seven."],
    },
    mouthTipTr: "'I can make it' tek nefeste 'I k'n make it' gibi akar; 'I can't make it' derken 'can't' belirgin biçimde çeneyi açıp duraklar.",
    usKeyRuleTr: "Restoran ve davet planlarında 'can make it / can't make it' ayrımı tamamen ritim ve /æ/ vurgusuna dayanır.",
  },

  // =========================================================================
  // 2. ship / sheep — Kısa /ɪ/ ↔ Uzun /iː/ (4)
  // =========================================================================
  {
    id: "mp-ii-01",
    group: "short-long-i",
    sideA: {
      word: "ship",
      ipa: "/ʃɪp/",
      tr: "gemi",
      sentenceEn: "The cargo ship arrived at the Seattle port early.",
      sentenceTr: "Kargo gemisi Seattle limanına erken ulaştı.",
      breathGroups: ["The cargo ship arrived", "at the Seattle port early."],
    },
    sideB: {
      word: "sheep",
      ipa: "/ʃiːp/",
      tr: "koyun",
      sentenceEn: "The white sheep stayed near the wooden fence.",
      sentenceTr: "Beyaz koyun ahşap çitin yanında kaldı.",
      breathGroups: ["The white sheep stayed", "near the wooden fence."],
    },
    mouthTipTr: "'ship' için dudaklarını gevşek tut ve Türkçe 'i' ile 'ı' arasında çok kısa bir ses çıkar. 'sheep' için gülümser gibi dudak köşelerini yana çek ve uzat.",
    usKeyRuleTr: "Sadece süre değil, ses rengi de değişir: /ɪ/ gevşek ve alçak, /iː/ gergin ve parlaktır.",
  },
  {
    id: "mp-ii-02",
    group: "short-long-i",
    sideA: {
      word: "live",
      ipa: "/lɪv/",
      tr: "yaşamak",
      sentenceEn: "They live ten minutes away from the subway station.",
      sentenceTr: "Metro istasyonuna on dakika mesafede yaşıyorlar.",
      breathGroups: ["They live ten minutes away", "from the subway station."],
    },
    sideB: {
      word: "leave",
      ipa: "/liːv/",
      tr: "ayrılmak / çıkmak",
      sentenceEn: "They leave ten minutes early to avoid traffic.",
      sentenceTr: "Trafikten kaçınmak için on dakika erken çıkıyorlar.",
      breathGroups: ["They leave ten minutes early", "to avoid traffic."],
    },
    mouthTipTr: "'live' hızlı ve gevşek bir darbeyle biter; 'leave' derken dilin üst damağa yaklaşır ve ses belirgin uzar.",
    usKeyRuleTr: "Günlük konuşmada 'I live here' ile 'I leave here' farkı tamamen /ɪ/ ve /iː/ gerginliğindedir.",
  },
  {
    id: "mp-ii-03",
    group: "short-long-i",
    sideA: {
      word: "bit",
      ipa: "/bɪt/",
      tr: "biraz / parça",
      sentenceEn: "Could you turn the music down a little bit?",
      sentenceTr: "Müziği birazcık kısabilir misin?",
      breathGroups: ["Could you turn the music down", "a little bit?"],
    },
    sideB: {
      word: "beat",
      ipa: "/biːt/",
      tr: "ritim / yenmek",
      sentenceEn: "We left early to beat the rush hour traffic.",
      sentenceTr: "Yoğun saat trafiğini atlatmak için erken çıktık.",
      breathGroups: ["We left early", "to beat the rush hour traffic."],
    },
    mouthTipTr: "'bit' kısa ve ani kesilir; 'beat' derken dudak köşeleri gerilir.",
    usKeyRuleTr: "Sert 't' ile biten kelimelerde dahi /iː/ ('beat') açıkça daha parlak ve keskin tınlar.",
  },
  {
    id: "mp-ii-04",
    group: "short-long-i",
    sideA: {
      word: "slip",
      ipa: "/slɪp/",
      tr: "kaymak / fiş",
      sentenceEn: "Be careful not to slip on the wet sidewalk.",
      sentenceTr: "Islak kaldırımda kaymamaya dikkat et.",
      breathGroups: ["Be careful not to slip", "on the wet sidewalk."],
    },
    sideB: {
      word: "sleep",
      ipa: "/sliːp/",
      tr: "uyumak / uyku",
      sentenceEn: "I barely got five hours of sleep last night.",
      sentenceTr: "Dün gece zar zor beş saat uyku uyudum.",
      breathGroups: ["I barely got five hours of sleep", "last night."],
    },
    mouthTipTr: "'slip' gevşek kısa /ɪ/ ile hemen biter; 'sleep' gergin ve uzun /iː/ ile akar.",
    usKeyRuleTr: "'sit/seat', 'fit/feet' ve 'slip/sleep' ikililerinde dudağı germek /iː/ sesini anında netleştirir.",
  },

  // =========================================================================
  // 3. bad / bed — Geniş /æ/ ↔ Orta /ɛ/ (4)
  // =========================================================================
  {
    id: "mp-ae-01",
    group: "ae-eh",
    sideA: {
      word: "bad",
      ipa: "/bæd/",
      tr: "kötü",
      sentenceEn: "That sounded like a really bad idea at first.",
      sentenceTr: "Başta gerçekten kötü bir fikir gibi gelmişti.",
      breathGroups: ["That sounded like a really bad idea", "at first."],
    },
    sideB: {
      word: "bed",
      ipa: "/bɛd/",
      tr: "yatak",
      sentenceEn: "I crawled into bed right after the late flight.",
      sentenceTr: "Geç uçuşun hemen ardından yatağa girdim.",
      breathGroups: ["I crawled into bed", "right after the late flight."],
    },
    mouthTipTr: "'bad' derken çeneni abartılı biçimde aşağı aç ve 'e' ile 'a' arasında geniş bir ses ver. 'bed' ise Türkçedeki kısa, dar 'e'ye çok yakındır.",
    usKeyRuleTr: "Amerikan İngilizcesinde /æ/ ünlüsü İngiliz İngilizcesine göre daha uzun ve belirgin biçimde açıktır.",
  },
  {
    id: "mp-ae-02",
    group: "ae-eh",
    sideA: {
      word: "man",
      ipa: "/mæn/",
      tr: "adam (tekil)",
      sentenceEn: "The man at the counter handed me a free sample.",
      sentenceTr: "Tezgâhtaki adam bana ücretsiz bir tadımlık uzattı.",
      breathGroups: ["The man at the counter", "handed me a free sample."],
    },
    sideB: {
      word: "men",
      ipa: "/mɛn/",
      tr: "adamlar (çoğul)",
      sentenceEn: "Two men in uniforms checked our tickets at the gate.",
      sentenceTr: "Üniformalı iki adam kapıda biletlerimizi kontrol etti.",
      breathGroups: ["Two men in uniforms", "checked our tickets at the gate."],
    },
    mouthTipTr: "'man' derken ağzın geniş açılır ve 'n'den önce ses biraz esner; 'men' kısa ve derli topludur.",
    usKeyRuleTr: "'man' ve 'men' ayrımı tekil/çoğul anlamını taşıdığı için çene açıklığını ihmal etme.",
  },
  {
    id: "mp-ae-03",
    group: "ae-eh",
    sideA: {
      word: "pan",
      ipa: "/pæn/",
      tr: "tava",
      sentenceEn: "Heat the olive oil in a heavy pan for two minutes.",
      sentenceTr: "Zeytinyağını kalın bir tavada iki dakika ısıt.",
      breathGroups: ["Heat the olive oil in a heavy pan", "for two minutes."],
    },
    sideB: {
      word: "pen",
      ipa: "/pɛn/",
      tr: "tükenmez kalem",
      sentenceEn: "Could I borrow a pen to sign the hotel receipt?",
      sentenceTr: "Otel fişini imzalamak için bir kalem ödünç alabilir miyim?",
      breathGroups: ["Could I borrow a pen", "to sign the hotel receipt?"],
    },
    mouthTipTr: "'pan' için çeneyi indir ve geniş /æ/ çıkar; 'pen' için ağız neredeyse sabit kalır.",
    usKeyRuleTr: "Kasada 'Can I borrow a pen?' derken ağzı fazla açarsan karşındaki 'pan' (tava) anlayabilir.",
  },
  {
    id: "mp-ae-04",
    group: "ae-eh",
    sideA: {
      word: "salary",
      ipa: "/ˈsæləri/",
      tr: "maaş",
      sentenceEn: "They posted the full salary range right in the job listing.",
      sentenceTr: "İş ilanında tüm maaş aralığını doğrudan paylaştılar.",
      breathGroups: ["They posted the full salary range", "right in the job listing."],
    },
    sideB: {
      word: "celery",
      ipa: "/ˈsɛləri/",
      tr: "kereviz sapı",
      sentenceEn: "Buffalo wings usually come with ranch dressing and celery.",
      sentenceTr: "Buffalo tavuk kanatları genelde ranch sos ve kereviz sapıyla gelir.",
      breathGroups: ["Buffalo wings usually come", "with ranch dressing and celery."],
    },
    mouthTipTr: "'salary' ilk hecede çeneyi aşağı açan geniş /æ/ ile başlar; 'celery' dar ve kısa /ɛ/ ile açılır.",
    usKeyRuleTr: "İş mülakatında 'salary' derken ağzını açmazsan kulağa 'celery' (kereviz) gibi gelebilir!",
  },

  // =========================================================================
  // 4. very / wary — Dişli /v/ ↔ Yuvarlak /w/ (4)
  // =========================================================================
  {
    id: "mp-vw-01",
    group: "v-w",
    sideA: {
      word: "very",
      ipa: "/ˈvɛri/",
      tr: "çok",
      sentenceEn: "The barista was very friendly even during the morning rush.",
      sentenceTr: "Barista sabah yoğunluğunda bile çok güler yüzlüydü.",
      breathGroups: ["The barista was very friendly", "even during the morning rush."],
    },
    sideB: {
      word: "wary",
      ipa: "/ˈwɛri/",
      tr: "temkinli / tedbirli",
      sentenceEn: "Buyers are wary of hidden fees on rental agreements.",
      sentenceTr: "Alıcılar kira sözleşmelerindeki gizli ücretlere karşı temkinli.",
      breathGroups: ["Buyers are wary of hidden fees", "on rental agreements."],
    },
    mouthTipTr: "'very' başlarken üst ön dişlerin mutlaka alt dudağına dokunup titreşsin. 'wary' başlarken dudaklarını 'u' der gibi öne yuvarla, dişlerin hiç değmesin.",
    usKeyRuleTr: "Türkçede /w/ sesi olmadığı için kulağımız ikisini de 'v' gibi birleştirebilir; dudak hareketi sesin rengini tamamen değiştirir.",
  },
  {
    id: "mp-vw-02",
    group: "v-w",
    sideA: {
      word: "vest",
      ipa: "/vɛst/",
      tr: "yelek",
      sentenceEn: "He wore a warm fleece vest over his flannel shirt.",
      sentenceTr: "Oduncu gömleğinin üstüne sıcak bir polar yelek giydi.",
      breathGroups: ["He wore a warm fleece vest", "over his flannel shirt."],
    },
    sideB: {
      word: "west",
      ipa: "/wɛst/",
      tr: "batı",
      sentenceEn: "Take the highway heading west toward the coast.",
      sentenceTr: "Sahile doğru batı yönüne giden otoyola gir.",
      breathGroups: ["Take the highway heading west", "toward the coast."],
    },
    mouthTipTr: "'vest' = diş alt dudağa değer (v-v-vest). 'west' = dudaklar öne büzülür ve açılır (oo-west).",
    usKeyRuleTr: "Yol tarifinde 'west' derken dişin dudağına değerse 'vest' (yelek) gibi duyulur.",
  },
  {
    id: "mp-vw-03",
    group: "v-w",
    sideA: {
      word: "vine",
      ipa: "/vaɪn/",
      tr: "asma / sarmaşık",
      sentenceEn: "Fresh tomatoes taste way better straight off the vine.",
      sentenceTr: "Taze domatesler dalından yeni koparıldığında çok daha lezzetli olur.",
      breathGroups: ["Fresh tomatoes taste way better", "straight off the vine."],
    },
    sideB: {
      word: "wine",
      ipa: "/waɪn/",
      tr: "şarap",
      sentenceEn: "Would you like to see the wine list with dinner?",
      sentenceTr: "Akşam yemeğiyle birlikte şarap listesini görmek ister misiniz?",
      breathGroups: ["Would you like to see the wine list", "with dinner?"],
    },
    mouthTipTr: "'wine' kelimesine minik bir 'u' ile başla: 'u-ayn'. 'vine' ise net bir diş-dudak titreşimiyle açılır.",
    usKeyRuleTr: "Restoranda 'red wine' isterken dudaklarını yuvarlamak anında daha doğal Amerikan tınısı verir.",
  },
  {
    id: "mp-vw-04",
    group: "v-w",
    sideA: {
      word: "vet",
      ipa: "/vɛt/",
      tr: "veteriner",
      sentenceEn: "We're taking our dog to the vet for his annual shots.",
      sentenceTr: "Köpeğimizi yıllık aşıları için veterinere götürüyoruz.",
      breathGroups: ["We're taking our dog to the vet", "for his annual shots."],
    },
    sideB: {
      word: "wet",
      ipa: "/wɛt/",
      tr: "ıslak",
      sentenceEn: "Leave your wet umbrella in the stand by the door.",
      sentenceTr: "Islak şemsiyeni kapının yanındaki şemsiyeliğe bırak.",
      breathGroups: ["Leave your wet umbrella", "in the stand by the door."],
    },
    mouthTipTr: "'vet' derken üst dişin alt dudağını hafifçe ısırır; 'wet' derken dudakların tamamen öne uzanır ve dişler temas etmez.",
    usKeyRuleTr: "Kısa kelimelerde /v/ ve /w/ karışıklığı anında göze çarpar; aynada dudak yuvarlamasını görmek en hızlı çözümdür.",
  },

  // =========================================================================
  // 5. think / sink — Peltek /θ/ ↔ Keskin /s/ (4)
  // =========================================================================
  {
    id: "mp-th-01",
    group: "th-s",
    sideA: {
      word: "think",
      ipa: "/θɪŋk/",
      tr: "düşünmek",
      sentenceEn: "I think we should book the nonstop flight tonight.",
      sentenceTr: "Bence bu akşam aktarmasız uçuşu ayırtmalıyız.",
      breathGroups: ["I think we should book", "the nonstop flight tonight."],
    },
    sideB: {
      word: "sink",
      ipa: "/sɪŋk/",
      tr: "lavabo / batmak",
      sentenceEn: "Just rinse the mug and leave it in the kitchen sink.",
      sentenceTr: "Kupayı sadece sudan geçirip mutfak lavabosuna bırak.",
      breathGroups: ["Just rinse the mug", "and leave it in the kitchen sink."],
    },
    mouthTipTr: "'think' derken dil ucunu ön dişlerin arasından çok az dışarı çıkarıp yumuşakça üfle. Dil içeride kalırsa 'sink' (keskin s) çıkar.",
    usKeyRuleTr: "'th' sesini 't' veya 's' olarak söyleme alışkanlığı kırıldığında akıcılık algısı bir üst lige çıkar.",
  },
  {
    id: "mp-th-02",
    group: "th-s",
    sideA: {
      word: "thank",
      ipa: "/θæŋk/",
      tr: "teşekkür etmek",
      sentenceEn: "I wanted to thank you for covering my shift yesterday.",
      sentenceTr: "Dün vardiyamı devraldığın için sana teşekkür etmek istedim.",
      breathGroups: ["I wanted to thank you", "for covering my shift yesterday."],
    },
    sideB: {
      word: "sank",
      ipa: "/sæŋk/",
      tr: "battı (sink geçmiş)",
      sentenceEn: "My heart sank when I saw the flight delay alert.",
      sentenceTr: "Uçuş rötarı bildirimini görünce içim cız etti.",
      breathGroups: ["My heart sank", "when I saw the flight delay alert."],
    },
    mouthTipTr: "Her gün onlarca kez söylenen 'thank you' için dil ucunu üst ön dişlerin kenarına hafifçe dokundur.",
    usKeyRuleTr: "Yumuşak hava akışı ('θ') sert 's' ıslığı çıkarmaz; daha mat ve sıcaktır.",
  },
  {
    id: "mp-th-03",
    group: "th-s",
    sideA: {
      word: "thick",
      ipa: "/θɪk/",
      tr: "kalın / koyu",
      sentenceEn: "Chicago deep-dish pizza has a really thick crust.",
      sentenceTr: "Chicago usulü derin tepsi pizzanın gerçekten kalın bir hamuru var.",
      breathGroups: ["Chicago deep-dish pizza", "has a really thick crust."],
    },
    sideB: {
      word: "sick",
      ipa: "/sɪk/",
      tr: "hasta",
      sentenceEn: "I called in sick today because of a bad sore throat.",
      sentenceTr: "Kötü bir boğaz ağrısı yüzünden bugün işe hasta olduğumu bildirdim.",
      breathGroups: ["I called in sick today", "because of a bad sore throat."],
    },
    mouthTipTr: "'thick' yumuşak nefesle açılır; 'sick' keskin ve tıslayan 's' ile başlar.",
    usKeyRuleTr: "İki kelimede de ünlü aynı kısa /ɪ/ sesidir; tek fark dil ucunun dişlerin arasında mı yoksa gerisinde mi olduğudur.",
  },
  {
    id: "mp-th-04",
    group: "th-s",
    sideA: {
      word: "mouth",
      ipa: "/maʊθ/",
      tr: "ağız",
      sentenceEn: "The dentist asked me to open my mouth wide.",
      sentenceTr: "Diş hekimi ağzımı iyice açmamı istedi.",
      breathGroups: ["The dentist asked me", "to open my mouth wide."],
    },
    sideB: {
      word: "mouse",
      ipa: "/maʊs/",
      tr: "fare",
      sentenceEn: "My wireless mouse ran out of battery during the call.",
      sentenceTr: "Görüşme sırasında kablosuz faremin pili bitti.",
      breathGroups: ["My wireless mouse ran out of battery", "during the call."],
    },
    mouthTipTr: "'mouth' sonunda dil ucunu ön dişlerin arasına uzatıp hafifçe üfle; 'mouse' sonunda dil içeride keskin 's' ile kapanır.",
    usKeyRuleTr: "Kelime sonundaki /θ/ ('mouth, bath, path, both') özellikle hızlı konuşmada sıkça 's'ye kayar — dil ucunu dışarı uzatmayı alışkanlık yap.",
  },

  // =========================================================================
  // 6. they / day — Ötümlü /ð/ ↔ Sert /d/ (4)
  // =========================================================================
  {
    id: "mp-dh-01",
    group: "dh-d",
    sideA: {
      word: "they",
      ipa: "/ðeɪ/",
      tr: "onlar",
      sentenceEn: "They usually open the patio around eleven in the morning.",
      sentenceTr: "Terası genelde sabah on bir civarında açıyorlar.",
      breathGroups: ["They usually open the patio", "around eleven in the morning."],
    },
    sideB: {
      word: "day",
      ipa: "/deɪ/",
      tr: "gün",
      sentenceEn: "What a long day, I'm ready to head home.",
      sentenceTr: "Ne uzun bir gündü, eve dönmeye hazırım.",
      breathGroups: ["What a long day,", "I'm ready to head home."],
    },
    mouthTipTr: "'they' için dil ucunu üst dişlerin arkasına değil tam ucuna yasla ve hava akarken boğazını titreştir. 'day' için dil üst damağa vurup sertçe patlar.",
    usKeyRuleTr: "İngilizcedeki en sık kelimeler ('the, this, that, they, there') hep yumuşak, titreşimli /ð/ ile başlar — asla sert 'd' değil.",
  },
  {
    id: "mp-dh-02",
    group: "dh-d",
    sideA: {
      word: "then",
      ipa: "/ðɛn/",
      tr: "sonra / o zaman",
      sentenceEn: "We'll grab dinner first, and then catch the nine o'clock show.",
      sentenceTr: "Önce akşam yemeği yeriz, sonra saat dokuzdaki gösteriye yetişiriz.",
      breathGroups: ["We'll grab dinner first,", "and then catch the nine o'clock show."],
    },
    sideB: {
      word: "den",
      ipa: "/dɛn/",
      tr: "oturma odası / in",
      sentenceEn: "They turned the basement den into a quiet home office.",
      sentenceTr: "Bodrumdaki oturma odasını sessiz bir ev ofisine çevirdiler.",
      breathGroups: ["They turned the basement den", "into a quiet home office."],
    },
    mouthTipTr: "'then' havayı kesmeden yumuşak titreşimle başlar; 'den' keskin bir 'd' patlamasıyla açılır.",
    usKeyRuleTr: "'then' ve 'than' gibi bağlaçlarda dil ucu diş kenarına dokunduğunda tüm cümle anında daha akıcı duyulur.",
  },
  {
    id: "mp-dh-03",
    group: "dh-d",
    sideA: {
      word: "there",
      ipa: "/ðɛr/",
      tr: "orada / oraya",
      sentenceEn: "There's a free parking garage right across from the clinic.",
      sentenceTr: "Kliniğin tam karşısında ücretsiz bir katlı otopark var.",
      breathGroups: ["There's a free parking garage", "right across from the clinic."],
    },
    sideB: {
      word: "dare",
      ipa: "/dɛr/",
      tr: "cesaret etmek / meydan okumak",
      sentenceEn: "I wouldn't dare drive downtown during rush hour.",
      sentenceTr: "Yoğun saatte şehir merkezine arabayla girmeye cesaret edemem.",
      breathGroups: ["I wouldn't dare drive downtown", "during rush hour."],
    },
    mouthTipTr: "'there' derken dil dişlerin ucundan yumuşakça kayar; 'dare' derken dil üst diş etinden güçlüce fırlar.",
    usKeyRuleTr: "Cümle başındaki 'there is / there are' kalıbını sert 'der' yerine yumuşak /ðɛr/ ile söylemek aksanı kökten yumuşatır.",
  },
  {
    id: "mp-dh-04",
    group: "dh-d",
    sideA: {
      word: "those",
      ipa: "/ðoʊz/",
      tr: "şunlar / onlar",
      sentenceEn: "Can I try on those running shoes in a size ten?",
      sentenceTr: "Şu koşu ayakkabılarının on numarasını deneyebilir miyim?",
      breathGroups: ["Can I try on those running shoes", "in a size ten?"],
    },
    sideB: {
      word: "doze",
      ipa: "/doʊz/",
      tr: "kestirmek / içi geçmek",
      sentenceEn: "I started to doze off halfway through the movie.",
      sentenceTr: "Filmin yarısında içim geçmeye başladı.",
      breathGroups: ["I started to doze off", "halfway through the movie."],
    },
    mouthTipTr: "'those' diş ucundan vızıldayan /ð/ ile başlar; 'doze' sert /d/ ile açılır. İkisi de Amerikan /oʊ/ diftongunu taşır.",
    usKeyRuleTr: "İngilizcedeki /oʊ/ sesi tek düz 'o' değildir; dudaklar sonda hafifçe 'u'ya doğru kapanır.",
  },

  // =========================================================================
  // 7. full / fool — Gevşek /ʊ/ ↔ Uzun /uː/ (4)
  // =========================================================================
  {
    id: "mp-oo-01",
    group: "oo-u",
    sideA: {
      word: "full",
      ipa: "/fʊl/",
      tr: "dolu / tok",
      sentenceEn: "Make sure you return the rental car with a full tank.",
      sentenceTr: "Kiralık arabayı dolu depoyla teslim ettiğinden emin ol.",
      breathGroups: ["Make sure you return the rental car", "with a full tank."],
    },
    sideB: {
      word: "fool",
      ipa: "/fuːl/",
      tr: "kandırmak / saf",
      sentenceEn: "Don't let that low promo price fool you.",
      sentenceTr: "O düşük promosyon fiyatının seni kandırmasına izin verme.",
      breathGroups: ["Don't let that low promo price", "fool you."],
    },
    mouthTipTr: "'full' için dudaklar gevşek kalır, ses boğaza yakın kısa bir 'u' gibidir. 'fool' için dudakları öne doğru küçük bir daire yap ve sesi uzat.",
    usKeyRuleTr: "İngilizcede 'oo / u' yazımı her zaman uzun 'u' değildir; 'full, good, book, look' hep kısa /ʊ/ sesidir.",
  },
  {
    id: "mp-oo-02",
    group: "oo-u",
    sideA: {
      word: "pull",
      ipa: "/pʊl/",
      tr: "çekmek",
      sentenceEn: "Go ahead and pull into reserved spot number one.",
      sentenceTr: "Buyurun bir numaralı ayrılmış park yerine çekin.",
      breathGroups: ["Go ahead and pull", "into reserved spot number one."],
    },
    sideB: {
      word: "pool",
      ipa: "/puːl/",
      tr: "havuz",
      sentenceEn: "The hotel rooftop pool stays open until ten at night.",
      sentenceTr: "Otelin çatı havuzu gece ona kadar açık kalıyor.",
      breathGroups: ["The hotel rooftop pool", "stays open until ten at night."],
    },
    mouthTipTr: "'pull' kısa ve gevşek; 'pool' uzun, yuvarlak dudaklı ve yankılıdır.",
    usKeyRuleTr: "Drive-thru ve kapı tabelalarındaki 'pull' kısa /ʊ/ ile söylenir; 'pool' gibi uzatılmaz.",
  },
  {
    id: "mp-oo-03",
    group: "oo-u",
    sideA: {
      word: "look",
      ipa: "/lʊk/",
      tr: "bakmak",
      sentenceEn: "Let me take a quick look at your boarding pass.",
      sentenceTr: "Biniş kartına hızlıca bir göz atayım.",
      breathGroups: ["Let me take a quick look", "at your boarding pass."],
    },
    sideB: {
      word: "Luke",
      ipa: "/luːk/",
      tr: "Luke (özel ad)",
      sentenceEn: "Luke texted me that he's grabbing coffee downstairs.",
      sentenceTr: "Luke bana aşağıdan kahve aldığını mesaj attı.",
      breathGroups: ["Luke texted me", "that he's grabbing coffee downstairs."],
    },
    mouthTipTr: "'look' gevşek çeneyle hızlıca biter; 'Luke' belirgin uzun /uː/ taşır.",
    usKeyRuleTr: "Kısa /ʊ/ ünlüsünü Türkçedeki 'u' ile 'ö' arasında hafif gevşek bir yerde düşünmek işini çok kolaylaştırır.",
  },
  {
    id: "mp-oo-04",
    group: "oo-u",
    sideA: {
      word: "could",
      ipa: "/kʊd/",
      tr: "yapabilirdi / -abilir mi",
      sentenceEn: "We could grab lunch on the patio if it warms up.",
      sentenceTr: "Hava ısınırsa öğle yemeğini terasta yiyebiliriz.",
      breathGroups: ["We could grab lunch on the patio", "if it warms up."],
    },
    sideB: {
      word: "cooed",
      ipa: "/kuːd/",
      tr: "gugukladı / şefkatle mırıldandı",
      sentenceEn: "The baby cooed happily as soon as she saw her dad.",
      sentenceTr: "Bebek babasını görür görmez neşeyle mırıldandı.",
      breathGroups: ["The baby cooed happily", "as soon as she saw her dad."],
    },
    mouthTipTr: "'could, would, should' içindeki 'l' tamamen sessizdir ve ünlü kısa gevşek /ʊ/ sesidir; 'cooed' uzun /uː/ ile yuvarlanır.",
    usKeyRuleTr: "'could, would, should, good, foot, book' grubunun tamamında kısa /ʊ/ kullanılır.",
  },

  // =========================================================================
  // 8. work / walk — Amerikan /ɜːr/ ↔ Açık /ɔː/ (4)
  // =========================================================================
  {
    id: "mp-er-01",
    group: "er-aw",
    sideA: {
      word: "work",
      ipa: "/wɜːrk/",
      tr: "iş / çalışmak",
      sentenceEn: "I usually head out the door for work at eight.",
      sentenceTr: "Genelde saat sekizde iş için kapıdan çıkarım.",
      breathGroups: ["I usually head out the door", "for work at eight."],
    },
    sideB: {
      word: "walk",
      ipa: "/wɔːk/",
      tr: "yürümek / yürüyüş",
      sentenceEn: "Let's go for a quick walk around the block after lunch.",
      sentenceTr: "Öğle yemeğinden sonra mahallede kısa bir yürüyüşe çıkalım.",
      breathGroups: ["Let's go for a quick walk", "around the block after lunch."],
    },
    mouthTipTr: "'work' derken dilinin ortasını yukarı-geriye hafifçe kıvırıp belirgin Amerikan R'si ver. 'walk' derken ağzı açıp açık 'o/a' söyle; L harfi asla okunmaz!",
    usKeyRuleTr: "'work' içinde güçlü Amerikan R'si vardır (/ɜːr/); 'walk, talk, chalk' kelimelerinde ise L tamamen sessizdir.",
  },
  {
    id: "mp-er-02",
    group: "er-aw",
    sideA: {
      word: "word",
      ipa: "/wɜːrd/",
      tr: "kelime / söz",
      sentenceEn: "I didn't catch the last word on your voicemail.",
      sentenceTr: "Sesli mesajındaki son kelimeyi yakalayamadım.",
      breathGroups: ["I didn't catch the last word", "on your voicemail."],
    },
    sideB: {
      word: "ward",
      ipa: "/wɔːrd/",
      tr: "hastane servisi / koğuş",
      sentenceEn: "The nurse guided us down the hall to the east ward.",
      sentenceTr: "Hemşire bizi koridordan doğu servisine yönlendirdi.",
      breathGroups: ["The nurse guided us down the hall", "to the east ward."],
    },
    mouthTipTr: "'word' kelimesinde 'o' harfine aldanma; dudaklar nötr kalır ve doğrudan Amerikan 'er' (/ɜːr/) sesi çıkar.",
    usKeyRuleTr: "İngilizcede 'wor-' başlangıcı (work, word, world, worry) neredeyse her zaman /wɜːr/ okunur, 'vor' değil!",
  },
  {
    id: "mp-er-03",
    group: "er-aw",
    sideA: {
      word: "burn",
      ipa: "/bɜːrn/",
      tr: "yakmak / yanmak",
      sentenceEn: "Careful, don't burn your tongue on the fresh pizza.",
      sentenceTr: "Dikkat et, sıcak pizzada dilini yakma.",
      breathGroups: ["Careful,", "don't burn your tongue on the fresh pizza."],
    },
    sideB: {
      word: "born",
      ipa: "/bɔːrn/",
      tr: "doğmuş",
      sentenceEn: "She was born in Boston but grew up in Denver.",
      sentenceTr: "Boston'da doğdu ama Denver'da büyüdü.",
      breathGroups: ["She was born in Boston", "but grew up in Denver."],
    },
    mouthTipTr: "'burn' dudakları yuvarlamadan merkezdeki /ɜːr/ ile çıkar; 'born' için dudaklar önce açık 'o' şeklini alır.",
    usKeyRuleTr: "'u + r' (burn, turn) ve 'o + r' (born, torn) farkını duymak hızla anlama becerisini keskinleştirir.",
  },
  {
    id: "mp-er-04",
    group: "er-aw",
    sideA: {
      word: "shirt",
      ipa: "/ʃɜːrt/",
      tr: "gömlek",
      sentenceEn: "Do you have this linen shirt in a medium?",
      sentenceTr: "Bu keten gömleğin orta bedeni var mı?",
      breathGroups: ["Do you have this linen shirt", "in a medium?"],
    },
    sideB: {
      word: "short",
      ipa: "/ʃɔːrt/",
      tr: "kısa",
      sentenceEn: "We're running a little short on time before boarding.",
      sentenceTr: "Uçağa binişten önce zamanımız biraz daralıyor.",
      breathGroups: ["We're running a little short on time", "before boarding."],
    },
    mouthTipTr: "'shirt' merkezde kıvrık /ɜːr/ taşır; 'short' yuvarlak açık /ɔːr/ ile açılır.",
    usKeyRuleTr: "Mağazada 'shirt' ve 'short' seslerini karıştırmamak için 'short' derken dudaklarını belirgin yuvarla.",
  },

  // =========================================================================
  // 9. cup / cop — Kısa /ʌ/ ↔ Açık /ɑː/ (4)
  // =========================================================================
  {
    id: "mp-ua-01",
    group: "uh-ah",
    sideA: {
      word: "cup",
      ipa: "/kʌp/",
      tr: "fincan / bardak",
      sentenceEn: "Can I get a refill on this cup of drip coffee?",
      sentenceTr: "Bu filtre kahve bardağını tazeletebilir miyim?",
      breathGroups: ["Can I get a refill", "on this cup of drip coffee?"],
    },
    sideB: {
      word: "cop",
      ipa: "/kɑːp/",
      tr: "polis (günlük ABD)",
      sentenceEn: "A traffic cop was directing cars outside the stadium.",
      sentenceTr: "Stadyumun dışında bir trafik polisi araçları yönlendiriyordu.",
      breathGroups: ["A traffic cop was directing cars", "outside the stadium."],
    },
    mouthTipTr: "'cup' çeneyi neredeyse hiç indirmeden ağzın tam ortasında kısa 'a/ı' gibi çıkar (/ʌ/). 'cop' için çeneyi iyice indirip açık, derin bir 'a' söyle (/ɑː/).",
    usKeyRuleTr: "Amerikan İngilizcesinde kısa 'o' yazılan kelimeler ('cop, hot, stop, coffee') yuvarlak 'o' değil açık /ɑː/ sesiyle söylenir!",
  },
  {
    id: "mp-ua-02",
    group: "uh-ah",
    sideA: {
      word: "hut",
      ipa: "/hʌt/",
      tr: "kulübe",
      sentenceEn: "We rented beach chairs from a little wooden hut by the pier.",
      sentenceTr: "İskelenin yanındaki küçük ahşap kulübeden plaj sandalyesi kiraladık.",
      breathGroups: ["We rented beach chairs", "from a little wooden hut by the pier."],
    },
    sideB: {
      word: "hot",
      ipa: "/hɑːt/",
      tr: "sıcak / acı",
      sentenceEn: "Watch out, that soup bowl is super hot.",
      sentenceTr: "Dikkat et, o çorba kâsesi aşırı sıcak.",
      breathGroups: ["Watch out,", "that soup bowl is super hot."],
    },
    mouthTipTr: "'hut' kısa ve nötr /ʌ/; 'hot' ise doktorun 'aaa de' demesi gibi açık boğazlı /ɑː/ sesidir.",
    usKeyRuleTr: "'hot' kelimesini Türkçedeki dar 'o' yerine açık 'haat' (/hɑːt/) diye söylediğinde Amerikan aksanın bir anda parlar.",
  },
  {
    id: "mp-ua-03",
    group: "uh-ah",
    sideA: {
      word: "luck",
      ipa: "/lʌk/",
      tr: "şans",
      sentenceEn: "Good luck on your interview this afternoon!",
      sentenceTr: "Bu öğleden sonraki mülakatında bol şans!",
      breathGroups: ["Good luck on your interview", "this afternoon!"],
    },
    sideB: {
      word: "lock",
      ipa: "/lɑːk/",
      tr: "kilit / kilitlemek",
      sentenceEn: "Make sure the front door lock clicks shut behind you.",
      sentenceTr: "Arkandan çıkarken ön kapı kilidinin tık diye kapandığından emin ol.",
      breathGroups: ["Make sure the front door lock", "clicks shut behind you."],
    },
    mouthTipTr: "'luck' ağzı hafif aralayıp kısa kesilir; 'lock' çeneyi düşürüp açık /ɑː/ ile yankılanır.",
    usKeyRuleTr: "'luck/lock', 'color/collar' ve 'cut/cot' ayrımları Amerikan /ʌ/ ile /ɑː/ kulağını keskinleştirir.",
  },
  {
    id: "mp-ua-04",
    group: "uh-ah",
    sideA: {
      word: "nut",
      ipa: "/nʌt/",
      tr: "kuruyemiş / fındık-ceviz",
      sentenceEn: "Does this granola bar have any nut allergy warnings?",
      sentenceTr: "Bu granola barda herhangi bir kuruyemiş alerjisi uyarısı var mı?",
      breathGroups: ["Does this granola bar", "have any nut allergy warnings?"],
    },
    sideB: {
      word: "not",
      ipa: "/nɑːt/",
      tr: "değil",
      sentenceEn: "That's actually not what I ordered at the counter.",
      sentenceTr: "Bu aslında kasada sipariş ettiğim şey değil.",
      breathGroups: ["That's actually not", "what I ordered at the counter."],
    },
    mouthTipTr: "'nut' gevşek kısa /ʌ/ taşır; 'not' açık /ɑː/ ile daha geniş ve derinden gelir.",
    usKeyRuleTr: "ABD'de 'not' kelimesindeki 'o' açık 'a'ya çok yakındır (/nɑːt/); 'nut' ile farkı çene açıklığı belirler.",
  },

  // =========================================================================
  // 10. cheap / sheep — Patlamalı /tʃ/ ↔ Akıcı /ʃ/ (4)
  // =========================================================================
  {
    id: "mp-cs-01",
    group: "ch-sh",
    sideA: {
      word: "cheap",
      ipa: "/tʃiːp/",
      tr: "ucuz",
      sentenceEn: "Street tacos are cheap, fast, and honestly delicious.",
      sentenceTr: "Sokak tacoları ucuz, hızlı ve dürüst olmak gerekirse nefis.",
      breathGroups: ["Street tacos are cheap, fast,", "and honestly delicious."],
    },
    sideB: {
      word: "sheep",
      ipa: "/ʃiːp/",
      tr: "koyun",
      sentenceEn: "We drove past a hillside full of grazing sheep.",
      sentenceTr: "Otlayan koyunlarla dolu bir yamacın önünden geçtik.",
      breathGroups: ["We drove past a hillside", "full of grazing sheep."],
    },
    mouthTipTr: "'cheap' için dilin önce damağa yapışır, hava birikince sertçe 'ç' diye patlar. 'sheep' için dil hiç değmeden kesintisiz 'ş' üfler.",
    usKeyRuleTr: "İki kelimenin ünlüsü de uzun /iː/ sesidir; tüm ayrım baştaki durak + patlamada ('tʃ' vs 'ʃ') gizlidir.",
  },
  {
    id: "mp-cs-02",
    group: "ch-sh",
    sideA: {
      word: "chair",
      ipa: "/tʃɛr/",
      tr: "sandalye / koltuk",
      sentenceEn: "Feel free to pull up a chair and join our table.",
      sentenceTr: "Çekinmeden bir sandalye çekip masamıza katıl.",
      breathGroups: ["Feel free to pull up a chair", "and join our table."],
    },
    sideB: {
      word: "share",
      ipa: "/ʃɛr/",
      tr: "paylaşmak",
      sentenceEn: "Want to share a plate of nachos before our entrees?",
      sentenceTr: "Ana yemeklerden önce bir tabak nachos paylaşmak ister misin?",
      breathGroups: ["Want to share a plate of nachos", "before our entrees?"],
    },
    mouthTipTr: "'chair' keskin 'ç' ile açılır; 'share' yumuşak, akıcı 'ş' ile başlar.",
    usKeyRuleTr: "Hızlı konuşmada 'chair' ile 'share' farkını net tutmak için dudaklarını hafifçe öne yuvarla ve /tʃ/ başlangıcında net durak yap.",
  },
  {
    id: "mp-cs-03",
    group: "ch-sh",
    sideA: {
      word: "watch",
      ipa: "/wɑːtʃ/",
      tr: "izlemek / kol saati",
      sentenceEn: "Let's watch the game at that sports bar down the street.",
      sentenceTr: "Maçı sokağın aşağısındaki o spor barında izleyelim.",
      breathGroups: ["Let's watch the game", "at that sports bar down the street."],
    },
    sideB: {
      word: "wash",
      ipa: "/wɑːʃ/",
      tr: "yıkamak",
      sentenceEn: "I need to run my car through the wash this weekend.",
      sentenceTr: "Bu hafta sonu arabayı yıkamadan geçirmem lazım.",
      breathGroups: ["I need to run my car through the wash", "this weekend."],
    },
    mouthTipTr: "'watch' sonunda dil damağa çarpıp keskin 'ç' ile biter; 'wash' akıcı 'ş' ile süzülür.",
    usKeyRuleTr: "İkisi de yuvarlak /w/ ve açık /ɑː/ taşır; kelime sonundaki 'ç' ve 'ş' netliği anlamı ayırır.",
  },
  {
    id: "mp-cs-04",
    group: "ch-sh",
    sideA: {
      word: "catch",
      ipa: "/kætʃ/",
      tr: "yakalamak / yetişmek",
      sentenceEn: "We have to hurry if we want to catch the express train.",
      sentenceTr: "Ekspres trene yetişmek istiyorsak acele etmeliyiz.",
      breathGroups: ["We have to hurry", "if we want to catch the express train."],
    },
    sideB: {
      word: "cash",
      ipa: "/kæʃ/",
      tr: "nakit",
      sentenceEn: "This bakery is cash only, but there's an ATM next door.",
      sentenceTr: "Bu fırın sadece nakit alıyor ama yan dükkânda ATM var.",
      breathGroups: ["This bakery is cash only,", "but there's an ATM next door."],
    },
    mouthTipTr: "'catch' kısa ve sert 'ç' kapanışlı; 'cash' akıcı 'ş' ile biter.",
    usKeyRuleTr: "Kasada 'cash' derken sonda istemeden 't' sıkıştırırsan 'catch' gibi duyulabilir; nefesi akıcı bırak.",
  },

  // =========================================================================
  // 11. Final Voicing — Sondaki Ötümlü Ünsüz (4)
  // =========================================================================
  {
    id: "mp-fv-01",
    group: "final-voicing",
    sideA: {
      word: "back",
      ipa: "/bæk/",
      tr: "geri / sırt",
      sentenceEn: "Head toward the back of the store for phone chargers.",
      sentenceTr: "Telefon şarjları için mağazanın arka tarafına yürü.",
      breathGroups: ["Head toward the back of the store", "for phone chargers."],
    },
    sideB: {
      word: "bag",
      ipa: "/bæɡ/",
      tr: "çanta / poşet",
      sentenceEn: "Do you need a paper bag for those groceries today?",
      sentenceTr: "Bugün o market ürünleri için kağıt poşet lazım mı?",
      breathGroups: ["Do you need a paper bag", "for those groceries today?"],
    },
    mouthTipTr: "'back' içindeki ünlü aniden kesilir; 'bag' içindeki /æ/ belirgin biçimde uzar ve gırtlak sondaki /ɡ/ ile titreşir.",
    usKeyRuleTr: "İngilizcede ötümlü ünsüzle (b, d, g, v, z) biten kelimelerin ünlüsü, ötümsüz eşine göre yaklaşık 1.5 kat daha uzun söylenir.",
  },
  {
    id: "mp-fv-02",
    group: "final-voicing",
    sideA: {
      word: "write",
      ipa: "/raɪt/",
      tr: "yazmak",
      sentenceEn: "Please write your confirmation number on the top line.",
      sentenceTr: "Lütfen onay numaranızı en üst satıra yazın.",
      breathGroups: ["Please write your confirmation number", "on the top line."],
    },
    sideB: {
      word: "ride",
      ipa: "/raɪd/",
      tr: "yolculuk / araç paylaşımı",
      sentenceEn: "My Uber ride is pulling up right across the street.",
      sentenceTr: "Uber aracım tam sokağın karşısına yanaşıyor.",
      breathGroups: ["My Uber ride is pulling up", "right across the street."],
    },
    mouthTipTr: "'write' keskin ve kısa bir /aɪ/ ile biter; 'ride' derken ses yumuşakça uzayarak 'd'ye iner.",
    usKeyRuleTr: "Amerikalılar sondaki t/d harfini hafif tutsa bile 'ride' kelimesindeki uzun ünlüden anlamı anında seçer.",
  },
  {
    id: "mp-fv-03",
    group: "final-voicing",
    sideA: {
      word: "cap",
      ipa: "/kæp/",
      tr: "şapka / kapak",
      sentenceEn: "Grab a baseball cap before heading out in this sun.",
      sentenceTr: "Bu güneşe çıkmadan önce bir beyzbol şapkası kap.",
      breathGroups: ["Grab a baseball cap", "before heading out in this sun."],
    },
    sideB: {
      word: "cab",
      ipa: "/kæb/",
      tr: "taksi (New York)",
      sentenceEn: "We hailed a yellow cab right outside the theater.",
      sentenceTr: "Tiyatronun hemen önünde sarı bir taksi çevirdik.",
      breathGroups: ["We hailed a yellow cab", "right outside the theater."],
    },
    mouthTipTr: "'cap' dudakları sertçe kapatıp ünlüyü keser; 'cab' daha uzun /æ/ ve yumuşak titreşimli /b/ ile biter.",
    usKeyRuleTr: "Ünlüyü uzatma refleksini kazandığında 'cap/cab', 'bat/bad', 'ice/eyes' ikililerini hem duyup hem net ayırt edersin.",
  },
  {
    id: "mp-fv-04",
    group: "final-voicing",
    sideA: {
      word: "price",
      ipa: "/praɪs/",
      tr: "fiyat",
      sentenceEn: "Does the listed price include sales tax already?",
      sentenceTr: "Etikette yazan fiyata satış vergisi şimdiden dahil mi?",
      breathGroups: ["Does the listed price", "include sales tax already?"],
    },
    sideB: {
      word: "prize",
      ipa: "/praɪz/",
      tr: "ödül",
      sentenceEn: "Our team won first prize at the local trivia night.",
      sentenceTr: "Ekibimiz mahalledeki bilgi yarışması gecesinde birincilik ödülünü kazandı.",
      breathGroups: ["Our team won first prize", "at the local trivia night."],
    },
    mouthTipTr: "'price' kısa /aɪ/ ve sessiz /s/ ile kesilir; 'prize' daha uzun /aɪ/ ve boğazda titreşen /z/ ile kapanır.",
    usKeyRuleTr: "Sondaki 'z' titreşimi ve öncesindeki uzun ünlü ('price/prize', 'rice/rise', 'ice/eyes') Amerikan kulağının ana işaretidir.",
  },

  // =========================================================================
  // 12. Word Stress — İsim ↔ Fiil Vurgusu (4)
  // =========================================================================
  {
    id: "mp-ws-01",
    group: "word-stress",
    sideA: {
      word: "REcord",
      ipa: "/ˈrɛkərd/",
      tr: "rekor / kayıt (isim)",
      sentenceEn: "We broke the company sales record last quarter.",
      sentenceTr: "Geçen çeyrekte şirketin satış rekorunu kırdık.",
      breathGroups: ["We broke the company sales record", "last quarter."],
    },
    sideB: {
      word: "reCORD",
      ipa: "/rɪˈkɔːrd/",
      tr: "kaydetmek (fiil)",
      sentenceEn: "Mind if I record this training session for the team?",
      sentenceTr: "Bu eğitim oturumunu ekip için kaydetmemin bir sakıncası var mı?",
      breathGroups: ["Mind if I record this training session", "for the team?"],
    },
    mouthTipTr: "İsimde vurgu 1. hecededir ve ilk ünlü açık 'e' olur: RE-kırd. Fiilde vurgu 2. heceye kayar ve ilk hece küçülür: rı-KORD.",
    usKeyRuleTr: "İngilizcede vurgu değişince sadece ses şiddeti değil, ünlü kalitesi de tamamen değişir.",
  },
  {
    id: "mp-ws-02",
    group: "word-stress",
    sideA: {
      word: "PROduce",
      ipa: "/ˈproʊduːs/",
      tr: "taze sebze-meyve (isim)",
      sentenceEn: "The organic produce section is right by the front doors.",
      sentenceTr: "Organik sebze-meyve reyonu hemen ön kapıların yanında.",
      breathGroups: ["The organic produce section", "is right by the front doors."],
    },
    sideB: {
      word: "proDUCE",
      ipa: "/prəˈduːs/",
      tr: "üretmek (fiil)",
      sentenceEn: "Their Austin studio plans to produce a short documentary.",
      sentenceTr: "Austin'deki stüdyoları kısa bir belgesel üretmeyi planlıyor.",
      breathGroups: ["Their Austin studio plans", "to produce a short documentary."],
    },
    mouthTipTr: "Amerikan süpermarketlerinde manav reyonu 'PRO-duus' (1. hece vurgulu) okunur; 'üretmek' fiili ise 'prı-DUUS' (2. hece vurgulu).",
    usKeyRuleTr: "ABD marketlerinde 'Where is the produce aisle?' derken vurguyu başa almak anında yerli gibi duyulmanı sağlar.",
  },
  {
    id: "mp-ws-03",
    group: "word-stress",
    sideA: {
      word: "PERmit",
      ipa: "/ˈpɜːrmɪt/",
      tr: "izin belgesi / park kartı (isim)",
      sentenceEn: "You need a residential parking permit on this street.",
      sentenceTr: "Bu sokakta mahalle sakini park iznine ihtiyacın var.",
      breathGroups: ["You need a residential parking permit", "on this street."],
    },
    sideB: {
      word: "perMIT",
      ipa: "/pərˈmɪt/",
      tr: "izin vermek (fiil)",
      sentenceEn: "The building rules don't permit grills on the balcony.",
      sentenceTr: "Bina kuralları balkonda mangala izin vermiyor.",
      breathGroups: ["The building rules don't permit grills", "on the balcony."],
    },
    mouthTipTr: "İsim olan 'PER-mit' güçlü Amerikan /ɜːr/ ile başlar; fiil olan 'pır-MİT' ikinci hecede vurgu alır.",
    usKeyRuleTr: "İki heceli isim-fiil çiftlerinin çoğunda kural aynıdır: İSİM = 1. hece, FİİL = 2. hece.",
  },
  {
    id: "mp-ws-04",
    group: "word-stress",
    sideA: {
      word: "PREsent",
      ipa: "/ˈprɛzənt/",
      tr: "hediye / şimdiki (isim/sıfat)",
      sentenceEn: "I picked up a birthday present for my coworker on the way.",
      sentenceTr: "Gelirken iş arkadaşım için bir doğum günü hediyesi aldım.",
      breathGroups: ["I picked up a birthday present", "for my coworker on the way."],
    },
    sideB: {
      word: "preSENT",
      ipa: "/prɪˈzɛnt/",
      tr: "sunmak (fiil)",
      sentenceEn: "I'm going to present our Q3 numbers to leadership tomorrow.",
      sentenceTr: "Yarın üst yönetime üçüncü çeyrek rakamlarımızı sunacağım.",
      breathGroups: ["I'm going to present our Q3 numbers", "to leadership tomorrow."],
    },
    mouthTipTr: "Hediye anlamında 'PRE-zınt' (başta vurgu); sunum yapmak anlamında 'prı-ZENT' (sonda vurgu).",
    usKeyRuleTr: "Toplantıda 'present' fiilini 1. heceden vurgularsan karşındaki 'hediye' kelimesini duyar — 2. heceye bas!",
  },
] as const;

export type MinimalPairFilter = "ALL" | MinimalPairGroupId;

export function filterMinimalPairItems(
  filter: MinimalPairFilter
): MinimalPairItem[] {
  if (filter === "ALL") return [...MINIMAL_PAIR_ITEMS];
  return MINIMAL_PAIR_ITEMS.filter((item) => item.group === filter);
}

/**
 * Verilen çift ve tur sayacı için öngörülebilir ama dengeli A/B hedef seçimi.
 */
export function pickMinimalPairTarget(
  pairId: string,
  roundSeed: number
): MinimalPairSide {
  let hash = roundSeed * 31;
  for (let i = 0; i < pairId.length; i += 1) {
    hash = (hash * 33 + pairId.charCodeAt(i)) % 997;
  }
  return hash % 2 === 0 ? "A" : "B";
}

// ---------------------------------------------------------------------------
// Kalıcı İlerleme Depolaması (localStorage)
// ---------------------------------------------------------------------------

export const MINIMAL_PAIRS_STORAGE_KEY = "ingilizce:minimal-pairs:v1";

export interface MinimalPairRecord {
  attempts: number;
  correctCount: number;
  mastered: boolean;
  updatedAt: number;
}

export interface MinimalPairsProgressSnapshot {
  version: 1;
  records: Record<string, MinimalPairRecord>;
}

export interface MinimalPairGroupSummary {
  group: MinimalPairGroupId;
  totalPairs: number;
  attempts: number;
  correctCount: number;
  accuracyPercent: number | null;
}

export interface MinimalPairsStats {
  totalPairs: number;
  masteredCount: number;
  attempts: number;
  accuracyPercent: number | null;
}

const listeners = new Set<() => void>();

function notifyMinimalPairs(): void {
  for (const fn of listeners) {
    try {
      fn();
    } catch {
      // Sessiz geç.
    }
  }
}

export function subscribeMinimalPairsProgress(fn: () => void): () => void {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

export function createEmptyMinimalPairsProgress(): MinimalPairsProgressSnapshot {
  return { version: 1, records: {} };
}

export function sanitizeMinimalPairsProgress(
  raw: unknown
): MinimalPairsProgressSnapshot {
  if (!raw || typeof raw !== "object") return createEmptyMinimalPairsProgress();
  const obj = raw as Record<string, unknown>;
  const rawRecords =
    obj.records && typeof obj.records === "object"
      ? (obj.records as Record<string, unknown>)
      : {};
  const records: Record<string, MinimalPairRecord> = {};
  for (const [id, val] of Object.entries(rawRecords)) {
    if (!id || !val || typeof val !== "object") continue;
    const r = val as Record<string, unknown>;
    records[id] = {
      attempts:
        typeof r.attempts === "number" && r.attempts > 0
          ? Math.floor(r.attempts)
          : 0,
      correctCount:
        typeof r.correctCount === "number" && r.correctCount > 0
          ? Math.floor(r.correctCount)
          : 0,
      mastered: Boolean(r.mastered),
      updatedAt:
        typeof r.updatedAt === "number" && Number.isFinite(r.updatedAt)
          ? r.updatedAt
          : 0,
    };
  }
  return { version: 1, records };
}

export function loadMinimalPairsProgress(): MinimalPairsProgressSnapshot {
  if (typeof window === "undefined") return createEmptyMinimalPairsProgress();
  try {
    const raw = window.localStorage.getItem(MINIMAL_PAIRS_STORAGE_KEY);
    if (!raw) return createEmptyMinimalPairsProgress();
    return sanitizeMinimalPairsProgress(JSON.parse(raw));
  } catch {
    return createEmptyMinimalPairsProgress();
  }
}

export function saveMinimalPairsProgress(
  snapshot: MinimalPairsProgressSnapshot
): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      MINIMAL_PAIRS_STORAGE_KEY,
      JSON.stringify(snapshot)
    );
  } catch {
    // Depolama kotası doluysa sessizce geç.
  }
  notifyMinimalPairs();
}

export function recordMinimalPairAttempt(
  pairId: string,
  correct: boolean,
  now = Date.now()
): MinimalPairsProgressSnapshot {
  const prev = loadMinimalPairsProgress();
  const existing = prev.records[pairId] ?? {
    attempts: 0,
    correctCount: 0,
    mastered: false,
    updatedAt: 0,
  };
  const nextCorrect = existing.correctCount + (correct ? 1 : 0);
  const next: MinimalPairsProgressSnapshot = {
    version: 1,
    records: {
      ...prev.records,
      [pairId]: {
        attempts: existing.attempts + 1,
        correctCount: nextCorrect,
        mastered: existing.mastered || correct,
        updatedAt: now,
      },
    },
  };
  saveMinimalPairsProgress(next);
  return next;
}

export function resetMinimalPairsProgress(): void {
  if (typeof window !== "undefined") {
    try {
      window.localStorage.removeItem(MINIMAL_PAIRS_STORAGE_KEY);
    } catch {
      // Sessiz geç.
    }
  }
  notifyMinimalPairs();
}

export function computeMinimalPairGroupSummaries(
  snapshot: MinimalPairsProgressSnapshot,
  items: readonly MinimalPairItem[] = MINIMAL_PAIR_ITEMS
): MinimalPairGroupSummary[] {
  return MINIMAL_PAIR_GROUPS.map((meta) => {
    const groupItems = items.filter((item) => item.group === meta.id);
    let attempts = 0;
    let correctCount = 0;
    for (const item of groupItems) {
      const rec = snapshot.records[item.id];
      if (!rec) continue;
      attempts += rec.attempts;
      correctCount += rec.correctCount;
    }
    return {
      group: meta.id,
      totalPairs: groupItems.length,
      attempts,
      correctCount,
      accuracyPercent:
        attempts > 0 ? Math.round((correctCount / attempts) * 100) : null,
    };
  });
}

export function computeMinimalPairsStats(
  snapshot: MinimalPairsProgressSnapshot,
  items: readonly MinimalPairItem[] = MINIMAL_PAIR_ITEMS
): MinimalPairsStats {
  let masteredCount = 0;
  let attempts = 0;
  let correctCount = 0;
  for (const item of items) {
    const rec = snapshot.records[item.id];
    if (!rec) continue;
    if (rec.mastered) masteredCount += 1;
    attempts += rec.attempts;
    correctCount += rec.correctCount;
  }
  return {
    totalPairs: items.length,
    masteredCount,
    attempts,
    accuracyPercent:
      attempts > 0 ? Math.round((correctCount / attempts) * 100) : null,
  };
}
