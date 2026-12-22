import type { MinimalPairExampleSet } from "./grammar-lab-examples-pairs";

/**
 * Minimal Çiftler (B2–C2 · 18 çift × 10 örnek = 180 hazır bağlamlı cümle).
 */
export const MINIMAL_PAIR_EXAMPLES_ADV: Record<string, MinimalPairExampleSet> = {
  // ================= B2 =================
  "mp-b2-01": {
    side0: [
      {
        en: "All applicants must upload their transcripts by 6 p.m. on Monday.",
        tr: "Tüm başvuru sahipleri transkriptlerini en geç pazartesi 18:00'e kadar yüklemelidir.",
        highlight: "by 6 p.m.",
        contextTr: "Akademik",
      },
      {
        en: "We hope to pay off the studio loan by the end of next year.",
        tr: "Stüdyo kredisini gelecek yılın sonuna kadar kapatmayı umuyoruz.",
        highlight: "by the end",
        contextTr: "Finans",
      },
      {
        en: "By the time the ambulance arrived, neighbors had already cleared the lane.",
        tr: "Ambulans vardığında komşular şeridi çoktan açmıştı.",
        highlight: "By the time",
        contextTr: "Haber",
      },
      {
        en: "Please let me know by noon whether you'll join us for lunch.",
        tr: "Öğle yemeğine katılıp katılmayacağını en geç öğlene kadar bana bildir.",
        highlight: "by noon",
        contextTr: "İş",
      },
      {
        en: "The technician promised to have the boiler running by tonight.",
        tr: "Teknisyen kombinin en geç bu akşama kadar çalışır olacağına söz verdi.",
        highlight: "by tonight",
        contextTr: "Ev",
      },
    ],
    side1: [
      {
        en: "The coastal museum stays open until 9 p.m. on Fridays.",
        tr: "Sahil müzesi cuma günleri saat 21:00'e kadar açık kalır.",
        highlight: "until 9 p.m.",
        contextTr: "Kültür",
      },
      {
        en: "Hold your seat until the captain switches off the seatbelt sign.",
        tr: "Kaptan kemer ikaz ışığını kapatana kadar yerinizde oturun.",
        highlight: "until the captain",
        contextTr: "Seyahat",
      },
      {
        en: "I worked on the quarterly budget until midnight last night.",
        tr: "Dün gece yarısına kadar çeyrek bütçesi üzerinde çalıştım.",
        highlight: "until midnight",
        contextTr: "İş",
      },
      {
        en: "We won't announce the winners until every vote is verified.",
        tr: "Her oy doğrulanana kadar kazananları açıklamayacağız.",
        highlight: "until every vote",
        contextTr: "Etkinlik",
      },
      {
        en: "She lived with her aunt in Bursa until she started university.",
        tr: "Üniversiteye başlayana kadar Bursa'da teyzesiyle yaşadı.",
        highlight: "until she started",
        contextTr: "Aile",
      },
    ],
  },

  "mp-b2-02": {
    side0: [
      {
        en: "Despite the chilly wind, dozens of cyclists rode along the pier.",
        tr: "Serin rüzgâra rağmen onlarca bisikletçi iskele boyunca sürdü.",
        highlight: "Despite the chilly wind",
        contextTr: "Şehir",
      },
      {
        en: "She passed the licensing exam despite working full-time.",
        tr: "Tam zamanlı çalışmasına rağmen ruhsat sınavını geçti.",
        highlight: "despite working",
        contextTr: "Kariyer",
      },
      {
        en: "Despite his calm tone, you could tell he was disappointed.",
        tr: "Sakin ses tonuna rağmen hayal kırıklığına uğradığı anlaşılıyordu.",
        highlight: "Despite his calm tone",
        contextTr: "İletişim",
      },
      {
        en: "The startup grew steadily despite limited marketing funds.",
        tr: "Girişim sınırlı pazarlama bütçesine rağmen istikrarlı büyüdü.",
        highlight: "despite limited",
        contextTr: "İş",
      },
      {
        en: "Despite the fact that the road was steep, nobody gave up.",
        tr: "Yol dik olmasına rağmen kimse pes etmedi.",
        highlight: "Despite the fact that",
        contextTr: "Spor",
      },
    ],
    side1: [
      {
        en: "Although the hotel looked modest from outside, the rooms were spotless.",
        tr: "Otel dışarıdan mütevazı görünse de odalar pırıl pırıldı.",
        highlight: "Although the hotel looked",
        contextTr: "Seyahat",
      },
      {
        en: "We enjoyed the hike, although the summit was hidden in clouds.",
        tr: "Zirve bulutlarla kaplı olmasına rağmen yürüyüşten keyif aldık.",
        highlight: "although the summit was",
        contextTr: "Doğa",
      },
      {
        en: "Although he had little formal training, his carpentry was remarkable.",
        tr: "Resmî eğitimi az olmasına rağmen marangozluğu olağanüstüydü.",
        highlight: "Although he had",
        contextTr: "Zanaat",
      },
      {
        en: "She agreed to lead the audit, although her schedule was already packed.",
        tr: "Programı zaten dolu olmasına rağmen denetime liderlik etmeyi kabul etti.",
        highlight: "although her schedule",
        contextTr: "İş",
      },
      {
        en: "Although the medicine tastes bitter, it works within twenty minutes.",
        tr: "İlacın tadı acı olsa da yirmi dakika içinde etkisini gösteriyor.",
        highlight: "Although the medicine",
        contextTr: "Sağlık",
      },
    ],
  },

  "mp-b2-03": {
    side0: [
      {
        en: "She smiled warmly even though she had slept only three hours.",
        tr: "Sadece üç saat uyumuş olmasına rağmen sıcacık gülümsedi.",
        highlight: "even though",
        contextTr: "Günlük",
      },
      {
        en: "We kept walking even though the streetlamps had gone out.",
        tr: "Sokak lambaları sönmüş olduğu hâlde yürümeye devam ettik.",
        highlight: "even though",
        contextTr: "Şehir",
      },
      {
        en: "He finished the report on Friday even though the deadline was Tuesday.",
        tr: "Son teslim salı günü olduğu hâlde raporu cuma günü bitirdi.",
        highlight: "even though",
        contextTr: "İş",
      },
      {
        en: "Even though the ticket was non-refundable, she chose to stay with her family.",
        tr: "Bilet iadesiz olduğu hâlde ailesinin yanında kalmayı seçti.",
        highlight: "Even though",
        contextTr: "Aile",
      },
      {
        en: "The old camera still shoots sharp portraits even though it's forty years old.",
        tr: "Kırk yaşında olduğu hâlde eski fotoğraf makinesi hâlâ keskin portreler çekiyor.",
        highlight: "even though",
        contextTr: "Teknoloji",
      },
    ],
    side1: [
      {
        en: "I'm going to apply for the fellowship even if the acceptance rate is tiny.",
        tr: "Kabul oranı çok düşük olsa bile bursa başvuracağım.",
        highlight: "even if",
        contextTr: "Akademik",
      },
      {
        en: "Even if we leave at six, we might still hit morning traffic.",
        tr: "Altıda çıksak bile sabah trafiğine yakalanabiliriz.",
        highlight: "Even if",
        contextTr: "Trafik",
      },
      {
        en: "She wouldn't sell her grandmother's violin even if someone offered a fortune.",
        tr: "Biri servet teklif etse bile anneannesinin kemanını satmaz.",
        highlight: "even if",
        contextTr: "Aile",
      },
      {
        en: "Bring a compact umbrella even if the forecast looks sunny.",
        tr: "Hava tahmini güneşli görünse bile küçük bir şemsiye al.",
        highlight: "even if",
        contextTr: "Seyahat",
      },
      {
        en: "We will honor the warranty even if you lost the paper receipt.",
        tr: "Kâğıt fişi kaybetmiş olsanız bile garantiyi geçerli sayacağız.",
        highlight: "even if",
        contextTr: "Hizmet",
      },
    ],
  },

  "mp-b2-04": {
    side0: [
      {
        en: "We used to spend every August picking figs in our village.",
        tr: "Eskiden her ağustosu köyümüzde incir toplayarak geçirirdik.",
        highlight: "used to spend",
        contextTr: "Anı",
      },
      {
        en: "That brick building on the corner used to be a silent movie theater.",
        tr: "Köşedeki o tuğla bina eskiden bir sessiz sinemaydı.",
        highlight: "used to be",
        contextTr: "Şehir",
      },
      {
        en: "I didn't use to drink black coffee, but now I prefer it.",
        tr: "Eskiden sade kahve içmezdim ama şimdi onu tercih ediyorum.",
        highlight: "didn't use to drink",
        contextTr: "Günlük",
      },
      {
        en: "Did you use to walk to elementary school with your cousins?",
        tr: "Eskiden ilkokula kuzenlerinle yürüyerek mi giderdin?",
        highlight: "Did you use to walk",
        contextTr: "Aile",
      },
      {
        en: "He used to play goalkeeper before injuring his shoulder.",
        tr: "Omzunu sakatlamadan önce kalecilik yapardı.",
        highlight: "used to play",
        contextTr: "Spor",
      },
    ],
    side1: [
      {
        en: "As a night nurse, she is used to sleeping during daylight hours.",
        tr: "Gece hemşiresi olduğu için gündüz saatlerinde uyumaya alışkın.",
        highlight: "is used to sleeping",
        contextTr: "İş",
      },
      {
        en: "Don't worry — you'll soon get used to driving on narrow coastal roads.",
        tr: "Merak etme — dar sahil yollarında araç kullanmaya yakında alışırsın.",
        highlight: "get used to driving",
        contextTr: "Seyahat",
      },
      {
        en: "I'm still not used to the new keyboard layout on this laptop.",
        tr: "Bu dizüstü bilgisayardaki yeni klavye düzenine hâlâ alışamadım.",
        highlight: "not used to",
        contextTr: "Teknoloji",
      },
      {
        en: "They are used to handling hundreds of customer inquiries a day.",
        tr: "Günde yüzlerce müşteri talebini yönetmeye alışkınlar.",
        highlight: "are used to handling",
        contextTr: "İş",
      },
      {
        en: "After a month of daily reading, he got used to thinking directly in English.",
        tr: "Bir aylık günlük okumanın ardından doğrudan İngilizce düşünmeye alıştı.",
        highlight: "got used to thinking",
        contextTr: "Eğitim",
      },
    ],
  },

  "mp-b2-05": {
    side0: [
      {
        en: "Wear sensible shoes if we're going to walk across cobblestone streets.",
        tr: "Arnavut kaldırımlı sokaklarda yürüyeceksek mantıklı/rahat ayakkabılar giy.",
        highlight: "sensible shoes",
        contextTr: "Seyahat",
      },
      {
        en: "Setting aside an emergency fund is the most sensible first step.",
        tr: "Acil durum fonu ayırmak en sağduyulu ilk adımdır.",
        highlight: "sensible first step",
        contextTr: "Finans",
      },
      {
        en: "She gave a very sensible suggestion that cut our meeting time in half.",
        tr: "Toplantı süremizi yarıya indiren çok akılcı bir öneri sundu.",
        highlight: "sensible suggestion",
        contextTr: "İş",
      },
      {
        en: "It seems sensible to wait for the lab results before changing the dosage.",
        tr: "Dozu değiştirmeden önce laboratuvar sonuçlarını beklemek mantıklı görünüyor.",
        highlight: "sensible",
        contextTr: "Sağlık",
      },
      {
        en: "He is a calm, sensible person you can trust in a crisis.",
        tr: "Kriz anında güvenebileceğin sakin ve sağduyulu bir insandır.",
        highlight: "sensible person",
        contextTr: "İletişim",
      },
    ],
    side1: [
      {
        en: "Use fragrance-free soap if you have sensitive skin.",
        tr: "Hassas cildin varsa kokusuz sabun kullan.",
        highlight: "sensitive skin",
        contextTr: "Sağlık",
      },
      {
        en: "Please encrypt all sensitive customer files before uploading them.",
        tr: "Yüklemeden önce lütfen tüm hassas müşteri dosyalarını şifreleyin.",
        highlight: "sensitive customer files",
        contextTr: "Teknoloji",
      },
      {
        en: "He can be quite sensitive to blunt criticism in front of the whole team.",
        tr: "Tüm ekibin önünde sert eleştirilere karşı oldukça alıngan/hassas olabiliyor.",
        highlight: "sensitive to",
        contextTr: "İş",
      },
      {
        en: "The smoke detector is extremely sensitive to steam from the kettle.",
        tr: "Duman dedektörü su ısıtıcısından çıkan buhara aşırı duyarlı.",
        highlight: "sensitive to",
        contextTr: "Ev",
      },
      {
        en: "Good journalists handle sensitive interviews with genuine empathy.",
        tr: "İyi gazeteciler hassas röportajları gerçek bir empatiyle yürütür.",
        highlight: "sensitive interviews",
        contextTr: "Medya",
      },
    ],
  },

  "mp-b2-06": {
    side0: [
      {
        en: "Sudden frost in April can severely affect local apricot harvests.",
        tr: "Nisandaki ani don yerel kayısı hasadını ciddi biçimde etkileyebilir.",
        highlight: "affect",
        contextTr: "Tarım",
      },
      {
        en: "How will the new tram route affect parking near the hospital?",
        tr: "Yeni tramvay hattı hastane yakınındaki park düzenini nasıl etkileyecek?",
        highlight: "affect",
        contextTr: "Şehir",
      },
      {
        en: "Her encouraging words deeply affected everyone in the studio.",
        tr: "Yüreklendirici sözleri stüdyodaki herkesi derinden etkiledi.",
        highlight: "affected",
        contextTr: "İletişim",
      },
      {
        en: "Higher interest rates directly affect monthly mortgage payments.",
        tr: "Yüksek faiz oranları aylık konut kredisi ödemelerini doğrudan etkiler.",
        highlight: "affect",
        contextTr: "Finans",
      },
      {
        en: "Does caffeine late in the afternoon affect your sleep quality?",
        tr: "Öğleden sonra geç saatte kafein almak uyku kaliteni etkiliyor mu?",
        highlight: "affect",
        contextTr: "Sağlık",
      },
    ],
    side1: [
      {
        en: "Daily walking has a measurable positive effect on blood pressure.",
        tr: "Günlük yürüyüşün tansiyon üzerinde ölçülebilir olumlu bir etkisi vardır.",
        highlight: "positive effect",
        contextTr: "Sağlık",
      },
      {
        en: "The new baggage policy comes into effect on the first of May.",
        tr: "Yeni bagaj kuralı 1 Mayıs'ta yürürlüğe giriyor.",
        highlight: "into effect",
        contextTr: "Seyahat",
      },
      {
        en: "We studied the long-term effects of coastal erosion on harbor walls.",
        tr: "Kıyı erozyonunun liman duvarları üzerindeki uzun vadeli etkilerini inceledik.",
        highlight: "long-term effects",
        contextTr: "Bilim",
      },
      {
        en: "Sound effects in that film were recorded inside an abandoned shipyard.",
        tr: "O filmdeki ses efektleri terk edilmiş bir tersanede kaydedildi.",
        highlight: "Sound effects",
        contextTr: "Sinema",
      },
      {
        en: "One small typography tweak had an immediate effect on readability.",
        tr: "Küçük bir tipografi dokunuşu okunabilirlik üzerinde anında etki yarattı.",
        highlight: "immediate effect",
        contextTr: "Tasarım",
      },
    ],
  },

  // ================= C1 =================
  "mp-c1-01": {
    side0: [
      {
        en: "She placed a ceramic vase beside the reading lamp.",
        tr: "Okuma lambasının yanına seramik bir vazo koydu.",
        highlight: "beside",
        contextTr: "Ev",
      },
      {
        en: "Come sit beside me so we can both see the map clearly.",
        tr: "Haritayı ikimiz de net görebilelim diye yanıma otur.",
        highlight: "beside me",
        contextTr: "Seyahat",
      },
      {
        en: "A narrow stone path runs beside the creek for two kilometers.",
        tr: "İki kilometre boyunca derenin yanından dar bir taş patika uzanır.",
        highlight: "beside the creek",
        contextTr: "Doğa",
      },
      {
        en: "He stood quietly beside his sister during the graduation speech.",
        tr: "Mezuniyet konuşması boyunca kız kardeşinin yanında sessizce durdu.",
        highlight: "beside his sister",
        contextTr: "Aile",
      },
      {
        en: "Leave your keys in the tray beside the front door.",
        tr: "Anahtarlarını ön kapının yanındaki tepsiye bırak.",
        highlight: "beside the front door",
        contextTr: "Ev",
      },
    ],
    side1: [
      {
        en: "Besides teaching biology, he coaches the school rowing team.",
        tr: "Biyoloji öğretmenin yanı sıra okulun kürek takımına koçluk yapıyor.",
        highlight: "Besides teaching",
        contextTr: "Eğitim",
      },
      {
        en: "I don't feel like driving tonight; besides, the ferry is faster.",
        tr: "Bu akşam araba kullanmak istemiyorum; üstelik vapur daha hızlı.",
        highlight: "besides",
        contextTr: "Günlük",
      },
      {
        en: "Who else was invited to the briefing besides the legal team?",
        tr: "Hukuk ekibinden başka toplantıya kimler davet edildi?",
        highlight: "besides",
        contextTr: "İş",
      },
      {
        en: "Besides lowering electricity bills, solar panels boost home value.",
        tr: "Elektrik faturalarını düşürmenin yanı sıra güneş panelleri evin değerini artırır.",
        highlight: "Besides lowering",
        contextTr: "Enerji",
      },
      {
        en: "Besides a brief drizzle at noon, the entire week was bright and dry.",
        tr: "Öğlenki kısa çiseleme dışında tüm hafta güneşli ve kuruydu.",
        highlight: "Besides",
        contextTr: "Hava",
      },
    ],
  },

  "mp-c1-02": {
    side0: [
      {
        en: "Apologies for running ten minutes late — the bridge traffic stalled.",
        tr: "On dakika geciktiğim için özür dilerim — köprü trafiği durdu.",
        highlight: "ten minutes late",
        contextTr: "İş",
      },
      {
        en: "We stayed up late watching the meteor shower from the terrace.",
        tr: "Terastan meteor yağmurunu izlemek için geç saate kadar uyanık kaldık.",
        highlight: "stayed up late",
        contextTr: "Doğa",
      },
      {
        en: "The late fall sun cast long shadows across the courtyard.",
        tr: "Geç sonbahar güneşi avluya uzun gölgeler düşürdü.",
        highlight: "late fall",
        contextTr: "Edebiyat",
      },
      {
        en: "Better late than never — I'm glad you finally joined the workshop.",
        tr: "Geç olsun güç olmasın — sonunda atölyeye katılmana sevindim.",
        highlight: "Better late",
        contextTr: "Sohbet",
      },
      {
        en: "Our flight was delayed, so we arrived late at night.",
        tr: "Uçuşumuz rötar yaptı, bu yüzden gece geç saatte vardık.",
        highlight: "late at night",
        contextTr: "Seyahat",
      },
    ],
    side1: [
      {
        en: "Have you read any compelling non-fiction books lately?",
        tr: "Son zamanlarda sürükleyici bir kurgu dışı kitap okudun mu?",
        highlight: "lately",
        contextTr: "Kültür",
      },
      {
        en: "She has been sleeping much better lately since quitting evening caffeine.",
        tr: "Akşam kafeini bıraktığından beri son zamanlarda çok daha iyi uyuyor.",
        highlight: "lately",
        contextTr: "Sağlık",
      },
      {
        en: "Energy prices have fluctuated sharply lately across Europe.",
        tr: "Enerji fiyatları son dönemde Avrupa genelinde sert dalgalandı.",
        highlight: "lately",
        contextTr: "Ekonomi",
      },
      {
        en: "I haven't bumped into Murat at the gym lately — is he traveling?",
        tr: "Son zamanlarda spor salonunda Murat'a rastlamadım — seyahatte mi?",
        highlight: "lately",
        contextTr: "Sohbet",
      },
      {
        en: "Lately, more independent cafés have started roasting their own beans.",
        tr: "Son zamanlarda daha fazla bağımsız kafe kendi çekirdeğini kavurmaya başladı.",
        highlight: "Lately",
        contextTr: "Şehir",
      },
    ],
  },

  "mp-c1-03": {
    side0: [
      {
        en: "Fewer commuters are driving alone since the metro line expanded.",
        tr: "Metro hattı genişlediğinden beri daha az yolcu tek başına araç sürüyor.",
        highlight: "Fewer commuters",
        contextTr: "Şehir",
      },
      {
        en: "Our support inbox received 30% fewer tickets after the onboarding fix.",
        tr: "Başlangıç akışı düzeltildikten sonra destek kutusu %30 daha az kayıt aldı.",
        highlight: "fewer tickets",
        contextTr: "Teknoloji",
      },
      {
        en: "Try using fewer slides and spending more time on real examples.",
        tr: "Daha az slayt kullanıp gerçek örneklere daha fazla zaman ayırmayı dene.",
        highlight: "fewer slides",
        contextTr: "Sunum",
      },
      {
        en: "There were fewer spelling mistakes in your second draft.",
        tr: "İkinci taslağında daha az yazım hatası vardı.",
        highlight: "fewer spelling mistakes",
        contextTr: "Eğitim",
      },
      {
        en: "No fewer than forty volunteers showed up to clean the shoreline.",
        tr: "Sahil şeridini temizlemek için en az kırk gönüllü geldi.",
        highlight: "fewer than forty",
        contextTr: "Toplum",
      },
    ],
    side1: [
      {
        en: "This recipe uses far less butter without losing any richness.",
        tr: "Bu tarif lezzetten hiç ödün vermeden çok daha az tereyağı kullanıyor.",
        highlight: "less butter",
        contextTr: "Mutfak",
      },
      {
        en: "Good documentation means less confusion for newly hired engineers.",
        tr: "İyi dokümantasyon yeni işe başlayan mühendisler için daha az kafa karışıklığı demektir.",
        highlight: "less confusion",
        contextTr: "İş",
      },
      {
        en: "The new heat pump consumes noticeably less electricity in winter.",
        tr: "Yeni ısı pompası kışın belirgin biçimde daha az elektrik tüketiyor.",
        highlight: "less electricity",
        contextTr: "Enerji",
      },
      {
        en: "We had less luggage this time, so boarding took half as long.",
        tr: "Bu sefer daha az bagajımız vardı, bu yüzden biniş yarı sürede bitti.",
        highlight: "less luggage",
        contextTr: "Seyahat",
      },
      {
        en: "I've been drinking less soda and far more sparkling water.",
        tr: "Daha az gazlı içecek ve çok daha fazla maden suyu içiyorum.",
        highlight: "less soda",
        contextTr: "Sağlık",
      },
    ],
  },

  "mp-c1-04": {
    side0: [
      {
        en: "My parents used to live in a wooden house overlooking the Bosphorus.",
        tr: "Annemle babam eskiden Boğaz'a bakan ahşap bir evde yaşardı.",
        highlight: "used to live",
        contextTr: "Aile",
      },
      {
        en: "I used to believe that grammar had to be memorized from dry charts.",
        tr: "Eskiden gramerin kuru tablolardan ezberlenmesi gerektiğine inanırdım.",
        highlight: "used to believe",
        contextTr: "Eğitim",
      },
      {
        en: "She used to have long curly hair when she was in high school.",
        tr: "Lisedeyken uzun kıvırcık saçları vardı.",
        highlight: "used to have",
        contextTr: "Anı",
      },
      {
        en: "This valley used to be covered in olive groves fifty years ago.",
        tr: "Elli yıl önce bu vadi zeytinliklerle kaplıydı.",
        highlight: "used to be",
        contextTr: "Doğa",
      },
      {
        en: "He used to know every street in Beyoğlu by heart.",
        tr: "Eskiden Beyoğlu'ndaki her sokağı ezbere bilirdi.",
        highlight: "used to know",
        contextTr: "Şehir",
      },
    ],
    side1: [
      {
        en: "On rainy Sundays, we would bake apple pie and play board games.",
        tr: "Yağmurlu pazarlarda elmalı turta pişirir ve kutu oyunları oynardık.",
        highlight: "would bake",
        contextTr: "Aile",
      },
      {
        en: "Every summer, my cousin would wake us up at dawn to go fishing.",
        tr: "Her yaz kuzenim balığa gitmek için bizi şafakta uyandırırdı.",
        highlight: "would wake",
        contextTr: "Tatil",
      },
      {
        en: "After school, the kids would gather in the courtyard until dusk.",
        tr: "Okuldan sonra çocuklar hava kararana kadar avluda toplanırdı.",
        highlight: "would gather",
        contextTr: "Anı",
      },
      {
        en: "Whenever a problem surfaced, our professor would sketch a diagram on the board.",
        tr: "Ne zaman bir sorun çıksa hocamız tahtaya bir şema çizerdi.",
        highlight: "would sketch",
        contextTr: "Akademik",
      },
      {
        en: "On long train rides, she would always bring a thermos of black tea.",
        tr: "Uzun tren yolculuklarında yanına her zaman bir termos siyah çay alırdı.",
        highlight: "would always bring",
        contextTr: "Seyahat",
      },
    ],
  },

  "mp-c1-05": {
    side0: [
      {
        en: "The Apollo 11 moon landing remains a historic achievement for humanity.",
        tr: "Apollo 11 ay inişi insanlık için tarihe geçen bir başarı olmaya devam ediyor.",
        highlight: "historic achievement",
        contextTr: "Bilim",
      },
      {
        en: "Preservationists fought to save the historic timber train station.",
        tr: "Korumacılar tarihî öneme sahip ahşap tren garını kurtarmak için mücadele etti.",
        highlight: "historic timber",
        contextTr: "Mimari",
      },
      {
        en: "Both clubs met in a historic final that went to extra time.",
        tr: "İki kulüp uzatmalara giden tarihî bir finalde karşılaştı.",
        highlight: "historic final",
        contextTr: "Spor",
      },
      {
        en: "Signing the clean-energy accord marked a historic turning point.",
        tr: "Temiz enerji anlaşmasının imzalanması tarihî bir dönüm noktası oldu.",
        highlight: "historic turning point",
        contextTr: "Haber",
      },
      {
        en: "Voters turned out in historic numbers for the municipal election.",
        tr: "Seçmenler belediye seçimine tarihî bir katılımla gitti.",
        highlight: "historic numbers",
        contextTr: "Toplum",
      },
    ],
    side1: [
      {
        en: "The university archive holds rare historical maps from the 1600s.",
        tr: "Üniversite arşivi 1600'lerden kalma nadir tarihî haritalar barındırır.",
        highlight: "historical maps",
        contextTr: "Akademik",
      },
      {
        en: "We need historical weather data from the past thirty years to train the model.",
        tr: "Modeli eğitmek için son otuz yılın geçmiş hava verilerine ihtiyacımız var.",
        highlight: "historical weather data",
        contextTr: "Veri",
      },
      {
        en: "The director hired two historians to check the film's historical accuracy.",
        tr: "Yönetmen filmin tarihsel doğruluğunu denetlemek için iki tarihçi tuttu.",
        highlight: "historical accuracy",
        contextTr: "Sinema",
      },
      {
        en: "Place the poet's letters in their proper historical context.",
        tr: "Şairin mektuplarını doğru tarihsel bağlamına yerleştirin.",
        highlight: "historical context",
        contextTr: "Edebiyat",
      },
      {
        en: "She runs a podcast exploring everyday historical mysteries.",
        tr: "Gündelik tarihsel gizemleri inceleyen bir podcast hazırlıyor.",
        highlight: "historical mysteries",
        contextTr: "Kültür",
      },
    ],
  },

  "mp-c1-06": {
    side0: [
      {
        en: "Are you implying that our audit missed a major expense?",
        tr: "Denetimimizin büyük bir gideri gözden kaçırdığını mı ima ediyorsun?",
        highlight: "implying",
        contextTr: "İş",
      },
      {
        en: "The wording of the contract implies that renewals are automatic.",
        tr: "Sözleşmenin dili yenilemelerin otomatik olduğunu ima ediyor.",
        highlight: "implies",
        contextTr: "Hukuk",
      },
      {
        en: "I didn't mean to imply that your research was incomplete.",
        tr: "Araştırmanın eksik olduğunu ima etmek istemedim.",
        highlight: "imply",
        contextTr: "Akademik",
      },
      {
        en: "Early test metrics imply a strong link between sleep and recall.",
        tr: "İlk test ölçümleri uyku ile hatırlama arasında güçlü bir bağ olduğunu ima ediyor.",
        highlight: "imply",
        contextTr: "Bilim",
      },
      {
        en: "Her polite hesitation implied that she wasn't convinced yet.",
        tr: "Nazik tereddüdü henüz ikna olmadığını ima ediyordu.",
        highlight: "implied",
        contextTr: "İletişim",
      },
    ],
    side1: [
      {
        en: "Readers can easily infer the narrator's regret from the final paragraph.",
        tr: "Okurlar son paragraftan anlatıcının pişmanlığını kolayca çıkarabilir.",
        highlight: "infer",
        contextTr: "Edebiyat",
      },
      {
        en: "What did you infer from the vendor's sudden price drop?",
        tr: "Tedarikçinin ani fiyat düşüşünden ne sonuç çıkardın?",
        highlight: "infer",
        contextTr: "İş",
      },
      {
        en: "Scientists inferred the ancient climate from trapped air bubbles in ice cores.",
        tr: "Bilim insanları antik iklimi buz çekirdeklerindeki hava kabarcıklarından çıkarsadı.",
        highlight: "inferred",
        contextTr: "Bilim",
      },
      {
        en: "Don't infer criticism where only constructive curiosity was intended.",
        tr: "Yalnızca yapıcı merak amaçlanan yerden eleştiri anlamı çıkarma.",
        highlight: "infer",
        contextTr: "İletişim",
      },
      {
        en: "From the damp umbrellas by the door, we inferred it was pouring outside.",
        tr: "Kapının yanındaki ıslak şemsiyelerden dışarıda sağanak olduğunu çıkardık.",
        highlight: "inferred",
        contextTr: "Günlük",
      },
    ],
  },

  // ================= C2 =================
  "mp-c2-01": {
    side0: [
      {
        en: "The runway was icy; therefore, all morning departures were postponed.",
        tr: "Pist buzlanmıştı; bu nedenle tüm sabah kalkışları ertelendi.",
        highlight: "therefore",
        contextTr: "Seyahat",
      },
      {
        en: "Sample size was small; we must therefore interpret the results cautiously.",
        tr: "Örneklem küçüktü; dolayısıyla sonuçları temkinli yorumlamalıyız.",
        highlight: "therefore",
        contextTr: "Akademik",
      },
      {
        en: "The supplier missed two deadlines and therefore lost the renewal.",
        tr: "Tedarikçi iki teslim tarihini kaçırdı ve bu yüzden yenilemeyi kaybetti.",
        highlight: "therefore",
        contextTr: "İş",
      },
      {
        en: "She holds dual citizenship and therefore needs no visa to work there.",
        tr: "Çifte vatandaşlığı var, bu nedenle orada çalışmak için vizeye ihtiyacı yok.",
        highlight: "therefore",
        contextTr: "Hukuk",
      },
      {
        en: "Lighting affects mood; therefore, workspace windows deserve careful planning.",
        tr: "Işık ruh hâlini etkiler; bu yüzden çalışma alanı pencereleri özenle planlanmalıdır.",
        highlight: "therefore",
        contextTr: "Mimari",
      },
    ],
    side1: [
      {
        en: "They switched to refillable glass bottles, thereby eliminating tons of plastic waste.",
        tr: "Yeniden doldurulabilir cam şişelere geçtiler, böylece tonlarca plastik atığı ortadan kaldırdılar.",
        highlight: "thereby eliminating",
        contextTr: "Çevre",
      },
      {
        en: "The app caches audio locally, thereby allowing uninterrupted offline study.",
        tr: "Uygulama sesleri cihazda önbelleğe alır, böylece kesintisiz çevrimdışı çalışmayı mümkün kılar.",
        highlight: "thereby allowing",
        contextTr: "Teknoloji",
      },
      {
        en: "He automated invoice checks, thereby freeing six hours every Friday.",
        tr: "Fatura kontrollerini otomatikleştirdi, böylece her cuma altı saat kazandırdı.",
        highlight: "thereby freeing",
        contextTr: "İş",
      },
      {
        en: "The treaty removed border tariffs, thereby boosting regional rail freight.",
        tr: "Antlaşma sınır vergilerini kaldırdı, böylece bölgesel demiryolu taşımacılığını canlandırdı.",
        highlight: "thereby boosting",
        contextTr: "Ekonomi",
      },
      {
        en: "She cited primary archives, thereby strengthening the paper's central thesis.",
        tr: "Birincil arşivlere atıf yaptı, böylece makalenin ana tezini güçlendirdi.",
        highlight: "thereby strengthening",
        contextTr: "Akademik",
      },
    ],
  },

  "mp-c2-02": {
    side0: [
      {
        en: "The proposal passed easily, although three committee members abstained.",
        tr: "Üç komite üyesi çekimser kalsa da öneri kolayca geçti.",
        highlight: "although",
        contextTr: "Yönetim",
      },
      {
        en: "Although the ferry takes longer than the tunnel, the view is unmatched.",
        tr: "Vapur tünelden daha uzun sürse de manzarası eşsizdir.",
        highlight: "Although",
        contextTr: "Şehir",
      },
      {
        en: "He finished the essay before dawn, although he was running on tea alone.",
        tr: "Sadece çayla ayakta durmasına rağmen makaleyi şafaktan önce bitirdi.",
        highlight: "although",
        contextTr: "Akademik",
      },
      {
        en: "Although we double-checked the wiring, one speaker still hummed.",
        tr: "Kabloları iki kez kontrol etmemize rağmen bir hoparlör yine de uğulduyordu.",
        highlight: "Although",
        contextTr: "Teknik",
      },
      {
        en: "She kept her calm, although the client changed the brief three times.",
        tr: "Müşteri talebi üç kez değiştirmesine rağmen sakinliğini korudu.",
        highlight: "although",
        contextTr: "İş",
      },
    ],
    side1: [
      {
        en: "He accepted the compromise, albeit reluctantly.",
        tr: "Uzlaşmayı kabul etti — gerçi biraz gönülsüzce.",
        highlight: "albeit reluctantly",
        contextTr: "İş",
      },
      {
        en: "The restoration stayed faithful to the original facade, albeit with modern insulation.",
        tr: "Restorasyon özgün cepheye sadık kaldı — gerçi modern yalıtımla.",
        highlight: "albeit with modern insulation",
        contextTr: "Mimari",
      },
      {
        en: "Growth resumed in the third quarter, albeit at a slower pace.",
        tr: "Üçüncü çeyrekte büyüme yeniden başladı — gerçi daha yavaş bir tempoda.",
        highlight: "albeit at a slower pace",
        contextTr: "Ekonomi",
      },
      {
        en: "The film is genuinely moving, albeit a touch overlong in its middle act.",
        tr: "Film gerçekten dokunaklı — gerçi orta bölümünde biraz fazla uzun.",
        highlight: "albeit a touch overlong",
        contextTr: "Sinema",
      },
      {
        en: "She completed the marathon, albeit with a taped ankle.",
        tr: "Maratonu tamamladı — gerçi bantlanmış bir ayak bileğiyle.",
        highlight: "albeit with a taped ankle",
        contextTr: "Spor",
      },
    ],
  },

  "mp-c2-03": {
    side0: [
      {
        en: "Tourism plays a vital role in the town's economic stability.",
        tr: "Turizm kasabanın ekonomik istikrarında hayati bir rol oynar.",
        highlight: "economic stability",
        contextTr: "Ekonomi",
      },
      {
        en: "Economists debated the long-term economic impact of remote work.",
        tr: "Ekonomistler uzaktan çalışmanın uzun vadeli ekonomik etkisini tartıştı.",
        highlight: "economic impact",
        contextTr: "Haber",
      },
      {
        en: "The ministry published its quarterly economic outlook this morning.",
        tr: "Bakanlık çeyreklik ekonomik görünüm raporunu bu sabah yayımladı.",
        highlight: "economic outlook",
        contextTr: "Finans",
      },
      {
        en: "Rapid urbanization created both economic opportunity and housing strain.",
        tr: "Hızlı kentleşme hem ekonomik fırsat hem de konut baskısı yarattı.",
        highlight: "economic opportunity",
        contextTr: "Akademik",
      },
      {
        en: "Small ports often depend on strong regional economic ties.",
        tr: "Küçük limanlar genellikle güçlü bölgesel ekonomik bağlara dayanır.",
        highlight: "economic ties",
        contextTr: "Ticaret",
      },
    ],
    side1: [
      {
        en: "Buying dry lentils in bulk is far more economical for a big household.",
        tr: "Büyük bir hane için kuru mercimeği toplu almak çok daha tasarrufludur.",
        highlight: "economical",
        contextTr: "Ev",
      },
      {
        en: "Her prose is impressively economical — not a single wasted adjective.",
        tr: "Düzyazısı etkileyici biçimde tutumlu/özlü — tek bir gereksiz sıfat yok.",
        highlight: "economical",
        contextTr: "Edebiyat",
      },
      {
        en: "LED bulbs are the most economical choice for hallways that stay lit all night.",
        tr: "Gece boyu yanan koridorlar için LED ampuller en ekonomik/tasarruflu seçimdir.",
        highlight: "economical",
        contextTr: "Enerji",
      },
      {
        en: "Compact diesel cars used to be praised as economical highway cruisers.",
        tr: "Kompakt dizel araçlar eskiden tasarruflu uzun yol otomobilleri olarak övülürdü.",
        highlight: "economical",
        contextTr: "Otomotiv",
      },
      {
        en: "An economical use of color keeps complex dashboards effortlessly readable.",
        tr: "Rengin ölçülü/tutumlu kullanımı karmaşık panoları zahmetsizce okunur kılar.",
        highlight: "economical use",
        contextTr: "Tasarım",
      },
    ],
  },

  "mp-c2-04": {
    side0: [
      {
        en: "Save a copy offline in case the conference hall Wi-Fi drops.",
        tr: "Konferans salonunun Wi-Fi ağı koparsa diye çevrimdışı bir kopya kaydet.",
        highlight: "in case",
        contextTr: "İş",
      },
      {
        en: "I wrote down her landline number in case her phone battery dies.",
        tr: "Telefonunun şarjı biterse diye sabit hat numarasını not aldım.",
        highlight: "in case",
        contextTr: "Günlük",
      },
      {
        en: "Keep an extra set of fuses in the glovebox just in case.",
        tr: "Ne olur ne olmaz diye torpidoda yedek sigorta seti bulundur.",
        highlight: "just in case",
        contextTr: "Trafik",
      },
      {
        en: "We ordered two extra trays of pastries in case more guests arrive.",
        tr: "Daha fazla misafir gelirse diye iki tepsi ekstra hamur işi söyledik.",
        highlight: "in case",
        contextTr: "Etkinlik",
      },
      {
        en: "Take a photo of your luggage tag in case the bag gets misrouted.",
        tr: "Çanta yanlış yönlendirilirse diye bagaj etiketinin fotoğrafını çek.",
        highlight: "in case",
        contextTr: "Seyahat",
      },
    ],
    side1: [
      {
        en: "He double-checked every footnote lest a single citation be misattributed.",
        tr: "Tek bir atıf bile yanlış aktarılmış olmasın diye her dipnotu iki kez kontrol etti.",
        highlight: "lest a single citation be",
        contextTr: "Akademik",
      },
      {
        en: "They kept the negotiations confidential lest rumors unsettle the market.",
        tr: "Söylentiler piyasayı sarsmasın diye görüşmeleri gizli tuttular.",
        highlight: "lest rumors unsettle",
        contextTr: "Finans",
      },
      {
        en: "She avoided mentioning the surprise party lest he guess the date.",
        tr: "Tarihi tahmin etmesin diye sürpriz partiden söz etmekten kaçındı.",
        highlight: "lest he guess",
        contextTr: "Edebiyat",
      },
      {
        en: "The curator dimmed the gallery lamps lest the pigments fade over time.",
        tr: "Küratör, pigmentler zamanla solmasın diye galeri lambalarını kıstı.",
        highlight: "lest the pigments fade",
        contextTr: "Sanat",
      },
      {
        en: "Record every design assumption clearly lest future teams repeat old mistakes.",
        tr: "Gelecek ekipler eski hataları tekrarlamasın diye her tasarım varsayımını açıkça kaydet.",
        highlight: "lest future teams repeat",
        contextTr: "Mühendislik",
      },
    ],
  },

  "mp-c2-05": {
    side0: [
      {
        en: "Continual software pop-ups made it impossible to focus on writing.",
        tr: "Sık sık tekrarlanan yazılım bildirimleri yazıya odaklanmayı imkânsız kıldı.",
        highlight: "Continual",
        contextTr: "Teknoloji",
      },
      {
        en: "Residents complained about continual late-night deliveries on the narrow street.",
        tr: "Mahalle sakinleri dar sokakta sık sık tekrarlanan gece teslimatlarından yakındı.",
        highlight: "continual",
        contextTr: "Şehir",
      },
      {
        en: "His continual reminders actually helped us finish ahead of schedule.",
        tr: "Sık sık yaptığı hatırlatmalar aslında planlanandan önce bitirmemize yardım etti.",
        highlight: "continual",
        contextTr: "İş",
      },
      {
        en: "The region suffers from continual power flickers during summer heatwaves.",
        tr: "Bölge yaz sıcak dalgalarında sık sık yinelenen elektrik dalgalanmaları yaşıyor.",
        highlight: "continual",
        contextTr: "Altyapı",
      },
      {
        en: "Continual practice in short daily bursts beats rare marathon sessions.",
        tr: "Kısa günlük aralıklarla düzenli tekrar, seyrek maraton çalışmalardan üstündür.",
        highlight: "Continual practice",
        contextTr: "Eğitim",
      },
    ],
    side1: [
      {
        en: "A continuous line of cypress trees borders the old estate.",
        tr: "Eski mülkün sınırını kesintisiz bir selvi ağacı sırası çevreler.",
        highlight: "continuous line",
        contextTr: "Mimari",
      },
      {
        en: "The monitor tracks heart rate in a continuous real-time stream.",
        tr: "Monitör kalp atış hızını kesintisiz gerçek zamanlı bir akışta izler.",
        highlight: "continuous",
        contextTr: "Sağlık",
      },
      {
        en: "Forty-eight hours of continuous rainfall filled the reservoir to capacity.",
        tr: "Kırk sekiz saatlik aralıksız yağış barajı tam kapasite doldurdu.",
        highlight: "continuous rainfall",
        contextTr: "Hava",
      },
      {
        en: "The tunnel provides a continuous underground link between both terminals.",
        tr: "Tünel iki terminal arasında kesintisiz bir yeraltı bağlantısı sağlar.",
        highlight: "continuous",
        contextTr: "Ulaşım",
      },
      {
        en: "Keep stirring in a continuous motion until the custard thickens.",
        tr: "Krema koyulaşana kadar hiç durmadan kesintisiz hareketle karıştırmaya devam et.",
        highlight: "continuous motion",
        contextTr: "Mutfak",
      },
    ],
  },

  "mp-c2-06": {
    side0: [
      {
        en: "A judge must remain strictly disinterested when hearing a commercial case.",
        tr: "Bir yargıç ticari bir davaya bakarken kesinlikle tarafsız/çıkar gözetmez kalmalıdır.",
        highlight: "disinterested",
        contextTr: "Hukuk",
      },
      {
        en: "We asked a disinterested external reviewer to score all vendor bids.",
        tr: "Tüm tedarikçi tekliflerini puanlaması için tarafsız bir dış değerlendirici çağırdık.",
        highlight: "disinterested",
        contextTr: "İş",
      },
      {
        en: "Her disinterested advice carried weight precisely because she had nothing to gain.",
        tr: "Hiçbir çıkarı olmadığı için tarafsız tavsiyesi tam da bu yüzden ağırlık taşıyordu.",
        highlight: "disinterested advice",
        contextTr: "Etik",
      },
      {
        en: "Peer review works best when editors select disinterested scholars.",
        tr: "Hakem değerlendirmesi, editörler tarafsız akademisyenler seçtiğinde en iyi sonucu verir.",
        highlight: "disinterested scholars",
        contextTr: "Akademik",
      },
      {
        en: "He offered a refreshingly disinterested analysis of the merger's risks.",
        tr: "Birleşmenin risklerine dair ferahlatıcı derecede tarafsız bir analiz sundu.",
        highlight: "disinterested analysis",
        contextTr: "Finans",
      },
    ],
    side1: [
      {
        en: "My cat is completely uninterested in expensive toys — she only wants cardboard boxes.",
        tr: "Kedim pahalı oyuncaklara tamamen ilgisiz — sadece karton kutu istiyor.",
        highlight: "uninterested",
        contextTr: "Günlük",
      },
      {
        en: "He seemed uninterested in office gossip and focused solely on engineering.",
        tr: "Ofis dedikodularına ilgisiz görünüyor ve yalnızca mühendisliğe odaklanıyordu.",
        highlight: "uninterested",
        contextTr: "İş",
      },
      {
        en: "Teenagers often look uninterested until a lesson connects to real life.",
        tr: "Ders gerçek hayatla bağ kurana kadar gençler çoğu zaman ilgisiz görünür.",
        highlight: "uninterested",
        contextTr: "Eğitim",
      },
      {
        en: "She was polite yet clearly uninterested in extending the subscription.",
        tr: "Kibardı ama aboneliği uzatmaya açıkça ilgisizdi.",
        highlight: "uninterested",
        contextTr: "Hizmet",
      },
      {
        en: "I'm uninterested in shortcuts; I want a method that truly sticks.",
        tr: "Kestirme yollarla ilgilenmiyorum; gerçekten kalıcı bir yöntem istiyorum.",
        highlight: "uninterested",
        contextTr: "Öğrenme",
      },
    ],
  },
};
