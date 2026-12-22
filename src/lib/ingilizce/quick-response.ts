import { evaluateSpokenSentence } from "./pronunciation-evaluator";

export type QuickResponseCategoryId =
  | "coffee-food"
  | "shopping"
  | "travel-ride"
  | "social"
  | "work-phone";

export type QuickResponseRegister = "casual" | "polite" | "short";

export interface QuickResponseCategoryMeta {
  id: QuickResponseCategoryId;
  labelTr: string;
  shortLabelTr: string;
}

export interface QuickResponseOption {
  en: string;
  tr: string;
  noteTr: string;
}

export interface QuickResponseCard {
  id: string;
  category: QuickResponseCategoryId;
  level: "A1" | "A2" | "B1" | "B2";
  situationTr: string;
  partnerRoleTr: string;
  partnerEn: string;
  partnerTr: string;
  breathGroups: readonly string[];
  recommendedSeconds: 3 | 4 | 5;
  responses: {
    casual: QuickResponseOption;
    polite: QuickResponseOption;
    short: QuickResponseOption;
  };
  /** 3 ana ton dışında ABD'de tamamen doğal kabul edilen kısa alternatifler */
  acceptedPatterns?: readonly string[];
  /** Türkçeden çeviri tuzağını yakalamak için ek kalıplar */
  trapPatterns?: readonly string[];
  turklishTrap: {
    wrongEn: string;
    whyTr: string;
  };
}

export const QUICK_RESPONSE_CATEGORIES: readonly QuickResponseCategoryMeta[] = [
  { id: "coffee-food", labelTr: "Kafe & Restoran", shortLabelTr: "Kafe & Yemek" },
  { id: "shopping", labelTr: "Market & Kasa", shortLabelTr: "Market & Kasa" },
  { id: "travel-ride", labelTr: "Uber, Uçuş & Otel", shortLabelTr: "Seyahat" },
  { id: "social", labelTr: "Sokak & Sohbet", shortLabelTr: "Sosyal" },
  { id: "work-phone", labelTr: "İş & Toplantı", shortLabelTr: "İş & Telefon" },
] as const;

