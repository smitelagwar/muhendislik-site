import type { LexiconBundle, LexiconItem, LexiconTrack } from "./types";
import { EXTRA_SENSES, SUPPLEMENTAL_GLOSSARY } from "./supplemental-glossary";

export interface WordSense {
  /** Sözlükte bulunan kök/başlık kelime (örn. "try", "trying", "see") */
  lemma: string;
  /** Türkçe anlamı */
  tr: string;
  /** Sözcük türü (fiil, sıfat, isim, zamir, bağlaç vb.) */
  pos?: string;
  /** Sözlükteki seviye/deste etiketi (A1–C2) */
  track?: LexiconTrack;
  /** Dokunulan biçim kökten farklıysa true */
  isInflected: boolean;
  /** Kısa çekim etiketi (örn. "-ing çekimi", "geçmiş zaman", "çoğul") */
  inflectionLabel?: string;
}

export interface PhraseContextHint {
  phrase: string;
  tr: string;
  track: LexiconTrack;
}

export interface WordLookupContext {
  /** Kelimenin geçtiği tam İngilizce cümle */
  sentence?: string;
  /** Kelimenin cümle içindeki 0 tabanlı sözcük sırası */
  wordIndex?: number;
  /** Kelime kartın hedef ifadesi vurgusu içinde mi */
  isHighlighted?: boolean;
  /** Bulunulan kart kaydı */
  contextItem?: LexiconItem;
}

export interface WordComponentBreakdown {
  /** Cümlede görünen ham biçim (örn. "burned", "out") */
  surface: string;
  /** Sözlükteki kök/başlık biçim (örn. "burn", "out") */
  lemma: string;
  /** Kök kelimenin Türkçe anlamı */
  tr: string;
  /** Sözcük türü (fiil, edat / zarf vb.) */
  pos?: string;
  /** Seviye etiketi (A1–C2) */
  track?: LexiconTrack;
  /** Çekimli biçimse true (burned -> burn) */
  isInflected: boolean;
  /** Çekim açıklaması (örn. "geçmiş zaman", "-ing çekimi", "çoğul") */
  inflectionLabel?: string;
  /** Çekim veya kalıp içindeki edat sezgisi notu */
  roleNote?: string;
}

export interface WordLookupResult {
  /** Cümlede dokunulan ham kelime veya çok kelimeli ifade */
  surface: string;
  /** En olası (bağlama göre seçilmiş) kök/başlık kelime veya kanonik kalıp */
  lemma: string;
  /** En olası Türkçe anlam */
  tr: string;
  /** En olası sözcük türü */
  pos?: string;
  /** En olası seviye etiketi */
  track?: LexiconTrack;
  /** Dokunulan biçim kökten farklıysa true */
  isInflected: boolean;
  /** Kısa çekim açıklaması (örn. "-ing çekimi", "geçmiş zaman") */
  inflectionLabel?: string;
  /** Aynı kelimenin diğer önemli anlamları (en fazla 2 adet) */
  alternatives: WordSense[];
  /** Kelime karttaki hedef kalıbın parçasıysa kalıp bağlam notu */
  phraseContext?: PhraseContextHint;
  /** Çok kelimeli kalıp / deyim / phrasal verb seçildiyse true */
  isPhrase?: boolean;
  /** Kalıp kategori etiketi (örn. "deyimsel fiil", "deyim / kalıp", "doğal eşdizim") */
  phraseCategoryLabel?: string;
  /** Kalıp veya biçim için ek öğrenme notu */
  phraseNote?: string;
  /** Seslendirilecek metin (ayrılabilir phrasal verb'lerde "take apart" gibi) */
  speakText?: string;
  /** Çok kelimeli kalıp seçildiyse her kelimenin ayrı ayrı Türkçe kırılımı */
  components?: WordComponentBreakdown[];
  /** Gerçek bir karşılık bulundu mu */
  found: boolean;
}

export interface SentenceToken {
  text: string;
  isWord: boolean;
  isHighlighted: boolean;
}

/**
 * Temel işlev sözcükleri, zamirler, edatlar, bağlaçlar ve kısaltmalar.
 */
