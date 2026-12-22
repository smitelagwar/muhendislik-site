import type { DialogueScenario } from "./dialogue-types";

/**
 * A1–A2 Gerçek Hayat Amerikan İngilizcesi Diyalogları (8 Senaryo)
 * Starbucks, McDonald's Drive-Thru, New York Pizzacısı, Dunkin' Drive-Thru,
 * Chipotle, Subway / Deli, Uber Yolculuğu, Target & Trader Joe's.
 * Tüm metinler doğal Amerikan günlük konuşma akışı, gerçek kısaltmalar ve
 * Piper VITS fonemleştirme kurallarıyla (sayılar/fiyatlar okunduğu gibi) hazırlanmıştır.
 */
export const DIALOGUE_SCENARIOS_A1_A2: readonly DialogueScenario[] = [
  // =========================================================================
  // A1 — Temel Gerçek Hayat ABD (4 Senaryo)
  // =========================================================================
  {
    id: "dlg-a1-01",
    level: "A1",
    category: "daily",
    titleTr: "Starbucks'ta Kahve & Sandviç Siparişi",
    settingTr: "Seattle · Starbucks kasası, sabah sırası",
    durationSec: 40,
    defaultUserRole: "B",
    speakers: {
      A: {
        name: "Chloe",
        roleTr: "Barista",
        gender: "F",
        preferredVoiceId: "en_US-lessac-medium",
      },
      B: {
        name: "Sam",
        roleTr: "Müşteri",
        gender: "M",
        preferredVoiceId: "en_US-ryan-medium",
      },
    },
    turns: [
      {
        id: "dlg-a1-01-t1",
        speaker: "A",
        en: "Hey there, welcome in! What can I get started for you today?",
        tr: "Selam, hoş geldiniz! Bugün size ne hazırlayayım?",
        breathGroups: ["Hey there, welcome in!", "What can I get started for you today?"],
        connectedSpeechTip: {
          written: "get started for you",
          spokenHint: "get star-ded fer-ya",
          noteTr: "ABD'de barista neredeyse her zaman 'What can I get started for you?' diye açar.",
        },
        keyExpression: {
          en: "What can I get started for you?",
          tr: "Size ne hazırlamaya başlayayım?",
        },
      },
      {
        id: "dlg-a1-01-t2",
        speaker: "B",
        en: "Hey! Can I do a grande iced caramel macchiato with oat milk?",
        tr: "Selam! Yulaf sütlü orta boy buzlu caramel macchiato alabilir miyim?",
        breathGroups: ["Hey!", "Can I do a grande iced caramel macchiato", "with oat milk?"],
        connectedSpeechTip: {
          written: "Can I do a",
          spokenHint: "k'n-I do-wuh",
          noteTr: "Amerika'da 'I would like' yerine kasada çok daha doğal olan 'Can I do a...?' kullanılır.",
        },
        keyExpression: {
          en: "Can I do a grande iced...?",
          tr: "Orta boy buzlu ... alabilir miyim?",
        },
      },
      {
        id: "dlg-a1-01-t3",
        speaker: "A",
        en: "Sure thing. Do you want the regular pumps of vanilla, or a little less sweet?",
        tr: "Tabii. Normal pompa vanilya mı olsun, yoksa biraz daha az şekerli mi?",
        breathGroups: ["Sure thing.", "Do you want the regular pumps of vanilla,", "or a little less sweet?"],
        connectedSpeechTip: {
          written: "Do you want",
          spokenHint: "d'ya wanna",
          noteTr: "Hızlı Amerikan akışında 'Do you' çoğu zaman 'd'ya' gibi tek heceye düşer.",
        },
      },
      {
        id: "dlg-a1-01-t4",
        speaker: "B",
        en: "Just two pumps, please. And can I also grab a bacon gouda sandwich, warmed up?",
        tr: "Sadece iki pompa lütfen. Bir de ısıtılmış bacon gouda sandviç alabilir miyim?",
        breathGroups: ["Just two pumps, please.", "And can I also grab a bacon gouda sandwich,", "warmed up?"],
        keyExpression: {
          en: "warmed up",
          tr: "ısıtılmış olarak",
        },
      },
      {
        id: "dlg-a1-01-t5",
        speaker: "A",
        en: "Got it, two pumps and a bacon gouda warmed up. Can I get a name for your order?",
        tr: "Tamamdır, iki pompa ve ısıtılmış bacon gouda. Sipariş için bir isim alabilir miyim?",
        breathGroups: ["Got it, two pumps and a bacon gouda warmed up.", "Can I get a name for your order?"],
      },
      {
        id: "dlg-a1-01-t6",
        speaker: "B",
        en: "It's Sam. And I'll just tap my card.",
        tr: "Sam. Kartımı okutacağım.",
        breathGroups: ["It's Sam.", "And I'll just tap my card."],
        keyExpression: {
          en: "tap my card",
          tr: "kartı temassız okutmak",
        },
      },
      {
        id: "dlg-a1-01-t7",
        speaker: "A",
        en: "Awesome, your total's eleven forty-five. Go ahead and tap whenever you're ready, and we'll call you at the end.",
        tr: "Harika, toplam on bir kırk beş. Hazır olunca okutabilirsiniz, bardağın hazır olunca uç taraftan sesleneceğiz.",
        breathGroups: [
          "Awesome, your total's eleven forty-five.",
          "Go ahead and tap whenever you're ready,",
          "and we'll call you at the end.",
        ],
        connectedSpeechTip: {
          written: "Go ahead and",
          spokenHint: "go-wuh-hed'n",
          noteTr: "ABD'de kasada fiyatlar 'eleven dollars and forty-five cents' diye değil, direkt 'eleven forty-five' diye söylenir.",
        },
      },
    ],
    culturalNoteTr:
      "ABD'de Starbucks'ta küçük boy 'Tall', orta 'Grande', büyük 'Venti'dir. Sipariş verirken 'I want' yerine 'Can I do a...?' veya 'Could I get a...?' demek çok daha kibar ve yerli duyulur.",
  },
  {
    id: "dlg-a1-02",
    level: "A1",
    category: "daily",
    titleTr: "McDonald's Arabayla Sipariş (Drive-Thru)",
    settingTr: "Teksas · McDonald's drive-thru hoparlörü",
    durationSec: 42,
    defaultUserRole: "B",
    speakers: {
      A: {
        name: "Maya",
        roleTr: "Drive-Thru Görevlisi",
        gender: "F",
        preferredVoiceId: "en_US-lessac-medium",
      },
      B: {
        name: "David",
        roleTr: "Sürücü",
        gender: "M",
        preferredVoiceId: "en_US-ryan-medium",
      },
    },
    turns: [
      {
        id: "dlg-a1-02-t1",
        speaker: "A",
        en: "Welcome to McDonald's! Will you be using your mobile app today?",
        tr: "McDonald's'a hoş geldiniz! Bugün mobil uygulamanızı kullanacak mısınız?",
        breathGroups: ["Welcome to McDonald's!", "Will you be using your mobile app today?"],
        keyExpression: {
          en: "using your mobile app",
          tr: "mobil uygulama kodu kullanmak",
        },
      },
      {
        id: "dlg-a1-02-t2",
        speaker: "B",
        en: "No, not today. Can I get a number one, the Big Mac meal, medium, with no pickles?",
        tr: "Yok, bugün değil. Bir numara Big Mac menü alabilir miyim, orta boy, turşusuz olsun?",
        breathGroups: [
          "No, not today.",
          "Can I get a number one, the Big Mac meal,",
          "medium, with no pickles?",
        ],
        connectedSpeechTip: {
          written: "Can I get a",
          spokenHint: "k'n-I ged-uh",
          noteTr: "'get a' birleşirken 't' harfi yumuşak bir 'd' (flap T) sesine dönüşür: 'ged-uh'.",
        },
        keyExpression: {
          en: "a number one, medium, with no pickles",
          tr: "1 numara orta boy menü, turşusuz",
        },
      },
      {
        id: "dlg-a1-02-t3",
        speaker: "A",
        en: "Number one, medium, no pickles. What kind of drink did you want with that?",
        tr: "Bir numara, orta boy, turşusuz. Yanına ne içecek istersiniz?",
        breathGroups: ["Number one, medium, no pickles.", "What kind of drink did you want with that?"],
        connectedSpeechTip: {
          written: "did you want",
          spokenHint: "did-ja wanna",
          noteTr: "ABD'de kasada çalışanlar şimdiki zaman yerine sık sık 'What did you want...?' diye sorar; tamamen kibardır.",
        },
      },
      {
        id: "dlg-a1-02-t4",
        speaker: "B",
        en: "I'll do a Diet Coke with light ice. And let's add a six-piece nugget with ranch.",
        tr: "Az buzlu Diet Coke olsun. Bir de yanına ranch soslu altılı nugget ekleyelim.",
        breathGroups: [
          "I'll do a Diet Coke with light ice.",
          "And let's add a six-piece nugget with ranch.",
        ],
        keyExpression: {
          en: "light ice",
          tr: "az buzlu (ABD'de standart bardak neredeyse tamamen buzla dolar)",
        },
      },
      {
        id: "dlg-a1-02-t5",
        speaker: "A",
        en: "Alright, anything else I can get for you?",
        tr: "Tamamdır, başka bir şey ekleyeyim mi?",
        breathGroups: ["Alright,", "anything else I can get for you?"],
      },
      {
        id: "dlg-a1-02-t6",
        speaker: "B",
        en: "Nope, that'll do it. Everything looks right on the screen.",
        tr: "Yok, bu kadar yeter. Ekranda her şey doğru görünüyor.",
        breathGroups: ["Nope, that'll do it.", "Everything looks right on the screen."],
        keyExpression: {
          en: "that'll do it",
          tr: "bu kadar yeter / hepsi bu",
        },
      },
      {
        id: "dlg-a1-02-t7",
        speaker: "A",
        en: "Perfect, it's fourteen eighty-five at the first window. Go ahead and pull around!",
        tr: "Süper, ilk pencerede on dört seksen beş. Buyurun ileri doğru çekin!",
        breathGroups: [
          "Perfect, it's fourteen eighty-five at the first window.",
          "Go ahead and pull around!",
        ],
        keyExpression: {
          en: "pull around",
          tr: "arabayla ödeme penceresine doğru ilerlemek",
        },
      },
    ],
    culturalNoteTr:
      "ABD'de McDonald's drive-thru'da neredeyse her şube söze 'Will you be using your mobile app today?' ile başlar. İlk pencere ödeme ('first window'), ikinci pencere yemek teslimidir ('second window').",
  },
  {
    id: "dlg-a1-03",
    level: "A1",
    category: "daily",
    titleTr: "New York Pizzacısında Dilim Siparişi",
    settingTr: "Manhattan · Mahalle pizzacısı tezgâhı",
    durationSec: 38,
    defaultUserRole: "B",
    speakers: {
      A: {
        name: "Tony",
        roleTr: "Tezgâhtar",
        gender: "M",
        preferredVoiceId: "en_US-ryan-medium",
      },
      B: {
        name: "Hannah",
        roleTr: "Müşteri",
        gender: "F",
        preferredVoiceId: "en_US-lessac-medium",
      },
    },
    turns: [
      {
        id: "dlg-a1-03-t1",
        speaker: "A",
        en: "Hey, how's it going? What can I get you?",
        tr: "Selam, nasıl gidiyor? Ne vereyim sana?",
        breathGroups: ["Hey, how's it going?", "What can I get you?"],
        connectedSpeechTip: {
          written: "how's it going",
          spokenHint: "how-zit go-in",
          noteTr: "ABD'de 'How are you?' kadar yaygın olan en doğal selamlaşmadır.",
        },
      },
      {
        id: "dlg-a1-03-t2",
        speaker: "B",
        en: "Hey! Can I get two plain slices and one pepperoni?",
        tr: "Selam! İki sade peynirli dilim ve bir pepperoni alabilir miyim?",
        breathGroups: ["Hey!", "Can I get two plain slices", "and one pepperoni?"],
        keyExpression: {
          en: "two plain slices",
          tr: "iki sade peynirli dilim (NYC'de peynirli pizzaya 'plain' veya 'regular' denir)",
        },
      },
      {
        id: "dlg-a1-03-t3",
        speaker: "A",
        en: "You got it. Want me to throw those in the oven for a minute? For here or to go?",
        tr: "Hemen. Bir dakikalığına fırına atıp ısıtayım mı? Burada mı yiyeceksin, paket mi?",
        breathGroups: [
          "You got it.",
          "Want me to throw those in the oven for a minute?",
          "For here or to go?",
        ],
        connectedSpeechTip: {
          written: "Want me to",
          spokenHint: "wan-me-duh",
          noteTr: "'For here or to go?' Amerika'da her tezgahta duyacağın temel paket/servis kalıbıdır.",
        },
        keyExpression: {
          en: "For here or to go?",
          tr: "Burada mı, paket mi?",
        },
      },
      {
        id: "dlg-a1-03-t4",
        speaker: "B",
        en: "Yes, please, heat them up nice and crispy. And to go, if you don't mind.",
        tr: "Evet lütfen, güzelce çıtır olsun. Paket olsun zahmet olmazsa.",
        breathGroups: [
          "Yes, please, heat them up nice and crispy.",
          "And to go, if you don't mind.",
        ],
        keyExpression: {
          en: "nice and crispy",
          tr: "güzelce çıtır çıtır",
        },
      },
      {
        id: "dlg-a1-03-t5",
        speaker: "A",
        en: "No problem. Need anything to drink from the cooler?",
        tr: "Sorun değil. Dolaptan içecek bir şey lazım mı?",
        breathGroups: ["No problem.", "Need anything to drink from the cooler?"],
      },
      {
        id: "dlg-a1-03-t6",
        speaker: "B",
        en: "Yeah, I grabbed a Sprite already. Do you guys have red pepper flakes?",
        tr: "Evet, bir Sprite aldım bile. Pul biberiniz var mı?",
        breathGroups: ["Yeah, I grabbed a Sprite already.", "Do you guys have red pepper flakes?"],
        connectedSpeechTip: {
          written: "Do you guys",
          spokenHint: "d'ya guys",
          noteTr: "ABD'de bir dükkândaki ekibe seslenirken cinsiyetten bağımsız 'you guys' denir.",
        },
      },
      {
        id: "dlg-a1-03-t7",
        speaker: "A",
        en: "Right on the counter by the napkins. That comes to twelve fifty, cash or card.",
        tr: "Hemen tezgahta peçetelerin yanında. Toplam on iki elli, nakit veya kart olur.",
        breathGroups: [
          "Right on the counter by the napkins.",
          "That comes to twelve fifty, cash or card.",
        ],
        keyExpression: {
          en: "That comes to twelve fifty",
          tr: "Toplam 12,50 tutuyor",
        },
      },
    ],
    culturalNoteTr:
      "New York pizzacılarında dilimler tezgahta hazırdır; sipariş verdiğinde fırına atılıp tekrar çıtırlaştırılır. Peynirli sade dilime 'cheese' yerine çoğu New Yorklu 'a plain slice' veya 'a regular slice' der.",
  },
  {
    id: "dlg-a1-04",
    level: "A1",
    category: "daily",
    titleTr: "Dunkin' Arabayla Kahve & Donut Siparişi",
    settingTr: "Boston · Dunkin' drive-thru, sabah 8:00",
    durationSec: 40,
    defaultUserRole: "B",
    speakers: {
      A: {
        name: "Brianna",
        roleTr: "Dunkin' Çalışanı",
        gender: "F",
        preferredVoiceId: "en_US-lessac-medium",
      },
      B: {
        name: "Jake",
        roleTr: "Sürücü",
        gender: "M",
        preferredVoiceId: "en_US-ryan-medium",
      },
    },
    turns: [
      {
        id: "dlg-a1-04-t1",
        speaker: "A",
        en: "Good morning, thanks for choosing Dunkin'! What can I get for you?",
        tr: "Günaydın, Dunkin'i seçtiğiniz için teşekkürler! Size ne vereyim?",
        breathGroups: ["Good morning, thanks for choosing Dunkin'!", "What can I get for you?"],
      },
      {
        id: "dlg-a1-04-t2",
        speaker: "B",
        en: "Morning! Can I do a medium iced coffee with cream, two sugars, and French vanilla swirl?",
        tr: "Günaydın! Kremalı, iki şekerli ve French vanilla şuruplu orta boy buzlu kahve alabilir miyim?",
        breathGroups: [
          "Morning!",
          "Can I do a medium iced coffee with cream,",
          "two sugars, and French vanilla swirl?",
        ],
        keyExpression: {
          en: "iced coffee with cream and two sugars",
          tr: "kremalı ve iki şekerli buzlu kahve (Dunkin' klasiği)",
        },
      },
      {
        id: "dlg-a1-04-t3",
        speaker: "A",
        en: "You got it. Wanna add any donuts or hash browns this morning?",
        tr: "Tamamdır. Bu sabah yanına donut veya çıtır patates eklemek ister misiniz?",
        breathGroups: ["You got it.", "Wanna add any donuts or hash browns this morning?"],
        connectedSpeechTip: {
          written: "Wanna add",
          spokenHint: "wan-nuh add",
          noteTr: "ABD'de hızlı servis çalışanları 'Do you want to' yerine günlük konuşmada doğrudan 'Wanna...?' kullanır.",
        },
      },
      {
        id: "dlg-a1-04-t4",
        speaker: "B",
        en: "Yeah, throw in one Boston Kreme donut and an order of hash browns.",
        tr: "Evet, bir Boston Kreme donut bir de bir porsiyon hash brown atıverin.",
        breathGroups: ["Yeah, throw in one Boston Kreme donut", "and an order of hash browns."],
        keyExpression: {
          en: "throw in",
          tr: "siparişe bir şey daha eklemek (çok doğal Amerikan ifadesi)",
        },
      },
      {
        id: "dlg-a1-04-t5",
        speaker: "A",
        en: "One Boston Kreme and hash browns. Does everything look okay on the screen?",
        tr: "Bir Boston Kreme ve hash brown. Ekranda her şey doğru görünüyor mu?",
        breathGroups: [
          "One Boston Kreme and hash browns.",
          "Does everything look okay on the screen?",
        ],
      },
      {
        id: "dlg-a1-04-t6",
        speaker: "B",
        en: "Yep, looks great. Thanks!",
        tr: "Evet, harika görünüyor. Teşekkürler!",
        breathGroups: ["Yep, looks great.", "Thanks!"],
      },
      {
        id: "dlg-a1-04-t7",
        speaker: "A",
        en: "Alright, it'll be eight ninety-five at the window. See you right up there!",
        tr: "Tamamdır, pencerede sekiz doksan beş tutacak. Hemen ileride görüşürüz!",
        breathGroups: [
          "Alright, it'll be eight ninety-five at the window.",
          "See you right up there!",
        ],
      },
    ],
    culturalNoteTr:
      "Dunkin'de 'regular' dersen Boston/New England bölgesinde kahveye otomatik krema ve şeker koyulur. İstediğin oranı açıkça 'cream and two sugars' diye söylemek her eyalette net sonuç verir.",
  },

  // =========================================================================
  // A2 — Günlük Gerçek Hayat ABD (4 Senaryo)
  // =========================================================================
  {
    id: "dlg-a2-01",
    level: "A2",
    category: "daily",
    titleTr: "Chipotle'da Adım Adım Kase Hazırlatma",
    settingTr: "Chicago · Chipotle servis hattı, öğle arası",
    durationSec: 46,
    defaultUserRole: "B",
    speakers: {
      A: {
        name: "Carlos",
        roleTr: "Servis Çalışanı",
        gender: "M",
        preferredVoiceId: "en_US-ryan-medium",
      },
      B: {
        name: "Rachel",
        roleTr: "Müşteri",
        gender: "F",
        preferredVoiceId: "en_US-lessac-medium",
      },
    },
    turns: [
      {
        id: "dlg-a2-01-t1",
        speaker: "A",
        en: "Hey! What are we making for you today, a bowl or a burrito?",
        tr: "Selam! Bugün sana ne hazırlıyoruz, kase mi burrito mu?",
        breathGroups: ["Hey!", "What are we making for you today,", "a bowl or a burrito?"],
      },
      {
        id: "dlg-a2-01-t2",
        speaker: "B",
        en: "I'll do a burrito bowl to go, please. White rice and black beans.",
        tr: "Paket olarak burrito bowl alayım lütfen. Beyaz pilav ve siyah fasulye olsun.",
        breathGroups: ["I'll do a burrito bowl to go, please.", "White rice and black beans."],
        keyExpression: {
          en: "I'll do a burrito bowl",
          tr: "Burrito kasesi alayım",
        },
      },
      {
        id: "dlg-a2-01-t3",
        speaker: "A",
        en: "White and black. What kind of protein for you?",
        tr: "Beyaz ve siyah. Protein olarak ne koyalım?",
        breathGroups: ["White and black.", "What kind of protein for you?"],
      },
      {
        id: "dlg-a2-01-t4",
        speaker: "B",
        en: "Can I do half chicken, half steak? And some fajita veggies if you've got them.",
        tr: "Yarı tavuk yarı biftek yapabilir miyiz? Bir de varsa fajita sebze alayım.",
        breathGroups: [
          "Can I do half chicken, half steak?",
          "And some fajita veggies if you've got them.",
        ],
        connectedSpeechTip: {
          written: "if you've got them",
          spokenHint: "if-ya got-'em",
          noteTr: "ABD'de konuşurken 'them' çoğu zaman ''em' diye kısaltılır.",
        },
        keyExpression: {
          en: "half chicken, half steak",
          tr: "yarı tavuk, yarı biftek",
        },
      },
      {
        id: "dlg-a2-01-t5",
        speaker: "A",
        en: "Sure thing. Any mild, medium, or hot salsa? Sour cream or cheese?",
        tr: "Tabii. Hafif, orta veya acı salsa? Ekşi krema ya da peynir?",
        breathGroups: [
          "Sure thing.",
          "Any mild, medium, or hot salsa?",
          "Sour cream or cheese?",
        ],
      },
      {
        id: "dlg-a2-01-t6",
        speaker: "B",
        en: "Mild pico, the roasted corn salsa, a little bit of cheese, and lettuce. Oh, and guac on the side.",
        tr: "Hafif pico, köz mısır salsası, biraz peynir ve marul. Ha, bir de guacamoleyı yanına alayım.",
        breathGroups: [
          "Mild pico, the roasted corn salsa,",
          "a little bit of cheese, and lettuce.",
          "Oh, and guac on the side.",
        ],
        keyExpression: {
          en: "on the side",
          tr: "ayrı kapta / yanında",
        },
      },
      {
        id: "dlg-a2-01-t7",
        speaker: "A",
        en: "Just a heads-up, guac is extra. Is that cool?",
        tr: "Haberin olsun, guacamole ekstra ücretli. Sorun değil mi?",
        breathGroups: ["Just a heads-up, guac is extra.", "Is that cool?"],
        keyExpression: {
          en: "Just a heads-up, ... is extra",
          tr: "Bilgin olsun, ... ekstra ücretli",
        },
      },
      {
        id: "dlg-a2-01-t8",
        speaker: "B",
        en: "Yeah, totally fine. Thanks so much!",
        tr: "Evet, hiç sorun değil. Çok teşekkürler!",
        breathGroups: ["Yeah, totally fine.", "Thanks so much!"],
      },
    ],
    culturalNoteTr:
      "Chipotle'da çalışanlar neredeyse otomatik olarak 'Guac is extra, is that okay?' diye uyarır çünkü avokado sosu menüye dahil değildir. 'On the side' (ayrı kapta) kalıbı Amerika'da sos, salata sosu ve guacamole için hayat kurtarır.",
  },
  {
    id: "dlg-a2-02",
    level: "A2",
    category: "daily",
    titleTr: "Subway'de Özel Sandviç Yaptırma",
    settingTr: "Denver · Subway sandviç tezgâhı",
    durationSec: 44,
    defaultUserRole: "B",
    speakers: {
      A: {
        name: "Megan",
        roleTr: "Sandviç Ustası",
        gender: "F",
        preferredVoiceId: "en_US-lessac-medium",
      },
      B: {
        name: "Kevin",
        roleTr: "Müşteri",
        gender: "M",
        preferredVoiceId: "en_US-ryan-medium",
      },
    },
    turns: [
      {
        id: "dlg-a2-02-t1",
        speaker: "A",
        en: "Hi! What kind of bread are we starting with today, footlong or six-inch?",
        tr: "Merhaba! Bugün hangi ekmekle başlıyoruz, tam boy mu yarım boy mu?",
        breathGroups: [
          "Hi!",
          "What kind of bread are we starting with today,",
          "footlong or six-inch?",
        ],
        keyExpression: {
          en: "footlong or six-inch",
          tr: "tam boy (30 cm) mi yarım boy (15 cm) mi",
        },
      },
      {
        id: "dlg-a2-02-t2",
        speaker: "B",
        en: "Let's do a footlong on Italian Herbs and Cheese. Turkey breast with provolone.",
        tr: "İtalyan otlu peynirli ekmekte tam boy yapalım. Hindi göğüs ve provolone peyniri olsun.",
        breathGroups: [
          "Let's do a footlong on Italian Herbs and Cheese.",
          "Turkey breast with provolone.",
        ],
      },
      {
        id: "dlg-a2-02-t3",
        speaker: "A",
        en: "Do you want that toasted?",
        tr: "Isıtılıp kızartılsın mı?",
        breathGroups: ["Do you want that toasted?"],
        keyExpression: {
          en: "want that toasted?",
          tr: "ekmeği fırında kızartayım mı?",
        },
      },
      {
        id: "dlg-a2-02-t4",
        speaker: "B",
        en: "Yeah, toasted sounds great. Just don't let it get too burnt.",
        tr: "Evet, kızarmış harika olur. Sadece fazla yanmasın.",
        breathGroups: ["Yeah, toasted sounds great.", "Just don't let it get too burnt."],
      },
      {
        id: "dlg-a2-02-t5",
        speaker: "A",
        en: "Got it. What veggies can I throw on here for you?",
        tr: "Tamamdır. İçine hangi sebzelerden koyayım?",
        breathGroups: ["Got it.", "What veggies can I throw on here for you?"],
      },
      {
        id: "dlg-a2-02-t6",
        speaker: "B",
        en: "I'll do spinach, tomatoes, cucumbers, red onions, and a handful of banana peppers. No olives.",
        tr: "Ispanak, domates, salatalık, kırmızı soğan ve bir avuç tatlı biber turşusu alayım. Zeytin olmasın.",
        breathGroups: [
          "I'll do spinach, tomatoes, cucumbers, red onions,",
          "and a handful of banana peppers.",
          "No olives.",
        ],
      },
      {
        id: "dlg-a2-02-t7",
        speaker: "A",
        en: "Any sauces, salt, or pepper?",
        tr: "Sos, tuz veya karabiber ister misin?",
        breathGroups: ["Any sauces,", "salt, or pepper?"],
      },
      {
        id: "dlg-a2-02-t8",
        speaker: "B",
        en: "Just a light line of chipotle southwest and a little black pepper. Could you cut it in half and wrap them separately?",
        tr: "Sadece ince bir şerit chipotle southwest sos ve biraz karabiber. İkiye bölüp ayrı ayrı sarabilir misin?",
        breathGroups: [
          "Just a light line of chipotle southwest and a little black pepper.",
          "Could you cut it in half and wrap them separately?",
        ],
        keyExpression: {
          en: "wrap them separately",
          tr: "iki yarımı ayrı ayrı sarmak",
        },
      },
    ],
    culturalNoteTr:
      "ABD'de Subway veya mahalle deli'lerinde 'light mayo' veya 'a light line of...' demezsen sosu bolca sıkarlar. 'Wrap them separately' dersen tam boy sandviçin yarısını akşama saklamak için iki ayrı pakete sararlar.",
  },
  {
    id: "dlg-a2-03",
    level: "A2",
    category: "travel",
    titleTr: "Uber'e Biniş & Şoförle Doğal Sohbet",
    settingTr: "Los Angeles · Uber aracı, cuma akşamı",
    durationSec: 46,
    defaultUserRole: "B",
    speakers: {
      A: {
        name: "Marcus",
        roleTr: "Uber Sürücüsü",
        gender: "M",
        preferredVoiceId: "en_US-ryan-medium",
      },
      B: {
        name: "Elena",
        roleTr: "Yolcu",
        gender: "F",
        preferredVoiceId: "en_US-lessac-medium",
      },
    },
    turns: [
      {
        id: "dlg-a2-03-t1",
        speaker: "A",
        en: "Hey, Elena? Heading over to Fifth and Main, right?",
        tr: "Selam, Elena? Beşinci Cadde ile Main köşesine gidiyoruz, değil mi?",
        breathGroups: ["Hey, Elena?", "Heading over to Fifth and Main, right?"],
        keyExpression: {
          en: "Heading over to...",
          tr: "... tarafına gidiyoruz değil mi?",
        },
      },
      {
        id: "dlg-a2-03-t2",
        speaker: "B",
        en: "Yep, that's me! Mind if I toss my backpack in the back seat?",
        tr: "Evet, benim! Sırt çantamı arka koltuğa atsam sorun olur mu?",
        breathGroups: ["Yep, that's me!", "Mind if I toss my backpack in the back seat?"],
        connectedSpeechTip: {
          written: "Mind if I",
          spokenHint: "mind-if-I",
          noteTr: "'Do you mind if I...?' sorusu günlük Amerikan konuşmasında kısaca 'Mind if I...?' diye sorulur.",
        },
      },
      {
        id: "dlg-a2-03-t3",
        speaker: "A",
        en: "Not at all, make yourself comfortable. How's your Friday treating you so far?",
        tr: "Hiç sorun değil, rahatına bak. Cuma günün şu ana kadar nasıl geçiyor?",
        breathGroups: [
          "Not at all, make yourself comfortable.",
          "How's your Friday treating you so far?",
        ],
        keyExpression: {
          en: "How's your Friday treating you?",
          tr: "Cuma günün nasıl geçiyor?",
        },
      },
      {
        id: "dlg-a2-03-t4",
        speaker: "B",
        en: "Pretty good, just glad the week's finally over. Has traffic been crazy out here?",
        tr: "Bayağı iyi, haftanın sonunda bitmesine sevindim. Buralarda trafik çok mu yoğun?",
        breathGroups: [
          "Pretty good, just glad the week's finally over.",
          "Has traffic been crazy out here?",
        ],
      },
      {
        id: "dlg-a2-03-t5",
        speaker: "A",
        en: "It's backed up near the bridge, so I'm gonna cut through downtown. Should save us like ten minutes.",
        tr: "Köprü civarı kilitlenmiş, o yüzden şehir merkezinden kestirme gireceğim. Bize bir on dakika kazandırır.",
        breathGroups: [
          "It's backed up near the bridge,",
          "so I'm gonna cut through downtown.",
          "Should save us like ten minutes.",
        ],
        connectedSpeechTip: {
          written: "I'm gonna",
          spokenHint: "I'm gun-nuh",
          noteTr: "'going to' günlük konuşmada neredeyse her zaman 'gonna' olarak akar.",
        },
        keyExpression: {
          en: "backed up / cut through",
          tr: "trafiğin kilitlenmesi / kestirmeden geçmek",
        },
      },
      {
        id: "dlg-a2-03-t6",
        speaker: "B",
        en: "Sounds good to me. Actually, you can just drop me off right at the corner by the coffee shop.",
        tr: "Bana uyar. Aslında beni hemen köşedeki kahvecinin önünde indirebilirsin.",
        breathGroups: [
          "Sounds good to me.",
          "Actually, you can just drop me off",
          "right at the corner by the coffee shop.",
        ],
        keyExpression: {
          en: "drop me off right at the corner",
          tr: "beni hemen köşede indirebilirsin",
        },
      },
      {
        id: "dlg-a2-03-t7",
        speaker: "A",
        en: "Right here works! Have a great weekend, Elena.",
        tr: "Şurası süper! İyi hafta sonları Elena.",
        breathGroups: ["Right here works!", "Have a great weekend, Elena."],
      },
    ],
    culturalNoteTr:
      "ABD'de Uber'e bindiğinde şoför genelde ismini teyit edip 'How's your day going?' gibi kısa, sıcak bir muhabbet açar. 'Right here works' veya 'You can drop me right at the corner' ineceğin yeri belirtmenin en doğal yoludur.",
  },
  {
    id: "dlg-a2-04",
    level: "A2",
    category: "daily",
    titleTr: "Target & Trader Joe's Kasa ve Reyon",
    settingTr: "San Diego · Market reyonu & kasa çıkışı",
    durationSec: 44,
    defaultUserRole: "A",
    speakers: {
      A: {
        name: "Liam",
        roleTr: "Alışveriş Yapan",
        gender: "M",
        preferredVoiceId: "en_US-ryan-medium",
      },
      B: {
        name: "Tessa",
        roleTr: "Kasiyer",
        gender: "F",
        preferredVoiceId: "en_US-lessac-medium",
      },
    },
    turns: [
      {
        id: "dlg-a2-04-t1",
        speaker: "A",
        en: "Excuse me, quick question. Do you know which aisle the phone chargers are in?",
        tr: "Pardon, kısa bir soru. Telefon şarj kablolarının hangi reyonda olduğunu biliyor musunuz?",
        breathGroups: [
          "Excuse me, quick question.",
          "Do you know which aisle the phone chargers are in?",
        ],
        keyExpression: {
          en: "which aisle ... are in",
          tr: "... hangi reyonda ('aisle' = 'ayl' okunur, s sessizdir)",
        },
      },
      {
        id: "dlg-a2-04-t2",
        speaker: "B",
        en: "Yeah, head all the way toward the back, right past electronics. Aisle fourteen on your left.",
        tr: "Evet, en arkaya doğru yürüyün, elektronik bölümünü hemen geçince solda on dördüncü reyon.",
        breathGroups: [
          "Yeah, head all the way toward the back,",
          "right past electronics.",
          "Aisle fourteen on your left.",
        ],
      },
      {
        id: "dlg-a2-04-t3",
        speaker: "A",
        en: "Got it, found it! Ready to check out whenever you are.",
        tr: "Tamamdır, buldum! Hazırsanız ödeme yapabilirim.",
        breathGroups: ["Got it, found it!", "Ready to check out whenever you are."],
        keyExpression: {
          en: "check out",
          tr: "kasada ödeme yapıp çıkmak",
        },
      },
      {
        id: "dlg-a2-04-t4",
        speaker: "B",
        en: "Did you find everything okay? And do you need a bag, or did you bring your own?",
        tr: "Aradığınız her şeyi rahatça buldunuz mu? Poşet lazım mı, yoksa kendi çantanızı mı getirdiniz?",
        breathGroups: [
          "Did you find everything okay?",
          "And do you need a bag,",
          "or did you bring your own?",
        ],
        connectedSpeechTip: {
          written: "Did you find",
          spokenHint: "did-ja find",
          noteTr: "ABD'de neredeyse her kasiyer işleme 'Did you find everything okay?' sorusuyla başlar.",
        },
      },
      {
        id: "dlg-a2-04-t5",
        speaker: "A",
        en: "I brought my own tote right here. Could you put the eggs on top so they don't get crushed?",
        tr: "Kendi bez çantamı getirdim, buyurun. Yumurtaları ezilmesin diye en üste koyabilir misiniz?",
        breathGroups: [
          "I brought my own tote right here.",
          "Could you put the eggs on top",
          "so they don't get crushed?",
        ],
      },
      {
        id: "dlg-a2-04-t6",
        speaker: "B",
        en: "Of course! Are you entering a phone number for rewards, or just skipping that?",
        tr: "Tabii ki! İndirim puanı için telefon numarası girecek misiniz, yoksa geçelim mi?",
        breathGroups: [
          "Of course!",
          "Are you entering a phone number for rewards,",
          "or just skipping that?",
        ],
      },
      {
        id: "dlg-a2-04-t7",
        speaker: "A",
        en: "I'll just skip it. And I don't need a paper receipt if that's cool.",
        tr: "Geçelim. Kağıt fişe de gerek yok, sorun değilse.",
        breathGroups: [
          "I'll just skip it.",
          "And I don't need a paper receipt if that's cool.",
        ],
      },
      {
        id: "dlg-a2-04-t8",
        speaker: "B",
        en: "All set, thirty-four twenty. You're good to go, have a good one!",
        tr: "Her şey tamam, otuz dört yirmi. Buyurun, iyi günler!",
        breathGroups: [
          "All set, thirty-four twenty.",
          "You're good to go, have a good one!",
        ],
        keyExpression: {
          en: "You're good to go / Have a good one!",
          tr: "Her şey tamam / İyi günler!",
        },
      },
    ],
    culturalNoteTr:
      "Target, CVS ve süpermarket kasalarında ekranda telefon numarası ('rewards' / 'Target Circle') sorulur. 'I'll skip it' veya 'No thanks, I'm good' diyerek saniyeler içinde geçebilirsin.",
  },
];
