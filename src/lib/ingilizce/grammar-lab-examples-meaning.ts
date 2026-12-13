import type { GrammarPatternExample } from "./grammar-lab-types";

export interface MeaningFirstExampleSet {
  sideA: GrammarPatternExample[];
  sideB: GrammarPatternExample[];
}

/**
 * Önce Anlam Farkı, Sonra Adı (24 keşif çifti × 8 örnek = 192 hazır bağlamlı cümle).
 * Cevap açıldıktan sonra kullanıcı Cümle A veya Cümle B kartına tıklayarak
 * ilgili yapının 4 ek örneğini sesli dinleyip kıyaslayabilir.
 */
export const MEANING_FIRST_EXAMPLES: Record<string, MeaningFirstExampleSet> = {
  // ================= A1 =================
  "mf-a1-01": {
    sideA: [
      {
        en: "We adopted a rescued puppy from the neighborhood shelter.",
        tr: "Mahalle barınağından kurtarılmış bir yavru köpek sahiplendik.",
        highlight: "a rescued puppy",
        contextTr: "Günlük",
        noteTr: "Dinleyiciye ilk kez tanıtılan herhangi bir varlık.",
      },
      {
        en: "She ordered a fresh croissant and a black coffee.",
        tr: "Taze bir kruvasan ve sade bir kahve sipariş etti.",
        highlight: "a fresh croissant",
        contextTr: "Kafe",
      },
      {
        en: "There is a quiet park behind the public library.",
        tr: "Halk kütüphanesinin arkasında sakin bir park var.",
        highlight: "a quiet park",
        contextTr: "Şehir",
      },
      {
        en: "He bought a silver watch for his father's birthday.",
        tr: "Babasının doğum günü için gümüş bir saat aldı.",
        highlight: "a silver watch",
        contextTr: "Alışveriş",
      },
    ],
    sideB: [
      {
        en: "The puppy we adopted last week already knows its name.",
        tr: "Geçen hafta sahiplendiğimiz o yavru köpek şimdiden adını biliyor.",
        highlight: "The puppy",
        contextTr: "Günlük",
        noteTr: "Konuşan ve dinleyenin bildiği belirli varlık.",
      },
      {
        en: "Did you enjoy the croissant from that corner bakery?",
        tr: "Köşedeki fırından aldığın o kruvasanı beğendin mi?",
        highlight: "the croissant",
        contextTr: "Kafe",
      },
      {
        en: "The park behind the library closes at sunset.",
        tr: "Kütüphanenin arkasındaki o park gün batımında kapanıyor.",
        highlight: "The park",
        contextTr: "Şehir",
      },
      {
        en: "Please put the watch back inside its velvet box.",
        tr: "Lütfen o saati kadife kutusunun içine geri koy.",
        highlight: "the watch",
        contextTr: "Ev",
      },
    ],
  },
  "mf-a1-02": {
    sideA: [
      {
        en: "My brother teaches mathematics at a high school in Bursa.",
        tr: "Erkek kardeşim Bursa'daki bir lisede matematik öğretmenliği yapıyor.",
        highlight: "teaches",
        contextTr: "Meslek",
        noteTr: "Kalıcı meslek ve düzenli yaşam biçimi.",
      },
      {
        en: "Water boils at one hundred degrees Celsius at sea level.",
        tr: "Su deniz seviyesinde yüz santigrat derecede kaynar.",
        highlight: "boils",
        contextTr: "Bilim",
      },
      {
        en: "Our neighbors walk their golden retriever every morning.",
        tr: "Komşularımız her sabah golden retriever köpeklerini gezdirir.",
        highlight: "walk",
        contextTr: "Rutin",
      },
      {
        en: "This bakery opens at six o'clock six days a week.",
        tr: "Bu fırın haftanın altı günü saat altıda açılır.",
        highlight: "opens",
        contextTr: "Şehir",
      },
    ],
    sideB: [
      {
        en: "My brother is teaching an online workshop this week.",
        tr: "Erkek kardeşim bu hafta çevrim içi bir atölye veriyor.",
        highlight: "is teaching",
        contextTr: "Geçici",
        noteTr: "Yalnızca bu haftaya özgü geçici bir çalışma.",
      },
      {
        en: "Look, the kettle is boiling — let's brew the tea.",
        tr: "Bak, su ısıtıcısı kaynıyor — haydi çayı demleyelim.",
        highlight: "is boiling",
        contextTr: "Mutfak",
      },
      {
        en: "I am staying with my aunt until my apartment is painted.",
        tr: "Dairem boyanana kadar geçici olarak teyzemde kalıyorum.",
        highlight: "am staying",
        contextTr: "Ev",
      },
      {
        en: "The museum is hosting a temporary photography exhibition this month.",
        tr: "Müze bu ay geçici bir fotoğraf sergisine ev sahipliği yapıyor.",
        highlight: "is hosting",
        contextTr: "Kültür",
      },
    ],
  },
  "mf-a1-03": {
    sideA: [
      {
        en: "The children are excited about tomorrow's ferry trip.",
        tr: "Çocuklar yarınki vapur gezisi için heyecanlı.",
        highlight: "are excited",
        contextTr: "Duygu",
        noteTr: "Sıfat anlatırken özne ile sıfat arasına be (am/is/are) girer.",
      },
      {
        en: "My cousin is a civil engineer in Ankara.",
        tr: "Kuzenim Ankara'da bir inşaat mühendisi.",
        highlight: "is a civil engineer",
        contextTr: "Meslek",
      },
      {
        en: "The olive oil is on the top shelf of the pantry.",
        tr: "Zeytinyağı kilerin en üst rafında.",
        highlight: "is on",
        contextTr: "Ev",
      },
      {
        en: "We are ready to leave whenever you finish.",
        tr: "Sen ne zaman bitirirsen çıkmaya hazırız.",
        highlight: "are ready",
        contextTr: "Günlük",
      },
    ],
    sideB: [
      {
        en: "The children wake up early on school days.",
        tr: "Çocuklar okul günleri erken uyanır.",
        highlight: "wake up",
        contextTr: "Rutin",
        noteTr: "Eylem fiili varsa önüne am/is/are eklenmez.",
      },
      {
        en: "My cousin designs earthquake-resistant bridges.",
        tr: "Kuzenim depreme dayanıklı köprüler tasarlar.",
        highlight: "designs",
        contextTr: "İş",
      },
      {
        en: "They cook fresh vegetables with local olive oil.",
        tr: "Taze sebzeleri yöresel zeytinyağıyla pişirirler.",
        highlight: "cook",
        contextTr: "Mutfak",
      },
      {
        en: "We leave the house before seven every weekday.",
        tr: "Hafta içi her gün yediden önce evden çıkarız.",
        highlight: "leave",
        contextTr: "Günlük",
      },
    ],
  },
  "mf-a1-04": {
    sideA: [
      {
        en: "Bicycles reduce air pollution in crowded cities.",
        tr: "Bisikletler kalabalık şehirlerde hava kirliliğini azaltır.",
        highlight: "Bicycles",
        contextTr: "Genel",
        noteTr: "Tüm bisiklet türünü genel olarak anlatırken the kullanılmaz.",
      },
      {
        en: "Elephants have remarkable long-term memory.",
        tr: "Fillerin olağanüstü bir uzun süreli belleği vardır.",
        highlight: "Elephants",
        contextTr: "Doğa",
      },
      {
        en: "Fresh tomatoes taste much sweeter in summer.",
        tr: "Taze domatesler yazın çok daha tatlı olur.",
        highlight: "Fresh tomatoes",
        contextTr: "Yemek",
      },
      {
        en: "Children learn new languages faster through play.",
        tr: "Çocuklar yeni dilleri oyun yoluyla daha hızlı öğrenir.",
        highlight: "Children",
        contextTr: "Eğitim",
      },
    ],
    sideB: [
      {
        en: "The bicycles parked outside the café belong to our cycling club.",
        tr: "Kafenin dışına park edilmiş bisikletler bizim bisiklet kulübümüze ait.",
        highlight: "The bicycles",
        contextTr: "Belirli",
        noteTr: "Belirli bir grubu sınırlandırdığımız için the gerekir.",
      },
      {
        en: "The elephants we saw in the documentary migrated across the valley.",
        tr: "Belgeselde gördüğümüz filler vadi boyunca göç etti.",
        highlight: "The elephants",
        contextTr: "Medya",
      },
      {
        en: "The tomatoes from your garden are already ripe.",
        tr: "Senin bahçendeki domatesler şimdiden olgunlaşmış.",
        highlight: "The tomatoes",
        contextTr: "Mutfak",
      },
      {
        en: "The children in the front row asked thoughtful questions.",
        tr: "Ön sıradaki çocuklar incelikli sorular sordu.",
        highlight: "The children",
        contextTr: "Okul",
      },
    ],
  },

  // ================= A2 =================
  "mf-a2-01": {
    sideA: [
      {
        en: "Oh, the phone is ringing — I'll answer it right now.",
        tr: "A, telefon çalıyor — hemen ben açayım.",
        highlight: "I'll answer",
        contextTr: "Anlık",
        noteTr: "Konuşma anında doğan anlık karar ve yardım teklifi.",
      },
      {
        en: "You look freezing; I'll make you a hot ginger tea.",
        tr: "Çok üşümüş görünüyorsun; sana sıcak bir zencefil çayı yapayım.",
        highlight: "I'll make",
        contextTr: "Ev",
      },
      {
        en: "I forgot my charger! No problem, I'll lend you mine.",
        tr: "Şarj aletimi unuttum! Sorun değil, benimkini ödünç vereyim.",
        highlight: "I'll lend",
        contextTr: "Ofis",
      },
      {
        en: "Don't worry about the address; I'll text you the pin.",
        tr: "Adres için endişelenme; sana konumu mesaj atarım.",
        highlight: "I'll text",
        contextTr: "Günlük",
      },
    ],
    sideB: [
      {
        en: "We're going to renovate the kitchen next spring.",
        tr: "Gelecek bahar mutfağı yenileyeceğiz.",
        highlight: "going to renovate",
        contextTr: "Plan",
        noteTr: "Konuşmadan önce verilmiş karar ve niyet.",
      },
      {
        en: "She's going to enroll in a pottery class after work.",
        tr: "İş çıkışı seramik kursuna yazılacak.",
        highlight: "going to enroll",
        contextTr: "Hobi",
      },
      {
        en: "They're going to drive along the Aegean coast in July.",
        tr: "Temmuzda Ege kıyısı boyunca arabayla gezecekler.",
        highlight: "going to drive",
        contextTr: "Tatil",
      },
      {
        en: "I'm going to back up all my photos tonight.",
        tr: "Bu akşam tüm fotoğraflarımı yedekleyeceğim.",
        highlight: "going to back up",
        contextTr: "Teknoloji",
      },
    ],
  },
  "mf-a2-02": {
    sideA: [
      {
        en: "Visitors mustn't use flash photography inside the museum.",
        tr: "Ziyaretçilerin müze içinde flaşlı fotoğraf çekmesi kesinlikle yasaktır.",
        highlight: "mustn't use",
        contextTr: "Yasak",
        noteTr: "mustn't = kesin kural veya yasak.",
      },
      {
        en: "You mustn't share your banking password with anyone.",
        tr: "Banka şifreni kimseyle paylaşmamalısın (kesin yasak).",
        highlight: "mustn't share",
        contextTr: "Güvenlik",
      },
      {
        en: "Patients mustn't eat anything twelve hours before the blood test.",
        tr: "Hastalar kan testinden on iki saat önce hiçbir şey yememelidir.",
        highlight: "mustn't eat",
        contextTr: "Sağlık",
      },
      {
        en: "Passengers mustn't leave luggage unattended in the terminal.",
        tr: "Yolcular terminalde bagajlarını gözetimsiz bırakmamalıdır.",
        highlight: "mustn't leave",
        contextTr: "Seyahat",
      },
    ],
    sideB: [
      {
        en: "You don't have to wear a tie at our Friday meetings.",
        tr: "Cuma toplantılarımızda kravat takmak zorunda değilsin.",
        highlight: "don't have to wear",
        contextTr: "Serbest",
        noteTr: "don't have to = zorunlu değil, istersen yapabilirsin.",
      },
      {
        en: "She doesn't have to cook tonight; we ordered pide.",
        tr: "Bu akşam yemek yapmak zorunda değil; pide söyledik.",
        highlight: "doesn't have to cook",
        contextTr: "Ev",
      },
      {
        en: "Students don't have to buy the printed book if they prefer the e-book.",
        tr: "Öğrenciler e-kitabı tercih ederse basılı kitabı almak zorunda değil.",
        highlight: "don't have to buy",
        contextTr: "Okul",
      },
      {
        en: "You don't have to rush — the movie starts in forty minutes.",
        tr: "Acele etmek zorunda değilsin — film kırk dakika sonra başlıyor.",
        highlight: "don't have to rush",
        contextTr: "Günlük",
      },
    ],
  },
  "mf-a2-03": {
    sideA: [
      {
        en: "Selin is a very patient listener.",
        tr: "Selin çok sabırlı bir dinleyicidir (kalıcı kişilik).",
        highlight: "is a very patient",
        contextTr: "Karakter",
        noteTr: "Kalıcı özellikler yalın am/is/are ile ifade edilir.",
      },
      {
        en: "Our cat is normally shy around guests.",
        tr: "Kedimiz misafirlerin yanında normalde çekingendir.",
        highlight: "is normally shy",
        contextTr: "Ev",
      },
      {
        en: "My manager is always fair during performance reviews.",
        tr: "Yöneticim performans değerlendirmelerinde her zaman adildir.",
        highlight: "is always fair",
        contextTr: "İş",
      },
      {
        en: "He is generous with his time whenever friends need help.",
        tr: "Arkadaşları yardıma ihtiyaç duyduğunda zamanı konusunda cömerttir.",
        highlight: "is generous",
        contextTr: "Sosyal",
      },
    ],
    sideB: [
      {
        en: "Why are you being so impatient with the waiter tonight?",
        tr: "Bu akşam garsona karşı neden bu kadar sabırsız davranıyorsun?",
        highlight: "are you being so impatient",
        contextTr: "Anlık Tavır",
        noteTr: "Geçici, o ana özgü bilinçli davranış.",
      },
      {
        en: "Stop it — you're being deliberately stubborn about a tiny detail.",
        tr: "Bırak artık — küçücük bir detay için bilerek inatçılık ediyorsun.",
        highlight: "being deliberately stubborn",
        contextTr: "Tartışma",
      },
      {
        en: "He is being remarkably cooperative today, which surprises everyone.",
        tr: "Bugün olağanüstü derecede iş birliğine açık davranıyor, bu da herkesi şaşırtıyor.",
        highlight: "is being remarkably cooperative",
        contextTr: "Ofis",
      },
      {
        en: "The kids are being unusually quiet in the living room.",
        tr: "Çocuklar salonda alışılmadık derecede sessiz duruyorlar.",
        highlight: "are being unusually quiet",
        contextTr: "Ev",
      },
    ],
  },
  "mf-a2-04": {
    sideA: [
      {
        en: "When the teacher entered the room, the students stood up.",
        tr: "Öğretmen sınıfa girince öğrenciler ayağa kalktı.",
        highlight: "entered ... stood up",
        contextTr: "Ardışık",
        noteTr: "Birinci olay oldu, hemen ardından ikinci olay gerçekleşti.",
      },
      {
        en: "When I pressed send, the confirmation email appeared.",
        tr: "Gönder'e bastığımda onay e-postası göründü.",
        highlight: "pressed ... appeared",
        contextTr: "Teknoloji",
      },
      {
        en: "When the rain stopped, we walked down to the harbor.",
        tr: "Yağmur durunca limana doğru yürüdük.",
        highlight: "stopped ... walked",
        contextTr: "Seyahat",
      },
      {
        en: "When she opened the window, fresh pine air filled the cabin.",
        tr: "Pencereyi açınca kulübeyi taze çam havası doldurdu.",
        highlight: "opened ... filled",
        contextTr: "Doğa",
      },
    ],
    sideB: [
      {
        en: "When the teacher entered, the students had already finished the quiz.",
        tr: "Öğretmen girdiğinde öğrenciler sınavı çoktan bitirmişti.",
        highlight: "had already finished",
        contextTr: "Önceki Geçmiş",
        noteTr: "had + V3 olayın diğer geçmiş eylemden daha önce tamamlandığını gösterir.",
      },
      {
        en: "By the time we reached the bakery, all the warm simits had sold out.",
        tr: "Fırına vardığımızda sıcak simitlerin tamamı çoktan tükenmişti.",
        highlight: "had sold out",
        contextTr: "Günlük",
      },
      {
        en: "She recognized the melody immediately because she had heard it as a child.",
        tr: "Melodiyi hemen tanıdı çünkü onu çocukken duymuştu.",
        highlight: "had heard",
        contextTr: "Anı",
      },
      {
        en: "I couldn't log in because I had forgotten to update my password.",
        tr: "Giriş yapamadım çünkü şifremi güncellemeyi unutmuştum.",
        highlight: "had forgotten",
        contextTr: "İş",
      },
    ],
  },

  // ================= B1 =================
  "mf-b1-01": {
    sideA: [
      {
        en: "She worked at a publishing house for four years before moving abroad.",
        tr: "Yurt dışına taşınmadan önce dört yıl bir yayınevinde çalıştı (o iş bitti).",
        highlight: "worked",
        contextTr: "Kapalı Geçmiş",
        noteTr: "Past Simple: süresi bitmiş, bugüne uzanmayan dönem.",
      },
      {
        en: "I played the cello throughout university.",
        tr: "Üniversite boyunca çello çaldım (artık o dönem kapandı).",
        highlight: "played",
        contextTr: "Eğitim",
      },
      {
        en: "We owned a red bicycle shop in Kadıköy during the nineties.",
        tr: "Doksanlarda Kadıköy'de kırmızı bir bisiklet dükkânımız vardı.",
        highlight: "owned",
        contextTr: "Geçmiş",
      },
      {
        en: "He studied architecture in Milan for three semesters.",
        tr: "Milano'da üç dönem mimarlık okudu (tamamlandı).",
        highlight: "studied",
        contextTr: "Kariyer",
      },
    ],
    sideB: [
      {
        en: "She has worked at this publishing house for four years.",
        tr: "Dört yıldır bu yayınevinde çalışıyor (hâlâ burada).",
        highlight: "has worked",
        contextTr: "Devam Eden",
        noteTr: "Present Perfect: geçmişte başlayıp bugüne uzanan canlı köprü.",
      },
      {
        en: "I have played the cello since I was twelve.",
        tr: "On iki yaşımdan beri çello çalıyorum (hâlâ çalıyorum).",
        highlight: "have played",
        contextTr: "Müzik",
      },
      {
        en: "We have owned this family bakery for nearly thirty years.",
        tr: "Yaklaşık otuz yıldır bu aile fırınının sahibiyiz.",
        highlight: "have owned",
        contextTr: "İş",
      },
      {
        en: "He has lived near the coast ever since he retired.",
        tr: "Emekli olduğundan beri sahil yakınında yaşıyor.",
        highlight: "has lived",
        contextTr: "Yaşam",
      },
    ],
  },
  "mf-b1-02": {
    sideA: [
      {
        en: "I stopped checking work emails after nine in the evening.",
        tr: "Akşam dokuzdan sonra iş e-postalarına bakmayı bıraktım.",
        highlight: "stopped checking",
        contextTr: "Bırakmak",
        noteTr: "stop + V-ing = yapılan bir alışkanlığı sonlandırmak.",
      },
      {
        en: "They stopped buying plastic bottles once they installed a filter.",
        tr: "Filtre taktırdıktan sonra plastik şişe almayı bıraktılar.",
        highlight: "stopped buying",
        contextTr: "Çevre",
      },
      {
        en: "The baby finally stopped crying when we played soft piano music.",
        tr: "Hafif piyano müziği açtığımızda bebek sonunda ağlamayı kesti.",
        highlight: "stopped crying",
        contextTr: "Ev",
      },
      {
        en: "He stopped eating refined sugar three months ago.",
        tr: "Üç ay önce rafine şeker yemeyi bıraktı.",
        highlight: "stopped eating",
        contextTr: "Sağlık",
      },
    ],
    sideB: [
      {
        en: "We stopped to buy fresh peaches from a roadside stand.",
        tr: "Yol kenarındaki bir tezgahtan taze şeftali almak için durduk.",
        highlight: "stopped to buy",
        contextTr: "Amaç",
        noteTr: "stop + to V1 = başka bir işi yapmak amacıyla duraklamak.",
      },
      {
        en: "She stopped to tie her shoelace before crossing the street.",
        tr: "Karşıya geçmeden önce ayakkabı bağcığını bağlamak için durdu.",
        highlight: "stopped to tie",
        contextTr: "Günlük",
      },
      {
        en: "On the hike, we stopped to admire the view over the canyon.",
        tr: "Yürüyüşte kanyon manzarasını seyretmek için durduk.",
        highlight: "stopped to admire",
        contextTr: "Doğa",
      },
      {
        en: "The cyclist stopped to check his tire pressure.",
        tr: "Bisikletçi lastik basıncını kontrol etmek için durdu.",
        highlight: "stopped to check",
        contextTr: "Spor",
      },
    ],
  },
  "mf-b1-03": {
    sideA: [
      {
        en: "If the traffic clears up, we will arrive before dinner.",
        tr: "Trafik açılırsa akşam yemeğinden önce varacağız (gerçek olasılık).",
        highlight: "clears up ... will arrive",
        contextTr: "Gerçek Plan",
        noteTr: "Type 1: gerçekleşmesi muhtemel gelecek koşulu.",
      },
      {
        en: "If you leave the dough in a warm spot, it will rise faster.",
        tr: "Hamuru ılık bir yerde bırakırsan daha hızlı kabarır.",
        highlight: "leave ... will rise",
        contextTr: "Mutfak",
      },
      {
        en: "If she passes the final interview, she will start in September.",
        tr: "Son mülakatı geçerse eylülde işe başlayacak.",
        highlight: "passes ... will start",
        contextTr: "Kariyer",
      },
      {
        en: "If we book tonight, we will get a twenty percent discount.",
        tr: "Bu akşam rezervasyon yaparsak yüzde yirmi indirim alacağız.",
        highlight: "book ... will get",
        contextTr: "Seyahat",
      },
    ],
    sideB: [
      {
        en: "If I spoke fluent Japanese, I would apply for that Tokyo fellowship.",
        tr: "Akıcı Japonca konuşsaydım o Tokyo bursuna başvururdum (şu an konuşmuyorum).",
        highlight: "spoke ... would apply",
        contextTr: "Hayali",
        noteTr: "Type 2: şu an gerçek olmayan varsayımsal senaryo.",
      },
      {
        en: "If our office were closer to the metro, fewer people would drive.",
        tr: "Ofisimiz metroya daha yakın olsaydı daha az kişi araba kullanırdı.",
        highlight: "were ... would drive",
        contextTr: "İş",
      },
      {
        en: "If we had a larger balcony, we would grow herbs and cherry tomatoes.",
        tr: "Daha büyük bir balkonumuz olsaydı otlar ve çeri domates yetiştirirdik.",
        highlight: "had ... would grow",
        contextTr: "Ev",
      },
      {
        en: "What would you build if you had an extra free day every week?",
        tr: "Her hafta fazladan boş bir günün olsaydı ne üretirdin?",
        highlight: "would you build ... had",
        contextTr: "Sohbet",
      },
    ],
  },
  "mf-b1-04": {
    sideA: [
      {
        en: "I painted the bedroom walls myself over the weekend.",
        tr: "Hafta sonu yatak odası duvarlarını kendim boyadım.",
        highlight: "painted the bedroom walls",
        contextTr: "Kendim",
        noteTr: "Etken cümle: işi özne bizzat yapar.",
      },
      {
        en: "She washed her car in the driveway on Sunday morning.",
        tr: "Pazar sabahı arabasını garaj yolunda kendisi yıkadı.",
        highlight: "washed her car",
        contextTr: "Günlük",
      },
      {
        en: "We translated the short brochure into Spanish ourselves.",
        tr: "Kısa broşürü İspanyolcaya kendimiz çevirdik.",
        highlight: "translated the short brochure",
        contextTr: "İş",
      },
      {
        en: "He trimmed the garden hedge before the storm arrived.",
        tr: "Fırtına gelmeden önce bahçe çitini kendisi budadı.",
        highlight: "trimmed the garden hedge",
        contextTr: "Ev",
      },
    ],
    sideB: [
      {
        en: "We had the bedroom walls painted by a local decorator.",
        tr: "Yatak odası duvarlarını yerel bir ustaya boyattık.",
        highlight: "had the bedroom walls painted",
        contextTr: "Ettirgen",
        noteTr: "have/get + nesne + V3 = işi bir uzmana/başkasına yaptırmak.",
      },
      {
        en: "She gets her winter coat dry-cleaned every November.",
        tr: "Her kasım kışlık paltosunu kuru temizlemeye verip temizletir.",
        highlight: "gets her winter coat dry-cleaned",
        contextTr: "Günlük",
      },
      {
        en: "We are having the legal contract reviewed by an attorney.",
        tr: "Yasal sözleşmeyi bir avukata inceletiyoruz.",
        highlight: "having the legal contract reviewed",
        contextTr: "İş",
      },
      {
        en: "You should have your eyes checked if headaches keep returning.",
        tr: "Baş ağrıları sürüyorsa gözlerini muayene ettirmelisin.",
        highlight: "have your eyes checked",
        contextTr: "Sağlık",
      },
    ],
  },

  // ================= B2 =================
  "mf-b2-01": {
    sideA: [
      {
        en: "We had to reschedule the surgery due to a power outage.",
        tr: "Elektrik kesintisi yüzünden ameliyatı ertelemek zorunda kaldık.",
        highlight: "had to reschedule",
        contextTr: "Zorunluluk",
        noteTr: "Geçmişte zorunluluk her zaman had to ile ifade edilir.",
      },
      {
        en: "He had to renew his passport before applying for the visa.",
        tr: "Vizeye başvurmadan önce pasaportunu yenilemek zorunda kaldı.",
        highlight: "had to renew",
        contextTr: "Seyahat",
      },
      {
        en: "The team had to rewrite the opening chapter in two days.",
        tr: "Ekip açılış bölümünü iki günde yeniden yazmak zorunda kaldı.",
        highlight: "had to rewrite",
        contextTr: "İş",
      },
      {
        en: "I had to take a taxi because the last tram had already passed.",
        tr: "Son tramvay çoktan geçtiği için taksiye binmek zorunda kaldım.",
        highlight: "had to take",
        contextTr: "Şehir",
      },
    ],
    sideB: [
      {
        en: "The streets are soaking wet — it must have rained heavily overnight.",
        tr: "Sokaklar sırılsıklam — gece şiddetli yağmur yağmış olmalı.",
        highlight: "must have rained",
        contextTr: "Çıkarım",
        noteTr: "must have + V3 = eldeki kanıttan yapılan güçlü geçmiş tahmini.",
      },
      {
        en: "You must have worked nonstop to finish that model by dawn.",
        tr: "O maketi şafağa kadar bitirmek için durmaksızın çalışmış olmalısın.",
        highlight: "must have worked",
        contextTr: "Tasarım",
      },
      {
        en: "Her phone went straight to voicemail; she must have boarded the plane.",
        tr: "Telefonu doğrudan telesekretere düştü; uçağa binmiş olmalı.",
        highlight: "must have boarded",
        contextTr: "Seyahat",
      },
      {
        en: "Someone must have left the freezer door slightly open.",
        tr: "Birisi dondurucu kapağını hafif aralık bırakmış olmalı.",
        highlight: "must have left",
        contextTr: "Ev",
      },
    ],
  },
  "mf-b2-02": {
    sideA: [
      {
        en: "Passengers who hold flexible tickets may change seats for free.",
        tr: "Esnek bileti olan yolcular (sadece o grup) koltuklarını ücretsiz değiştirebilir.",
        highlight: "who hold flexible tickets",
        contextTr: "Tanımlayıcı",
        noteTr: "Virgülsüz yapı hangi gruptan söz edildiğini daraltır.",
      },
      {
        en: "The café that roasts its own beans is always packed on Sundays.",
        tr: "Kendi çekirdeklerini kavuran kafe pazarları hep doludur.",
        highlight: "that roasts its own beans",
        contextTr: "Şehir",
      },
      {
        en: "Students whose essays arrive late lose ten points.",
        tr: "Denemeleri geç gelen öğrenciler on puan kaybeder.",
        highlight: "whose essays arrive late",
        contextTr: "Akademik",
      },
      {
        en: "Is this the architect who restored the stone library?",
        tr: "Taş kütüphaneyi restore eden mimar bu mu?",
        highlight: "who restored the stone library",
        contextTr: "Kültür",
      },
    ],
    sideB: [
      {
        en: "My grandfather, who grew up near the Black Sea, still sails every summer.",
        tr: "Karadeniz yakınında büyümüş olan dedem her yaz hâlâ yelken açar.",
        highlight: ", who grew up near the Black Sea,",
        contextTr: "Ek Bilgi",
        noteTr: "Virgüller arası atılsa bile cümlenin ana kimliği değişmez; that kullanılamaz.",
      },
      {
        en: "The new ferry terminal, which opened in May, saves twenty minutes.",
        tr: "Mayısta açılan yeni vapur iskelesi yirmi dakika kazandırıyor.",
        highlight: ", which opened in May,",
        contextTr: "Şehir",
      },
      {
        en: "Our lead chemist, whose paper won an award, will speak at noon.",
        tr: "Makalesi ödül alan baş kimyagerimiz öğlen konuşacak.",
        highlight: ", whose paper won an award,",
        contextTr: "Bilim",
      },
      {
        en: "Izmir, where I spent my twenties, has transformed dramatically.",
        tr: "Yirmili yaşlarımı geçirdiğim İzmir büyük ölçüde değişti.",
        highlight: ", where I spent my twenties,",
        contextTr: "Yaşam",
      },
    ],
  },
  "mf-b2-03": {
    sideA: [
      {
        en: "I didn't need to wake up early because the morning class was canceled.",
        tr: "Sabah dersi iptal edildiği için erken kalkmam gerekmedi (ve kalkmadım).",
        highlight: "didn't need to wake up",
        contextTr: "Yapılmadı",
        noteTr: "Gerekmediğini baştan biliyorduk, eylem yapılmadı.",
      },
      {
        en: "We didn't need to rent a car; the island buses ran every ten minutes.",
        tr: "Araba kiralamamıza gerek kalmadı; ada otobüsleri on dakikada bir geçti.",
        highlight: "didn't need to rent",
        contextTr: "Seyahat",
      },
      {
        en: "She didn't need to pay a deposit because she was an existing member.",
        tr: "Mevcut üye olduğu için depozito ödemesi gerekmedi.",
        highlight: "didn't need to pay",
        contextTr: "Hizmet",
      },
      {
        en: "They didn't need to carry umbrellas once the sky cleared.",
        tr: "Gökyüzü açılınca şemsiye taşımaları gerekmedi.",
        highlight: "didn't need to carry",
        contextTr: "Günlük",
      },
    ],
    sideB: [
      {
        en: "You needn't have brought dessert — we already baked two tarts!",
        tr: "Boşuna tatlı getirmişsin — biz zaten iki tart pişirdik!",
        highlight: "needn't have brought",
        contextTr: "Boşuna Yapıldı",
        noteTr: "needn't have + V3 = eylem yapıldı ama sonradan gereksiz olduğu anlaşıldı.",
      },
      {
        en: "We needn't have hurried so much; the ferry was delayed by an hour.",
        tr: "Boşuna bu kadar acele etmişiz; vapur bir saat gecikti.",
        highlight: "needn't have hurried",
        contextTr: "Seyahat",
      },
      {
        en: "He needn't have rewritten the whole report — only page three had a typo.",
        tr: "Bütün raporu boşuna baştan yazmış — yalnızca üçüncü sayfada yazım hatası vardı.",
        highlight: "needn't have rewritten",
        contextTr: "İş",
      },
      {
        en: "I needn't have worried about the presentation; the client loved it.",
        tr: "Sunum için boşuna endişelenmişim; müşteri bayıldı.",
        highlight: "needn't have worried",
        contextTr: "Kariyer",
      },
    ],
  },
  "mf-b2-04": {
    sideA: [
      {
        en: "She deeply regrets turning down the scholarship in Vienna.",
        tr: "Viyana'daki bursu reddettiğine derin bir pişmanlık duyuyor.",
        highlight: "regrets turning down",
        contextTr: "Geçmiş Pişmanlık",
        noteTr: "regret + V-ing = geçmişte yapılmış bir şeyden pişman olmak.",
      },
      {
        en: "I regret not learning to swim when I was younger.",
        tr: "Daha gençken yüzmeyi öğrenmediğime pişmanım.",
        highlight: "regret not learning",
        contextTr: "Yaşam",
      },
      {
        en: "He regretted speaking so harshly during the team debrief.",
        tr: "Ekip değerlendirmesinde bu kadar sert konuştuğuna pişman oldu.",
        highlight: "regretted speaking",
        contextTr: "İş",
      },
      {
        en: "Do you ever regret selling your grandfather's vinyl collection?",
        tr: "Dedenin plak koleksiyonunu sattığına hiç pişman oluyor musun?",
        highlight: "regret selling",
        contextTr: "Sohbet",
      },
    ],
    sideB: [
      {
        en: "We regret to announce that tonight's open-air concert is postponed.",
        tr: "Bu akşamki açık hava konserinin ertelendiğini üzülerek duyururuz.",
        highlight: "regret to announce",
        contextTr: "Resmî Duyuru",
        noteTr: "regret + to say/inform/announce = şimdi verilecek kötü haber kalıbı.",
      },
      {
        en: "I regret to tell you that your application was not shortlisted.",
        tr: "Başvurunuzun ön listeye alınmadığını üzülerek bildirmek isterim.",
        highlight: "regret to tell",
        contextTr: "İK",
      },
      {
        en: "The airline regrets to inform passengers of a ninety-minute delay.",
        tr: "Hava yolu yolculara doksan dakikalık gecikmeyi üzülerek bildirir.",
        highlight: "regrets to inform",
        contextTr: "Seyahat",
      },
      {
        en: "I regret to say that we cannot extend the deadline any further.",
        tr: "Üzülerek söylemeliyim ki son teslim tarihini daha fazla uzatamıyoruz.",
        highlight: "regret to say",
        contextTr: "İş",
      },
    ],
  },

  // ================= C1 =================
  "mf-c1-01": {
    sideA: [
      {
        en: "The marketing intern suggested the winning tagline.",
        tr: "Kazanan sloganı pazarlama stajyeri önerdi (tarafsız bilgi).",
        highlight: "The marketing intern suggested",
        contextTr: "Düz Anlatım",
        noteTr: "Standart özne-fiil-nesne akışı; özel bir zıtlık vurgusu yok.",
      },
      {
        en: "Poor ventilation caused the condensation on the glass roof.",
        tr: "Cam tavandaki yoğuşmaya yetersiz havalandırma sebep oldu.",
        highlight: "Poor ventilation caused",
        contextTr: "Teknik",
      },
      {
        en: "We met our co-founder during a train strike in Munich.",
        tr: "Kurucu ortağımızla Münih'teki bir tren grevi sırasında tanıştık.",
        highlight: "We met",
        contextTr: "Hikâye",
      },
      {
        en: "Only the final paragraph needs stronger empirical support.",
        tr: "Yalnızca son paragrafın daha güçlü ampirik desteğe ihtiyacı var.",
        highlight: "Only the final paragraph",
        contextTr: "Akademik",
      },
    ],
    sideB: [
      {
        en: "It was the marketing intern who suggested the winning tagline.",
        tr: "Kazanan sloganı öneren (direktör değil) pazarlama stajyeriydi.",
        highlight: "It was the marketing intern who",
        contextTr: "Spot Işığı",
        noteTr: "It-cleft tek bir öğeyi öne çıkarıp karşıt varsayımı düzeltir.",
      },
      {
        en: "It was poor ventilation, not a roof leak, that caused the condensation.",
        tr: "Yoğuşmaya yol açan çatı sızıntısı değil, yetersiz havalandırmaydı.",
        highlight: "It was poor ventilation",
        contextTr: "Teknik",
      },
      {
        en: "It was during a train strike in Munich that we met our co-founder.",
        tr: "Kurucu ortağımızla tanıştığımız an tam da Münih'teki o tren grevi sırasındaydı.",
        highlight: "It was during a train strike",
        contextTr: "Hikâye",
      },
      {
        en: "It is the final paragraph that needs stronger empirical support.",
        tr: "Daha güçlü ampirik desteğe ihtiyaç duyan kısım özellikle son paragraftır.",
        highlight: "It is the final paragraph that",
        contextTr: "Akademik",
      },
    ],
  },
  "mf-c1-02": {
    sideA: [
      {
        en: "I would rather walk along the pier than sit in traffic.",
        tr: "Trafikte oturmaktansa iskele boyunca yürümeyi tercih ederim.",
        highlight: "would rather walk",
        contextTr: "Kendi Tercihim",
        noteTr: "Özne aynıysa would rather + yalın fiil (V1).",
      },
      {
        en: "She would rather not discuss salary figures in an open hallway.",
        tr: "Açık koridorda maaş rakamlarını konuşmamayı tercih eder.",
        highlight: "would rather not discuss",
        contextTr: "İş",
      },
      {
        en: "We would rather take the early ferry and have breakfast on the island.",
        tr: "Erken vapura binip kahvaltıyı adada yapmayı tercih ederiz.",
        highlight: "would rather take",
        contextTr: "Hafta Sonu",
      },
      {
        en: "I'd rather read the original paper than rely on a summary.",
        tr: "Özete güvenmektense özgün makaleyi okumayı tercih ederim.",
        highlight: "rather read",
        contextTr: "Akademik",
      },
    ],
    sideB: [
      {
        en: "I would rather you told me honestly if the schedule is unrealistic.",
        tr: "Takvim gerçekçi değilse bunu bana dürüstçe söylemeni tercih ederim.",
        highlight: "you told",
        contextTr: "Başka Özne",
        noteTr: "Başka birinden tercih belirtirken would rather + özne + V2 (Unreal Past).",
      },
      {
        en: "She would rather the guests didn't wear shoes on the wool rug.",
        tr: "Misafirlerin yün halının üzerinde ayakkabı giymemesini tercih eder.",
        highlight: "the guests didn't wear",
        contextTr: "Ev",
      },
      {
        en: "We'd rather he sent the draft before Friday afternoon.",
        tr: "Taslağı cuma öğleden önceden önce göndermesini tercih ederiz.",
        highlight: "he sent",
        contextTr: "Ofis",
      },
      {
        en: "Would you rather we met at the studio instead of the café?",
        tr: "Kafe yerine stüdyoda buluşmamızı mı tercih ederdin?",
        highlight: "we met",
        contextTr: "Randevu",
      },
    ],
  },
  "mf-c1-03": {
    sideA: [
      {
        en: "The new battery chemistry is expected to double the driving range.",
        tr: "Yeni batarya kimyasının sürüş menzilini iki katına çıkarması bekleniyor.",
        highlight: "to double",
        contextTr: "Güncel / Gelecek",
        noteTr: "to + V1 mevcut özelliği veya beklenen durumu anlatır.",
      },
      {
        en: "That quiet harbor town is thought to attract thousands of botanists.",
        tr: "O sakin liman kasabasının binlerce botanikçiyi çektiği düşünülüyor.",
        highlight: "to attract",
        contextTr: "Basın",
      },
      {
        en: "The director is rumored to be preparing a minimalist stage play.",
        tr: "Yönetmenin minimalist bir sahne oyunu hazırladığı söyleniyor.",
        highlight: "to be preparing",
        contextTr: "Kültür",
      },
      {
        en: "These mineral springs are known to contain trace lithium.",
        tr: "Bu şifalı kaynakların eser miktarda lityum içerdiği biliniyor.",
        highlight: "to contain",
        contextTr: "Bilim",
      },
    ],
    sideB: [
      {
        en: "The sunken vessel is thought to have carried amphorae from Rhodes.",
        tr: "Batık geminin Rodos'tan amfora taşımış olduğu düşünülüyor.",
        highlight: "to have carried",
        contextTr: "Geçmiş Eylem",
        noteTr: "to have (been) + V3 ana bildirimden daha önce olmuş olayı anlatır.",
      },
      {
        en: "The medieval bridge is believed to have been rebuilt twice after floods.",
        tr: "Orta Çağ köprüsünün sellerden sonra iki kez yeniden inşa edildiğine inanılıyor.",
        highlight: "to have been rebuilt",
        contextTr: "Tarih",
      },
      {
        en: "Several confidential files are alleged to have been leaked last autumn.",
        tr: "Bazı gizli dosyaların geçen sonbahar sızdırıldığı iddia ediliyor.",
        highlight: "to have been leaked",
        contextTr: "Hukuk",
      },
      {
        en: "The comet is estimated to have passed closest to Earth in 1842.",
        tr: "Kuyruklu yıldızın Dünya'ya en yakın 1842'de geçtiği tahmin ediliyor.",
        highlight: "to have passed",
        contextTr: "Astronomi",
      },
    ],
  },
  "mf-c1-04": {
    sideA: [
      {
        en: "If we had booked earlier, we would have paid half the price.",
        tr: "Daha erken rezervasyon yapsaydık yarı fiyatını ödemiş olurduk (geçmişte bitti).",
        highlight: "would have paid",
        contextTr: "Type 3 (Geçmiş)",
        noteTr: "Hem koşul hem sonuç geçmişte kapandı.",
      },
      {
        en: "If he had checked the brake fluid, the car wouldn't have stalled on the hill.",
        tr: "Fren hidroliğini kontrol etseydi araba yokuşta durmazdı.",
        highlight: "wouldn't have stalled",
        contextTr: "Trafik",
      },
      {
        en: "If she had caught the early shuttle, she would have met the keynote speaker.",
        tr: "Erken servise yetişseydi açılış konuşmacısıyla tanışmış olurdu.",
        highlight: "would have met",
        contextTr: "Konferans",
      },
      {
        en: "If they had saved a backup, they wouldn't have lost those studio recordings.",
        tr: "Yedek alsalardı o stüdyo kayıtlarını kaybetmemiş olurlardı.",
        highlight: "wouldn't have lost",
        contextTr: "Müzik",
      },
    ],
    sideB: [
      {
        en: "If I had slept properly last night, I wouldn't feel so foggy now.",
        tr: "Dün gece düzgün uyusaydım şu an kendimi bu kadar bulanık hissetmezdim.",
        highlight: "wouldn't feel ... now",
        contextTr: "Mixed (Bugün)",
        noteTr: "Geçmişteki kararın/olayın ŞU ANKİ sonucunu anlatır.",
      },
      {
        en: "If she had studied medicine, she would be a surgeon today.",
        tr: "Tıp okusaydı bugün bir cerrah olurdu.",
        highlight: "would be ... today",
        contextTr: "Kariyer",
      },
      {
        en: "If we hadn't planted those olive trees in 2010, this courtyard would have no shade now.",
        tr: "2010'da o zeytin ağaçlarını dikmeseydik bu avlunun şimdi hiç gölgesi olmazdı.",
        highlight: "would have no shade now",
        contextTr: "Yaşam",
      },
      {
        en: "If you had taken my map, we wouldn't be lost in the forest right now.",
        tr: "Haritamı alsaydın şu an ormanda kaybolmuş olmazdık.",
        highlight: "wouldn't be lost ... right now",
        contextTr: "Doğa",
      },
    ],
  },

  // ================= C2 =================
  "mf-c2-01": {
    sideA: [
      {
        en: "This quiet coastal rail line may well become the region's busiest route.",
        tr: "Bu sakin kıyı demir yolu pekâlâ bölgenin en yoğun hattı hâline gelebilir.",
        highlight: "may well",
        contextTr: "Güçlü Olasılık",
        noteTr: "may well = büyük olasılıkla, pekâlâ.",
      },
      {
        en: "Her critique may well reshape how the committee evaluates grant proposals.",
        tr: "Onun eleştirisi komitenin hibe tekliflerini değerlendirme biçimini pekâlâ değiştirebilir.",
        highlight: "may well",
        contextTr: "Akademik",
      },
      {
        en: "You may well be right about the timing of the rate cut.",
        tr: "Faiz indiriminin zamanlaması konusunda pekâlâ haklı olabilirsin.",
        highlight: "may well",
        contextTr: "Ekonomi",
      },
      {
        en: "The restored theater may well sell out its entire autumn season.",
        tr: "Restore edilen tiyatro tüm sonbahar sezonunun biletlerini pekâlâ tüketebilir.",
        highlight: "may well",
        contextTr: "Kültür",
      },
    ],
    sideB: [
      {
        en: "Since the museum is closed for repairs, we may as well explore the botanical garden.",
        tr: "Müze onarım yüzünden kapalı olduğuna göre bari botanik bahçesini gezelim.",
        highlight: "may as well",
        contextTr: "Bari Yapalım",
        noteTr: "may as well = başka iyi seçenek yok, madem öyle bari.",
      },
      {
        en: "The rain shows no sign of stopping; you may as well stay for dinner.",
        tr: "Yağmurun durmaya niyeti yok; bari akşam yemeğine kal.",
        highlight: "may as well",
        contextTr: "Misafirlik",
      },
      {
        en: "We are already halfway up the hill, so we might as well climb to the lighthouse.",
        tr: "Tepenin yarısına gelmişiz bile, bari deniz fenerine kadar tırmanalım.",
        highlight: "might as well",
        contextTr: "Gezi",
      },
      {
        en: "If nobody else is using the spare monitor, I may as well set it up at my desk.",
        tr: "Yedek monitörü başka kimse kullanmıyorsa bari kendi masama kurayım.",
        highlight: "may as well",
        contextTr: "Ofis",
      },
    ],
  },
  "mf-c2-02": {
    sideA: [
      {
        en: "After the cycling accident, he was taken straight to hospital.",
        tr: "Bisiklet kazasından sonra doğrudan hastaneye (tedavi için) kaldırıldı.",
        highlight: "to hospital",
        contextTr: "Asli Amaç",
        noteTr: "Artikelsiz kullanım kişinin kurumun asli rolünde (hasta/öğrenci/mahkûm) olduğunu belirtir.",
      },
      {
        en: "Both twins start school in September.",
        tr: "İkizlerin ikisi de eylülde okula (öğrenci olarak) başlıyor.",
        highlight: "start school",
        contextTr: "Eğitim",
      },
      {
        en: "She studied comparative literature at university before becoming an editor.",
        tr: "Editör olmadan önce üniversitede karşılaştırmalı edebiyat okudu.",
        highlight: "at university",
        contextTr: "Kariyer",
      },
      {
        en: "Exhausted from the flight, they went straight to bed.",
        tr: "Uçuştan bitkin düşmüş hâlde doğruca yatmaya gittiler.",
        highlight: "to bed",
        contextTr: "Günlük",
      },
    ],
    sideB: [
      {
        en: "I stopped by the hospital to drop off fresh fruit for my uncle.",
        tr: "Amcama taze meyve bırakmak için hastaneye (binaya, ziyaretçi olarak) uğradım.",
        highlight: "the hospital",
        contextTr: "Fiziksel Bina",
        noteTr: "the kullanıldığında asli rol değil fiziksel mekân/ziyaret kastedilir.",
      },
      {
        en: "The electrician is coming to the school tomorrow to inspect the wiring.",
        tr: "Elektrikçi yarın tesisatı incelemek için okula (binaya) geliyor.",
        highlight: "the school",
        contextTr: "İş",
      },
      {
        en: "We walked past the university on our way to the book fair.",
        tr: "Kitap fuarına giderken üniversitenin (kampüs binasının) önünden geçtik.",
        highlight: "the university",
        contextTr: "Şehir",
      },
      {
        en: "Don't leave your wet coat on the bed!",
        tr: "Islak paltonu yatağın (mobilyanın) üzerine bırakma!",
        highlight: "the bed",
        contextTr: "Ev",
      },
    ],
  },
  "mf-c2-03": {
    sideA: [
      {
        en: "Had the pilot delayed takeoff by five minutes, they would have hit the storm.",
        tr: "Pilot kalkışı beş dakika geciktirseydi fırtınaya yakalanacaklardı (geçmiş).",
        highlight: "Had the pilot delayed",
        contextTr: "Geçmiş Devrik",
        noteTr: "Had + özne + V3 = If + özne + had + V3 (Type 3 devrik biçimi).",
      },
      {
        en: "Had I known you were in town, I would have cleared my afternoon.",
        tr: "Şehirde olduğunu bilseydim öğleden sonramı boşaltırdım.",
        highlight: "Had I known",
        contextTr: "Sosyal",
      },
      {
        en: "Had the council approved the tramway in 2015, congestion would be lighter today.",
        tr: "Meclis tramvayı 2015'te onaylasaydı trafik bugün daha hafif olurdu.",
        highlight: "Had the council approved",
        contextTr: "Şehir",
      },
      {
        en: "Had she not preserved those notebooks, the poet's early drafts would have vanished.",
        tr: "O defterleri saklamasaydı şairin ilk taslakları yok olup giderdi.",
        highlight: "Had she not preserved",
        contextTr: "Edebiyat",
      },
    ],
    sideB: [
      {
        en: "Were the supplier to miss another shipment, we would switch vendors.",
        tr: "Tedarikçi bir sevkiyat daha kaçıracak olsa satıcı değiştiririz (uzak olasılık).",
        highlight: "Were the supplier to miss",
        contextTr: "Gelecek Devrik",
        noteTr: "Were + özne + to V1 = resmî ve düşük olasılıklı gelecek varsayımı.",
      },
      {
        en: "Were you to reconsider the role, the studio would still welcome you.",
        tr: "Rolü yeniden düşünecek olsan stüdyo seni hâlâ memnuniyetle karşılar.",
        highlight: "Were you to reconsider",
        contextTr: "Kariyer",
      },
      {
        en: "Were the bridge to close for maintenance, ferries would run nonstop.",
        tr: "Köprü bakım için kapanacak olsa vapurlar aralıksız çalışır.",
        highlight: "Were the bridge to close",
        contextTr: "Ulaşım",
      },
      {
        en: "Were this experiment to succeed, desalination costs could drop sharply.",
        tr: "Bu deney başarıya ulaşacak olsa su arıtma maliyetleri keskin biçimde düşebilir.",
        highlight: "Were this experiment to succeed",
        contextTr: "Bilim",
      },
    ],
  },
  "mf-c2-04": {
    sideA: [
      {
        en: "We have never seen such rapid recovery after an economic shock.",
        tr: "Ekonomik bir şoktan sonra hiç bu kadar hızlı toparlanma görmedik (düz).",
        highlight: "We have never seen",
        contextTr: "Düz Sıralama",
        noteTr: "Günlük ve tarafsız cümle dizilimi.",
      },
      {
        en: "She not only led the research but also built the prototype.",
        tr: "Yalnızca araştırmaya liderlik etmekle kalmadı, prototipi de yaptı.",
        highlight: "She not only led",
        contextTr: "İş",
      },
      {
        en: "The neighbors little realized how historic the wooden house was.",
        tr: "Komşular ahşap evin ne kadar tarihi olduğunu pek fark etmemişti.",
        highlight: "The neighbors little realized",
        contextTr: "Hikâye",
      },
      {
        en: "You should on no account share unverified patient records.",
        tr: "Doğrulanmamış hasta kayıtlarını hiçbir koşulda paylaşmamalısın.",
        highlight: "should on no account",
        contextTr: "Etik",
      },
    ],
    sideB: [
      {
        en: "Never have we seen such rapid recovery after an economic shock.",
        tr: "Ekonomik bir şoktan sonra böylesi hızlı bir toparlanmayı asla görmedik (devrik vurgu).",
        highlight: "Never have we seen",
        contextTr: "Devrik Vurgu",
        noteTr: "Olumsuz/kısıtlayıcı zarf başta → yardımcı fiil + özne düzeni.",
      },
      {
        en: "Not only did she lead the research, but she also built the prototype.",
        tr: "Araştırmaya liderlik etmekle kalmayıp prototipi de bizzat inşa etti.",
        highlight: "Not only did she lead",
        contextTr: "Resmî",
      },
      {
        en: "Little did the neighbors realize how historic the wooden house was.",
        tr: "Komşular o ahşap evin ne denli tarihi olduğundan hiç haberdar değildi.",
        highlight: "Little did the neighbors realize",
        contextTr: "Edebi",
      },
      {
        en: "On no account should you share unverified patient records.",
        tr: "Hiçbir koşulda doğrulanmamış hasta kayıtlarını paylaşmamalısınız.",
        highlight: "On no account should you",
        contextTr: "Hukuk",
      },
    ],
  },
};