const BUILTIN_GLOSSARY: Record<string, { tr: string; pos?: string }> = {
  // Zamirler ve iyelik
  i: { tr: "ben", pos: "zamir" },
  me: { tr: "beni, bana", pos: "zamir" },
  my: { tr: "benim", pos: "iyelik" },
  mine: { tr: "benimki; maden ocağı", pos: "zamir / isim" },
  myself: { tr: "kendim, kendimi", pos: "zamir" },
  you: { tr: "sen, siz; seni, sana", pos: "zamir" },
  your: { tr: "senin, sizin", pos: "iyelik" },
  yours: { tr: "seninki, sizinki", pos: "zamir" },
  yourself: { tr: "kendin, kendini", pos: "zamir" },
  yourselves: { tr: "kendiniz, kendinizi", pos: "zamir" },
  he: { tr: "o (erkek)", pos: "zamir" },
  him: { tr: "onu, ona (erkek)", pos: "zamir" },
  his: { tr: "onun (erkek)", pos: "iyelik" },
  himself: { tr: "kendisi, kendini (erkek)", pos: "zamir" },
  she: { tr: "o (kadın)", pos: "zamir" },
  her: { tr: "onu, ona, onun (kadın)", pos: "zamir" },
  hers: { tr: "onunki (kadın)", pos: "zamir" },
  herself: { tr: "kendisi, kendini (kadın)", pos: "zamir" },
  it: { tr: "o (cansız/hayvan/durum)", pos: "zamir" },
  its: { tr: "onun (cansız/hayvan)", pos: "iyelik" },
  itself: { tr: "kendisi, kendini", pos: "zamir" },
  we: { tr: "biz", pos: "zamir" },
  us: { tr: "bizi, bize", pos: "zamir" },
  our: { tr: "bizim", pos: "iyelik" },
  ours: { tr: "bizimki", pos: "zamir" },
  ourselves: { tr: "kendimiz, kendimizi", pos: "zamir" },
  they: { tr: "onlar", pos: "zamir" },
  them: { tr: "onları, onlara", pos: "zamir" },
  their: { tr: "onların", pos: "iyelik" },
  theirs: { tr: "onlarınki", pos: "zamir" },
  themselves: { tr: "kendileri, kendilerini", pos: "zamir" },
  this: { tr: "bu", pos: "işaret" },
  that: { tr: "şu, o; ki", pos: "işaret / bağlaç" },
  these: { tr: "bunlar", pos: "işaret" },
  those: { tr: "şunlar, onlar", pos: "işaret" },
  who: { tr: "kim; ki o", pos: "soru / bağlaç" },
  whom: { tr: "kimi, kime", pos: "zamir" },
  whose: { tr: "kimin, ki onun", pos: "soru / bağlaç" },
  which: { tr: "hangi, hangisi; ki o", pos: "soru / bağlaç" },
  what: { tr: "ne, neyi", pos: "soru" },
  where: { tr: "nerede, nereye", pos: "soru / zarf" },
  when: { tr: "ne zaman; -dığında", pos: "soru / bağlaç" },
  why: { tr: "neden, niçin", pos: "soru" },
  how: { tr: "nasıl, ne kadar", pos: "soru" },
  someone: { tr: "birisi, biri", pos: "zamir" },
  somebody: { tr: "birisi", pos: "zamir" },
  something: { tr: "bir şey", pos: "zamir" },
  anyone: { tr: "herhangi biri, kimse", pos: "zamir" },
  anybody: { tr: "herhangi biri, kimse", pos: "zamir" },
  anything: { tr: "herhangi bir şey, hiçbir şey", pos: "zamir" },
  everyone: { tr: "herkes", pos: "zamir" },
  everybody: { tr: "herkes", pos: "zamir" },
  everything: { tr: "her şey", pos: "zamir" },
  noone: { tr: "hiç kimse", pos: "zamir" },
  nobody: { tr: "hiç kimse", pos: "zamir" },
  nothing: { tr: "hiçbir şey", pos: "zamir" },

  // Tanımlıklar, yardımcı fiiller ve kipler
  a: { tr: "bir (belirsiz tanımlık)", pos: "tanımlık" },
  an: { tr: "bir (ünlü önünde tanımlık)", pos: "tanımlık" },
  the: { tr: "belirli tanımlık (o, belirli olan)", pos: "tanımlık" },
  am: { tr: "olmak (ben -im)", pos: "yardımcı fiil" },
  is: { tr: "olmak (-dir, vardır)", pos: "yardımcı fiil" },
  are: { tr: "olmak (-siniz, -ler)", pos: "yardımcı fiil" },
  was: { tr: "idi, oldu (geçmiş)", pos: "yardımcı fiil" },
  were: { tr: "idiler, oldular (geçmiş)", pos: "yardımcı fiil" },
  be: { tr: "olmak", pos: "fiil" },
  been: { tr: "olmuş (be'nin 3. hâli)", pos: "fiil" },
  being: { tr: "olma, varlık, olmakta", pos: "fiil / isim" },
  have: { tr: "sahip olmak; -miş olmak (yardımcı)", pos: "fiil" },
  has: { tr: "sahip (3. tekil); -miş (yardımcı)", pos: "fiil" },
  had: { tr: "sahipti; -mişti (geçmiş)", pos: "fiil" },
  do: { tr: "yapmak; (soru/olumsuz yardımcı fiili)", pos: "fiil" },
  does: { tr: "yapar; (3. tekil yardımcı fiili)", pos: "fiil" },
  did: { tr: "yaptı; (geçmiş yardımcı fiili)", pos: "fiil" },
  will: { tr: "-ecek / -acak (gelecek zaman)", pos: "kip" },
  would: { tr: "-erdi / -ardı, isterdi (koşul/kibar)", pos: "kip" },
  shall: { tr: "-elim mi, -ecek (öneri/gelecek)", pos: "kip" },
  should: { tr: "-meli / -malı (tavsiye, gereklilik)", pos: "kip" },
  can: { tr: "-ebilmek (yetenek, izin)", pos: "kip" },
  could: { tr: "-ebilirdi, -ebilir miydi (kibar/geçmiş)", pos: "kip" },
  may: { tr: "-ebilir (olasılık, izin)", pos: "kip" },
  might: { tr: "-ebilir (düşük olasılık)", pos: "kip" },
  must: { tr: "-meli / -malı (zorunluluk, güçlü tahmin)", pos: "kip" },
  ought: { tr: "-meli (ought to: gerek)", pos: "kip" },

  // Kısaltmalar (contractions)
  "'s": { tr: "is / has kısaltması veya iyelik eki (-in)", pos: "kısaltma" },
  "'m": { tr: "am kısaltması (ben ...-im)", pos: "kısaltma" },
  "'re": { tr: "are kısaltması (...-siniz / -ler)", pos: "kısaltma" },
  "'ve": { tr: "have kısaltması", pos: "kısaltma" },
  "'ll": { tr: "will kısaltması (-ecek)", pos: "kısaltma" },
  "'d": { tr: "would / had kısaltması", pos: "kısaltma" },
  "i'm": { tr: "ben ...-im (I am)", pos: "kısaltma" },
  "you're": { tr: "sen ...-sin / siz ...-siniz (you are)", pos: "kısaltma" },
  "he's": { tr: "o ... (he is / he has)", pos: "kısaltma" },
  "she's": { tr: "o ... (she is / she has)", pos: "kısaltma" },
  "it's": { tr: "o ... (it is / it has)", pos: "kısaltma" },
  "we're": { tr: "biz ...-iz (we are)", pos: "kısaltma" },
  "they're": { tr: "onlar ... (they are)", pos: "kısaltma" },
  "i've": { tr: "ben ...-dim / sahibim (I have)", pos: "kısaltma" },
  "you've": { tr: "sen ...-din / sahipsin (you have)", pos: "kısaltma" },
  "we've": { tr: "biz ...-dik / sahibiz (we have)", pos: "kısaltma" },
  "they've": { tr: "onlar ...-diler (they have)", pos: "kısaltma" },
  "i'll": { tr: "ben ...-eceğim (I will)", pos: "kısaltma" },
  "you'll": { tr: "sen ...-eceksin (you will)", pos: "kısaltma" },
  "he'll": { tr: "o ...-ecek (he will)", pos: "kısaltma" },
  "she'll": { tr: "o ...-ecek (she will)", pos: "kısaltma" },
  "it'll": { tr: "o ...-ecek (it will)", pos: "kısaltma" },
  "we'll": { tr: "biz ...-eceğiz (we will)", pos: "kısaltma" },
  "they'll": { tr: "onlar ...-ecekler (they will)", pos: "kısaltma" },
  "i'd": { tr: "ben ...-erdim / -miştim (I would / I had)", pos: "kısaltma" },
  "you'd": { tr: "sen ...-erdin / -miştin (you would / had)", pos: "kısaltma" },
  "he'd": { tr: "o ...-erdi / -mişti (he would / had)", pos: "kısaltma" },
  "she'd": { tr: "o ...-erdi / -mişti (she would / had)", pos: "kısaltma" },
  "we'd": { tr: "biz ...-erdik / -miştik (we would / had)", pos: "kısaltma" },
  "they'd": { tr: "onlar ...-erdi / -mişti (they would / had)", pos: "kısaltma" },
  "don't": { tr: "yapma / -mez (do not)", pos: "kısaltma" },
  "doesn't": { tr: "yapmaz / -mez (does not)", pos: "kısaltma" },
  "didn't": { tr: "yapmadı / -medi (did not)", pos: "kısaltma" },
  "won't": { tr: "-meyecek (will not)", pos: "kısaltma" },
  "wouldn't": { tr: "-mezdi (would not)", pos: "kısaltma" },
  "can't": { tr: "-emez, yapamaz (cannot)", pos: "kısaltma" },
  cannot: { tr: "-emez, yapamaz", pos: "kip" },
  "couldn't": { tr: "-emedi, yapamadı (could not)", pos: "kısaltma" },
  "shouldn't": { tr: "-memeli (should not)", pos: "kısaltma" },
  "mustn't": { tr: "-memeli, yasak (must not)", pos: "kısaltma" },
  "isn't": { tr: "değil (is not)", pos: "kısaltma" },
  "aren't": { tr: "değil, değiller (are not)", pos: "kısaltma" },
  "wasn't": { tr: "değildi (was not)", pos: "kısaltma" },
  "weren't": { tr: "değildi, değillerdi (were not)", pos: "kısaltma" },
  "haven't": { tr: "-medi, sahip değil (have not)", pos: "kısaltma" },
  "hasn't": { tr: "-medi, sahip değil (has not)", pos: "kısaltma" },
  "hadn't": { tr: "-memişti (had not)", pos: "kısaltma" },
  "let's": { tr: "hadi ...-elim (let us)", pos: "kısaltma" },
  "that's": { tr: "bu / şu ... (that is)", pos: "kısaltma" },
  "there's": { tr: "var (there is)", pos: "kısaltma" },
  "here's": { tr: "işte burada (here is)", pos: "kısaltma" },
  "what's": { tr: "ne, nedir (what is)", pos: "kısaltma" },
  "who's": { tr: "kim, kimdir (who is / who has)", pos: "kısaltma" },
  "where's": { tr: "nerede (where is)", pos: "kısaltma" },
  "how's": { tr: "nasıl (how is)", pos: "kısaltma" },
  "ain't": { tr: "değil (günlük konuşma)", pos: "kısaltma" },
  gonna: { tr: "-ecek (going to)", pos: "konuşma" },
  wanna: { tr: "istemek (want to)", pos: "konuşma" },
  gotta: { tr: "zorunda olmak (have got to)", pos: "konuşma" },
  kinda: { tr: "biraz, bir nevi (kind of)", pos: "konuşma" },
  sorta: { tr: "bir nevi, sayılır (sort of)", pos: "konuşma" },
  outta: { tr: "-den dışarı (out of)", pos: "konuşma" },
  lemme: { tr: "izin ver (let me)", pos: "konuşma" },
  gimme: { tr: "ver bana (give me)", pos: "konuşma" },
  dunno: { tr: "bilmiyorum (don't know)", pos: "konuşma" },
  "y'all": { tr: "sizler, hepiniz (you all)", pos: "konuşma" },
  "o'clock": { tr: "saat (tam saatlerde)", pos: "zarf" },

  // Edatlar, bağlaçlar ve sık zarflar
  in: { tr: "içinde, -de/-da", pos: "edat" },
  on: { tr: "üzerinde, -de/-da; açık", pos: "edat" },
  at: { tr: "-de/-da (konum, saat, nokta)", pos: "edat" },
  to: { tr: "-e/-a, -mek için", pos: "edat" },
  for: { tr: "için, boyunca, -dır", pos: "edat" },
  of: { tr: "-in/-ın, -den", pos: "edat" },
  with: { tr: "ile, birlikte, -lı", pos: "edat" },
  by: { tr: "tarafından, yanında, -e kadar, ile", pos: "edat" },
  from: { tr: "-den/-dan, itibaren", pos: "edat" },
  up: { tr: "yukarı, yukarıya, tamamen", pos: "edat / zarf" },
  down: { tr: "aşağı, aşağıya", pos: "edat / zarf" },
  out: { tr: "dışarı, dışarıda, bitmiş", pos: "edat / zarf" },
  off: { tr: "kapalı, uzağa, üzerinden", pos: "edat / zarf" },
  over: { tr: "üzerinde, boyunca, bitmiş, fazla", pos: "edat" },
  under: { tr: "altında", pos: "edat" },
  into: { tr: "içine, -e doğru", pos: "edat" },
  onto: { tr: "üzerine", pos: "edat" },
  about: { tr: "hakkında, yaklaşık", pos: "edat" },
  after: { tr: "sonra, ardından", pos: "edat / bağlaç" },
  before: { tr: "önce, önünde", pos: "edat / bağlaç" },
  between: { tr: "arasında (iki şey)", pos: "edat" },
  among: { tr: "arasında (ikiden fazla)", pos: "edat" },
  through: { tr: "içinden, boyunca, aracılığıyla", pos: "edat" },
  during: { tr: "sırasında, boyunca", pos: "edat" },
  without: { tr: "-sız/-siz, olmadan", pos: "edat" },
  within: { tr: "içinde, zarfında", pos: "edat" },
  against: { tr: "karşı, aleyhine, yaslanarak", pos: "edat" },
  along: { tr: "boyunca, birlikte", pos: "edat" },
  around: { tr: "etrafında, civarında, yaklaşık", pos: "edat" },
  behind: { tr: "arkasında, gerisinde", pos: "edat" },
  beyond: { tr: "ötesinde", pos: "edat" },
  near: { tr: "yakın, yanında", pos: "edat / sıfat" },
  until: { tr: "-e kadar", pos: "bağlaç / edat" },
  till: { tr: "-e kadar", pos: "bağlaç / edat" },
  since: { tr: "-den beri; çünkü", pos: "edat / bağlaç" },
  and: { tr: "ve", pos: "bağlaç" },
  or: { tr: "veya, ya da", pos: "bağlaç" },
  but: { tr: "ama, fakat; hariç", pos: "bağlaç" },
  so: { tr: "bu yüzden, o hâlde; çok", pos: "bağlaç / zarf" },
  nor: { tr: "ne de", pos: "bağlaç" },
  yet: { tr: "henüz; yine de, ama", pos: "zarf / bağlaç" },
  if: { tr: "eğer, -se/-sa", pos: "bağlaç" },
  unless: { tr: "-medikçe, olmazsa", pos: "bağlaç" },
  because: { tr: "çünkü, -dığı için", pos: "bağlaç" },
  although: { tr: "-e rağmen, gerçi", pos: "bağlaç" },
  though: { tr: "-e rağmen, gerçi, yine de", pos: "bağlaç" },
  while: { tr: "-iken, bu sırada; oysa", pos: "bağlaç" },
  whether: { tr: "olup olmadığı, -ip -mediği", pos: "bağlaç" },
  than: { tr: "-den/-dan (karşılaştırma)", pos: "bağlaç" },
  as: { tr: "gibi, olarak, -iken, çünkü", pos: "bağlaç / edat" },
  not: { tr: "değil, hayır (olumsuzluk)", pos: "zarf" },
  no: { tr: "hayır, hiç", pos: "belirteç" },
  yes: { tr: "evet", pos: "ünlem" },
  too: { tr: "de/da; aşırı, gereğinden fazla", pos: "zarf" },
  very: { tr: "çok, pek", pos: "zarf" },
  just: { tr: "sadece, az önce, tam", pos: "zarf" },
  only: { tr: "sadece, yalnızca, tek", pos: "zarf / sıfat" },
  also: { tr: "ayrıca, de/da", pos: "zarf" },
  even: { tr: "bile, hatta; eşit", pos: "zarf" },
  still: { tr: "hâlâ, yine de; sakin, hareketsiz", pos: "zarf / sıfat" },
  already: { tr: "çoktan, zaten", pos: "zarf" },
  ever: { tr: "hiç, herhangi bir zaman", pos: "zarf" },
  never: { tr: "asla, hiçbir zaman", pos: "zarf" },
  always: { tr: "her zaman, daima", pos: "zarf" },
  often: { tr: "sık sık", pos: "zarf" },
  sometimes: { tr: "bazen, ara sıra", pos: "zarf" },
  here: { tr: "burada, buraya", pos: "zarf" },
  there: { tr: "orada, oraya", pos: "zarf" },
  now: { tr: "şimdi, şu an", pos: "zarf" },
  then: { tr: "sonra, o zaman", pos: "zarf" },
  all: { tr: "hepsi, bütün, tüm", pos: "belirteç" },
  some: { tr: "bazı, biraz, birkaç", pos: "belirteç" },
  any: { tr: "herhangi bir, hiç", pos: "belirteç" },
  each: { tr: "her bir", pos: "belirteç" },
  every: { tr: "her", pos: "belirteç" },
  both: { tr: "her ikisi, ikisi de", pos: "belirteç" },
  few: { tr: "az, birkaç", pos: "belirteç" },
  many: { tr: "çok, birçok (sayılabilir)", pos: "belirteç" },
  much: { tr: "çok, fazla (sayılamaz)", pos: "belirteç" },
  more: { tr: "daha fazla, daha", pos: "belirteç" },
  most: { tr: "en çok, çoğu", pos: "belirteç" },
  other: { tr: "diğer, başka", pos: "sıfat" },
  another: { tr: "bir başka, diğer bir", pos: "belirteç" },
  such: { tr: "böyle, öylesine, bu tür", pos: "belirteç" },
  own: { tr: "kendi; sahip olmak", pos: "sıfat / fiil" },
  same: { tr: "aynı", pos: "sıfat" },
  one: { tr: "bir; kişi, biri", pos: "sayı / zamir" },
  ones: { tr: "olanlar, biriler, taneler (one'ın çoğulu)", pos: "zamir" },
  two: { tr: "iki", pos: "sayı" },
  three: { tr: "üç", pos: "sayı" },
  four: { tr: "dört", pos: "sayı" },
  five: { tr: "beş", pos: "sayı" },
  six: { tr: "altı", pos: "sayı" },
  seven: { tr: "yedi", pos: "sayı" },
  eight: { tr: "sekiz", pos: "sayı" },
  nine: { tr: "dokuz", pos: "sayı" },
  ten: { tr: "on", pos: "sayı" },
  first: { tr: "ilk, birinci", pos: "sıfat / zarf" },
  second: { tr: "ikinci; saniye", pos: "sıfat / isim" },
  third: { tr: "üçüncü", pos: "sıfat" },
  last: { tr: "son, geçen; sürmek", pos: "sıfat / fiil" },
  next: { tr: "sonraki, gelecek, yanındaki", pos: "sıfat" },
  ago: { tr: "önce (zaman)", pos: "zarf" },
  back: { tr: "geri, arka, sırt", pos: "zarf / isim" },
  away: { tr: "uzakta, uzağa", pos: "zarf" },
  else: { tr: "başka, yoksa", pos: "zarf" },
  ok: { tr: "tamam, iyi", pos: "ünlem" },
  okay: { tr: "tamam, iyi", pos: "ünlem" },
  hey: { tr: "hey, merhaba", pos: "ünlem" },
  hi: { tr: "merhaba, selam", pos: "ünlem" },
  please: { tr: "lütfen; memnun etmek", pos: "ünlem / fiil" },
  thanks: { tr: "teşekkürler", pos: "ünlem" },
  sorry: { tr: "üzgün, özür dilerim", pos: "sıfat" },
  maybe: { tr: "belki", pos: "zarf" },
  perhaps: { tr: "belki, muhtemelen", pos: "zarf" },
  actually: { tr: "aslında, gerçekten", pos: "zarf" },
  really: { tr: "gerçekten, çok", pos: "zarf" },
  finally: { tr: "sonunda, nihayet", pos: "zarf" },
  again: { tr: "tekrar, yeniden", pos: "zarf" },
  today: { tr: "bugün", pos: "zarf / isim" },
  tonight: { tr: "bu gece, bu akşam", pos: "zarf / isim" },
  tomorrow: { tr: "yarın", pos: "zarf / isim" },
  yesterday: { tr: "dün", pos: "zarf / isim" },
  monday: { tr: "pazartesi", pos: "isim" },
  tuesday: { tr: "salı", pos: "isim" },
  wednesday: { tr: "çarşamba", pos: "isim" },
  thursday: { tr: "perşembe", pos: "isim" },
  friday: { tr: "cuma", pos: "isim" },
  saturday: { tr: "cumartesi", pos: "isim" },
  sunday: { tr: "pazar", pos: "isim" },
};