export const QUICK_RESPONSE_CARDS: readonly QuickResponseCard[] = [
  // =========================================================================
  // 1. Coffee & Food (8)
  // =========================================================================
  {
    id: "qr-cf-01",
    category: "coffee-food",
    level: "A1",
    situationTr: "Starbucks'ta filtre kahve aldın, barista süt/krema için bardakta boşluk bırakıp bırakmayacağını soruyor.",
    partnerRoleTr: "Barista",
    partnerEn: "Do you want room for cream?",
    partnerTr: "Krema için bardakta boşluk bırakayım mı?",
    breathGroups: ["Do you want room for cream?"],
    recommendedSeconds: 3,
    responses: {
      casual: {
        en: "Yeah, just a little bit of room, thanks!",
        tr: "Evet, çok az boşluk olsun, sağ ol!",
        noteTr: "ABD kafelerinde en doğal, rahat cevap.",
      },
      polite: {
        en: "Yes, please leave a little room on top.",
        tr: "Evet, lütfen üstte biraz boşluk bırakın.",
        noteTr: "Kibar ve net.",
      },
      short: {
        en: "No thanks, I drink it black.",
        tr: "Yok sağ ol, sade içiyorum.",
        noteTr: "Süt/krema koymayacaksan en net kalıp ('black').",
      },
    },
    acceptedPatterns: [
      "no I'm good thanks",
      "no thank you",
      "yes a little room",
      "just a little room",
      "black is fine",
      "no room needed",
    ],
    trapPatterns: ["empty space", "space in the cup"],
    turklishTrap: {
      wrongEn: "Yes, give me empty space in the cup.",
      whyTr: "İngilizcede 'empty space' değil doğrudan 'room' ('a little room') denir.",
    },
  },
  {
    id: "qr-cf-02",
    category: "coffee-food",
    level: "A1",
    situationTr: "Pizzacıda veya kahvecide siparişini verdin; tezgâhtar burada mı yiyeceğini soruyor.",
    partnerRoleTr: "Tezgâhtar",
    partnerEn: "Is that for here or to go?",
    partnerTr: "Burada mı yiyeceksiniz, paket mi olsun?",
    breathGroups: ["Is that for here or to go?"],
    recommendedSeconds: 3,
    responses: {
      casual: {
        en: "To go, please! Thanks.",
        tr: "Paket olsun lütfen! Sağ ol.",
        noteTr: "En hızlı kasada verilen gerçek cevap.",
      },
      polite: {
        en: "I'll take it to go, if you don't mind.",
        tr: "Zahmet olmazsa paket olarak alayım.",
        noteTr: "Yumuşak ve nazik ton.",
      },
      short: {
        en: "For here, thanks.",
        tr: "Burada yiyeceğim, teşekkürler.",
        noteTr: "İki kelimeyle tam ABD standardı.",
      },
    },
    acceptedPatterns: ["to go", "for here", "to go thanks", "for here please", "takeout"],
    trapPatterns: ["package please", "make it package", "pack it"],
    turklishTrap: {
      wrongEn: "Package, please.",
      whyTr: "ABD'de paket servis için asla 'package' denmez; tek doğal kalıp 'to go'dur.",
    },
  },
  {
    id: "qr-cf-03",
    category: "coffee-food",
    level: "A1",
    situationTr: "Drive-thru hoparlöründe siparişini bitirdin, çalışan başka bir şey ekleyip eklemeyeceğini soruyor.",
    partnerRoleTr: "Drive-Thru",
    partnerEn: "Anything else I can get started for you today?",
    partnerTr: "Bugün başka bir şey ekleyeyim mi?",
    breathGroups: ["Anything else I can get started for you today?"],
    recommendedSeconds: 3,
    responses: {
      casual: {
        en: "Nope, that'll do it! Thanks.",
        tr: "Yok, bu kadar yeter! Sağ ol.",
        noteTr: "Yerli Amerikalıların drive-thru klasiği.",
      },
      polite: {
        en: "That's everything for today, thank you.",
        tr: "Bugünlük hepsi bu kadar, teşekkür ederim.",
        noteTr: "Temiz, kibar kapanış.",
      },
      short: {
        en: "No, I'm all set.",
        tr: "Hayır, her şey tamam.",
        noteTr: "'I'm all set' Amerika'da kasa kapatmanın altın kalıbıdır.",
      },
    },
    acceptedPatterns: [
      "that's all thanks",
      "that's it thanks",
      "no thanks I'm good",
      "I'm all set",
      "nope that's everything",
    ],
    trapPatterns: ["this is enough for me", "enough for me"],
    turklishTrap: {
      wrongEn: "No, this is enough for me.",
      whyTr: "'enough' biraz sert veya garip tınlar; 'That's all' veya 'That'll do it' çok daha doğal.",
    },
  },
  {
    id: "qr-cf-04",
    category: "coffee-food",
    level: "A2",
    situationTr: "Amerikan diner'ında yemek yerken garson gelip yemeğin nasıl olduğunu ve içecek tazeleme isteyip istemediğini soruyor.",
    partnerRoleTr: "Garson",
    partnerEn: "How's everything tasting over here? Need a refill?",
    partnerTr: "Her şey nasıl gidiyor burada? Bardağı tazeleyeyim mi?",
    breathGroups: ["How's everything tasting over here?", "Need a refill?"],
    recommendedSeconds: 4,
    responses: {
      casual: {
        en: "Everything's awesome! I'm good on water, thanks.",
        tr: "Her şey harika! Suyum yeterli, sağ ol.",
        noteTr: "Garson kontrolüne en samimi tepki.",
      },
      polite: {
        en: "It's delicious, thank you. Could I actually get a refill on iced tea?",
        tr: "Çok lezzetli, teşekkürler. Soğuk çayımı tazeleyebilir misiniz acaba?",
        noteTr: "Tazeleme isterken çok kibar.",
      },
      short: {
        en: "Great, thanks! I'm all good.",
        tr: "Harika, teşekkürler! İyiyim.",
        noteTr: "Ağzın doluyken bile hızla verebileceğin kısa tepki.",
      },
    },
    acceptedPatterns: [
      "everything is great thanks",
      "it's really good I'm fine",
      "yes could I get a refill",
      "no I'm good thanks",
      "delicious thanks",
    ],
    trapPatterns: ["add again", "fill again"],
    turklishTrap: {
      wrongEn: "Everything is tasty, no need to add again.",
      whyTr: "'add again' yerine içecek yenilemede her zaman 'refill' veya 'I'm good' kullanılır.",
    },
  },
  {
    id: "qr-cf-05",
    category: "coffee-food",
    level: "A2",
    situationTr: "Kahvecide ödemeyi okuttun; kasiyer fiş isteyip istemediğini soruyor.",
    partnerRoleTr: "Kasiyer",
    partnerEn: "Do you want your receipt in the bag or with you?",
    partnerTr: "Fişinizi poşete mi koyayım, elinize mi vereyim?",
    breathGroups: ["Do you want your receipt in the bag", "or with you?"],
    recommendedSeconds: 3,
    responses: {
      casual: {
        en: "You can just toss it, I don't need one!",
        tr: "Atabilirsin, fişe ihtiyacım yok!",
        noteTr: "Fiş istemiyorsan en yaygın günlük cevap.",
      },
      polite: {
        en: "In the bag is great, thank you.",
        tr: "Poşetin içinde harika olur, teşekkürler.",
        noteTr: "Fişi saklayacaksan net ve kibar.",
      },
      short: {
        en: "No receipt needed, thanks!",
        tr: "Fişe gerek yok, sağ ol!",
        noteTr: "Kısa ve net.",
      },
    },
    acceptedPatterns: [
      "in the bag please",
      "with me please",
      "I'm good without one",
      "no thanks I don't need it",
      "just throw it away",
    ],
    trapPatterns: ["bill paper", "check paper"],
    turklishTrap: {
      wrongEn: "I do not want the bill paper.",
      whyTr: "Ödeme sonrası alınan kâğıt fiş 'bill paper' değil 'receipt'tir (/rɪˈsiːt/, p okunmaz).",
    },
  },
  {
    id: "qr-cf-06",
    category: "coffee-food",
    level: "A1",
    situationTr: "McDonald's veya Chick-fil-A drive-thru penceresinde çalışan tavuk nuggets için hangi sosu istediğini soruyor.",
    partnerRoleTr: "Drive-Thru",
    partnerEn: "What kind of dipping sauce did you want with those nuggets?",
    partnerTr: "O nugget'ların yanına hangi sosu istemiştiniz?",
    breathGroups: ["What kind of dipping sauce", "did you want with those nuggets?"],
    recommendedSeconds: 3,
    responses: {
      casual: {
        en: "Can I get two ranch and one barbecue, please?",
        tr: "İki ranch ve bir barbekü alabilir miyim lütfen?",
        noteTr: "ABD drive-thru'da adet + sos adı söylemek en hızlı yoldur.",
      },
      polite: {
        en: "Could I please have honey mustard and barbecue?",
        tr: "Ballı hardal ve barbekü alabilir miyim lütfen?",
        noteTr: "Kibar ve net.",
      },
      short: {
        en: "Just ranch is fine, thanks!",
        tr: "Sadece ranch yeterli, sağ ol!",
        noteTr: "Hızlı ve doğrudan.",
      },
    },
    acceptedPatterns: [
      "ranch please",
      "barbecue please",
      "honey mustard please",
      "ketchup is fine",
      "no sauce thanks",
    ],
    trapPatterns: ["give me sauce of ranch", "I want with ranch"],
    turklishTrap: {
      wrongEn: "Give me sauce of ranch.",
      whyTr: "İngilizcede 'sauce of ranch' denmez; doğrudan 'ranch', 'barbecue' veya 'Can I get ranch?' yeterlidir.",
    },
  },
  {
    id: "qr-cf-07",
    category: "coffee-food",
    level: "A2",
    situationTr: "Restoranda yemeğinizi bitirdiniz; garson tatlının ya da hesabın zamanı gelip gelmediğini soruyor.",
    partnerRoleTr: "Garson",
    partnerEn: "Did you save room for dessert, or are we ready for the check?",
    partnerTr: "Tatlıya yer bıraktınız mı, yoksa hesaba hazır mıyız?",
    breathGroups: ["Did you save room for dessert,", "or are we ready for the check?"],
    recommendedSeconds: 4,
    responses: {
      casual: {
        en: "Way too full for dessert! We're ready for the check whenever you get a chance.",
        tr: "Tatlı için fazlasıyla doyduk! Müsait olduğunuzda hesabı alabiliriz.",
        noteTr: "'whenever you get a chance' ABD'de acele ettirmeden hesap istemenin altın kalıbıdır.",
      },
      polite: {
        en: "No dessert for us, thank you. Could we grab the check, please?",
        tr: "Biz tatlı almayalım, teşekkürler. Hesabı alabilir miyiz lütfen?",
        noteTr: "Nazik ve net.",
      },
      short: {
        en: "Just the check, please!",
        tr: "Sadece hesap lütfen!",
        noteTr: "Kısa ve net.",
      },
    },
    acceptedPatterns: [
      "we're ready for the check",
      "check please",
      "no dessert thanks just the check",
      "could we get the check",
      "we're full just the check",
    ],
    trapPatterns: ["bring the account", "give me the account"],
    turklishTrap: {
      wrongEn: "No dessert, bring the account please.",
      whyTr: "Restoran hesabı asla 'account' değildir; ABD'de her zaman 'check' denir.",
    },
  },
  {
    id: "qr-cf-08",
    category: "coffee-food",
    level: "B1",
    situationTr: "Bir burgerci veya Meksika restoranında gıda alerjin veya istemediğin bir malzeme olup olmadığını soruyorlar.",
    partnerRoleTr: "Garson",
    partnerEn: "Any allergies or anything you want left off the sandwich?",
    partnerTr: "Herhangi bir alerjiniz veya sandviçten çıkarılmasını istediğiniz bir şey var mı?",
    breathGroups: ["Any allergies", "or anything you want left off the sandwich?"],
    recommendedSeconds: 4,
    responses: {
      casual: {
        en: "No allergies, just hold the onions if you don't mind!",
        tr: "Alerjim yok, zahmet olmazsa sadece soğan koymayın!",
        noteTr: "'hold the onions / hold the mayo' ABD'de bir malzemeyi çıkarttırmanın en doğal kalıbıdır.",
      },
      polite: {
        en: "No allergies, thank you. Could I actually get the dressing on the side?",
        tr: "Alerjim yok teşekkürler. Sosu kenarda ayrı alabilir miyim acaba?",
        noteTr: "'on the side' sosu ayrı istemenin standart yoludur.",
      },
      short: {
        en: "Nope, as it comes is great!",
        tr: "Yok, geldiği gibi harika!",
        noteTr: "Değişiklik istemiyorsan en kısa yerli cevap.",
      },
    },
    acceptedPatterns: [
      "no allergies thanks",
      "hold the onions please",
      "no onions please",
      "everything on it is fine",
      "dressing on the side please",
    ],
    trapPatterns: ["do not put inside onion", "without putting"],
    turklishTrap: {
      wrongEn: "Do not put inside onion.",
      whyTr: "'put inside' çeviri kokar; 'no onions' veya 'hold the onions' tam Amerikan restoran dilidir.",
    },
  },
  {
    id: "qr-cf-09",
    category: "coffee-food",
    level: "B1",
    situationTr: "Arkadaşlarınla restoranda yemek bitti; garson hesabı tek mi yoksa ayrı ayrı mı istediğinizi soruyor.",
    partnerRoleTr: "Garson",
    partnerEn: "Are we doing one check tonight, or splitting it up?",
    partnerTr: "Bu akşam tek hesap mı yapıyoruz, yoksa bölelim mi?",
    breathGroups: ["Are we doing one check tonight,", "or splitting it up?"],
    recommendedSeconds: 4,
    responses: {
      casual: {
        en: "Could we split it right down the middle on two cards?",
        tr: "İki karta tam ortadan bölebilir miyiz?",
        noteTr: "'split it right down the middle' eşit bölüşmenin en doğal ABD kalıbıdır.",
      },
      polite: {
        en: "Separate checks would be great, please — thank you!",
        tr: "Ayrı hesaplar harika olur lütfen, teşekkürler!",
        noteTr: "ABD restoranlarında herkes kendi yediğini öderken en temiz ifade.",
      },
      short: {
        en: "Separate checks, please!",
        tr: "Ayrı hesaplar, lütfen!",
        noteTr: "Üç kelimelik net refleks.",
      },
    },
    acceptedPatterns: [
      "separate checks please",
      "let's split it evenly",
      "can we split the check",
      "all on one check",
      "together is fine",
    ],
    trapPatterns: ["make it separate papers", "divide the paper"],
    turklishTrap: {
      wrongEn: "Make it separate papers, please.",
      whyTr: "Hesap için 'paper' denmez; ABD'de restoran hesabı 'check'tir ve 'Separate checks, please' ya da 'Can we split it evenly?' denir.",
    },
  },
  {
    id: "qr-cf-10",
    category: "coffee-food",
    level: "A2",
    situationTr: "Kafede sıcak latte sipariş etmiştin ama barista buzlu yapmış ve fark edip sana soruyor.",
    partnerRoleTr: "Barista",
    partnerEn: "Hey, did I accidentally make that iced instead of hot?",
    partnerTr: "Selam, bunu yanlışlıkla sıcak yerine buzlu mu yapmışım?",
    breathGroups: ["Hey, did I accidentally make that iced", "instead of hot?"],
    recommendedSeconds: 4,
    responses: {
      casual: {
        en: "No worries at all! Could we swap it for a hot one?",
        tr: "Hiç sorun değil! Sıcak olanıyla değiştirebilir miyiz?",
        noteTr: "Suçlamadan gülümseyerek düzeltme istemenin en doğal Amerikan yolu.",
      },
      polite: {
        en: "Yes, I ordered it hot, actually — would you mind remaking it when you get a second?",
        tr: "Evet, aslında sıcak söylemiştim — müsait olunca yenileyebilir misiniz?",
        noteTr: "Çok nazik ve rahat.",
      },
      short: {
        en: "All good! Yeah, hot please.",
        tr: "Sorun yok! Evet, sıcak olsun lütfen.",
        noteTr: "Kısa ve sıcak.",
      },
    },
    acceptedPatterns: [
      "no worries could we swap it",
      "yes I ordered hot please",
      "all good hot please",
      "actually iced is fine too",
    ],
    trapPatterns: ["yes you made wrong", "you did mistake"],
    turklishTrap: {
      wrongEn: "Yes, you made it wrong, change it.",
      whyTr: "'You made it wrong, change it' sert ve kaba duyulur; 'No worries, could we swap it for a hot one?' çok daha samimidir.",
    },
  },

  // =========================================================================
  // 2. Shopping & Checkout (10)
  // =========================================================================
  {
    id: "qr-sh-01",
    category: "shopping",
    level: "A1",
    situationTr: "Target veya Trader Joe's kasasına yaklaştın; kasiyer klasik açılış sorusunu soruyor.",
    partnerRoleTr: "Kasiyer",
    partnerEn: "Hey! Did you find everything okay today?",
    partnerTr: "Selam! Bugün aradığınız her şeyi rahatça buldunuz mu?",
    breathGroups: ["Hey!", "Did you find everything okay today?"],
    recommendedSeconds: 3,
    responses: {
      casual: {
        en: "Yep, found everything! How's your day going?",
        tr: "Evet, hepsini buldum! Günün nasıl geçiyor?",
        noteTr: "ABD'de kasiyerle kurulan o sıcak 5 saniyelik kasa sohbeti.",
      },
      polite: {
        en: "Yes, thank you, I found everything I needed.",
        tr: "Evet teşekkürler, ihtiyacım olan her şeyi buldum.",
        noteTr: "Klasik ve kibar.",
      },
      short: {
        en: "Sure did, thanks!",
        tr: "Kesinlikle buldum, sağ ol!",
        noteTr: "Çok doğal Amerikan kısaltması ('Sure did!').",
      },
    },
    acceptedPatterns: [
      "yes I did thanks",
      "yeah everything was great",
      "yep all good thanks",
      "yes found everything",
    ],
    trapPatterns: ["all things normal", "found all things normal"],
    turklishTrap: {
      wrongEn: "Yes, I found all things normal.",
      whyTr: "'all things normal' çeviri kokar; sadece 'Yep, found everything!' yeterlidir.",
    },
  },
  {
    id: "qr-sh-02",
    category: "shopping",
    level: "A1",
    situationTr: "Market kasasında ürünlerin taranıyor; kasiyer poşet isteyip istemediğini soruyor.",
    partnerRoleTr: "Kasiyer",
    partnerEn: "Do you need any bags today, or did you bring your own?",
    partnerTr: "Bugün poşet lazım mı, yoksa kendi çantanızı mı getirdiniz?",
    breathGroups: ["Do you need any bags today,", "or did you bring your own?"],
    recommendedSeconds: 3,
    responses: {
      casual: {
        en: "I actually brought my own tote right here!",
        tr: "Aslında kendi bez çantamı getirdim, buyur!",
        noteTr: "Kendi çantan varsa en doğal cümle.",
      },
      polite: {
        en: "Could I get one paper bag, please?",
        tr: "Bir tane kağıt poşet alabilir miyim lütfen?",
        noteTr: "Poşet istiyorsan kibar ve net.",
      },
      short: {
        en: "Just one bag, please.",
        tr: "Sadece bir poşet lütfen.",
        noteTr: "Hızlı ve doğrudan.",
      },
    },
    acceptedPatterns: [
      "I brought my own",
      "I have my own bag",
      "one bag please",
      "no bags needed thanks",
      "yes two bags please",
    ],
    trapPatterns: ["one nylon", "give me nylon", "nylon please"],
    turklishTrap: {
      wrongEn: "Give me one nylon, please.",
      whyTr: "Türkçedeki 'naylon' İngilizcede poşet değildir; 'a bag' / 'a paper bag' denir.",
    },
  },
  {
    id: "qr-sh-03",
    category: "shopping",
    level: "A2",
    situationTr: "CVS veya süpermarket kasasında sadakat puanı için telefon numaran soruluyor.",
    partnerRoleTr: "Kasiyer",
    partnerEn: "Are you entering a phone number for rewards today?",
    partnerTr: "Bugün puan kazanmak için telefon numarası girecek misiniz?",
    breathGroups: ["Are you entering a phone number", "for rewards today?"],
    recommendedSeconds: 3,
    responses: {
      casual: {
        en: "I'll just skip that today, thanks!",
        tr: "Onu bugün geçeyim, sağ ol!",
        noteTr: "Üyeliğin yoksa saniyede geçmenin en doğal yolu.",
      },
      polite: {
        en: "No thank you, I don't have an account here.",
        tr: "Hayır teşekkürler, burada hesabım yok.",
        noteTr: "Açık ve kibar.",
      },
      short: {
        en: "No thanks, I'll pass.",
        tr: "Yok sağ ol, geçeyim.",
        noteTr: "Kısa ve net.",
      },
    },
    acceptedPatterns: [
      "no thanks",
      "skip it please",
      "I'm good thanks",
      "I don't have one",
      "no thank you",
    ],
    trapPatterns: ["register my telephone", "do not want to register my telephone"],
    turklishTrap: {
      wrongEn: "No, I do not want to register my telephone.",
      whyTr: "Kasa kuyruğunda uzun açıklama gerekmez; 'I'll skip it' veya 'No thanks' tam yerli cevaptır.",
    },
  },
  {
    id: "qr-sh-04",
    category: "shopping",
    level: "A2",
    situationTr: "Arkadaşınla birlikte mağazada ödeme yapıyorsun; kasiyer ürünlerin tek fişte mi yoksa ayrı mı çekileceğini soruyor.",
    partnerRoleTr: "Kasiyer",
    partnerEn: "Is all of this together, or are we splitting it up?",
    partnerTr: "Bunların hepsi birlikte mi, yoksa ayırıyor muyuz?",
    breathGroups: ["Is all of this together,", "or are we splitting it up?"],
    recommendedSeconds: 4,
    responses: {
      casual: {
        en: "All together on one card, thanks!",
        tr: "Hepsi birlikte tek kartta olsun, sağ ol!",
        noteTr: "Tek ödeme için en hızlı tepki.",
      },
      polite: {
        en: "We're actually paying separately, right after the cereal box.",
        tr: "Aslında ayrı ödüyoruz, mısır gevreği kutusundan sonrası ayrı.",
        noteTr: "Bantta ayrımı tarif etmenin doğal yolu.",
      },
      short: {
        en: "Separate, please.",
        tr: "Ayrı olsun lütfen.",
        noteTr: "İki kelimeyle net.",
      },
    },
    acceptedPatterns: [
      "all together please",
      "together thanks",
      "separate please",
      "we're splitting it",
      "separately please",
    ],
    trapPatterns: ["different accounts", "make it different accounts"],
    turklishTrap: {
      wrongEn: "Make it different accounts, please.",
      whyTr: "Kasada 'different accounts' değil 'separate' veya 'splitting it up' kullanılır.",
    },
  },
  {
    id: "qr-sh-05",
    category: "shopping",
    level: "A2",
    situationTr: "Kıyafet mağazasında reyona bakarken satış danışmanı yardıma ihtiyacın olup olmadığını soruyor.",
    partnerRoleTr: "Mağaza Çalışanı",
    partnerEn: "Hey, let me know if you need a fitting room or another size!",
    partnerTr: "Selam, deneme kabini ya da başka beden lazım olursa haber verin!",
    breathGroups: ["Hey, let me know", "if you need a fitting room or another size!"],
    recommendedSeconds: 3,
    responses: {
      casual: {
        en: "Awesome, just browsing for now, thanks!",
        tr: "Harika, şimdilik sadece bakınıyorum, sağ ol!",
        noteTr: "ABD mağazalarında en çok kullanılan rahat ifade.",
      },
      polite: {
        en: "Thank you, I'm just looking around for a minute.",
        tr: "Teşekkürler, birkaç dakika etrafa bakınıyorum.",
        noteTr: "Nazik ve sakin.",
      },
      short: {
        en: "Will do, thanks!",
        tr: "Tamamdır, haber veririm, sağ ol!",
        noteTr: "İki kelimeyle doğal Amerikan tepkisi ('Will do').",
      },
    },
    acceptedPatterns: [
      "just looking thanks",
      "I'm just browsing",
      "thanks I'll let you know",
      "sounds good thanks",
    ],
    trapPatterns: ["only seeing", "I am only seeing"],
    turklishTrap: {
      wrongEn: "I am only seeing right now.",
      whyTr: "Mağazada gezinmek için 'seeing' değil 'just browsing' veya 'just looking' denir.",
    },
  },
  {
    id: "qr-sh-06",
    category: "shopping",
    level: "A2",
    situationTr: "Mağazada aldığın bir ürünü iade ediyorsun; görevli iadenin kartına mı yoksa mağaza kredisi olarak mı yapılacağını soruyor.",
    partnerRoleTr: "İade Bankosu",
    partnerEn: "Would you like that back on your original card, or on store credit?",
    partnerTr: "İadeyi orijinal kartınıza mı yapalım, yoksa mağaza kredisi mi olsun?",
    breathGroups: ["Would you like that back on your original card,", "or on store credit?"],
    recommendedSeconds: 4,
    responses: {
      casual: {
        en: "Back on my card, please! Appreciate it.",
        tr: "Kartıma iade olsun lütfen! Çok sağ ol.",
        noteTr: "En hızlı ve doğal banko tepkisi.",
      },
      polite: {
        en: "Could you put it back on the original card, please?",
        tr: "Orijinal karta geri yatırabilir misiniz lütfen?",
        noteTr: "Kibar ve net.",
      },
      short: {
        en: "Original card, thanks!",
        tr: "Orijinal kart, teşekkürler!",
        noteTr: "Üç kelimeyle net.",
      },
    },
    acceptedPatterns: [
      "back on my card",
      "original card please",
      "on my card please",
      "store credit is fine",
    ],
    trapPatterns: ["send my money back to bank", "return money to my bank card"],
    turklishTrap: {
      wrongEn: "Send my money back to my bank.",
      whyTr: "İade kasasında 'back on my card' veya 'original card' çok daha doğal ve kısadır.",
    },
  },
  {
    id: "qr-sh-07",
    category: "shopping",
    level: "B1",
    situationTr: "Self-checkout (otomatik kasa) cihazı uyarı verdi; görevli gelip ne olduğunu soruyor.",
    partnerRoleTr: "Kasa Görevlisi",
    partnerEn: "Hey there, looks like it froze up. What happened?",
    partnerTr: "Selam, ekran donmuş gibi görünüyor. Ne oldu?",
    breathGroups: ["Hey there, looks like it froze up.", "What happened?"],
    recommendedSeconds: 4,
    responses: {
      casual: {
        en: "I think I accidentally scanned these bananas twice!",
        tr: "Sanırım bu muzları yanlışlıkla iki kez okuttum!",
        noteTr: "Self-checkout'ta en sık yaşanan durum.",
      },
      polite: {
        en: "Thanks for coming over. Could you remove the duplicate item for me?",
        tr: "Geldiğiniz için teşekkürler. Çift okunan ürünü silebilir misiniz?",
        noteTr: "Net ve profesyonel.",
      },
      short: {
        en: "It scanned this twice by mistake.",
        tr: "Bunu yanlışlıkla iki kez okuttu.",
        noteTr: "Kısa ve anlaşılır.",
      },
    },
    acceptedPatterns: [
      "I scanned it twice",
      "it double scanned",
      "the barcode won't scan",
      "it didn't recognize the bag",
    ],
    trapPatterns: ["machine read two times", "device wrote two"],
    turklishTrap: {
      wrongEn: "The machine read two times.",
      whyTr: "Barkod okutma fiili 'read' değil 'scan'dir ('It scanned twice' / 'double-scanned').",
    },
  },
  {
    id: "qr-sh-08",
    category: "shopping",
    level: "A2",
    situationTr: "Süpermarkette kartla ödeme yaptın; ekranın altından nakit para çekmek (cash back) isteyip istemediğini soruyorlar.",
    partnerRoleTr: "Kasiyer",
    partnerEn: "The screen's gonna ask if you want any cash back today.",
    partnerTr: "Ekran bugün nakit çekim isteyip istemediğinizi soracak.",
    breathGroups: ["The screen's gonna ask", "if you want any cash back today."],
    recommendedSeconds: 3,
    responses: {
      casual: {
        en: "No cash back, I'm all set! Thanks.",
        tr: "Nakit çekim yok, her şey tamam! Sağ ol.",
        noteTr: "ABD'de market kasasından ek ücret ödemeden ATM gibi nakit çekilebildiğini unutma.",
      },
      polite: {
        en: "No thank you, just the groceries today.",
        tr: "Hayır teşekkürler, bugün sadece market alışverişi.",
        noteTr: "Kibar ve açık.",
      },
      short: {
        en: "None today, thanks!",
        tr: "Bugün yok, sağ ol!",
        noteTr: "Hızlı ve doğal.",
      },
    },
    acceptedPatterns: [
      "no cash back thanks",
      "no thanks",
      "none today",
      "I'm good thanks",
      "twenty bucks cash back please",
    ],
    trapPatterns: ["I do not want return cash", "no money back"],
    turklishTrap: {
      wrongEn: "No, I do not want money back.",
      whyTr: "'cash back' burada iade değil, banka kartından nakit çekme seçeneğidir; sadece 'No cash back, thanks' de.",
    },
  },
  {
    id: "qr-sh-09",
    category: "shopping",
    level: "B1",
    situationTr: "Kasada bir ürün raftaki indirim fiyatından daha yüksek okutuldu; kasiyer etikette ne yazdığını soruyor.",
    partnerRoleTr: "Kasiyer",
    partnerEn: "Looks like this rang up at twenty-four, did the sign say something different?",
    partnerTr: "Bu yirmi dört olarak okundu, raftaki tabelada farklı bir şey mi yazıyordu?",
    breathGroups: ["Looks like this rang up at twenty-four,", "did the sign say something different?"],
    recommendedSeconds: 4,
    responses: {
      casual: {
        en: "Yeah, the shelf tag said eighteen — I actually snapped a quick pic if that helps.",
        tr: "Evet, raf etiketi on sekiz yazıyordu — işine yararsa hızlıca fotoğrafını da çekmiştim.",
        noteTr: "'rang up at' (kasada şu fiyattan okunmak) ve 'shelf tag' ABD alışverişinin anahtar sözleridir.",
      },
      polite: {
        en: "Yes, the sign on the clearance rack listed it for eighteen dollars.",
        tr: "Evet, indirim rafındaki tabela on sekiz dolar olarak gösteriyordu.",
        noteTr: "Net, sakin ve kibar.",
      },
      short: {
        en: "Yeah, the tag said eighteen.",
        tr: "Evet, etikette on sekiz yazıyordu.",
        noteTr: "Kısa ve doğrudan.",
      },
    },
    acceptedPatterns: [
      "yeah the sign said eighteen",
      "the tag said eighteen",
      "it was marked eighteen on the shelf",
      "yes it was on sale for eighteen",
    ],
    trapPatterns: ["the label was writing eighteen", "paper was writing"],
    turklishTrap: {
      wrongEn: "Yes, the label was writing eighteen.",
      whyTr: "İngilizcede etiket 'writes' değil 'says' veya 'lists' fiiliyle kullanılır: 'The tag said eighteen.'",
    },
  },
  {
    id: "qr-sh-10",
    category: "shopping",
    level: "A2",
    situationTr: "ABD'de neredeyse her büyük mağaza kasasında olduğu gibi kasiyer mağaza kredi kartı açtırmak isteyip istemediğini soruyor.",
    partnerRoleTr: "Kasiyer",
    partnerEn: "Wanna save fifteen percent today by opening our store credit card?",
    partnerTr: "Mağaza kredi kartımızı açarak bugün yüzde on beş tasarruf etmek ister misin?",
    breathGroups: ["Wanna save fifteen percent today", "by opening our store credit card?"],
    recommendedSeconds: 3,
    responses: {
      casual: {
        en: "I'm good, thanks! Just paying with my regular card today.",
        tr: "İyiyim, sağ ol! Bugün normal kartımla ödeyeceğim.",
        noteTr: "Kasiyer bunu her müşteriye sormak zorundadır; gülümseyip 'I'm good, thanks' demek en hızlı yoldur.",
      },
      polite: {
        en: "No thank you, I'll pass on the store card today.",
        tr: "Hayır teşekkürler, bugün mağaza kartını pas geçeceğim.",
        noteTr: "'I'll pass' kibar ama kesin bir ret kalıbıdır.",
      },
      short: {
        en: "No thanks, I'll pass!",
        tr: "Yok sağ ol, pas geçeyim!",
        noteTr: "ABD kasalarında her gün duyulan 4 kelimelik refleks.",
      },
    },
    acceptedPatterns: [
      "no thanks I'll pass",
      "I'm good thank you",
      "not today thanks",
      "no thank you",
    ],
    trapPatterns: ["no I hate credit cards", "never I don't want card"],
    turklishTrap: {
      wrongEn: "No, I hate credit cards, never.",
      whyTr: "Gereksiz sert çıkış yerine 'No thanks, I'll pass today' hem güleryüzlü hem kesindir.",
    },
  },

  // =========================================================================
  // 3. Travel, Uber & Hotel (10)
  // =========================================================================
  {
    id: "qr-tr-01",
    category: "travel-ride",
    level: "A1",
    situationTr: "Uber'e bindin; şoför ekrandaki varış noktasını teyit ediyor.",
    partnerRoleTr: "Uber Şoförü",
    partnerEn: "Heading straight over to Terminal Two, right?",
    partnerTr: "Doğrudan Terminal İki'ye gidiyoruz, değil mi?",
    breathGroups: ["Heading straight over to Terminal Two, right?"],
    recommendedSeconds: 3,
    responses: {
      casual: {
        en: "Yep, Terminal Two! Thanks for picking me up.",
        tr: "Evet, Terminal İki! Aldığın için sağ ol.",
        noteTr: "Uber binişinde sıcak ve doğal açılış.",
      },
      polite: {
        en: "Yes, that's right, Departures level please.",
        tr: "Evet doğru, Gidiş katı lütfen.",
        noteTr: "Havalimanında hangi katı istediğini netleştirir.",
      },
      short: {
        en: "Yep, that's it!",
        tr: "Evet, tam orası!",
        noteTr: "Hızlı onay.",
      },
    },
    acceptedPatterns: [
      "yes that's right",
      "yep terminal two",
      "correct thanks",
      "yes please",
    ],
    trapPatterns: ["going there true", "yes true"],
    turklishTrap: {
      wrongEn: "Yes, we are going there true.",
      whyTr: "Teyit ederken 'true' değil 'Yep, that's right' veya 'Correct' denir.",
    },
  },
  {
    id: "qr-tr-02",
    category: "travel-ride",
    level: "A2",
    situationTr: "Sıcak bir günde araçtasın; şoför klimayı biraz daha açmasında sakınca olup olmadığını soruyor.",
    partnerRoleTr: "Sürücü",
    partnerEn: "Mind if I turn up the AC a little bit?",
    partnerTr: "Klimayı biraz daha açsam sorun olur mu?",
    breathGroups: ["Mind if I turn up the AC", "a little bit?"],
    recommendedSeconds: 3,
    responses: {
      casual: {
        en: "Not at all, go right ahead!",
        tr: "Hiç sorun değil, buyur aç!",
        noteTr: "'Mind if I...?' sorusuna izin verirken 'Yes' değil 'Not at all' denir!",
      },
      polite: {
        en: "Please do, it's pretty warm out today.",
        tr: "Lütfen açın, bugün dışarısı bayağı sıcak.",
        noteTr: "Samimi onay.",
      },
      short: {
        en: "Go for it!",
        tr: "Tabii, aç gitsin!",
        noteTr: "Çok doğal günlük onay.",
      },
    },
    acceptedPatterns: [
      "no I don't mind",
      "not at all",
      "go ahead",
      "no problem go ahead",
      "I don't mind at all",
      "please do",
    ],
    trapPatterns: ["yes no problem", "yes please open", "yes I mind"],
    turklishTrap: {
      wrongEn: "Yes, no problem.",
      whyTr: "'Do you mind...?' sorusuna 'Yes' demek teknik olarak 'Evet, rahatsız olurum' anlamına gelir; daima 'Not at all', 'No, I don't mind' veya 'Go ahead' de!",
    },
  },
  {
    id: "qr-tr-03",
    category: "travel-ride",
    level: "A2",
    situationTr: "Havalimanı check-in bankosunda görevli uçağa vereceğin valiz olup olmadığını soruyor.",
    partnerRoleTr: "Check-in Görevlisi",
    partnerEn: "Are you checking any bags today, or just carrying on?",
    partnerTr: "Bugün bagaj teslim ediyor musunuz, yoksa sadece kabin çantanız mı var?",
    breathGroups: ["Are you checking any bags today,", "or just carrying on?"],
    recommendedSeconds: 4,
    responses: {
      casual: {
        en: "Just my carry-on and backpack today!",
        tr: "Bugün sadece kabin valizim ve sırt çantam var!",
        noteTr: "Kabin bagajıyla uçarken en doğal ifade.",
      },
      polite: {
        en: "I'm checking this one suitcase, please.",
        tr: "Bu bir valizi teslim edeceğim lütfen.",
        noteTr: "Bagaj vereceksen net ve kibar.",
      },
      short: {
        en: "Just carry-on, thanks.",
        tr: "Sadece kabin çantası, teşekkürler.",
        noteTr: "Hızlı banko cevabı.",
      },
    },
    acceptedPatterns: [
      "just carry-on",
      "only a carry-on",
      "checking one bag",
      "no checked bags",
    ],
    trapPatterns: ["hand luggage to inside", "take hand luggage"],
    turklishTrap: {
      wrongEn: "I will only take hand luggage to inside.",
      whyTr: "ABD'de kabin çantasına 'hand luggage' değil 'carry-on' denir.",
    },
  },
  {
    id: "qr-tr-04",
    category: "travel-ride",
    level: "B1",
    situationTr: "Uçakta yer değiştirme veya kapı check-in sırasında görevli cam kenarı mı koridor mu tercih ettiğini soruyor.",
    partnerRoleTr: "Kapı Görevlisi",
    partnerEn: "I have a window and an aisle open in row twelve. Any preference?",
    partnerTr: "On ikinci sırada bir cam kenarı ve bir koridor boş. Tercihiniz var mı?",
    breathGroups: ["I have a window and an aisle open in row twelve.", "Any preference?"],
    recommendedSeconds: 4,
    responses: {
      casual: {
        en: "I'd love the aisle seat if it's still open!",
        tr: "Hâlâ boşsa koridor koltuğuna bayılırım!",
        noteTr: "'aisle' = 'ayl' okunur; çok kibar ve sıcak.",
      },
      polite: {
        en: "Could I take the window seat, please? Thank you.",
        tr: "Cam kenarını alabilir miyim lütfen? Teşekkürler.",
        noteTr: "Standart ve net.",
      },
      short: {
        en: "Either one works for me!",
        tr: "İkisi de bana uyar!",
        noteTr: "Fark etmiyorsa en doğal ABD cevabı.",
      },
    },
    acceptedPatterns: [
      "aisle please",
      "window please",
      "the window seat please",
      "the aisle seat please",
      "either is fine",
    ],
    trapPatterns: ["corridor chair", "corridor seat"],
    turklishTrap: {
      wrongEn: "I want the corridor chair.",
      whyTr: "Uçak koltuğu 'corridor chair' değil 'aisle seat'tir.",
    },
  },
  {
    id: "qr-tr-05",
    category: "travel-ride",
    level: "B1",
    situationTr: "Otele ulaştın, kapı görevlisi ağır valizlerini odana taşımak için yardım teklif ediyor.",
    partnerRoleTr: "Otel Görevlisi",
    partnerEn: "Welcome! Can I give you a hand with those bags?",
    partnerTr: "Hoş geldiniz! O valizlerde size yardım edebilir miyim?",
    breathGroups: ["Welcome!", "Can I give you a hand with those bags?"],
    recommendedSeconds: 3,
    responses: {
      casual: {
        en: "I appreciate it, I've got them though, thanks!",
        tr: "Çok sağ ol ama kendim hallederim, teşekkürler!",
        noteTr: "Kibarca reddetmenin en yerli yolu.",
      },
      polite: {
        en: "That would be great, thank you so much.",
        tr: "Bu harika olur, çok teşekkür ederim.",
        noteTr: "Yardımı kabul ederken sıcak yanıt.",
      },
      short: {
        en: "I'm good, thanks so much!",
        tr: "İyiyim, çok teşekkürler!",
        noteTr: "Kısa ve nazik.",
      },
    },
    acceptedPatterns: [
      "no thanks I got them",
      "I'm good thanks",
      "yes please thank you",
      "I appreciate it but I'm okay",
    ],
    trapPatterns: ["I carry myself", "no I carry myself"],
    turklishTrap: {
      wrongEn: "No, I carry myself.",
      whyTr: "'I carry myself' sert ve doğal dışı duyulur; 'I've got them, thanks!' çok daha kibardır.",
    },
  },
  {
    id: "qr-tr-06",
    category: "travel-ride",
    level: "A2",
    situationTr: "Uber varış sokağına girdi; şoför seni tam nerede bırakmasını istediğini soruyor.",
    partnerRoleTr: "Uber Şoförü",
    partnerEn: "Where's the best spot to pull over and drop you off?",
    partnerTr: "Kenara çekip sizi bırakmak için en iyi nokta neresi?",
    breathGroups: ["Where's the best spot", "to pull over and drop you off?"],
    recommendedSeconds: 4,
    responses: {
      casual: {
        en: "Right up here by the coffee shop is perfect! Thanks.",
        tr: "Hemen şurada kahvecinin önü mükemmel! Sağ ol.",
        noteTr: "Yol kenarında net nokta göstermenin en doğal hali.",
      },
      polite: {
        en: "Anywhere along this corner is totally fine, thank you.",
        tr: "Bu köşe boyunca herhangi bir yer tamamen uygun, teşekkürler.",
        noteTr: "Şoförü strese sokmayan kibar yanıt.",
      },
      short: {
        en: "Right here is great, thanks!",
        tr: "Tam burası harika, sağ ol!",
        noteTr: "Hızlı ve net.",
      },
    },
    acceptedPatterns: [
      "right here is fine",
      "by the corner is great",
      "anywhere here works",
      "right in front of the entrance",
    ],
    trapPatterns: ["stop here and let me down", "leave me here down"],
    turklishTrap: {
      wrongEn: "Stop here and let me down.",
      whyTr: "İngilizcede 'let me down' hayal kırıklığına uğratmak demektir! Araçtan inerken 'Right here is great' veya 'You can drop me off here' de.",
    },
  },
  {
    id: "qr-tr-07",
    category: "travel-ride",
    level: "B1",
    situationTr: "Otelden çıkış gününde resepsiyonu aradın; geç çıkış (late checkout) isteyip istemediğini soruyorlar.",
    partnerRoleTr: "Resepsiyon",
    partnerEn: "Standard checkout is at eleven. Did you need a little extra time today?",
    partnerTr: "Standart çıkış saat on birde. Bugün biraz ekstra zamana ihtiyacınız var mıydı?",
    breathGroups: ["Standard checkout is at eleven.", "Did you need a little extra time today?"],
    recommendedSeconds: 4,
    responses: {
      casual: {
        en: "If twelve-thirty or one is doable, that would be a huge help!",
        tr: "On iki buçuk ya da bir mümkünse çok büyük iyilik olur!",
        noteTr: "'is doable' ABD otellerinde ricayı yumuşatır.",
      },
      polite: {
        en: "Could we possibly push checkout to noon if availability allows?",
        tr: "Müsaitlik elverirse çıkışı öğlen on ikiye çekebilir miyiz acaba?",
        noteTr: "Çok kibar ve etkili.",
      },
      short: {
        en: "Noon would be awesome, thanks!",
        tr: "Öğlen on iki harika olur, sağ ol!",
        noteTr: "Kısa ve sıcak.",
      },
    },
    acceptedPatterns: [
      "could I get late checkout",
      "noon would be great",
      "no eleven is fine thanks",
      "is twelve possible",
    ],
    trapPatterns: ["make my exit hour later", "give me late exit"],
    turklishTrap: {
      wrongEn: "Can you make my exit hour later?",
      whyTr: "Otel çıkışı 'exit hour' değil 'checkout' ('late checkout') olarak kullanılır.",
    },
  },
  {
    id: "qr-tr-08",
    category: "travel-ride",
    level: "A2",
    situationTr: "Uçağa biniş sırasında kapı görevlisi koridorda hangi biniş grubunda olduğunu soruyor.",
    partnerRoleTr: "Kapı Görevlisi",
    partnerEn: "We're boarding Group Three right now. What group are you in?",
    partnerTr: "Şu an Üçüncü Grubu alıyoruz. Siz hangi gruptasınız?",
    breathGroups: ["We're boarding Group Three right now.", "What group are you in?"],
    recommendedSeconds: 3,
    responses: {
      casual: {
        en: "I'm in Group Four, so I'll step back and wait right here!",
        tr: "Ben Dördüncü Gruptayım, o yüzden kenara çekilip burada bekleyeyim!",
        noteTr: "Sıra kapısını tıkamadan nazikçe kenara çekilme ifadesi.",
      },
      polite: {
        en: "I'm Group Three, here's my boarding pass.",
        tr: "Ben Üçüncü Grubum, buyurun biniş kartım.",
        noteTr: "Sıran geldiyse net ve kibar.",
      },
      short: {
        en: "Group Three, right here!",
        tr: "Üçüncü Grup, buyurun!",
        noteTr: "Kısa ve net.",
      },
    },
    acceptedPatterns: [
      "I'm in group three",
      "group four I'll wait",
      "group three",
      "I'm group four",
    ],
    trapPatterns: ["my number is group", "I am staying in group"],
    turklishTrap: {
      wrongEn: "I am staying in group four.",
      whyTr: "Biniş grubun için 'staying' değil doğrudan 'I'm in Group Four' veya 'Group Four' denir.",
    },
  },
  {
    id: "qr-tr-09",
    category: "travel-ride",
    level: "B1",
    situationTr: "Otel resepsiyonunda giriş yaparken görevli oda ücretini önceden ödemiş olsan bile ekstra harcamalar için teminat kartı istiyor.",
    partnerRoleTr: "Resepsiyonist",
    partnerEn: "I just need a card on file for incidentals — nothing gets charged unless you use room service.",
    partnerTr: "Ekstra harcamalar için sistemde kayıtlı bir karta ihtiyacım var — oda servisi kullanmadıkça ücret çekilmez.",
    breathGroups: [
      "I just need a card on file for incidentals —",
      "nothing gets charged unless you use room service.",
    ],
    recommendedSeconds: 4,
    responses: {
      casual: {
        en: "Totally fine! Here's my credit card — how much is the temporary hold?",
        tr: "Hiç sorun değil! Kredi kartım burada — geçici provizyon ne kadar?",
        noteTr: "'card on file' ve 'temporary hold' ABD otel girişlerinin olmazsa olmaz iki terimidir.",
      },
      polite: {
        en: "Of course, here you go. Does that hold drop off right after checkout?",
        tr: "Elbette, buyurun. Bu provizyon çıkıştan hemen sonra kalkıyor mu?",
        noteTr: "Hem nazik hem finansal ayrıntıyı netleştirir.",
      },
      short: {
        en: "Sure, here's my card!",
        tr: "Tabii, kartım burada!",
        noteTr: "Hızlı ve doğal.",
      },
    },
    acceptedPatterns: [
      "sure here is my card",
      "of course here you go",
      "no problem how much is the hold",
      "can I tap my credit card",
    ],
    trapPatterns: ["why you take my money again", "I already paid why card"],
    turklishTrap: {
      wrongEn: "Why you take my money again? I already paid.",
      whyTr: "ABD otellerinde 'incidentals hold' standart provizyondur; 'Sure, how much is the temporary hold?' diye sakin sormak çok daha etkilidir.",
    },
  },
  {
    id: "qr-tr-10",
    category: "travel-ride",
    level: "B2",
    situationTr: "Uçak kapısında baş üstü dolaplar dolmak üzere; görevli kabin valizini ücretsiz uçağın altına vermeyi teklif ediyor.",
    partnerRoleTr: "Kapı Görevlisi",
    partnerEn: "Overhead bins are getting tight — want me to gate-check your roller bag to your final destination for free?",
    partnerTr: "Baş üstü dolaplar doluyor — tekerlekli valizinizi son varış noktanıza kadar kapıdan ücretsiz vereyim mi?",
    breathGroups: [
      "Overhead bins are getting tight —",
      "want me to gate-check your roller bag",
      "to your final destination for free?",
    ],
    recommendedSeconds: 5,
    responses: {
      casual: {
        en: "Sure, that works! Just give me two seconds to pull my laptop and charger out.",
        tr: "Tabii, olur! Laptopumu ve şarjımı çıkarmam için bana iki saniye verin.",
        noteTr: "ABD iç hat uçuşlarında 'gate-check' çok yaygındır; lityum pilli cihazları çıkarmayı istemek kritik reflekstir.",
      },
      polite: {
        en: "That sounds great, thank you — let me grab my medication and laptop out first.",
        tr: "Harika olur, teşekkürler — önce ilaçlarımı ve laptopumu içinden alayım.",
        noteTr: "Sakin, nazik ve bilinçli.",
      },
      short: {
        en: "Sure, let me grab my laptop first!",
        tr: "Tabii, önce laptopumu alayım!",
        noteTr: "Kısa ve pratik.",
      },
    },
    acceptedPatterns: [
      "sure let me grab my laptop first",
      "yes please let me take my laptop out",
      "sounds good I'll just pull my battery out",
      "sure that works for me",
    ],
    trapPatterns: ["my computer is inside I cannot give", "wait stop computer inside"],
    turklishTrap: {
      wrongEn: "Wait, my computer is inside, I cannot give it.",
      whyTr: "Kabin valizini vermeyi reddetmek yerine 'Sure, let me grab my laptop out first' demek uçağa binişi sorunsuz çözer.",
    },
  },

  // =========================================================================
  // 4. Social & Street (10)
  // =========================================================================
  {
    id: "qr-so-01",
    category: "social",
    level: "A1",
    situationTr: "Asansörde veya apartman koridorunda komşun gülümseyerek klasik Amerikan selamını veriyor.",
    partnerRoleTr: "Komşu",
    partnerEn: "Hey, how's it going?",
    partnerTr: "Selam, nasıl gidiyor?",
    breathGroups: ["Hey, how's it going?"],
    recommendedSeconds: 3,
    responses: {
      casual: {
        en: "Pretty good, how about you?",
        tr: "Bayağı iyi, senden naber?",
        noteTr: "ABD'de günlük selamlaşmanın %90'ı bu ritimde akar.",
      },
      polite: {
        en: "Doing well, thanks! How are you doing?",
        tr: "İyiyim teşekkürler! Siz nasılsınız?",
        noteTr: "Biraz daha düzenli ama hâlâ sıcak.",
      },
      short: {
        en: "Good, you?",
        tr: "İyi, sen?",
        noteTr: "Yürürken geçerken verilen en hızlı yanıt.",
      },
    },
    acceptedPatterns: [
      "good how about you",
      "not bad you",
      "great thanks and you",
      "pretty good thanks",
      "going well you",
    ],
    trapPatterns: ["I am fine thank you and you"],
    turklishTrap: {
      wrongEn: "I am fine, thank you, and you?",
      whyTr: "Yanlış değil ama ders kitabı gibi aşırı mekanik duyulur; 'Pretty good, how about you?' anında daha doğal gelir.",
    },
  },
  {
    id: "qr-so-02",
    category: "social",
    level: "A1",
    situationTr: "Kalabalık bir kafede birisi yanlışlıkla omzuna hafifçe çarptı ve özür diliyor.",
    partnerRoleTr: "Yabancı",
    partnerEn: "Oh, my bad! I totally didn't see you there.",
    partnerTr: "Ah, benim hatam! Seni orada hiç görmedim.",
    breathGroups: ["Oh, my bad!", "I totally didn't see you there."],
    recommendedSeconds: 3,
    responses: {
      casual: {
        en: "No worries at all! You're good.",
        tr: "Hiç dert değil! Sorun yok.",
        noteTr: "ABD'de 'You're good' / 'No worries' en sıcak rahatlatma kalıbıdır.",
      },
      polite: {
        en: "It's completely fine, don't worry about it.",
        tr: "Tamamen sorun değil, hiç dert etmeyin.",
        noteTr: "Nazik ve sakin.",
      },
      short: {
        en: "All good!",
        tr: "Sorun yok!",
        noteTr: "İki kelimeyle gülümseyerek geçiştirme.",
      },
    },
    acceptedPatterns: [
      "no worries",
      "you're good",
      "no problem",
      "it's okay",
      "don't worry about it",
    ],
    trapPatterns: ["not important", "it is not important"],
    turklishTrap: {
      wrongEn: "Not important.",
      whyTr: "'Not important' İngilizcede soğuk ve kaba duyulur; yerine mutlaka 'No worries' veya 'All good' kullan.",
    },
  },
  {
    id: "qr-so-03",
    category: "social",
    level: "A1",
    situationTr: "Kahveciden veya marketten çıkarken çalışan arkandan iyi günler diliyor.",
    partnerRoleTr: "Çalışan",
    partnerEn: "Thanks for stopping by! Have a good one.",
    partnerTr: "Uğradığınız için teşekkürler! İyi günler.",
    breathGroups: ["Thanks for stopping by!", "Have a good one."],
    recommendedSeconds: 3,
    responses: {
      casual: {
        en: "Thanks, you too! Take care.",
        tr: "Sağ ol, sana da! Kendine iyi bak.",
        noteTr: "Her yerde iş gören sıcak kapanış.",
      },
      polite: {
        en: "Thank you so much, have a great rest of your day.",
        tr: "Çok teşekkürler, gününüzün geri kalanı harika geçsin.",
        noteTr: "Özellikle akşamüstü çok şık ve yerli duyulur.",
      },
      short: {
        en: "You too, thanks!",
        tr: "Sana da, sağ ol!",
        noteTr: "En pratik 3 kelimelik refleks.",
      },
    },
    acceptedPatterns: [
      "you too",
      "thanks you too",
      "have a good one",
      "have a great day",
    ],
    trapPatterns: ["good works", "easy works", "may it be easy"],
    turklishTrap: {
      wrongEn: "Good works to you.",
      whyTr: "'İyi çalışmalar / kolay gelsin' birebir çevrilmez; 'Have a good one' veya 'Have a great rest of your shift' denir.",
    },
  },
  {
    id: "qr-so-04",
    category: "social",
    level: "A2",
    situationTr: "Kalabalık bir fırının önünde bekliyorsun; arkandan gelen kişi sırada olup olmadığını soruyor.",
    partnerRoleTr: "Müşteri",
    partnerEn: "Excuse me, are you in line?",
    partnerTr: "Pardon, sırada mısınız?",
    breathGroups: ["Excuse me, are you in line?"],
    recommendedSeconds: 3,
    responses: {
      casual: {
        en: "Nope, go right ahead! I'm just waiting for my pickup order.",
        tr: "Yok, buyur geç! Ben sadece hazır siparişimi bekliyorum.",
        noteTr: "Sırada değilsen net açıklama.",
      },
      polite: {
        en: "Yes, I am in line, right behind the gentleman in the blue jacket.",
        tr: "Evet sıradayım, mavi ceketli beyefendinin hemen arkasındayım.",
        noteTr: "Sıra düzenini kibarca gösterir.",
      },
      short: {
        en: "No, go ahead!",
        tr: "Hayır, buyur geç!",
        noteTr: "Hızlı ve dostça.",
      },
    },
    acceptedPatterns: [
      "no go ahead",
      "yes I am",
      "nope I'm just waiting",
      "yeah I'm in line",
    ],
    trapPatterns: ["pass to front", "you can pass to front"],
    turklishTrap: {
      wrongEn: "No, you can pass to front.",
      whyTr: "'pass to front' yerine 'Go right ahead' hem kibar hem de %100 doğaldır.",
    },
  },
  {
    id: "qr-so-05",
    category: "social",
    level: "A2",
    situationTr: "Central Park'ta yürürken turist bir çift telefonunu uzatıp fotoğraflarını çekmeni rica ediyor.",
    partnerRoleTr: "Ziyaretçi",
    partnerEn: "Hey, so sorry to bother you, could you snap a quick photo of us?",
    partnerTr: "Selam, rahatsız ettiğimiz için kusura bakmayın, hızlıca bir fotoğrafımızı çekebilir misiniz?",
    breathGroups: ["Hey, so sorry to bother you,", "could you snap a quick photo of us?"],
    recommendedSeconds: 4,
    responses: {
      casual: {
        en: "Yeah, of course! Hand it over, I'll take a few so you can pick.",
        tr: "Tabii ki! Verin, seçebilmeniz için birkaç tane çekeyim.",
        noteTr: "Çok samimi ve yardımsever ABD tonu.",
      },
      polite: {
        en: "I'd be happy to! Let me make sure the bridge is in the background.",
        tr: "Memnuniyetle! Köprünün de arkada çıktığından emin olayım.",
        noteTr: "Özenli ve kibar.",
      },
      short: {
        en: "Sure thing, happy to!",
        tr: "Tabii ki, memnuniyetle!",
        noteTr: "Kısa ve sıcak.",
      },
    },
    acceptedPatterns: [
      "of course",
      "sure happy to",
      "yeah no problem",
      "I'd love to",
    ],
    trapPatterns: ["give me I will shoot", "I will shoot"],
    turklishTrap: {
      wrongEn: "Yes, give me, I will shoot.",
      whyTr: "Tek başına 'I will shoot' tuhaf duyulabilir; 'Sure, I'll take a couple' veya 'Happy to' çok daha doğaldır.",
    },
  },
  {
    id: "qr-so-06",
    category: "social",
    level: "A2",
    situationTr: "Kafede veya sokakta biri ceketine ya da ayakkabına samimi bir iltifat ediyor.",
    partnerRoleTr: "Yabancı",
    partnerEn: "Hey, I love your jacket! Where did you get it?",
    partnerTr: "Selam, ceketine bayıldım! Nereden aldın?",
    breathGroups: ["Hey, I love your jacket!", "Where did you get it?"],
    recommendedSeconds: 3,
    responses: {
      casual: {
        en: "Aw, thanks so much! I actually grabbed it on sale last fall.",
        tr: "Aa çok teşekkürler! Aslında geçen sonbahar indirimden kapmıştım.",
        noteTr: "ABD'de iltifatı reddetmeden gülümseyip kabul etmek en sıcak tepkidir.",
      },
      polite: {
        en: "Thank you, that's so kind of you! It's from a little shop downtown.",
        tr: "Teşekkürler, çok naziksiniz! Şehir merkezindeki küçük bir dükkândan.",
        noteTr: "Zarif ve samimi.",
      },
      short: {
        en: "Thanks! You made my day.",
        tr: "Sağ ol! Günümü güzelleştirdin.",
        noteTr: "ABD'de çok sevilen sıcak ifade.",
      },
    },
    acceptedPatterns: [
      "thank you so much",
      "thanks I appreciate it",
      "thanks I got it online",
      "aw thank you",
    ],
    trapPatterns: ["no it is very old", "it is nothing special"],
    turklishTrap: {
      wrongEn: "No, it is very old and cheap.",
      whyTr: "ABD kültüründe iltifatı 'yok ya eski' diye geri çevirmek yerine 'Thanks so much!' diyerek gülümseyip kabul etmek çok daha doğaldır.",
    },
  },
  {
    id: "qr-so-07",
    category: "social",
    level: "B1",
    situationTr: "Bir arkadaşın bu akşam yemeğe davet etti ama çok yorgunsun ve başka bir güne ertelemek istiyorsun.",
    partnerRoleTr: "Arkadaş",
    partnerEn: "Hey, a few of us are grabbing tacos tonight around seven. Wanna join?",
    partnerTr: "Selam, birkaçımız bu akşam yedi gibi taco yemeye gidiyoruz. Katılmak ister misin?",
    breathGroups: ["Hey, a few of us are grabbing tacos tonight around seven.", "Wanna join?"],
    recommendedSeconds: 4,
    responses: {
      casual: {
        en: "Sounds awesome, but I'm wiped out tonight! Can I take a rain check?",
        tr: "Harika geliyor ama bu akşam pili bitmiş durumdayım! Başka sefere borcum olsun mu?",
        noteTr: "'take a rain check' daveti kırmadan başka zamana ertelemenin en ikonik ABD deyimidir.",
      },
      polite: {
        en: "I'd love to, thanks for asking, but I have an early morning tomorrow. Next time for sure!",
        tr: "Çok isterdim, sorduğun için sağ ol ama yarın çok erken kalkacağım. Bir dahaki sefere kesin!",
        noteTr: "Sıcak ve dürüst.",
      },
      short: {
        en: "Rain check for next week?",
        tr: "Gelecek haftaya kalsın mı?",
        noteTr: "Kısa ve dostça.",
      },
    },
    acceptedPatterns: [
      "can I take a rain check",
      "I can't make it tonight maybe next time",
      "thanks for inviting me I'm exhausted",
      "next time for sure",
    ],
    trapPatterns: ["I am very tired I cannot come", "no I do not want tonight"],
    turklishTrap: {
      wrongEn: "No, I do not want to come tonight.",
      whyTr: "'I don't want to' kaba duyulur; 'I can't make it tonight, rain check?' hem samimi hem zariftir.",
    },
  },
  {
    id: "qr-so-08",
    category: "social",
    level: "A2",
    situationTr: "Gürültülü bir mekânda karşındaki kişi hızlı konuştu ve söylediğini tam duyamadın.",
    partnerRoleTr: "Barista / Görevli",
    partnerEn: "Did you want that toasted with butter or cream cheese?",
    partnerTr: "Onu tereyağlı mı yoksa krem peynirli mi kızartalım?",
    breathGroups: ["Did you want that toasted", "with butter or cream cheese?"],
    recommendedSeconds: 3,
    responses: {
      casual: {
        en: "Sorry, it's loud in here — could you say that one more time?",
        tr: "Kusura bakma, burası gürültülü — bir kez daha söyler misin?",
        noteTr: "Anlamadığında donup kalmadan hızla tekrar istemenin en doğal yolu.",
      },
      polite: {
        en: "I'm sorry, I didn't quite catch that. Could you repeat it, please?",
        tr: "Affedersiniz, tam yakalayamadım. Tekrar edebilir misiniz lütfen?",
        noteTr: "'didn't catch that' her ortamda şık duyulur.",
      },
      short: {
        en: "Sorry, come again?",
        tr: "Pardon, bir daha söyler misin?",
        noteTr: "Çok yaygın iki kelimelik ABD refleksi.",
      },
    },
    acceptedPatterns: [
      "sorry I didn't catch that",
      "could you repeat that",
      "say that again please",
      "come again",
      "pardon me",
    ],
    trapPatterns: ["what did you say", "repeat again"],
    turklishTrap: {
      wrongEn: "What? Repeat again.",
      whyTr: "Tek başına 'What?' sert tınlar, 'repeat again' ise gereksiz tekrardır; 'Sorry, I didn't catch that' çok daha kibardır.",
    },
  },
  {
    id: "qr-so-09",
    category: "social",
    level: "B1",
    situationTr: "Yeni tanıştığın biri adını sıcak bir şekilde telaffuz etmeye çalıştı ve doğru söyleyip söylemediğini soruyor.",
    partnerRoleTr: "Yeni Tanıştığın Kişi",
    partnerEn: "Did I pronounce your name right? Please correct me if I butchered it!",
    partnerTr: "Adını doğru telaffuz ettim mi? Katlettiysem lütfen beni düzelt!",
    breathGroups: ["Did I pronounce your name right?", "Please correct me if I butchered it!"],
    recommendedSeconds: 4,
    responses: {
      casual: {
        en: "Super close! You nailed the first part — the second syllable rhymes with 'day'.",
        tr: "Çok yaklaştın! İlk kısmını tam tutturdun — ikinci hece 'day' ile kafiyeli.",
        noteTr: "Kafiye ('rhymes with...') vermek ABD'de adının doğru öğrenilmesini sağlayan en etkili yöntemdir.",
      },
      polite: {
        en: "Thank you for asking! It's pronounced slowly like this, and you were very close.",
        tr: "Sorduğunuz için teşekkürler! Yavaşça şöyle söyleniyor ve gerçekten çok yaklaştınız.",
        noteTr: "Sıcak ve teşvik edici.",
      },
      short: {
        en: "Super close! Thanks for asking.",
        tr: "Çok yaklaştın! Sorduğun için sağ ol.",
        noteTr: "Samimi ve rahat.",
      },
    },
    acceptedPatterns: [
      "super close thanks for asking",
      "almost you got it pretty close",
      "yes you nailed it",
      "thanks for asking it's pronounced",
    ],
    trapPatterns: ["no you said totally wrong", "you said wrong"],
    turklishTrap: {
      wrongEn: "No, you said it totally wrong.",
      whyTr: "'Totally wrong' karşı tarafı mahcup eder; 'Super close! Thanks for asking' diyerek düzeltmek hem kibar hem özgüvenlidir.",
    },
  },
  {
    id: "qr-so-10",
    category: "social",
    level: "B2",
    situationTr: "Bir arkadaşın uzun zamandır görüşmediğinizi söyleyip bu hafta kahve için müsait olup olmadığını soruyor.",
    partnerRoleTr: "Arkadaş",
    partnerEn: "We haven't caught up in forever! Are you around for coffee sometime this week?",
    partnerTr: "Ne zamandır hasret gideremedik! Bu hafta bir ara kahve için buralarda mısın?",
    breathGroups: ["We haven't caught up in forever!", "Are you around for coffee sometime this week?"],
    recommendedSeconds: 4,
    responses: {
      casual: {
        en: "I'd love that! How does Thursday afternoon around four look for you?",
        tr: "Bayılırım! Perşembe öğleden sonra dört civarı sana nasıl uyar?",
        noteTr: "ABD sosyal kültüründe 'sometime' davetine somut gün önermek buluşmayı gerçeğe dönüştürür.",
      },
      polite: {
        en: "That sounds wonderful — my Wednesday is packed, but I'm wide open Friday morning.",
        tr: "Harika geliyor — çarşambam çok dolu ama cuma sabahı tamamen müsaitim.",
        noteTr: "'wide open' (tamamen müsait) çok doğal bir Amerikan ifadesidir.",
      },
      short: {
        en: "Definitely! How's Thursday afternoon?",
        tr: "Kesinlikle! Perşembe öğleden sonra nasıl?",
        noteTr: "Kısa ve net.",
      },
    },
    acceptedPatterns: [
      "I'd love that how is thursday",
      "sounds great I'm free friday",
      "definitely let's text and set a time",
      "yes I'm wide open this week",
    ],
    trapPatterns: ["whenever you want call me", "always empty for you"],
    turklishTrap: {
      wrongEn: "Yes, I am always empty, call me whenever.",
      whyTr: "İnsan için 'empty' (boş) denmez; 'free' veya 'wide open' denir ve somut bir gün önermek sohbeti canlı tutar.",
    },
  },

  // =========================================================================
  // 5. Work & Phone Calls (10)
  // =========================================================================
  {
    id: "qr-wk-01",
    category: "work-phone",
    level: "A2",
    situationTr: "Zoom veya Teams toplantısı yeni açıldı; iş arkadaşın sesinin gelip gelmediğini kontrol ediyor.",
    partnerRoleTr: "İş Arkadaşı",
    partnerEn: "Hey! Can you hear me okay on your end?",
    partnerTr: "Selam! Senin tarafında sesim düzgün geliyor mu?",
    breathGroups: ["Hey!", "Can you hear me okay on your end?"],
    recommendedSeconds: 3,
    responses: {
      casual: {
        en: "Yep, loud and clear! How about me?",
        tr: "Evet, cam gibi geliyor! Benimki nasıl?",
        noteTr: "ABD uzaktan çalışma toplantılarının klasik yanıtı ('loud and clear').",
      },
      polite: {
        en: "Yes, I can hear you clearly. Thanks for checking.",
        tr: "Evet, sizi net duyuyorum. Kontrol ettiğiniz için teşekkürler.",
        noteTr: "Müşteri veya yönetici görüşmelerine uygun.",
      },
      short: {
        en: "Loud and clear!",
        tr: "Net ve yüksek geliyor!",
        noteTr: "Üç kelimelik profesyonel refleks.",
      },
    },
    acceptedPatterns: [
      "yes I can hear you",
      "loud and clear",
      "yep sounds great",
      "yes crystal clear",
    ],
    trapPatterns: ["voice is coming good", "your voice is coming"],
    turklishTrap: {
      wrongEn: "Yes, your voice is coming good.",
      whyTr: "'your voice is coming good' birebir çeviridir; 'I can hear you clearly' veya 'Loud and clear' denir.",
    },
  },
  {
    id: "qr-wk-02",
    category: "work-phone",
    level: "B1",
    situationTr: "Ofiste masanda çalışırken takım arkadaşın hızlıca bir şey danışmak için müsait olup olmadığını soruyor.",
    partnerRoleTr: "Takım Arkadaşı",
    partnerEn: "Hey, do you have a quick minute to look at this slide?",
    partnerTr: "Selam, şu slayta bakmak için kısacık bir dakikan var mı?",
    breathGroups: ["Hey, do you have a quick minute", "to look at this slide?"],
    recommendedSeconds: 4,
    responses: {
      casual: {
        en: "Yeah, totally! Pull up a chair, what's going on?",
        tr: "Evet, kesinlikle! Çek bir sandalye, ne oldu?",
        noteTr: "Müsaitken sıcak ofis tepkisi.",
      },
      polite: {
        en: "I'm right in the middle of a deadline, could I swing by in fifteen minutes?",
        tr: "Tam bir teslimin ortasındayım, on beş dakika sonra uğrayabilir miyim?",
        noteTr: "Meşgulken kırmadan ertelemenin en şık yolu.",
      },
      short: {
        en: "Sure, what's up?",
        tr: "Tabii, ne var?",
        noteTr: "Hızlı ve samimi.",
      },
    },
    acceptedPatterns: [
      "sure what's up",
      "yeah of course",
      "can I catch you in ten minutes",
      "give me five minutes",
    ],
    trapPatterns: ["busy right now come later", "come later"],
    turklishTrap: {
      wrongEn: "I am busy right now, come later.",
      whyTr: "'come later' emir gibi sert tınlar; 'Can I catch you in ten minutes?' çok daha profesyoneldir.",
    },
  },
  {
    id: "qr-wk-03",
    category: "work-phone",
    level: "B2",
    situationTr: "Müşteri veya yönetici saat 14:00 toplantısını on beş dakika ileri çekip çekemeyeceğini soruyor.",
    partnerRoleTr: "Yönetici",
    partnerEn: "Hey, my last call ran over. Mind if we push our two o'clock sync back fifteen minutes?",
    partnerTr: "Selam, önceki görüşmem uzadı. Saat ikideki toplantımızı on beş dakika ileri atsak sorun olur mu?",
    breathGroups: [
      "Hey, my last call ran over.",
      "Mind if we push our two o'clock sync back fifteen minutes?",
    ],
    recommendedSeconds: 4,
    responses: {
      casual: {
        en: "No problem at all, two-fifteen works great for me!",
        tr: "Hiç sorun değil, iki çeyrek bana harika uyar!",
        noteTr: "Hem rahat hem saati net teyit eder.",
      },
      polite: {
        en: "That actually gives me a few extra minutes to prep, so two-fifteen is perfect.",
        tr: "Bu aslında bana hazırlanmak için birkaç ekstra dakika verir, o yüzden iki çeyrek mükemmel.",
        noteTr: "Gerilimi sıfırlayan çok profesyonel yaklaşım.",
      },
      short: {
        en: "Works for me, see you at two-fifteen!",
        tr: "Bana uyar, iki çeyrekte görüşürüz!",
        noteTr: "Kısa ve net.",
      },
    },
    acceptedPatterns: [
      "no problem works for me",
      "not at all works for me",
      "totally fine see you then",
      "sounds good",
      "no worries at all",
    ],
    trapPatterns: ["delay it to forward", "yes we can delay"],
    turklishTrap: {
      wrongEn: "Yes, we can delay it to forward.",
      whyTr: "İleri bir saate ertelemek 'push back'tir; 'Yes' ise 'Mind if...' sorusuna ters düşer.",
    },
  },
  {
    id: "qr-wk-04",
    category: "work-phone",
    level: "B2",
    situationTr: "Son dakika çıkan bir sorunu çözmek için kısa bir görüşmeye katıldın; ekip lideri teşekkür ediyor.",
    partnerRoleTr: "Ekip Lideri",
    partnerEn: "Thanks so much for jumping on last minute to help sort this out.",
    partnerTr: "Bunu çözmeye yardım etmek için son dakika katıldığın için çok teşekkürler.",
    breathGroups: [
      "Thanks so much for jumping on last minute",
      "to help sort this out.",
    ],
    recommendedSeconds: 4,
    responses: {
      casual: {
        en: "Anytime! Glad we caught it before launch.",
        tr: "Her zaman! Lansmandan önce yakalamamıza sevindim.",
        noteTr: "Ekip ruhunu parlatan doğal ABD cevabı.",
      },
      polite: {
        en: "Happy to help! Let me know if anything else pops up.",
        tr: "Yardım etmekten mutluluk duyarım! Başka bir şey çıkarsa haber verin.",
        noteTr: "Çok kibar ve proaktif.",
      },
      short: {
        en: "Of course, happy to help!",
        tr: "Elbette, seve seve!",
        noteTr: "Kısa, sıcak, profesyonel.",
      },
    },
    acceptedPatterns: [
      "happy to help",
      "anytime",
      "no problem at all",
      "glad I could help",
      "of course",
    ],
    trapPatterns: ["nothing it is my duty", "it is my duty"],
    turklishTrap: {
      wrongEn: "Nothing, it is my duty.",
      whyTr: "'Nothing' ve 'my duty' İngilizcede soğuk/resmi kalır; ABD iş kültüründe 'Happy to help' veya 'Anytime' kullanılır.",
    },
  },
  {
    id: "qr-wk-05",
    category: "work-phone",
    level: "A2",
    situationTr: "Online toplantıda sunum yapan iş arkadaşın ekran paylaşımını açtı ve görünüp görünmediğini soruyor.",
    partnerRoleTr: "Sunum Yapan",
    partnerEn: "Alright, let me share my screen real quick. Can everybody see the dashboard?",
    partnerTr: "Tamam, ekranımı hızlıca paylaşayım. Herkes paneli görebiliyor mu?",
    breathGroups: [
      "Alright, let me share my screen real quick.",
      "Can everybody see the dashboard?",
    ],
    recommendedSeconds: 3,
    responses: {
      casual: {
        en: "Yep, we can see it! You're good to go.",
        tr: "Evet, görebiliyoruz! Başlayabilirsin.",
        noteTr: "'You're good to go' her Zoom toplantısında hayat kurtarır.",
      },
      polite: {
        en: "Yes, it just popped up on my screen. Looks clear.",
        tr: "Evet, ekranıma az önce geldi. Net görünüyor.",
        noteTr: "Profesyonel ve net.",
      },
      short: {
        en: "Yep, seeing it now!",
        tr: "Evet, şu an görünüyor!",
        noteTr: "Kısa ve akıcı.",
      },
    },
    acceptedPatterns: [
      "yes I can see it",
      "yep looks good",
      "we can see it",
      "it's up now",
    ],
    trapPatterns: ["your screen came", "screen is coming"],
    turklishTrap: {
      wrongEn: "Yes, your screen came.",
      whyTr: "'Ekranın geldi' birebir çevrilmez; 'Yep, I can see it' veya 'It's up' denir.",
    },
  },
  {
    id: "qr-wk-06",
    category: "work-phone",
    level: "B1",
    situationTr: "Online toplantıda mikrofonun kapalıyken konuşmaya başladın; ekip arkadaşın seni nazikçe uyarıyor.",
    partnerRoleTr: "İş Arkadaşı",
    partnerEn: "Hey, I think you're still on mute!",
    partnerTr: "Selam, sanırım mikrofonun hâlâ kapalı!",
    breathGroups: ["Hey, I think you're still on mute!"],
    recommendedSeconds: 3,
    responses: {
      casual: {
        en: "Classic! Thanks for the heads-up — can you hear me now?",
        tr: "Klasik! Uyardığın için sağ ol — şimdi duyabiliyor musunuz?",
        noteTr: "Hafif espriyle buzları eriten en doğal Amerikan tepkisi.",
      },
      polite: {
        en: "Oh, sorry about that! Let me start that thought over.",
        tr: "Ah, kusura bakmayın! O cümleme baştan başlayayım.",
        noteTr: "Kibar ve akıcı.",
      },
      short: {
        en: "Oops, my bad! Better now?",
        tr: "Ups, benim hatam! Şimdi daha iyi mi?",
        noteTr: "Kısa ve rahat.",
      },
    },
    acceptedPatterns: [
      "sorry about that can you hear me now",
      "oops my bad",
      "thanks for letting me know",
      "sorry I was muted",
    ],
    trapPatterns: ["my sound was closed", "microphone was closed"],
    turklishTrap: {
      wrongEn: "Sorry, my microphone was closed.",
      whyTr: "Kapalı mikrofon için 'closed' değil 'muted' / 'on mute' kullanılır.",
    },
  },
  {
    id: "qr-wk-07",
    category: "work-phone",
    level: "B2",
    situationTr: "Bir toplantıda sana doğrudan teknik bir soru soruldu ama kesin rakam şu an önünde yok.",
    partnerRoleTr: "Yönetici",
    partnerEn: "Do you happen to know the exact renewal date for that vendor contract?",
    partnerTr: "O tedarikçi sözleşmesinin tam yenileme tarihini biliyor musun acaba?",
    breathGroups: ["Do you happen to know the exact renewal date", "for that vendor contract?"],
    recommendedSeconds: 4,
    responses: {
      casual: {
        en: "Not off the top of my head, let me double-check and ping you right after this call.",
        tr: "Şu an aklımda değil, görüşmeden hemen sonra kontrol edip sana yazayım.",
        noteTr: "'off the top of my head' ABD iş dünyasının en doğal kalıplarından biridir.",
      },
      polite: {
        en: "I don't have the exact date in front of me, but I'll verify and follow up by noon.",
        tr: "Kesin tarih şu an önümde yok ama doğrulayıp öğlene kadar dönüş yapacağım.",
        noteTr: "Güven veren, net ve profesyonel.",
      },
      short: {
        en: "Let me double-check and get back to you!",
        tr: "Hemen kontrol edip sana döneyim!",
        noteTr: "Kısa ve çözüm odaklı.",
      },
    },
    acceptedPatterns: [
      "not off the top of my head",
      "let me check and get back to you",
      "I'll double-check and let you know",
      "I don't have it in front of me",
    ],
    trapPatterns: ["it is not in my mind", "I do not know wait"],
    turklishTrap: {
      wrongEn: "It is not in my mind right now.",
      whyTr: "'Aklımda değil' yerine 'Not off the top of my head' veya 'I don't have it in front of me' kullanılır.",
    },
  },
  {
    id: "qr-wk-08",
    category: "work-phone",
    level: "B2",
    situationTr: "Teslim tarihine iki gün kala ek bir özellik isteniyor; kapsamı kibarca bir sonraki sürüme almak istiyorsun.",
    partnerRoleTr: "Paydaş",
    partnerEn: "Hey, any chance we could squeeze a custom CSV export into Friday's release too?",
    partnerTr: "Selam, cuma günkü sürüme özel bir CSV dışa aktarma da sıkıştırma şansımız var mı?",
    breathGroups: [
      "Hey, any chance we could squeeze a custom CSV export",
      "into Friday's release too?",
    ],
    recommendedSeconds: 5,
    responses: {
      casual: {
        en: "Friday's pretty tight already, so let's slot that into next sprint so we don't risk the launch.",
        tr: "Cuma zaten bayağı sıkışık, lansmanı riske atmamak için onu bir sonraki sprint'e alalım.",
        noteTr: "Sert 'hayır' demeden sınırı koruyan harika Amerikan ürün dili.",
      },
      polite: {
        en: "To keep Friday's release stable, I'd recommend prioritizing that first thing Monday.",
        tr: "Cuma sürümünü stabil tutmak için bunu pazartesi ilk iş olarak önceliklendirmeyi öneririm.",
        noteTr: "Yönetici ve müşteri toplantılarında çok güçlü duruş.",
      },
      short: {
        en: "Friday's locked, let's put it first for next week!",
        tr: "Cuma kilitlendi, gelecek haftanın başına koyalım!",
        noteTr: "Kısa, net ve yapıcı.",
      },
    },
    acceptedPatterns: [
      "friday is too tight let's do next week",
      "let's move that to next sprint",
      "we can prioritize that next week",
      "we don't have bandwidth for friday",
    ],
    trapPatterns: ["impossible we cannot do", "no way we have no time"],
    turklishTrap: {
      wrongEn: "Impossible, we have no time.",
      whyTr: "ABD iş kültüründe doğrudan 'Impossible' çatışma yaratır; alternatif zaman sunarak ('Friday's tight, let's slot it into next week') hayır demek çok daha etkilidir.",
    },
  },
  {
    id: "qr-wk-09",
    category: "work-phone",
    level: "B2",
    situationTr: "Ürün toplantısında iş arkadaşın yeni değişikliği pazartesi günü tüm müşterilere açmayı öneriyor; risk gördüğün için kademeli geçiş önermek istiyorsun.",
    partnerRoleTr: "Ürün Müdürü",
    partnerEn: "What do you think — should we roll this out to every customer on Monday?",
    partnerTr: "Ne dersin — bunu pazartesi günü tüm müşterilere açalım mı?",
    breathGroups: ["What do you think —", "should we roll this out to every customer on Monday?"],
    recommendedSeconds: 5,
    responses: {
      casual: {
        en: "I like the direction, though I'd feel safer piloting it with ten percent first.",
        tr: "Yön hoşuma gitti ama önce yüzde onluk kesimde pilot deneme yapmakla kendimi daha güvende hissederim.",
        noteTr: "Önce olumlu yönü teslim edip ('I like the direction, though...') riski paylaşmak Amerikan toplantı kültürünün altın kuralıdır.",
      },
      polite: {
        en: "That makes sense as the goal — could we do a staged rollout Monday and go full width on Wednesday?",
        tr: "Hedef olarak çok mantıklı — pazartesi kademeli çıkış yapıp çarşamba tam açılışa geçebilir miyiz?",
        noteTr: "'staged rollout' (kademeli sürüm çıkışı) yüksek etkili profesyonel ifadedir.",
      },
      short: {
        en: "Love the idea — let's pilot it with ten percent first!",
        tr: "Fikir harika — önce yüzde onla pilot yapalım!",
        noteTr: "Kısa, yapıcı ve kararlı.",
      },
    },
    acceptedPatterns: [
      "let's pilot it with ten percent first",
      "I'd prefer a staged rollout",
      "let's test it with a small group first",
      "I like the direction but let's start small",
    ],
    trapPatterns: ["I disagree that is a bad idea", "no that is very risky and bad"],
    turklishTrap: {
      wrongEn: "I disagree, that is a bad idea.",
      whyTr: "ABD iş toplantılarında doğrudan 'That is a bad idea' savunmaya iter; 'I like the direction, though I'd feel safer piloting it first' ekibi ikna eder.",
    },
  },
  {
    id: "qr-wk-10",
    category: "work-phone",
    level: "B1",
    situationTr: "İş görüşmesinin son beş dakikasına gelindi; görüşmeci senin sormak istediğin bir soru olup olmadığını soruyor.",
    partnerRoleTr: "İşe Alım Yöneticisi",
    partnerEn: "We have about five minutes left — what questions can I answer for you?",
    partnerTr: "Yaklaşık beş dakikamız kaldı — sizin için hangi soruları yanıtlayabilirim?",
    breathGroups: ["We have about five minutes left —", "what questions can I answer for you?"],
    recommendedSeconds: 5,
    responses: {
      casual: {
        en: "I'd love to hear what success looks like for someone in this role during their first ninety days.",
        tr: "Bu roldeki birisi için ilk doksan günde başarının nasıl göründüğünü duymayı çok isterim.",
        noteTr: "ABD mülakatlarında en yüksek puanı getiren stratejik ve gerçekçi soru kalıbı.",
      },
      polite: {
        en: "Thank you — what's the biggest priority the team is hoping to tackle over the next two quarters?",
        tr: "Teşekkürler — ekibin önümüzdeki iki çeyrekte çözmeyi umduğu en büyük öncelik nedir?",
        noteTr: "Stratejik vizyon ve samimi merak gösterir.",
      },
      short: {
        en: "What does a great first ninety days look like?",
        tr: "Harika bir ilk doksan gün nasıl görünür?",
        noteTr: "Kısa, akılda kalıcı, güçlü.",
      },
    },
    acceptedPatterns: [
      "what does success look like in the first ninety days",
      "what is the team's biggest priority",
      "how does the team measure success",
      "what do you enjoy most about working here",
    ],
    trapPatterns: ["no everything is clear thanks", "I have no questions"],
    turklishTrap: {
      wrongEn: "No, I have no questions, everything is clear.",
      whyTr: "ABD mülakatlarında 'sorum yok' demek ilgisizlik olarak algılanır; her zaman rolün ilk 90 günü veya ekip önceliği hakkında 1 soru hazırlayın.",
    },
  },
] as const;

