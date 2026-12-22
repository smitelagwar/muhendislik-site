import type { GrammarExample, GrammarMinimalPair } from "./grammar-types";

export interface GrammarUnitExpansion {
  examples: readonly GrammarExample[];
  minimalPairs: readonly GrammarMinimalPair[];
}

/**
 * 30 gramer ünitesinin (A1–C2) her biri için özenle seçilmiş, %100 Amerikan İngilizcesi
 * +2 yüksek çeşitlilikte örnek cümle (günlük, iş, seyahat, diyalog, akademik)
 * ve +1 yüksek etkili minimal çift.
 */
export const GRAMMAR_UNIT_EXPANSIONS: Record<string, GrammarUnitExpansion> = {
  "a1-01": {
    examples: [
      {
        en: "My coworkers are in the conference room on the third floor.",
        tr: "İş arkadaşlarım üçüncü kattaki toplantı odasında.",
        highlight: "are in",
        context: "İş",
        note: "Konum bildirirken de mutlaka 'am / is / are' gerekir.",
      },
      {
        en: "Are you allergic to peanuts or shellfish?",
        tr: "Yer fıstığına veya kabuklu deniz ürünlerine alerjin var mı?",
        highlight: "Are you allergic",
        context: "Seyahat",
        note: "İngilizcede 'alerjim var' yerine 'I am allergic' (durum) kurulur.",
      },
    ],
    minimalPairs: [
      {
        title: "Tekil vs. Çoğul durum öznesi",
        leftEn: "The coffee shop across the street is open late.",
        leftTr: "Karşıdaki kafe geç saate kadar açık.",
        rightEn: "Both coffee shops on Main Street are open late.",
        rightTr: "Main Street'teki her iki kafe de geç saate kadar açık.",
        difference:
          "Tekil yer/nesne 'is' alır; 'both / two / these' gibi çoğul özneler hemen 'are' ister.",
      },
    ],
  },
  "a1-02": {
    examples: [
      {
        en: "Please leave your backpack next to mine by the front door.",
        tr: "Lütfen sırt çantanı ön kapının yanında benimkinin yanına bırak.",
        highlight: "mine",
        context: "Günlük",
        note: "'my' ardından isim ister; 'mine' tek başına 'benimki' anlamı taşır.",
      },
      {
        en: "Those headlights in the parking lot belong to our neighbor.",
        tr: "Otoparktaki şu farlar komşumuza ait.",
        highlight: "Those",
        context: "Günlük",
        note: "Uzak ve çoğul nesneler için 'those' kullanılır.",
      },
    ],
    minimalPairs: [
      {
        title: "İyelik sıfatı (its) vs. Kısaltma (it's)",
        leftEn: "The puppy wagged its tail at the door.",
        leftTr: "Yavru köpek kapıda kuyruğunu salladı.",
        rightEn: "It's almost time to walk the puppy.",
        rightTr: "Yavru köpeği gezdirme vakti neredeyse geldi.",
        difference:
          "Kesme işaretsiz 'its' sahiplik ('onun') bildirir; kesmeli 'it's' daima 'it is' veya 'it has' kısaltmasıdır.",
      },
    ],
  },
  "a1-03": {
    examples: [
      {
        en: "There is an express shuttle from the terminal every fifteen minutes.",
        tr: "Terminalden her on beş dakikada bir ekspres servis var.",
        highlight: "There is an",
        context: "Seyahat",
        note: "Ünlü sesle başlayan 'express' önünde 'an' gelir.",
      },
      {
        en: "Could you share a piece of advice about buying a used car?",
        tr: "İkinci el araba almakla ilgili bir tavsiye paylaşabilir misin?",
        highlight: "a piece of advice",
        context: "Günlük",
        note: "'advice' sayılamaz; tekil ölçmek için 'a piece of' kullanılır.",
      },
    ],
    minimalPairs: [
      {
        title: "İlk kez anılan (a/an) vs. İki tarafın bildiği (the)",
        leftEn: "We found a quiet bakery near our hotel.",
        leftTr: "Otelimizin yakınında sakin bir fırın bulduk. (Herhangi bir)",
        rightEn: "The bakery near our hotel sells warm bagels at six.",
        rightTr: "Otelimizin yakınındaki o fırın saat altıda sıcak simit satıyor.",
        difference:
          "Yeni tanıtılan bir yeri 'a' ile açarız; artık ikimizin bildiği o yerden söz ederken 'the' kullanırız.",
      },
    ],
  },
  "a1-04": {
    examples: [
      {
        en: "Our delivery driver drops off fresh produce every Wednesday morning.",
        tr: "Teslimat şoförümüz her çarşamba sabahı taze sebze-meyve bırakır.",
        highlight: "drops off",
        context: "İş",
        note: "Üçüncü tekil özne ('driver') geniş zamanda fiile '-s' getirir.",
      },
      {
        en: "Does your phone automatically back up photos when you charge it?",
        tr: "Telefonun şarj olurken fotoğrafları otomatik yedekliyor mu?",
        highlight: "Does your phone",
        context: "Teknoloji",
        note: "'Does' gelince ana fiil ('back up') yalın hâle döner, '-s' almaz.",
      },
    ],
    minimalPairs: [
      {
        title: "Sıklık zarfının yeri: Eylem fiili vs. To Be",
        leftEn: "She rarely checks work email on Sunday.",
        leftTr: "Pazar günleri iş e-postasına nadiren bakar.",
        rightEn: "She is rarely late for an early flight.",
        rightTr: "Erken bir uçuşa nadiren geç kalır.",
        difference:
          "Sıklık zarfı eylem fiilinin ('checks') ÖNÜNE, 'am/is/are' fiilinin ise SONRASINA gelir.",
      },
    ],
  },
  "a1-05": {
    examples: [
      {
        en: "Keep your boarding pass handy at the security checkpoint.",
        tr: "Güvenlik kontrol noktasında biniş kartını elinin altında tut.",
        highlight: "at the security checkpoint",
        context: "Seyahat",
        note: "Belirli bir nokta/istasyon için 'at' kullanılır.",
      },
      {
        en: "How much luggage can we bring on a domestic flight?",
        tr: "İç hat uçuşunda ne kadar bagaj getirebiliriz?",
        highlight: "How much luggage",
        context: "Seyahat",
        note: "'luggage' sayılamayan isim olduğu için 'how many' değil 'how much' alır.",
      },
    ],
    minimalPairs: [
      {
        title: "Tarihte 'in' (ay/yıl) vs. 'on' (gün/tam tarih)",
        leftEn: "The farmers market opens in May.",
        leftTr: "Üretici pazarı mayıs ayında açılır.",
        rightEn: "The farmers market opens on May 14th.",
        rightTr: "Üretici pazarı 14 Mayıs'ta açılır.",
        difference:
          "Yalnızca ay veya yıl için 'in'; gün adı ya da gün sayısı eklendiği anda mutlaka 'on' seçilir.",
      },
    ],
  },
  "a2-01": {
    examples: [
      {
        en: "I'm staying with my cousin in Austin until my lease starts.",
        tr: "Kira sözleşmem başlayana kadar Austin'de kuzenimde kalıyorum.",
        highlight: "I'm staying",
        context: "Günlük",
        note: "Şu birkaç haftalık geçici durumlar Present Continuous ile anlatılır.",
      },
      {
        en: "This soup tastes much better with a squeeze of fresh lemon.",
        tr: "Bu çorba biraz taze limon sıkınca çok daha lezzetli oluyor.",
        highlight: "tastes",
        context: "Günlük",
        note: "'taste' duyu/durum anlamında ('tadı şöyle olmak') '-ing' almaz.",
      },
    ],
    minimalPairs: [
      {
        title: "'have' (sahiplik durumu) vs. 'having' (eylem/deneyim)",
        leftEn: "We have two guest rooms upstairs.",
        leftTr: "Üst katta iki misafir odamız var. (Sahiplik → -ing olmaz)",
        rightEn: "We are having dinner with our neighbors tonight.",
        rightTr: "Bu akşam komşularımızla akşam yemeği yiyoruz. (Eylem)",
        difference:
          "Sahiplik bildiren 'have' durum fiilidir; yemek/toplantı/eğlence anlatırken eyleme dönüşür ve '-ing' alır.",
      },
    ],
  },
  "a2-02": {
    examples: [
      {
        en: "We drove along the Oregon coast and stopped at three lighthouses.",
        tr: "Oregon kıyısı boyunca araba sürdük ve üç deniz fenerinde durduk.",
        highlight: "drove",
        context: "Seyahat",
        note: "Düzensiz fiil 'drive → drove' ve düzenli 'stop → stopped' geçmiş dizisi.",
      },
      {
        en: "Did you remember to lock the side gate before we left?",
        tr: "Çıkmadan önce yan bahçe kapısını kilitlemeyi hatırladın mı?",
        highlight: "Did you remember",
        context: "Diyalog",
        note: "'Did' geçmiş zamanı üstlendiği için 'remember' yalın (V1) kalır.",
      },
    ],
    minimalPairs: [
      {
        title: "Geçmiş alışkanlık ('used to') vs. Tek seferlik olay (V2)",
        leftEn: "I used to commute ninety minutes each way.",
        leftTr: "Eskiden tek yön doksan dakika işe gidip gelirdim.",
        rightEn: "I commuted by train yesterday because of the snow.",
        rightTr: "Kar yüzünden dün işe trenle gidip geldim.",
        difference:
          "'used to' artık bitmiş eski düzeni vurgular; tek bir geçmiş gün için yalnızca Past Simple (V2) kullanılır.",
      },
    ],
  },
  "a2-03": {
    examples: [
      {
        en: "Look at those dark clouds over the bay — it's going to pour.",
        tr: "Körfezin üzerindeki şu kara bulutlara bak — sağanak yağacak.",
        highlight: "going to pour",
        context: "Hava",
        note: "Gözle görülür fiziksel kanıta dayalı tahminlerde 'be going to' seçilir.",
      },
      {
        en: "Hold on, I'll grab a spare charger from my desk for you.",
        tr: "Dur, senin için masamdan yedek bir şarj aleti getireyim.",
        highlight: "I'll grab",
        context: "Diyalog",
        note: "Konuşma anında doğan anlık teklif ve kararlar 'will ('ll)' alır.",
      },
    ],
    minimalPairs: [
      {
        title: "Kişisel niyet ('going to') vs. Takvimli randevu (Present Cont.)",
        leftEn: "I'm going to organize the garage sometime this month.",
        leftTr: "Bu ay bir ara garajı düzenleyeceğim. (Genel niyet)",
        rightEn: "I'm meeting the contractor at nine on Saturday.",
        rightTr: "Cumartesi saat dokuzda müteahhitle buluşuyorum. (Kesin saat)",
        difference:
          "Saat ve kişi kesinleşmiş takvim planlarında Present Continuous çok daha doğal tınlar.",
      },
    ],
  },
  "a2-04": {
    examples: [
      {
        en: "You don't have to print the ticket; the scanner reads your phone.",
        tr: "Bileti yazdırman gerekmiyor; tarayıcı telefonunu okuyor.",
        highlight: "don't have to",
        context: "Seyahat",
        note: "'don't have to' yasak değil, 'gerek yok / isteğe bağlı' demektir.",
      },
      {
        en: "Could you turn down the volume slightly while I'm on this call?",
        tr: "Ben bu görüşmedeyken sesi biraz kısabilir misin?",
        highlight: "Could you",
        context: "İş",
        note: "'Could you' günlük ve profesyonel İngilizcede en nazik rica kapısıdır.",
      },
    ],
    minimalPairs: [
      {
        title: "Yasak ('mustn't') vs. Zorunlu değil ('don't have to')",
        leftEn: "You mustn't park in front of the fire hydrant.",
        leftTr: "Yangın musluğunun önüne kesinlikle park etmemelisin. (Yasak!)",
        rightEn: "You don't have to pay for parking after six o'clock.",
        rightTr: "Saat altıdan sonra otopark ücreti ödemen gerekmiyor. (Ücretsiz)",
        difference:
          "Türkçede ikisi de '-memelisin / -mene gerek yok' gibi karışır; 'mustn't' kesin yasak, 'don't have to' serbestliktir.",
      },
    ],
  },
  "a2-05": {
    examples: [
      {
        en: "The new commuter train is far quieter than the old diesel line.",
        tr: "Yeni banliyö treni eski dizel hattan çok daha sessiz.",
        highlight: "far quieter than",
        context: "Şehir",
        note: "Karşılaştırmayı güçlendirmek için 'very quieter' değil, 'much / far quieter' denir.",
      },
      {
        en: "This backpack isn't big enough to hold a sixteen-inch laptop.",
        tr: "Bu sırt çantası on altı inçlik bir dizüstü bilgisayarı alacak kadar büyük değil.",
        highlight: "big enough",
        context: "Teknoloji",
        note: "'enough' sıfattan SONRA ('big enough'), isimden ÖNCE ('enough space') gelir.",
      },
    ],
    minimalPairs: [
      {
        title: "İyi sıfat ('good') vs. İyi zarf ('well')",
        leftEn: "She gave a surprisingly good keynote speech.",
        leftTr: "Şaşırtıcı derecede iyi bir açılış konuşması yaptı. (İsmi niteler)",
        rightEn: "She handled the tough Q&A session remarkably well.",
        rightTr: "Zor soru-cevap oturumunu olağanüstü iyi yönetti. (Fiili niteler)",
        difference:
          "İsmi nitelemek için 'good', bir eylemin nasıl yapıldığını anlatmak için 'well' kullanılır.",
      },
    ],
  },
  "b1-01": {
    examples: [
      {
        en: "Have you ever tried making sourdough bread from scratch?",
        tr: "Hiç sıfırdan ekşi mayalı ekmek yapmayı denedin mi?",
        highlight: "Have you ever tried",
        context: "Günlük",
        note: "Hayat boyu deneyim sorarken zaman belirtilmez ve 'Have you ever + V3' kullanılır.",
      },
      {
        en: "Our team has already shipped two major updates this quarter.",
        tr: "Ekibimiz bu çeyrekte şimdiden iki büyük güncelleme yayınladı.",
        highlight: "has already shipped",
        context: "İş",
        note: "'this quarter' henüz bitmemiş bir dönem olduğu için Present Perfect uygundur.",
      },
    ],
    minimalPairs: [
      {
        title: "Hâlâ orada ('has gone') vs. Gidip döndü ('has been')",
        leftEn: "Elena has gone to Portland for a client workshop.",
        leftTr: "Elena bir müşteri çalıştayı için Portland'a gitti. (Şu an orada)",
        rightEn: "Elena has been to Portland three times this year.",
        rightTr: "Elena bu yıl üç kez Portland'da bulundu. (Gitti ve döndü)",
        difference:
          "'has gone to' kişinin hâlâ gittiği yerde olduğunu; 'has been to' ise gidip döndüğünü/deneyimini gösterir.",
      },
    ],
  },
  "b1-02": {
    examples: [
      {
        en: "My hands are covered in flour because I've been rolling pizza dough.",
        tr: "Ellerim un içinde çünkü pizza hamuru açıyordum.",
        highlight: "I've been rolling",
        context: "Günlük",
        note: "Yakın zamanda durmuş ama görünür izi kalmış eylem: Present Perfect Continuous.",
      },
      {
        en: "I was backing up my hard drive when the neighborhood power flickered.",
        tr: "Mahallenin elektriği gidip geldiğinde sabit diskimi yedekliyordum.",
        highlight: "was backing up",
        context: "Teknoloji",
        note: "Uzun süren yedekleme (Past Cont.) ani kesintiyle (Past Simple) bölünür.",
      },
    ],
    minimalPairs: [
      {
        title: "Süreç vurgusu ('have been painting') vs. Biten sonuç ('have painted')",
        leftEn: "We've been painting the living room all Saturday.",
        leftTr: "Cumartesi boyu oturma odasını boyuyoruz. (Efor/süre odaklı)",
        rightEn: "We've painted three walls already; only one is left.",
        rightTr: "Şimdiden üç duvarı boyadık; sadece bir tane kaldı. (Sayı/sonuç)",
        difference:
          "Süre ve yorgunluk için '-ing' biçimi; kaç adet/ne kadar bittiğini söylerken basit V3 biçimi seçilir.",
      },
    ],
  },
  "b1-03": {
    examples: [
      {
        en: "Unless we leave within ten minutes, we'll hit rush-hour traffic on I-95.",
        tr: "On dakika içinde çıkmazsak I-95 otoyolunda iş çıkışı trafiğine yakalanacağız.",
        highlight: "Unless we leave",
        context: "Seyahat",
        note: "'Unless' = 'if ... not'; içinde zaten olumsuzluk olduğu için olumlu fiille kurulur.",
      },
      {
        en: "If I spoke fluent Japanese, I'd apply for the Tokyo exchange program.",
        tr: "Akıcı Japonca konuşsaydım Tokyo değişim programına başvururdum.",
        highlight: "If I spoke",
        context: "Kariyer",
        note: "Şu an gerçek olmayan hayali durum: Second Conditional (If + V2, would + V1).",
      },
    ],
    minimalPairs: [
      {
        title: "Gerçekçi olasılık (1st Cond.) vs. Hayali senaryo (2nd Cond.)",
        leftEn: "If the rent drops next fall, we'll renew the lease.",
        leftTr: "Gelecek sonbaharda kira düşerse sözleşmeyi yenileriz. (Mümkün)",
        rightEn: "If the rent dropped by half, we'd stay here forever.",
        rightTr: "Kira yarıya düşseydi burada sonsuza dek kalırdık. (Hayali)",
        difference:
          "Konuşmacı olasılığı gerçekçi görüyorsa First (V1 / will), uzak hayal görüyorsa Second (V2 / would) seçer.",
      },
    ],
  },
  "b1-04": {
    examples: [
      {
        en: "All customer refund requests are reviewed within two business days.",
        tr: "Tüm müşteri iade talepleri iki iş günü içinde incelenir.",
        highlight: "are reviewed",
        context: "İş",
        note: "Süreç ve politika anlatımında işi yapan değil işlem öne çıkarılır.",
      },
      {
        en: "The historic suspension bridge is being repainted in bright orange this spring.",
        tr: "Tarihi asma köprü bu bahar parlak turuncuya yeniden boyanıyor.",
        highlight: "is being repainted",
        context: "Şehir",
        note: "Şu an devam eden edilgen işlem: 'am/is/are + being + V3'.",
      },
    ],
    minimalPairs: [
      {
        title: "Etken (yapan önemli) vs. Edilgen (sonuç/nesne önemli)",
        leftEn: "An independent studio developed this audio engine.",
        leftTr: "Bu ses motorunu bağımsız bir stüdyo geliştirdi.",
        rightEn: "This audio engine was developed for offline mobile use.",
        rightTr: "Bu ses motoru çevrimdışı mobil kullanım için geliştirildi.",
        difference:
          "Kimin yaptığını vurgulamak istediğinde Active; ürün/özellik odaklı teknik anlatımda Passive doğal olur.",
      },
    ],
  },
  "b1-05": {
    examples: [
      {
        en: "She avoided mentioning the surprise party during lunch.",
        tr: "Öğle yemeği sırasında sürpriz partiden söz etmekten kaçındı.",
        highlight: "avoided mentioning",
        context: "Günlük",
        note: "'avoid, enjoy, mind, suggest, finish' fiilleri her zaman V-ing (gerund) alır.",
      },
      {
        en: "The mechanic whose shop is on Oak Street fixed our brakes in an hour.",
        tr: "Dükkanı Oak Street'te olan tamirci frenlerimizi bir saatte onardı.",
        highlight: "whose shop",
        context: "Günlük",
        note: "İyelik bağlayan ilgi zamiri 'whose' ('...nın ...sı') insan ve kurumlarla çalışır.",
      },
    ],
    minimalPairs: [
      {
        title: "'stop + V-ing' (bırakmak) vs. 'stop + to V1' (yapmak için durmak)",
        leftEn: "He stopped drinking energy drinks last winter.",
        leftTr: "Geçen kış enerji içeceği içmeyi bıraktı.",
        rightEn: "He stopped to grab an iced coffee on his way to work.",
        rightTr: "İşe giderken buzlu kahve kapmak için durdu.",
        difference:
          "'stop + V-ing' alışkanlığı sonlandırmak, 'stop + to V1' başka bir amaç için yolda duraklamak demektir.",
      },
    ],
  },
  "b2-01": {
    examples: [
      {
        en: "By the time the rescue crew arrived, the hikers had already built a small shelter.",
        tr: "Kurtarma ekibi ulaştığında yürüyüşçüler çoktan küçük bir barınak kurmuşlardı.",
        highlight: "had already built",
        context: "Hikâye",
        note: "Geçmişteki ikinci olaydan ('arrived') daha önce bitmiş eylem: Past Perfect.",
      },
      {
        en: "Her voice was hoarse because she had been presenting to investors all morning.",
        tr: "Sesi kısılmıştı çünkü bütün sabah yatırımcılara sunum yapıyordu.",
        highlight: "had been presenting",
        context: "İş",
        note: "Geçmişteki bir sonucun ('was hoarse') öncesindeki kesintisiz sebep: Past Perfect Continuous.",
      },
    ],
    minimalPairs: [
      {
        title: "Sıralı iki olay (V2 + V2) vs. Önceden tamamlanmış (had + V3)",
        leftEn: "When I entered the room, the meeting started.",
        leftTr: "Odaya girdiğimde toplantı başladı. (Beni beklemişler)",
        rightEn: "When I entered the room, the meeting had already started.",
        rightTr: "Odaya girdiğimde toplantı çoktan başlamıştı. (Geç kalmışım)",
        difference:
          "Aynı 'when' bağlacı, fiilin V2 ya da 'had + V3' olmasına göre olay sırasını tamamen tersine çevirir.",
      },
    ],
  },
  "b2-02": {
    examples: [
      {
        en: "Don't call at eight tonight — I'll be putting the kids to bed.",
        tr: "Bu akşam sekizde arama — çocukları yatırıyor olacağım.",
        highlight: "I'll be putting",
        context: "Günlük",
        note: "Gelecekte kesin bir saat diliminde meşguliyeti nazikçe bildirir.",
      },
      {
        en: "By the time we turn forty, we will have paid off the mortgage completely.",
        tr: "Kırk yaşına geldiğimizde ev kredisini tamamen ödemiş olacağız.",
        highlight: "will have paid off",
        context: "Finans",
        note: "Gelecekteki bir eşikten önce bitmiş olacak büyük hedef: Future Perfect.",
      },
    ],
    minimalPairs: [
      {
        title: "O anda sürüyor (Future Cont.) vs. O ana kadar bitmiş (Future Perf.)",
        leftEn: "At five o'clock, the movers will still be loading the truck.",
        leftTr: "Saat beşte nakliyeciler hâlâ kamyonu yüklüyor olacaklar.",
        rightEn: "By five o'clock, the movers will have loaded the entire truck.",
        rightTr: "Saat beşe kadar nakliyeciler tüm kamyonu yüklemiş olacaklar.",
        difference:
          "'At 5' anın içini gösterir ('will be + V-ing'); 'By 5' son teslim sınırını çizer ('will have + V3').",
      },
    ],
  },
  "b2-03": {
    examples: [
      {
        en: "If we had backed up the server earlier, we wouldn't be rebuilding it today.",
        tr: "Sunucuyu daha erken yedekleseydik bugün yeniden kurmak zorunda kalmazdık.",
        highlight: "wouldn't be rebuilding",
        context: "Teknoloji",
        note: "Geçmişteki ihmalin bugünkü canlı sonucu: Mixed Conditional (had + V3 → wouldn't be V-ing).",
      },
      {
        en: "I wish my apartment had a little more natural light in the afternoon.",
        tr: "Keşke dairem öğleden sonraları biraz daha fazla doğal ışık alsa.",
        highlight: "wish my apartment had",
        context: "Günlük",
        note: "Şu anki durumdan duyulan keşke için 'wish + Past Simple' kullanılır.",
      },
    ],
    minimalPairs: [
      {
        title: "Şimdiye keşke ('wish + V2') vs. Geçmişe pişmanlık ('wish + had V3')",
        leftEn: "I wish I knew how to fix bike gears.",
        leftTr: "Keşke bisiklet viteslerini tamir etmeyi bilseydim. (Şu an bilmiyorum)",
        rightEn: "I wish I had brought a spare tube on that ride.",
        rightTr: "Keşke o sürüşte yanıma yedek iç lastik alsaydım. (Geçmiş pişmanlık)",
        difference:
          "Şimdiki eksiklikler için 'wish + V2', geçmişte kaçırılan fırsatlar için 'wish + had + V3' gerekir.",
      },
    ],
  },
  "b2-04": {
    examples: [
      {
        en: "The sidewalks are completely dry, so it can't have rained during the night.",
        tr: "Kaldırımlar tamamen kuru, demek ki gece yağmur yağmış olamaz.",
        highlight: "can't have rained",
        context: "Hava",
        note: "Geçmişle ilgili güçlü olumsuz çıkarım: 'mustn't have' DEĞİL, 'can't have + V3'!",
      },
      {
        en: "You should have texted me from the station — I would have picked you up.",
        tr: "İstasyondan bana mesaj atmalıydın — gelip seni alırdım.",
        highlight: "should have texted",
        context: "Diyalog",
        note: "'should have + V3' geçmişte yapılmamış ama yapılması iyi olacak eylemi anlatır.",
      },
    ],
    minimalPairs: [
      {
        title: "Güçlü çıkarım ('must have') vs. Zayıf ihtimal ('might have')",
        leftEn: "She left her coat here; she must have rushed out in a hurry.",
        leftTr: "Montunu burada bırakmış; kesin telaşla dışarı fırlamış olmalı. (%95)",
        rightEn: "She didn't answer; she might have put her phone on silent.",
        rightTr: "Cevap vermedi; telefonunu sessize almış olabilir. (%40)",
        difference:
          "Güçlü fiziksel kanıt varsa 'must have + V3', yalnızca tahminde bulunuyorsan 'might / could have + V3' seçilir.",
      },
    ],
  },
  "b2-05": {
    examples: [
      {
        en: "The recruiter asked whether I would be open to relocating to Boston.",
        tr: "İşe alım uzmanı Boston'a taşınmaya sıcak bakıp bakmayacağımı sordu.",
        highlight: "asked whether",
        context: "İş",
        note: "Dolaylı soruda soru devrikliği kaybolur; düz 'özne + fiil' sırası gelir.",
      },
      {
        en: "We're having the kitchen cabinets repainted before putting the house on the market.",
        tr: "Evi satışa çıkarmadan önce mutfak dolaplarını yeniden boyatıyoruz.",
        highlight: "having the kitchen cabinets repainted",
        context: "Günlük",
        note: "Ettirgen çatı (Causative): 'have + nesne + V3' (başkasına yaptırmak).",
      },
    ],
    minimalPairs: [
      {
        title: "Kendi yapma vs. Profesyonele yaptırma (Causative)",
        leftEn: "I fixed the cracked screen on my tablet over the weekend.",
        leftTr: "Hafta sonu tabletimin çatlak ekranını kendim tamir ettim.",
        rightEn: "I had the cracked screen on my tablet replaced at a repair shop.",
        rightTr: "Tabletimin çatlak ekranını bir tamircide değiştirdim (değiştirttim).",
        difference:
          "İşi kendi elinle yaptıysan normal fiil; ücretle/başkasına yaptırdıysan 'have/get + nesne + V3' kullan.",
      },
    ],
  },
  "c1-01": {
    examples: [
      {
        en: "Not only did the redesign cut page load time in half, but it also lifted sign-ups.",
        tr: "Yeniden tasarım yalnızca sayfa yüklenme süresini yarıya indirmekle kalmadı, kayıtları da artırdı.",
        highlight: "Not only did",
        context: "İş",
        note: "'Not only' başa gelince ilk cümlecik soru gibi devrilir ('did + özne + V1').",
      },
      {
        en: "Under no circumstances should you share your recovery codes over email.",
        tr: "Hiçbir koşulda kurtarma kodlarınızı e-posta üzerinden paylaşmamalısınız.",
        highlight: "Under no circumstances should",
        context: "Teknoloji",
        note: "Kesin kural ve güvenlik uyarılarında yüksek etkili negatif devrik yapı.",
      },
    ],
    minimalPairs: [
      {
        title: "Düz anlatım vs. Negatif devrik vurgu (Little did...)",
        leftEn: "We didn't realize how fast the wildfire would spread.",
        leftTr: "Orman yangınının ne kadar hızlı yayılacağını fark etmemiştik.",
        rightEn: "Little did we realize how fast the wildfire would spread.",
        rightTr: "Orman yangınının ne kadar hızlı yayılacağından hiç haberimiz yoktu.",
        difference:
          "'Little did + özne + realize/know' anlatıma dramatik farkındalık ve gazetecilik gücü katar.",
      },
    ],
  },
  "c1-02": {
    examples: [
      {
        en: "What sets this espresso grinder apart is its near-silent motor.",
        tr: "Bu espresso öğütücüsünü diğerlerinden ayıran şey neredeyse sessiz motorudur.",
        highlight: "What sets this espresso grinder apart is",
        context: "Ürün",
        note: "Wh-cleft ('What ... is') dinleyicinin dikkatini cümlenin sonundaki kilit özelliğe kilitler.",
      },
      {
        en: "All we asked for was a realistic timeline before signing the contract.",
        tr: "Sözleşmeyi imzalamadan önce tek istediğimiz gerçekçi bir takvimdi.",
        highlight: "All we asked for was",
        context: "İş",
        note: "'All + özne + fiil + is/was' makul bir sınırı vurgulamanın en doğal yoludur.",
      },
    ],
    minimalPairs: [
      {
        title: "Kimi vurguladığını değiştiren It-cleft",
        leftEn: "It was Maya who spotted the billing error before launch.",
        leftTr: "Lansmandan önce fatura hatasını fark eden Maya'ydı. (Kişi odaklı)",
        rightEn: "It was the billing error that delayed the launch by two days.",
        rightTr: "Lansmanı iki gün erteleyen şey fatura hatasıydı. (Sebep odaklı)",
        difference:
          "It-cleft cümlenin hangi parçasını merkeze almak istersen onu 'It is/was ... who/that' içine alır.",
      },
    ],
  },
  "c1-03": {
    examples: [
      {
        en: "Having reviewed all three bids, the committee awarded the contract to a local firm.",
        tr: "Üç teklifi de inceledikten sonra komite ihaleyi yerel bir firmaya verdi.",
        highlight: "Having reviewed",
        context: "İş",
        note: "'Having + V3' yan eylemin ana eylemden önce tamamlandığını ekonomik biçimde verir.",
      },
      {
        en: "Built in 1924, the brick warehouse now houses an architecture studio.",
        tr: "1924'te inşa edilen tuğla depo artık bir mimarlık stüdyosuna ev sahipliği yapıyor.",
        highlight: "Built in 1924,",
        context: "Kültür",
        note: "Edilgen ortaç ('V3') 'Which was built...' fazlalığını zarifçe kısaltır.",
      },
    ],
    minimalPairs: [
      {
        title: "Etken ortaç ('V-ing') vs. Edilgen ortaç ('V3')",
        leftEn: "Fearing another storm, residents boarded up their windows.",
        leftTr: "Yeni bir fırtınadan korkan mahalle sakinleri pencerelerini tahtayla kapladı.",
        rightEn: "Damaged by the storm, the coastal road remained closed for days.",
        rightTr: "Fırtınadan zarar gören kıyı yolu günlerce kapalı kaldı.",
        difference:
          "Ana özne işi YAPIYORSA 'V-ing' ('Fearing'), işten ETKİLENİYORSA 'V3' ('Damaged') kullanılır.",
      },
    ],
  },
  "c1-04": {
    examples: [
      {
        en: "Should you encounter any issues at check-in, call our 24-hour desk directly.",
        tr: "Girişte herhangi bir sorunla karşılaşırsanız doğrudan 24 saat açık bankomuzu arayın.",
        highlight: "Should you encounter",
        context: "Resmî",
        note: "Devrik First Conditional ('Should + özne + V1') resmî yazışmalarda 'If you should...' yerine geçer.",
      },
      {
        en: "The audit panel recommended that every vendor disclose its sub-suppliers.",
        tr: "Denetim kurulu her tedarikçinin alt tedarikçilerini açıklamasını tavsiye etti.",
        highlight: "disclose",
        context: "Akademik",
        note: "Amerikan İngilizcesinde mandative subjunctive çok yaygındır: 'every vendor' tekil olsa bile fiil yalın ('disclose') kalır!",
      },
    ],
    minimalPairs: [
      {
        title: "Normal koşul ('If we had') vs. Zarif devrik koşul ('Had we')",
        leftEn: "If we had tested the battery in freezing weather, we'd have caught the flaw.",
        leftTr: "Pili dondurucu havada test etseydik kusuru yakalardık.",
        rightEn: "Had we tested the battery in freezing weather, we'd have caught the flaw.",
        rightTr: "Pili dondurucu havada test etmiş olsaydık kusuru yakalardık.",
        difference:
          "'If' düşüp 'Had' başa geçtiğinde anlam aynı kalır ama ton akademik ve üst düzey profesyonelliğe yükselir.",
      },
    ],
  },
  "c1-05": {
    examples: [
      {
        en: "Early sleep disruption is widely thought to impair long-term memory consolidation.",
        tr: "Erken uyku bozukluğunun uzun süreli bellek pekiştirmesini zayıflattığı yaygın biçimde düşünülüyor.",
        highlight: "is widely thought to",
        context: "Akademik",
        note: "Kişisiz aktarım ('is thought/believed to') bilimsel iddiayı kanıt sınırında tutar.",
      },
      {
        en: "Remote onboarding tends to work best when new hires are paired with a peer mentor.",
        tr: "Uzaktan uyum süreci, yeni çalışanlar bir akran mentorla eşleştirildiğinde en iyi sonucu verme eğilimindedir.",
        highlight: "tends to",
        context: "İş",
        note: "'tend to' aşırı genelleme ('always') yerine ölçülü, ikna edici üslup (hedging) kurar.",
      },
    ],
    minimalPairs: [
      {
        title: "Keskin genelleme vs. Akademik ölçülülük (Hedging)",
        leftEn: "Higher transit fares always reduce weekday ridership.",
        leftTr: "Daha yüksek toplu taşıma ücretleri hafta içi yolcu sayısını her zaman düşürür.",
        rightEn: "Higher transit fares appear to reduce weekday ridership in mid-sized cities.",
        rightTr: "Daha yüksek toplu taşıma ücretleri orta ölçekli şehirlerde hafta içi yolcu sayısını düşürüyor gibi görünüyor.",
        difference:
          "'appear to / tend to / is likely to' akademik ve iş raporlarında savunulabilir, profesyonel dil yaratır.",
      },
    ],
  },
  "c2-01": {
    examples: [
      {
        en: "We promised to publish the raw data once verified, and we intend to do so.",
        tr: "Ham veriyi doğrulandıktan sonra yayımlayacağımıza söz verdik ve bunu yapmaya niyetliyiz.",
        highlight: "do so",
        context: "Resmî",
        note: "'do so' tüm önceki fiil öbeğini ('publish the raw data') tekrarsız taşır.",
      },
      {
        en: "Are the flights likely to be delayed again? — I certainly hope not.",
        tr: "Uçuşların yine gecikmesi muhtemel mi? — Kesinlikle umarım öyle olmaz.",
        highlight: "hope not",
        context: "Diyalog",
        note: "'I hope not' tüm olumsuz yan cümleyi iki kelimede doğalca karşılar.",
      },
    ],
    minimalPairs: [
      {
        title: "Tekrarlı cümle vs. Doğal eksiltme (Ellipsis)",
        leftEn: "If it is possible, please submit the slides before noon, and if it is not possible, let us know.",
        leftTr: "Mümkünse slaytları öğleden önce gönderin, mümkün değilse bize bildirin.",
        rightEn: "If possible, please submit the slides before noon; if not, let us know.",
        rightTr: "Mümkünse slaytları öğleden önce gönderin; değilse bize bildirin.",
        difference:
          "Tekrar eden 'it is' öbeklerini atmak cümleyi ağır değil, akıcı ve ana dil ritminde yapar.",
      },
    ],
  },
  "c2-02": {
    examples: [
      {
        en: "The study relied on a modest sample size, albeit one carefully balanced by age.",
        tr: "Çalışma, yaşa göre özenle dengelenmiş olsa da mütevazı bir örneklem büyüklüğüne dayandı.",
        highlight: "albeit",
        context: "Akademik",
        note: "'albeit' ('...olsa da') tam bir cümle yerine sıfat/isim öbeği bağlar.",
      },
      {
        en: "The city expanded dedicated bike lanes, thereby cutting downtown congestion noticeably.",
        tr: "Şehir ayrılmış bisiklet şeritlerini genişletti, böylece şehir merkezi trafiğini belirgin biçimde azalttı.",
        highlight: "thereby cutting",
        context: "Gazetecilik",
        note: "'thereby + V-ing' önceki kararın doğrudan sonucunu tek akışta bağlar.",
      },
    ],
    minimalPairs: [
      {
        title: "Eşzamanlı zıtlık ('whereas') vs. Beklenmedik engel ('nonetheless')",
        leftEn: "Solar costs fell sharply, whereas grid storage remained expensive.",
        leftTr: "Güneş enerjisi maliyetleri sert düştü, oysa şebeke depolaması pahalı kaldı.",
        rightEn: "Grid storage remained expensive; nonetheless, utilities kept expanding capacity.",
        rightTr: "Şebeke depolaması pahalı kaldı; buna rağmen kurumlar kapasiteyi artırmayı sürdürdü.",
        difference:
          "'whereas' iki olguyu yan yana kıyaslar; 'nonetheless' engele rağmen devam eden sonucu bağlar.",
      },
    ],
  },
  "c2-03": {
    examples: [
      {
        en: "The gradual erosion of coastal wetlands threatens regional flood resilience.",
        tr: "Kıyı sulak alanlarının kademeli aşınması bölgesel sel dayanıklılığını tehdit ediyor.",
        highlight: "The gradual erosion of",
        context: "Akademik",
        note: "'erode → erosion' isimleştirmesi (nominalization) nesnel, yoğun akademik üslup üretir.",
      },
      {
        en: "Public libraries remain vital spaces for the unemployed and older adults alike.",
        tr: "Halk kütüphaneleri hem işsizler hem de yaşlı yetişkinler için hayati alanlar olmayı sürdürüyor.",
        highlight: "the unemployed",
        context: "Gazetecilik",
        note: "'the + sıfat' ('the unemployed / the elderly') tüm bir toplumsal grubu çoğul olarak ifade eder.",
      },
    ],
    minimalPairs: [
      {
        title: "Kurum amacı (artikelsiz) vs. Fiziksel bina ('the')",
        leftEn: "My nephew starts college in Boston this September.",
        leftTr: "Yeğenim bu eylülde Boston'da üniversiteye (eğitime) başlıyor.",
        rightEn: "We toured the college campus during our trip to Boston.",
        rightTr: "Boston gezimizde üniversite kampüsünü gezdik. (Belirli yer)",
        difference:
          "Amerikan İngilizcesinde kurumun asli amacı için artikelsiz ('in school / start college'), somut mekân için 'the' kullanılır.",
      },
    ],
  },
  "c2-04": {
    examples: [
      {
        en: "Since we're already downtown, we might as well pick up the dry cleaning now.",
        tr: "Hazır şehir merkezindeyken kuru temizlemeyi de şimdi alsak fena olmaz.",
        highlight: "might as well",
        context: "Diyalog",
        note: "'might as well' ('hazır fırsat varken bari yapalım') günlük Amerikan İngilizcesinde çok sık geçer.",
      },
      {
        en: "I couldn't help noticing that the second draft reads far more smoothly.",
        tr: "İkinci taslağın çok daha akıcı okunduğunu fark etmeden edemedim.",
        highlight: "couldn't help noticing",
        context: "İş",
        note: "'can't / couldn't help + V-ing' elde olmadan yapılan doğal tepkiyi incelikle verir.",
      },
    ],
    minimalPairs: [
      {
        title: "Güçlü olasılık ('may well') vs. Pratik öneri ('may as well')",
        leftEn: "The new transit line may well double downtown foot traffic.",
        leftTr: "Yeni raylı hat şehir merkezi yaya trafiğini pekâlâ ikiye katlayabilir.",
        rightEn: "The bus is twenty minutes away; we may as well walk.",
        rightTr: "Otobüsün gelmesine yirmi dakika var; bari yürüyelim.",
        difference:
          "'may well' yüksek ihtimal vurgular; 'may/might as well' mevcut şartlarda mantıklı alternatif önerir.",
      },
    ],
  },
  "c2-05": {
    examples: [
      {
        en: "Much as I admire the minimalist layout, the charts still need clearer labels.",
        tr: "Minimalist yerleşimi ne kadar takdir etsem de grafiklerin hâlâ daha net etiketlere ihtiyacı var.",
        highlight: "Much as I admire",
        context: "İş",
        note: "'Much as + özne + fiil' diplomatik itiraz kurmanın en zarif C2 yoludur.",
      },
      {
        en: "Such was the demand for the acoustic concert that tickets vanished in four minutes.",
        tr: "Akustik konsere talep öyle yoğundu ki biletler dört dakikada tükendi.",
        highlight: "Such was the demand",
        context: "Gazetecilik",
        note: "'Such + be + isim + that' sebep-sonuç şiddetini edebi ve vurucu biçimde öne çeker.",
      },
    ],
    minimalPairs: [
      {
        title: "Sıradan bağlaç ('Although') vs. Yüksek üslup devriği ('Try as...')",
        leftEn: "Although he tried hard, he couldn't recall the password.",
        leftTr: "Ne kadar uğraşsa da şifreyi hatırlayamadı.",
        rightEn: "Try as he might, he couldn't recall the password.",
        rightTr: "Ne kadar çabalarsa çabalasın şifreyi bir türlü hatırlayamadı.",
        difference:
          "'Try as + özne + might' (veya 'Hard as he tried') çabanın yoğunluğunu anlatan kalıplaşmış C2 sözdizimidir.",
      },
    ],
  },
};
