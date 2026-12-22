import type { DialogueScenario, DialogueTwist } from "./dialogue-types";

/**
 * 6 Yeni Gerçek Hayat ABD Mekanı (Her CEFR Seviyesinde +1 Senaryo → Toplam 30 Senaryo)
 * Walmart İade Bankosu (A1), Otel Check-in (A2), TSA Güvenlik (B1),
 * Urgent Care Poliklinik (B2), DMV REAL ID (C1), Müşteri Hizmetleri Fatura İtirazı (C2)
 * Her birinin kendi "Sürpriz / B Planı" dallanması vardır.
 */
export const DIALOGUE_SCENARIOS_EXPANSION: readonly DialogueScenario[] = [
  // A1-05: Walmart Kasa & İade Bankosu
  {
    id: "dlg-a1-05",
    level: "A1",
    category: "daily",
    titleTr: "Walmart İade Bankosu & Değişim",
    settingTr: "Orlando · Walmart müşteri hizmetleri bankosu",
    durationSec: 42,
    defaultUserRole: "B",
    speakers: {
      A: {
        name: "Denise",
        roleTr: "Müşteri Hizmetleri",
        gender: "F",
        preferredVoiceId: "en_US-lessac-medium",
      },
      B: {
        name: "Tyler",
        roleTr: "Müşteri",
        gender: "M",
        preferredVoiceId: "en_US-ryan-medium",
      },
    },
    turns: [
      {
        id: "dlg-a1-05-t1",
        speaker: "A",
        en: "Hi there! Are we doing a return or an exchange today?",
        tr: "Merhaba! Bugün iade mi yoksa değişim mi yapıyoruz?",
        breathGroups: ["Hi there!", "Are we doing a return or an exchange today?"],
        keyExpression: {
          en: "a return or an exchange",
          tr: "para iadesi mi ürün değişimi mi",
        },
      },
      {
        id: "dlg-a1-05-t2",
        speaker: "B",
        en: "Hey! Just a quick return. I bought this blender yesterday, and it's the wrong size for my counter.",
        tr: "Selam! Hızlı bir iade. Bu blenderı dün aldım ama tezgâhım için boyutu yanlış geldi.",
        breathGroups: [
          "Hey! Just a quick return.",
          "I bought this blender yesterday,",
          "and it's the wrong size for my counter.",
        ],
      },
      {
        id: "dlg-a1-05-t3",
        speaker: "A",
        en: "No problem at all. Do you have the paper receipt or the app barcode?",
        tr: "Hiç sorun değil. Kağıt fişiniz ya da uygulama barkodunuz var mı?",
        breathGroups: [
          "No problem at all.",
          "Do you have the paper receipt or the app barcode?",
        ],
      },
      {
        id: "dlg-a1-05-t4",
        speaker: "B",
        en: "Yeah, I've got the paper receipt right here, and the box is still unopened.",
        tr: "Evet, kağıt fişim hemen burada, kutusu da hâlâ açılmamış.",
        breathGroups: [
          "Yeah, I've got the paper receipt right here,",
          "and the box is still unopened.",
        ],
        connectedSpeechTip: {
          written: "I've got the",
          spokenHint: "I'v got-thuh",
          noteTr: "ABD'de konuşurken 'I have got' yerine neredeyse her zaman kısaca 'I've got' denir.",
        },
      },
      {
        id: "dlg-a1-05-t5",
        speaker: "A",
        en: "Awesome, let me scan that real quick. Want the refund back on the same debit card?",
        tr: "Harika, hemen taratayım. İadeyi aynı banka kartına mı alalım?",
        breathGroups: [
          "Awesome, let me scan that real quick.",
          "Want the refund back on the same debit card?",
        ],
        keyExpression: {
          en: "back on the same card",
          tr: "ödemenin yapıldığı aynı karta iade",
        },
      },
      {
        id: "dlg-a1-05-t6",
        speaker: "B",
        en: "Yes, please. Does it usually take a couple days to show up?",
        tr: "Evet lütfen. Hesaba yansıması genelde birkaç gün mü sürüyor?",
        breathGroups: [
          "Yes, please.",
          "Does it usually take a couple days to show up?",
        ],
      },
      {
        id: "dlg-a1-05-t7",
        speaker: "A",
        en: "Usually two to three business days. Here's your return slip, and you're all set!",
        tr: "Genelde iki üç iş günü sürer. İşte iade fişiniz, her şey tamam!",
        breathGroups: [
          "Usually two to three business days.",
          "Here's your return slip, and you're all set!",
        ],
      },
    ],
    culturalNoteTr:
      "ABD'de Walmart ve Target gibi büyük mağazalarda 'Customer Service' bankosu iadeleri sorgusuz sualsiz kabul eder; kutu açılmamışsa saniyeler içinde kartına geri yatar.",
    twist: {
      id: "dlg-a1-05-twist",
      labelTr: "Fiş kaybolmuş (Mağaza kredisi)",
      summaryTr: "Fiş yanında değil; görevli kimlikle mağaza hediye kartına iade öneriyor.",
      triggerTurnIndex: 3,
      branchTurns: [
        {
          id: "dlg-a1-05-tw4",
          speaker: "B",
          en: "Ugh, I looked everywhere in my car, and I can't find the receipt. Can you look it up with my card?",
          tr: "Ah, arabada her yere baktım ama fişi bulamıyorum. Kartımdan sorgulayabilir misiniz?",
          breathGroups: [
            "Ugh, I looked everywhere in my car,",
            "and I can't find the receipt.",
            "Can you look it up with my card?",
          ],
          keyExpression: {
            en: "look it up with my card",
            tr: "fişi ödeme kartı üzerinden sistemde bulmak",
          },
        },
        {
          id: "dlg-a1-05-tw5",
          speaker: "A",
          en: "Let's try tapping your card first. Hmm, it's not pulling up, so I can put the full amount on a store gift card with your ID.",
          tr: "Önce kartınızı okutmayı deneyelim. Hım, sistemde çıkmadı; o yüzden kimliğinizle tam tutarı mağaza hediye kartına yükleyebilirim.",
          breathGroups: [
            "Let's try tapping your card first.",
            "Hmm, it's not pulling up,",
            "so I can put the full amount on a store gift card with your ID.",
          ],
          keyExpression: {
            en: "store gift card / store credit",
            tr: "mağaza içinde harcanabilen iade kartı",
          },
        },
        {
          id: "dlg-a1-05-tw6",
          speaker: "B",
          en: "Oh, store credit totally works since I shop here every week anyway. Here's my driver's license.",
          tr: "Aa mağaza kredisi kesinlikle uyar, zaten her hafta buradan alışveriş yapıyorum. Buyurun ehliyetim.",
          breathGroups: [
            "Oh, store credit totally works",
            "since I shop here every week anyway.",
            "Here's my driver's license.",
          ],
        },
        {
          id: "dlg-a1-05-tw7",
          speaker: "A",
          en: "Perfect, you've got forty-two dollars loaded on this card. Just use it right at checkout!",
          tr: "Harika, bu karta kırk iki dolar yüklendi. Doğrudan kasada kullanabilirsiniz!",
          breathGroups: [
            "Perfect, you've got forty-two dollars loaded on this card.",
            "Just use it right at checkout!",
          ],
        },
      ],
      culturalNoteTr:
        "ABD'de fişini kaybetsen bile birçok mağaza ödeme kartından işlemi sorgular ('look it up with my card') veya ehliyet/kimlik karşılığı 'store credit' verir.",
    },
  },

  // A2-05: Otel Check-in Bankosu
  {
    id: "dlg-a2-05",
    level: "A2",
    category: "travel",
    titleTr: "Otel Check-in & Depozito Onayı",
    settingTr: "Miami · Otel resepsiyonu, öğleden sonra",
    durationSec: 46,
    defaultUserRole: "B",
    speakers: {
      A: {
        name: "Amber",
        roleTr: "Resepsiyonist",
        gender: "F",
        preferredVoiceId: "en_US-lessac-medium",
      },
      B: {
        name: "Lucas",
        roleTr: "Misafir",
        gender: "M",
        preferredVoiceId: "en_US-ryan-medium",
      },
    },
    turns: [
      {
        id: "dlg-a2-05-t1",
        speaker: "A",
        en: "Welcome in! Checking in with us today?",
        tr: "Hoş geldiniz! Bugün giriş mi yapıyorsunuz?",
        breathGroups: ["Welcome in!", "Checking in with us today?"],
      },
      {
        id: "dlg-a2-05-t2",
        speaker: "B",
        en: "Hi! Yes, I've got a reservation under Lucas Bennett for three nights.",
        tr: "Merhaba! Evet, Lucas Bennett adına üç gecelik rezervasyonum var.",
        breathGroups: [
          "Hi! Yes,",
          "I've got a reservation under Lucas Bennett for three nights.",
        ],
        keyExpression: {
          en: "a reservation under [Name]",
          tr: "[İsim] adına yapılmış rezervasyon",
        },
      },
      {
        id: "dlg-a2-05-t3",
        speaker: "A",
        en: "Got you right here, one king room. Could I see a photo ID and a credit card for incidentals?",
        tr: "Sizi hemen buldum, bir adet büyük yataklı oda. Fotoğraflı kimlik ve ek harcamalar için bir kredi kartı görebilir miyim?",
        breathGroups: [
          "Got you right here, one king room.",
          "Could I see a photo ID and a credit card for incidentals?",
        ],
        keyExpression: {
          en: "card for incidentals",
          tr: "oda servisi/hasar provizyonu için teminat kartı",
        },
      },
      {
        id: "dlg-a2-05-t4",
        speaker: "B",
        en: "Sure thing, here you go. Is the incidental hold refunded right after checkout?",
        tr: "Tabii, buyurun. Provizyon tutarı çıkıştan hemen sonra mı çözülüyor?",
        breathGroups: [
          "Sure thing, here you go.",
          "Is the incidental hold refunded right after checkout?",
        ],
      },
      {
        id: "dlg-a2-05-t5",
        speaker: "A",
        en: "Yep, we'll release the fifty-dollar hold as soon as you check out. Breakfast is from six-thirty to ten downstairs, and checkout is at eleven.",
        tr: "Evet, çıkış yapar yapmaz elli dolarlık provizyonu kaldırıyoruz. Kahvaltı alt katta altı buçuk ile on arası, çıkış ise on birde.",
        breathGroups: [
          "Yep, we'll release the fifty-dollar hold as soon as you check out.",
          "Breakfast is from six-thirty to ten downstairs,",
          "and checkout is at eleven.",
        ],
      },
      {
        id: "dlg-a2-05-t6",
        speaker: "B",
        en: "Awesome. Is there any chance I could get a room away from the elevator?",
        tr: "Harika. Asansörden uzak bir oda alma şansım var mı acaba?",
        breathGroups: [
          "Awesome.",
          "Is there any chance I could get a room away from the elevator?",
        ],
      },
      {
        id: "dlg-a2-05-t7",
        speaker: "A",
        en: "I've already put you at the end of the sixth floor, super quiet. Here's your key card packet, enjoy your stay!",
        tr: "Sizi şimdiden altıncı katın en sonuna verdim, çok sessiz. İşte oda kartlarınız, keyifli konaklamalar!",
        breathGroups: [
          "I've already put you at the end of the sixth floor, super quiet.",
          "Here's your key card packet, enjoy your stay!",
        ],
      },
    ],
    culturalNoteTr:
      "ABD otellerinde oda ücreti önceden ödenmiş olsa bile resepsiyon neredeyse her zaman 'a credit card for incidentals' (ek harcama provizyonu) ister; harcama yapmazsan çıkışta iade olur.",
    twist: {
      id: "dlg-a2-05-twist",
      labelTr: "Oda henüz hazır değil (Ücretsiz yükseltme)",
      summaryTr: "Erken geldin ve oda temizlikte; nazikçe konuşunca ücretsiz üst oda veya valiz emaneti alıyorsun.",
      triggerTurnIndex: 2,
      branchTurns: [
        {
          id: "dlg-a2-05-tw3",
          speaker: "A",
          en: "I see your king room right here, Lucas. Housekeeping is still finishing up that floor, so it won't be ready until about three.",
          tr: "Büyük yataklı odanızı görüyorum Lucas. Kat hizmetleri o katı hâlâ bitiriyor, o yüzden saat üç civarına kadar hazır olmayacak.",
          breathGroups: [
            "I see your king room right here, Lucas.",
            "Housekeeping is still finishing up that floor,",
            "so it won't be ready until about three.",
          ],
        },
        {
          id: "dlg-a2-05-tw4",
          speaker: "B",
          en: "Ah, got it, I know I'm a little early. Do you happen to have any other room ready right now, or could I leave my suitcase with you?",
          tr: "Anladım, biraz erken geldiğimin farkındayım. Şu an hazır olan başka bir odanız var mı, yoksa valizimi size bırakabilir miyim?",
          breathGroups: [
            "Ah, got it, I know I'm a little early.",
            "Do you happen to have any other room ready right now,",
            "or could I leave my suitcase with you?",
          ],
          keyExpression: {
            en: "Do you happen to have...?",
            tr: "Acaba elinizde ... bulunur mu? (çok kibar ABD kalıbı)",
          },
        },
        {
          id: "dlg-a2-05-tw5",
          speaker: "A",
          en: "Let me check real quick. Actually, I have a corner suite with a balcony ready right now, and I can bump you up at no extra charge.",
          tr: "Hızlıca bakayım. Aslında balkonlu bir köşe süit şu an hazır, sizi ek ücret almadan oraya yükseltebilirim.",
          breathGroups: [
            "Let me check real quick.",
            "Actually, I have a corner suite with a balcony ready right now,",
            "and I can bump you up at no extra charge.",
          ],
          keyExpression: {
            en: "bump you up at no extra charge",
            tr: "ücretsiz olarak üst odaya yükseltmek",
          },
        },
        {
          id: "dlg-a2-05-tw6",
          speaker: "B",
          en: "Seriously? That would be amazing, thank you so much! Here's my ID and card for incidentals.",
          tr: "Cidden mi? Bu harika olur, çok teşekkür ederim! Buyurun kimliğim ve provizyon kartım.",
          breathGroups: [
            "Seriously? That would be amazing, thank you so much!",
            "Here's my ID and card for incidentals.",
          ],
        },
        {
          id: "dlg-a2-05-tw7",
          speaker: "A",
          en: "My pleasure! You're in room eight-oh-four, elevators are right around the corner. Enjoy the view!",
          tr: "Rica ederim! Sekiz yüz dört numaradasınız, asansörler hemen köşede. Manzaranın tadını çıkarın!",
          breathGroups: [
            "My pleasure!",
            "You're in room eight-oh-four, elevators are right around the corner.",
            "Enjoy the view!",
          ],
        },
      ],
      culturalNoteTr:
        "ABD otellerinde erken girişte talepkâr olmadan 'I know I'm a little early, do you happen to have anything ready?' diye sormak çoğu zaman ücretsiz oda yükseltmesinin ('complimentary upgrade') kapısını açar.",
    },
  },

  // B1-05: TSA Havalimanı Güvenlik Kontrolü
  {
    id: "dlg-b1-05",
    level: "B1",
    category: "travel",
    titleTr: "TSA Havalimanı Güvenlik Kontrolü",
    settingTr: "New York JFK · TSA güvenlik şeridi",
    durationSec: 46,
    defaultUserRole: "B",
    speakers: {
      A: {
        name: "Officer Cole",
        roleTr: "TSA Görevlisi",
        gender: "M",
        preferredVoiceId: "en_US-ryan-medium",
      },
      B: {
        name: "Sofia",
        roleTr: "Yolcu",
        gender: "F",
        preferredVoiceId: "en_US-lessac-medium",
      },
    },
    turns: [
      {
        id: "dlg-b1-05-t1",
        speaker: "A",
        en: "Step right up to the blue line, please. Just your ID, no need for the boarding pass at this scanner.",
        tr: "Lütfen mavi çizgiye doğru ilerleyin. Sadece kimliğiniz yeter, bu tarayıcıda biniş kartına gerek yok.",
        breathGroups: [
          "Step right up to the blue line, please.",
          "Just your ID, no need for the boarding pass at this scanner.",
        ],
        keyExpression: {
          en: "Step right up",
          tr: "hemen öne / çizgiye doğru ilerleyin",
        },
      },
      {
        id: "dlg-b1-05-t2",
        speaker: "B",
        en: "Here's my passport. Do laptops and liquids need to come out of my backpack in this lane?",
        tr: "Buyurun pasaportum. Bu şeritte dizüstü bilgisayar ve sıvıların sırt çantamdan çıkması gerekiyor mu?",
        breathGroups: [
          "Here's my passport.",
          "Do laptops and liquids need to come out of my backpack in this lane?",
        ],
      },
      {
        id: "dlg-b1-05-t3",
        speaker: "A",
        en: "Nope, we've got the new scanners here, so leave everything inside your bag. Just empty your pockets completely and take off your hoodie.",
        tr: "Hayır, burada yeni tarayıcılar var, o yüzden her şeyi çantanızda bırakın. Sadece ceplerinizi tamamen boşaltıp kapüşonlunuzu çıkarın.",
        breathGroups: [
          "Nope, we've got the new scanners here,",
          "so leave everything inside your bag.",
          "Just empty your pockets completely and take off your hoodie.",
        ],
      },
      {
        id: "dlg-b1-05-t4",
        speaker: "B",
        en: "Got it. What about my sneakers, do those stay on or go in the bin?",
        tr: "Anladım. Peki spor ayakkabılarım, ayağımda mı kalıyor yoksa kutuya mı koyayım?",
        breathGroups: [
          "Got it.",
          "What about my sneakers, do those stay on or go in the bin?",
        ],
        keyExpression: {
          en: "go in the bin",
          tr: "güvenlik tepsisine/kutusuna koyulmak",
        },
      },
      {
        id: "dlg-b1-05-t5",
        speaker: "A",
        en: "Shoes gotta come off in the standard lane. Push your bins all the way onto the rollers and step inside the body scanner when I wave you through.",
        tr: "Standart şeritte ayakkabılar çıkmalı. Kutuları silindirlere kadar itin ve size işaret ettiğimde vücut tarayıcının içine girin.",
        breathGroups: [
          "Shoes gotta come off in the standard lane.",
          "Push your bins all the way onto the rollers",
          "and step inside the body scanner when I wave you through.",
        ],
        connectedSpeechTip: {
          written: "gotta come off",
          spokenHint: "god-duh kum off",
          noteTr: "ABD'de günlük talimatlarda 'have got to' yerine çok sık 'gotta' kullanılır.",
        },
      },
      {
        id: "dlg-b1-05-t6",
        speaker: "B",
        en: "All clear on my side. Grabbing my bins from the belt now, thanks!",
        tr: "Benim tarafım temiz. Şimdi banttan kutularımı alıyorum, teşekkürler!",
        breathGroups: [
          "All clear on my side.",
          "Grabbing my bins from the belt now, thanks!",
        ],
      },
    ],
    culturalNoteTr:
      "ABD havalimanlarında TSA kuralları şeritten şeride değişir: yeni 3D tarayıcı olan şeritlerde laptop çantada kalırken eski şeritlerde çıkarılır. Kısa ve net 'Do laptops need to come out in this lane?' sorusu her zaman iş görür.",
    twist: {
      id: "dlg-b1-05-twist",
      labelTr: "Çantada unutulan su şişesi (Ek kontrol)",
      summaryTr: "Çantan yan şeride çekildi; içinde unuttuğun su şişesi yüzünden ek çanta araması yapılıyor.",
      triggerTurnIndex: 4,
      branchTurns: [
        {
          id: "dlg-b1-05-tw5",
          speaker: "A",
          en: "Hey, whose black backpack is this? It got pulled to the side for a bag check. Any liquids or water bottles inside?",
          tr: "Hey, bu siyah sırt çantası kimin? Çanta kontrolü için kenara çekildi. İçinde sıvı veya su şişesi var mı?",
          breathGroups: [
            "Hey, whose black backpack is this?",
            "It got pulled to the side for a bag check.",
            "Any liquids or water bottles inside?",
          ],
          keyExpression: {
            en: "pulled to the side for a bag check",
            tr: "ek kontrol için yan şeride alınmak",
          },
        },
        {
          id: "dlg-b1-05-tw6",
          speaker: "B",
          en: "Oh no, that's mine! I totally forgot I had a half-full water bottle in the side pocket. Feel free to toss it.",
          tr: "Eyvah, benimki o! Yan cepte yarısı dolu bir su şişesi kaldığını tamamen unutmuşum. Rahatlıkla atabilirsiniz.",
          breathGroups: [
            "Oh no, that's mine!",
            "I totally forgot I had a half-full water bottle in the side pocket.",
            "Feel free to toss it.",
          ],
          keyExpression: {
            en: "Feel free to toss it",
            tr: "rahatlıkla çöpe atabilirsiniz",
          },
        },
        {
          id: "dlg-b1-05-tw7",
          speaker: "A",
          en: "Appreciate the honesty. Just keep your hands back while I open the zipper, I'll dump the bottle and re-run the bag real quick.",
          tr: "Dürüstlüğünüz için sağ olun. Ben fermuarı açarken ellerinizi geride tutun, şişeyi atıp çantayı hızlıca tekrar geçireyim.",
          breathGroups: [
            "Appreciate the honesty.",
            "Just keep your hands back while I open the zipper,",
            "I'll dump the bottle and re-run the bag real quick.",
          ],
        },
        {
          id: "dlg-b1-05-tw8",
          speaker: "B",
          en: "Of course, stepping back now. Thanks for handling that so fast!",
          tr: "Tabii, hemen geri çekiliyorum. Bu kadar hızlı hallettiğiniz için teşekkürler!",
          breathGroups: [
            "Of course, stepping back now.",
            "Thanks for handling that so fast!",
          ],
        },
      ],
      culturalNoteTr:
        "TSA ek çanta kontrolünde kural çok nettir: görevli çantanı açarken asla fermuara dokunma ('keep your hands back'); sadece sözlü olarak izin ver ve bekle.",
    },
  },

  // B2-05: Urgent Care / Acil Poliklinik Kaydı
  {
    id: "dlg-b2-05",
    level: "B2",
    category: "daily",
    titleTr: "Urgent Care Kliniğinde Kayıt & Şikâyet",
    settingTr: "Seattle · Mahalle Urgent Care polikliniği",
    durationSec: 50,
    defaultUserRole: "B",
    speakers: {
      A: {
        name: "Hannah",
        roleTr: "Klinik Kayıt Görevlisi",
        gender: "F",
        preferredVoiceId: "en_US-lessac-medium",
      },
      B: {
        name: "Omar",
        roleTr: "Hasta",
        gender: "M",
        preferredVoiceId: "en_US-ryan-medium",
      },
    },
    turns: [
      {
        id: "dlg-b2-05-t1",
        speaker: "A",
        en: "Hi there, welcome to City Urgent Care. Are you a walk-in, or did you reserve a spot online?",
        tr: "Merhaba, City Urgent Care'e hoş geldiniz. Randevusuz mu geldiniz, yoksa internetten sıra mı ayırttınız?",
        breathGroups: [
          "Hi there, welcome to City Urgent Care.",
          "Are you a walk-in, or did you reserve a spot online?",
        ],
        keyExpression: {
          en: "walk-in",
          tr: "randevusuz doğrudan gelen hasta/müşteri",
        },
      },
      {
        id: "dlg-b2-05-t2",
        speaker: "B",
        en: "I'm a walk-in. I've had a sharp earache and a mild fever since last night, and my regular clinic is booked out all week.",
        tr: "Randevusuz geldim. Dün geceden beri keskin bir kulak ağrım ve hafif ateşim var, kendi kliniğim de bütün hafta dolu.",
        breathGroups: [
          "I'm a walk-in.",
          "I've had a sharp earache and a mild fever since last night,",
          "and my regular clinic is booked out all week.",
        ],
        keyExpression: {
          en: "booked out all week",
          tr: "tüm hafta randevularının dolu olması",
        },
      },
      {
        id: "dlg-b2-05-t3",
        speaker: "A",
        en: "Sorry you're feeling rough, we can definitely get you seen in about twenty minutes. Could I grab your ID and insurance card?",
        tr: "Kötü hissetmenize üzüldüm, yaklaşık yirmi dakika içinde kesinlikle muayeneye alabiliriz. Kimliğinizle sigorta kartınızı alabilir miyim?",
        breathGroups: [
          "Sorry you're feeling rough,",
          "we can definitely get you seen in about twenty minutes.",
          "Could I grab your ID and insurance card?",
        ],
      },
      {
        id: "dlg-b2-05-t4",
        speaker: "B",
        en: "Here you go. Could you double-check if you guys are in-network with my plan before I fill out the intake form?",
        tr: "Buyurun. Kayıt formunu doldurmadan önce sigorta planımla anlaşmalı olup olmadığınızı kontrol edebilir misiniz?",
        breathGroups: [
          "Here you go.",
          "Could you double-check if you guys are in-network with my plan",
          "before I fill out the intake form?",
        ],
        keyExpression: {
          en: "in-network with my plan",
          tr: "sigorta planının anlaşmalı kurum ağında olmak",
        },
      },
      {
        id: "dlg-b2-05-t5",
        speaker: "A",
        en: "Yep, just verified it. You're in-network, so your urgent care copay today is thirty-five dollars.",
        tr: "Evet, az önce doğruladım. Anlaşmalı ağdasınız, o yüzden bugünkü acil poliklinik katkı payınız otuz beş dolar.",
        breathGroups: [
          "Yep, just verified it.",
          "You're in-network, so your urgent care copay today is thirty-five dollars.",
        ],
      },
      {
        id: "dlg-b2-05-t6",
        speaker: "B",
        en: "Great, that's way cheaper than the ER. I'll fill out the clipboard form and bring it right back.",
        tr: "Harika, bu hastane acil servisinden çok daha ucuz. Formu doldurup hemen geri getireceğim.",
        breathGroups: [
          "Great, that's way cheaper than the ER.",
          "I'll fill out the clipboard form and bring it right back.",
        ],
      },
    ],
    culturalNoteTr:
      "ABD'de hayati tehlike olmayan kulak iltihabı, boğaz testi veya küçük burkulmalarda hastane aciline ('ER') değil 'Urgent Care'e gidilir; yoksa fatura binlerce dolara çıkabilir. Önce her zaman 'Are you in-network?' diye sorulur.",
    twist: {
      id: "dlg-b2-05-twist",
      labelTr: "Sigorta ağı dışı (Nakit fiyat indirimi)",
      summaryTr: "Sigortan bu klinikle anlaşmalı değil; şeffaf nakit ('self-pay') fiyatını sorup sürpriz faturadan kurtuluyorsun.",
      triggerTurnIndex: 4,
      branchTurns: [
        {
          id: "dlg-b2-05-tw5",
          speaker: "A",
          en: "Good thing you asked. Your specific plan actually comes up out-of-network at this location, which means your insurer might bill a high deductible.",
          tr: "İyi ki sordunuz. Sizin planınız bu şubede anlaşma dışı görünüyor, yani sigortanız yüksek bir muafiyet faturası çıkarabilir.",
          breathGroups: [
            "Good thing you asked.",
            "Your specific plan actually comes up out-of-network at this location,",
            "which means your insurer might bill a high deductible.",
          ],
          keyExpression: {
            en: "out-of-network / deductible",
            tr: "anlaşma dışı kurum / sigortanın karşılamaya başlamadan önce ödenen muafiyet",
          },
        },
        {
          id: "dlg-b2-05-tw6",
          speaker: "B",
          en: "Whoa, thanks for catching that. What's your flat self-pay rate for a basic visit without running insurance?",
          tr: "Vay, bunu yakaladığınız için teşekkürler. Sigortayı devreye sokmadan temel muayene için sabit nakit ücretiniz nedir?",
          breathGroups: [
            "Whoa, thanks for catching that.",
            "What's your flat self-pay rate for a basic visit",
            "without running insurance?",
          ],
          keyExpression: {
            en: "flat self-pay rate",
            tr: "sigortasız sabit peşin muayene ücreti",
          },
        },
        {
          id: "dlg-b2-05-tw7",
          speaker: "A",
          en: "Our self-pay visit is one hundred twenty-five flat, and that covers the exam plus any quick ear or strep check.",
          tr: "Sigortasız muayenemiz sabit yüz yirmi beş dolar; bu tutar muayene ile hızlı kulak veya boğaz testini kapsıyor.",
          breathGroups: [
            "Our self-pay visit is one hundred twenty-five flat,",
            "and that covers the exam plus any quick ear or strep check.",
          ],
        },
        {
          id: "dlg-b2-05-tw8",
          speaker: "B",
          en: "Let's definitely do the self-pay rate so there are no surprise bills later. Could I get an itemized receipt after the visit?",
          tr: "Sonradan sürpriz fatura çıkmaması için kesinlikle peşin tarifeyi yapalım. Muayene sonrası kalem kalem makbuz alabilir miyim?",
          breathGroups: [
            "Let's definitely do the self-pay rate",
            "so there are no surprise bills later.",
            "Could I get an itemized receipt after the visit?",
          ],
        },
      ],
      culturalNoteTr:
        "ABD sağlık sisteminde 'out-of-network' çıkarsan sigortasız 'self-pay rate' (nakit sabit tarife) sormak çoğu zaman sigortadan geçirmekten yüzlerce dolar daha ucuz ve şeffaftır.",
    },
  },

  // C1-05: DMV Ehliyet & REAL ID İşlemi
  {
    id: "dlg-c1-05",
    level: "C1",
    category: "daily",
    titleTr: "DMV'de Ehliyet Yenileme & REAL ID",
    settingTr: "Kaliforniya · DMV 14 numaralı gişe",
    durationSec: 52,
    defaultUserRole: "B",
    speakers: {
      A: {
        name: "Sandra",
        roleTr: "DMV Görevlisi",
        gender: "F",
        preferredVoiceId: "en_US-lessac-medium",
      },
      B: {
        name: "Jason",
        roleTr: "Başvuru Sahibi",
        gender: "M",
        preferredVoiceId: "en_US-ryan-medium",
      },
    },
    turns: [
      {
        id: "dlg-c1-05-t1",
        speaker: "A",
        en: "Number Bravo four-twelve! Hi, what brings you into the DMV today?",
        tr: "B dört yüz on iki numara! Merhaba, bugün DMV'ye hangi işlem için geldiniz?",
        breathGroups: [
          "Number Bravo four-twelve!",
          "Hi, what brings you into the DMV today?",
        ],
      },
      {
        id: "dlg-c1-05-t2",
        speaker: "B",
        en: "Hey there! I'm renewing my driver's license and upgrading to a REAL ID while I'm at it. I filled out the online application ahead of time.",
        tr: "Merhaba! Ehliyetimi yeniliyorum ve gelmişken REAL ID'ye de yükseltiyorum. Çevrimiçi başvuruyu önceden doldurdum.",
        breathGroups: [
          "Hey there!",
          "I'm renewing my driver's license and upgrading to a REAL ID while I'm at it.",
          "I filled out the online application ahead of time.",
        ],
        keyExpression: {
          en: "while I'm at it",
          tr: "hazır el atmışken / gelmişken onu da aradan çıkarmak",
        },
      },
      {
        id: "dlg-c1-05-t3",
        speaker: "A",
        en: "Smart move, that saves us both ten minutes. Let me see your confirmation code, your passport, and two printed proofs of residency.",
        tr: "Akıllıca, bu ikimize de on dakika kazandırır. Onay kodunuzu, pasaportunuzu ve iki adet basılı ikamet kanıtınızı görebilir miyim?",
        breathGroups: [
          "Smart move, that saves us both ten minutes.",
          "Let me see your confirmation code, your passport,",
          "and two printed proofs of residency.",
        ],
        keyExpression: {
          en: "proofs of residency",
          tr: "eyalette ikamet ettiğini kanıtlayan fatura/kira belgeleri",
        },
      },
      {
        id: "dlg-c1-05-t4",
        speaker: "B",
        en: "Got my passport, my signed apartment lease, and last month's electric bill right here in this folder.",
        tr: "Pasaportum, imzalı daire kira kontratım ve geçen ayın elektrik faturası hemen bu dosyada.",
        breathGroups: [
          "Got my passport, my signed apartment lease,",
          "and last month's electric bill right here in this folder.",
        ],
      },
      {
        id: "dlg-c1-05-t5",
        speaker: "A",
        en: "Everything matches down to the apartment number. Go ahead and read line three on the vision chart behind me, then we'll get your photo taken at station four.",
        tr: "Daire numarasına kadar her şey birebir tutuyor. Arkamdaki göz tablosunda üçüncü satırı okuyun, sonra dört numaralı masada fotoğrafınızı çektirelim.",
        breathGroups: [
          "Everything matches down to the apartment number.",
          "Go ahead and read line three on the vision chart behind me,",
          "then we'll get your photo taken at station four.",
        ],
      },
      {
        id: "dlg-c1-05-t6",
        speaker: "B",
        en: "Awesome. And the paper temporary license is valid until the plastic card shows up in the mail, right?",
        tr: "Harika. Plastik kart postayla gelene kadar kağıt geçici ehliyet geçerli oluyor, değil mi?",
        breathGroups: [
          "Awesome.",
          "And the paper temporary license is valid",
          "until the plastic card shows up in the mail, right?",
        ],
      },
    ],
    culturalNoteTr:
      "ABD'de iç hat uçuşları için 'REAL ID' (yıldızlı eyalet kimliği/ehliyeti) zorunludur. DMV gişelerinde belge kuralları çok katıdır; telefon ekranı yerine basılı iki ikamet belgesi götürmek gerekir.",
    twist: {
      id: "dlg-c1-05-twist",
      labelTr: "İkinci ikamet belgesi reddedildi (Alternatif kanıt)",
      summaryTr: "Elektrik faturası oda arkadaşının adına çıktığı için kabul edilmiyor; mobil bankadan basılı adres belgesiyle çözüm üretiyorsun.",
      triggerTurnIndex: 3,
      branchTurns: [
        {
          id: "dlg-c1-05-tw4",
          speaker: "B",
          en: "Here's my passport, my lease, and our electric bill. Wait, the electric bill actually has my roommate's name on it, is that gonna be an issue?",
          tr: "Buyurun pasaportum, kontratım ve elektrik faturamız. Bir dakika, elektrik faturasında aslında oda arkadaşımın adı yazıyor, bu sorun olur mu?",
          breathGroups: [
            "Here's my passport, my lease, and our electric bill.",
            "Wait, the electric bill actually has my roommate's name on it,",
            "is that gonna be an issue?",
          ],
        },
        {
          id: "dlg-c1-05-tw5",
          speaker: "A",
          en: "Yeah, unfortunately both residency documents have to show your exact legal name. Do you happen to have a bank statement, car registration, or pay stub on you?",
          tr: "Evet, maalesef iki ikamet belgesinde de tam yasal adınızın yazması gerekiyor. Yanınızda banka hesap özeti, araç ruhsatı veya maaş bordrosu bulunur mu?",
          breathGroups: [
            "Yeah, unfortunately both residency documents have to show your exact legal name.",
            "Do you happen to have a bank statement, car registration, or pay stub on you?",
          ],
          keyExpression: {
            en: "bank statement / pay stub",
            tr: "banka hesap ekstresi / maaş bordrosu",
          },
        },
        {
          id: "dlg-c1-05-tw6",
          speaker: "B",
          en: "Wait, I actually keep my vehicle registration in my glove box, and I also have my latest bank statement PDF. If I run out to my car for two minutes, do I lose my spot in line?",
          tr: "Durun, araç ruhsatım aslında torpido gözünde duruyor, ayrıca son banka ekstrem de var. İki dakikalığına arabama koşup alsam sıramı kaybeder miyim?",
          breathGroups: [
            "Wait, I actually keep my vehicle registration in my glove box,",
            "and I also have my latest bank statement PDF.",
            "If I run out to my car for two minutes, do I lose my spot in line?",
          ],
        },
        {
          id: "dlg-c1-05-tw7",
          speaker: "A",
          en: "Not at all, I'll hold your folder right here and give you a return pass so you can walk straight back to window fourteen.",
          tr: "Hiç sorun değil, dosyanızı burada bekletip size dönüş kartı vereceğim, böylece doğrudan on dört numaralı gişeye geri gelebilirsiniz.",
          breathGroups: [
            "Not at all, I'll hold your folder right here",
            "and give you a return pass so you can walk straight back to window fourteen.",
          ],
        },
      ],
      culturalNoteTr:
        "ABD resmi dairelerinde ('DMV') bir belge eksik çıktığında panik yapmak yerine sakinçe 'If I grab it from my car, can I get a return pass?' diye sormak saatlerce tekrar sıra beklemekten kurtarır.",
    },
  },

  // C2-05: Müşteri Hizmetleri Telefonu (Fatura İtirazı)
  {
    id: "dlg-c2-05",
    level: "C2",
    category: "pro",
    titleTr: "Müşteri Hizmetleri Hattında Fatura İtirazı",
    settingTr: "Telefon görüşmesi · İnternet sağlayıcısı fatura destek hattı",
    durationSec: 56,
    defaultUserRole: "B",
    speakers: {
      A: {
        name: "Derek",
        roleTr: "Müşteri Temsilcisi",
        gender: "M",
        preferredVoiceId: "en_US-ryan-medium",
      },
      B: {
        name: "Rachel",
        roleTr: "Abone",
        gender: "F",
        preferredVoiceId: "en_US-lessac-medium",
      },
    },
    turns: [
      {
        id: "dlg-c2-05-t1",
        speaker: "A",
        en: "Thanks for holding, this is Derek in billing. I've got your account pulled up, how can I help you today?",
        tr: "Beklediğiniz için teşekkürler, fatura biriminden Derek. Hesabınızı açtım, bugün size nasıl yardımcı olabilirim?",
        breathGroups: [
          "Thanks for holding, this is Derek in billing.",
          "I've got your account pulled up, how can I help you today?",
        ],
      },
      {
        id: "dlg-c2-05-t2",
        speaker: "B",
        en: "Hi Derek. I'm calling because my monthly internet bill suddenly jumped by thirty-five dollars, and there's a router rental fee even though I returned your modem two months ago.",
        tr: "Merhaba Derek. Aylık internet faturam aniden otuz beş dolar arttığı ve modeminizi iki ay önce iade etmeme rağmen modem kira ücreti yansıtıldığı için arıyorum.",
        breathGroups: [
          "Hi Derek.",
          "I'm calling because my monthly internet bill suddenly jumped by thirty-five dollars,",
          "and there's a router rental fee even though I returned your modem two months ago.",
        ],
      },
      {
        id: "dlg-c2-05-t3",
        speaker: "A",
        en: "Let me look into the ledger. Okay, I see your promotional rate expired last cycle, and the warehouse hadn't closed out the equipment return yet.",
        tr: "Hesap dökümüne bir bakayım. Tamam, promosyon döneminiz geçen fatura döneminde bitmiş ve depo cihaz iadesini sistemde henüz kapatmamış.",
        breathGroups: [
          "Let me look into the ledger.",
          "Okay, I see your promotional rate expired last cycle,",
          "and the warehouse hadn't closed out the equipment return yet.",
        ],
        keyExpression: {
          en: "promotional rate expired",
          tr: "indirimli kampanya döneminin sona ermesi",
        },
      },
      {
        id: "dlg-c2-05-t4",
        speaker: "B",
        en: "I actually still have the drop-off tracking receipt right in front of me. Can we waive those two months of rental fees retroactively and see what retention rate you can offer?",
        tr: "Teslim takip makbuzu hâlâ önümde duruyor. O iki aylık kira ücretini geriye dönük silip mevcut müşteriyi tutma tarifesinden ne sunabileceğinize bakabilir miyiz?",
        breathGroups: [
          "I actually still have the drop-off tracking receipt right in front of me.",
          "Can we waive those two months of rental fees retroactively",
          "and see what retention rate you can offer?",
        ],
        keyExpression: {
          en: "waive ... retroactively / retention rate",
          tr: "geriye dönük ücreti silmek / sadakat (müşteri tutma) tarifesi",
        },
      },
      {
        id: "dlg-c2-05-t5",
        speaker: "A",
        en: "If you read me that tracking number, I can credit thirty dollars right now and lock you into a fresh twelve-month loyalty rate at sixty-five a month.",
        tr: "Bana o takip numarasını okursanız şu an otuz dolar iade tanımlayıp sizi aylık altmış beş dolardan yeni on iki aylık sadakat tarifesine sabitleyebilirim.",
        breathGroups: [
          "If you read me that tracking number,",
          "I can credit thirty dollars right now",
          "and lock you into a fresh twelve-month loyalty rate at sixty-five a month.",
        ],
      },
      {
        id: "dlg-c2-05-t6",
        speaker: "B",
        en: "That works for me. Before we hang up, could you email me the confirmation number and the updated statement so I have it in writing?",
        tr: "Bu bana uyar. Kapatmadan önce yazılı kaydım olması için onay numarasını ve güncellenmiş ekstre özetini e-posta atabilir misiniz?",
        breathGroups: [
          "That works for me.",
          "Before we hang up, could you email me the confirmation number",
          "and the updated statement so I have it in writing?",
        ],
        keyExpression: {
          en: "have it in writing",
          tr: "yazılı kanıt / onay olarak elinde bulunmak",
        },
      },
    ],
    culturalNoteTr:
      "ABD'de internet ve GSM faturaları 12 ay sonunda otomatik zamlanır. Kibar ama net biçimde 'retention department / loyalty rate' istemek ve sonunda 'confirmation number in writing' talep etmek en etkili stratejidir.",
    twist: {
      id: "dlg-c2-05-twist",
      labelTr: "İlk temsilci yetkisiz (Süpervizöre sakin aktarım)",
      summaryTr: "İlk temsilci indirim yetkisinin olmadığını söylüyor; tartışmadan 'retention / supervisor' aktarımı isteyip sorunu çözüyorsun.",
      triggerTurnIndex: 4,
      branchTurns: [
        {
          id: "dlg-c2-05-tw5",
          speaker: "A",
          en: "I hear your frustration, Rachel, I really do. Unfortunately my screen only lets me waive one month of the router fee, and those lower promo rates are strictly for new sign-ups.",
          tr: "Sıkıntınızı anlıyorum Rachel, gerçekten anlıyorum. Maalesef ekranım sadece bir aylık modem ücretini silmeme izin veriyor ve düşük promosyon fiyatları yalnızca yeni abonelere açık.",
          breathGroups: [
            "I hear your frustration, Rachel, I really do.",
            "Unfortunately my screen only lets me waive one month of the router fee,",
            "and those lower promo rates are strictly for new sign-ups.",
          ],
        },
        {
          id: "dlg-c2-05-tw6",
          speaker: "B",
          en: "I totally get that you're limited by what your system allows, and I appreciate you checking. Since I have proof of return and a competitor offering sixty-five in my building, could you transfer me to customer retention or a supervisor who has override authority?",
          tr: "Sisteminizin sizi kısıtladığını çok iyi anlıyorum ve kontrol ettiğiniz için sağ olun. İade kanıtım olduğu ve binamda rakip firma altmış beş dolar teklif ettiği için beni müşteri tutma birimine veya yetkili bir süpervizöre aktarabilir misiniz?",
          breathGroups: [
            "I totally get that you're limited by what your system allows,",
            "and I appreciate you checking.",
            "Since I have proof of return and a competitor offering sixty-five in my building,",
            "could you transfer me to customer retention or a supervisor who has override authority?",
          ],
          keyExpression: {
            en: "override authority",
            tr: "sistem kısıtını aşma / istisna onay yetkisi",
          },
        },
        {
          id: "dlg-c2-05-tw7",
          speaker: "A",
          en: "Absolutely, I respect how calm you're being about it. Give me thirty seconds to brief the retention lead so you don't have to repeat your whole story from scratch.",
          tr: "Elbette, bu kadar sakin yaklaşmanıza saygı duyuyorum. Tüm hikâyeyi baştan anlatmak zorunda kalmamanız için sadakat ekibi liderine otuz saniye özet geçeyim.",
          breathGroups: [
            "Absolutely, I respect how calm you're being about it.",
            "Give me thirty seconds to brief the retention lead",
            "so you don't have to repeat your whole story from scratch.",
          ],
        },
        {
          id: "dlg-c2-05-tw8",
          speaker: "B",
          en: "Thanks a ton, Derek. I'll stay on the line, and I really appreciate you noting my tracking number on the ticket.",
          tr: "Çok teşekkürler Derek. Hatta bekliyorum ve takip numaramı kayda işlediğiniz için gerçekten minnettarım.",
          breathGroups: [
            "Thanks a ton, Derek.",
            "I'll stay on the line,",
            "and I really appreciate you noting my tracking number on the ticket.",
          ],
        },
      ],
      culturalNoteTr:
        "ABD çağrı merkezlerinde ilk temsilciye kızmak yerine empati kurup ('I know you're limited by your system') 'customer retention' veya 'override authority' istemek seni neredeyse her zaman yetkili masaya taşır.",
    },
  },
];