/**
 * Düzensiz fiiller (past + past participle -> base verb).
 */
const IRREGULAR_VERBS: Record<string, { lemma: string; label: string }> = {
  arose: { lemma: "arise", label: "geçmiş zaman" },
  arisen: { lemma: "arise", label: "3. hâl" },
  awoke: { lemma: "awake", label: "geçmiş zaman" },
  awoken: { lemma: "awake", label: "3. hâl" },
  bore: { lemma: "bear", label: "geçmiş zaman" },
  borne: { lemma: "bear", label: "3. hâl" },
  born: { lemma: "bear", label: "3. hâl" },
  beaten: { lemma: "beat", label: "3. hâl" },
  became: { lemma: "become", label: "geçmiş zaman" },
  began: { lemma: "begin", label: "geçmiş zaman" },
  begun: { lemma: "begin", label: "3. hâl" },
  bent: { lemma: "bend", label: "geçmiş zaman" },
  bit: { lemma: "bite", label: "geçmiş zaman" },
  bitten: { lemma: "bite", label: "3. hâl" },
  bled: { lemma: "bleed", label: "geçmiş zaman" },
  blew: { lemma: "blow", label: "geçmiş zaman" },
  blown: { lemma: "blow", label: "3. hâl" },
  broke: { lemma: "break", label: "geçmiş zaman" },
  broken: { lemma: "break", label: "3. hâl" },
  bred: { lemma: "breed", label: "geçmiş zaman" },
  brought: { lemma: "bring", label: "geçmiş zaman" },
  built: { lemma: "build", label: "geçmiş zaman" },
  burnt: { lemma: "burn", label: "geçmiş zaman" },
  bought: { lemma: "buy", label: "geçmiş zaman" },
  caught: { lemma: "catch", label: "geçmiş zaman" },
  chose: { lemma: "choose", label: "geçmiş zaman" },
  chosen: { lemma: "choose", label: "3. hâl" },
  clung: { lemma: "cling", label: "geçmiş zaman" },
  came: { lemma: "come", label: "geçmiş zaman" },
  crept: { lemma: "creep", label: "geçmiş zaman" },
  dealt: { lemma: "deal", label: "geçmiş zaman" },
  dug: { lemma: "dig", label: "geçmiş zaman" },
  done: { lemma: "do", label: "3. hâl" },
  drew: { lemma: "draw", label: "geçmiş zaman" },
  drawn: { lemma: "draw", label: "3. hâl" },
  dreamt: { lemma: "dream", label: "geçmiş zaman" },
  drank: { lemma: "drink", label: "geçmiş zaman" },
  drunk: { lemma: "drink", label: "3. hâl" },
  drunken: { lemma: "drink", label: "3. hâl" },
  drove: { lemma: "drive", label: "geçmiş zaman" },
  driven: { lemma: "drive", label: "3. hâl" },
  dwelt: { lemma: "dwell", label: "geçmiş zaman" },
  ate: { lemma: "eat", label: "geçmiş zaman" },
  eaten: { lemma: "eat", label: "3. hâl" },
  fell: { lemma: "fall", label: "geçmiş zaman" },
  fallen: { lemma: "fall", label: "3. hâl" },
  fed: { lemma: "feed", label: "geçmiş zaman" },
  felt: { lemma: "feel", label: "geçmiş zaman" },
  fought: { lemma: "fight", label: "geçmiş zaman" },
  found: { lemma: "find", label: "geçmiş zaman" },
  fled: { lemma: "flee", label: "geçmiş zaman" },
  flung: { lemma: "fling", label: "geçmiş zaman" },
  flew: { lemma: "fly", label: "geçmiş zaman" },
  flown: { lemma: "fly", label: "3. hâl" },
  forbade: { lemma: "forbid", label: "geçmiş zaman" },
  forbidden: { lemma: "forbid", label: "3. hâl" },
  forgot: { lemma: "forget", label: "geçmiş zaman" },
  forgotten: { lemma: "forget", label: "3. hâl" },
  forgave: { lemma: "forgive", label: "geçmiş zaman" },
  forgiven: { lemma: "forgive", label: "3. hâl" },
  foresaw: { lemma: "foresee", label: "geçmiş zaman" },
  foreseen: { lemma: "foresee", label: "3. hâl" },
  froze: { lemma: "freeze", label: "geçmiş zaman" },
  frozen: { lemma: "freeze", label: "3. hâl" },
  got: { lemma: "get", label: "geçmiş zaman" },
  gotten: { lemma: "get", label: "3. hâl" },
  gave: { lemma: "give", label: "geçmiş zaman" },
  given: { lemma: "give", label: "3. hâl" },
  went: { lemma: "go", label: "geçmiş zaman" },
  gone: { lemma: "go", label: "3. hâl" },
  grew: { lemma: "grow", label: "geçmiş zaman" },
  grown: { lemma: "grow", label: "3. hâl" },
  hung: { lemma: "hang", label: "geçmiş zaman" },
  heard: { lemma: "hear", label: "geçmiş zaman" },
  hid: { lemma: "hide", label: "geçmiş zaman" },
  hidden: { lemma: "hide", label: "3. hâl" },
  held: { lemma: "hold", label: "geçmiş zaman" },
  kept: { lemma: "keep", label: "geçmiş zaman" },
  knelt: { lemma: "kneel", label: "geçmiş zaman" },
  knew: { lemma: "know", label: "geçmiş zaman" },
  known: { lemma: "know", label: "3. hâl" },
  laid: { lemma: "lay", label: "geçmiş zaman" },
  led: { lemma: "lead", label: "geçmiş zaman" },
  leant: { lemma: "lean", label: "geçmiş zaman" },
  leapt: { lemma: "leap", label: "geçmiş zaman" },
  learnt: { lemma: "learn", label: "geçmiş zaman" },
  left: { lemma: "leave", label: "geçmiş zaman" },
  lent: { lemma: "lend", label: "geçmiş zaman" },
  lit: { lemma: "light", label: "geçmiş zaman" },
  lost: { lemma: "lose", label: "geçmiş zaman" },
  made: { lemma: "make", label: "geçmiş zaman" },
  meant: { lemma: "mean", label: "geçmiş zaman" },
  met: { lemma: "meet", label: "geçmiş zaman" },
  misled: { lemma: "mislead", label: "geçmiş zaman" },
  mistook: { lemma: "mistake", label: "geçmiş zaman" },
  mistaken: { lemma: "mistake", label: "3. hâl" },
  misunderstood: { lemma: "misunderstand", label: "geçmiş zaman" },
  mown: { lemma: "mow", label: "3. hâl" },
  outgrew: { lemma: "outgrow", label: "geçmiş zaman" },
  outgrown: { lemma: "outgrow", label: "3. hâl" },
  overcame: { lemma: "overcome", label: "geçmiş zaman" },
  overheard: { lemma: "overhear", label: "geçmiş zaman" },
  overlaid: { lemma: "overlay", label: "geçmiş zaman" },
  oversaw: { lemma: "oversee", label: "geçmiş zaman" },
  overseen: { lemma: "oversee", label: "3. hâl" },
  overtook: { lemma: "overtake", label: "geçmiş zaman" },
  overtaken: { lemma: "overtake", label: "3. hâl" },
  overthrew: { lemma: "overthrow", label: "geçmiş zaman" },
  overthrown: { lemma: "overthrow", label: "3. hâl" },
  paid: { lemma: "pay", label: "geçmiş zaman" },
  proven: { lemma: "prove", label: "3. hâl" },
  ran: { lemma: "run", label: "geçmiş zaman" },
  rang: { lemma: "ring", label: "geçmiş zaman" },
  rung: { lemma: "ring", label: "3. hâl" },
  rebuilt: { lemma: "rebuild", label: "geçmiş zaman" },
  repaid: { lemma: "repay", label: "geçmiş zaman" },
  rewrote: { lemma: "rewrite", label: "geçmiş zaman" },
  rewritten: { lemma: "rewrite", label: "3. hâl" },
  rode: { lemma: "ride", label: "geçmiş zaman" },
  ridden: { lemma: "ride", label: "3. hâl" },
  rose: { lemma: "rise", label: "geçmiş zaman" },
  risen: { lemma: "rise", label: "3. hâl" },
  said: { lemma: "say", label: "geçmiş zaman" },
  saw: { lemma: "see", label: "geçmiş zaman" },
  seen: { lemma: "see", label: "3. hâl" },
  sought: { lemma: "seek", label: "geçmiş zaman" },
  sold: { lemma: "sell", label: "geçmiş zaman" },
  sent: { lemma: "send", label: "geçmiş zaman" },
  sewn: { lemma: "sew", label: "3. hâl" },
  shook: { lemma: "shake", label: "geçmiş zaman" },
  shaken: { lemma: "shake", label: "3. hâl" },
  shone: { lemma: "shine", label: "geçmiş zaman" },
  shot: { lemma: "shoot", label: "geçmiş zaman" },
  shown: { lemma: "show", label: "3. hâl" },
  shrank: { lemma: "shrink", label: "geçmiş zaman" },
  shrunk: { lemma: "shrink", label: "3. hâl" },
  shrunken: { lemma: "shrink", label: "3. hâl" },
  sang: { lemma: "sing", label: "geçmiş zaman" },
  sung: { lemma: "sing", label: "3. hâl" },
  sank: { lemma: "sink", label: "geçmiş zaman" },
  sunk: { lemma: "sink", label: "3. hâl" },
  sunken: { lemma: "sink", label: "3. hâl" },
  sat: { lemma: "sit", label: "geçmiş zaman" },
  slain: { lemma: "slay", label: "3. hâl" },
  slept: { lemma: "sleep", label: "geçmiş zaman" },
  slid: { lemma: "slide", label: "geçmiş zaman" },
  slung: { lemma: "sling", label: "geçmiş zaman" },
  smelt: { lemma: "smell", label: "geçmiş zaman" },
  sown: { lemma: "sow", label: "3. hâl" },
  spoke: { lemma: "speak", label: "geçmiş zaman" },
  spoken: { lemma: "speak", label: "3. hâl" },
  sped: { lemma: "speed", label: "geçmiş zaman" },
  spelt: { lemma: "spell", label: "geçmiş zaman" },
  spent: { lemma: "spend", label: "geçmiş zaman" },
  spilt: { lemma: "spill", label: "geçmiş zaman" },
  spun: { lemma: "spin", label: "geçmiş zaman" },
  spoilt: { lemma: "spoil", label: "geçmiş zaman" },
  sprang: { lemma: "spring", label: "geçmiş zaman" },
  sprung: { lemma: "spring", label: "3. hâl" },
  stood: { lemma: "stand", label: "geçmiş zaman" },
  stole: { lemma: "steal", label: "geçmiş zaman" },
  stolen: { lemma: "steal", label: "3. hâl" },
  stuck: { lemma: "stick", label: "geçmiş zaman" },
  stung: { lemma: "sting", label: "geçmiş zaman" },
  stank: { lemma: "stink", label: "geçmiş zaman" },
  stunk: { lemma: "stink", label: "3. hâl" },
  strode: { lemma: "stride", label: "geçmiş zaman" },
  struck: { lemma: "strike", label: "geçmiş zaman" },
  strung: { lemma: "string", label: "geçmiş zaman" },
  strove: { lemma: "strive", label: "geçmiş zaman" },
  striven: { lemma: "strive", label: "3. hâl" },
  swore: { lemma: "swear", label: "geçmiş zaman" },
  sworn: { lemma: "swear", label: "3. hâl" },
  swept: { lemma: "sweep", label: "geçmiş zaman" },
  swollen: { lemma: "swell", label: "3. hâl" },
  swam: { lemma: "swim", label: "geçmiş zaman" },
  swum: { lemma: "swim", label: "3. hâl" },
  swung: { lemma: "swing", label: "geçmiş zaman" },
  took: { lemma: "take", label: "geçmiş zaman" },
  taken: { lemma: "take", label: "3. hâl" },
  taught: { lemma: "teach", label: "geçmiş zaman" },
  tore: { lemma: "tear", label: "geçmiş zaman" },
  torn: { lemma: "tear", label: "3. hâl" },
  told: { lemma: "tell", label: "geçmiş zaman" },
  thought: { lemma: "think", label: "geçmiş zaman" },
  threw: { lemma: "throw", label: "geçmiş zaman" },
  thrown: { lemma: "throw", label: "3. hâl" },
  trod: { lemma: "tread", label: "geçmiş zaman" },
  trodden: { lemma: "tread", label: "3. hâl" },
  underwent: { lemma: "undergo", label: "geçmiş zaman" },
  undergone: { lemma: "undergo", label: "3. hâl" },
  understood: { lemma: "understand", label: "geçmiş zaman" },
  undertook: { lemma: "undertake", label: "geçmiş zaman" },
  undertaken: { lemma: "undertake", label: "3. hâl" },
  undid: { lemma: "undo", label: "geçmiş zaman" },
  undone: { lemma: "undo", label: "3. hâl" },
  upheld: { lemma: "uphold", label: "geçmiş zaman" },
  woke: { lemma: "wake", label: "geçmiş zaman" },
  woken: { lemma: "wake", label: "3. hâl" },
  wore: { lemma: "wear", label: "geçmiş zaman" },
  worn: { lemma: "wear", label: "3. hâl" },
  wove: { lemma: "weave", label: "geçmiş zaman" },
  woven: { lemma: "weave", label: "3. hâl" },
  interwoven: { lemma: "interweave", label: "3. hâl" },
  wept: { lemma: "weep", label: "geçmiş zaman" },
  won: { lemma: "win", label: "geçmiş zaman" },
  wound: { lemma: "wind", label: "geçmiş zaman" },
  withdrew: { lemma: "withdraw", label: "geçmiş zaman" },
  withdrawn: { lemma: "withdraw", label: "3. hâl" },
  withheld: { lemma: "withhold", label: "geçmiş zaman" },
  withstood: { lemma: "withstand", label: "geçmiş zaman" },
  wrung: { lemma: "wring", label: "geçmiş zaman" },
  wrote: { lemma: "write", label: "geçmiş zaman" },
  written: { lemma: "write", label: "3. hâl" },
};

