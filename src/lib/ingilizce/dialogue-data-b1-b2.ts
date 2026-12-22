import type { DialogueScenario } from "./dialogue-types";

/**
 * B1–B2 Gerçek Hayat Amerikan İngilizcesi Diyalogları (8 Senaryo)
 * Amerikan Berberi, Sit-Down Diner & Bahşiş, CVS Eczane, Havalimanı Kapısı,
 * Kiralık Daire Gezisi, Oto Servis, STAR İş Mülakatı, Araç Kiralama Bankosu.
 */
export const DIALOGUE_SCENARIOS_B1_B2: readonly DialogueScenario[] = [
  // =========================================================================
  // B1 — Orta Gerçek Hayat ABD (4 Senaryo)
  // =========================================================================
  {
    id: "dlg-b1-01",
    level: "B1",
    category: "daily",
    titleTr: "Amerikan Berberinde Saç Kesimi Tarifi",
    settingTr: "Austin · Mahalle barbershop koltuğu",
    durationSec: 46,
    defaultUserRole: "B",
    speakers: {
      A: {
        name: "Devon",
        roleTr: "Berber",
        gender: "M",
        preferredVoiceId: "en_US-ryan-medium",
      },
      B: {
        name: "Chris",
        roleTr: "Müşteri",
        gender: "M",
        preferredVoiceId: "en_US-joe-medium",
      },
    },
    turns: [
      {
        id: "dlg-b1-01-t1",
        speaker: "A",
        en: "Hey man, hop in the chair! What are we doing for you today?",
        tr: "Selam dostum, buyur otur koltuğa! Bugün nasıl bir kesim yapıyoruz?",
        breathGroups: ["Hey man, hop in the chair!", "What are we doing for you today?"],
        keyExpression: {
          en: "hop in the chair",
          tr: "koltuğa buyur otur",
        },
      },
      {
        id: "dlg-b1-01-t2",
        speaker: "B",
        en: "Hey Devon! I'm thinking a clean mid-fade on the sides, starting around a two, and just take about an inch off the top.",
        tr: "Selam Devon! Yanlara iki numaradan başlayan temiz bir orta fade düşündüm, üstten de yaklaşık iki buçuk santim alsak yeter.",
        breathGroups: [
          "Hey Devon!",
          "I'm thinking a clean mid-fade on the sides,",
          "starting around a two,",
          "and just take about an inch off the top.",
        ],
        keyExpression: {
          en: "a mid-fade on the sides / take an inch off the top",
          tr: "yanlara orta kademeli geçiş / üstten bir parmak kısalt",
        },
      },
      {
        id: "dlg-b1-01-t3",
        speaker: "A",
        en: "Got you. Do you usually push the top forward, or part it to the side?",
        tr: "Anladım. Üstü genelde öne mi tarıyorsun, yoksa yana mı ayırıyorsun?",
        breathGroups: [
          "Got you.",
          "Do you usually push the top forward,",
          "or part it to the side?",
        ],
        connectedSpeechTip: {
          written: "Got you",
          spokenHint: "got-cha",
          noteTr: "Günlük Amerikan konuşmasında 'Got you' hızlı telaffuzda 'got-cha' diye kaynaşır ve 'Anladım / Tamamdır' anlamında çok sık kullanılır.",
        },
      },
      {
        id: "dlg-b1-01-t4",
        speaker: "B",
        en: "I usually keep it messy and push it slightly to the right. And could you leave the hairline natural instead of pushing it back?",
        tr: "Genelde dağınık bırakıp hafif sağa yatırıyorum. Bir de alın çizgisini geriye çekmeden doğal bırakabilir misin?",
        breathGroups: [
          "I usually keep it messy and push it slightly to the right.",
          "And could you leave the hairline natural",
          "instead of pushing it back?",
        ],
      },
      {
        id: "dlg-b1-01-t5",
        speaker: "A",
        en: "Say no more, I'll just clean up the neck and around the ears. Want any matte clay in it before you head out?",
        tr: "Tamamdır anlaşıldı, sadece enseyi ve kulak çevresini temizleyeceğim. Çıkmadan biraz mat kil süreyim mi?",
        breathGroups: [
          "Say no more,",
          "I'll just clean up the neck and around the ears.",
          "Want any matte clay in it before you head out?",
        ],
        keyExpression: {
          en: "clean up the neck and around the ears",
          tr: "ense ve kulak çevresini toparlamak",
        },
      },
      {
        id: "dlg-b1-01-t6",
        speaker: "B",
        en: "Yeah, just a tiny bit. Oh, that looks super sharp in the mirror, man. Thanks!",
        tr: "Evet, çok azcık olsun. Oo aynada bayağı keskin ve temiz duruyor dostum. Eline sağlık!",
        breathGroups: [
          "Yeah, just a tiny bit.",
          "Oh, that looks super sharp in the mirror, man.",
          "Thanks!",
        ],
      },
    ],
    culturalNoteTr:
      "ABD'de berberler makine numarasını inç bazlı 'guard' ile konuşur: #1 çok kısa, #2 orta kısa, #3 biraz dolgun. Hizmet sonunda genellikle yüzde 20 civarı bahşiş (tip) bırakılır.",
  },
  {
    id: "dlg-b1-02",
    level: "B1",
    category: "daily",
    titleTr: "Amerikan Diner'ında Sipariş, İkram & Hesap",
    settingTr: "New Jersey · Klasik Amerikan diner masası",
    durationSec: 48,
    defaultUserRole: "B",
    speakers: {
      A: {
        name: "Lauren",
        roleTr: "Garson",
        gender: "F",
        preferredVoiceId: "en_US-lessac-medium",
      },
      B: {
        name: "Noah",
        roleTr: "Müşteri",
        gender: "M",
        preferredVoiceId: "en_US-ryan-medium",
      },
    },
    turns: [
      {
        id: "dlg-b1-02-t1",
        speaker: "A",
        en: "Hey guys, I'm Lauren, I'll be taking care of you today. Can I start you off with something to drink?",
        tr: "Selam arkadaşlar, ben Lauren, bugün masanızla ben ilgileneceğim. İçecek bir şeylerle başlayalım mı?",
        breathGroups: [
          "Hey guys, I'm Lauren,",
          "I'll be taking care of you today.",
          "Can I start you off with something to drink?",
        ],
        keyExpression: {
          en: "I'll be taking care of you today",
          tr: "Bugün masanızla ben ilgileneceğim (klasik ABD restoran açılışı)",
        },
      },
      {
        id: "dlg-b1-02-t2",
        speaker: "B",
        en: "Hey Lauren! Just two waters with lemon, and an unsweetened iced tea for me. Actually, we're ready to order too.",
        tr: "Selam Lauren! İki limonlu su, bana da şekersiz soğuk çay lütfen. Aslında yemek siparişine de hazırız.",
        breathGroups: [
          "Hey Lauren!",
          "Just two waters with lemon,",
          "and an unsweetened iced tea for me.",
          "Actually, we're ready to order too.",
        ],
      },
      {
        id: "dlg-b1-02-t3",
        speaker: "A",
        en: "Love it, go right ahead! What are we having?",
        tr: "Harika, buyurun dinliyorum! Ne alıyorsunuz?",
        breathGroups: ["Love it, go right ahead!", "What are we having?"],
      },
      {
        id: "dlg-b1-02-t4",
        speaker: "B",
        en: "I'll do the classic cheeseburger cooked medium, and could I sub the regular fries for sweet potato fries?",
        tr: "Ben orta pişmiş klasik cheeseburger alayım, normal patates yerine tatlı patates kızartması alabilir miyim?",
        breathGroups: [
          "I'll do the classic cheeseburger cooked medium,",
          "and could I sub the regular fries",
          "for sweet potato fries?",
        ],
        keyExpression: {
          en: "sub X for Y",
          tr: "menüdeki X yerine Y ile değiştirmek ('substitute' kısaltması)",
        },
      },
      {
        id: "dlg-b1-02-t5",
        speaker: "A",
        en: "Totally, that's just a two-dollar upcharge. How's everything tasting so far? Need a refill on that iced tea?",
        tr: "Tabii, sadece iki dolar farkı var. Her şey nasıl gidiyor şu ana kadar? Soğuk çayı tazeleyeyim mi?",
        breathGroups: [
          "Totally, that's just a two-dollar upcharge.",
          "How's everything tasting so far?",
          "Need a refill on that iced tea?",
        ],
        keyExpression: {
          en: "Need a refill?",
          tr: "Bardağı tazeleyeyim mi? (ABD'de su, soda ve iced tea genelde ücretsiz yenilenir)",
        },
      },
      {
        id: "dlg-b1-02-t6",
        speaker: "B",
        en: "Everything's awesome, thanks. No refill, I'm good. Whenever you get a chance, could we grab the check and split it evenly on two cards?",
        tr: "Her şey şahane, teşekkürler. Tazelemeye gerek yok, iyiyim. Müsait olduğunuzda hesabı alıp iki karta eşit bölebilir miyiz?",
        breathGroups: [
          "Everything's awesome, thanks.",
          "No refill, I'm good.",
          "Whenever you get a chance,",
          "could we grab the check and split it evenly on two cards?",
        ],
        connectedSpeechTip: {
          written: "Whenever you get a chance",
          spokenHint: "wen-ev-er ya ged-uh chance",
          noteTr: "ABD'de garsona acele ettirmeden hesap istemenin en kibar ve doğal yoludur.",
        },
        keyExpression: {
          en: "grab the check / split it evenly",
          tr: "hesabı istemek / eşit bölmek",
        },
      },
      {
        id: "dlg-b1-02-t7",
        speaker: "A",
        en: "No rush at all, I'll bring both right out with a to-go box for those extra fries.",
        tr: "Hiç acele etmeyin, kalan patatesler için paket kutusuyla ikisini de hemen getiriyorum.",
        breathGroups: [
          "No rush at all,",
          "I'll bring both right out",
          "with a to-go box for those extra fries.",
        ],
      },
    ],
    culturalNoteTr:
      "ABD'de oturulan restoranlarda hesap için 'bill' değil 'check' denir. Yemek bitmeden kalanı paket yaptırmak ('to-go box') son derece normaldir ve servis sonrası vergi öncesi tutarın yüzde 18–20'si bahşiş bırakılır.",
  },
  {
    id: "dlg-b1-03",
    level: "B1",
    category: "daily",
    titleTr: "CVS Eczanesinde Reçete & Sigorta Farkı",
    settingTr: "Boston · CVS eczane teslim bankosu",
    durationSec: 46,
    defaultUserRole: "B",
    speakers: {
      A: {
        name: "Priya",
        roleTr: "Eczacı",
        gender: "F",
        preferredVoiceId: "en_US-lessac-medium",
      },
      B: {
        name: "Daniel",
        roleTr: "Müşteri",
        gender: "M",
        preferredVoiceId: "en_US-ryan-medium",
      },
    },
    turns: [
      {
        id: "dlg-b1-03-t1",
        speaker: "A",
        en: "Hi, picking up a prescription today? What's your last name and date of birth?",
        tr: "Merhaba, bugün reçete mi teslim alıyorsunuz? Soyadınız ve doğum tarihiniz nedir?",
        breathGroups: [
          "Hi, picking up a prescription today?",
          "What's your last name and date of birth?",
        ],
        keyExpression: {
          en: "picking up a prescription",
          tr: "eczaneden reçete teslim almak",
        },
      },
      {
        id: "dlg-b1-03-t2",
        speaker: "B",
        en: "Yeah, it's Miller, M-I-L-L-E-R, and May twelfth, nineteen ninety-two. I got a text saying it's ready.",
        tr: "Evet, Miller, M-I-L-L-E-R, ve on iki Mayıs bin dokuz yüz doksan iki. Hazır olduğuna dair mesaj geldi.",
        breathGroups: [
          "Yeah, it's Miller, M-I-L-L-E-R,",
          "and May twelfth, nineteen ninety-two.",
          "I got a text saying it's ready.",
        ],
      },
      {
        id: "dlg-b1-03-t3",
        speaker: "A",
        en: "Found it right here. Looks like your insurance didn't cover the brand name, so the copay is sixty dollars.",
        tr: "Hemen burada buldum. Görünüşe göre sigortanız orijinal markayı karşılamamış, o yüzden katkı payı altmış dolar çıkıyor.",
        breathGroups: [
          "Found it right here.",
          "Looks like your insurance didn't cover the brand name,",
          "so the copay is sixty dollars.",
        ],
        keyExpression: {
          en: "copay",
          tr: "sigorta sonrası hastanın ödediği katkı payı",
        },
      },
      {
        id: "dlg-b1-03-t4",
        speaker: "B",
        en: "Whoa, sixty bucks? Is there a generic version that my plan covers instead?",
        tr: "Vay, altmış dolar mı? Sigorta planımın karşıladığı muadil bir ilaç var mı acaba?",
        breathGroups: [
          "Whoa, sixty bucks?",
          "Is there a generic version",
          "that my plan covers instead?",
        ],
        keyExpression: {
          en: "bucks / generic version",
          tr: "dolar (günlük konuşma) / eşdeğer (muadil) ilaç",
        },
      },
      {
        id: "dlg-b1-03-t5",
        speaker: "A",
        en: "Let me run the generic through your insurance real quick. Yep, that drops it all the way down to ten dollars.",
        tr: "Muadili sigortanızdan hızlıca bir geçireyim. Evet, o fiyatı direkt on dolara düşürüyor.",
        breathGroups: [
          "Let me run the generic through your insurance real quick.",
          "Yep, that drops it all the way down to ten dollars.",
        ],
        connectedSpeechTip: {
          written: "Let me",
          spokenHint: "lem-me",
          noteTr: "ABD'de neredeyse herkes 'Let me check / Let me run...' derken 'lem-me' şeklinde söyler.",
        },
      },
      {
        id: "dlg-b1-03-t6",
        speaker: "B",
        en: "Oh, huge relief! Let's definitely do the generic. Should I take it with food?",
        tr: "Oh, ne büyük rahatlama! Kesinlikle muadilini alalım. Yemekle birlikte mi içmeliyim?",
        breathGroups: [
          "Oh, huge relief!",
          "Let's definitely do the generic.",
          "Should I take it with food?",
        ],
      },
      {
        id: "dlg-b1-03-t7",
        speaker: "A",
        en: "Yep, one tablet every morning with breakfast, and finish the whole bottle even if you feel better. Just sign on the pad there.",
        tr: "Evet, her sabah kahvaltıyla bir tablet; kendinizi iyi hissetseniz bile kutuyu tamamen bitirin. Şuradaki ekrana imza atmanız yeterli.",
        breathGroups: [
          "Yep, one tablet every morning with breakfast,",
          "and finish the whole bottle even if you feel better.",
          "Just sign on the pad there.",
        ],
      },
    ],
    culturalNoteTr:
      "ABD'de CVS veya Walgreens'te ilaç teslim alırken her zaman önce soyad ve doğum tarihi sorulur. Orijinal ilaç ('brand name') pahalı çıkarsa 'Is there a generic version?' diye sormak faturayı sık sık yüzde 80 düşürür.",
  },
  {
    id: "dlg-b1-04",
    level: "B1",
    category: "travel",
    titleTr: "Havalimanı Kapısında Rötar & Aktarma Kurtarma",
    settingTr: "Atlanta Havalimanı · B14 biniş kapısı",
    durationSec: 50,
    defaultUserRole: "B",
    speakers: {
      A: {
        name: "Brenda",
        roleTr: "Kapı Görevlisi",
        gender: "F",
        preferredVoiceId: "en_US-lessac-medium",
      },
      B: {
        name: "Owen",
        roleTr: "Yolcu",
        gender: "M",
        preferredVoiceId: "en_US-ryan-medium",
      },
    },
    turns: [
      {
        id: "dlg-b1-04-t1",
        speaker: "A",
        en: "Next in line! How can I help you out?",
        tr: "Sıradaki! Size nasıl yardımcı olabilirim?",
        breathGroups: ["Next in line!", "How can I help you out?"],
      },
      {
        id: "dlg-b1-04-t2",
        speaker: "B",
        en: "Hi, I'm on the three o'clock to Dallas, and it just got pushed back an hour. I'm pretty sure I'm gonna miss my connection to Miami.",
        tr: "Merhaba, saat üçteki Dallas uçağındayım ve az önce bir saat ertelendi. Miami aktarmamı kaçıracağıma neredeyse eminim.",
        breathGroups: [
          "Hi, I'm on the three o'clock to Dallas,",
          "and it just got pushed back an hour.",
          "I'm pretty sure I'm gonna miss my connection to Miami.",
        ],
        keyExpression: {
          en: "got pushed back / miss my connection",
          tr: "rötar yemek (ertelenmek) / aktarmayı kaçırmak",
        },
      },
      {
        id: "dlg-b1-04-t3",
        speaker: "A",
        en: "Let me pull up your reservation real quick. Yeah, that's way too tight, you'd only have twelve minutes between gates.",
        tr: "Rezervasyonunuzu hızlıca açayım. Evet, bu aralık çok dar, kapılar arasında sadece on iki dakikanız kalırdı.",
        breathGroups: [
          "Let me pull up your reservation real quick.",
          "Yeah, that's way too tight,",
          "you'd only have twelve minutes between gates.",
        ],
      },
      {
        id: "dlg-b1-04-t4",
        speaker: "B",
        en: "Is there any chance you can put me on a nonstop to Miami instead?",
        tr: "Beni onun yerine direkt bir Miami uçuşuna alabilme ihtimaliniz var mı?",
        breathGroups: [
          "Is there any chance",
          "you can put me on a nonstop to Miami instead?",
        ],
        keyExpression: {
          en: "put me on a nonstop",
          tr: "beni aktarmasız (direkt) uçuşa almak",
        },
      },
      {
        id: "dlg-b1-04-t5",
        speaker: "A",
        en: "You're in luck, there's one seat left on the five-thirty nonstop out of gate Charlie nine. Want me to grab it for you?",
        tr: "Şanslısınız, C9 kapısından beş buçuktaki direkt uçuşta son bir koltuk kalmış. Sizin için kapayım mı?",
        breathGroups: [
          "You're in luck,",
          "there's one seat left on the five-thirty nonstop out of gate Charlie nine.",
          "Want me to grab it for you?",
        ],
        connectedSpeechTip: {
          written: "Want me to",
          spokenHint: "wan-me-duh",
          noteTr: "ABD'de havalimanı kapı görevlileri koltuk/bilet ayırırken 'grab it for you' ifadesini sık kullanır.",
        },
      },
      {
        id: "dlg-b1-04-t6",
        speaker: "B",
        en: "Yes, please! What about my checked bag? Will it automatically switch over?",
        tr: "Evet lütfen! Peki uçağa verdiğim bavulum ne olacak? Otomatik olarak o uçağa aktarılır mı?",
        breathGroups: [
          "Yes, please!",
          "What about my checked bag?",
          "Will it automatically switch over?",
        ],
      },
      {
        id: "dlg-b1-04-t7",
        speaker: "A",
        en: "I'm re-tagging it in the system right now, so it'll meet you in Miami. And I texted a fifteen-dollar meal voucher to your phone.",
        tr: "Sistemden etiketini şu an yeniliyorum, Miami'de sizinle buluşacak. Bir de telefonunuza on beş dolarlık yemek çeki gönderdim.",
        breathGroups: [
          "I'm re-tagging it in the system right now,",
          "so it'll meet you in Miami.",
          "And I texted a fifteen-dollar meal voucher to your phone.",
        ],
        keyExpression: {
          en: "meal voucher",
          tr: "havayolunun rötar için verdiği yemek çeki",
        },
      },
    ],
    culturalNoteTr:
      "ABD'de aktarma kaçırma riski oluştuğunda uçağın tamamen iptal olmasını beklemeden kapı görevlisine ('gate agent') gidip sakin ve nazikçe 'put me on a nonstop' istemek en hızlı çözümdür.",
  },

  // =========================================================================
  // B2 — Orta-İleri Gerçek Hayat ABD (4 Senaryo)
  // =========================================================================
  {
    id: "dlg-b2-01",
    level: "B2",
    category: "daily",
    titleTr: "Kiralık Daire Gezisi & Depozito Pazarlığı",
    settingTr: "Denver · 1+1 daire gösterimi",
    durationSec: 52,
    defaultUserRole: "B",
    speakers: {
      A: {
        name: "Grace",
        roleTr: "Emlak Danışmanı",
        gender: "F",
        preferredVoiceId: "en_US-lessac-medium",
      },
      B: {
        name: "Alex",
        roleTr: "Kiracı Adayı",
        gender: "M",
        preferredVoiceId: "en_US-ryan-medium",
      },
    },
    turns: [
      {
        id: "dlg-b2-01-t1",
        speaker: "A",
        en: "So this is the one-bedroom on the third floor. It's got south-facing windows and an in-unit washer and dryer right behind that closet.",
        tr: "İşte üçüncü kattaki bir artı bir daire burası. Güney cepheli pencereleri ve şu dolabın hemen arkasında daire içi çamaşır-kurutma makinesi var.",
        breathGroups: [
          "So this is the one-bedroom on the third floor.",
          "It's got south-facing windows",
          "and an in-unit washer and dryer right behind that closet.",
        ],
        keyExpression: {
          en: "in-unit washer and dryer",
          tr: "ortak alan yerine doğrudan dairenin içindeki çamaşır-kurutma makinesi",
        },
      },
      {
        id: "dlg-b2-01-t2",
        speaker: "B",
        en: "Oh, the natural light in here is awesome. Quick question though, what utilities are actually rolled into the rent?",
        tr: "Oo içerideki doğal ışık harika. Kısa bir soru yalnız, hangi faturalar kiraya dahil oluyor?",
        breathGroups: [
          "Oh, the natural light in here is awesome.",
          "Quick question though,",
          "what utilities are actually rolled into the rent?",
        ],
        keyExpression: {
          en: "rolled into the rent",
          tr: "kiraya dahil edilmiş olmak",
        },
      },
      {
        id: "dlg-b2-01-t3",
        speaker: "A",
        en: "Water, trash, and building maintenance are covered. You'd just set up electricity and Wi-Fi in your own name.",
        tr: "Su, çöp ve bina bakımı dahil. Sadece elektrikle interneti kendi üzerinize açtırıyorsunuz.",
        breathGroups: [
          "Water, trash, and building maintenance are covered.",
          "You'd just set up electricity and Wi-Fi in your own name.",
        ],
      },
      {
        id: "dlg-b2-01-t4",
        speaker: "B",
        en: "Makes sense. And how's the street noise at night? I work from home three days a week, so I'm on calls a lot.",
        tr: "Mantıklı. Peki gece sokak gürültüsü nasıl? Haftada üç gün evden çalışıyorum, o yüzden çok sık toplantıda oluyorum.",
        breathGroups: [
          "Makes sense.",
          "And how's the street noise at night?",
          "I work from home three days a week,",
          "so I'm on calls a lot.",
        ],
      },
      {
        id: "dlg-b2-01-t5",
        speaker: "A",
        en: "These are double-pane windows, so once they're latched it's dead quiet. You're also facing the courtyard, not the main avenue.",
        tr: "Bunlar çift camlı pencere, kilitleyince çıt çıkmıyor. Ayrıca ana caddeye değil iç avluya bakıyorsunuz.",
        breathGroups: [
          "These are double-pane windows,",
          "so once they're latched it's dead quiet.",
          "You're also facing the courtyard, not the main avenue.",
        ],
        keyExpression: {
          en: "dead quiet",
          tr: "çıt çıkmayan / aşırı sessiz",
        },
      },
      {
        id: "dlg-b2-01-t6",
        speaker: "B",
        en: "That's huge for me. If I apply today for a twelve-month lease, what do I need up front?",
        tr: "Bu benim için çok önemli. Bugün on iki aylık kontrat için başvursam peşin ne gerekiyor?",
        breathGroups: [
          "That's huge for me.",
          "If I apply today for a twelve-month lease,",
          "what do I need up front?",
        ],
        keyExpression: {
          en: "up front",
          tr: "peşin olarak / en başta",
        },
      },
      {
        id: "dlg-b2-01-t7",
        speaker: "A",
        en: "First month's rent plus a refundable security deposit equal to one month. I can email you the portal link right now if you'd like.",
        tr: "İlk ayın kirası artı bir kira tutarında iade edilebilir depozito. İsterseniz başvuru portalı bağlantısını hemen e-posta atabilirim.",
        breathGroups: [
          "First month's rent plus a refundable security deposit equal to one month.",
          "I can email you the portal link right now if you'd like.",
        ],
      },
    ],
    culturalNoteTr:
      "ABD'de kiralık ev ilanlarında '1-bedroom' (1+1) denir ve çoğu binada çamaşır odası bodrumdadır; 'in-unit washer/dryer' en aranan özelliktir. Kiraya dahil olmayan gizli kalemleri ('utilities') en başta sormak önemlidir.",
  },
  {
    id: "dlg-b2-02",
    level: "B2",
    category: "daily",
    titleTr: "Oto Serviste Fiyat Teklifi & Onay",
    settingTr: "Phoenix · Oto tamir servisi bankosu",
    durationSec: 50,
    defaultUserRole: "B",
    speakers: {
      A: {
        name: "Ray",
        roleTr: "Servis Danışmanı",
        gender: "M",
        preferredVoiceId: "en_US-ryan-medium",
      },
      B: {
        name: "Megan",
        roleTr: "Araç Sahibi",
        gender: "F",
        preferredVoiceId: "en_US-lessac-medium",
      },
    },
    turns: [
      {
        id: "dlg-b2-02-t1",
        speaker: "A",
        en: "Hey Megan, we just got your Civic up on the lift. The front brake pads are pretty much shot, and the rotors are starting to groove.",
        tr: "Selam Megan, Civic'ini az önce lifte kaldırdık. Ön fren balataları neredeyse bitmiş, disklerde de çizik oluşmaya başlamış.",
        breathGroups: [
          "Hey Megan, we just got your Civic up on the lift.",
          "The front brake pads are pretty much shot,",
          "and the rotors are starting to groove.",
        ],
        keyExpression: {
          en: "pretty much shot",
          tr: "neredeyse tamamen bitmiş / ömrünü doldurmuş",
        },
      },
      {
        id: "dlg-b2-02-t2",
        speaker: "B",
        en: "Okay, good thing I brought it in then. How much are we looking at for parts and labor?",
        tr: "Tamam, iyi ki getirmişim o zaman. Parça ve işçilik dahil toplam ne kadar tutuyor?",
        breathGroups: [
          "Okay, good thing I brought it in then.",
          "How much are we looking at for parts and labor?",
        ],
        keyExpression: {
          en: "How much are we looking at?",
          tr: "Toplam ne kadara mal oluyor?",
        },
      },
      {
        id: "dlg-b2-02-t3",
        speaker: "A",
        en: "With new ceramic pads, resurfacing the rotors, and tax, it's four twenty out the door. We also noticed your cabin air filter's super dusty.",
        tr: "Yeni seramik balata, disk tornalama ve vergi dahil her şey içinde dört yüz yirmi dolar. Bir de polen filtren bayağı tozlu, onu da fark ettik.",
        breathGroups: [
          "With new ceramic pads, resurfacing the rotors, and tax,",
          "it's four twenty out the door.",
          "We also noticed your cabin air filter's super dusty.",
        ],
        keyExpression: {
          en: "out the door",
          tr: "vergi ve işçilik dahil anahtar teslim son fiyat",
        },
      },
      {
        id: "dlg-b2-02-t4",
        speaker: "B",
        en: "I'll pass on the air filter, I can swap that myself in five minutes. Could you text me the itemized quote before you start on the brakes?",
        tr: "Polen filtresini geçelim, onu beş dakikada kendim değiştiririm. Frenlere başlamadan önce kalem kalem teklifi mesaj atabilir misin?",
        breathGroups: [
          "I'll pass on the air filter,",
          "I can swap that myself in five minutes.",
          "Could you text me the itemized quote before you start on the brakes?",
        ],
        keyExpression: {
          en: "pass on / itemized quote",
          tr: "ekstra teklifi kibarca reddetmek / kalem kalem yazılı fiyat teklifi",
        },
      },
      {
        id: "dlg-b2-02-t5",
        speaker: "A",
        en: "Totally fair, just sent it over. If you tap approve, we'll have her ready for pickup by four-thirty.",
        tr: "Çok haklısın, hemen gönderdim. Onay tuşuna basarsan dört buçuğa kadar teslim almaya hazır ederiz.",
        breathGroups: [
          "Totally fair, just sent it over.",
          "If you tap approve,",
          "we'll have her ready for pickup by four-thirty.",
        ],
      },
      {
        id: "dlg-b2-02-t6",
        speaker: "B",
        en: "Just approved it. And does that come with a warranty on the pads?",
        tr: "Az önce onayladım. Peki balatalarda garanti oluyor mu?",
        breathGroups: [
          "Just approved it.",
          "And does that come with a warranty on the pads?",
        ],
      },
      {
        id: "dlg-b2-02-t7",
        speaker: "A",
        en: "Yep, twenty-four months or twenty-four thousand miles. I'll shoot you a text as soon as the keys are up front.",
        tr: "Evet, yirmi dört ay ya da yirmi dört bin mil garantili. Anahtar resepsiyona iner inmez sana mesaj atacağım.",
        breathGroups: [
          "Yep, twenty-four months or twenty-four thousand miles.",
          "I'll shoot you a text as soon as the keys are up front.",
        ],
        keyExpression: {
          en: "shoot you a text",
          tr: "sana hemen bir mesaj atmak",
        },
      },
    ],
    culturalNoteTr:
      "ABD'de oto servislerde 'out the door' (vergi ve ekstra ücretler dahil son rakam) ve 'itemized quote' (parça-işçilik dökümü) istemek sürpriz faturayı önler. Polen filtresi gibi ek satışları ('upsell') 'I'll pass on that' diye rahatça geri çevirebilirsin.",
  },
  {
    id: "dlg-b2-03",
    level: "B2",
    category: "work",
    titleTr: "İş Mülakatında Kriz Hikâyesi (STAR Yöntemi)",
    settingTr: "San Francisco · Ürün ekibi görüntülü mülakatı",
    durationSec: 56,
    defaultUserRole: "B",
    speakers: {
      A: {
        name: "Natalie",
        roleTr: "İşe Alım Yöneticisi",
        gender: "F",
        preferredVoiceId: "en_US-lessac-medium",
      },
      B: {
        name: "Ethan",
        roleTr: "Aday",
        gender: "M",
        preferredVoiceId: "en_US-ryan-medium",
      },
    },
    turns: [
      {
        id: "dlg-b2-03-t1",
        speaker: "A",
        en: "So tell me about a time a project went sideways right before launch, and how you handled it.",
        tr: "Lansmandan hemen önce ters giden bir projeden ve bunu nasıl yönettiğinden bahseder misin?",
        breathGroups: [
          "So tell me about a time",
          "a project went sideways right before launch,",
          "and how you handled it.",
        ],
        keyExpression: {
          en: "went sideways",
          tr: "planlandığı gibi gitmemek / tersine dönmek",
        },
      },
      {
        id: "dlg-b2-03-t2",
        speaker: "B",
        en: "Sure, a great example was last fall. Three days before our mobile checkout release, QA caught a payment timeout bug on slower networks.",
        tr: "Tabii, geçen sonbahardan güzel bir örnek var. Mobil ödeme sürümüne üç gün kala QA ekibi yavaş ağlarda ödeme zaman aşımı hatası yakaladı.",
        breathGroups: [
          "Sure, a great example was last fall.",
          "Three days before our mobile checkout release,",
          "QA caught a payment timeout bug on slower networks.",
        ],
      },
      {
        id: "dlg-b2-03-t3",
        speaker: "A",
        en: "Oof, three days out is brutal. What was your first move?",
        tr: "Of, üç gün kala bayağı sertmiş. İlk hamlen ne oldu?",
        breathGroups: ["Oof, three days out is brutal.", "What was your first move?"],
      },
      {
        id: "dlg-b2-03-t4",
        speaker: "B",
        en: "I pulled engineering, support, and design into a twenty-minute huddle so nobody was guessing. We didn't have time to rewrite the whole retry flow, so we added idempotent tokens and a clear retry banner.",
        tr: "Mühendislik, destek ve tasarımı kimse tahminde bulunmasın diye yirmi dakikalık acil toplantıya aldım. Tüm yeniden deneme akışını baştan yazacak vaktimiz yoktu, o yüzden çifte çekimi önleyen tokenlar ve net bir yeniden deneme uyarısı ekledik.",
        breathGroups: [
          "I pulled engineering, support, and design into a twenty-minute huddle",
          "so nobody was guessing.",
          "We didn't have time to rewrite the whole retry flow,",
          "so we added idempotent tokens and a clear retry banner.",
        ],
        keyExpression: {
          en: "twenty-minute huddle",
          tr: "hızlı, odaklı ekip toplanması",
        },
      },
      {
        id: "dlg-b2-03-t5",
        speaker: "A",
        en: "Smart scoping. How did the launch actually end up going?",
        tr: "Akıllıca kapsam daraltma. Peki lansman sonuçta nasıl geçti?",
        breathGroups: ["Smart scoping.", "How did the launch actually end up going?"],
      },
      {
        id: "dlg-b2-03-t6",
        speaker: "B",
        en: "We shipped right on time, zero duplicate charges, and checkout completion actually jumped six percent that week. Afterward I put slow-network checks into our release checklist so it wouldn't happen again.",
        tr: "Tam vaktinde yayına çıktık, sıfır çifte çekim oldu ve o hafta ödeme tamamlama oranı yüzde altı arttı. Sonrasında bir daha yaşanmasın diye yavaş ağ testini sürüm kontrol listemize ekledim.",
        breathGroups: [
          "We shipped right on time, zero duplicate charges,",
          "and checkout completion actually jumped six percent that week.",
          "Afterward I put slow-network checks into our release checklist",
          "so it wouldn't happen again.",
        ],
        keyExpression: {
          en: "shipped right on time",
          tr: "tam zamanında yayına çıkardık",
        },
      },
    ],
    culturalNoteTr:
      "ABD teknoloji ve kurumsal mülakatlarında soyut övgüler yerine 'STAR' (Durum → Görev → Hamle → Somut Rakam) beklenir; konuşma tonu ise resmi bir metin okumak yerine samimi, kısa ve net olmalıdır.",
  },
  {
    id: "dlg-b2-04",
    level: "B2",
    category: "travel",
    titleTr: "Araç Kiralama Bankosunda Sigorta & HGS",
    settingTr: "Los Angeles Havalimanı · Araç kiralama bankosu",
    durationSec: 50,
    defaultUserRole: "B",
    speakers: {
      A: {
        name: "Victor",
        roleTr: "Kiralama Görevlisi",
        gender: "M",
        preferredVoiceId: "en_US-ryan-medium",
      },
      B: {
        name: "Claire",
        roleTr: "Sürücü",
        gender: "F",
        preferredVoiceId: "en_US-lessac-medium",
      },
    },
    turns: [
      {
        id: "dlg-b2-04-t1",
        speaker: "A",
        en: "Welcome in! I see your midsize SUV booked for five days. Are you adding our full damage waiver today?",
        tr: "Hoş geldiniz! Beş günlük orta boy SUV rezervasyonunuzu görüyorum. Bugün tam hasar güvencemizi ekliyor musunuz?",
        breathGroups: [
          "Welcome in!",
          "I see your midsize SUV booked for five days.",
          "Are you adding our full damage waiver today?",
        ],
        keyExpression: {
          en: "damage waiver",
          tr: "kiralama şirketinin ek hasar muafiyet sigortası",
        },
      },
      {
        id: "dlg-b2-04-t2",
        speaker: "B",
        en: "I'll actually pass on the waiver, my credit card already covers primary rental collision. Just to double-check, unlimited miles are included, right?",
        tr: "Hasar muafiyetini geçeceğim, kredi kartım birincil kiralama kaskosunu karşılıyor. Emin olmak için soruyorum, sınırsız kilometre dahil değil mi?",
        breathGroups: [
          "I'll actually pass on the waiver,",
          "my credit card already covers primary rental collision.",
          "Just to double-check, unlimited miles are included, right?",
        ],
      },
      {
        id: "dlg-b2-04-t3",
        speaker: "A",
        en: "Yep, unlimited miles across California. What about our toll pass? It's eight bucks a day plus whatever tolls you cross.",
        tr: "Evet, Kaliforniya boyunca sınırsız mil. Peki otoyol geçiş cihazımız olsun mu? Günlük sekiz dolar artı geçtiğiniz köprü/otoyol ücretleri.",
        breathGroups: [
          "Yep, unlimited miles across California.",
          "What about our toll pass?",
          "It's eight bucks a day plus whatever tolls you cross.",
        ],
      },
      {
        id: "dlg-b2-04-t4",
        speaker: "B",
        en: "I'm staying mostly on freeways, so I'll skip the toll pass too. And I'll bring it back with a full tank instead of prepaying fuel.",
        tr: "Çoğunlukla ücretsiz otoyollarda kalacağım, o yüzden geçiş cihazını da geçeyim. Yakıtı da peşin almak yerine depoyu dolu teslim edeceğim.",
        breathGroups: [
          "I'm staying mostly on freeways,",
          "so I'll skip the toll pass too.",
          "And I'll bring it back with a full tank instead of prepaying fuel.",
        ],
        keyExpression: {
          en: "bring it back with a full tank",
          tr: "aracı dolu depo geri getirmek",
        },
      },
      {
        id: "dlg-b2-04-t5",
        speaker: "A",
        en: "Sounds good, just make sure you top it off within ten miles of the airport. You're in space twenty-four right outside the sliding doors.",
        tr: "Tamamdır, sadece havalimanına on mil mesafe içinde depoyu doldurduğunuzdan emin olun. Aracınız kayar kapıların hemen dışında yirmi dört numaralı yerde.",
        breathGroups: [
          "Sounds good,",
          "just make sure you top it off within ten miles of the airport.",
          "You're in space twenty-four right outside the sliding doors.",
        ],
        keyExpression: {
          en: "top it off",
          tr: "depoyu ağzına kadar fullemek",
        },
      },
      {
        id: "dlg-b2-04-t6",
        speaker: "B",
        en: "Awesome. I'll do a quick walk-around video before I pull out of the lot, just so we're both covered. Thanks!",
        tr: "Harika. Otoparktan çıkmadan önce ikimiz de güvende olalım diye aracın etrafında kısa bir video çekeceğim. Teşekkürler!",
        breathGroups: [
          "Awesome.",
          "I'll do a quick walk-around video before I pull out of the lot,",
          "just so we're both covered.",
          "Thanks!",
        ],
      },
    ],
    culturalNoteTr:
      "ABD'de araç kiralama bankolarında ek sigorta ('damage waiver'), peşin yakıt ('prepaid fuel') ve günlük otoyol geçiş cihazı ('toll pass') neredeyse her müşteriye önerilir. 'I'll pass on...' diyerek net ve kibar kalabilirsin.",
  },
];
