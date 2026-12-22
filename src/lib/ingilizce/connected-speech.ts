import { evaluateSpokenSentence } from "./pronunciation-evaluator";

export type ConnectedSpeechCategoryId =
  | "reductions"
  | "modals"
  | "palatalization"
  | "flap-t"
  | "t-dropping"
  | "weak-forms";

export type ConnectedSpeechLevel = "A2" | "B1" | "B2" | "C1";

export interface ConnectedSpeechCategoryMeta {
  id: ConnectedSpeechCategoryId;
  labelTr: string;
  shortLabelTr: string;
  patternHint: string;
  descriptionTr: string;
}

export interface ConnectedSpeechItem {
  id: string;
  category: ConnectedSpeechCategoryId;
  level: ConnectedSpeechLevel;
  /** Standart yazılı Amerikan İngilizcesi (TTS + sözlük araması için tam cümle) */
  writtenEn: string;
  /** Kulakta duyulan hızlı Amerikan akışı (görsel kulak köprüsü) */
  spokenEn: string;
  /** Cümledeki kritik yazılı kalıp (writtenEn içinde birebir geçer) */
  targetWritten: string;
  /** Cümledeki hızlı konuşma karşılığı */
  targetSpoken: string;
  /** Genel Amerikan (GA) yavaş/yazılı IPA */
  ipaWritten: string;
  /** Genel Amerikan (GA) hızlı/akış IPA */
  ipaSpoken: string;
  /** Tane tane nefes öbekleri (join(" ") === writtenEn) */
  breathGroups: readonly string[];
  /** Doğal Türkçe çeviri */
  tr: string;
  /** Hangi sesin neden düştüğünü veya birleştiğini anlatan Türkçe mekanik notu */
  mechanicTr: string;
  /** Kulak testi boşluklu şablon (___ yerine 3 seçenekten biri gelir) */
  clozeTemplate: string;
  /** 3 dilbilgisel olarak geçerli, gerçekçi kulak tuzağı seçeneği */
  clozeOptions: readonly [string, string, string];
  correctOptionIndex: 0 | 1 | 2;
}

export const CONNECTED_SPEECH_CATEGORIES: readonly ConnectedSpeechCategoryMeta[] = [
  {
    id: "reductions",
    labelTr: "Günlük Kısaltmalar",
    shortLabelTr: "Kısaltmalar",
    patternHint: "gonna · wanna · gotta · hafta",
    descriptionTr: "Amerikan konuşmasında neredeyse her cümlede geçen fiil birleşmeleri.",
  },
  {
    id: "modals",
    labelTr: "Geçmiş Kipler",
    shortLabelTr: "Kipler",
    patternHint: "shoulda · coulda · woulda · musta",
    descriptionTr: "Modal + have yapılarında 'have' sesinin yumuşak 'uh' hecesine düşmesi.",
  },
  {
    id: "palatalization",
    labelTr: "Yumuşak Birleşmeler",
    shortLabelTr: "Birleşmeler",
    patternHint: "didja · whatcha · gotcha · wouldja",
    descriptionTr: "t/d seslerinin ardından 'you' geldiğinde 'ch / j' sesine dönüşmesi.",
  },
  {
    id: "flap-t",
    labelTr: "Amerikan Flap T",
    shortLabelTr: "Flap T",
    patternHint: "ged-uh · pud-it · wader · bedder",
    descriptionTr: "İki ünlü arasında kalan 't' harfinin sert T yerine hızlı, yumuşak D gibi çıkması.",
  },
  {
    id: "t-dropping",
    labelTr: "Yutulan T & H",
    shortLabelTr: "Yutulan Sesler",
    patternHint: "dunno · tell-'im · nex-time · innernet",
    descriptionTr: "Ünsüz kümelerinde, 'n' sonrası veya zamir başlarında sessizce yutulan t, d ve h sesleri.",
  },
  {
    id: "weak-forms",
    labelTr: "Hızlı Bağlaç & Emirler",
    shortLabelTr: "Zayıf Formlar",
    patternHint: "lemme · gimme · outta · cuppa",
    descriptionTr: "Vurgusuz işlev kelimelerinin tek ritimde eriyip tek hece gibi akması.",
  },
] as const;