const IRREGULAR_NOUNS: Record<string, string> = {
  men: "man",
  women: "woman",
  children: "child",
  people: "person",
  feet: "foot",
  teeth: "tooth",
  geese: "goose",
  mice: "mouse",
  lives: "life",
  knives: "knife",
  wives: "wife",
  leaves: "leaf",
  halves: "half",
  shelves: "shelf",
  wolves: "wolf",
  thieves: "thief",
  loaves: "loaf",
  scarves: "scarf",
  calves: "calf",
  sheaves: "sheaf",
  phenomena: "phenomenon",
  criteria: "criterion",
  curricula: "curriculum",
  analyses: "analysis",
  crises: "crisis",
  theses: "thesis",
  syntheses: "synthesis",
  equilibria: "equilibrium",
  vortices: "vortex",
  indices: "index",
  appendices: "appendix",
  midwives: "midwife",
};

const IRREGULAR_ADJS: Record<string, { lemma: string; label: string }> = {
  better: { lemma: "good", label: "karşılaştırma" },
  best: { lemma: "good", label: "en üstünlük" },
  worse: { lemma: "bad", label: "karşılaştırma" },
  worst: { lemma: "bad", label: "en üstünlük" },
  farther: { lemma: "far", label: "karşılaştırma" },
  farthest: { lemma: "far", label: "en üstünlük" },
  further: { lemma: "far", label: "karşılaştırma" },
  furthest: { lemma: "far", label: "en üstünlük" },
  less: { lemma: "little", label: "karşılaştırma" },
  least: { lemma: "little", label: "en üstünlük" },
  elder: { lemma: "old", label: "karşılaştırma" },
  eldest: { lemma: "old", label: "en üstünlük" },
};

const TRACK_PRIORITY: Record<LexiconTrack, number> = {
  A1: 1,
  A2: 2,
  B1: 3,
  B2: 4,
  C1: 5,
  C2: 6,
  PV: 7,
  GK: 8,
  ED: 9,
};

const TRACK_BASE_SCORE: Record<LexiconTrack, number> = {
  A1: 52,
  A2: 44,
  B1: 32,
  B2: 20,
  C1: 10,
  C2: 5,
  PV: 12,
  GK: 12,
  ED: 12,
};

type PosBucket = "verb" | "noun" | "adj" | "adv" | "other";

function foldAccents(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/ı/g, "i")
    .replace(/İ/g, "i")
    .toLowerCase();
}

function classifyPos(pos?: string): PosBucket[] {
  if (!pos) return ["other"];
  const lower = pos.toLowerCase();
  const buckets: PosBucket[] = [];
  if (lower.includes("fiil")) buckets.push("verb");
  if (lower.includes("isim")) buckets.push("noun");
  if (lower.includes("sıfat") || lower.includes("sifat")) buckets.push("adj");
  if (lower.includes("zarf")) buckets.push("adv");
  return buckets.length > 0 ? buckets : ["other"];
}

function hasVerbPos(pos?: string): boolean {
  return Boolean(pos && pos.toLowerCase().includes("fiil"));
}

function hasNounPos(pos?: string): boolean {
  return Boolean(pos && pos.toLowerCase().includes("isim"));
}

function hasAdjPos(pos?: string): boolean {
  return Boolean(
    pos && (pos.toLowerCase().includes("sıfat") || pos.toLowerCase().includes("sifat"))
  );
}

/**
 * Tekil ünlü + tekil ünsüz (w, x, y hariç) ile biten kısa/CVC kökleri tanır.
 * İngilizcede bu kökler -ing/-ed alırken son harfi çiftler (hop -> hopping, star -> starred).
 * Çiftlemeden -ing/-ed almışsa (hoping, stared, cared, using, coping, hating, noting)
 * gerçek kök `stem + "e"` biçimindedir (hope, stare, care, use, cope, hate, note).
 */
function prefersSilentEStem(stem: string): boolean {
  if (stem.length < 2) return false;
  if (/^us$/i.test(stem)) return true; // using/used -> use, NEVER us
  const last = stem[stem.length - 1];
  const prev = stem[stem.length - 2];
  const beforePrev = stem.length >= 3 ? stem[stem.length - 3] : "";
  const isVowel = (ch: string) => "aeiou".includes(ch);
  const isConsonantNotWXY = (ch: string) =>
    /[a-z]/.test(ch) && !isVowel(ch) && ch !== "w" && ch !== "x" && ch !== "y";

  return (
    isConsonantNotWXY(last) &&
    isVowel(prev) &&
    !isVowel(beforePrev)
  );
}

const lookupIndexCache = new WeakMap<
  LexiconBundle,
  Map<string, LexiconItem[]>
>();

function buildLookupIndex(bundle: LexiconBundle): Map<string, LexiconItem[]> {
  const cached = lookupIndexCache.get(bundle);
  if (cached) return cached;

  const map = new Map<string, LexiconItem[]>();
  const add = (key: string, item: LexiconItem) => {
    if (!key || key.includes(" ")) return;
    let list = map.get(key);
    if (!list) {
      list = [];
      map.set(key, list);
    }
    if (!list.includes(item)) {
      list.push(item);
    }
  };

  for (let i = 0; i < bundle.items.length; i += 1) {
    const item = bundle.items[i];
    const cleanHead = item.w.replace(/\s*\([^)]*\)/g, "").trim();
    const variants = cleanHead.includes("/")
      ? cleanHead.split("/").map((v) => v.trim())
      : [cleanHead];

    for (const v of variants) {
      const lower = v.toLowerCase();
      const folded = foldAccents(v);
      add(lower, item);
      if (folded !== lower) {
        add(folded, item);
      }
    }
  }

  for (const list of map.values()) {
    if (list.length > 1) {
      list.sort((a, b) => TRACK_PRIORITY[a.t] - TRACK_PRIORITY[b.t]);
    }
  }

  lookupIndexCache.set(bundle, map);
  return map;
}

// --- Bağlamsal Sözcük Türü (POS) Çıkarımı ---

