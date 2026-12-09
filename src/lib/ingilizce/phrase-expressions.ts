/**
 * Aşama 1 Çok Kelimeli İfade (MWE) Sözlüğü:
 * PV, GK ve ED destelerindeki 4.370 cümlenin doğrudan taranması ve temel İngilizce
 * deyimsel fiil, deyim, eşdizim, bağlaç, miktar ve bileşik kalıp derlemesiyle
 * oluşturulmuştur.
 *
 * Sözlükteki 848 çok kelimeli başlık (PV/GK/ED/CEFR) çalışma zamanında ayrıca
 * otomatik dizinlenir; bu dosya o başlıklarda bulunmayan veya bağlamsal/ortaç
 * karşılığı (örn. "burned out" -> "tükenmiş") gereken ifadeleri kapsar.
 */

export type PhraseCategory =
  | "phrasal_verb"
  | "idiom"
  | "collocation"
  | "connector"
  | "grammar_chunk"
  | "compound";

export const PHRASE_CATEGORY_LABELS: Record<PhraseCategory, string> = {
  phrasal_verb: "deyimsel fiil",
  idiom: "deyim / kalıp",
  collocation: "doğal eşdizim",
  connector: "bağlaç / edat kalıbı",
  grammar_chunk: "dilbilgisi kalıbı",
  compound: "bileşik kavram",
};

export interface PhraseExpressionEntry {
  /** Kanonik biçim (örn. "burn out", "a few", "in front of") */
  phrase: string;
  /** Doğal Türkçe karşılık */
  tr: string;
  /** İfade kategorisi */
  category: PhraseCategory;
  /** İlk kelime fiil olarak çekimlenebilir mi (burn -> burned/burning/burns/burnt) */
  verbInflect?: boolean;
  /** Son kelime isim olarak çoğullanabilir mi (credit card -> credit cards) */
  nounPlural?: boolean;
  /** Ayrılabilir deyimsel fiil mi (pick ... up, turn ... down) */
  separable?: boolean;
  /** Geçmiş zaman / -ed ortaç hâli sıfat gibi kullanıldığında öne çıkarılacak anlam */
  participleTr?: string;
  /** Kısa öğrenme / bağlam notu */
  note?: string;
  /** Sonraki kelimenin belirteç/yer adı olmaması gereken yapılar (örn. "going to", "stay in") */
  guardMode?:
    | "future_going_to"
    | "modal_have_to"
    | "intransitive_particle"
    | "go_for_choice"
    | "go_on_continue"
    | "literal_motion_guard"
    | "continue_on_guard"
    | "take_on_guard"
    | "back_up_guard";
}