export const CONNECTED_SPEECH_ITEMS: readonly ConnectedSpeechItem[] = [
  // =========================================================================
  // 1. Reductions (8)
  // =========================================================================
  {
    id: "cs-red-01",
    category: "reductions",
    level: "A2",
    writtenEn: "I'm going to grab a quick coffee before the meeting.",
    spokenEn: "I'm gonna grab a quick coffee b'fore the meeting.",
    targetWritten: "going to",
    targetSpoken: "gonna",
    ipaWritten: "/ˈɡoʊɪŋ tuː/",
    ipaSpoken: "/ˈɡʌnə/",
    breathGroups: ["I'm going to grab a quick coffee", "before the meeting."],
    tr: "Toplantıdan önce hızlıca bir kahve kapacağım.",
    mechanicTr: "Bir fiilden önce gelen 'going to', hızlı Amerikan akışında neredeyse her zaman 'gonna' olur; yer bildiren 'going to work' ifadesinde ise 'gonna' kullanılmaz.",
    clozeTemplate: "I'm ___ grab a quick coffee before the meeting.",
    clozeOptions: ["going to", "trying to", "about to"],
    correctOptionIndex: 0,
  },
  {
    id: "cs-red-02",
    category: "reductions",
    level: "A2",
    writtenEn: "Do you want to split an appetizer while we look at the menu?",
    spokenEn: "D'ya wanna split an appetizer while we look at the menu?",
    targetWritten: "Do you want to",
    targetSpoken: "D'ya wanna",
    ipaWritten: "/duː juː wɑːnt tuː/",
    ipaSpoken: "/dʒə ˈwɑːnə/",
    breathGroups: ["Do you want to split an appetizer", "while we look at the menu?"],
    tr: "Menüye bakarken bir başlangıç paylaşmak ister misin?",
    mechanicTr: "'Do you' tek heceye ('d'ya') daralır, 'want to' içindeki t sesleri düşerek 'wanna' şeklinde akar.",
    clozeTemplate: "___ split an appetizer while we look at the menu?",
    clozeOptions: ["Do you have to", "Do you want to", "Do you need to"],
    correctOptionIndex: 1,
  },
  {
    id: "cs-red-03",
    category: "reductions",
    level: "B1",
    writtenEn: "I've got to head out early to beat downtown traffic.",
    spokenEn: "I gotta head out early ta beat downtown traffic.",
    targetWritten: "got to",
    targetSpoken: "gotta",
    ipaWritten: "/ɡɑːt tuː/",
    ipaSpoken: "/ˈɡɑːɾə/",
    breathGroups: ["I've got to head out early", "to beat downtown traffic."],
    tr: "Şehir merkezi trafiğine yakalanmamak için erken çıkmam lazım.",
    mechanicTr: "Konuşmada 'I've got to' içindeki 've' neredeyse duyulmaz; 'got to' ise flap T ile 'god-duh / gotta' diye söylenir.",
    clozeTemplate: "I've ___ head out early to beat downtown traffic.",
    clozeOptions: ["decided to", "tried to", "got to"],
    correctOptionIndex: 2,
  },
  {
    id: "cs-red-04",
    category: "reductions",
    level: "B1",
    writtenEn: "The apartment is kind of small, but the location is unbeatable.",
    spokenEn: "The apartment's kinda small, but the location's unbeatable.",
    targetWritten: "kind of",
    targetSpoken: "kinda",
    ipaWritten: "/kaɪnd ʌv/",
    ipaSpoken: "/ˈkaɪndə/",
    breathGroups: ["The apartment is kind of small,", "but the location is unbeatable."],
    tr: "Daire biraz küçük ama konumu rakipsiz.",
    mechanicTr: "'kind of' (ve 'sort of') ifadesinde 'of' kelimesindeki f sesi yutulur ve tek bir zayıf 'uh' hecesi kalır: 'kinda'.",
    clozeTemplate: "The apartment is ___ small, but the location is unbeatable.",
    clozeOptions: ["kind of", "way too", "pretty"],
    correctOptionIndex: 0,
  },
  {
    id: "cs-red-05",
    category: "reductions",
    level: "A2",
    writtenEn: "I have to drop this package off at the post office before five.",
    spokenEn: "I hafta drop this package off at the post office b'fore five.",
    targetWritten: "have to",
    targetSpoken: "hafta",
    ipaWritten: "/hæv tuː/",
    ipaSpoken: "/ˈhæftə/",
    breathGroups: ["I have to drop this package off", "at the post office before five."],
    tr: "Beşten önce bu paketi postaneye bırakmam gerekiyor.",
    mechanicTr: "Zorunluluk bildiren 'have to' içindeki ötümlü 'v', hemen ardından gelen sert 't' yüzünden 'f'ye dönüşür: 'haf-ta'. ('has to' ise 'hasta' olur.)",
    clozeTemplate: "I ___ drop this package off at the post office before five.",
    clozeOptions: ["want to", "have to", "need to"],
    correctOptionIndex: 1,
  },
  {
    id: "cs-red-06",
    category: "reductions",
    level: "B1",
    writtenEn: "She has to finish the slide deck before the client call.",
    spokenEn: "She hasta finish the slide deck b'fore the client call.",
    targetWritten: "has to",
    targetSpoken: "hasta",
    ipaWritten: "/hæz tuː/",
    ipaSpoken: "/ˈhæstə/",
    breathGroups: ["She has to finish the slide deck", "before the client call."],
    tr: "Müşteri görüşmesinden önce sunumu bitirmek zorunda.",
    mechanicTr: "Tekil 'has to' yapısındaki 'z' sesi sert 't'nin etkisiyle 's'ye dönüşür ve 'has-ta' olarak tek kelime gibi akar.",
    clozeTemplate: "She ___ finish the slide deck before the client call.",
    clozeOptions: ["wants to", "plans to", "has to"],
    correctOptionIndex: 2,
  },
  {
    id: "cs-red-07",
    category: "reductions",
    level: "B1",
    writtenEn: "I used to grab bagels from that corner shop every Sunday.",
    spokenEn: "I yoosta grab bagels from that corner shop every Sunday.",
    targetWritten: "used to",
    targetSpoken: "yoosta",
    ipaWritten: "/juːzd tuː/",
    ipaSpoken: "/ˈjuːstə/",
    breathGroups: ["I used to grab bagels", "from that corner shop every Sunday."],
    tr: "Eskiden her pazar o köşedeki dükkândan bagel alırdım.",
    mechanicTr: "Geçmiş alışkanlık anlatan 'used to' asla 'yuzd tu' diye ayrılmaz; 'd' düşer, 'z' sertleşir ve 'yoos-ta' diye okunur.",
    clozeTemplate: "I ___ grab bagels from that corner shop every Sunday.",
    clozeOptions: ["used to", "needed to", "tried to"],
    correctOptionIndex: 0,
  },
  {
    id: "cs-red-08",
    category: "reductions",
    level: "B2",
    writtenEn: "It's sort of pricey for a weekday lunch, honestly.",
    spokenEn: "It's sorta pricey for a weekday lunch, honestly.",
    targetWritten: "sort of",
    targetSpoken: "sorta",
    ipaWritten: "/sɔːrt ʌv/",
    ipaSpoken: "/ˈsɔːrɾə/",
    breathGroups: ["It's sort of pricey", "for a weekday lunch, honestly."],
    tr: "Dürüst olmak gerekirse hafta içi öğle yemeği için biraz tuzlu.",
    mechanicTr: "'sort of' içinde 'of'taki v/f düşer, 't' yumuşak flap T'ye döner ve 'sor-da' olarak akar; günlük ABD konuşmasında yumuşatma kalıbıdır.",
    clozeTemplate: "It's ___ pricey for a weekday lunch, honestly.",
    clozeOptions: ["a bit", "sort of", "fairly"],
    correctOptionIndex: 1,
  },

  // =========================================================================
  // 2. Modals + have (8)
  // =========================================================================
  {
    id: "cs-mod-01",
    category: "modals",
    level: "B1",
    writtenEn: "We should have booked the airport shuttle last night.",
    spokenEn: "We shoulda booked the airport shuttle last night.",
    targetWritten: "should have",
    targetSpoken: "shoulda",
    ipaWritten: "/ʃʊd hæv/",
    ipaSpoken: "/ˈʃʊɾə/",
    breathGroups: ["We should have booked the airport shuttle", "last night."],
    tr: "Havalimanı servisini dün gece ayırtmalıydık.",
    mechanicTr: "'should have' birleşirken h ve v düşer; 'd' harfi yumuşak bir dokunuşla 'should-uh' (shoulda) olarak duyulur.",
    clozeTemplate: "We ___ booked the airport shuttle last night.",
    clozeOptions: ["could have", "should have", "would have"],
    correctOptionIndex: 1,
  },
  {
    id: "cs-mod-02",
    category: "modals",
    level: "B2",
    writtenEn: "I could have sworn I left my car keys on the kitchen counter.",
    spokenEn: "I coulda sworn I left my car keys on the kitchen counter.",
    targetWritten: "could have",
    targetSpoken: "coulda",
    ipaWritten: "/kʊd hæv/",
    ipaSpoken: "/ˈkʊɾə/",
    breathGroups: ["I could have sworn", "I left my car keys on the kitchen counter."],
    tr: "Araba anahtarlarını mutfak tezgâhına bıraktığıma yemin edebilirdim.",
    mechanicTr: "'could have' tıpkı 'shoulda' gibi 'coulda' olur; cümle vurgusu doğrudan ana fiil olan 'sworn' üstüne biner.",
    clozeTemplate: "I ___ sworn I left my car keys on the kitchen counter.",
    clozeOptions: ["would have", "should have", "could have"],
    correctOptionIndex: 2,
  },
  {
    id: "cs-mod-03",
    category: "modals",
    level: "B2",
    writtenEn: "She would have called back if the delivery had arrived early.",
    spokenEn: "She woulda called back if the delivery'd arrived early.",
    targetWritten: "would have",
    targetSpoken: "woulda",
    ipaWritten: "/wʊd hæv/",
    ipaSpoken: "/ˈwʊɾə/",
    breathGroups: ["She would have called back", "if the delivery had arrived early."],
    tr: "Teslimat erken gelseydi geri arardı.",
    mechanicTr: "Konuşmada 'would have' asla iki ayrı sert kelime gibi çıkmaz; 'would-uh' şeklinde 'called' fiiline yapışır.",
    clozeTemplate: "She ___ called back if the delivery had arrived early.",
    clozeOptions: ["would have", "could have", "should have"],
    correctOptionIndex: 0,
  },
  {
    id: "cs-mod-04",
    category: "modals",
    level: "C1",
    writtenEn: "You must have been exhausted after that red-eye flight from Seattle.",
    spokenEn: "Ya musta been exhausted after that red-eye flight from Seattle.",
    targetWritten: "must have",
    targetSpoken: "musta",
    ipaWritten: "/mʌst hæv/",
    ipaSpoken: "/ˈmʌstə/",
    breathGroups: ["You must have been exhausted", "after that red-eye flight from Seattle."],
    tr: "Seattle'dan gelen o gece uçuşundan sonra bitkin düşmüş olmalısın.",
    mechanicTr: "'must have' akışında h ve v silinir, 'must-uh' ('musta') kalır; 'been' ise kısa 'bin' diye okunur.",
    clozeTemplate: "You ___ been exhausted after that red-eye flight from Seattle.",
    clozeOptions: ["might have", "must have", "could have"],
    correctOptionIndex: 1,
  },
  {
    id: "cs-mod-05",
    category: "modals",
    level: "B2",
    writtenEn: "They might have left a note on the front door before leaving.",
    spokenEn: "They mighta left a note on the front door b'fore leaving.",
    targetWritten: "might have",
    targetSpoken: "mighta",
    ipaWritten: "/maɪt hæv/",
    ipaSpoken: "/ˈmaɪɾə/",
    breathGroups: ["They might have left a note", "on the front door before leaving."],
    tr: "Çıkmadan önce ön kapıya bir not bırakmış olabilirler.",
    mechanicTr: "'might have' içinde 'h' ve 'v' düşer, 't' yumuşak flap T'ye dönüşerek 'my-duh' (mighta) gibi tınlar.",
    clozeTemplate: "They ___ left a note on the front door before leaving.",
    clozeOptions: ["should have", "would have", "might have"],
    correctOptionIndex: 2,
  },
  {
    id: "cs-mod-06",
    category: "modals",
    level: "B2",
    writtenEn: "I shouldn't have ordered that extra espresso at four in the afternoon.",
    spokenEn: "I shouldn'ta ordered that extra espresso at four in the afternoon.",
    targetWritten: "shouldn't have",
    targetSpoken: "shouldn'ta",
    ipaWritten: "/ˈʃʊdənt hæv/",
    ipaSpoken: "/ˈʃʊdnə/",
    breathGroups: ["I shouldn't have ordered that extra espresso", "at four in the afternoon."],
    tr: "Öğleden sonra dörtte o ekstra espressoyu sipariş etmemeliydim.",
    mechanicTr: "Olumsuz 'shouldn't have' hızlı konuşmada 'shud-n-uh' şeklinde akar; 'n' sonrası 't' ve 'have' tamamen zayıflar.",
    clozeTemplate: "I ___ ordered that extra espresso at four in the afternoon.",
    clozeOptions: ["shouldn't have", "wouldn't have", "couldn't have"],
    correctOptionIndex: 0,
  },
  {
    id: "cs-mod-07",
    category: "modals",
    level: "B2",
    writtenEn: "He wouldn't have missed the train if the cab had shown up on time.",
    spokenEn: "He wouldn'ta missed the train if the cab'd shown up on time.",
    targetWritten: "wouldn't have",
    targetSpoken: "wouldn'ta",
    ipaWritten: "/ˈwʊdənt hæv/",
    ipaSpoken: "/ˈwʊdnə/",
    breathGroups: ["He wouldn't have missed the train", "if the cab had shown up on time."],
    tr: "Taksi vaktinde gelseydi treni kaçırmazdı.",
    mechanicTr: "'wouldn't have' üç kelime gibi değil, tek ritimde 'wud-n-uh' diye çıkar; olumsuz anlamı taşıyan tek ipucu burundaki 'n' sesidir.",
    clozeTemplate: "He ___ missed the train if the cab had shown up on time.",
    clozeOptions: ["shouldn't have", "wouldn't have", "couldn't have"],
    correctOptionIndex: 1,
  },
  {
    id: "cs-mod-08",
    category: "modals",
    level: "C1",
    writtenEn: "We ought to double-check the rental agreement before signing.",
    spokenEn: "We oughta double-check the rental agreement b'fore signing.",
    targetWritten: "ought to",
    targetSpoken: "oughta",
    ipaWritten: "/ɔːt tuː/",
    ipaSpoken: "/ˈɔːɾə/",
    breathGroups: ["We ought to double-check the rental agreement", "before signing."],
    tr: "İmzalamadan önce kira sözleşmesini bir kez daha kontrol etmeliyiz.",
    mechanicTr: "'ought to' tıpkı 'got to' gibi iki 't'yi tek yumuşak flap D'de birleştirir: 'aw-duh' (oughta).",
    clozeTemplate: "We ___ double-check the rental agreement before signing.",
    clozeOptions: ["have to", "need to", "ought to"],
    correctOptionIndex: 2,
  },

  // =========================================================================
  // 3. Palatalization (8)
  // =========================================================================
  {
    id: "cs-pal-01",
    category: "palatalization",
    level: "A2",
    writtenEn: "Did you check in for the flight on your phone yet?",
    spokenEn: "Didja check in for the flight on yer phone yet?",
    targetWritten: "Did you",
    targetSpoken: "Didja",
    ipaWritten: "/dɪd juː/",
    ipaSpoken: "/ˈdɪdʒə/",
    breathGroups: ["Did you check in for the flight", "on your phone yet?"],
    tr: "Telefondan uçuş check-in'ini yaptın mı?",
    mechanicTr: "Sondaki 'd' sesiyle başlangıçtaki 'y' (you) çarpıştığında Türkçe 'c' (dʒ) sesi doğar: 'did-ja'.",
    clozeTemplate: "___ check in for the flight on your phone yet?",
    clozeOptions: ["Did you", "Could you", "Would you"],
    correctOptionIndex: 0,
  },
  {
    id: "cs-pal-02",
    category: "palatalization",
    level: "B1",
    writtenEn: "What are you planning to grab for lunch today?",
    spokenEn: "Whatcha planning ta grab for lunch today?",
    targetWritten: "What are you",
    targetSpoken: "Whatcha",
    ipaWritten: "/wʌt ɑːr juː/",
    ipaSpoken: "/ˈwʌtʃə/",
    breathGroups: ["What are you planning to grab", "for lunch today?"],
    tr: "Bugün öğle yemeği için ne almayı planlıyorsun?",
    mechanicTr: "'What are you' ve 'What do you' hızlı konuşmada 't + y → ç' birleşmesiyle tek kalıp 'whatcha' olur.",
    clozeTemplate: "___ planning to grab for lunch today?",
    clozeOptions: ["Where are you", "What are you", "When are you"],
    correctOptionIndex: 1,
  },
  {
    id: "cs-pal-03",
    category: "palatalization",
    level: "B1",
    writtenEn: "Don't you think we should leave a tip on the table?",
    spokenEn: "Doncha think we should leave a tip on the table?",
    targetWritten: "Don't you",
    targetSpoken: "Doncha",
    ipaWritten: "/doʊnt juː/",
    ipaSpoken: "/ˈdoʊntʃə/",
    breathGroups: ["Don't you think", "we should leave a tip on the table?"],
    tr: "Masaya bahşiş bırakmamız gerektiğini düşünmüyor musun?",
    mechanicTr: "'Don't + you' birleşirken 't + y' doğrudan Türkçe 'ç' sesine döner ve 'don-cha' olarak duyulur.",
    clozeTemplate: "___ think we should leave a tip on the table?",
    clozeOptions: ["Didn't you", "Wouldn't you", "Don't you"],
    correctOptionIndex: 2,
  },
  {
    id: "cs-pal-04",
    category: "palatalization",
    level: "B2",
    writtenEn: "I bet you they already sold out of the front-row tickets.",
    spokenEn: "I betcha they already sold out of the front-row tickets.",
    targetWritten: "bet you",
    targetSpoken: "betcha",
    ipaWritten: "/bɛt juː/",
    ipaSpoken: "/ˈbɛtʃə/",
    breathGroups: ["I bet you", "they already sold out of the front-row tickets."],
    tr: "Bahse girerim ön sıra biletlerini şimdiden bitirmişlerdir.",
    mechanicTr: "'bet + you' → 'betcha', 'got + you' → 'gotcha'. 't' harfini 'y' takip ettiğinde Amerikan kulağı bunu tek bir 'ç' sesine bağlar.",
    clozeTemplate: "I ___ they already sold out of the front-row tickets.",
    clozeOptions: ["bet you", "told you", "warned you"],
    correctOptionIndex: 0,
  },
  {
    id: "cs-pal-05",
    category: "palatalization",
    level: "A2",
    writtenEn: "Could you pass me a couple of napkins from the counter?",
    spokenEn: "Couldja pass me a couple a napkins from the counter?",
    targetWritten: "Could you",
    targetSpoken: "Couldja",
    ipaWritten: "/kʊd juː/",
    ipaSpoken: "/ˈkʊdʒə/",
    breathGroups: ["Could you pass me a couple of napkins", "from the counter?"],
    tr: "Tezgâhtan bana birkaç peçete uzatabilir misin?",
    mechanicTr: "'Could + you' birleşirken 'd + y' yumuşak bir 'c' (dʒ) sesine dönüşür: 'cud-ja'. Rica cümlelerinin en yaygın başlangıcıdır.",
    clozeTemplate: "___ pass me a couple of napkins from the counter?",
    clozeOptions: ["Did you", "Could you", "Should you"],
    correctOptionIndex: 1,
  },
  {
    id: "cs-pal-06",
    category: "palatalization",
    level: "B1",
    writtenEn: "Would you mind watching my bag while I grab a coffee?",
    spokenEn: "Wouldja mind watching my bag while I grab a coffee?",
    targetWritten: "Would you",
    targetSpoken: "Wouldja",
    ipaWritten: "/wʊd juː/",
    ipaSpoken: "/ˈwʊdʒə/",
    breathGroups: ["Would you mind watching my bag", "while I grab a coffee?"],
    tr: "Ben kahve alırken çantama göz kulak olmanın bir sakıncası var mı?",
    mechanicTr: "'Would + you' da tıpkı 'could you' gibi 'd + y → c' dönüşümüyle tek hamlede 'wud-ja' olarak akar.",
    clozeTemplate: "___ mind watching my bag while I grab a coffee?",
    clozeOptions: ["Did you", "Could you", "Would you"],
    correctOptionIndex: 2,
  },
  {
    id: "cs-pal-07",
    category: "palatalization",
    level: "A2",
    writtenEn: "I got you an iced latte with oat milk on my way over.",
    spokenEn: "I gotcha an iced latte with oat milk on my way over.",
    targetWritten: "got you",
    targetSpoken: "gotcha",
    ipaWritten: "/ɡɑːt juː/",
    ipaSpoken: "/ˈɡɑːtʃə/",
    breathGroups: ["I got you an iced latte with oat milk", "on my way over."],
    tr: "Gelirken sana yulaf sütlü buzlu latte aldım.",
    mechanicTr: "'got + you' birleşerek 'got-cha' olur. Hem 'sana aldım' hem de tek başına 'anladım / tamamdır' anlamında kullanılır.",
    clozeTemplate: "I ___ an iced latte with oat milk on my way over.",
    clozeOptions: ["got you", "brought you", "saved you"],
    correctOptionIndex: 0,
  },
  {
    id: "cs-pal-08",
    category: "palatalization",
    level: "B1",
    writtenEn: "I told you that highway exit gets backed up around five.",
    spokenEn: "I tolja that highway exit gets backed up around five.",
    targetWritten: "told you",
    targetSpoken: "tolja",
    ipaWritten: "/toʊld juː/",
    ipaSpoken: "/ˈtoʊldʒə/",
    breathGroups: ["I told you", "that highway exit gets backed up around five."],
    tr: "Sana o otoyol çıkışının saat beş gibi tıkandığını söylemiştim.",
    mechanicTr: "'told + you' içindeki 'd + y' çarpışması Türkçe 'c' sesi verir ve 'tol-ja' diye duyulur.",
    clozeTemplate: "I ___ that highway exit gets backed up around five.",
    clozeOptions: ["bet you", "told you", "showed you"],
    correctOptionIndex: 1,
  },

  // =========================================================================
  // 4. Flap T (8)
  // =========================================================================
  {
    id: "cs-flp-01",
    category: "flap-t",
    level: "A2",
    writtenEn: "Could I get a bottle of cold water with lemon, please?",
    spokenEn: "Could I ged-uh boddle of cold wader with lemon, please?",
    targetWritten: "get a",
    targetSpoken: "ged-uh",
    ipaWritten: "/ɡɛt ə/",
    ipaSpoken: "/ˈɡɛɾə/",
    breathGroups: ["Could I get a bottle of cold water", "with lemon, please?"],
    tr: "Limonlu bir şişe soğuk su alabilir miyim lütfen?",
    mechanicTr: "Amerikan İngilizcesinde iki ünlü arasındaki 't' (get a, bottle, water) dil ucuyla damağa hızlıca dokunan yumuşak bir 'd/r' (ɾ) sesi verir.",
    clozeTemplate: "Could I ___ bottle of cold water with lemon, please?",
    clozeOptions: ["bring a", "get a", "grab a"],
    correctOptionIndex: 1,
  },
  {
    id: "cs-flp-02",
    category: "flap-t",
    level: "B1",
    writtenEn: "Let's put it on hold until we get a better quote.",
    spokenEn: "Let's pud-it on hold until we ged-uh bedder quote.",
    targetWritten: "put it",
    targetSpoken: "pud-it",
    ipaWritten: "/pʊt ɪt/",
    ipaSpoken: "/ˈpʊɾɪt/",
    breathGroups: ["Let's put it on hold", "until we get a better quote."],
    tr: "Daha iyi bir fiyat teklifi alana kadar bunu beklemeye alalım.",
    mechanicTr: "'put it' ve 'better' içindeki 't' sesleri sert nefesle patlamaz; tek akışta 'pud-it' ve 'bed-er' gibi bağlanır.",
    clozeTemplate: "Let's ___ on hold until we get a better quote.",
    clozeOptions: ["keep it", "leave it", "put it"],
    correctOptionIndex: 2,
  },
  {
    id: "cs-flp-03",
    category: "flap-t",
    level: "B1",
    writtenEn: "It doesn't matter what time we leave, just wait a little bit.",
    spokenEn: "It doesn't madder what time we leave, just wade-uh liddle bit.",
    targetWritten: "matter",
    targetSpoken: "madder",
    ipaWritten: "/ˈmætər/",
    ipaSpoken: "/ˈmæɾɚ/",
    breathGroups: ["It doesn't matter what time we leave,", "just wait a little bit."],
    tr: "Saat kaçta çıktığımız fark etmez, sadece birazcık bekle.",
    mechanicTr: "Bir cümlede arka arkaya gelen 'matter', 'wait a', 'little' içindeki tüm t'ler flap T'ye dönüşerek cümleye o tipik Amerikan ritmini verir.",
    clozeTemplate: "It doesn't ___ what time we leave, just wait a little bit.",
    clozeOptions: ["matter", "change", "bother"],
    correctOptionIndex: 0,
  },
  {
    id: "cs-flp-04",
    category: "flap-t",
    level: "B2",
    writtenEn: "She wrote a pretty detailed note about the checkout bug.",
    spokenEn: "She rode-uh priddy detailed node about the checkout bug.",
    targetWritten: "wrote a",
    targetSpoken: "rode-uh",
    ipaWritten: "/roʊt ə/",
    ipaSpoken: "/ˈroʊɾə/",
    breathGroups: ["She wrote a pretty detailed note", "about the checkout bug."],
    tr: "Ödeme hatası hakkında oldukça ayrıntılı bir not yazdı.",
    mechanicTr: "'wrote a' birleşirken kulakta 'rode a' gibi tınlayabilir; anlamı bağlam ('detailed note') ve ünlü uzunluğundan çözersin.",
    clozeTemplate: "She ___ pretty detailed note about the checkout bug.",
    clozeOptions: ["read a", "wrote a", "left a"],
    correctOptionIndex: 1,
  },
  {
    id: "cs-flp-05",
    category: "flap-t",
    level: "A2",
    writtenEn: "That's a really good idea, let's check the weather first.",
    spokenEn: "Thad's a really good idea, let's check the weather first.",
    targetWritten: "That's a",
    targetSpoken: "Thad's a",
    ipaWritten: "/ðæts ə/",
    ipaSpoken: "/ðætsə/",
    breathGroups: ["That's a really good idea,", "let's check the weather first."],
    tr: "Bu gerçekten iyi bir fikir, önce hava durumuna bakalım.",
    mechanicTr: "'That's a' ve 'lot of' gibi kalıplarda sözcük sonundaki ünsüz bir sonraki ünlüye yapışır; 'good idea' da tek akışta 'goo-didea' diye bağlanır.",
    clozeTemplate: "___ really good idea, let's check the weather first.",
    clozeOptions: ["It's a", "What a", "That's a"],
    correctOptionIndex: 2,
  },
  {
    id: "cs-flp-06",
    category: "flap-t",
    level: "A2",
    writtenEn: "We're heading into the city for a birthday party on Saturday.",
    spokenEn: "We're heading into the ciddy for a birthday pardy on Sadderday.",
    targetWritten: "birthday party",
    targetSpoken: "birthday pardy",
    ipaWritten: "/ˈbɜːrθdeɪ ˈpɑːrti/",
    ipaSpoken: "/ˈbɜːrθdeɪ ˈpɑːrɾi/",
    breathGroups: ["We're heading into the city", "for a birthday party on Saturday."],
    tr: "Cumartesi günü bir doğum günü partisi için şehir merkezine iniyoruz.",
    mechanicTr: "'city, party, Saturday' gibi kelimelerde vurgusuz hecedeki 't' (hatta 'r'den sonra bile!) Amerikan aksanında yumuşak 'd'ye döner: 'ciddy, pardy, Sadderday'.",
    clozeTemplate: "We're heading into the city for a ___ on Saturday.",
    clozeOptions: ["birthday party", "dinner meeting", "family picnic"],
    correctOptionIndex: 0,
  },
  {
    id: "cs-flp-07",
    category: "flap-t",
    level: "B1",
    writtenEn: "Don't worry about it, I'll take care of the tip this time.",
    spokenEn: "Don't worry aboud-it, I'll take care of the tip this time.",
    targetWritten: "about it",
    targetSpoken: "aboud-it",
    ipaWritten: "/əˈbaʊt ɪt/",
    ipaSpoken: "/əˈbaʊɾɪt/",
    breathGroups: ["Don't worry about it,", "I'll take care of the tip this time."],
    tr: "Hiç dert etme, bu sefer bahşişi ben hallederim.",
    mechanicTr: "'about it' (ve 'forget about it') kalıbında 'about' sonundaki 't' ile 'it' birleşerek tek bir 'aboud-it' ritmine girer.",
    clozeTemplate: "Don't worry ___, I'll take care of the tip this time.",
    clozeOptions: ["with it", "about it", "over it"],
    correctOptionIndex: 1,
  },
  {
    id: "cs-flp-08",
    category: "flap-t",
    level: "B2",
    writtenEn: "I'll meet you at the hotel lobby a little bit later.",
    spokenEn: "I'll meetcha at the hotel lobby a liddle bit lader.",
    targetWritten: "a little bit",
    targetSpoken: "a liddle bit",
    ipaWritten: "/ə ˈlɪtəl bɪt/",
    ipaSpoken: "/ə ˈlɪɾəl bɪt/",
    breathGroups: ["I'll meet you at the hotel lobby", "a little bit later."],
    tr: "Birazdan otel lobisinde seninle buluşurum.",
    mechanicTr: "'little' ve 'later' kelimelerindeki 't'ler iki ünlü arasında kaldığı için sert 't' olarak patlamaz; 'liddle' ve 'lader' diye yumuşar.",
    clozeTemplate: "I'll meet you at the hotel lobby ___ later.",
    clozeOptions: ["a few minutes", "quite a bit", "a little bit"],
    correctOptionIndex: 2,
  },

  // =========================================================================
  // 5. T / D / H Dropping (8)
  // =========================================================================
  {
    id: "cs-drp-01",
    category: "t-dropping",
    level: "A2",
    writtenEn: "I don't know if the pharmacy is still open right now.",
    spokenEn: "I dunno if the pharmacy's still open right now.",
    targetWritten: "I don't know",
    targetSpoken: "I dunno",
    ipaWritten: "/aɪ doʊnt noʊ/",
    ipaSpoken: "/aɪ dəˈnoʊ/",
    breathGroups: ["I don't know", "if the pharmacy is still open right now."],
    tr: "Eczanenin şu an hâlâ açık olup olmadığını bilmiyorum.",
    mechanicTr: "'I don't know' içindeki 't' tamamen düşer, 'don't' zayıf tek heceye erir ve 'I dunno' diye çıkar.",
    clozeTemplate: "___ if the pharmacy is still open right now.",
    clozeOptions: ["I didn't know", "I can't tell", "I don't know"],
    correctOptionIndex: 2,
  },
  {
    id: "cs-drp-02",
    category: "t-dropping",
    level: "B1",
    writtenEn: "Tell him we'll meet him right outside the main entrance.",
    spokenEn: "Tell-'im we'll meed-'im right outside the main entrance.",
    targetWritten: "Tell him",
    targetSpoken: "Tell-'im",
    ipaWritten: "/tɛl hɪm/",
    ipaSpoken: "/ˈtɛlɪm/",
    breathGroups: ["Tell him we'll meet him", "right outside the main entrance."],
    tr: "Ona ana girişin hemen dışında buluşacağımızı söyle.",
    mechanicTr: "Vurgusuz zamirlerin ('him, her, them') başındaki 'h / th' günlük ABD konuşmasında yutulur ve önceki fiile eklenir: 'tell-im', 'meed-im'.",
    clozeTemplate: "___ we'll meet him right outside the main entrance.",
    clozeOptions: ["Tell him", "Text him", "Call him"],
    correctOptionIndex: 0,
  },
  {
    id: "cs-drp-03",
    category: "t-dropping",
    level: "B1",
    writtenEn: "Next time we visit Austin, we're definitely trying that barbecue spot.",
    spokenEn: "Nex-time we visit Austin, we're definitely trying that barbecue spot.",
    targetWritten: "Next time",
    targetSpoken: "Nex-time",
    ipaWritten: "/nɛkst taɪm/",
    ipaSpoken: "/nɛks taɪm/",
    breathGroups: ["Next time we visit Austin,", "we're definitely trying that barbecue spot."],
    tr: "Bir dahaki sefere Austin'e gittiğimizde o barbekücüye kesinlikle uğrayacağız.",
    mechanicTr: "İki ünsüz arasında sıkışan 't' (next time, last night, most people) söylenmeden atlanır; sesler tek seferde 'nex-time' olarak bağlanır.",
    clozeTemplate: "___ we visit Austin, we're definitely trying that barbecue spot.",
    clozeOptions: ["Last time", "Next time", "Each time"],
    correctOptionIndex: 1,
  },
  {
    id: "cs-drp-04",
    category: "t-dropping",
    level: "B2",
    writtenEn: "I just wanted to check if they sent the confirmation email.",
    spokenEn: "I jus-wanned ta check if they sent the confirmation email.",
    targetWritten: "just wanted to",
    targetSpoken: "jus-wanned ta",
    ipaWritten: "/dʒʌst ˈwɑːntɪd tuː/",
    ipaSpoken: "/dʒəs ˈwɑːnɪd tə/",
    breathGroups: ["I just wanted to check", "if they sent the confirmation email."],
    tr: "Sadece onay e-postasını gönderip göndermediklerini kontrol etmek istedim.",
    mechanicTr: "Amerikan İngilizcesinde 'n' harfinden sonra gelen 't' (wanted, internet, twenty, center) çok sık düşer: 'wanned', 'innernet', 'twenny'.",
    clozeTemplate: "I ___ check if they sent the confirmation email.",
    clozeOptions: ["just needed to", "just forgot to", "just wanted to"],
    correctOptionIndex: 2,
  },
  {
    id: "cs-drp-05",
    category: "t-dropping",
    level: "B1",
    writtenEn: "The hotel internet was super slow during my job interview.",
    spokenEn: "The hotel innernet was super slow during my job innerview.",
    targetWritten: "job interview",
    targetSpoken: "job innerview",
    ipaWritten: "/dʒɑːb ˈɪntərvjuː/",
    ipaSpoken: "/dʒɑːb ˈɪnɚvjuː/",
    breathGroups: ["The hotel internet was super slow", "during my job interview."],
    tr: "İş mülakatım sırasında otelin interneti aşırı yavaştı.",
    mechanicTr: "Vurgulu bir ünlü + 'n' harfinden sonra gelen 't' (internet, interview, international) Amerikan İngilizcesinde genelde tamamen düşer: 'innernet, innerview'.",
    clozeTemplate: "The hotel internet was super slow during my ___.",
    clozeOptions: ["job interview", "phone call", "team update"],
    correctOptionIndex: 0,
  },
  {
    id: "cs-drp-06",
    category: "t-dropping",
    level: "A2",
    writtenEn: "The airport is about twenty minutes away without traffic.",
    spokenEn: "The airport's about twenny minutes away without traffic.",
    targetWritten: "twenty minutes",
    targetSpoken: "twenny minutes",
    ipaWritten: "/ˈtwɛnti ˈmɪnɪts/",
    ipaSpoken: "/ˈtwɛni ˈmɪnɪts/",
    breathGroups: ["The airport is about twenty minutes away", "without traffic."],
    tr: "Havalimanı trafiksiz yaklaşık yirmi dakika uzaklıkta.",
    mechanicTr: "ABD'de neredeyse kimse 'twenty' kelimesindeki ikinci 't'yi patlatmaz; 'twenny' olarak yumuşakça geçer.",
    clozeTemplate: "The airport is about ___ away without traffic.",
    clozeOptions: ["ten minutes", "twenty minutes", "thirty minutes"],
    correctOptionIndex: 1,
  },
  {
    id: "cs-drp-07",
    category: "t-dropping",
    level: "B1",
    writtenEn: "Go ahead and ask them if they validate parking at the desk.",
    spokenEn: "Go ahead an' ask-'em if they validate parking at the desk.",
    targetWritten: "ask them",
    targetSpoken: "ask-'em",
    ipaWritten: "/æsk ðɛm/",
    ipaSpoken: "/ˈæskəm/",
    breathGroups: ["Go ahead and ask them", "if they validate parking at the desk."],
    tr: "Gidip danışmaya otopark fişini onaylayıp onaylamadıklarını sor.",
    mechanicTr: "Konuşmada 'them' zamirinin başındaki 'th' düşer ve sadece zayıf '-em' kalır: 'ask-em, tell-em, got-em'.",
    clozeTemplate: "Go ahead and ___ if they validate parking at the desk.",
    clozeOptions: ["tell them", "call them", "ask them"],
    correctOptionIndex: 2,
  },
  {
    id: "cs-drp-08",
    category: "t-dropping",
    level: "B1",
    writtenEn: "Call her back as soon as you get off the subway.",
    spokenEn: "Call-'er back as soon as ya ged-off the subway.",
    targetWritten: "Call her",
    targetSpoken: "Call-'er",
    ipaWritten: "/kɔːl hɜːr/",
    ipaSpoken: "/ˈkɔːlɚ/",
    breathGroups: ["Call her back", "as soon as you get off the subway."],
    tr: "Metrodan iner inmez onu geri ara.",
    mechanicTr: "'her' zamiri vurgulanmadığında başındaki 'h' silinir ve önceki fiile eklenir: 'call-er' (kulakta 'collar' gibi tınlayabilir!).",
    clozeTemplate: "___ back as soon as you get off the subway.",
    clozeOptions: ["Call her", "Text her", "Email her"],
    correctOptionIndex: 0,
  },

  // =========================================================================
  // 6. Weak Forms & Imperatives (8)
  // =========================================================================
  {
    id: "cs-wk-01",
    category: "weak-forms",
    level: "A2",
    writtenEn: "Let me double-check the receipt before we walk out of the store.",
    spokenEn: "Lemme double-check the receipt b'fore we walk outta the store.",
    targetWritten: "Let me",
    targetSpoken: "Lemme",
    ipaWritten: "/lɛt miː/",
    ipaSpoken: "/ˈlɛmi/",
    breathGroups: ["Let me double-check the receipt", "before we walk out of the store."],
    tr: "Mağazadan çıkmadan önce fişi hızlıca bir daha kontrol edeyim.",
    mechanicTr: "'Let me' içindeki t sesi tamamen eriyip m'ye benzeşir: 'lem-me'. Mağazada, telefonda ve ofiste günde onlarca kez duyulur.",
    clozeTemplate: "___ double-check the receipt before we walk out of the store.",
    clozeOptions: ["Let me", "Help me", "Watch me"],
    correctOptionIndex: 0,
  },
  {
    id: "cs-wk-02",
    category: "weak-forms",
    level: "A2",
    writtenEn: "Give me two seconds to pull up my boarding pass on the app.",
    spokenEn: "Gimme two seconds ta pull up my boarding pass on the app.",
    targetWritten: "Give me",
    targetSpoken: "Gimme",
    ipaWritten: "/ɡɪv miː/",
    ipaSpoken: "/ˈɡɪmi/",
    breathGroups: ["Give me two seconds", "to pull up my boarding pass on the app."],
    tr: "Uygulamadan biniş kartımı açmam için bana iki saniye ver.",
    mechanicTr: "'Give me' hızlandığında v sesi düşer ve iki kelime tek akışta 'gim-me' diye söylenir.",
    clozeTemplate: "___ two seconds to pull up my boarding pass on the app.",
    clozeOptions: ["Save me", "Give me", "Leave me"],
    correctOptionIndex: 1,
  },
  {
    id: "cs-wk-03",
    category: "weak-forms",
    level: "B1",
    writtenEn: "We're completely out of milk, so I'm running to Trader Joe's.",
    spokenEn: "We're completely outta milk, so I'm running ta Trader Joe's.",
    targetWritten: "out of",
    targetSpoken: "outta",
    ipaWritten: "/aʊt ʌv/",
    ipaSpoken: "/ˈaʊɾə/",
    breathGroups: ["We're completely out of milk,", "so I'm running to Trader Joe's."],
    tr: "Sütümüz tamamen bitti, o yüzden Trader Joe's'a koşuyorum.",
    mechanicTr: "'out of' birleşirken f düşer ve flap T devreye girer: 'ow-duh / outta' ('get outta here', 'outta town').",
    clozeTemplate: "We're completely ___ milk, so I'm running to Trader Joe's.",
    clozeOptions: ["short on", "low on", "out of"],
    correctOptionIndex: 2,
  },
  {
    id: "cs-wk-04",
    category: "weak-forms",
    level: "B2",
    writtenEn: "I'm supposed to drop off the rental car by five o'clock.",
    spokenEn: "I'm sposta drop off the rental car by five o'clock.",
    targetWritten: "supposed to",
    targetSpoken: "sposta",
    ipaWritten: "/səˈpoʊzd tuː/",
    ipaSpoken: "/ˈspoʊstə/",
    breathGroups: ["I'm supposed to drop off the rental car", "by five o'clock."],
    tr: "Kiralık arabayı saat beşe kadar teslim etmem gerekiyor.",
    mechanicTr: "'supposed to' başındaki zayıf 'u' düşer, sondaki 'zd + t' sertleşerek tek nefeste 'sposta' olarak duyulur.",
    clozeTemplate: "I'm ___ drop off the rental car by five o'clock.",
    clozeOptions: ["supposed to", "allowed to", "ready to"],
    correctOptionIndex: 0,
  },
  {
    id: "cs-wk-05",
    category: "weak-forms",
    level: "A2",
    writtenEn: "I could really use a cup of coffee right about now.",
    spokenEn: "I could really use a cuppa coffee right about now.",
    targetWritten: "cup of",
    targetSpoken: "cuppa",
    ipaWritten: "/kʌp ʌv/",
    ipaSpoken: "/ˈkʌpə/",
    breathGroups: ["I could really use a cup of coffee", "right about now."],
    tr: "Şu an bir fincan kahve gerçekten çok iyi giderdi.",
    mechanicTr: "'of' edatı neredeyse her zaman zayıf 'uh' (/ə/) sesine küçülür: 'cup of → cuppa', 'lot of → lotta', 'bunch of → buncha'.",
    clozeTemplate: "I could really use a ___ coffee right about now.",
    clozeOptions: ["glass of", "cup of", "pot of"],
    correctOptionIndex: 1,
  },
  {
    id: "cs-wk-06",
    category: "weak-forms",
    level: "A2",
    writtenEn: "There are a lot of great taco trucks near the park.",
    spokenEn: "There're a lodda great taco trucks near the park.",
    targetWritten: "lot of",
    targetSpoken: "lodda",
    ipaWritten: "/lɑːt ʌv/",
    ipaSpoken: "/ˈlɑːɾə/",
    breathGroups: ["There are a lot of great taco trucks", "near the park."],
    tr: "Parkın yakınında çok sayıda harika taco arabası var.",
    mechanicTr: "'lot of' içinde hem flap T hem de zayıf 'of' (/ə/) birleşir ve 'lod-da' (lotta) diye akıcı bir şekilde çıkar.",
    clozeTemplate: "There are a ___ great taco trucks near the park.",
    clozeOptions: ["couple of", "bunch of", "lot of"],
    correctOptionIndex: 2,
  },
  {
    id: "cs-wk-07",
    category: "weak-forms",
    level: "B1",
    writtenEn: "We grabbed burgers and fries right after the game.",
    spokenEn: "We grabbed burgers 'n fries right after the game.",
    targetWritten: "burgers and fries",
    targetSpoken: "burgers 'n fries",
    ipaWritten: "/ˈbɜːrɡərz ænd fraɪz/",
    ipaSpoken: "/ˈbɜːrɡərz ən fraɪz/",
    breathGroups: ["We grabbed burgers and fries", "right after the game."],
    tr: "Maçtan hemen sonra burger ve patates kızartması aldık.",
    mechanicTr: "Bağlaç 'and' günlük konuşmada neredeyse hiçbir zaman tam 'end' diye okunmaz; iki kelime arasında minik bir 'n' sesi olarak erir ('rock 'n roll', 'salt 'n pepper').",
    clozeTemplate: "We grabbed ___ right after the game.",
    clozeOptions: ["burgers and fries", "pizza and wings", "tacos and chips"],
    correctOptionIndex: 0,
  },
  {
    id: "cs-wk-08",
    category: "weak-forms",
    level: "B1",
    writtenEn: "Thanks for waiting, I'll be right with you in a second.",
    spokenEn: "Thanks fer waiting, I'll be right with ya in a second.",
    targetWritten: "for waiting",
    targetSpoken: "fer waiting",
    ipaWritten: "/fɔːr ˈweɪtɪŋ/",
    ipaSpoken: "/fɚ ˈweɪɾɪŋ/",
    breathGroups: ["Thanks for waiting,", "I'll be right with you in a second."],
    tr: "Beklediğiniz için teşekkürler, bir saniye içinde hemen ilgileneceğim.",
    mechanicTr: "Vurgusuz 'for' edatı 'four' (4) gibi uzun okunmaz; kısacık 'fer' (/fɚ/) olarak bir sonraki kelimeye yaslanır.",
    clozeTemplate: "Thanks ___, I'll be right with you in a second.",
    clozeOptions: ["for calling", "for waiting", "for coming"],
    correctOptionIndex: 1,
  },
] as const;