const BE_AUX = new Set([
  "am",
  "is",
  "are",
  "was",
  "were",
  "be",
  "been",
  "i'm",
  "you're",
  "he's",
  "she's",
  "it's",
  "we're",
  "they're",
  "isn't",
  "aren't",
  "wasn't",
  "weren't",
  "'m",
  "'re",
  "'s",
]);

const HAVE_AUX = new Set([
  "have",
  "has",
  "had",
  "i've",
  "you've",
  "we've",
  "they've",
  "i'd",
  "you'd",
  "he'd",
  "she'd",
  "we'd",
  "they'd",
  "haven't",
  "hasn't",
  "hadn't",
  "'ve",
  "'d",
]);

const MODAL_OR_DO_AUX = new Set([
  "will",
  "would",
  "can",
  "could",
  "should",
  "must",
  "may",
  "might",
  "shall",
  "do",
  "does",
  "did",
  "don't",
  "doesn't",
  "didn't",
  "won't",
  "wouldn't",
  "can't",
  "cannot",
  "couldn't",
  "shouldn't",
  "mustn't",
  "i'll",
  "you'll",
  "he'll",
  "she'll",
  "it'll",
  "we'll",
  "they'll",
]);

const SUBJECT_PRONOUNS = new Set([
  "i",
  "you",
  "he",
  "she",
  "it",
  "we",
  "they",
  "who",
  "everyone",
  "everybody",
  "someone",
  "somebody",
  "anyone",
  "anybody",
  "nobody",
  "nothing",
  "everything",
]);

const MID_ADVERBS = new Set([
  "still",
  "just",
  "already",
  "always",
  "never",
  "not",
  "also",
  "really",
  "actually",
  "currently",
  "slowly",
  "quickly",
  "quietly",
  "carefully",
  "actively",
  "constantly",
  "gradually",
  "seriously",
  "desperately",
  "secretly",
  "barely",
  "hardly",
  "probably",
  "definitely",
  "almost",
  "mostly",
  "only",
  "even",
  "now",
  "often",
  "usually",
  "sometimes",
  "finally",
  "suddenly",
  "easily",
  "simply",
  "merely",
  "clearly",
  "briefly",
  "calmly",
  "silently",
]);

const DEGREE_ADVERBS = new Set([
  "very",
  "so",
  "too",
  "quite",
  "rather",
  "pretty",
  "extremely",
  "incredibly",
  "truly",
  "deeply",
  "terribly",
  "remarkably",
  "particularly",
  "unusually",
  "fairly",
  "more",
  "most",
  "less",
  "lesser",
  "slightly",
  "somewhat",
  "hugely",
  "genuinely",
  "surprisingly",
]);

const DETERMINERS = new Set([
  "a",
  "an",
  "the",
  "this",
  "that",
  "these",
  "those",
  "my",
  "your",
  "his",
  "her",
  "its",
  "our",
  "their",
  "some",
  "any",
  "no",
  "every",
  "each",
  "such",
  "another",
  "many",
  "few",
  "several",
  "both",
  "one",
  "two",
  "three",
  "four",
  "five",
  "six",
  "seven",
  "eight",
  "nine",
  "ten",
]);

const CATENATIVE_ING_VERBS = new Set([
  "keep",
  "kept",
  "keeps",
  "start",
  "started",
  "starts",
  "stop",
  "stopped",
  "stops",
  "begin",
  "began",
  "begins",
  "continue",
  "continued",
  "finish",
  "finished",
  "avoid",
  "avoided",
  "enjoy",
  "enjoyed",
  "mind",
  "suggest",
  "suggested",
  "consider",
  "considered",
  "spend",
  "spent",
  "worth",
  "busy",
  "go",
  "went",
  "come",
  "came",
]);

const GERUND_PREPS = new Set([
  "to",
  "by",
  "without",
  "after",
  "before",
  "while",
  "for",
  "about",
  "despite",
  "into",
  "from",
]);

const LINKING_VERBS = new Set([
  "seem",
  "seems",
  "seemed",
  "look",
  "looks",
  "looked",
  "feel",
  "feels",
  "felt",
  "sound",
  "sounds",
  "sounded",
  "become",
  "became",
  "becomes",
  "remain",
  "remained",
  "stay",
  "stayed",
  "appear",
  "appeared",
]);

const OBJECT_STARTERS = new Set([
  "the",
  "a",
  "an",
  "this",
  "that",
  "these",
  "those",
  "my",
  "your",
  "his",
  "her",
  "its",
  "our",
  "their",
  "me",
  "him",
  "us",
  "them",
  "it",
  "someone",
  "something",
  "everyone",
  "everything",
  "out",
  "up",
  "down",
  "off",
  "away",
  "back",
  "over",
]);

const AFTER_NOUN_WORDS = new Set([
  "is",
  "are",
  "was",
  "were",
  "has",
  "have",
  "had",
  "will",
  "would",
  "can",
  "could",
  "should",
  "must",
  "may",
  "might",
  "in",
  "on",
  "at",
  "of",
  "for",
  "with",
  "without",
  "by",
  "from",
  "to",
  "into",
  "through",
  "during",
  "about",
  "between",
  "among",
  "under",
  "over",
  "after",
  "before",
  "and",
  "or",
  "but",
  "that",
  "which",
  "who",
  "where",
  "when",
  "because",
  "while",
  "if",
  "as",
  "than",
]);

interface ContextPosBias {
  verb: number;
  noun: number;
  adj: number;
  adv: number;
  isUsedToPattern: boolean;
}

function inferContextPosBias(
  normalizedWord: string,
  context?: WordLookupContext
): ContextPosBias {
  const bias: ContextPosBias = {
    verb: 0,
    noun: 0,
    adj: 0,
    adv: 0,
    isUsedToPattern: false,
  };

  if (!context?.sentence || context.wordIndex === undefined) {
    return bias;
  }

  const words = tokenizeTextChunk(context.sentence, false)
    .filter((t) => t.isWord)
    .map((t) => foldAccents(t.text).replace(/’/g, "'"));

  const idx = context.wordIndex;
  if (idx < 0 || idx >= words.length) return bias;

  const prev1 = idx > 0 ? words[idx - 1] : undefined;
  const prev2 = idx > 1 ? words[idx - 2] : undefined;
  const next1 = idx + 1 < words.length ? words[idx + 1] : undefined;

  // Özel "used to" / "get used to" / "be used to" deseni
  if (normalizedWord === "used" && next1 === "to") {
    bias.isUsedToPattern = true;
    bias.verb += 70;
    bias.adj -= 80;
  }

  // "turn left" / "on the left" yön ifadeleri
  if (normalizedWord === "left") {
    if (prev1 === "turn" || prev1 === "turned" || prev1 === "turning") {
      bias.adv += 120;
      bias.adj += 100;
      bias.verb -= 40;
    } else if (
      prev1 === "the" &&
      (prev2 === "on" || prev2 === "to" || prev2 === "from")
    ) {
      bias.noun += 110;
      bias.adj += 100;
      bias.verb -= 40;
    }
  }

  // -ing fiil / ortaç / isim ayrımı
  if (normalizedWord.endsWith("ing")) {
    if (prev1 && BE_AUX.has(prev1)) {
      bias.verb += 125;
    } else if (prev2 && BE_AUX.has(prev2) && prev1 && MID_ADVERBS.has(prev1)) {
      bias.verb += 120;
    }
    if (prev1 && CATENATIVE_ING_VERBS.has(prev1)) {
      bias.verb += 105;
    }
    if (next1 === "to") {
      bias.verb += 95;
    }
    if (next1 && OBJECT_STARTERS.has(next1)) {
      bias.verb += 85;
    }
    if (prev1 && GERUND_PREPS.has(prev1)) {
      bias.verb += 70;
    }
  }

  // Derece zarfları + bağ fiilleri -> sıfat
  if (prev1 && DEGREE_ADVERBS.has(prev1)) {
    bias.adj += 115;
    bias.adv += 40;
  }
  if (prev1 && LINKING_VERBS.has(prev1)) {
    bias.adj += 75;
  }

  // Özne zamirleri / yardımcı fiiller -> fiil
  if (prev1 && HAVE_AUX.has(prev1)) {
    bias.verb += 130;
  } else if (prev1 && MODAL_OR_DO_AUX.has(prev1)) {
    bias.verb += 135;
  } else if (prev1 && SUBJECT_PRONOUNS.has(prev1)) {
    bias.verb += 120;
  } else if (
    prev2 &&
    (SUBJECT_PRONOUNS.has(prev2) || HAVE_AUX.has(prev2) || MODAL_OR_DO_AUX.has(prev2)) &&
    prev1 &&
    MID_ADVERBS.has(prev1)
  ) {
    bias.verb += 115;
  } else if (prev1 === "to" && !normalizedWord.endsWith("ing")) {
    // "to try", "to shift" -> mastar fiil
    bias.verb += 80;
  }

  // Belirteç / sayı önünde -> isim veya sıfat + isim
  if (prev1 && DETERMINERS.has(prev1)) {
    if (!next1 || AFTER_NOUN_WORDS.has(next1)) {
      bias.noun += 120;
    } else {
      // "a trying week", "the closed door", "the night shift"
      bias.adj += 75;
      bias.noun += 45;
    }
  } else if (
    prev2 &&
    DETERMINERS.has(prev2) &&
    prev1 &&
    !BE_AUX.has(prev1) &&
    !HAVE_AUX.has(prev1) &&
    !MODAL_OR_DO_AUX.has(prev1) &&
    !AFTER_NOUN_WORDS.has(prev1)
  ) {
    // "the train leaves at" -> tekil özne + 3. tekil -s fiil; "the night shift" / "a sharp saw" -> isim!
    if (normalizedWord.endsWith("s") && !normalizedWord.endsWith("ss")) {
      bias.verb += 85;
    } else if (!next1 || AFTER_NOUN_WORDS.has(next1)) {
      bias.noun += 115;
    }
  } else if (
    normalizedWord.endsWith("s") &&
    !normalizedWord.endsWith("ss") &&
    next1 &&
    (next1.endsWith("ed") || next1 === "were" || next1 === "are" || next1 === "have")
  ) {
    // "Dry leaves covered the footpath." -> çoğul özne isim
    bias.noun += 95;
  }

  return bias;
}

interface ScoredSense {
  sense: WordSense;
  score: number;
}

interface LemmaSpec {
  lemma: string;
  requiredPos?: PosBucket;
  inflectionLabel: string;
  /** Doğrudan başlıkla yarışırken ek öncelik */
  inflectionBonus?: number;
}

/**
 * Verilen kelimenin İngilizce yazım kurallarına (CVC, sessiz -e, -ck, -y) uygun
 * tüm olası kök adaylarını üretir.
 */