export const PHRASE_EXPRESSIONS: readonly PhraseExpressionEntry[] = [
  // =========================================================================
  // 1. DEYİMSEL FİİLLER (PHRASAL VERBS — Aşama 1 taramasında öne çıkanlar + temel PV'ler)
  // =========================================================================
  {
    phrase: "burn out",
    tr: "aşırı çalışmaktan tükenmek, bitkin düşmek; (ampul vb.) yanıp sönmek",
    participleTr: "tükenmiş, aşırı yorulmuş, bitkin düşmüş (burn out: tükenmek)",
    category: "phrasal_verb",
    verbInflect: true,
    note: "burn (yanmak) + out (sonuna kadar/bitmek) → enerjinin tamamen tükenmesi",
  },
  {
    phrase: "wear out",
    tr: "yıpranmak, eskimek; birini aşırı yormak, bitkin düşürmek",
    participleTr: "bitkin düşmüş, çok yorulmuş; yıpranmış, eskimiş",
    category: "phrasal_verb",
    verbInflect: true,
    separable: true,
  },
  {
    phrase: "stress out",
    tr: "aşırı strese girmek, çok gerilmek",
    participleTr: "aşırı stresli, çok gergin",
    category: "phrasal_verb",
    verbInflect: true,
    separable: true,
  },
  {
    phrase: "sell out",
    tr: "tükenmek, tamamen satılmak; ilkesinden ödün vermek",
    participleTr: "tükenmiş, biletleri/stoğu bitmiş",
    category: "phrasal_verb",
    verbInflect: true,
  },
  {
    phrase: "mix up",
    tr: "karıştırmak, birbirine katmak",
    participleTr: "karışmış, kafası karışık",
    category: "phrasal_verb",
    verbInflect: true,
    separable: true,
  },
  {
    phrase: "grow up",
    tr: "büyümek, yetişmek, olgunlaşmak",
    participleTr: "yetişkin, büyümüş, olgun",
    category: "phrasal_verb",
    verbInflect: true,
  },
  {
    phrase: "wake up",
    tr: "uyanmak; birini uyandırmak",
    category: "phrasal_verb",
    verbInflect: true,
    separable: true,
  },
  {
    phrase: "stand up",
    tr: "ayağa kalkmak; (birini) ekmek, randevuya gelmemek",
    category: "phrasal_verb",
    verbInflect: true,
  },
  {
    phrase: "sit down",
    tr: "oturmak",
    category: "phrasal_verb",
    verbInflect: true,
  },
  {
    phrase: "slow down",
    tr: "yavaşlamak, hız kesmek",
    category: "phrasal_verb",
    verbInflect: true,
    separable: true,
  },
  {
    phrase: "calm down",
    tr: "sakinleşmek; birini sakinleştirmek",
    category: "phrasal_verb",
    verbInflect: true,
    separable: true,
  },
  {
    phrase: "cool down",
    tr: "soğumak, serinlemek; öfkesi yatışmak",
    category: "phrasal_verb",
    verbInflect: true,
    separable: true,
  },
  {
    phrase: "warm up",
    tr: "ısınmak (spor öncesi/hava); ısıtmak; ortama alışmak",
    category: "phrasal_verb",
    verbInflect: true,
    separable: true,
  },
  {
    phrase: "hurry up",
    tr: "acele etmek, çabuk olmak",
    category: "phrasal_verb",
    verbInflect: true,
  },
  {
    phrase: "sign up",
    tr: "kayıt olmak, üye olmak, yazılmak",
    category: "phrasal_verb",
    verbInflect: true,
  },
  {
    phrase: "sign in",
    tr: "oturum açmak, giriş yapmak",
    category: "phrasal_verb",
    verbInflect: true,
  },
  {
    phrase: "sign out",
    tr: "oturumu kapatmak, çıkış yapmak",
    category: "phrasal_verb",
    verbInflect: true,
  },
  {
    phrase: "log in",
    tr: "sisteme/hesaba giriş yapmak",
    category: "phrasal_verb",
    verbInflect: true,
  },
  {
    phrase: "log out",
    tr: "hesaptan çıkış yapmak",
    category: "phrasal_verb",
    verbInflect: true,
  },
  {
    phrase: "log off",
    tr: "oturumu kapatmak, bağlantıyı kesmek",
    category: "phrasal_verb",
    verbInflect: true,
  },
  {
    phrase: "plug in",
    tr: "fişe takmak, bağlantısını yapmak",
    category: "phrasal_verb",
    verbInflect: true,
    separable: true,
  },
  {
    phrase: "get out",
    tr: "dışarı çıkmak, inmek (arabadan); kurtulmak",
    category: "phrasal_verb",
    verbInflect: true,
  },
  {
    phrase: "get in",
    tr: "içeri girmek, (arabaya) binmek; varmak",
    category: "phrasal_verb",
    verbInflect: true,
  },
  {
    phrase: "get down",
    tr: "aşağı inmek, eğilmek; moralini bozmak",
    category: "phrasal_verb",
    verbInflect: true,
  },
  {
    phrase: "get around",
    tr: "etrafta dolaşmak, ulaşım sağlamak; (bir engeli) aşmak",
    category: "phrasal_verb",
    verbInflect: true,
  },
  {
    phrase: "head out",
    tr: "yola çıkmak, dışarı çıkmak",
    category: "phrasal_verb",
    verbInflect: true,
  },
  {
    phrase: "head down",
    tr: "aşağı/güneye doğru yönelmek, gitmek",
    category: "phrasal_verb",
    verbInflect: true,
  },
  {
    phrase: "step out",
    tr: "kısa süreliğine dışarı çıkmak",
    category: "phrasal_verb",
    verbInflect: true,
  },
  {
    phrase: "slip out",
    tr: "sessizce sıvışmak; ağzından kaçırmak",
    category: "phrasal_verb",
    verbInflect: true,
  },
  {
    phrase: "walk into",
    tr: "içeri yürümek, girmek; (tuzağa/soruna) balıklama dalmak",
    category: "phrasal_verb",
    verbInflect: true,
  },
  {
    phrase: "walk out",
    tr: "protesto edip çıkmak, çekip gitmek; terk etmek",
    category: "phrasal_verb",
    verbInflect: true,
  },
  {
    phrase: "walk through",
    tr: "adım adım anlatmak / göstermek; içinden yürüyerek geçmek",
    category: "phrasal_verb",
    verbInflect: true,
  },
  {
    phrase: "walk around",
    tr: "etraflıca dolaşmak, gezinmek",
    category: "phrasal_verb",
    verbInflect: true,
  },
  {
    phrase: "walk up",
    tr: "yanına yaklaşmak, yürüyerek çıkmak",
    category: "phrasal_verb",
    verbInflect: true,
  },
  {
    phrase: "come back",
    tr: "geri dönmek, tekrar moda olmak",
    category: "phrasal_verb",
    verbInflect: true,
  },
  {
    phrase: "come down",
    tr: "aşağı inmek, düşmek (fiyat/yağmur); sonuçlanmak",
    category: "phrasal_verb",
    verbInflect: true,
  },
  {
    phrase: "come along",
    tr: "eşlik etmek, birlikte gelmek; ilerlemek",
    category: "phrasal_verb",
    verbInflect: true,
  },
  {
    phrase: "come apart",
    tr: "parçalanmak, dağılmak",
    category: "phrasal_verb",
    verbInflect: true,
  },
  {
    phrase: "go back",
    tr: "geri dönmek; (zaman olarak) eskiye dayanmak",
    category: "phrasal_verb",
    verbInflect: true,
  },
  {
    phrase: "go out",
    tr: "dışarı çıkmak, sosyalleşmek; (ışık/ateş) sönmek",
    category: "phrasal_verb",
    verbInflect: true,
  },
  {
    phrase: "go ahead",
    tr: "devam etmek, buyurmak, başlamak",
    category: "phrasal_verb",
    verbInflect: true,
  },
  {
    phrase: "go along",
    tr: "katılmak, uyum sağlamak, devam etmek",
    category: "phrasal_verb",
    verbInflect: true,
  },
  {
    phrase: "go through",
    tr: "zor bir süreçten geçmek; tek tek incelemek",
    category: "phrasal_verb",
    verbInflect: true,
  },
  {
    phrase: "go over",
    tr: "gözden geçirmek, tekrar kontrol etmek",
    category: "phrasal_verb",
    verbInflect: true,
  },
  {
    phrase: "look back",
    tr: "geçmişe dönüp bakmak, geriye bakmak",
    category: "phrasal_verb",
    verbInflect: true,
  },
  {
    phrase: "look down on",
    tr: "küçümsemek, tepeden bakmak",
    category: "phrasal_verb",
    verbInflect: true,
  },
  {
    phrase: "look up to",
    tr: "saygı duymak, örnek almak",
    category: "phrasal_verb",
    verbInflect: true,
  },
  {
    phrase: "look after",
    tr: "ilgilenmek, bakmak, göz kulak olmak",
    category: "phrasal_verb",
    verbInflect: true,
  },
  {
    phrase: "look for",
    tr: "aramak, peşinde olmak",
    category: "phrasal_verb",
    verbInflect: true,
  },
  {
    phrase: "look at",
    tr: "bakmak, incelemek, değerlendirmek",
    category: "phrasal_verb",
    verbInflect: true,
  },
  {
    phrase: "look into",
    tr: "araştırmak, incelemek",
    category: "phrasal_verb",
    verbInflect: true,
  },
  {
    phrase: "look up",
    tr: "(sözlükte/internette) arayıp bakmak; durumu düzelmek",
    category: "phrasal_verb",
    verbInflect: true,
    separable: true,
  },
  {
    phrase: "check up on",
    tr: "durumunu kontrol etmek, nasıl olduğunu yoklamak",
    category: "phrasal_verb",
    verbInflect: true,
  },
  {
    phrase: "check up",
    tr: "kontrol etmek, yoklamak",
    category: "phrasal_verb",
    verbInflect: true,
  },
  {
    phrase: "keep up with",
    tr: "ayak uydurmak, geri kalmamak, takip etmek",
    category: "phrasal_verb",
    verbInflect: true,
  },
  {
    phrase: "keep up",
    tr: "aynı tempoyu sürdürmek, yetişmek",
    category: "phrasal_verb",
    verbInflect: true,
  },
  {
    phrase: "cut down on",
    tr: "bir şeyi azaltmak, kısmak (şeker, harcama vb.)",
    category: "phrasal_verb",
    verbInflect: true,
  },
  {
    phrase: "cut down",
    tr: "azaltmak, kısmak; (ağaç) kesmek",
    category: "phrasal_verb",
    verbInflect: true,
    separable: true,
  },
  {
    phrase: "cut out",
    tr: "kesip çıkarmak; (bir alışkanlığı) bırakmak; (motor) durmak",
    category: "phrasal_verb",
    verbInflect: true,
    separable: true,
  },
  {
    phrase: "do away with",
    tr: "ortadan kaldırmak, yürürlükten kaldırmak, son vermek",
    category: "phrasal_verb",
    verbInflect: true,
  },
  {
    phrase: "make off with",
    tr: "çalıp kaçmak, alıp sıvışmak",
    category: "phrasal_verb",
    verbInflect: true,
  },
  {
    phrase: "make off",
    tr: "aceleyle kaçmak, sıvışmak",
    category: "phrasal_verb",
    verbInflect: true,
  },
  {
    phrase: "pack up",
    tr: "eşyalarını toplamak, toparlanmak",
    category: "phrasal_verb",
    verbInflect: true,
    separable: true,
  },
  {
    phrase: "follow up",
    tr: "takip etmek, devamını getirmek, geri dönüş yapmak",
    category: "phrasal_verb",
    verbInflect: true,
  },
  {
    phrase: "write down",
    tr: "not almak, kâğıda dökmek",
    category: "phrasal_verb",
    verbInflect: true,
    separable: true,
  },
  {
    phrase: "pull out",
    tr: "çekilmek, ayrılmak; (araçla) yola çıkmak; çıkarıp almak",
    category: "phrasal_verb",
    verbInflect: true,
    separable: true,
  },
  {
    phrase: "pull over",
    tr: "(aracı) yol kenarına çekmek, sağa çekmek",
    category: "phrasal_verb",
    verbInflect: true,
  },
  {
    phrase: "pull through",
    tr: "ağır bir hastalık veya zorluğu atlatmak, iyileşmek",
    category: "phrasal_verb",
    verbInflect: true,
  },
  {
    phrase: "pull up",
    tr: "(araçla) yanaşıp durmak; (ekranda) açıp getirmek",
    category: "phrasal_verb",
    verbInflect: true,
  },
  {
    phrase: "pull into",
    tr: "(istasyona/park yerine) girmek, yanaşmak",
    category: "phrasal_verb",
    verbInflect: true,
  },
  {
    phrase: "move into",
    tr: "yeni bir eve/ofise taşınmak",
    category: "phrasal_verb",
    verbInflect: true,
  },
  {
    phrase: "move back",
    tr: "eski yerine/memleketine geri taşınmak; geriye çekilmek",
    category: "phrasal_verb",
    verbInflect: true,
  },
  {
    phrase: "stay out",
    tr: "gece dışarıda kalmak, eve geç dönmek",
    category: "phrasal_verb",
    verbInflect: true,
  },
  {
    phrase: "stay up",
    tr: "geç saate kadar uyanık kalmak, sabahlamak",
    category: "phrasal_verb",
    verbInflect: true,
  },
  {
    phrase: "sleep over",
    tr: "birinde gece yatısına kalmak",
    category: "phrasal_verb",
    verbInflect: true,
  },
  {
    phrase: "sleep on",
    tr: "bir karar üzerine bir gece düşünüp ertesi güne bırakmak",
    category: "phrasal_verb",
    verbInflect: true,
  },
  {
    phrase: "roll up",
    tr: "kıvırmak (kol/paça), rulo yapmak; çıkagelmek",
    category: "phrasal_verb",
    verbInflect: true,
    separable: true,
  },
  {
    phrase: "call off",
    tr: "iptal etmek",
    category: "phrasal_verb",
    verbInflect: true,
    separable: true,
  },
  {
    phrase: "call out",
    tr: "yüksek sesle seslenmek; bir hatayı açıkça eleştirmek",
    category: "phrasal_verb",
    verbInflect: true,
    separable: true,
  },
  {
    phrase: "call ahead",
    tr: "önceden telefon edip haber vermek / yer ayırtmak",
    category: "phrasal_verb",
    verbInflect: true,
  },
  {
    phrase: "pass out",
    tr: "bayılmak, kendinden geçmek; (kâğıt/broşür) dağıtmak",
    category: "phrasal_verb",
    verbInflect: true,
  },
  {
    phrase: "fall apart",
    tr: "parçalanmak, dağılmak; duygusal olarak çökmek",
    category: "phrasal_verb",
    verbInflect: true,
  },
  {
    phrase: "zone out",
    tr: "dalıp gitmek, odaklanmayı kaybetmek",
    category: "phrasal_verb",
    verbInflect: true,
  },
  {
    phrase: "hear back",
    tr: "geri dönüş almak, haber almak",
    category: "phrasal_verb",
    verbInflect: true,
  },
  {
    phrase: "wrap up",
    tr: "toparlayıp bitirmek, sonlandırmak; paketlemek",
    category: "phrasal_verb",
    verbInflect: true,
    separable: true,
  },
  {
    phrase: "shut down",
    tr: "kapatmak, çalışmasını durdurmak; iflas edip kapanmak",
    category: "phrasal_verb",
    verbInflect: true,
    separable: true,
  },
  {
    phrase: "start over",
    tr: "baştan başlamak, sıfırdan denemek",
    category: "phrasal_verb",
    verbInflect: true,
  },
  {
    phrase: "build up",
    tr: "birikmek, giderek artmak; adım adım inşa etmek",
    category: "phrasal_verb",
    verbInflect: true,
    separable: true,
  },
  {
    phrase: "help out",
    tr: "yardım etmek, el atmak, destek olmak",
    category: "phrasal_verb",
    verbInflect: true,
    separable: true,
  },
  {
    phrase: "pop up",
    tr: "aniden ortaya çıkmak, ekranda belirmek",
    category: "phrasal_verb",
    verbInflect: true,
  },
  {
    phrase: "jump into",
    tr: "hemen atılmak, doğrudan dalmak (konuya/işe)",
    category: "phrasal_verb",
    verbInflect: true,
  },
  {
    phrase: "freak out",
    tr: "paniklemek, çıldırmak, aşırı tepki vermek",
    category: "phrasal_verb",
    verbInflect: true,
  },
  {
    phrase: "chill out",
    tr: "rahatlamak, kafa dağıtmak, sakinleşmek",
    category: "phrasal_verb",
    verbInflect: true,
  },
  {
    phrase: "hang out",
    tr: "vakit geçirmek, takılmak",
    category: "phrasal_verb",
    verbInflect: true,
  },
  {
    phrase: "hang on",
    tr: "bir saniye beklemek; sıkı tutunmak",
    category: "phrasal_verb",
    verbInflect: true,
  },
  {
    phrase: "hang in there",
    tr: "dayan, pes etme, sabret",
    category: "idiom",
  },
  {
    phrase: "clean up",
    tr: "temizlemek, ortalığı toplamak",
    category: "phrasal_verb",
    verbInflect: true,
    separable: true,
  },
  {
    phrase: "tidy up",
    tr: "ortalığı derleyip toplamak",
    category: "phrasal_verb",
    verbInflect: true,
    separable: true,
  },
  {
    phrase: "switch on",
    tr: "(cihazı/ışığı) açmak",
    category: "phrasal_verb",
    verbInflect: true,
    separable: true,
  },
  {
    phrase: "switch off",
    tr: "(cihazı/ışığı) kapatmak; kafayı dinlemek",
    category: "phrasal_verb",
    verbInflect: true,
    separable: true,
  },
  {
    phrase: "depend on",
    tr: "-e bağlı olmak; güvenmek, bel bağlamak",
    category: "phrasal_verb",
    verbInflect: true,
  },
  {
    phrase: "rely on",
    tr: "güvenmek, bel bağlamak, dayanmak",
    category: "phrasal_verb",
    verbInflect: true,
  },
  {
    phrase: "focus on",
    tr: "-e odaklanmak, yoğunlaşmak",
    category: "phrasal_verb",
    verbInflect: true,
  },
  {
    phrase: "wait for",
    tr: "beklemek",
    category: "phrasal_verb",
    verbInflect: true,
  },
  {
    phrase: "listen to",
    tr: "dinlemek, kulak vermek",
    category: "phrasal_verb",
    verbInflect: true,
  },
  {
    phrase: "deal with",
    tr: "başa çıkmak, ilgilenmek, ele almak",
    category: "phrasal_verb",
    verbInflect: true,
  },
  {
    phrase: "cope with",
    tr: "başa çıkmak, üstesinden gelmek",
    category: "phrasal_verb",
    verbInflect: true,
  },
  {
    phrase: "belong to",
    tr: "-e ait olmak, üyesi olmak",
    category: "phrasal_verb",
    verbInflect: true,
  },
  {
    phrase: "consist of",
    tr: "-den oluşmak, ibaret olmak",
    category: "phrasal_verb",
    verbInflect: true,
  },
  {
    phrase: "apply for",
    tr: "(işe/bursa/vizeye) başvurmak",
    category: "phrasal_verb",
    verbInflect: true,
  },
  {
    phrase: "ask for",
    tr: "istemek, rica etmek, talep etmek",
    category: "phrasal_verb",
    verbInflect: true,
  },
  {
    phrase: "pay for",
    tr: "parasını ödemek; bedelini ödemek",
    category: "phrasal_verb",
    verbInflect: true,
  },
  {
    phrase: "care about",
    tr: "önemsemek, umursamak",
    category: "phrasal_verb",
    verbInflect: true,
  },
  {
    phrase: "care for",
    tr: "bakımını üstlenmek; sevmek, istemek",
    category: "phrasal_verb",
    verbInflect: true,
  },
  {
    phrase: "think about",
    tr: "hakkında düşünmek, değerlendirmek",
    category: "phrasal_verb",
    verbInflect: true,
  },
  {
    phrase: "think of",
    tr: "aklına gelmek, düşünmek, hakkında fikri olmak",
    category: "phrasal_verb",
    verbInflect: true,
  },
  {
    phrase: "speak of",
    tr: "söz etmek, bahsetmek",
    category: "phrasal_verb",
    verbInflect: true,
  },
  {
    phrase: "fed up with",
    tr: "-den bıkmış usanmış, gına gelmiş",
    category: "idiom",
  },
  {
    phrase: "fed up",
    tr: "bıkmış, usanmış, bezmiş",
    category: "idiom",
  },

  // =========================================================================
  // 2. DİLBİLGİSİ VE MİKTAR KALIPLARI (GRAMMAR & QUANTIFIER CHUNKS)
  // =========================================================================
  {
    phrase: "a few",
    tr: "birkaç, az sayıda (sayılabilir isimlerle)",
    category: "grammar_chunk",
    note: "few tek başına 'yetersiz/çok az', 'a few' ise olumlu 'birkaç' anlamı verir.",
  },
  {
    phrase: "a little",
    tr: "biraz, azıcık (sayılamaz isimlerle)",
    category: "grammar_chunk",
    note: "little tek başına 'neredeyse hiç', 'a little' ise olumlu 'biraz' anlamı verir.",
  },
  {
    phrase: "a lot of",
    tr: "çok, bir sürü, pek çok",
    category: "grammar_chunk",
  },
  {
    phrase: "a lot",
    tr: "çok, oldukça fazla",
    category: "grammar_chunk",
  },
  {
    phrase: "lots of",
    tr: "bir sürü, pek çok",
    category: "grammar_chunk",
  },
  {
    phrase: "plenty of",
    tr: "bolca, gereğinden fazla, epey",
    category: "grammar_chunk",
  },
  {
    phrase: "a couple of",
    tr: "birkaç, iki üç tane",
    category: "grammar_chunk",
  },
  {
    phrase: "a bit of",
    tr: "biraz, bir parça",
    category: "grammar_chunk",
  },
  {
    phrase: "a bit",
    tr: "biraz, azıcık",
    category: "grammar_chunk",
  },
  {
    phrase: "a piece of",
    tr: "bir parça, bir adet (sayılamaz isimleri saymak için)",
    category: "grammar_chunk",
  },
  {
    phrase: "a number of",
    tr: "bir dizi, çok sayıda, birkaç",
    category: "grammar_chunk",
  },
  {
    phrase: "a great deal of",
    tr: "büyük miktarda, çok fazla",
    category: "grammar_chunk",
  },
  {
    phrase: "each other",
    tr: "birbirini, birbirine, birbirleriyle",
    category: "grammar_chunk",
  },
  {
    phrase: "one another",
    tr: "birbirini, birbirine (genelde ikiden fazla kişi)",
    category: "grammar_chunk",
  },
  {
    phrase: "no one",
    tr: "hiç kimse",
    category: "grammar_chunk",
  },
  {
    phrase: "used to",
    tr: "eskiden yapardı / olurdu (geçmiş alışkanlık)",
    category: "grammar_chunk",
    note: "be/get used to + isim/-ing 'alışık olmak', tek başına used to + V1 'eskiden yapardı' demektir.",
  },
  {
    phrase: "get used to",
    tr: "-e alışmak, yeni bir duruma uyum sağlamak",
    category: "phrasal_verb",
    verbInflect: true,
  },
  {
    phrase: "be used to",
    tr: "-e alışık olmak",
    category: "grammar_chunk",
  },
  {
    phrase: "have to",
    tr: "-mek zorunda olmak, gerekmek",
    category: "grammar_chunk",
    verbInflect: true,
    guardMode: "modal_have_to",
  },
  {
    phrase: "going to",
    tr: "-ecek / -acak (planlı gelecek zaman veya güçlü tahmin)",
    category: "grammar_chunk",
    guardMode: "future_going_to",
  },
  {
    phrase: "supposed to",
    tr: "-mesi bekleniyor / gerekiyor; sözde",
    category: "grammar_chunk",
  },
  {
    phrase: "be able to",
    tr: "-ebilmek, yapabilmek (yetenek/olanak)",
    category: "grammar_chunk",
  },
  {
    phrase: "able to",
    tr: "-ebilen, yapabilecek durumda olan",
    category: "grammar_chunk",
  },
  {
    phrase: "had better",
    tr: "-se iyi olur, en iyisi yapsın (güçlü tavsiye/uyarı)",
    category: "grammar_chunk",
  },
  {
    phrase: "would rather",
    tr: "tercih etmek, -meyi yeğlemek",
    category: "grammar_chunk",
  },
  {
    phrase: "ought to",
    tr: "-meli / -malı (tavsiye, ahlaki gereklilik)",
    category: "grammar_chunk",
  },
  {
    phrase: "about to",
    tr: "-mek üzere (tam yapmak üzere olmak)",
    category: "grammar_chunk",
  },
  {
    phrase: "likely to",
    tr: "-mesi muhtemel, büyük olasılıkla",
    category: "grammar_chunk",
  },
  {
    phrase: "willing to",
    tr: "-meye istekli, gönüllü",
    category: "grammar_chunk",
  },
  {
    phrase: "kind of",
    tr: "bir nevi, biraz, sanki",
    category: "grammar_chunk",
  },
  {
    phrase: "sort of",
    tr: "bir tür, biraz, sayılır",
    category: "grammar_chunk",
  },
  {
    phrase: "not yet",
    tr: "henüz değil, daha değil",
    category: "grammar_chunk",
  },
  {
    phrase: "not at all",
    tr: "hiç değil, rica ederim, ne demek",
    category: "idiom",
  },
  {
    phrase: "at all",
    tr: "hiç, zerre kadar, kesinlikle",
    category: "grammar_chunk",
  },
  {
    phrase: "no longer",
    tr: "artık ... değil",
    category: "grammar_chunk",
  },
  {
    phrase: "not only",
    tr: "sadece ... değil (genelde 'but also' ile)",
    category: "connector",
  },
  {
    phrase: "no matter",
    tr: "ne olursa olsun, fark etmez, her ne kadar",
    category: "connector",
  },

  // =========================================================================
  // 3. BAĞLAÇLAR, EDAT KALIPLARI VE ZAMAN İFADELERİ (CONNECTORS & PREPOSITIONAL PHRASES)
  // =========================================================================
  {
    phrase: "in front of",
    tr: "önünde, karşısında",
    category: "connector",
  },
  {
    phrase: "in the middle of",
    tr: "ortasında, tam sırasında",
    category: "connector",
  },
  {
    phrase: "at the end of",
    tr: "sonunda (bir dönemin/yerin)",
    category: "connector",
  },
  {
    phrase: "at the end",
    tr: "en sonda, sonunda",
    category: "connector",
  },
  {
    phrase: "at the beginning of",
    tr: "başında, başlangıcında",
    category: "connector",
  },
  {
    phrase: "in order to",
    tr: "-mek için, amacıyla",
    category: "connector",
  },
  {
    phrase: "in spite of",
    tr: "-e rağmen, karşın",
    category: "connector",
  },
  {
    phrase: "in charge of",
    tr: "-den sorumlu, yönetiminde",
    category: "collocation",
  },
  {
    phrase: "in touch with",
    tr: "ile iletişim hâlinde, bağlantıda",
    category: "collocation",
  },
  {
    phrase: "in touch",
    tr: "iletişimde, irtibatta",
    category: "collocation",
  },
  {
    phrase: "just in case",
    tr: "her ihtimale karşı, ne olur ne olmaz diye",
    category: "connector",
  },
  {
    phrase: "in case",
    tr: "olur da ... diye, ihtimaline karşı",
    category: "connector",
  },
  {
    phrase: "in fact",
    tr: "aslında, doğrusu, gerçekte",
    category: "connector",
  },
  {
    phrase: "in general",
    tr: "genel olarak, genellikle",
    category: "connector",
  },
  {
    phrase: "in particular",
    tr: "özellikle, bilhassa",
    category: "connector",
  },
  {
    phrase: "in addition",
    tr: "buna ek olarak, ayrıca",
    category: "connector",
  },
  {
    phrase: "in person",
    tr: "yüz yüze, bizzat, şahsen",
    category: "collocation",
  },
  {
    phrase: "in advance",
    tr: "önceden, peşin olarak",
    category: "collocation",
  },
  {
    phrase: "in detail",
    tr: "ayrıntılı olarak, detaylıca",
    category: "collocation",
  },
  {
    phrase: "in short",
    tr: "kısacası, özetle",
    category: "connector",
  },
  {
    phrase: "in the end",
    tr: "sonunda, nihayetinde",
    category: "connector",
  },
  {
    phrase: "in the long run",
    tr: "uzun vadede, sonunda",
    category: "idiom",
  },
  {
    phrase: "in the meantime",
    tr: "bu arada, o esnada",
    category: "connector",
  },
  {
    phrase: "in common",
    tr: "ortak, ortak yön olarak",
    category: "collocation",
  },
  {
    phrase: "in time",
    tr: "zamanında (geç kalmadan yetişerek); zamanla",
    category: "collocation",
  },
  {
    phrase: "on time",
    tr: "tam vaktinde, dakik olarak",
    category: "collocation",
  },
  {
    phrase: "on purpose",
    tr: "bilerek, kasten, mahsus",
    category: "collocation",
  },
  {
    phrase: "on average",
    tr: "ortalama olarak",
    category: "collocation",
  },
  {
    phrase: "on board",
    tr: "gemide/uçakta; bir plan/ekibe dâhil olmuş",
    category: "idiom",
  },
  {
    phrase: "on fire",
    tr: "yanıyor, alevler içinde; (mecazi) müthiş formda",
    category: "idiom",
  },
  {
    phrase: "on foot",
    tr: "yürüyerek, yaya olarak",
    category: "collocation",
  },
  {
    phrase: "on hold",
    tr: "beklemede, askıya alınmış",
    category: "collocation",
  },
  {
    phrase: "on sale",
    tr: "indirimde; satışta",
    category: "collocation",
  },
  {
    phrase: "on schedule",
    tr: "plana/takvime uygun, tam zamanında",
    category: "collocation",
  },
  {
    phrase: "on the other hand",
    tr: "öte yandan, diğer taraftan",
    category: "connector",
  },
  {
    phrase: "on the whole",
    tr: "genel olarak, bütününe bakıldığında",
    category: "connector",
  },
  {
    phrase: "on top of",
    tr: "üstünde; bunun yanı sıra, üstüne üstlük",
    category: "connector",
  },
  {
    phrase: "at least",
    tr: "en azından, hiç değilse",
    category: "connector",
  },
  {
    phrase: "at most",
    tr: "en fazla, olsa olsa",
    category: "connector",
  },
  {
    phrase: "at first",
    tr: "başta, ilk başta, başlangıçta",
    category: "connector",
  },
  {
    phrase: "at last",
    tr: "sonunda, nihayet",
    category: "connector",
  },
  {
    phrase: "at once",
    tr: "derhâl, hemen; aynı anda",
    category: "connector",
  },
  {
    phrase: "at the moment",
    tr: "şu anda, bu sırada",
    category: "connector",
  },
  {
    phrase: "at the same time",
    tr: "aynı zamanda, aynı anda",
    category: "connector",
  },
  {
    phrase: "right now",
    tr: "şu an, hemen şimdi",
    category: "connector",
  },
  {
    phrase: "right away",
    tr: "hemen, derhâl, vakit kaybetmeden",
    category: "connector",
  },
  {
    phrase: "right after",
    tr: "hemen ardından, tam sonrasında",
    category: "connector",
  },
  {
    phrase: "so far",
    tr: "şimdiye kadar, şu ana dek",
    category: "connector",
  },
  {
    phrase: "as well as",
    tr: "yanı sıra, hem ... hem de",
    category: "connector",
  },
  {
    phrase: "as well",
    tr: "de/da, ayrıca",
    category: "connector",
  },
  {
    phrase: "as soon as",
    tr: "-er -mez, olur olmaz",
    category: "connector",
  },
  {
    phrase: "as long as",
    tr: "-dığı sürece, yeter ki; ... kadar uzun",
    category: "connector",
  },
  {
    phrase: "as far as",
    tr: "-dığı kadarıyla; ... kadar uzağa",
    category: "connector",
  },
  {
    phrase: "as if",
    tr: "sanki, -mış gibi",
    category: "connector",
  },
  {
    phrase: "as though",
    tr: "sanki, -mış gibi",
    category: "connector",
  },
  {
    phrase: "even though",
    tr: "-mesine rağmen, gerçi",
    category: "connector",
  },
  {
    phrase: "even if",
    tr: "-se bile, olsa bile",
    category: "connector",
  },
  {
    phrase: "instead of",
    tr: "yerine",
    category: "connector",
  },
  {
    phrase: "because of",
    tr: "yüzünden, nedeniyle, -den dolayı",
    category: "connector",
  },
  {
    phrase: "according to",
    tr: "-e göre",
    category: "connector",
  },
  {
    phrase: "due to",
    tr: "nedeniyle, -den dolayı",
    category: "connector",
  },
  {
    phrase: "thanks to",
    tr: "sayesinde",
    category: "connector",
  },
  {
    phrase: "apart from",
    tr: "-den başka, hariç, yanı sıra",
    category: "connector",
  },
  {
    phrase: "aside from",
    tr: "-den başka, bir yana",
    category: "connector",
  },
  {
    phrase: "except for",
    tr: "hariç, dışında",
    category: "connector",
  },
  {
    phrase: "rather than",
    tr: "-mektense, yerine",
    category: "connector",
  },
  {
    phrase: "other than",
    tr: "-den başka, hariç",
    category: "connector",
  },
  {
    phrase: "such as",
    tr: "gibi, örneğin",
    category: "connector",
  },
  {
    phrase: "so that",
    tr: "-sın diye, böylece",
    category: "connector",
  },
  {
    phrase: "of course",
    tr: "elbette, tabii ki",
    category: "idiom",
  },
  {
    phrase: "after all",
    tr: "sonuçta, ne de olsa, her şeye rağmen",
    category: "connector",
  },
  {
    phrase: "above all",
    tr: "her şeyden önce, en önemlisi",
    category: "connector",
  },
  {
    phrase: "first of all",
    tr: "ilk olarak, her şeyden önce",
    category: "connector",
  },
  {
    phrase: "or else",
    tr: "yoksa, aksi takdirde",
    category: "connector",
  },
  {
    phrase: "what if",
    tr: "ya ... olursa?, peki ya?",
    category: "idiom",
  },
  {
    phrase: "how come",
    tr: "nasıl oluyor da?, neden? (günlük konuşma)",
    category: "idiom",
  },
  {
    phrase: "no wonder",
    tr: "şaşmamalı, demek o yüzden",
    category: "idiom",
  },
  {
    phrase: "by the way",
    tr: "bu arada, aklıma gelmişken",
    category: "idiom",
  },
  {
    phrase: "by chance",
    tr: "tesadüfen, şans eseri",
    category: "collocation",
  },
  {
    phrase: "by accident",
    tr: "kazara, yanlışlıkla",
    category: "collocation",
  },
  {
    phrase: "by mistake",
    tr: "yanlışlıkla, hata ile",
    category: "collocation",
  },
  {
    phrase: "by heart",
    tr: "ezbere",
    category: "idiom",
  },
  {
    phrase: "by hand",
    tr: "elle, el emeğiyle",
    category: "collocation",
  },
  {
    phrase: "by far",
    tr: "açık ara, tartışmasız en",
    category: "idiom",
  },
  {
    phrase: "for example",
    tr: "örneğin, mesela",
    category: "connector",
  },
  {
    phrase: "for instance",
    tr: "örneğin, mesela",
    category: "connector",
  },
  {
    phrase: "for sure",
    tr: "kesinlikle, elbette",
    category: "idiom",
  },
  {
    phrase: "for free",
    tr: "ücretsiz, bedava",
    category: "collocation",
  },
  {
    phrase: "for good",
    tr: "temelli, kalıcı olarak, bir daha dönmemek üzere",
    category: "idiom",
  },
  {
    phrase: "for now",
    tr: "şimdilik",
    category: "connector",
  },
  {
    phrase: "for a while",
    tr: "bir süreliğine, bir müddet",
    category: "connector",
  },
  {
    phrase: "for ages",
    tr: "uzun zamandır, yıllardır",
    category: "idiom",
  },
  {
    phrase: "for the first time",
    tr: "ilk kez, ilk defa",
    category: "collocation",
  },

  // =========================================================================
  // 4. DEYİMLER, SABİT İFADELER VE DOĞAL EŞDİZİMLER
  // =========================================================================
  {
    phrase: "out of the blue",
    tr: "durup dururken, hiç beklenmedik bir anda",
    category: "idiom",
  },
  {
    phrase: "out of nowhere",
    tr: "hiç yoktan, bir anda, nereden çıktığı belirsiz",
    category: "idiom",
  },
  {
    phrase: "out of order",
    tr: "bozuk, çalışmıyor, kullanım dışı",
    category: "idiom",
  },
  {
    phrase: "out of breath",
    tr: "nefes nefese, soluk soluğa",
    category: "idiom",
  },
  {
    phrase: "out of date",
    tr: "modası geçmiş, tarihi geçmiş, güncel değil",
    category: "idiom",
  },
  {
    phrase: "out of luck",
    tr: "şanssız, kısmeti yok",
    category: "idiom",
  },
  {
    phrase: "out of place",
    tr: "yersiz, ortama uymayan, tuhaf",
    category: "idiom",
  },
  {
    phrase: "out of reach",
    tr: "ulaşılamaz, erişilemeyecek yerde",
    category: "idiom",
  },
  {
    phrase: "out of stock",
    tr: "stokta yok, tükenmiş",
    category: "collocation",
  },
  {
    phrase: "out of touch",
    tr: "kopuk, gelişmelerden/birinden habersiz",
    category: "idiom",
  },
  {
    phrase: "out of work",
    tr: "işsiz",
    category: "collocation",
  },
  {
    phrase: "out of the question",
    tr: "söz konusu bile değil, imkânsız",
    category: "idiom",
  },
  {
    phrase: "under pressure",
    tr: "baskı altında, stres altında",
    category: "collocation",
  },
  {
    phrase: "under control",
    tr: "kontrol altında",
    category: "collocation",
  },
  {
    phrase: "up to date",
    tr: "güncel, son duruma uygun",
    category: "idiom",
  },
  {
    phrase: "from scratch",
    tr: "sıfırdan, en baştan, ham malzemeden",
    category: "idiom",
  },
  {
    phrase: "all of a sudden",
    tr: "birdenbire, ansızın",
    category: "idiom",
  },
  {
    phrase: "all the way",
    tr: "sonuna kadar, yol boyunca, ta ... kadar",
    category: "idiom",
  },
  {
    phrase: "all day",
    tr: "bütün gün, gün boyu",
    category: "collocation",
  },
  {
    phrase: "all night",
    tr: "bütün gece, sabaha kadar",
    category: "collocation",
  },
  {
    phrase: "all over",
    tr: "her yerde, her tarafında; tamamen bitmiş",
    category: "idiom",
  },
  {
    phrase: "all right",
    tr: "tamam, iyi, yolunda",
    category: "idiom",
  },
  {
    phrase: "once in a while",
    tr: "ara sıra, arada bir",
    category: "idiom",
  },
  {
    phrase: "every now and then",
    tr: "ara sıra, zaman zaman",
    category: "idiom",
  },
  {
    phrase: "sooner or later",
    tr: "er ya da geç",
    category: "idiom",
  },
  {
    phrase: "more or less",
    tr: "aşağı yukarı, az çok",
    category: "idiom",
  },
  {
    phrase: "step by step",
    tr: "adım adım",
    category: "idiom",
  },
  {
    phrase: "side by side",
    tr: "yan yana, omuz omuza",
    category: "idiom",
  },
  {
    phrase: "face to face",
    tr: "yüz yüze",
    category: "idiom",
  },
  {
    phrase: "back and forth",
    tr: "ileri geri, bir oraya bir buraya",
    category: "idiom",
  },
  {
    phrase: "upside down",
    tr: "ters, baş aşağı, altüst",
    category: "idiom",
  },
  {
    phrase: "inside out",
    tr: "ters yüz (giysi); (mecazi) avucunun içi gibi",
    category: "idiom",
  },
  {
    phrase: "over and over",
    tr: "defalarca, tekrar tekrar",
    category: "idiom",
  },
  {
    phrase: "again and again",
    tr: "defalarca, tekrar tekrar",
    category: "idiom",
  },
  {
    phrase: "make sure",
    tr: "emin olmak, mutlaka kontrol etmek",
    category: "collocation",
    verbInflect: true,
  },
  {
    phrase: "make sense",
    tr: "mantıklı gelmek, anlamlı olmak",
    category: "collocation",
    verbInflect: true,
  },
  {
    phrase: "make fun of",
    tr: "dalga geçmek, alay etmek",
    category: "idiom",
    verbInflect: true,
  },
  {
    phrase: "take care of",
    tr: "ilgilenmek, bakmak; halletmek",
    category: "collocation",
    verbInflect: true,
  },
  {
    phrase: "take place",
    tr: "gerçekleşmek, meydana gelmek",
    category: "collocation",
    verbInflect: true,
  },
  {
    phrase: "take part in",
    tr: "katılmak, yer almak",
    category: "collocation",
    verbInflect: true,
  },
  {
    phrase: "take advantage of",
    tr: "faydalanmak, değerlendirmek; istismar etmek",
    category: "collocation",
    verbInflect: true,
  },
  {
    phrase: "take a break",
    tr: "mola vermek, ara vermek",
    category: "collocation",
    verbInflect: true,
  },
  {
    phrase: "take a look",
    tr: "bir göz atmak, bakmak",
    category: "collocation",
    verbInflect: true,
  },
  {
    phrase: "take a deep breath",
    tr: "derin bir nefes almak",
    category: "collocation",
    verbInflect: true,
  },
  {
    phrase: "deep breath",
    tr: "derin nefes",
    category: "collocation",
  },
  {
    phrase: "quick shower",
    tr: "hızlı bir duş",
    category: "collocation",
  },
  {
    phrase: "keep in touch",
    tr: "iletişimi sürdürmek, haberleşmek",
    category: "collocation",
    verbInflect: true,
  },
  {
    phrase: "keep an eye on",
    tr: "göz kulak olmak, takip etmek",
    category: "idiom",
    verbInflect: true,
  },
  {
    phrase: "keep track of",
    tr: "takibini yapmak, kaydını tutmak",
    category: "collocation",
    verbInflect: true,
  },
  {
    phrase: "lose track of",
    tr: "takibini kaybetmek, (zamanı/sayıyı) şaşırmak",
    category: "collocation",
    verbInflect: true,
  },
  {
    phrase: "keep in mind",
    tr: "aklında tutmak, unutmamak",
    category: "idiom",
    verbInflect: true,
  },
  {
    phrase: "pay attention to",
    tr: "dikkat etmek, özen göstermek",
    category: "collocation",
    verbInflect: true,
  },
  {
    phrase: "get the hang of",
    tr: "püf noktasını kavramak, elini alıştırmak",
    category: "idiom",
    verbInflect: true,
  },
  {
    phrase: "cut corners",
    tr: "işten/kaliteden çalmak, kolaycılığa kaçmak",
    category: "idiom",
    verbInflect: true,
  },
  {
    phrase: "piece of cake",
    tr: "çocuk oyuncağı, çok kolay iş",
    category: "idiom",
  },
  {
    phrase: "break the ice",
    tr: "buzları eritmek, ortamdaki gerginliği yumuşatmak",
    category: "idiom",
    verbInflect: true,
  },
  {
    phrase: "under the weather",
    tr: "halsiz, biraz rahatsız hissetmek",
    category: "idiom",
  },
  {
    phrase: "on the same page",
    tr: "aynı fikirde, ortak anlayışta olmak",
    category: "idiom",
  },
  {
    phrase: "in the same boat",
    tr: "aynı gemide, aynı zor durumda olmak",
    category: "idiom",
  },
  {
    phrase: "the bottom line",
    tr: "işin özü, en kritik nokta; net sonuç",
    category: "idiom",
  },
  {
    phrase: "silver lining",
    tr: "her şerdeki hayır, olumlu yan",
    category: "idiom",
  },
  {
    phrase: "rule of thumb",
    tr: "pratik kural, genel geçer deneyim kuralı",
    category: "idiom",
  },
  {
    phrase: "word of mouth",
    tr: "kulaktan kulağa yayılma / tavsiye",
    category: "idiom",
  },

  // =========================================================================
  // 5. BİLEŞİK KAVRAMLAR VE SIK İSİM TAMLAMALARI (COMPOUNDS)
  // =========================================================================
  {
    phrase: "rush hour",
    tr: "trafiğin en yoğun olduğu saatler (iş giriş-çıkış)",
    category: "compound",
    nounPlural: true,
  },
  {
    phrase: "jet lag",
    tr: "saat farkından kaynaklanan uyku ve yorgunluk bozukluğu",
    category: "compound",
  },
  {
    phrase: "small talk",
    tr: "havadan sudan sohbet",
    category: "compound",
  },
  {
    phrase: "eye contact",
    tr: "göz teması",
    category: "compound",
  },
  {
    phrase: "body language",
    tr: "beden dili",
    category: "compound",
  },
  {
    phrase: "comfort zone",
    tr: "konfor alanı",
    category: "compound",
    nounPlural: true,
  },
  {
    phrase: "role model",
    tr: "rol model, örnek alınan kişi",
    category: "compound",
    nounPlural: true,
  },
  {
    phrase: "first impression",
    tr: "ilk izlenim",
    category: "compound",
    nounPlural: true,
  },
  {
    phrase: "last minute",
    tr: "son dakika",
    category: "compound",
  },
  {
    phrase: "short notice",
    tr: "kısa süre önceden haber verme, ani bildirim",
    category: "compound",
  },
  {
    phrase: "free time",
    tr: "boş zaman",
    category: "compound",
  },
  {
    phrase: "spare time",
    tr: "boş vakit, arta kalan zaman",
    category: "compound",
  },
  {
    phrase: "real time",
    tr: "gerçek zamanlı, anlık",
    category: "compound",
  },
  {
    phrase: "part time",
    tr: "yarı zamanlı",
    category: "compound",
  },
  {
    phrase: "full time",
    tr: "tam zamanlı",
    category: "compound",
  },
  {
    phrase: "common sense",
    tr: "sağduyu, aklıselim",
    category: "compound",
  },
  {
    phrase: "dead end",
    tr: "çıkmaz sokak; çıkmaz durum",
    category: "compound",
    nounPlural: true,
  },
  {
    phrase: "side effect",
    tr: "yan etki",
    category: "compound",
    nounPlural: true,
  },
  {
    phrase: "red flag",
    tr: "uyarı işareti, tehlike sinyali",
    category: "compound",
    nounPlural: true,
  },
  {
    phrase: "green light",
    tr: "yeşil ışık, onay, izin",
    category: "compound",
  },
  {
    phrase: "turning point",
    tr: "dönüm noktası",
    category: "compound",
    nounPlural: true,
  },
  {
    phrase: "breaking point",
    tr: "kırılma noktası, dayanma sınırı",
    category: "compound",
  },
  {
    phrase: "common ground",
    tr: "ortak zemin, uzlaşma noktası",
    category: "compound",
  },
  {
    phrase: "track record",
    tr: "geçmiş performans, sicil, başarı geçmişi",
    category: "compound",
  },
  {
    phrase: "blind spot",
    tr: "kör nokta, fark edilmeyen zayıf alan",
    category: "compound",
    nounPlural: true,
  },
  {
    phrase: "second thoughts",
    tr: "tereddüt, sonradan gelen pişmanlık/şüphe",
    category: "idiom",
  },
  {
    phrase: "cold feet",
    tr: "son anda cesaretini kaybetme, gözü korkma",
    category: "idiom",
  },
  // =========================================================================
  // 6. AŞAMA 1 (PV + GK + ED) 4.370 CÜMLE TARAMASINDAN EK BULGULAR
  // =========================================================================
  {
    phrase: "work up",
    tr: "gerilmek, aşırı heyecanlanmak; (iştah/cesaret) toplamak",
    participleTr: "gergin, sinirlenmiş, aşırı heyecanlı (work up)",
    category: "phrasal_verb",
    verbInflect: true,
    separable: true,
  },
  {
    phrase: "stop by",
    tr: "uğramak, kısa bir ziyaret yapmak",
    category: "phrasal_verb",
    verbInflect: true,
  },
  {
    phrase: "drop in",
    tr: "habersizce veya kısaca uğramak",
    category: "phrasal_verb",
    verbInflect: true,
    guardMode: "intransitive_particle",
  },
  {
    phrase: "stay in",
    tr: "evde kalmak, dışarı çıkmamak",
    category: "phrasal_verb",
    verbInflect: true,
    guardMode: "intransitive_particle",
  },
  {
    phrase: "stay on",
    tr: "kalmaya veya çalışmaya devam etmek",
    category: "phrasal_verb",
    verbInflect: true,
  },
  {
    phrase: "walk in",
    tr: "içeri girmek, yürüyerek girmek",
    category: "phrasal_verb",
    verbInflect: true,
    guardMode: "intransitive_particle",
  },
  {
    phrase: "walk by",
    tr: "yanından yürüyüp geçmek",
    category: "phrasal_verb",
    verbInflect: true,
  },
  {
    phrase: "roll in",
    tr: "akın etmek, yavaşça gelmek (sis, dalga, para vb.)",
    category: "phrasal_verb",
    verbInflect: true,
  },
  {
    phrase: "halfway through",
    tr: "yarı yolda, tam ortasında (bir sürecin/işin)",
    category: "connector",
  },
  {
    phrase: "halfway up",
    tr: "yukarıya doğru yarı yolda",
    category: "connector",
  },
  {
    phrase: "once in a blue moon",
    tr: "kırk yılda bir, çok nadir",
    category: "idiom",
  },
  {
    phrase: "no big deal",
    tr: "önemli değil, büyütülecek bir şey yok",
    category: "idiom",
  },
  {
    phrase: "thank goodness",
    tr: "çok şükür, neyse ki",
    category: "idiom",
  },
  {
    phrase: "never mind",
    tr: "boş ver, önemli değil, unut gitsin",
    category: "idiom",
  },
  {
    phrase: "on the spot",
    tr: "hemen oracıkta, anında; zor durumda bırakmak",
    category: "idiom",
  },
  {
    phrase: "in a row",
    tr: "arka arkaya, üst üste, peş peşe",
    category: "idiom",
  },
  {
    phrase: "in the first place",
    tr: "en başta, her şeyden önce",
    category: "connector",
  },
  {
    phrase: "in writing",
    tr: "yazılı olarak",
    category: "collocation",
  },
  {
    phrase: "in half",
    tr: "yarıya, ortadan ikiye",
    category: "collocation",
  },
  {
    phrase: "in a hurry",
    tr: "aceleyle, acelesi olmak",
    category: "collocation",
  },
  {
    phrase: "in trouble",
    tr: "başı dertte, zor durumda",
    category: "collocation",
  },
  {
    phrase: "in public",
    tr: "halk içinde, toplum önünde",
    category: "collocation",
  },
  {
    phrase: "in private",
    tr: "özel olarak, baş başa",
    category: "collocation",
  },
  {
    phrase: "in silence",
    tr: "sessizce, çıt çıkarmadan",
    category: "collocation",
  },
  {
    phrase: "in turn",
    tr: "sırayla; buna karşılık olarak",
    category: "connector",
  },
  {
    phrase: "in vain",
    tr: "boşuna, nafile",
    category: "idiom",
  },
  {
    phrase: "on edge",
    tr: "gergin, diken üstünde, tedirgin",
    category: "idiom",
  },
  {
    phrase: "on track",
    tr: "yolunda, plana uygun ilerleyen",
    category: "idiom",
  },
  {
    phrase: "on duty",
    tr: "görev başında, nöbette",
    category: "collocation",
  },
  {
    phrase: "off duty",
    tr: "görev dışı, izinli",
    category: "collocation",
  },
  {
    phrase: "on silent",
    tr: "sessiz modda (telefon)",
    category: "collocation",
  },
  {
    phrase: "on the left",
    tr: "solda, sol tarafta",
    category: "collocation",
  },
  {
    phrase: "on the right",
    tr: "sağda, sağ tarafta",
    category: "collocation",
  },
  {
    phrase: "at ease",
    tr: "rahat, huzurlu, çekinmeden",
    category: "idiom",
  },
  {
    phrase: "at risk",
    tr: "risk altında, tehlikede",
    category: "collocation",
  },
  {
    phrase: "at stake",
    tr: "tehlikede, ucunda (kaybedilebilecek bir şey) olmak",
    category: "idiom",
  },
  {
    phrase: "at random",
    tr: "rastgele, gelişigüzel",
    category: "collocation",
  },
  {
    phrase: "at the start",
    tr: "başlangıçta, en başta",
    category: "connector",
  },
  {
    phrase: "for a second",
    tr: "bir saniyeliğine, bir anlığına",
    category: "collocation",
  },
  {
    phrase: "for a moment",
    tr: "bir anlığına, kısa bir süre",
    category: "collocation",
  },
  {
    phrase: "for a minute",
    tr: "bir dakikalığına, kısa bir süre",
    category: "collocation",
  },
  {
    phrase: "in the morning",
    tr: "sabahleyin, sabahları",
    category: "collocation",
  },
  {
    phrase: "in the afternoon",
    tr: "öğleden sonra",
    category: "collocation",
  },
  {
    phrase: "in the evening",
    tr: "akşamleyin, akşamları",
    category: "collocation",
  },
  {
    phrase: "at night",
    tr: "geceleyin, geceleri",
    category: "collocation",
  },
  {
    phrase: "at midnight",
    tr: "gece yarısı",
    category: "collocation",
  },
  {
    phrase: "at dawn",
    tr: "şafak vakti, gün doğarken",
    category: "collocation",
  },
  {
    phrase: "on my own",
    tr: "kendi başıma, tek başıma",
    category: "idiom",
  },
  {
    phrase: "on your own",
    tr: "kendi başına, tek başına",
    category: "idiom",
  },
  {
    phrase: "on his own",
    tr: "kendi başına, tek başına (erkek)",
    category: "idiom",
  },
  {
    phrase: "on her own",
    tr: "kendi başına, tek başına (kadın)",
    category: "idiom",
  },
  {
    phrase: "on our own",
    tr: "kendi başımıza, tek başımıza",
    category: "idiom",
  },
  {
    phrase: "on their own",
    tr: "kendi başlarına, tek başlarına",
    category: "idiom",
  },
  {
    phrase: "by myself",
    tr: "tek başıma, kendi başıma",
    category: "idiom",
  },
  {
    phrase: "by yourself",
    tr: "tek başına, kendi başına",
    category: "idiom",
  },
  {
    phrase: "by himself",
    tr: "tek başına, kendi başına (erkek)",
    category: "idiom",
  },
  {
    phrase: "by herself",
    tr: "tek başına, kendi başına (kadın)",
    category: "idiom",
  },
  {
    phrase: "by ourselves",
    tr: "tek başımıza, kendi başımıza",
    category: "idiom",
  },
  {
    phrase: "by themselves",
    tr: "tek başlarına, kendi başlarına",
    category: "idiom",
  },
  {
    phrase: "off the market",
    tr: "satıştan çekilmiş, piyasadan kalkmış",
    category: "idiom",
  },
  {
    phrase: "on the market",
    tr: "piyasada, satışta",
    category: "collocation",
  },
  {
    phrase: "back to square one",
    tr: "en başa dönmek, sıfırdan başlamak",
    category: "idiom",
  },
];