export type ConnectedSpeechFilter = "ALL" | ConnectedSpeechCategoryId;

export function filterConnectedSpeechItems(
  filter: ConnectedSpeechFilter
): ConnectedSpeechItem[] {
  if (filter === "ALL") return [...CONNECTED_SPEECH_ITEMS];
  return CONNECTED_SPEECH_ITEMS.filter((item) => item.category === filter);
}

function expandCommonContractionsForEval(text: string): string {
  return text
    .replace(/\bI'm\b/gi, "I am")
    .replace(/\bI've\b/gi, "I have")
    .replace(/\bI'll\b/gi, "I will")
    .replace(/\bwe're\b/gi, "we are")
    .replace(/\bwe'll\b/gi, "we will")
    .replace(/\bit's\b/gi, "it is")
    .replace(/\bthat's\b/gi, "that is")
    .replace(/\blet's\b/gi, "let us")
    .replace(/\bdon't\b/gi, "do not")
    .replace(/\bdoesn't\b/gi, "does not")
    .replace(/\bshouldn't\b/gi, "should not")
    .replace(/\bwouldn't\b/gi, "would not");
}

/**
 * Kullanıcının yazarak çözdüğü cümleyi yazılı veya konuşma formuyla değerlendirir.
 * Hem yazılı ("going to") hem de doğal konuşma ("gonna") yazımlarını, ayrıca
 * kısaltmalı/kısaltmasız ("I'm" / "I am") tam cümleleri doğru kabul eder.
 */
export function evaluateConnectedSpeechTypedDecode(
  userInput: string,
  item: ConnectedSpeechItem
): {
  passed: boolean;
  score: number;
  matchedForm: "written" | "spoken";
} {
  const trimmed = userInput.trim();
  if (!trimmed) {
    return { passed: false, score: 0, matchedForm: "written" };
  }
  const expandedUser = expandCommonContractionsForEval(trimmed);
  const expandedWritten = expandCommonContractionsForEval(item.writtenEn);
  const expandedTarget = expandCommonContractionsForEval(item.targetWritten);

  const writtenEval = evaluateSpokenSentence(item.writtenEn, trimmed);
  const writtenExpandedEval = evaluateSpokenSentence(expandedWritten, expandedUser);
  const spokenEval = evaluateSpokenSentence(item.spokenEn, trimmed);
  const targetWrittenEval = evaluateSpokenSentence(item.targetWritten, trimmed);
  const targetExpandedEval = evaluateSpokenSentence(expandedTarget, expandedUser);
  const targetSpokenEval = evaluateSpokenSentence(item.targetSpoken, trimmed);

  const bestWritten = Math.max(
    writtenEval.score,
    writtenExpandedEval.score,
    targetWrittenEval.score,
    targetExpandedEval.score
  );
  const bestSpoken = Math.max(spokenEval.score, targetSpokenEval.score);

  if (bestSpoken > bestWritten) {
    return {
      passed: bestSpoken >= 75,
      score: bestSpoken,
      matchedForm: "spoken",
    };
  }
  return {
    passed: bestWritten >= 75,
    score: bestWritten,
    matchedForm: "written",
  };
}

// ---------------------------------------------------------------------------
// Kalıcı İlerleme Depolaması (localStorage)
// ---------------------------------------------------------------------------

export const CONNECTED_SPEECH_STORAGE_KEY = "ingilizce:connected-speech:v1";

export interface ConnectedSpeechRecord {
  decoded: boolean;
  attempts: number;
  correctCount: number;
  bestSpeakScore: number | null;
  updatedAt: number;
}

export interface ConnectedSpeechProgressSnapshot {
  version: 1;
  records: Record<string, ConnectedSpeechRecord>;
}

export interface ConnectedSpeechStats {
  total: number;
  decodedCount: number;
  attempts: number;
  accuracyPercent: number | null;
}

const listeners = new Set<() => void>();

function notifyConnectedSpeech(): void {
  for (const fn of listeners) {
    try {
      fn();
    } catch {
      // Dinleyici hatası diğerlerini etkilemez.
    }
  }
}

export function subscribeConnectedSpeechProgress(fn: () => void): () => void {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

export function createEmptyConnectedSpeechProgress(): ConnectedSpeechProgressSnapshot {
  return { version: 1, records: {} };
}

export function sanitizeConnectedSpeechProgress(
  raw: unknown
): ConnectedSpeechProgressSnapshot {
  if (!raw || typeof raw !== "object") return createEmptyConnectedSpeechProgress();
  const obj = raw as Record<string, unknown>;
  const rawRecords =
    obj.records && typeof obj.records === "object"
      ? (obj.records as Record<string, unknown>)
      : {};
  const records: Record<string, ConnectedSpeechRecord> = {};
  for (const [id, val] of Object.entries(rawRecords)) {
    if (!id || !val || typeof val !== "object") continue;
    const r = val as Record<string, unknown>;
    records[id] = {
      decoded: Boolean(r.decoded),
      attempts:
        typeof r.attempts === "number" && r.attempts > 0
          ? Math.floor(r.attempts)
          : 0,
      correctCount:
        typeof r.correctCount === "number" && r.correctCount > 0
          ? Math.floor(r.correctCount)
          : 0,
      bestSpeakScore:
        typeof r.bestSpeakScore === "number" && Number.isFinite(r.bestSpeakScore)
          ? Math.max(0, Math.min(100, Math.round(r.bestSpeakScore)))
          : null,
      updatedAt:
        typeof r.updatedAt === "number" && Number.isFinite(r.updatedAt)
          ? r.updatedAt
          : 0,
    };
  }
  return { version: 1, records };
}

export function loadConnectedSpeechProgress(): ConnectedSpeechProgressSnapshot {
  if (typeof window === "undefined") return createEmptyConnectedSpeechProgress();
  try {
    const raw = window.localStorage.getItem(CONNECTED_SPEECH_STORAGE_KEY);
    if (!raw) return createEmptyConnectedSpeechProgress();
    return sanitizeConnectedSpeechProgress(JSON.parse(raw));
  } catch {
    return createEmptyConnectedSpeechProgress();
  }
}

export function saveConnectedSpeechProgress(
  snapshot: ConnectedSpeechProgressSnapshot
): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      CONNECTED_SPEECH_STORAGE_KEY,
      JSON.stringify(snapshot)
    );
  } catch {
    // Depolama kotası doluysa sessizce geç.
  }
  notifyConnectedSpeech();
}

export function recordConnectedSpeechAttempt(
  itemId: string,
  update: { correct?: boolean; speakScore?: number | null },
  now = Date.now()
): ConnectedSpeechProgressSnapshot {
  const prev = loadConnectedSpeechProgress();
  const existing = prev.records[itemId] ?? {
    decoded: false,
    attempts: 0,
    correctCount: 0,
    bestSpeakScore: null,
    updatedAt: 0,
  };

  const incomingSpeak =
    typeof update.speakScore === "number" && Number.isFinite(update.speakScore)
      ? Math.max(0, Math.min(100, Math.round(update.speakScore)))
      : null;

  const nextBestSpeak =
    incomingSpeak !== null
      ? existing.bestSpeakScore !== null
        ? Math.max(existing.bestSpeakScore, incomingSpeak)
        : incomingSpeak
      : existing.bestSpeakScore;

  const isAnswerAttempt = typeof update.correct === "boolean";

  const next: ConnectedSpeechProgressSnapshot = {
    version: 1,
    records: {
      ...prev.records,
      [itemId]: {
        decoded: existing.decoded || update.correct === true,
        attempts: existing.attempts + (isAnswerAttempt ? 1 : 0),
        correctCount: existing.correctCount + (update.correct === true ? 1 : 0),
        bestSpeakScore: nextBestSpeak,
        updatedAt: now,
      },
    },
  };
  saveConnectedSpeechProgress(next);
  return next;
}

export function resetConnectedSpeechProgress(): void {
  if (typeof window !== "undefined") {
    try {
      window.localStorage.removeItem(CONNECTED_SPEECH_STORAGE_KEY);
    } catch {
      // Sessiz geç.
    }
  }
  notifyConnectedSpeech();
}

export function computeConnectedSpeechStats(
  snapshot: ConnectedSpeechProgressSnapshot,
  items: readonly ConnectedSpeechItem[] = CONNECTED_SPEECH_ITEMS
): ConnectedSpeechStats {
  let decodedCount = 0;
  let attempts = 0;
  let correctCount = 0;
  for (const item of items) {
    const rec = snapshot.records[item.id];
    if (!rec) continue;
    if (rec.decoded) decodedCount += 1;
    attempts += rec.attempts;
    correctCount += rec.correctCount;
  }
  return {
    total: items.length,
    decodedCount,
    attempts,
    accuracyPercent:
      attempts > 0 ? Math.round((correctCount / attempts) * 100) : null,
  };
}