function generateMorphologicalLemmas(
  normalized: string,
  index: Map<string, LexiconItem[]> | null
): LemmaSpec[] {
  const specs: LemmaSpec[] = [];
  const seen = new Set<string>();

  const hasVerbEntry = (w: string): boolean => {
    const items = index?.get(w);
    if (items && items.some((it) => hasVerbPos(it.p))) return true;
    const extras = EXTRA_SENSES[w];
    if (extras && extras.some((e) => hasVerbPos(e.pos))) return true;
    const supp = SUPPLEMENTAL_GLOSSARY[w] ?? BUILTIN_GLOSSARY[w];
    return Boolean(supp && hasVerbPos(supp.pos));
  };

  const push = (
    lemma: string,
    inflectionLabel: string,
    requiredPos?: PosBucket,
    inflectionBonus = 0
  ) => {
    if (!lemma || lemma.length < 2) return;
    const key = `${lemma}|${requiredPos ?? "any"}`;
    if (seen.has(key)) return;
    seen.add(key);
    specs.push({ lemma, requiredPos, inflectionLabel, inflectionBonus });
  };

  // 1. İyelik ('s / ’s)
  const strippedPossessive = normalized.replace(/['’]s$/, "");
  if (strippedPossessive !== normalized && strippedPossessive.length >= 2) {
    push(strippedPossessive, "iyelik", "noun", 10);
    push(strippedPossessive, "iyelik", undefined, 0);
  }

  const base = strippedPossessive;

  // 2. Düzensiz fiiller, çoğullar ve karşılaştırmalar
  if (IRREGULAR_VERBS[base]) {
    const irr = IRREGULAR_VERBS[base];
    push(irr.lemma, irr.label, "verb", 16);
  }
  if (IRREGULAR_NOUNS[base]) {
    push(IRREGULAR_NOUNS[base], "çoğul", "noun", 14);
  }
  if (IRREGULAR_ADJS[base]) {
    const irr = IRREGULAR_ADJS[base];
    push(irr.lemma, irr.label, "adj", 8);
  }

  // 3. -ing fiil çekimleri (CVC + sessiz -e korumalı!)
  if (base.endsWith("ing") && base.length > 4) {
    const stem = base.slice(0, -3);
    // panicking -> panic
    if (stem.endsWith("ck") && stem.length >= 4) {
      push(stem.slice(0, -1), "-ing çekimi", "verb", 12);
    }
    // dying -> die, lying -> lie, tying -> tie
    if (stem.endsWith("y") && stem.length >= 2) {
      push(`${stem.slice(0, -1)}ie`, "-ing çekimi", "verb", 12);
    }
    // running -> run, stopping -> stop, planning -> plan
    if (stem.length >= 3 && stem[stem.length - 1] === stem[stem.length - 2]) {
      push(stem.slice(0, -1), "-ing çekimi", "verb", 14);
    }
    // Sessiz -e kuralı: using -> use, caring -> care, staring -> stare, coping -> cope, hoping -> hope
    if (prefersSilentEStem(stem)) {
      const eForm = `${stem}e`;
      push(eForm, "-ing çekimi", "verb", 14);
      // Yalnızca eForm sözlükte fiil DEĞİLSE ham stem'e izin ver (örn. visiting -> visit, opening -> open)
      if (!hasVerbEntry(eForm)) {
        push(stem, "-ing çekimi", "verb", 10);
      }
    } else {
      push(stem, "-ing çekimi", "verb", 12);
      push(`${stem}e`, "-ing çekimi", "verb", 10);
    }
  }

  // 4. -ied / -ed fiil çekimleri (CVC + sessiz -e korumalı!)
  if (base.endsWith("ied") && base.length > 4) {
    push(`${base.slice(0, -3)}y`, "geçmiş zaman", "verb", 14);
  } else if (base === "tied" || base === "died" || base === "lied") {
    push(base.slice(0, -1), "geçmiş zaman", "verb", 14);
  } else if (base.endsWith("ed") && base.length > 3) {
    const stem = base.slice(0, -2);
    // panicked -> panic, frolicked -> frolic
    if (stem.endsWith("ck") && stem.length >= 4) {
      push(stem.slice(0, -1), "geçmiş zaman", "verb", 12);
    }
    // stopped -> stop, planned -> plan
    if (stem.length >= 3 && stem[stem.length - 1] === stem[stem.length - 2]) {
      push(stem.slice(0, -1), "geçmiş zaman", "verb", 14);
    }
    // Sessiz -e kuralı: cared -> care, stared -> stare, hoped -> hope, hated -> hate, noted -> note, rated -> rate, taped -> tape, bared -> bare, used -> use
    if (prefersSilentEStem(stem)) {
      const eForm = `${stem}e`;
      push(eForm, "geçmiş zaman", "verb", 14);
      if (!hasVerbEntry(eForm)) {
        push(stem, "geçmiş zaman", "verb", 10);
      }
    } else {
      push(stem, "geçmiş zaman", "verb", 12);
      push(`${stem}e`, "geçmiş zaman", "verb", 10);
    }
  }

  // 5. -ies / -ves / -es / -s (3. tekil fiil veya çoğul isim)
  if (base.endsWith("ies") && base.length > 4) {
    push(`${base.slice(0, -3)}y`, "çoğul / 3. tekil", undefined, 10);
  }
  if (base.endsWith("ves") && base.length > 4) {
    push(`${base.slice(0, -3)}f`, "çoğul", "noun", 10);
    push(`${base.slice(0, -3)}fe`, "çoğul", "noun", 10);
  }
  if (base.endsWith("es") && base.length > 3) {
    const esStem = base.slice(0, -2);
    const takesEsSuffix =
      (esStem.length >= 3 && /(?:s|x|z|ch|sh|o)$/.test(esStem)) ||
      esStem === "do" ||
      esStem === "go" ||
      esStem === "ax";
    if (takesEsSuffix) {
      push(esStem, "çoğul / 3. tekil", undefined, 10);
    }
    push(base.slice(0, -1), "çoğul / 3. tekil", undefined, 10);
  } else if (base.endsWith("s") && !base.endsWith("ss") && base.length > 3) {
    push(base.slice(0, -1), "çoğul / 3. tekil", undefined, 10);
  }

  // 6. Karşılaştırma / üstünlük sıfatları (-ier, -iest, -er, -est)
  if (base.endsWith("ier") && base.length > 4) {
    push(`${base.slice(0, -3)}y`, "karşılaştırma", "adj", 8);
  }
  if (base.endsWith("iest") && base.length > 5) {
    push(`${base.slice(0, -4)}y`, "en üstünlük", "adj", 8);
  }
  if (base.endsWith("er") && base.length > 4) {
    const stem = base.slice(0, -2);
    if (stem.length >= 3 && stem[stem.length - 1] === stem[stem.length - 2]) {
      push(stem.slice(0, -1), "karşılaştırma", "adj", 6);
    }
    if (prefersSilentEStem(stem)) {
      push(`${stem}e`, "karşılaştırma", "adj", 6);
    } else {
      push(stem, "karşılaştırma", "adj", 6);
      push(`${stem}e`, "karşılaştırma", "adj", 6);
    }
  }
  if (base.endsWith("est") && base.length > 5) {
    const stem = base.slice(0, -3);
    if (stem.length >= 3 && stem[stem.length - 1] === stem[stem.length - 2]) {
      push(stem.slice(0, -1), "en üstünlük", "adj", 6);
    }
    if (prefersSilentEStem(stem)) {
      push(`${stem}e`, "en üstünlük", "adj", 6);
    } else {
      push(stem, "en üstünlük", "adj", 6);
      push(`${stem}e`, "en üstünlük", "adj", 6);
    }
  }

  // 7. -ily / -ally / -ly zarflar
  if (base.endsWith("ily") && base.length > 4) {
    push(`${base.slice(0, -3)}y`, "zarf", "adj", 6);
  } else if (base.endsWith("ally") && base.length > 5) {
    push(base.slice(0, -4), "zarf", "adj", 6);
    push(base.slice(0, -2), "zarf", "adj", 6);
  } else if (base.endsWith("ly") && base.length > 4) {
    const stem = base.slice(0, -2);
    push(stem, "zarf", "adj", 6);
    push(`${stem}e`, "zarf", "adj", 6);
    push(`${stem}le`, "zarf", "adj", 6);
  }

  // 8. -n't kısaltmaları
  if (base.endsWith("n't") || base.endsWith("n’t")) {
    push(base.slice(0, -3), "olumsuz kısaltma", "verb", 8);
  }

  return specs;
}

function scoreContextFit(pos: string | undefined, bias: ContextPosBias): number {
  const buckets = classifyPos(pos);
  let best = -999;
  for (const b of buckets) {
    const val =
      b === "verb"
        ? bias.verb
        : b === "noun"
          ? bias.noun
          : b === "adj"
            ? bias.adj
            : b === "adv"
              ? bias.adv
              : 0;
    if (val > best) best = val;
  }
  return best === -999 ? 0 : best;
}

function firstGlossKey(tr: string): string {
  return tr
    .split(/[;,/]/)[0]
    .trim()
    .toLowerCase();
}

/**
 * Bileşik veya türetilmiş kelime (rooftop, unverified, commuters, contactless vb.)
 * için ikincil çözümleyici. Yalnızca doğrudan ve çekimsel eşleşme yoksa çalışır.
 */
function resolveDerivedOrCompound(
  folded: string,
  index: Map<string, LexiconItem[]> | null
): WordSense | null {
  const quickLookup = (w: string): { lemma: string; tr: string; pos?: string; track?: LexiconTrack } | null => {
    const items = index?.get(w);
    if (items && items.length > 0) {
      return { lemma: items[0].w, tr: items[0].tr, pos: items[0].p, track: items[0].t };
    }
    const supp = SUPPLEMENTAL_GLOSSARY[w] ?? BUILTIN_GLOSSARY[w];
    if (supp) {
      return { lemma: w, tr: supp.tr, pos: supp.pos };
    }
    return null;
  };

  // Çoğul düşür (commuters -> commuter, hikers -> hiker, reviewers -> reviewer)
  const singulars: string[] = [folded];
  if (folded.endsWith("ies") && folded.length > 5) {
    singulars.push(`${folded.slice(0, -3)}y`);
  } else if (folded.endsWith("es") && folded.length > 4) {
    const esStem = folded.slice(0, -2);
    if (esStem.length >= 3 && /(?:s|x|z|ch|sh|o)$/.test(esStem)) {
      singulars.push(esStem);
    }
    singulars.push(folded.slice(0, -1));
  } else if (folded.endsWith("s") && !folded.endsWith("ss") && folded.length > 4) {
    singulars.push(folded.slice(0, -1));
  }

  for (const cand of singulars) {
    // 1. Önekler: un-, non-, re-, pre-, over-, under-, mis-, out-, anti-, semi-, multi-, sub-
    const prefixes: Array<[string, string]> = [
      ["un", "olumsuz: "],
      ["non", "olmayan: "],
      ["re", "yeniden: "],
      ["pre", "ön / öncesi: "],
      ["over", "aşırı / üst: "],
      ["under", "alt / eksik: "],
      ["mis", "yanlış: "],
      ["out", "dış / aşan: "],
      ["anti", "karşıtı: "],
      ["semi", "yarı: "],
      ["multi", "çoklu: "],
      ["sub", "alt: "],
    ];
    for (const [pref, label] of prefixes) {
      if (cand.startsWith(pref) && cand.length >= pref.length + 4) {
        const rest = cand.slice(pref.length);
        const directRest = quickLookup(rest);
        if (directRest) {
          return {
            lemma: `${pref}- + ${directRest.lemma}`,
            tr: `${label}${directRest.tr}`,
            pos: directRest.pos,
            track: directRest.track,
            isInflected: true,
            inflectionLabel: "türemiş",
          };
        }
        // unverified -> un- + verified -> verify
        if (rest.endsWith("ed") || rest.endsWith("ing")) {
          const innerSpecs = generateMorphologicalLemmas(rest, index);
          for (const sp of innerSpecs) {
            const hit = quickLookup(sp.lemma);
            if (hit) {
              return {
                lemma: `${pref}- + ${hit.lemma}`,
                tr: `${label}${hit.tr}`,
                pos: "sıfat / fiil",
                track: hit.track,
                isInflected: true,
                inflectionLabel: "türemiş",
              };
            }
          }
        }
      }
    }

    // 2. Yapım ekleri: -less, -ful, -ness, -able, -ible, -er (yapan kişi), -ist
    const suffixRules: Array<{ suffix: string; label: string; pos: string; tryE?: boolean }> = [
      { suffix: "less", label: "-sız / yok: ", pos: "sıfat" },
      { suffix: "ful", label: "dolu / -lı: ", pos: "sıfat" },
      { suffix: "ness", label: "durumu: ", pos: "isim" },
      { suffix: "able", label: "-ebilir / uygun: ", pos: "sıfat", tryE: true },
      { suffix: "ible", label: "-ebilir / uygun: ", pos: "sıfat", tryE: true },
      { suffix: "er", label: "yapan kişi/araç: ", pos: "isim", tryE: true },
      { suffix: "ist", label: "uzman / kişi: ", pos: "isim" },
    ];
    for (const rule of suffixRules) {
      if (cand.endsWith(rule.suffix) && cand.length >= rule.suffix.length + 3) {
        const stem = cand.slice(0, -rule.suffix.length);
        const stemOptions = [stem];
        if (rule.tryE) stemOptions.unshift(`${stem}e`);
        if (stem.endsWith("i")) stemOptions.push(`${stem.slice(0, -1)}y`);
        if (stem.length >= 3 && stem[stem.length - 1] === stem[stem.length - 2]) {
          stemOptions.push(stem.slice(0, -1));
        }
        for (const st of stemOptions) {
          if (st.length < 3) continue;
          const hit = quickLookup(st);
          if (hit) {
            return {
              lemma: hit.lemma,
              tr: `${rule.label}${hit.tr}`,
              pos: rule.pos,
              track: hit.track,
              isInflected: true,
              inflectionLabel: `-${rule.suffix} türevi`,
            };
          }
        }
      }
    }

    // 3. Bitişik bileşik sözcük ayrıştırma (örn. waterfront -> water + front, storybook -> story + book)
    // -ing/-ed ile biten çekimli fiilleri "era + sing" gibi sahte bileşiklere bölme!
    if (cand.length >= 6 && !cand.includes("-") && !cand.includes("'")) {
      const FAKE_ING_ED_RIGHT = new Set([
        "sing",
        "ring",
        "king",
        "wing",
        "ting",
        "bing",
        "ding",
        "ling",
        "ping",
        "red",
        "bed",
        "fed",
        "led",
        "wed",
        "ted",
      ]);
      for (let cut = 3; cut <= cand.length - 3; cut += 1) {
        const left = cand.slice(0, cut);
        const right = cand.slice(cut);
        if (
          (cand.endsWith("ing") || cand.endsWith("ed")) &&
          FAKE_ING_ED_RIGHT.has(right)
        ) {
          continue;
        }
        const leftHit = quickLookup(left);
        const rightHit = quickLookup(right);
        if (leftHit && rightHit) {
          const leftShort = leftHit.tr.split(/[;,]/)[0].trim();
          const rightShort = rightHit.tr.split(/[;,]/)[0].trim();
          return {
            lemma: `${leftHit.lemma} + ${rightHit.lemma}`,
            tr: `${leftShort} + ${rightShort}`,
            pos: rightHit.pos ?? "bileşik",
            isInflected: true,
            inflectionLabel: "bileşik",
          };
        }
      }
    }
  }

  return null;
}

function isWordLookupContext(
  arg?: LexiconItem | WordLookupContext
): arg is WordLookupContext {
  return Boolean(arg && !("w" in arg && "tr" in arg));
}

/**
 * Verilen İngilizce kelimeyi 9.528 kayıtlık CEFR/kalıp sözlüğü, tamamlayıcı
 * Türkçe sözlük, yazım kurallı kök bulucu ve cümle içi bağlam puanlayıcısıyla
 * anında Türkçeye çevirir; çok anlamlı kelimelerde en doğru anlamı öne alır ve
 * ikincil anlamları da sunar.
 */
export function lookupEnglishWord(
  rawWord: string,
  bundle: LexiconBundle | null,
  contextOrItem?: LexiconItem | WordLookupContext
): WordLookupResult {
  const ctx: WordLookupContext | undefined = isWordLookupContext(contextOrItem)
    ? contextOrItem
    : contextOrItem
      ? { contextItem: contextOrItem }
      : undefined;

  const surface = rawWord.replace(/^[^\p{L}']+|[^\p{L}.]+$/gu, "").trim();
  const normalized = surface.replace(/’/g, "'").toLowerCase();
  const folded = foldAccents(normalized);

  if (!normalized) {
    return {
      surface: rawWord,
      lemma: rawWord,
      tr: "",
      isInflected: false,
      alternatives: [],
      found: false,
    };
  }

  const index = bundle ? buildLookupIndex(bundle) : null;
  const bias = inferContextPosBias(folded, ctx);

  // Kartın hedef kalıbı bağlamı (örn. "get used to" içindeki "used" kelimesine basıldığında)
  let phraseContext: PhraseContextHint | undefined;
  const contextItem = ctx?.contextItem;
  if (contextItem && contextItem.w.includes(" ")) {
    const isTargetPart =
      ctx?.isHighlighted === true ||
      contextItem.w
        .toLowerCase()
        .split(/[\s/()+-]+/)
        .includes(folded);
    if (isTargetPart) {
      phraseContext = {
        phrase: contextItem.w,
        tr: contextItem.tr,
        track: contextItem.t,
      };
    }
  }

  // Tüm aday anlamları (doğrudan + çekimsel kökler) tek bir havuzda toplayıp puanla
  const scoredPool: ScoredSense[] = [];

  const pushLexiconItems = (
    items: LexiconItem[],
    isInflected: boolean,
    inflectionLabel: string | undefined,
    requiredPos: PosBucket | undefined,
    extraBonus: number
  ) => {
    for (const item of items) {
      if (requiredPos) {
        const buckets = classifyPos(item.p);
        if (!buckets.includes(requiredPos)) continue;
      }

      const baseScore = TRACK_BASE_SCORE[item.t] ?? 20;
      const contextScore = scoreContextFit(item.p, bias);

      // Doğrudan eşleşme yalnızca temel A1/A2 kelimelerde küçük avantaj taşır;
      // nadir C1/C2 homograflar (örn. trying [C1 sıfat], standing [C2 isim]) A1 fiilleri ezmez.
      let directAdjust = 0;
      if (!isInflected) {
        if (item.t === "A1" || item.t === "A2") {
          directAdjust = 14;
        } else if (item.t === "B1") {
          directAdjust = 4;
        } else {
          directAdjust = -4;
        }
      }

      scoredPool.push({
        sense: {
          lemma: item.w,
          tr: item.tr,
          pos: item.p,
          track: item.t,
          isInflected,
          inflectionLabel,
        },
        score: baseScore + contextScore + directAdjust + extraBonus,
      });
    }
  };

  // 1. Doğrudan sözlük kayıtları (exact + aksansız)
  const directItems = index?.get(normalized) ?? index?.get(folded);
  if (directItems && directItems.length > 0) {
    pushLexiconItems(directItems, false, undefined, undefined, 0);
  }

  // 2. Yerleşik işlev sözcükleri, tamamlayıcı Türkçe sözlük ve eksik temel tür anlamları
  const directExtras = EXTRA_SENSES[normalized] ?? EXTRA_SENSES[folded];
  if (directExtras) {
    for (const ex of directExtras) {
      const baseScore = ex.track ? TRACK_BASE_SCORE[ex.track] : 40;
      const contextScore = scoreContextFit(ex.pos, bias);
      scoredPool.push({
        sense: {
          lemma: normalized,
          tr: ex.tr,
          pos: ex.pos,
          track: ex.track,
          isInflected: false,
        },
        score: baseScore + contextScore + 12,
      });
    }
  }

  const directBuiltin = BUILTIN_GLOSSARY[normalized] ?? BUILTIN_GLOSSARY[folded];
  if (directBuiltin) {
    const contextScore = scoreContextFit(directBuiltin.pos, bias);
    scoredPool.push({
      sense: {
        lemma: normalized,
        tr: directBuiltin.tr,
        pos: directBuiltin.pos,
        isInflected: false,
      },
      score: 46 + contextScore,
    });
  }

  const directSupp =
    SUPPLEMENTAL_GLOSSARY[normalized] ?? SUPPLEMENTAL_GLOSSARY[folded];
  if (directSupp) {
    const contextScore = scoreContextFit(directSupp.pos, bias);
    scoredPool.push({
      sense: {
        lemma: normalized,
        tr: directSupp.tr,
        pos: directSupp.pos,
        isInflected: false,
      },
      score: 42 + contextScore,
    });
  }

  // 3. Yazım kurallı çekim kökleri (trying -> try, working -> work, saw -> see, found -> find, cared -> care, using -> use...)
  const morphSpecs = generateMorphologicalLemmas(folded, index);
  for (const spec of morphSpecs) {
    if (spec.lemma === folded) continue;
    const lexHits = index?.get(spec.lemma);
    if (lexHits && lexHits.length > 0) {
      pushLexiconItems(
        lexHits,
        true,
        spec.inflectionLabel,
        spec.requiredPos,
        spec.inflectionBonus ?? 0
      );
    }

    const extraHits = EXTRA_SENSES[spec.lemma];
    if (extraHits) {
      for (const ex of extraHits) {
        if (spec.requiredPos && !classifyPos(ex.pos).includes(spec.requiredPos)) {
          continue;
        }
        const baseScore = ex.track ? TRACK_BASE_SCORE[ex.track] : 40;
        const contextScore = scoreContextFit(ex.pos, bias);
        scoredPool.push({
          sense: {
            lemma: spec.lemma,
            tr: ex.tr,
            pos: ex.pos,
            track: ex.track,
            isInflected: true,
            inflectionLabel: spec.inflectionLabel,
          },
          score: baseScore + contextScore + (spec.inflectionBonus ?? 0),
        });
      }
    }

    const suppHit =
      SUPPLEMENTAL_GLOSSARY[spec.lemma] ?? BUILTIN_GLOSSARY[spec.lemma];
    if (suppHit) {
      const posOk =
        !spec.requiredPos || classifyPos(suppHit.pos).includes(spec.requiredPos);
      if (posOk) {
        const contextScore = scoreContextFit(suppHit.pos, bias);
        scoredPool.push({
          sense: {
            lemma: spec.lemma,
            tr: suppHit.tr,
            pos: suppHit.pos,
            isInflected: true,
            inflectionLabel: spec.inflectionLabel,
          },
          score: 36 + contextScore + (spec.inflectionBonus ?? 0),
        });
      }
    }
  }

  // 3b. Uzun kuyruk isim-fiiller (örn. cataloged -> catalog) yalnızca hiçbir kesin eşleşme yoksa
  // CVC/zamir/zarf güvenliğini bozmadan isim köküne düşsün.
  if (scoredPool.length === 0) {
    for (const spec of morphSpecs) {
      if (spec.lemma === folded || spec.lemma.length < 4) continue;
      const lexHits = index?.get(spec.lemma);
      if (lexHits && lexHits.length > 0) {
        const nounOrAdj = lexHits.filter(
          (it) => hasNounPos(it.p) || hasAdjPos(it.p)
        );
        if (nounOrAdj.length > 0) {
          pushLexiconItems(
            nounOrAdj,
            true,
            spec.inflectionLabel,
            undefined,
            0
          );
          break;
        }
      }
    }
  }

  // Havuzda aday varsa puan sırasına göre diz, tekrarı ayıkla ve birincil + alternatifleri döndür
  if (scoredPool.length > 0) {
    scoredPool.sort((a, b) => b.score - a.score);

    const uniqueSenses: WordSense[] = [];
    const seenKeys = new Set<string>();
    for (const entry of scoredPool) {
      const glossKey = `${entry.sense.lemma.toLowerCase()}|${firstGlossKey(entry.sense.tr)}`;
      if (seenKeys.has(glossKey)) continue;
      seenKeys.add(glossKey);
      uniqueSenses.push(entry.sense);
    }

    const primary = uniqueSenses[0];
    const alternatives: WordSense[] = [];
    for (let i = 1; i < uniqueSenses.length && alternatives.length < 2; i += 1) {
      const alt = uniqueSenses[i];
      // Birincil anlamla tamamen aynı kökten ve aynı türdense atla
      if (
        alt.lemma.toLowerCase() === primary.lemma.toLowerCase() &&
        alt.pos === primary.pos
      ) {
        continue;
      }
      // İlk Türkçe karşılığı zaten birincilde geçiyorsa kalabalık yapma
      if (
        primary.tr.toLowerCase().includes(firstGlossKey(alt.tr)) &&
        alt.lemma.toLowerCase() === primary.lemma.toLowerCase()
      ) {
        continue;
      }
      alternatives.push(alt);
    }

    return {
      surface,
      lemma: primary.lemma,
      tr: primary.tr,
      pos: primary.pos,
      track: primary.track,
      isInflected: primary.isInflected,
      inflectionLabel: primary.inflectionLabel,
      alternatives,
      phraseContext,
      found: true,
    };
  }

  // 4. Tireli bileşik kelimeyse (örn. full-time, well-known, open-air)
  if (folded.includes("-")) {
    const spaced = folded.replace(/-/g, " ");
    const phraseHit = bundle?.items.find(
      (it) => foldAccents(it.w.trim()) === spaced
    );
    if (phraseHit) {
      return {
        surface,
        lemma: phraseHit.w,
        tr: phraseHit.tr,
        pos: phraseHit.p,
        track: phraseHit.t,
        isInflected: false,
        alternatives: [],
        phraseContext,
        found: true,
      };
    }
    const parts = folded.split("-").filter(Boolean);
    const resolvedParts = parts
      .map((p) => lookupEnglishWord(p, bundle))
      .filter((r) => r.found);
    if (resolvedParts.length > 0) {
      return {
        surface,
        lemma: resolvedParts.map((r) => r.lemma).join(" + "),
        tr: resolvedParts
          .map((r) => `${r.lemma}: ${r.tr.split(/[;,]/)[0]?.trim() ?? r.tr}`)
          .join(" · "),
        isInflected: true,
        inflectionLabel: "bileşik",
        alternatives: [],
        phraseContext,
        found: true,
      };
    }
  }

  // 5. Türemiş (un-, re-, -less, -ful, -er) veya bitişik bileşik sözcükler
  const derived = resolveDerivedOrCompound(folded, index);
  if (derived) {
    return {
      surface,
      lemma: derived.lemma,
      tr: derived.tr,
      pos: derived.pos,
      track: derived.track,
      isInflected: true,
      inflectionLabel: derived.inflectionLabel,
      alternatives: [],
      phraseContext,
      found: true,
    };
  }

  // 6. Kartın kendi başlık ifadesinin bir parçasıysa
  if (contextItem) {
    const contextWords = foldAccents(contextItem.w)
      .split(/[\s/()+-]+/)
      .filter(Boolean);
    if (
      contextWords.includes(folded) ||
      morphSpecs.some((c) => contextWords.includes(c.lemma))
    ) {
      return {
        surface,
        lemma: contextItem.w,
        tr: contextItem.tr,
        pos: contextItem.p,
        track: contextItem.t,
        isInflected: true,
        alternatives: [],
        phraseContext,
        found: true,
      };
    }
  }

  // 7. Cümle ortasında büyük harfle başlayan özel isim (kişi, yer, marka adı)
  const isMidSentenceProperNoun =
    ctx?.wordIndex !== undefined &&
    ctx.wordIndex > 0 &&
    /^\p{Lu}\p{Ll}+$/u.test(surface);
  if (isMidSentenceProperNoun) {
    return {
      surface,
      lemma: surface,
      tr: "Özel isim (kişi, yer veya marka adı)",
      pos: "özel isim",
      isInflected: false,
      alternatives: [],
      phraseContext,
      found: true,
    };
  }

  return {
    surface,
    lemma: surface,
    tr: "Bu kelime sözlükte tek başına yer almıyor.",
    isInflected: false,
    alternatives: [],
    phraseContext,
    found: false,
  };
}

/**
 * Unicode Latin harflerini (café, résumé, naïve, börek), kesmeli kısaltmaları (don't, sister's),
 * tireli bileşikleri (well-known) ve zaman/kısaltmaları (a.m., p.m.) bölmeden tek parça yakalar.
 */
const WORD_TOKEN_REGEX =
  /((?:[Aa]\.[Mm]\.|[Pp]\.[Mm]\.|[Ee]\.[Gg]\.|[Ii]\.[Ee]\.|[Uu]\.[Ss]\.|[Uu]\.[Kk]\.)|[\p{L}]+(?:['’-][\p{L}]+)*)/gu;

/**
 * Bir metin parçasını tıklanabilir İngilizce kelimeler ve noktalama/boşluk parçalarına böler.
 */
export function tokenizeTextChunk(
  text: string,
  isHighlighted: boolean
): SentenceToken[] {
  if (!text) return [];
  const tokens: SentenceToken[] = [];
  let lastIndex = 0;

  WORD_TOKEN_REGEX.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = WORD_TOKEN_REGEX.exec(text)) !== null) {
    if (match.index > lastIndex) {
      tokens.push({
        text: text.slice(lastIndex, match.index),
        isWord: false,
        isHighlighted,
      });
    }
    tokens.push({
      text: match[0],
      isWord: true,
      isHighlighted,
    });
    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < text.length) {
    tokens.push({
      text: text.slice(lastIndex),
      isWord: false,
      isHighlighted,
    });
  }

  return tokens;
}

/**
 * Bir fiilin çekimli biçiminden (burned, burnt, burning, burns, got, took, ran...)
 * olası yalın fiil köklerini ve çekim etiketlerini döndürür.
 * Çok kelimeli phrasal verb ve eşdizim eşleştiricisi tarafından paylaşılır.
 */
export function getVerbBaseCandidates(
  rawWord: string
): Array<{ lemma: string; label?: string; isParticiple?: boolean }> {
  const lower = foldAccents(rawWord.replace(/’/g, "'").trim());
  if (!lower) return [];

  const results: Array<{ lemma: string; label?: string; isParticiple?: boolean }> = [
    { lemma: lower },
  ];
  const seen = new Set<string>([lower]);

  const add = (lemma: string, label: string, isParticiple = false) => {
    if (!lemma || lemma.length < 2 || seen.has(lemma)) return;
    seen.add(lemma);
    results.push({ lemma, label, isParticiple });
  };

  const irr = IRREGULAR_VERBS[lower];
  if (irr) {
    const isPart =
      irr.label === "3. hâl" ||
      lower === "burnt" ||
      lower === "lost" ||
      lower === "sold" ||
      lower === "stuck" ||
      lower === "made" ||
      lower === "kept" ||
      lower === "held" ||
      lower === "paid" ||
      lower === "built" ||
      lower === "left" ||
      lower === "caught" ||
      lower === "fed" ||
      lower === "worn" ||
      lower === "grown" ||
      lower === "broken";
    add(irr.lemma, irr.label, isPart);
  }

  if (lower.endsWith("ing") && lower.length > 4) {
    const stem = lower.slice(0, -3);
    if (stem.endsWith("ck") && stem.length >= 4) {
      add(stem.slice(0, -1), "-ing çekimi");
    }
    if (stem.endsWith("y") && stem.length >= 2) {
      add(`${stem.slice(0, -1)}ie`, "-ing çekimi");
    }
    if (stem.length >= 3 && stem[stem.length - 1] === stem[stem.length - 2]) {
      add(stem.slice(0, -1), "-ing çekimi");
    }
    if (prefersSilentEStem(stem)) {
      add(`${stem}e`, "-ing çekimi");
      add(stem, "-ing çekimi");
    } else {
      add(stem, "-ing çekimi");
      add(`${stem}e`, "-ing çekimi");
    }
  }

  if (lower.endsWith("ied") && lower.length > 4) {
    add(`${lower.slice(0, -3)}y`, "geçmiş zaman", true);
  } else if (lower.endsWith("ed") && lower.length > 3) {
    const stem = lower.slice(0, -2);
    if (stem.endsWith("ck") && stem.length >= 4) {
      add(stem.slice(0, -1), "geçmiş zaman", true);
    }
    if (stem.length >= 3 && stem[stem.length - 1] === stem[stem.length - 2]) {
      add(stem.slice(0, -1), "geçmiş zaman", true);
    }
    if (prefersSilentEStem(stem)) {
      add(`${stem}e`, "geçmiş zaman", true);
      add(stem, "geçmiş zaman", true);
    } else {
      add(stem, "geçmiş zaman", true);
      add(`${stem}e`, "geçmiş zaman", true);
    }
  }

  if (lower.endsWith("ies") && lower.length > 4) {
    add(`${lower.slice(0, -3)}y`, "3. tekil şahıs");
  } else if (
    (lower.endsWith("ches") ||
      lower.endsWith("shes") ||
      lower.endsWith("sses") ||
      lower.endsWith("xes") ||
      lower.endsWith("zes") ||
      lower.endsWith("oes")) &&
    lower.length > 4
  ) {
    add(lower.slice(0, -2), "3. tekil şahıs");
  } else if (lower.endsWith("s") && !lower.endsWith("ss") && lower.length > 3) {
    add(lower.slice(0, -1), "3. tekil şahıs");
  }

  // "has" -> "have", "does" -> "do"
  if (lower === "has") add("have", "3. tekil şahıs");
  if (lower === "had") add("have", "geçmiş zaman");
  if (lower === "does") add("do", "3. tekil şahıs");
  if (lower === "did") add("do", "geçmiş zaman");

  return results;
}

/**
 * Çoğul isimlerden tekil kök adaylarını döndürür (örn. credit cards -> credit card).
 */
export function getNounBaseCandidates(rawWord: string): string[] {
  const lower = foldAccents(rawWord.replace(/’/g, "'").trim());
  if (!lower) return [];
  const out = [lower];
  const seen = new Set<string>([lower]);
  const add = (w: string) => {
    if (w.length >= 2 && !seen.has(w)) {
      seen.add(w);
      out.push(w);
    }
  };
  if (IRREGULAR_NOUNS[lower]) add(IRREGULAR_NOUNS[lower]);
  if (lower.endsWith("ies") && lower.length > 4) add(`${lower.slice(0, -3)}y`);
  if (lower.endsWith("ves") && lower.length > 4) {
    add(`${lower.slice(0, -3)}f`);
    add(`${lower.slice(0, -3)}fe`);
  }
  if (
    (lower.endsWith("ches") ||
      lower.endsWith("shes") ||
      lower.endsWith("sses") ||
      lower.endsWith("xes") ||
      lower.endsWith("zes")) &&
    lower.length > 4
  ) {
    add(lower.slice(0, -2));
  }
  if (lower.endsWith("s") && !lower.endsWith("ss") && lower.length > 3) {
    add(lower.slice(0, -1));
  }
  return out;
}