/**
 * Mevcut 12 ikonik ABD senaryosuna eklenen "Sürpriz / B Planı" kırılmaları
 * (+6 yeni mekanla toplam 18 sürprizli senaryo: A1–C2 her seviyede güçlü B Planı kapsamı!)
 */
export const DIALOGUE_TWISTS_BY_ID: Readonly<Record<string, DialogueTwist>> = {
  // Starbucks (dlg-a1-01): Yulaf sütü bitmiş → badem sütü / ikame seçimi
  "dlg-a1-01": {
    id: "dlg-a1-01-twist",
    labelTr: "Yulaf sütü bitmiş (Alternatif süt seçimi)",
    summaryTr: "Sabah yoğunluğunda yulaf sütü tükenmiş; barista hemen başka bir süt öneriyor.",
    triggerTurnIndex: 2,
    branchTurns: [
      {
        id: "dlg-a1-01-tw3",
        speaker: "A",
        en: "Oh, quick heads-up, we actually just ran out of oat milk five minutes ago. Would almond milk or soy work instead?",
        tr: "Aa hızlıca haber vereyim, beş dakika önce yulaf sütümüz bitti. Yerine badem sütü ya da soya olur mu?",
        breathGroups: [
          "Oh, quick heads-up,",
          "we actually just ran out of oat milk five minutes ago.",
          "Would almond milk or soy work instead?",
        ],
        keyExpression: {
          en: "just ran out of",
          tr: "az önce tükendi / kalmadı",
        },
      },
      {
        id: "dlg-a1-01-tw4",
        speaker: "B",
        en: "No worries at all! Let's do almond milk with just two pumps of vanilla, and a bacon gouda warmed up.",
        tr: "Hiç dert değil! Sadece iki pompa vanilyayla badem sütü yapalım, bir de ısıtılmış bacon gouda olsun.",
        breathGroups: [
          "No worries at all!",
          "Let's do almond milk with just two pumps of vanilla,",
          "and a bacon gouda warmed up.",
        ],
        keyExpression: {
          en: "No worries at all!",
          tr: "Hiç sorun değil! (ABD'de en doğal rahatlatıcı tepki)",
        },
      },
      {
        id: "dlg-a1-01-tw5",
        speaker: "A",
        en: "Appreciate you being so chill about it! Can I grab a name for the cup?",
        tr: "Bu kadar anlayışlı olduğun için sağ ol! Bardak için bir isim alabilir miyim?",
        breathGroups: [
          "Appreciate you being so chill about it!",
          "Can I grab a name for the cup?",
        ],
      },
      {
        id: "dlg-a1-01-tw6",
        speaker: "B",
        en: "It's Sam. I'll just tap my card right here.",
        tr: "Sam. Kartımı hemen şuraya okutayım.",
        breathGroups: ["It's Sam.", "I'll just tap my card right here."],
      },
      {
        id: "dlg-a1-01-tw7",
        speaker: "A",
        en: "All set, eleven forty-five. We'll have that right out at the pickup counter for you!",
        tr: "Tamamdır, on bir kırk beş. Teslim tezgâhından hemen çıkarıyoruz!",
        breathGroups: [
          "All set, eleven forty-five.",
          "We'll have that right out at the pickup counter for you!",
        ],
      },
    ],
    culturalNoteTr:
      "ABD kafelerinde bir malzeme bittiğinde ('We just ran out of...') 'No worries, let's do...' diye akışa ayak uydurmak kasadaki iletişimi anında yumuşatır.",
  },

  // McDonald's Drive-Thru (dlg-a1-02): Dondurma makinesi bozuk & 1 numaralı bekleme cebine çek
  "dlg-a1-02": {
    id: "dlg-a1-02-twist",
    labelTr: "Taze patates bekleniyor (1. cebe çek)",
    summaryTr: "Dondurma makinesi temizlikte ve taze patates için arabanı 1 numaralı bekleme yerine çekmeni istiyorlar.",
    triggerTurnIndex: 4,
    branchTurns: [
      {
        id: "dlg-a1-02-tw5",
        speaker: "A",
        en: "Got it. Just so you know, our McFlurry machine is down for cleaning if you were thinking dessert, and we're dropping a fresh batch of fries right now.",
        tr: "Tamamdır. Bilginiz olsun, tatlı düşünüyorsanız McFlurry makinemiz temizlikte, bir de şu an taze patates atıyoruz.",
        breathGroups: [
          "Got it.",
          "Just so you know, our McFlurry machine is down for cleaning if you were thinking dessert,",
          "and we're dropping a fresh batch of fries right now.",
        ],
        keyExpression: {
          en: "down for cleaning / fresh batch",
          tr: "temizlik nedeniyle kapalı / yeni çıkan taze parti",
        },
      },
      {
        id: "dlg-a1-02-tw6",
        speaker: "B",
        en: "Haha, classic McDonald's! No dessert needed, and I don't mind waiting a couple minutes for fresh fries.",
        tr: "Haha, klasik McDonald's! Tatlıya gerek yok, taze patates için de birkaç dakika beklemek hiç sorun değil.",
        breathGroups: [
          "Haha, classic McDonald's!",
          "No dessert needed,",
          "and I don't mind waiting a couple minutes for fresh fries.",
        ],
      },
      {
        id: "dlg-a1-02-tw7",
        speaker: "A",
        en: "Awesome, it's fourteen eighty-five at the first window, then go ahead and pull into reserved spot number one and we'll walk it straight out to your car!",
        tr: "Süper, ilk pencerede on dört seksen beş, sonra bir numaralı bekleme cebine çekin, siparişinizi doğrudan arabanıza getireceğiz!",
        breathGroups: [
          "Awesome, it's fourteen eighty-five at the first window,",
          "then go ahead and pull into reserved spot number one",
          "and we'll walk it straight out to your car!",
        ],
        keyExpression: {
          en: "pull into reserved spot number one",
          tr: "1 numaralı bekleme park yerine çekmek",
        },
      },
    ],
    culturalNoteTr:
      "ABD drive-thru şeritlerinde taze ürün hazırlanırken 'pull forward to spot number one' (1. cebe çek, kapına getirelim) ifadesini neredeyse her hafta duyarsın.",
  },

  // NYC Pizza (dlg-a1-03): Kart makinesi arızalı / sadece nakit
  "dlg-a1-03": {
    id: "dlg-a1-03-twist",
    labelTr: "Kart okuyucu çalışmıyor (Sadece nakit)",
    summaryTr: "Eski usul New York pizzacısında kart terminali gitmiş; ya nakit ya köşedeki ATM çözümü devrede.",
    triggerTurnIndex: 6,
    branchTurns: [
      {
        id: "dlg-a1-03-tw7",
        speaker: "A",
        en: "Right by the napkins. Oh, heads-up though, our card reader's been acting up all afternoon, so it's cash only right now. Total's twelve fifty.",
        tr: "Hemen peçetelerin yanında. Ha bir de haberin olsun, kart okuyucumuz bütün öğleden sonra arıza çıkardı, o yüzden şu an sadece nakit alıyoruz. Toplam on iki elli.",
        breathGroups: [
          "Right by the napkins.",
          "Oh, heads-up though, our card reader's been acting up all afternoon,",
          "so it's cash only right now.",
          "Total's twelve fifty.",
        ],
        keyExpression: {
          en: "acting up / cash only",
          tr: "arıza çıkarmak / sadece nakit",
        },
      },
      {
        id: "dlg-a1-03-tw8",
        speaker: "B",
        en: "Oh good thing I've got a twenty in my wallet! Can you break a twenty?",
        tr: "Oh iyi ki cüzdanımda yirmilik varmış! Yirmi doları bozabilir misin?",
        breathGroups: [
          "Oh good thing I've got a twenty in my wallet!",
          "Can you break a twenty?",
        ],
        keyExpression: {
          en: "Can you break a twenty?",
          tr: "Yirmi doları bozabilir misin?",
        },
      },
      {
        id: "dlg-a1-03-tw9",
        speaker: "A",
        en: "Easy, here's seven fifty back. Your slices are coming right out of the oven, piping hot!",
        tr: "Tabii ki, işte yedi elli para üstü. Dilimlerin fırından dumanı tüte tüte hemen çıkıyor!",
        breathGroups: [
          "Easy, here's seven fifty back.",
          "Your slices are coming right out of the oven, piping hot!",
        ],
      },
    ],
    culturalNoteTr:
      "New York'ta birçok klasik pizzacı, deli ve berber hâlâ 'cash only' çalışır veya on dolar altı kart çekmez. 'Can you break a twenty?' (Yirmilik bozar mısın?) cümlesi cebinde olsun.",
  },

  // Chipotle (dlg-a2-01): Tavuk ızgarada yeni pişiyor (3 dk bekleme)
  "dlg-a2-01": {
    id: "dlg-a2-01-twist",
    labelTr: "Tavuk bitmiş, ızgarada pişiyor",
    summaryTr: "Öğle yoğunluğunda ızgara tavuk tükenmiş; iki dakika beklemek ya da farklı protein seçmek arasında karar veriyorsun.",
    triggerTurnIndex: 3,
    branchTurns: [
      {
        id: "dlg-a2-01-tw4",
        speaker: "B",
        en: "Can I do half chicken, half steak, and some fajita veggies?",
        tr: "Yarı tavuk, yarı biftek ve biraz fajita sebze alabilir miyim?",
        breathGroups: [
          "Can I do half chicken, half steak,",
          "and some fajita veggies?",
        ],
      },
      {
        id: "dlg-a2-01-tw5",
        speaker: "A",
        en: "So we're actually waiting about three minutes on fresh chicken off the grill. Wanna wait for it, or just do full steak instead?",
        tr: "Aslında ızgaradan yeni tavuğun çıkmasına yaklaşık üç dakika var. Beklemek ister misin, yoksa tamamen biftek mi yapalım?",
        breathGroups: [
          "So we're actually waiting about three minutes on fresh chicken off the grill.",
          "Wanna wait for it, or just do full steak instead?",
        ],
      },
      {
        id: "dlg-a2-01-tw6",
        speaker: "B",
        en: "Honestly, I'm on a tight lunch break, so let's just do full steak. And throw on mild pico, corn salsa, cheese, and guac on the side.",
        tr: "Açıkçası öğle aram dar, o yüzden direkt tam biftek yapalım. Üstüne hafif pico, mısır salsası, peynir ve yana da guacamole atıver.",
        breathGroups: [
          "Honestly, I'm on a tight lunch break,",
          "so let's just do full steak.",
          "And throw on mild pico, corn salsa, cheese, and guac on the side.",
        ],
        keyExpression: {
          en: "on a tight lunch break",
          tr: "öğle arası kısıtlı / vakti dar olmak",
        },
      },
      {
        id: "dlg-a2-01-tw7",
        speaker: "A",
        en: "Gotcha, quick heads-up that guac is extra. Everything's sealed up and ready for you at the register!",
        tr: "Tamamdır, haberin olsun guacamole ekstra. Her şey kapandı, kasada seni bekliyor!",
        breathGroups: [
          "Gotcha, quick heads-up that guac is extra.",
          "Everything's sealed up and ready for you at the register!",
        ],
      },
    ],
    culturalNoteTr:
      "Chipotle öğle yoğunluğunda tavuk veya beyaz pilav anlık bitebilir ('waiting on fresh chicken'). Aceleci olmadan 'I'm on a tight lunch break, let's just do...' demek çok doğal bir geçiş sağlar.",
  },

  // Uber (dlg-a2-03): Otoyol kazası yüzünden rota değişikliği & paralı geçiş izni
  "dlg-a2-03": {
    id: "dlg-a2-03-twist",
    labelTr: "Otoyolda kaza (Paralı yol / alternatif rota)",
    summaryTr: "Köprü yolunda kaza olmuş; şoför paralı ekspres şeridi mi kullansın yoksa ara sokaktan mı gitsin diye soruyor.",
    triggerTurnIndex: 4,
    branchTurns: [
      {
        id: "dlg-a2-03-tw5",
        speaker: "A",
        en: "Whoa, looks like a fender-bender just blocked two lanes on the freeway. Do you want me to hop on the express toll lane, or take surface streets to save the toll?",
        tr: "Vay, otoyolda küçük bir kaza iki şeridi kapatmış görünüyor. Paralı ekspres şeride mi gireyim, yoksa geçiş ücreti çıkmasın diye ara caddelerden mi gideyim?",
        breathGroups: [
          "Whoa, looks like a fender-bender just blocked two lanes on the freeway.",
          "Do you want me to hop on the express toll lane,",
          "or take surface streets to save the toll?",
        ],
        keyExpression: {
          en: "fender-bender / surface streets",
          tr: "ufak maddi hasarlı kaza / otoyol dışı şehir içi caddeler",
        },
      },
      {
        id: "dlg-a2-03-tw6",
        speaker: "B",
        en: "Let's definitely take the express lane if it saves us fifteen minutes. I've got a dinner reservation at seven.",
        tr: "On beş dakika kazandıracaksa kesinlikle ekspres şeride girelim. Saat yedide akşam yemeği rezervasyonum var.",
        breathGroups: [
          "Let's definitely take the express lane if it saves us fifteen minutes.",
          "I've got a dinner reservation at seven.",
        ],
      },
      {
        id: "dlg-a2-03-tw7",
        speaker: "A",
        en: "You got it, merging over right now. We'll get you to Fifth and Main with ten minutes to spare!",
        tr: "Hemen, şu an o şeride geçiyorum. Seni Beşinci ve Main köşesine on dakika erken yetiştireceğiz!",
        breathGroups: [
          "You got it, merging over right now.",
          "We'll get you to Fifth and Main with ten minutes to spare!",
        ],
        keyExpression: {
          en: "with ten minutes to spare",
          tr: "on dakika fazladan vakit kalacak şekilde",
        },
      },
    ],
    culturalNoteTr:
      "ABD'de şoförler otoyol dışı normal caddelere 'surface streets' veya 'local roads' der. Uber'de paralı ekspres yollar uygulamaya yansıtıldığı için şoförler mutlaka önce yolcunun onayını sorar.",
  },

  // CVS Eczane (dlg-b1-03): İlaç sigortadan ön onay ('prior authorization') bekliyor
  "dlg-b1-03": {
    id: "dlg-b1-03-twist",
    labelTr: "Sigorta ön onayı takılmış (İndirim kuponu)",
    summaryTr: "Sigorta ön onay ('prior authorization') istediği için ilaç beklemede; eczacıyla nakit indirim kartı ve doktor faksı planı yapıyorsun.",
    triggerTurnIndex: 2,
    branchTurns: [
      {
        id: "dlg-b1-03-tw3",
        speaker: "A",
        en: "So I see the prescription here, Daniel, but your insurance put a hold on it for prior authorization from your doctor.",
        tr: "Reçetenizi burada görüyorum Daniel, ancak sigortanız doktorunuzdan ön onay gerektiği için işlemi beklemeye almış.",
        breathGroups: [
          "So I see the prescription here, Daniel,",
          "but your insurance put a hold on it for prior authorization from your doctor.",
        ],
        keyExpression: {
          en: "prior authorization",
          tr: "sigortanın ilacı ödemek için doktordan istediği ek ön onay",
        },
      },
      {
        id: "dlg-b1-03-tw4",
        speaker: "B",
        en: "Oh man, I really need to start this tonight. How long does prior auth usually take, or can I pay cash with a discount coupon for a few days' supply?",
        tr: "Ah be, buna bu akşam gerçekten başlamam lazım. Ön onay genelde ne kadar sürer, ya da birkaç günlük doz için indirim kuponuyla nakit ödeyebilir miyim?",
        breathGroups: [
          "Oh man, I really need to start this tonight.",
          "How long does prior auth usually take,",
          "or can I pay cash with a discount coupon for a few days' supply?",
        ],
      },
      {
        id: "dlg-b1-03-tw5",
        speaker: "A",
        en: "Prior auth can take two business days, so we already faxed your clinic. In the meantime, I can run a cash discount card for a three-day bridge supply, and it's only nine bucks.",
        tr: "Ön onay iki iş günü sürebiliyor, kliniğinize faksı şimdiden geçtik. Bu arada üç günlük ara doz için nakit indirim kartı geçebilirim, sadece dokuz dolar tutuyor.",
        breathGroups: [
          "Prior auth can take two business days,",
          "so we already faxed your clinic.",
          "In the meantime, I can run a cash discount card for a three-day bridge supply,",
          "and it's only nine bucks.",
        ],
        keyExpression: {
          en: "bridge supply",
          tr: "onay çıkana kadar idare eden birkaç günlük geçici ilaç dozu",
        },
      },
      {
        id: "dlg-b1-03-tw6",
        speaker: "B",
        en: "That's a lifesaver, let's do the three-day supply right now and I'll follow up with my doctor's office in the morning.",
        tr: "Hayat kurtardınız, hemen üç günlük dozu alalım, ben de sabah doktorumun ofisini arayıp takip edeyim.",
        breathGroups: [
          "That's a lifesaver,",
          "let's do the three-day supply right now",
          "and I'll follow up with my doctor's office in the morning.",
        ],
      },
    ],
    culturalNoteTr:
      "ABD eczanelerinde 'prior authorization' (sigorta ön onayı) çok yaygın bir engeldir. İlacı acil başlatman gerekiyorsa eczacıdan 'cash discount card' veya 'partial / bridge supply' istemek pratik çözümdür.",
  },

  // Havalimanı Kapısı (dlg-b1-04): Direkt uçuş tamamen dolu → standby + ertesi sabah yedek koltuk
  "dlg-b1-04": {
    id: "dlg-b1-04-twist",
    labelTr: "Direkt uçuş dolu (Standby + yedek bilet)",
    summaryTr: "Saat 17:30 direkt Miami uçuşu tamamen dolu; hem bu akşam için standby listesine girip hem ertesi sabahı garantiye alıyorsun.",
    triggerTurnIndex: 4,
    branchTurns: [
      {
        id: "dlg-b1-04-tw5",
        speaker: "A",
        en: "I wish I could, but that five-thirty nonstop is completely sold out. I can put you on the standby list, or confirm you on the seven-fifteen morning flight with a hotel voucher.",
        tr: "Keşke yapabilsem ama beş buçuktaki direkt uçuş tamamen dolu. Seni yedek bekleme listesine yazabilirim ya da otel kuponuyla sabah yedi on beş uçuşuna kesin koltuk verebilirim.",
        breathGroups: [
          "I wish I could, but that five-thirty nonstop is completely sold out.",
          "I can put you on the standby list,",
          "or confirm you on the seven-fifteen morning flight with a hotel voucher.",
        ],
        keyExpression: {
          en: "standby list / hotel voucher",
          tr: "yedek yolcu listesi / otel konaklama kuponu",
        },
      },
      {
        id: "dlg-b1-04-tw6",
        speaker: "B",
        en: "Oof, I really need to be in Miami tonight for a conference. What are my realistic odds on standby?",
        tr: "Of, bir konferans için bu akşam gerçekten Miami'de olmam gerekiyor. Yedek listeden yer açılma ihtimalim gerçekçi olarak nedir?",
        breathGroups: [
          "Oof, I really need to be in Miami tonight for a conference.",
          "What are my realistic odds on standby?",
        ],
      },
      {
        id: "dlg-b1-04-tw7",
        speaker: "A",
        en: "You're number two on the list, and three people are coming in on a late flight from Denver. Let's confirm you on tomorrow morning as a backup and keep you on standby for tonight.",
        tr: "Listede ikinci sıradasın ve Denver'dan gecikmeli gelen üç yolcu var. Yarın sabahki uçuşu yedek olarak kesinleştirelim, bu akşam için de seni standby listesinde tutalım.",
        breathGroups: [
          "You're number two on the list,",
          "and three people are coming in on a late flight from Denver.",
          "Let's confirm you on tomorrow morning as a backup",
          "and keep you on standby for tonight.",
        ],
        keyExpression: {
          en: "confirm you as a backup",
          tr: "yedek güvence olarak kesin koltuk ayırtmak",
        },
      },
      {
        id: "dlg-b1-04-tw8",
        speaker: "B",
        en: "That's the smartest move, let's do both. And if I clear standby tonight, my bag still makes it onto the plane, right?",
        tr: "En akıllıca hamle bu, ikisini de yapalım. Peki bu akşam yedek listeden geçersem valizim de uçağa yetişiyor, değil mi?",
        breathGroups: [
          "That's the smartest move, let's do both.",
          "And if I clear standby tonight, my bag still makes it onto the plane, right?",
        ],
        keyExpression: {
          en: "clear standby",
          tr: "yedek listeden onaylanıp uçağa kabul edilmek",
        },
      },
      {
        id: "dlg-b1-04-tw9",
        speaker: "A",
        en: "Yep, I'm flagging it as standby-priority right now. Hang near gate Charlie nine around five o'clock and listen for your name.",
        tr: "Evet, şu an sisteme öncelikli yedek etiketiyle işliyorum. Saat beş gibi Charlie dokuz kapısının yakınında bekle ve isminin anons edilmesine kulak ver.",
        breathGroups: [
          "Yep, I'm flagging it as standby-priority right now.",
          "Hang near gate Charlie nine around five o'clock",
          "and listen for your name.",
        ],
      },
    ],
    culturalNoteTr:
      "ABD hava yollarında uçuş doluysa hem ertesi uçuşta kesin koltuk ('confirmed backup') alıp hem aynı akşam için 'standby' listesine girmek en deneyimli yolcu stratejisidir.",
  },

  // Kiralık Daire (dlg-b2-01): Gizli otopark & taşınma ücreti sürprizi → 14 aylık kontratla pazarlık
  "dlg-b2-01": {
    id: "dlg-b2-01-twist",
    labelTr: "Gizli otopark & işlem ücreti pazarlığı",
    summaryTr: "Başlangıç maliyetine ek otopark ve taşınma işlem ücreti çıkıyor; daha uzun kontratla bu ücreti sildirmeye çalışıyorsun.",
    triggerTurnIndex: 6,
    branchTurns: [
      {
        id: "dlg-b2-01-tw7",
        speaker: "A",
        en: "First month's rent plus a refundable deposit equal to one month. Quick heads-up though, covered garage parking is an extra hundred fifty a month, and there's a two-hundred-dollar move-in admin fee.",
        tr: "İlk ay kirası artı bir kira bedeli iade edilebilir depozito. Yalnız haberin olsun, kapalı otopark aylık ekstra yüz elli dolar, bir de iki yüz dolarlık taşınma işlem ücreti var.",
        breathGroups: [
          "First month's rent plus a refundable deposit equal to one month.",
          "Quick heads-up though, covered garage parking is an extra hundred fifty a month,",
          "and there's a two-hundred-dollar move-in admin fee.",
        ],
        keyExpression: {
          en: "move-in admin fee",
          tr: "taşınma / sözleşme işlem ücreti",
        },
      },
      {
        id: "dlg-b2-01-tw8",
        speaker: "B",
        en: "Oh, good thing I asked! I don't actually have a car right now, so I'd skip parking. Is there any wiggle room on that admin fee if I sign a fourteen-month lease?",
        tr: "Aa iyi ki sormuşum! Şu an arabam yok zaten, o yüzden otoparkı geçerim. On dört aylık sözleşme imzalarsam o işlem ücretinde biraz esneme payı olur mu?",
        breathGroups: [
          "Oh, good thing I asked!",
          "I don't actually have a car right now, so I'd skip parking.",
          "Is there any wiggle room on that admin fee if I sign a fourteen-month lease?",
        ],
        keyExpression: {
          en: "any wiggle room",
          tr: "pazarlık / esneme payı",
        },
      },
      {
        id: "dlg-b2-01-tw9",
        speaker: "A",
        en: "Actually, yes! Management waives the move-in fee on any lease over thirteen months, and we're running a half-off promo on the application fee if you submit by Friday.",
        tr: "Aslında evet! Yönetim on üç aydan uzun sözleşmelerde taşınma ücretini sıfırlıyor, ayrıca cuma gününe kadar başvurursan başvuru ücretinde yarı yarıya kampanyamız var.",
        breathGroups: [
          "Actually, yes!",
          "Management waives the move-in fee on any lease over thirteen months,",
          "and we're running a half-off promo on the application fee if you submit by Friday.",
        ],
        keyExpression: {
          en: "waives the move-in fee",
          tr: "taşınma ücretinden feragat etmek / silmek",
        },
      },
      {
        id: "dlg-b2-01-tw10",
        speaker: "B",
        en: "Love that. Go ahead and email me the portal link, and I'll upload my pay stubs tonight.",
        tr: "Harika. Portal bağlantısını e-postayla gönderin, bu akşam maaş bordrolarımı yükleyeyim.",
        breathGroups: [
          "Love that.",
          "Go ahead and email me the portal link,",
          "and I'll upload my pay stubs tonight.",
        ],
      },
    ],
    culturalNoteTr:
      "ABD'de site yönetimlerinin kiralama ofisleri temel kirayı nadiren düşürür ama 'admin fee', 'application fee' veya bir aylık ücretsiz promosyonlarda ('concessions') neredeyse her zaman 'wiggle room' bulunur.",
  },

  // Araç Kiralama (dlg-b2-04): Rezerve SUV kalmamış → ekstra ücretli yükseltme yerine ücretsiz üst sınıf
  "dlg-b2-04": {
    id: "dlg-b2-04-twist",
    labelTr: "Rezerve SUV kalmamış (Ücretsiz üst sınıf)",
    summaryTr: "Ayırttığın orta boy SUV parkta tükenmiş; görevli ekstra ücretli lüks araç teklif edince rezervasyon hakkınla ücretsiz yükseltme alıyorsun.",
    triggerTurnIndex: 2,
    branchTurns: [
      {
        id: "dlg-b2-04-tw3",
        speaker: "A",
        en: "Yep, unlimited miles across California. Quick heads-up though, we're completely out of midsize SUVs on the lot right now. I can put you in a luxury SUV for thirty bucks more a day, or a compact sedan at your original rate.",
        tr: "Evet, Kaliforniya genelinde sınırsız mil. Yalnız haberiniz olsun, şu an parkta orta boy SUV hiç kalmadı. Günlük otuz dolar farkla lüks SUV verebilirim ya da mevcut fiyatınızdan kompakt sedan verebilirim.",
        breathGroups: [
          "Yep, unlimited miles across California.",
          "Quick heads-up though, we're completely out of midsize SUVs on the lot right now.",
          "I can put you in a luxury SUV for thirty bucks more a day,",
          "or a compact sedan at your original rate.",
        ],
        keyExpression: {
          en: "on the lot / original rate",
          tr: "otoparkta mevcut / ilk rezervasyon fiyatı",
        },
      },
      {
        id: "dlg-b2-04-tw4",
        speaker: "B",
        en: "Wait, I booked the midsize SUV two months ago because I've got three suitcases and a stroller. Since you're out of my reserved class, shouldn't the upgrade be complimentary?",
        tr: "Bir saniye, üç valizim ve bir bebek arabam olduğu için iki ay önceden orta boy SUV ayırttım. Ayırttığım sınıf elinizde olmadığına göre üst sınıfa geçişin ücretsiz olması gerekmez mi?",
        breathGroups: [
          "Wait, I booked the midsize SUV two months ago because I've got three suitcases and a stroller.",
          "Since you're out of my reserved class,",
          "shouldn't the upgrade be complimentary?",
        ],
        keyExpression: {
          en: "shouldn't the upgrade be complimentary?",
          tr: "üst sınıfa yükseltme ücretsiz olmamalı mı?",
        },
      },
      {
        id: "dlg-b2-04-tw5",
        speaker: "A",
        en: "Fair point, let me check with my shift lead real quick. Yeah, we can honor your original rate on a full-size SUV instead, no extra charge.",
        tr: "Haklısınız, vardiya şefimle hemen teyitleşeyim. Evet, ek ücret almadan ilk fiyatınızdan büyük boy bir SUV verebiliriz.",
        breathGroups: [
          "Fair point, let me check with my shift lead real quick.",
          "Yeah, we can honor your original rate on a full-size SUV instead, no extra charge.",
        ],
        keyExpression: {
          en: "honor your original rate",
          tr: "ilk rezervasyon fiyatını geçerli saymak",
        },
      },
      {
        id: "dlg-b2-04-tw6",
        speaker: "B",
        en: "Really appreciate that! I'll still skip the toll pass and return it with a full tank. Which space is it in?",
        tr: "Çok teşekkür ederim! HGS paketini yine almayacağım ve depoyu dolu teslim edeceğim. Araç hangi park yerinde?",
        breathGroups: [
          "Really appreciate that!",
          "I'll still skip the toll pass and return it with a full tank.",
          "Which space is it in?",
        ],
      },
    ],
    culturalNoteTr:
      "ABD araç kiralama bankolarında ayırttığın araç sınıfı yoksa görevliler bazen ücretli upgrade önerir. Sakin ama net biçimde 'Since you're out of my reserved class, can you honor my original rate on a complimentary upgrade?' demek hakkını korur.",
  },

  // 1-on-1 Terfi Görüşmesi (dlg-c1-01): Şirket genelinde terfi donduruldu → yazılı Q4 planı & ara hisse
  "dlg-c1-01": {
    id: "dlg-c1-01-twist",
    labelTr: "Q3 terfi dondurması (Yazılı plan & ek hisse)",
    summaryTr: "Mühendislik genelinde bu çeyrek terfiler dondurulmuş; duygusal tepki vermeden yazılı Q4 taahhüdü ve ara hisse paketi müzakere ediyorsun.",
    triggerTurnIndex: 3,
    branchTurns: [
      {
        id: "dlg-c1-01-tw4",
        speaker: "B",
        en: "Honestly, your packet is already strong enough on merit. The curveball is that leadership just froze all Staff-level promos for Q3 across engineering while they rework the leveling budget.",
        tr: "Açıkçası dosyan liyakat açısından şimdiden yeterince güçlü. Sürpriz olan şu: üst yönetim seviye bütçesini yenilerken mühendislik genelinde üçüncü çeyrekteki tüm Staff terfilerini az önce dondurdu.",
        breathGroups: [
          "Honestly, your packet is already strong enough on merit.",
          "The curveball is that leadership just froze all Staff-level promos for Q3 across engineering",
          "while they rework the leveling budget.",
        ],
        keyExpression: {
          en: "The curveball is...",
          tr: "Beklenmedik sürpriz / engel şu ki...",
        },
      },
      {
        id: "dlg-c1-01-tw5",
        speaker: "A",
        en: "Oof, I appreciate you telling me straight up instead of dragging it out. If titles are frozen until Q4, can we lock in written scope criteria now and look at an interim equity refresh?",
        tr: "Of, süreci uzatmak yerine bunu bana açıkça söylediğin için teşekkürler. Ünvanlar dördüncü çeyreğe kadar donduysa, şimdiden yazılı kapsam kriterlerini sabitleyip ara bir hisse paketine bakabilir miyiz?",
        breathGroups: [
          "Oof, I appreciate you telling me straight up instead of dragging it out.",
          "If titles are frozen until Q4,",
          "can we lock in written scope criteria now and look at an interim equity refresh?",
        ],
        keyExpression: {
          en: "interim equity refresh",
          tr: "geçici / ara dönem hisse opsiyonu takviyesi",
        },
      },
      {
        id: "dlg-c1-01-tw6",
        speaker: "B",
        en: "That's completely reasonable. If you lead the mobile latency roadmap this quarter, I'll document that as your finalized promo case and push HR for an off-cycle retention grant next month.",
        tr: "Tamamen makul. Bu çeyrek mobil gecikme yol haritasına liderlik edersen bunu kesinleşmiş terfi dosyan olarak kayda geçiririm ve gelecek ay İK'dan dönem dışı bir elde tutma hissesi isterim.",
        breathGroups: [
          "That's completely reasonable.",
          "If you lead the mobile latency roadmap this quarter,",
          "I'll document that as your finalized promo case",
          "and push HR for an off-cycle retention grant next month.",
        ],
        keyExpression: {
          en: "off-cycle retention grant",
          tr: "dönem dışı çalışan elde tutma ödülü / hissesi",
        },
      },
      {
        id: "dlg-c1-01-tw7",
        speaker: "A",
        en: "That works for me, as long as we put the Q4 target date and the grant request in our shared doc so nothing slips through the cracks.",
        tr: "Dördüncü çeyrek hedef tarihini ve hisse talebini ortak dokümanımıza yazdığımız sürece benim için tamamdır, böylece hiçbir şey gözden kaçmaz.",
        breathGroups: [
          "That works for me,",
          "as long as we put the Q4 target date and the grant request in our shared doc",
          "so nothing slips through the cracks.",
        ],
      },
    ],
    culturalNoteTr:
      "ABD teknoloji şirketlerinde 'promo freeze' dönemlerinde yöneticini düşman görmek yerine 'written promo criteria' ve 'off-cycle equity / retention grant' istemek üst düzey profesyonellik göstergesidir.",
  },

  // Kapsam Kayması Pazarlığı (dlg-c1-04): Müşteri VP söz verdi diye bastırıyor → MVP orta yol
  "dlg-c1-04": {
    id: "dlg-c1-04-twist",
    labelTr: "VP kurula söz vermiş (Akıllı MVP çözümü)",
    summaryTr: "Müşteri tarih ertelenemez diye ısrar ediyor; ekibi yakmadan demoyu kurtaracak sadeleştirilmiş MVP alternatifi üretiyorsun.",
    triggerTurnIndex: 4,
    branchTurns: [
      {
        id: "dlg-c1-04-tw5",
        speaker: "A",
        en: "Wait, hold on, our VP already told the board they'd see audit logs during the demo on the fifteenth. We can't push the date back three weeks without losing executive buy-in.",
        tr: "Bir saniye dur, başkan yardımcımız ayın on beşindeki demoda denetim kayıtlarını göreceklerini yönetim kuruluna şimdiden söyledi. Yönetici desteğini kaybetmeden tarihi üç hafta erteleyemeyiz.",
        breathGroups: [
          "Wait, hold on, our VP already told the board they'd see audit logs during the demo on the fifteenth.",
          "We can't push the date back three weeks without losing executive buy-in.",
        ],
        keyExpression: {
          en: "executive buy-in",
          tr: "üst yönetim onayı ve desteği",
        },
      },
      {
        id: "dlg-c1-04-tw6",
        speaker: "B",
        en: "Okay, knowing that changes how we scope it. We can't safely build full custom roles in ten days, but we can ship a read-only activity feed with CSV export for the board demo and follow up with granular permissions in Phase Two.",
        tr: "Tamam, bunu bilmek kapsamı kurma şeklimizi değiştirir. On günde tam özel rolleri güvenli biçimde yapamayız ama kurul demosu için CSV dışa aktarımlı salt okunur bir etkinlik akışı çıkarıp detaylı yetkileri İkinci Faza alabiliriz.",
        breathGroups: [
          "Okay, knowing that changes how we scope it.",
          "We can't safely build full custom roles in ten days,",
          "but we can ship a read-only activity feed with CSV export for the board demo",
          "and follow up with granular permissions in Phase Two.",
        ],
        keyExpression: {
          en: "granular permissions",
          tr: "ince ayarlı / detaylı erişim yetkileri",
        },
      },
      {
        id: "dlg-c1-04-tw7",
        speaker: "A",
        en: "Honestly, a live activity feed with CSV export checks ninety percent of what the board actually wants to see. Does that keep our launch date locked on the fifteenth?",
        tr: "Açıkçası CSV dışa aktarımlı canlı bir etkinlik akışı kurulun gerçekten görmek istediğinin yüzde doksanını karşılıyor. Bu bizim lansman tarihimizi ayın on beşinde sabit tutuyor mu?",
        breathGroups: [
          "Honestly, a live activity feed with CSV export checks ninety percent of what the board actually wants to see.",
          "Does that keep our launch date locked on the fifteenth?",
        ],
      },
      {
        id: "dlg-c1-04-tw8",
        speaker: "B",
        en: "Yes, zero risk to the fifteenth, as long as we freeze any other UI changes today. I'll send over a one-page scope addendum right after this call.",
        tr: "Evet, diğer tüm arayüz değişikliklerini bugün dondurduğumuz sürece ayın on beşi için sıfır risk. Görüşmeden hemen sonra tek sayfalık kapsam ekini gönderiyorum.",
        breathGroups: [
          "Yes, zero risk to the fifteenth,",
          "as long as we freeze any other UI changes today.",
          "I'll send over a one-page scope addendum right after this call.",
        ],
        keyExpression: {
          en: "scope addendum",
          tr: "sözleşmeye ek yazılı kapsam belgesi",
        },
      },
    ],
    culturalNoteTr:
      "ABD B2B müşteri yönetiminde 'Hayır, imkânsız' deyip tıkanmak yerine gerçek ihtiyacı ('what the board actually wants to see') yakalayıp daraltılmış ama güvenli bir sürüm önermek güven inşa eder.",
  },

  // Kurumsal Sözleşme Redlines (dlg-c2-03): 2x üst tavan için 2 yıllık taahhüt şartı → çıkış maddesi pazarlığı
  "dlg-c2-03": {
    id: "dlg-c2-03-twist",
    labelTr: "2 yıllık kilit şartı (Kullanım hedefli çıkış maddesi)",
    summaryTr: "Karşı taraf veri ihlali üst tavanı için iki yıllık sözleşme istiyor; CFO'yu ikna edecek kullanım hedefli çıkış maddesi tasarlıyorsun.",
    triggerTurnIndex: 3,
    branchTurns: [
      {
        id: "dlg-c2-03-tw4",
        speaker: "B",
        en: "I hear you, and I actually ran that past our General Counsel before this call. She can unlock a two-x super-cap on confirmed data breaches, but only if we move from a one-year term to a two-year commitment.",
        tr: "Seni anlıyorum ve bunu görüşmeden önce baş hukuk müşavirimize de sordum. Doğrulanmış veri ihlallerinde iki katlık üst tavanı açabiliyor, ancak sadece bir yıllık süreden iki yıllık taahhüde geçersek.",
        breathGroups: [
          "I hear you, and I actually ran that past our General Counsel before this call.",
          "She can unlock a two-x super-cap on confirmed data breaches,",
          "but only if we move from a one-year term to a two-year commitment.",
        ],
        keyExpression: {
          en: "ran that past our General Counsel",
          tr: "baş hukuk müşavirinin onayından geçirmek",
        },
      },
      {
        id: "dlg-c2-03-tw5",
        speaker: "A",
        en: "That's a tough trade on our side because our CFO refuses to sign a multi-year lock-in before we've proven adoption in year one. What if we sign a two-year paper with a clean one-time opt-out at month twelve if adoption misses our target?",
        tr: "Bizim tarafta zor bir takas çünkü CFO'muz ilk yılda kullanım başarısını kanıtlamadan çok yıllık bağlayıcı sözleşme imzalamayı reddediyor. İki yıllık sözleşme imzalayıp on ikinci ayda hedef tutmazsa tek seferlik temiz bir çıkış hakkı koysak nasıl olur?",
        breathGroups: [
          "That's a tough trade on our side because our CFO refuses to sign a multi-year lock-in before we've proven adoption in year one.",
          "What if we sign a two-year paper with a clean one-time opt-out at month twelve if adoption misses our target?",
        ],
        keyExpression: {
          en: "one-time opt-out at month twelve",
          tr: "12. ayda tek seferlik sözleşmeden çıkış hakkı",
        },
      },
      {
        id: "dlg-c2-03-tw6",
        speaker: "B",
        en: "If the opt-out is tied to an objective usage milestone and requires sixty days' written notice, I think I can sell that upstairs alongside the two-x breach cap.",
        tr: "Çıkış hakkı nesnel bir kullanım hedefine bağlanır ve altmış gün önceden yazılı bildirim şartı koyarsak, bunu iki katlık ihlal tavanıyla birlikte üst yönetime kabul ettirebilirim sanırım.",
        breathGroups: [
          "If the opt-out is tied to an objective usage milestone and requires sixty days' written notice,",
          "I think I can sell that upstairs alongside the two-x breach cap.",
        ],
        keyExpression: {
          en: "sell that upstairs",
          tr: "üst yönetime kabul ettirmek / onaylatmak",
        },
      },
      {
        id: "dlg-c2-03-tw7",
        speaker: "A",
        en: "Deal. Draft that milestone opt-out and the cyber-insurance exhibit into the redline, and I'll walk it straight to our CFO this afternoon.",
        tr: "Anlaştık. O hedefe bağlı çıkış maddesini ve siber sigorta ekini düzeltme metnine işle, ben de bu öğleden sonra doğrudan CFO'muza götüreyim.",
        breathGroups: [
          "Deal.",
          "Draft that milestone opt-out and the cyber-insurance exhibit into the redline,",
          "and I'll walk it straight to our CFO this afternoon.",
        ],
      },
    ],
    culturalNoteTr:
      "ABD kurumsal SaaS müzakerelerinde iki yıllık bağlayıcılık ('multi-year lock-in') ile güvenlik üst tavanı sıkça takas edilir. 'Opt-out clause tied to an objective milestone' iki tarafın da riskini dengeleyen en zarif C2 çözümüdür.",
  },

  // Dunkin' Drive-Thru (dlg-a1-04): Boston Kreme bitmiş, taze glazed & munchkins önerisi
  "dlg-a1-04": {
    id: "dlg-a1-04-twist",
    labelTr: "Boston Kreme bitmiş (Donut değişimi)",
    summaryTr: "Sabah yoğunluğunda Boston Kreme tükenmiş; drive-thru hoparlöründen hızlıca başka donut ve munchkins seçiyorsun.",
    triggerTurnIndex: 4,
    branchTurns: [
      {
        id: "dlg-a1-04-tw5",
        speaker: "A",
        en: "Oh sorry, we actually just sold our last Boston Kreme! We've got warm glazed donuts, chocolate frosted, or a ten-count of Munchkins if you wanna swap.",
        tr: "Ay kusura bakma, son Boston Kreme'i az önce sattık! İstersen sıcak sırlı donut, çikolatalı ya da onlu Munchkins ile değiştirebilirsin.",
        breathGroups: [
          "Oh sorry, we actually just sold our last Boston Kreme!",
          "We've got warm glazed donuts, chocolate frosted,",
          "or a ten-count of Munchkins if you wanna swap.",
        ],
        keyExpression: {
          en: "if you wanna swap",
          tr: "değiştirmek istersen",
        },
      },
      {
        id: "dlg-a1-04-tw6",
        speaker: "B",
        en: "No problem! Let's swap it for a chocolate frosted donut, and keep the hash browns.",
        tr: "Sorun değil! Çikolatalı donutla değiştirelim, patates köftesi kalsın.",
        breathGroups: [
          "No problem!",
          "Let's swap it for a chocolate frosted donut,",
          "and keep the hash browns.",
        ],
      },
      {
        id: "dlg-a1-04-tw7",
        speaker: "A",
        en: "Awesome, medium French vanilla iced coffee, chocolate frosted, and hash browns. Pull right up to the window, it'll be eight ninety-five!",
        tr: "Süper, orta boy Fransız vanilyalı buzlu kahve, çikolatalı donut ve patates. Hemen pencereye yanaşın, sekiz doksan beş tutuyor!",
        breathGroups: [
          "Awesome, medium French vanilla iced coffee, chocolate frosted, and hash browns.",
          "Pull right up to the window, it'll be eight ninety-five!",
        ],
      },
    ],
    culturalNoteTr:
      "ABD'de sabah Dunkin' ve donutçularda popüler çeşitler dokuzdan önce biter; 'swap it for...' kalıbı drive-thru'da trafiği bekletmeden anında değişim yapmanı sağlar.",
  },

  // Subway (dlg-a2-02): İtalyan otlu ekmek bitmiş, yeni parti fırında
  "dlg-a2-02": {
    id: "dlg-a2-02-twist",
    labelTr: "Seçilen ekmek fırında (Ekmek değişimi)",
    summaryTr: "Italian Herbs and Cheese ekmeği tükenmiş ve yenisi on dakika sonra çıkacak; başka ekmek ve peynirle devam ediyorsun.",
    triggerTurnIndex: 2,
    branchTurns: [
      {
        id: "dlg-a2-02-tw3",
        speaker: "A",
        en: "Heads-up, we're actually out of Italian Herbs and Cheese for about ten minutes while the next batch bakes. Would hearty multigrain or regular Italian work instead?",
        tr: "Haberin olsun, yeni parti fırında olduğu için Italian Herbs and Cheese yaklaşık on dakika yok. Onun yerine tam tahıllı ya da sade İtalyan ekmeği olur mu?",
        breathGroups: [
          "Heads-up, we're actually out of Italian Herbs and Cheese for about ten minutes while the next batch bakes.",
          "Would hearty multigrain or regular Italian work instead?",
        ],
        keyExpression: {
          en: "Would ... work instead?",
          tr: "Onun yerine ... uyar mı?",
        },
      },
      {
        id: "dlg-a2-02-tw4",
        speaker: "B",
        en: "Hearty multigrain works great! And let's switch the provolone to pepper jack and toast it lightly.",
        tr: "Tam tahıllı harika olur! Provolone yerine de acılı pepper jack peyniri koyalım ve hafifçe kızartalım.",
        breathGroups: [
          "Hearty multigrain works great!",
          "And let's switch the provolone to pepper jack and toast it lightly.",
        ],
      },
      {
        id: "dlg-a2-02-tw5",
        speaker: "A",
        en: "Good combo, popping it in the toaster now. What veggies and sauce are we putting on once it comes out?",
        tr: "Güzel ikili, hemen fırına atıyorum. Çıkınca içine hangi sebze ve sosları koyuyoruz?",
        breathGroups: [
          "Good combo, popping it in the toaster now.",
          "What veggies and sauce are we putting on once it comes out?",
        ],
      },
      {
        id: "dlg-a2-02-tw6",
        speaker: "B",
        en: "Spinach, tomatoes, red onions, banana peppers, and a light drizzle of chipotle southwest. Could you wrap the two halves separately?",
        tr: "Ispanak, domates, kırmızı soğan, sarı biber ve hafifçe chipotle southwest sos. İki yarımı ayrı ayrı sarabilir misin?",
        breathGroups: [
          "Spinach, tomatoes, red onions, banana peppers,",
          "and a light drizzle of chipotle southwest.",
          "Could you wrap the two halves separately?",
        ],
        keyExpression: {
          en: "a light drizzle of",
          tr: "üzerine hafifçe gezdirilmiş (sos)",
        },
      },
    ],
    culturalNoteTr:
      "ABD sandviç ve salata barlarında sos miktarını 'a light drizzle' (hafif gezdir) veya 'easy on the mayo' (mayonezi az tut) diyerek tam istediğin ayarda tutturabilirsin.",
  },

  // Target & Trader Joe's (dlg-a2-04): Kasa fiyatı raf etiketinden yüksek çıkıyor
  "dlg-a2-04": {
    id: "dlg-a2-04-twist",
    labelTr: "Raf etiketi ile kasa fiyatı farklı",
    summaryTr: "Aldığın şarj kablosu kasada indirimli raf etiketinden sekiz dolar pahalı geçiyor; nazikçe fiyat kontrolü istiyorsun.",
    triggerTurnIndex: 5,
    branchTurns: [
      {
        id: "dlg-a2-04-tw6",
        speaker: "B",
        en: "Of course, eggs right on top! So your total's coming up to forty-two twenty before rewards.",
        tr: "Tabii ki, yumurtalar en üste! Üyelik indiriminden önce toplam kırk iki yirmi çıkıyor.",
        breathGroups: [
          "Of course, eggs right on top!",
          "So your total's coming up to forty-two twenty before rewards.",
        ],
      },
      {
        id: "dlg-a2-04-tw7",
        speaker: "A",
        en: "Oh wait, real quick—I think that phone charger rang up at twenty-two bucks, right? The clearance tag on aisle fourteen said fourteen ninety-nine.",
        tr: "Aa bir saniye—sanırım şu telefon şarjı yirmi iki dolar geçti, değil mi? On dördüncü reyondaki indirim etiketi on dört doksan dokuz yazıyordu.",
        breathGroups: [
          "Oh wait, real quick—I think that phone charger rang up at twenty-two bucks, right?",
          "The clearance tag on aisle fourteen said fourteen ninety-nine.",
        ],
        keyExpression: {
          en: "rang up at / clearance tag",
          tr: "kasada şu fiyattan geçmek / indirim etiketi",
        },
      },
      {
        id: "dlg-a2-04-tw8",
        speaker: "B",
        en: "Good eye, let me check the item number on my scanner. Yep, looks like yesterday's promo didn't clear properly, so I'll go ahead and adjust that down to fourteen ninety-nine for you.",
        tr: "İyi yakaladın, tarayıcımdan ürün koduna bakayım. Evet, dünkü kampanya sisteme düzgün işlenmemiş, hemen on dört doksan dokuza düşürüyorum.",
        breathGroups: [
          "Good eye, let me check the item number on my scanner.",
          "Yep, looks like yesterday's promo didn't clear properly,",
          "so I'll go ahead and adjust that down to fourteen ninety-nine for you.",
        ],
        keyExpression: {
          en: "Good eye / adjust that down",
          tr: "İyi fark ettin / fiyatı aşağı çekip düzeltmek",
        },
      },
      {
        id: "dlg-a2-04-tw9",
        speaker: "A",
        en: "Awesome, really appreciate it! I'll skip rewards and just tap my card right here.",
        tr: "Harika, çok teşekkürler! Üyelik numarasını geçeyim, kartımı hemen şuraya okutayım.",
        breathGroups: [
          "Awesome, really appreciate it!",
          "I'll skip rewards and just tap my card right here.",
        ],
      },
    ],
    culturalNoteTr:
      "Target ve büyük ABD zincirlerinde 'rang up at...' (kasada şu fiyattan geçti) diye kibarca belirttiğinde kasiyerler çoğu zaman müdür çağırmadan raf etiketini anında uygular ('price adjustment').",
  },

  // Amerikan Berberi (dlg-b1-01): Tepe bölgesinde ters çıkış (cowlick) fark ediliyor
  "dlg-b1-01": {
    id: "dlg-b1-01-twist",
    labelTr: "Ters saç çıkışı uyarısı (Kesim ayarı)",
    summaryTr: "Berber tepe kısmında ters çıkış ('cowlick') fark ediyor; çok kısalırsa dikileceği için kesim planını birlikte güncelliyorsunuz.",
    triggerTurnIndex: 3,
    branchTurns: [
      {
        id: "dlg-b1-01-tw4",
        speaker: "B",
        en: "I usually keep it messy and push it slightly to the right. And could you leave the hairline natural?",
        tr: "Genelde dağınık bırakıp hafifçe sağa yatırıyorum. Bir de alın çizgisini doğal bırakabilir misin?",
        breathGroups: [
          "I usually keep it messy and push it slightly to the right.",
          "And could you leave the hairline natural?",
        ],
      },
      {
        id: "dlg-b1-01-tw5",
        speaker: "A",
        en: "For sure. Quick heads-up though, you've got a pretty strong cowlick right at the crown. If we take a full inch off back there, it's gonna stick straight up tomorrow morning.",
        tr: "Tabii ki. Yalnız haberin olsun, tam tepe noktasında bayağı belirgin bir ters saç çıkışı var. Oradan tam bir inç alırsak yarın sabah dimdik havaya kalkar.",
        breathGroups: [
          "For sure.",
          "Quick heads-up though, you've got a pretty strong cowlick right at the crown.",
          "If we take a full inch off back there, it's gonna stick straight up tomorrow morning.",
        ],
        keyExpression: {
          en: "cowlick / stick straight up",
          tr: "ters çıkan saç dönencesi / dimdik havaya kalkmak",
        },
      },
      {
        id: "dlg-b1-01-tw6",
        speaker: "B",
        en: "Oh man, good catch! Let's leave a little extra weight in the crown then, and just blend it with scissors so it lays flat.",
        tr: "Vay be, iyi yakaladın! O zaman tepe kısmında biraz ağırlık bırakalım, düz yatması için sadece makasla geçiş verelim.",
        breathGroups: [
          "Oh man, good catch!",
          "Let's leave a little extra weight in the crown then,",
          "and just blend it with scissors so it lays flat.",
        ],
        keyExpression: {
          en: "blend it with scissors",
          tr: "makasla yumuşak geçiş vermek",
        },
      },
      {
        id: "dlg-b1-01-tw7",
        speaker: "A",
        en: "Smart call, scissor-over-comb will keep that smooth even after you wash it. Let me spin you around to check the back in the mirror.",
        tr: "Akıllıca karar, tarak üstü makas yıkadıktan sonra bile orayı düzgün tutar. Aynadan arkaya bakman için seni şöyle çevireyim.",
        breathGroups: [
          "Smart call, scissor-over-comb will keep that smooth even after you wash it.",
          "Let me spin you around to check the back in the mirror.",
        ],
      },
    ],
    culturalNoteTr:
      "ABD'de berberle saçın davranışını konuşurken 'cowlick' (ters çıkış), 'leave some weight' (biraz dolgun bırak) ve 'blend it' (geçiş ver) kelimelerini bilmek hayal kırıklığını önler.",
  },

  // Amerikan Diner'ı (dlg-b1-02): Yanlış patates & hesapta fazla kalem düzeltmesi
  "dlg-b1-02": {
    id: "dlg-b1-02-twist",
    labelTr: "Hesapta fazla kalem & yanlış garnitür",
    summaryTr: "Tatlı patates yerine normal patates gelmiş ve fişte iki dolarlık fark yine yazılmış; garsonla güleryüzlü biçimde düzeltiyorsun.",
    triggerTurnIndex: 5,
    branchTurns: [
      {
        id: "dlg-b1-02-tw6",
        speaker: "B",
        en: "The burger's awesome, thanks! Quick thing though, I asked for sweet potato fries, and I think the kitchen sent regular fries—which is totally fine, I already ate half of them!",
        tr: "Burger şahane, teşekkürler! Yalnız ufak bir şey, tatlı patates istemiştim ama mutfak normal patates göndermiş sanırım—hiç dert değil, yarısını yedim bile!",
        breathGroups: [
          "The burger's awesome, thanks!",
          "Quick thing though, I asked for sweet potato fries,",
          "and I think the kitchen sent regular fries—which is totally fine, I already ate half of them!",
        ],
        keyExpression: {
          en: "Quick thing though...",
          tr: "Yalnız ufak bir şey var...",
        },
      },
      {
        id: "dlg-b1-02-tw7",
        speaker: "A",
        en: "Oh my gosh, I'm so sorry I missed that! Let me take that two-dollar upcharge right off your tab, and I can still bring out a basket of sweet potato fries on the house.",
        tr: "Aman Tanrım, bunu kaçırdığım için çok özür dilerim! O iki dolarlık farkı hemen hesabınızdan düşeyim, ayrıca ikramımız olarak bir sepet tatlı patates de getirebilirim.",
        breathGroups: [
          "Oh my gosh, I'm so sorry I missed that!",
          "Let me take that two-dollar upcharge right off your tab,",
          "and I can still bring out a basket of sweet potato fries on the house.",
        ],
        keyExpression: {
          en: "take ... off your tab / on the house",
          tr: "hesaptan düşmek / işletmenin ikramı",
        },
      },
      {
        id: "dlg-b1-02-tw8",
        speaker: "B",
        en: "Oh, no need for extra fries, I'm stuffed! Just taking the upcharge off is more than enough. Whenever you're ready, we'll split the check on two cards.",
        tr: "Yok ekstra patatese hiç gerek yok, tıka basa doydum! Sadece farkı düşmeniz fazlasıyla yeter. Müsait olduğunuzda hesabı iki karta bölelim.",
        breathGroups: [
          "Oh, no need for extra fries, I'm stuffed!",
          "Just taking the upcharge off is more than enough.",
          "Whenever you're ready, we'll split the check on two cards.",
        ],
        keyExpression: {
          en: "I'm stuffed",
          tr: "Tıka basa doydum",
        },
      },
      {
        id: "dlg-b1-02-tw9",
        speaker: "A",
        en: "You're the sweetest! Updated check is coming right out, and I'll grab a to-go box for the rest of your burger.",
        tr: "Çok naziksiniz! Güncellenmiş hesap hemen geliyor, burgerinizin kalanı için de paket kutusu getireceğim.",
        breathGroups: [
          "You're the sweetest!",
          "Updated check is coming right out,",
          "and I'll grab a to-go box for the rest of your burger.",
        ],
      },
    ],
    culturalNoteTr:
      "ABD restoranlarında ufak bir hata olduğunda suçlayıcı olmak yerine 'Quick thing though... totally fine' tonuyla söylemek çoğu zaman hem tutarın anında silinmesini hem de 'on the house' ikramı getirir.",
  },

  // Oto Servis (dlg-b2-02): Tekerlek sökülünce sıkışmış kaliper çıkıyor (Güvenlik vs. bütçe kararı)
  "dlg-b2-02": {
    id: "dlg-b2-02-twist",
    labelTr: "Gizli fren kaliperi arızası (Öncelik pazarlığı)",
    summaryTr: "Tekerlek sökülünce sağ ön kaliperin sıkıştığı ortaya çıkıyor; bugün acil olanla sonra yapılabileceği ayırıp fiyat netleştiriyorsun.",
    triggerTurnIndex: 3,
    branchTurns: [
      {
        id: "dlg-b2-02-tw4",
        speaker: "B",
        en: "I'll skip the cabin filter, thanks. Actually, before I approve four twenty, did your tech check the brake fluid and calipers too?",
        tr: "Kabin filtresini geçeyim, sağ ol. Aslında dört yüz yirmiyi onaylamadan önce ustanız fren hidroliği ile kaliperleri de kontrol etti mi?",
        breathGroups: [
          "I'll skip the cabin filter, thanks.",
          "Actually, before I approve four twenty,",
          "did your tech check the brake fluid and calipers too?",
        ],
      },
      {
        id: "dlg-b2-02-tw5",
        speaker: "A",
        en: "Glad you asked, because once he pulled the front-right wheel, he found the caliper slide pin is sticking. If we leave it, it'll chew through your brand-new pads in six months, and replacing the caliper adds another two forty.",
        tr: "Sorduğuna sevindim çünkü usta sağ ön tekerleği sökünce kaliper kızak piminin sıkıştığını gördü. Öyle bırakırsak altı ayda yepyeni balataları yer, kaliperi değiştirmek de ekstra iki yüz kırk dolar ekler.",
        breathGroups: [
          "Glad you asked, because once he pulled the front-right wheel, he found the caliper slide pin is sticking.",
          "If we leave it, it'll chew through your brand-new pads in six months,",
          "and replacing the caliper adds another two forty.",
        ],
        keyExpression: {
          en: "chew through your brand-new pads",
          tr: "yepyeni balataları hızla eritip bitirmek",
        },
      },
      {
        id: "dlg-b2-02-tw6",
        speaker: "B",
        en: "Oof, definitely don't want to ruin new pads. Can he clean and re-grease the slide pin first, or is the caliper piston actually seized? And if it needs a full swap, can you waive the overlap labor since the wheel's already off?",
        tr: "Of, yeni balataları kesinlikle mahvetmek istemem. Önce kızak pimini temizleyip yağlayabilir mi, yoksa kaliper pistonu gerçekten kilitlenmiş mi? Tam değişim gerekirse tekerlek zaten sökükken çakışan işçiliği düşebilir misiniz?",
        breathGroups: [
          "Oof, definitely don't want to ruin new pads.",
          "Can he clean and re-grease the slide pin first, or is the caliper piston actually seized?",
          "And if it needs a full swap, can you waive the overlap labor since the wheel's already off?",
        ],
        keyExpression: {
          en: "waive the overlap labor",
          tr: "aynı anda yapılan işlemlerde çakışan işçiliği silmek",
        },
      },
      {
        id: "dlg-b2-02-tw7",
        speaker: "A",
        en: "Fair question. He already tried freeing the pin and the boot's torn, so a rebuilt caliper's the safe move. Since everything's already torn down, I'll knock seventy bucks off the labor and text you the updated quote with photos.",
        tr: "Haklı soru. Pimi açmayı denedi ama körüğü yırtılmış, o yüzden yenilenmiş kaliper en güvenli seçenek. Her şey zaten sökülü olduğu için işçilikten yetmiş dolar düşüp fotoğraflı güncel teklifi mesaj atıyorum.",
        breathGroups: [
          "Fair question.",
          "He already tried freeing the pin and the boot's torn, so a rebuilt caliper's the safe move.",
          "Since everything's already torn down, I'll knock seventy bucks off the labor and text you the updated quote with photos.",
        ],
        keyExpression: {
          en: "knock seventy bucks off",
          tr: "fiyattan yetmiş dolar düşmek",
        },
      },
    ],
    culturalNoteTr:
      "ABD oto servislerinde ek arıza çıktığında 'overlap labor' (tekerlek zaten sökükken çift işçilik yazılmaması) sormak ve fotoğraf istemek deneyimli araç sahibinin en güçlü refleksidir.",
  },

  // İş Mülakatı STAR (dlg-b2-03): Zorlayıcı karşı soru — "Peki ekip itiraz etseydi?"
  "dlg-b2-03": {
    id: "dlg-b2-03-twist",
    labelTr: "Sert takip sorusu (Paydaş çatışması)",
    summaryTr: "İşe alım yöneticisi hikâyeni zorluyor: ya mühendislik ekibi bu geçici yamayı reddetseydi? Baskı altında soğukkanlı muhakeme gösteriyorsun.",
    triggerTurnIndex: 4,
    branchTurns: [
      {
        id: "dlg-b2-03-tw5",
        speaker: "A",
        en: "Wait, let me push on that a bit. What if your lead engineer had pushed back hard and refused to ship a short-term patch without a full two-week refactor?",
        tr: "Dur, orayı biraz kurcalayayım. Ya baş mühendisin sert itiraz edip iki haftalık tam yenileme olmadan kısa vadeli yama çıkmayı reddetseydi?",
        breathGroups: [
          "Wait, let me push on that a bit.",
          "What if your lead engineer had pushed back hard",
          "and refused to ship a short-term patch without a full two-week refactor?",
        ],
        keyExpression: {
          en: "let me push on that a bit",
          tr: "bu noktayı biraz daha derinleştirip sorgulayayım",
        },
      },
      {
        id: "dlg-b2-03-tw6",
        speaker: "B",
        en: "Great question—in fact, one senior engineer initially hated the band-aid idea because he worried we'd never come back to clean up the tech debt. Instead of pulling rank, I had him quantify the failure risk under a five-percent phased rollout.",
        tr: "Harika soru—aslında kıdemli bir mühendis teknik borcu asla temizlemeyiz diye en başta geçici yama fikrinden nefret etmişti. Yetki kullanmak yerine yüzde beşlik kademeli yayında hata riskini sayısal olarak ölçmesini istedim.",
        breathGroups: [
          "Great question—in fact, one senior engineer initially hated the band-aid idea because he worried we'd never come back to clean up the tech debt.",
          "Instead of pulling rank, I had him quantify the failure risk under a five-percent phased rollout.",
        ],
        keyExpression: {
          en: "Instead of pulling rank",
          tr: "Ünvan/otorite gücüyle bastırmak yerine",
        },
      },
      {
        id: "dlg-b2-03-tw7",
        speaker: "A",
        en: "And how did you earn his trust that the cleanup wouldn't get buried in the backlog?",
        tr: "Peki temizlik işinin bekleme listesinde gömülüp kalmayacağına dair güvenini nasıl kazandın?",
        breathGroups: [
          "And how did you earn his trust",
          "that the cleanup wouldn't get buried in the backlog?",
        ],
      },
      {
        id: "dlg-b2-03-tw8",
        speaker: "B",
        en: "We put the full retry rewrite at the very top of the next sprint before we flipped the feature flag, with a hard calendar sunset on the temporary code. He felt heard, we shipped safely on time, and we retired the patch twelve days later.",
        tr: "Özellik bayrağını açmadan önce tam yeniden yazımı bir sonraki sprintin en tepesine koyduk ve geçici kod için kesin bir kaldırma tarihi belirledik. Dinlendiğini hissetti, zamanında güvenle çıktık ve on iki gün sonra yamayı kaldırdık.",
        breathGroups: [
          "We put the full retry rewrite at the very top of the next sprint before we flipped the feature flag,",
          "with a hard calendar sunset on the temporary code.",
          "He felt heard, we shipped safely on time, and we retired the patch twelve days later.",
        ],
        keyExpression: {
          en: "hard calendar sunset",
          tr: "geçici çözüm için kesin bitiş / kaldırma tarihi",
        },
      },
    ],
    culturalNoteTr:
      "ABD teknoloji ve kurumsal mülakatlarında ('behavioral interview') ilk STAR cevabın bitince yönetici mutlaka 'Let me push on that' diye çatışma veya başarısızlık açısını test eder; savunmaya geçmeden somut uzlaşma süreci anlatmak puanı katlar.",
  },

  // Sistem Mimarisi (dlg-c1-02): Uyumluluk (PCI) denetimi yüzünden fiziksel veritabanı izolasyonu şartı
  "dlg-c1-02": {
    id: "dlg-c1-02-twist",
    labelTr: "PCI denetimi sürprizi (Fiziksel izolasyon)",
    summaryTr: "Güvenlik denetçisi ödeme tabloları için ortak veritabanı şemasını reddediyor; altı kişilik ekibi boğmadan en yalın uyumlu mimariyi kuruyorsun.",
    triggerTurnIndex: 4,
    branchTurns: [
      {
        id: "dlg-c1-02-tw5",
        speaker: "A",
        en: "I'd love to say yes to schema isolation, except Security just dropped a curveball on us this morning. Our upcoming PCI audit requires billing credentials to sit on a physically separate database instance with its own VPC rules.",
        tr: "Şema izolasyonuna evet demeyi çok isterdim ama Güvenlik ekibi bu sabah kucağımıza bir sürpriz bıraktı. Yaklaşan PCI denetimi faturalama verilerinin kendi ağ kurallarına sahip fiziksel olarak ayrı bir veritabanı sunucusunda durmasını şart koşuyor.",
        breathGroups: [
          "I'd love to say yes to schema isolation, except Security just dropped a curveball on us this morning.",
          "Our upcoming PCI audit requires billing credentials to sit on a physically separate database instance with its own VPC rules.",
        ],
        keyExpression: {
          en: "dropped a curveball on us",
          tr: "beklenmedik bir sürpriz / engel çıkardı",
        },
      },
      {
        id: "dlg-c1-02-tw6",
        speaker: "B",
        en: "Okay, compliance definitely overrides elegance. Still, separating the database doesn't force us into distributed microservices on day one; our existing app can keep one deploy pipeline while pointing the billing module at a dedicated Postgres instance.",
        tr: "Tamam, mevzuat uyumu kesinlikle mimari şıklıktan önce gelir. Yine de veritabanını ayırmak bizi ilk günden dağıtık mikroservislere mecbur bırakmaz; mevcut uygulamamız tek dağıtım hattını korurken faturalama modülünü ayrı bir Postgres sunucusuna yönlendirebilir.",
        breathGroups: [
          "Okay, compliance definitely overrides elegance.",
          "Still, separating the database doesn't force us into distributed microservices on day one;",
          "our existing app can keep one deploy pipeline while pointing the billing module at a dedicated Postgres instance.",
        ],
        keyExpression: {
          en: "compliance overrides elegance",
          tr: "uyumluluk şartı teorik şıklığın önüne geçer",
        },
      },
      {
        id: "dlg-c1-02-tw7",
        speaker: "A",
        en: "Wait, that's actually really clean. We pass the PCI boundary check, eliminate table-locking blast radius, and still avoid cross-service RPC latency.",
        tr: "Dur, bu aslında müthiş temiz. PCI sınır denetimini geçiyoruz, tablo kilitleme patlama yarıçapını sıfırlıyoruz ve yine de servisler arası ağ gecikmesinden kurtuluyoruz.",
        breathGroups: [
          "Wait, that's actually really clean.",
          "We pass the PCI boundary check, eliminate table-locking blast radius,",
          "and still avoid cross-service RPC latency.",
        ],
      },
      {
        id: "dlg-c1-02-tw8",
        speaker: "B",
        en: "Exactly—and we'll use an outbox pattern for async billing events so if we ever do extract the service later, the seams are already clean. I'll loop Security into the updated RFC today.",
        tr: "Kesinlikle—eşzamansız fatura olayları için de outbox deseni kullanırız, böylece ileride servisi ayırırsak dikiş yerleri şimdiden tertemiz olur. Güncellenmiş RFC'ye bugün Güvenlik ekibini de ekliyorum.",
        breathGroups: [
          "Exactly—and we'll use an outbox pattern for async billing events",
          "so if we ever do extract the service later, the seams are already clean.",
          "I'll loop Security into the updated RFC today.",
        ],
        keyExpression: {
          en: "loop Security into",
          tr: "Güvenlik ekibini sürece / yazışmaya dâhil etmek",
        },
      },
    ],
    culturalNoteTr:
      "Kıdemli ABD mühendislik tartışmalarında yeni bir kısıt çıktığında iki uç arasında kalmak yerine kısıtı ayrıştırmak ('separate the DB without splitting the deploy') en yüksek C1 teknik olgunluk göstergesidir.",
  },

  // Gergin Toplantı Sonrası (dlg-c1-03): Karşı taraf önce savunmaya geçiyor → yumuşak yatıştırma
  "dlg-c1-03": {
    id: "dlg-c1-03-twist",
    labelTr: "İlk tepki savunma (Gerilimi düşürme)",
    summaryTr: "Ben ilk anda özür dilemek yerine savunmaya geçiyor; suçlamadan ortak hedefe çekerek güveni yeniden kuruyorsun.",
    triggerTurnIndex: 3,
    branchTurns: [
      {
        id: "dlg-c1-03-tw4",
        speaker: "B",
        en: "Wait, hold on—I wasn't brushing your team aside. Sales was breathing down my neck for a ship date, and we were running out of time on the agenda.",
        tr: "Bir saniye dur—ekibini kenara ittiğim yoktu. Satış ekibi teslim tarihi için ensemde boza pişiriyordu ve gündemde vaktimiz bitiyordu.",
        breathGroups: [
          "Wait, hold on—I wasn't brushing your team aside.",
          "Sales was breathing down my neck for a ship date,",
          "and we were running out of time on the agenda.",
        ],
        keyExpression: {
          en: "breathing down my neck",
          tr: "ensemde boza pişirmek / baskı yapmak",
        },
      },
      {
        id: "dlg-c1-03-tw5",
        speaker: "A",
        en: "Totally fair—I know you're carrying a ton of heat from Sales, and I'm not questioning your intent. I'm just flagging how it landed in the room: when we skip the usability risks in front of leadership, it's way harder to get buy-in later.",
        tr: "Tamamen haklısın—Satış'tan büyük baskı altında olduğunu biliyorum ve niyetini sorgulamıyorum. Sadece odada nasıl yankılandığını paylaşıyorum: üst yönetimin önünde kullanılabilirlik risklerini atladığımızda sonradan destek almak çok zorlaşıyor.",
        breathGroups: [
          "Totally fair—I know you're carrying a ton of heat from Sales, and I'm not questioning your intent.",
          "I'm just flagging how it landed in the room:",
          "when we skip the usability risks in front of leadership, it's way harder to get buy-in later.",
        ],
        keyExpression: {
          en: "how it landed in the room",
          tr: "odada / dinleyicilerde nasıl bir izlenim bıraktığı",
        },
      },
      {
        id: "dlg-c1-03-tw6",
        speaker: "B",
        en: "Yeah, okay, hearing it framed like that makes a lot of sense. I was in tunnel-vision mode on the deadline, and I definitely shouldn't have cut you off mid-slide.",
        tr: "Evet, tamam, böyle çerçevelendiğini duyunca çok mantıklı geldi. Teslim tarihine kilitlenip dar açıdan baktım ve slaytın ortasında sözünü kesinlikle kesmemeliydim.",
        breathGroups: [
          "Yeah, okay, hearing it framed like that makes a lot of sense.",
          "I was in tunnel-vision mode on the deadline,",
          "and I definitely shouldn't have cut you off mid-slide.",
        ],
        keyExpression: {
          en: "tunnel-vision mode",
          tr: "tek bir şeye kilitlenip etrafı görememe hâli",
        },
      },
      {
        id: "dlg-c1-03-tw7",
        speaker: "A",
        en: "Appreciate you hearing me out, Ben. Let's grab five minutes the afternoon before every leadership review so we align on the trade-offs beforehand.",
        tr: "Beni dinlediğin için sağ ol Ben. Her yönetim sunumundan bir gün önceki öğleden sonra beş dakika buluşalım da dengeleri önceden hizalayalım.",
        breathGroups: [
          "Appreciate you hearing me out, Ben.",
          "Let's grab five minutes the afternoon before every leadership review",
          "so we align on the trade-offs beforehand.",
        ],
      },
    ],
    culturalNoteTr:
      "Amerikan iş kültüründe niyet ile etkiyi ayırmak ('I'm not questioning your intent, I'm flagging how it landed') savunmaya geçen bir iş arkadaşını saniyeler içinde iş birliğine çeker.",
  },

  // Yönetim Kurulu (dlg-c2-01): Üye "İki dev yenileme ortalamayı şişirmiyor mu?" diye sıkıştırıyor
  "dlg-c2-01": {
    id: "dlg-c2-01-twist",
    labelTr: "Kuruldan veri itirazı (Aykırı değer sorgusu)",
    summaryTr: "Yönetim kurulu üyesi 9 aylık geri dönüş süresinin iki büyük istisnai sözleşmeyle şişirildiğini iddia ediyor; medyan verilerle savunmanı güçlendiriyorsun.",
    triggerTurnIndex: 3,
    branchTurns: [
      {
        id: "dlg-c2-01-tw4",
        speaker: "B",
        en: "Hold on, Elena. Before I buy into that nine-month payback, didn't two unusually large healthcare renewals skew Q2? Strip out those outliers and where does mid-market really sit?",
        tr: "Bir saniye Elena. O dokuz aylık geri dönüş süresini kabul etmeden önce, ikinci çeyreği iki olağan dışı büyük sağlık sektörü yenilemesi şişirmemiş miydi? O aykırı değerleri çıkarınca orta segment gerçekte nerede duruyor?",
        breathGroups: [
          "Hold on, Elena.",
          "Before I buy into that nine-month payback, didn't two unusually large healthcare renewals skew Q2?",
          "Strip out those outliers and where does mid-market really sit?",
        ],
        keyExpression: {
          en: "Strip out those outliers",
          tr: "O aykırı/istisnai uç değerleri veriden çıkarınca",
        },
      },
      {
        id: "dlg-c2-01-tw5",
        speaker: "A",
        en: "Sharp catch—we ran that exact stress test yesterday. Even if you strip out our top decile of deals, median mid-market payback is still ten point four months, with gross margins north of seventy-eight percent.",
        tr: "Keskin yakalama—dün tam olarak o stres testini yaptık. En üst yüzde onluk anlaşmaları çıkarsan bile medyan orta segment geri dönüşü hâlâ on virgül dört ay, brüt kâr marjı da yüzde yetmiş sekizin üzerinde.",
        breathGroups: [
          "Sharp catch—we ran that exact stress test yesterday.",
          "Even if you strip out our top decile of deals,",
          "median mid-market payback is still ten point four months, with gross margins north of seventy-eight percent.",
        ],
        keyExpression: {
          en: "north of seventy-eight percent",
          tr: "yüzde yetmiş sekizin üzerinde (finans dili)",
        },
      },
      {
        id: "dlg-c2-01-tw6",
        speaker: "B",
        en: "Okay, ten point four on a median basis is genuinely defensible. Still, what's our downside trigger if enterprise sales cycles stretch another thirty days this winter?",
        tr: "Tamam, medyan bazda on virgül dört gerçekten savunulabilir. Yine de bu kış kurumsal satış döngüleri otuz gün daha uzarsa aşağı yönlü acil frenimiz ne?",
        breathGroups: [
          "Okay, ten point four on a median basis is genuinely defensible.",
          "Still, what's our downside trigger if enterprise sales cycles stretch another thirty days this winter?",
        ],
        keyExpression: {
          en: "downside trigger",
          tr: "işler kötüye giderse otomatik devreye giren risk eşiği",
        },
      },
      {
        id: "dlg-c2-01-tw7",
        speaker: "A",
        en: "I built in a hard sixty-day circuit breaker: if qualified pipeline conversion slips below eighteen percent, we automatically pause paid expansion and bank the cash. You keep your year-end margin floor either way.",
        tr: "Altmış günlük kesin bir devre kesici koydum: nitelikli satış hattı dönüşümü yüzde on sekizin altına düşerse ücretli büyümeyi otomatik durdurup nakdi kasada tutuyoruz. Her iki senaryoda da yıl sonu kâr marjı tabanını koruyorsun.",
        breathGroups: [
          "I built in a hard sixty-day circuit breaker:",
          "if qualified pipeline conversion slips below eighteen percent, we automatically pause paid expansion and bank the cash.",
          "You keep your year-end margin floor either way.",
        ],
      },
    ],
    culturalNoteTr:
      "Yönetim kurulu ve yatırımcı toplantılarında 'north of...' (... üzerinde), 'strip out the outliers' (uç değerleri ayıkla) ve 'circuit breaker / downside trigger' ifadeleri C2 düzeyinde finansal ikna gücü sağlar.",
  },

  // New York Podcast (dlg-c2-02): Sunucu canlı yayında "Hesap tabloları da muhasebecileri bitirmedi mi?" diye sıkıştırıyor
  "dlg-c2-02": {
    id: "dlg-c2-02-twist",
    labelTr: "Canlı yayında sert karşı tez",
    summaryTr: "Sunucu tezini tarihsel bir örnekle (Excel & muhasebecilik) çürütmeye çalışıyor; karşı tezi hakkını vererek karşılayıp savını keskinleştiriyorsun.",
    triggerTurnIndex: 3,
    branchTurns: [
      {
        id: "dlg-c2-02-tw4",
        speaker: "B",
        en: "That's the real blind spot nobody's pricing in. Firms that stop hiring entry-level talent today are quietly starving their own leadership bench five years out.",
        tr: "Kimsenin hesaba katmadığı asıl kör nokta bu. Bugün giriş seviyesi yetenek almayı bırakan şirketler beş yıl sonraki kendi liderlik kadrolarını sessizce kurutuyor.",
        breathGroups: [
          "That's the real blind spot nobody's pricing in.",
          "Firms that stop hiring entry-level talent today are quietly starving their own leadership bench five years out.",
        ],
      },
      {
        id: "dlg-c2-02-tw5",
        speaker: "A",
        en: "Hold on, let me play devil's advocate for our listeners. Critics heard the exact same panic when spreadsheets showed up in the eighties; bookkeeping clerks shrank, sure, yet the finance sector didn't collapse and instead exploded with analysts. Isn't this just history rhyming?",
        tr: "Dur, dinleyicilerimiz adına şeytanın avukatlığını yapayım. Eleştirmenler seksenlerde hesap tabloları çıktığında da birebir aynı paniği duydu; defter tutucular azaldı evet, ama finans sektörü çökmedi, aksine analist patlaması yaşadı. Tarih sadece tekerrür etmiyor mu?",
        breathGroups: [
          "Hold on, let me play devil's advocate for our listeners.",
          "Critics heard the exact same panic when spreadsheets showed up in the eighties;",
          "bookkeeping clerks shrank, sure, yet the finance sector didn't collapse and instead exploded with analysts.",
          "Isn't this just history rhyming?",
        ],
        keyExpression: {
          en: "play devil's advocate / history rhyming",
          tr: "karşı tezi savunmak / tarihin benzer biçimde tekrar etmesi",
        },
      },
      {
        id: "dlg-c2-02-tw6",
        speaker: "B",
        en: "I'm glad you brought up spreadsheets, because the difference is subtle and huge. Spreadsheets automated arithmetic, which still forced junior analysts to understand the underlying business model; generative tools automate the first draft of judgment itself.",
        tr: "Hesap tablolarını açtığına sevindim çünkü aradaki fark ince ama devasa. Hesap tabloları aritmetiği otomatikleştirdi, bu da genç analistleri iş modelinin özünü anlamaya hâlâ mecbur bırakıyordu; üretken araçlar ise muhakemenin ilk taslağını otomatikleştiriyor.",
        breathGroups: [
          "I'm glad you brought up spreadsheets, because the difference is subtle and huge.",
          "Spreadsheets automated arithmetic, which still forced junior analysts to understand the underlying business model;",
          "generative tools automate the first draft of judgment itself.",
        ],
        keyExpression: {
          en: "subtle and huge",
          tr: "ince ama sonucu çok büyük",
        },
      },
      {
        id: "dlg-c2-02-tw7",
        speaker: "A",
        en: "Ooh, 'automating the first draft of judgment'—that's the clip right there. So apprenticeship doesn't die, it shifts from writing the draft to interrogating the machine.",
        tr: "Ooo, 'muhakemenin ilk taslağını otomatikleştirmek'—işte programın klibi bu cümle. Yani çıraklık ölmüyor, taslağı yazmaktan makineyi sorgulamaya kayıyor.",
        breathGroups: [
          "Ooh, 'automating the first draft of judgment'—that's the clip right there.",
          "So apprenticeship doesn't die, it shifts from writing the draft to interrogating the machine.",
        ],
      },
    ],
    culturalNoteTr:
      "ABD'de nitelikli podcast ve entelektüel tartışmalarda karşı tezi küçümsemek yerine 'I'm glad you brought up...' ile kucaklayıp kritik ayrımı ('the difference is subtle and huge') koymak en ikna edici retoriktir.",
  },

  // Suçlamasız Post-Mortem (dlg-c2-04): Üst yönetici suçlu aramaya kayınca toplantıyı sistem odağına geri çekmek
  "dlg-c2-04": {
    id: "dlg-c2-04-twist",
    labelTr: "Suçlayıcı sapma (Kültürü koruma)",
    summaryTr: "Toplantı bir anda 'neden bunu yapan kişi fark etmedi?' suçlamasına kayıyor; olay lideri olarak tonu zarifçe sistemsel güvencelere döndürüyorsun.",
    triggerTurnIndex: 3,
    branchTurns: [
      {
        id: "dlg-c2-04-tw4",
        speaker: "B",
        en: "Honestly, Rachel, I'm frustrated too—that flag bypassed canary, sure, but whoever toggled it in production didn't even double-check the regional scope box. Shouldn't we be addressing individual sign-off discipline here?",
        tr: "Açıkçası Rachel ben de öfkeliyim—o bayrak kanarya hattını atladı evet, ama canlı ortamda kim açtıysa bölgesel kapsam kutusunu ikinci kez kontrol bile etmemiş. Burada bireysel onay disiplinini konuşmamız gerekmez mi?",
        breathGroups: [
          "Honestly, Rachel, I'm frustrated too—that flag bypassed canary, sure,",
          "but whoever toggled it in production didn't even double-check the regional scope box.",
          "Shouldn't we be addressing individual sign-off discipline here?",
        ],
      },
      {
        id: "dlg-c2-04-tw5",
        speaker: "A",
        en: "I hear the frustration, Marcus, and none of us want a repeat of two-oh-four. That said, if one unchecked box in a rushed afternoon can knock out global checkout, the UI and deployment pipeline set that engineer up to fail.",
        tr: "Öfkeni anlıyorum Marcus ve hiçbirimiz saat iki sıfır dördün tekrarını istemiyoruz. Bununla birlikte, yoğun bir öğleden sonra unutulan tek bir onay kutusu küresel ödeme sistemini çökertebiliyorsa, arayüz ve dağıtım hattı o mühendisi hataya kurmuş demektir.",
        breathGroups: [
          "I hear the frustration, Marcus, and none of us want a repeat of two-oh-four.",
          "That said, if one unchecked box in a rushed afternoon can knock out global checkout,",
          "the UI and deployment pipeline set that engineer up to fail.",
        ],
        keyExpression: {
          en: "set someone up to fail",
          tr: "birini başarısızlığa / hataya mahkûm eden sistem kurmak",
        },
      },
      {
        id: "dlg-c2-04-tw6",
        speaker: "B",
        en: "Fair pushback. Telling people to 'be more careful' never scales past next Tuesday. If we default every flag to single-region staging and require two-person approval for global blast radius, human fatigue can't take down checkout.",
        tr: "Haklı uyarı. İnsanlara 'daha dikkatli ol' demek gelecek salıdan öteye işlemez. Her bayrağı varsayılan olarak tek bölge test ortamına ayarlayıp küresel etki için çift kişi onayı şart koşarsak, insan yorgunluğu ödeme sistemini düşüremez.",
        breathGroups: [
          "Fair pushback.",
          "Telling people to 'be more careful' never scales past next Tuesday.",
          "If we default every flag to single-region staging and require two-person approval for global blast radius,",
          "human fatigue can't take down checkout.",
        ],
        keyExpression: {
          en: "never scales past next Tuesday",
          tr: "uzun vadede asla sürdürülebilir / kalıcı olmaz",
        },
      },
      {
        id: "dlg-c2-04-tw7",
        speaker: "A",
        en: "That's the exact bar we want. Let's lock in default single-region rollouts and an automated error-rate kill switch as our two P-zero items before Friday.",
        tr: "İstediğimiz standart tam olarak bu. Cuma gününden önce varsayılan tek bölge dağıtımını ve otomatik hata oranı devre kesicisini iki öncelikli aksiyonumuz olarak sabitleyelim.",
        breathGroups: [
          "That's the exact bar we want.",
          "Let's lock in default single-region rollouts and an automated error-rate kill switch",
          "as our two P-zero items before Friday.",
        ],
      },
    ],
    culturalNoteTr:
      "Silikon Vadisi mühendislik kültüründe 'Telling people to be more careful doesn't scale' (insanlara dikkatli ol demek ölçeklenmez) ilkesi, suçlamasız post-mortem liderliğinin altın cümlesidir.",
  },
};