export type QuickResponseFilter = "ALL" | QuickResponseCategoryId;

export function filterQuickResponseCards(
  filter: QuickResponseFilter
): QuickResponseCard[] {
  if (filter === "ALL") return [...QUICK_RESPONSE_CARDS];
  return QUICK_RESPONSE_CARDS.filter((c) => c.category === filter);
}

export interface QuickResponseEvaluation {
  passed: boolean;
  score: number;
  bestRegister: QuickResponseRegister;
  bestMatchEn: string;
  trapDetected: boolean;
}

function normalizeQuickText(text: string): string {
  return text
    .toLowerCase()
    .replace(/[’']/g, "'")
    .replace(/[^a-z0-9'\s-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Kullanıcının 3–5 saniye içinde verdiği cevabı (yazılı veya sesli)
 * hem 3 doğal Amerikan register'ı hem de geçerli kısa ABD kalıpları ile kıyaslar;
 * ayrıca Türkçeden birebir çeviri tuzağını yakalayıp kullanıcıyı özel olarak uyarır.
 */
export function evaluateQuickResponse(
  userInput: string,
  card: QuickResponseCard
): QuickResponseEvaluation {
  const trimmed = userInput.trim();
  if (!trimmed) {
    return {
      passed: false,
      score: 0,
      bestRegister: "casual",
      bestMatchEn: card.responses.casual.en,
      trapDetected: false,
    };
  }

  const normalizedInput = normalizeQuickText(trimmed);

  const registers: readonly QuickResponseRegister[] = [
    "casual",
    "polite",
    "short",
  ];
  let bestRegister: QuickResponseRegister = "casual";
  let bestRegisterScore = -1;
  for (const reg of registers) {
    const res = evaluateSpokenSentence(card.responses[reg].en, trimmed);
    if (res.score > bestRegisterScore) {
      bestRegisterScore = res.score;
      bestRegister = reg;
    }
  }

  let bestAcceptedScore = 0;
  for (const pat of card.acceptedPatterns ?? []) {
    const normPat = normalizeQuickText(pat);
    if (
      normalizedInput === normPat ||
      (normPat.length >= 6 && normalizedInput.includes(normPat))
    ) {
      bestAcceptedScore = Math.max(bestAcceptedScore, 92);
    } else {
      const res = evaluateSpokenSentence(pat, trimmed);
      bestAcceptedScore = Math.max(bestAcceptedScore, res.score);
    }
  }

  // Turklish tuzak kontrolü: yanlış çeviriye çok yakınsa veya tuzak kalıbı içeriyorsa
  const trapEval = evaluateSpokenSentence(card.turklishTrap.wrongEn, trimmed);
  const hitTrapPattern = (card.trapPatterns ?? []).some((tp) => {
    const normTp = normalizeQuickText(tp);
    return normTp.length >= 4 && normalizedInput.includes(normTp);
  });

  const bestScore = Math.max(0, bestRegisterScore, bestAcceptedScore);
  const trapDetected =
    (hitTrapPattern || trapEval.score >= 78) && bestScore < 85;

  if (trapDetected) {
    return {
      passed: false,
      score: Math.min(45, bestScore),
      bestRegister,
      bestMatchEn: card.responses[bestRegister].en,
      trapDetected: true,
    };
  }

  return {
    passed: bestScore >= 55,
    score: bestScore,
    bestRegister,
    bestMatchEn: card.responses[bestRegister].en,
    trapDetected: false,
  };
}

// ---------------------------------------------------------------------------
// Kalıcı İlerleme Depolaması (localStorage)
// ---------------------------------------------------------------------------

export const QUICK_RESPONSE_STORAGE_KEY = "ingilizce:quick-response:v1";

export interface QuickResponseRecord {
  practicedCount: number;
  bestScore: number | null;
  completed: boolean;
  updatedAt: number;
}

export interface QuickResponseProgressSnapshot {
  version: 1;
  records: Record<string, QuickResponseRecord>;
}

export interface QuickResponseStats {
  total: number;
  completedCount: number;
  practicedCount: number;
  avgBestScore: number | null;
}

const listeners = new Set<() => void>();

function notifyQuickResponse(): void {
  for (const fn of listeners) {
    try {
      fn();
    } catch {
      // Sessiz geç.
    }
  }
}

export function subscribeQuickResponseProgress(fn: () => void): () => void {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

export function createEmptyQuickResponseProgress(): QuickResponseProgressSnapshot {
  return { version: 1, records: {} };
}

export function sanitizeQuickResponseProgress(
  raw: unknown
): QuickResponseProgressSnapshot {
  if (!raw || typeof raw !== "object") return createEmptyQuickResponseProgress();
  const obj = raw as Record<string, unknown>;
  const rawRecords =
    obj.records && typeof obj.records === "object"
      ? (obj.records as Record<string, unknown>)
      : {};
  const records: Record<string, QuickResponseRecord> = {};
  for (const [id, val] of Object.entries(rawRecords)) {
    if (!id || !val || typeof val !== "object") continue;
    const r = val as Record<string, unknown>;
    records[id] = {
      practicedCount:
        typeof r.practicedCount === "number" && r.practicedCount > 0
          ? Math.floor(r.practicedCount)
          : 0,
      bestScore:
        typeof r.bestScore === "number" && Number.isFinite(r.bestScore)
          ? Math.max(0, Math.min(100, Math.round(r.bestScore)))
          : null,
      completed: Boolean(r.completed),
      updatedAt:
        typeof r.updatedAt === "number" && Number.isFinite(r.updatedAt)
          ? r.updatedAt
          : 0,
    };
  }
  return { version: 1, records };
}

export function loadQuickResponseProgress(): QuickResponseProgressSnapshot {
  if (typeof window === "undefined") return createEmptyQuickResponseProgress();
  try {
    const raw = window.localStorage.getItem(QUICK_RESPONSE_STORAGE_KEY);
    if (!raw) return createEmptyQuickResponseProgress();
    return sanitizeQuickResponseProgress(JSON.parse(raw));
  } catch {
    return createEmptyQuickResponseProgress();
  }
}

export function saveQuickResponseProgress(
  snapshot: QuickResponseProgressSnapshot
): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      QUICK_RESPONSE_STORAGE_KEY,
      JSON.stringify(snapshot)
    );
  } catch {
    // Sessiz geç.
  }
  notifyQuickResponse();
}

export function recordQuickResponsePractice(
  cardId: string,
  score: number | null = null,
  now = Date.now()
): QuickResponseProgressSnapshot {
  const prev = loadQuickResponseProgress();
  const existing = prev.records[cardId] ?? {
    practicedCount: 0,
    bestScore: null,
    completed: false,
    updatedAt: 0,
  };
  const cleanScore =
    typeof score === "number" && Number.isFinite(score)
      ? Math.max(0, Math.min(100, Math.round(score)))
      : null;
  const bestScore =
    cleanScore !== null
      ? existing.bestScore !== null
        ? Math.max(existing.bestScore, cleanScore)
        : cleanScore
      : existing.bestScore;

  const next: QuickResponseProgressSnapshot = {
    version: 1,
    records: {
      ...prev.records,
      [cardId]: {
        practicedCount: existing.practicedCount + 1,
        bestScore,
        completed:
          existing.completed || cleanScore === null || cleanScore >= 55,
        updatedAt: now,
      },
    },
  };
  saveQuickResponseProgress(next);
  return next;
}

export function resetQuickResponseProgress(): void {
  if (typeof window !== "undefined") {
    try {
      window.localStorage.removeItem(QUICK_RESPONSE_STORAGE_KEY);
    } catch {
      // Sessiz geç.
    }
  }
  notifyQuickResponse();
}

export function computeQuickResponseStats(
  snapshot: QuickResponseProgressSnapshot,
  cards: readonly QuickResponseCard[] = QUICK_RESPONSE_CARDS
): QuickResponseStats {
  let completedCount = 0;
  let practicedCount = 0;
  let scoreSum = 0;
  let scoreCount = 0;
  for (const c of cards) {
    const rec = snapshot.records[c.id];
    if (!rec) continue;
    if (rec.completed) completedCount += 1;
    if (rec.practicedCount > 0) practicedCount += 1;
    if (rec.bestScore !== null) {
      scoreSum += rec.bestScore;
      scoreCount += 1;
    }
  }
  return {
    total: cards.length,
    completedCount,
    practicedCount,
    avgBestScore: scoreCount > 0 ? Math.round(scoreSum / scoreCount) : null,
  };
}
