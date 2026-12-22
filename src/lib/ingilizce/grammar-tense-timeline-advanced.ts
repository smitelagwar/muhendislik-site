/**
 * İnteraktif Zaman Çizelgesi — Gelişmiş (B2–C2) Çok Cümlecikli US English Örnekler
 * ve Gerçek Olumlu / Olumsuz / Soru Cümle Dönüşümleri.
 *
 * 8 senaryo × 12 zaman = 96 Temel + 96 İleri (192 ana örnek) + tüm olumsuz & soru dönüşümleri.
 * Tamamı %100 Amerikan İngilizcesi (US English) standardında ve doğal Türkçe çevirilidir.
 */

import {
  TENSE_GUIDANCE,
  TENSE_SCENARIOS,
  type BlueprintSlotRole,
  type TenseComplexity,
  type TenseId,
  type TensePolarity,
  type TimelineBlueprintSlot,
} from "./grammar-tense-timeline";

export interface PolaritySentenceForm {
  en: string;
  tr: string;
  highlight: string;
}

export interface AdvancedTenseExample {
  en: string;
  tr: string;
  highlight: string;
  /** Yan cümlecik veya zaman çıpası (ör. "By the time the client joined the call,") */
  anchorClauseEn: string;
  /** Diyagram çıpa iğnesi için kısa Türkçe etiket */
  anchorLabelTr: string;
  timeContextTr: string;
  negative: PolaritySentenceForm;
  question: PolaritySentenceForm;
  /** Karmaşık cümlenin adım adım mimari blokları */
  slots: TimelineBlueprintSlot[];
}

export interface CorePolaritySet {
  negative: PolaritySentenceForm;
  question: PolaritySentenceForm;
}

export interface ResolvedTimelineSentenceView {
  en: string;
  tr: string;
  highlight: string;
  anchorClauseEn?: string;
  anchorLabelTr?: string;
  timeContextTr: string;
  formula: string;
  howToTr: string;
  slots: TimelineBlueprintSlot[];
}

function slot(
  role: BlueprintSlotRole,
  labelTr: string,
  token: string
): TimelineBlueprintSlot {
  return { role, labelTr, token };
}

/**
 * 8 Senaryo × 12 Zaman için Temel (A1–B1) cümlelerin doğal Olumsuz & Soru karşılıkları.
 */
export const CORE_SCENARIO_POLARITIES: Record<
  string,
  Record<TenseId, CorePolaritySet>
> = {
  work: {
    "past-simple": {
      negative: {
        en: "I didn't write the quarterly report yesterday.",
        tr: "Üç aylık raporu dün yazmadım.",
        highlight: "didn't write",
      },
      question: {
        en: "Did you write the quarterly report yesterday?",
        tr: "Üç aylık raporu dün yazdın mı?",
        highlight: "Did...write",
      },
    },
    "past-continuous": {
      negative: {
        en: "I wasn't writing the report when the power went out.",
        tr: "Elektrik kesildiğinde raporu yazmıyordum.",
        highlight: "wasn't writing",
      },
      question: {
        en: "Were you writing the report when the power went out?",
        tr: "Elektrik kesildiğinde raporu yazıyor muydun?",
        highlight: "Were...writing",
      },
    },
    "past-perfect": {
      negative: {
        en: "I hadn't written the report before the manager called.",
        tr: "Müdür aramadan önce raporu henüz yazmamıştım.",
        highlight: "hadn't written",
      },
      question: {
        en: "Had you already written the report before the manager called?",
        tr: "Müdür aramadan önce raporu çoktan yazmış mıydın?",
        highlight: "Had...written",
      },
    },
    "past-perfect-continuous": {
      negative: {
        en: "I hadn't been writing the report for long before I took a break.",
        tr: "Mola vermeden önce raporu çok uzun süredir yazmıyordum.",
        highlight: "hadn't been writing",
      },
      question: {
        en: "Had you been writing the report for four hours before you took a break?",
        tr: "Mola vermeden önce dört saattir raporu mu yazıyordun?",
        highlight: "Had...been writing",
      },
    },
    "present-simple": {
      negative: {
        en: "I don't write a progress report every Friday.",
        tr: "Her cuma ilerleme raporu yazmam.",
        highlight: "don't write",
      },
      question: {
        en: "Do you write a progress report every Friday?",
        tr: "Her cuma bir ilerleme raporu yazar mısın?",
        highlight: "Do...write",
      },
    },
    "present-continuous": {
      negative: {
        en: "I'm not writing the final section of the report right now.",
        tr: "Şu anda raporun son bölümünü yazmıyorum.",
        highlight: "I'm not writing",
      },
      question: {
        en: "Are you writing the final section of the report right now?",
        tr: "Şu anda raporun son bölümünü mü yazıyorsun?",
        highlight: "Are...writing",
      },
    },
    "present-perfect": {
      negative: {
        en: "I haven't written the report yet, so hold off on the review.",
        tr: "Raporu henüz yazmadım, o yüzden incelemeyi beklet.",
        highlight: "haven't written",
      },
      question: {
        en: "Have you written the report yet?",
        tr: "Raporu henüz yazdın mı?",
        highlight: "Have...written",
      },
    },
    "present-perfect-continuous": {
      negative: {
        en: "I haven't been writing this report since nine — I just started.",
        tr: "Bu raporu dokuzdan beri yazmıyorum — yeni başladım.",
        highlight: "haven't been writing",
      },
      question: {
        en: "Have you been writing this report since nine o'clock?",
        tr: "Saat dokuzdan beri bu raporu mu yazıyorsun?",
        highlight: "Have...been writing",
      },
    },
    "future-simple": {
      negative: {
        en: "I won't write the summary until after the team meeting.",
        tr: "Ekip toplantısından sonrasına kadar özeti yazmayacağım.",
        highlight: "won't write",
      },
      question: {
        en: "Will you write the summary right after lunch?",
        tr: "Özeti öğle yemeğinden hemen sonra yazacak mısın?",
        highlight: "Will...write",
      },
    },
    "future-continuous": {
      negative: {
        en: "At three o'clock tomorrow, I won't be writing the client report.",
        tr: "Yarın saat üçte müşteri raporunu yazıyor olmayacağım.",
        highlight: "won't be writing",
      },
      question: {
        en: "Will you be writing the client report at three o'clock tomorrow?",
        tr: "Yarın saat üçte müşteri raporunu yazıyor olacak mısın?",
        highlight: "Will...be writing",
      },
    },
    "future-perfect": {
      negative: {
        en: "I won't have written the entire report by Friday afternoon.",
        tr: "Cuma öğleden sonraya kadar tüm raporu bitirmiş olmayacağım.",
        highlight: "won't have written",
      },
      question: {
        en: "Will you have written the entire report by Friday afternoon?",
        tr: "Cuma öğleden sonraya kadar tüm raporu yazmış olacak mısın?",
        highlight: "Will...have written",
      },
    },
    "future-perfect-continuous": {
      negative: {
        en: "By six o'clock, I won't have been writing reports for eight hours.",
        tr: "Saat altıda sekiz saattir rapor yazıyor olmayacağım.",
        highlight: "won't have been writing",
      },
      question: {
        en: "By six o'clock, will you have been writing reports for eight hours straight?",
        tr: "Saat altıda aralıksız sekiz saattir rapor yazıyor olacak mısın?",
        highlight: "will...have been writing",
      },
    },
  },
  travel: {
    "past-simple": {
      negative: {
        en: "She didn't live in Berlin before moving to Austin.",
        tr: "Austin'e taşınmadan önce Berlin'de yaşamadı.",
        highlight: "didn't live",
      },
      question: {
        en: "Did she live in Berlin for three years before moving back?",
        tr: "Geri dönmeden önce üç yıl Berlin'de mi yaşadı?",
        highlight: "Did...live",
      },
    },
    "past-continuous": {
      negative: {
        en: "She wasn't living in Berlin when she met her business partner.",
        tr: "İş ortağıyla tanıştığında Berlin'de yaşamıyordu.",
        highlight: "wasn't living",
      },
      question: {
        en: "Was she living in Berlin when she met her business partner?",
        tr: "İş ortağıyla tanıştığında Berlin'de mi yaşıyordu?",
        highlight: "Was...living",
      },
    },
    "past-perfect": {
      negative: {
        en: "She hadn't lived abroad before she settled in Berlin.",
        tr: "Berlin'e yerleşmeden önce hiç yurt dışında yaşamamıştı.",
        highlight: "hadn't lived",
      },
      question: {
        en: "Had she lived in two other capitals before she settled in Berlin?",
        tr: "Berlin'e yerleşmeden önce iki başka başkentte yaşamış mıydı?",
        highlight: "Had...lived",
      },
    },
    "past-perfect-continuous": {
      negative: {
        en: "She hadn't been living in Berlin for long when she opened her studio.",
        tr: "Stüdyosunu açtığında Berlin'de uzun süredir yaşamıyordu.",
        highlight: "hadn't been living",
      },
      question: {
        en: "Had she been living in Berlin for five years when she opened her studio?",
        tr: "Stüdyosunu açtığında beş yıldır Berlin'de mi yaşıyordu?",
        highlight: "Had...been living",
      },
    },
    "present-simple": {
      negative: {
        en: "She doesn't live in downtown Berlin anymore.",
        tr: "Artık Berlin'in şehir merkezinde yaşamıyor.",
        highlight: "doesn't live",
      },
      question: {
        en: "Does she live in a quiet neighborhood in Berlin?",
        tr: "Berlin'in sakin bir mahallesinde mi yaşıyor?",
        highlight: "Does...live",
      },
    },
    "present-continuous": {
      negative: {
        en: "She isn't living with her cousin this month.",
        tr: "Bu ay kuzeniyle kalmıyor.",
        highlight: "isn't living",
      },
      question: {
        en: "Is she living with her cousin in Berlin this month?",
        tr: "Bu ay Berlin'de kuzeniyle mi kalıyor?",
        highlight: "Is...living",
      },
    },
    "present-perfect": {
      negative: {
        en: "She hasn't lived in Berlin since 2021.",
        tr: "2021'den beri Berlin'de yaşamıyor.",
        highlight: "hasn't lived",
      },
      question: {
        en: "Has she lived in Berlin since 2021?",
        tr: "2021'den beri Berlin'de mi yaşıyor?",
        highlight: "Has...lived",
      },
    },
    "present-perfect-continuous": {
      negative: {
        en: "She hasn't been living in Berlin for four years — only two.",
        tr: "Dört yıldır Berlin'de yaşamıyor — sadece iki yıldır.",
        highlight: "hasn't been living",
      },
      question: {
        en: "Has she been living in Berlin for four years?",
        tr: "Dört yıldır Berlin'de mi yaşıyor?",
        highlight: "Has...been living",
      },
    },
    "future-simple": {
      negative: {
        en: "She won't live in Berlin after graduation.",
        tr: "Mezuniyetten sonra Berlin'de yaşamayacak.",
        highlight: "won't live",
      },
      question: {
        en: "Will she live in Berlin after graduation?",
        tr: "Mezuniyetten sonra Berlin'de mi yaşayacak?",
        highlight: "Will...live",
      },
    },
    "future-continuous": {
      negative: {
        en: "This time next year, she won't be living near the river.",
        tr: "Gelecek yıl bu vakitlerde nehir kenarında yaşıyor olmayacak.",
        highlight: "won't be living",
      },
      question: {
        en: "Will she be living near the river in Berlin this time next year?",
        tr: "Gelecek yıl bu vakitlerde Berlin'de nehir kenarında yaşıyor olacak mı?",
        highlight: "Will...be living",
      },
    },
    "future-perfect": {
      negative: {
        en: "By October, she won't have lived in four countries yet.",
        tr: "Ekim ayına kadar henüz dört ülkede yaşamış olmayacak.",
        highlight: "won't have lived",
      },
      question: {
        en: "By October, will she have lived in four different countries?",
        tr: "Ekim ayına gelindiğinde dört farklı ülkede yaşamış olacak mı?",
        highlight: "will...have lived",
      },
    },
    "future-perfect-continuous": {
      negative: {
        en: "By next spring, she won't have been living in Berlin for a full decade.",
        tr: "Gelecek baharda tam on yıldır Berlin'de yaşıyor olmayacak.",
        highlight: "won't have been living",
      },
      question: {
        en: "By next spring, will she have been living in Berlin for a full decade?",
        tr: "Gelecek baharda tam on yıldır Berlin'de yaşıyor olacak mı?",
        highlight: "will...have been living",
      },
    },
  },
  study: {
    "past-simple": {
      negative: {
        en: "We didn't practice spoken English last night.",
        tr: "Dün gece konuşma İngilizcesi çalışmadık.",
        highlight: "didn't practice",
      },
      question: {
        en: "Did you practice spoken English for forty minutes last night?",
        tr: "Dün gece kırk dakika konuşma İngilizcesi çalıştınız mı?",
        highlight: "Did...practice",
      },
    },
    "past-continuous": {
      negative: {
        en: "We weren't practicing dialogues when the teacher walked in.",
        tr: "Öğretmen içeri girdiğinde diyalog çalışmıyorduk.",
        highlight: "weren't practicing",
      },
      question: {
        en: "Were you practicing English dialogues when the teacher walked in?",
        tr: "Öğretmen içeri girdiğinde İngilizce diyalog mu çalışıyordunuz?",
        highlight: "Were...practicing",
      },
    },
    "past-perfect": {
      negative: {
        en: "He hadn't practiced his speech before the interview started.",
        tr: "Mülakat başlamadan önce konuşmasını prova etmemişti.",
        highlight: "hadn't practiced",
      },
      question: {
        en: "Had he practiced his speech ten times before the interview started?",
        tr: "Mülakat başlamadan önce konuşmasını on kez prova etmiş miydi?",
        highlight: "Had...practiced",
      },
    },
    "past-perfect-continuous": {
      negative: {
        en: "He hadn't been practicing English for long before moving to Seattle.",
        tr: "Seattle'a taşınmadan önce uzun süredir İngilizce çalışmıyordu.",
        highlight: "hadn't been practicing",
      },
      question: {
        en: "Had he been practicing English for two years before he moved to Seattle?",
        tr: "Seattle'a taşınmadan önce iki yıldır İngilizce mi çalışıyordu?",
        highlight: "Had...been practicing",
      },
    },
    "present-simple": {
      negative: {
        en: "I don't practice pronunciation on Sundays.",
        tr: "Pazar günleri telaffuz çalışmam.",
        highlight: "don't practice",
      },
      question: {
        en: "Do you practice pronunciation for fifteen minutes every morning?",
        tr: "Her sabah on beş dakika telaffuz çalışır mısın?",
        highlight: "Do...practice",
      },
    },
    "present-continuous": {
      negative: {
        en: "I'm not practicing conditional sentences at the moment.",
        tr: "Şu anda koşul cümleleri çalışmıyorum.",
        highlight: "I'm not practicing",
      },
      question: {
        en: "Are you practicing conditional sentences at the moment?",
        tr: "Şu anda koşul cümleleri mi çalışıyorsun?",
        highlight: "Are...practicing",
      },
    },
    "present-perfect": {
      negative: {
        en: "I haven't practiced all twelve tenses yet this week.",
        tr: "Bu hafta henüz on iki zamanın tamamını çalışmadım.",
        highlight: "haven't practiced",
      },
      question: {
        en: "Have you practiced all twelve tenses this week?",
        tr: "Bu hafta on iki zamanın tamamını çalıştın mı?",
        highlight: "Have...practiced",
      },
    },
    "present-perfect-continuous": {
      negative: {
        en: "I haven't been practicing every day since January.",
        tr: "Ocaktan beri her gün çalışmıyorum.",
        highlight: "haven't been practicing",
      },
      question: {
        en: "Have you been practicing English every day since January?",
        tr: "Ocaktan beri her gün İngilizce mi çalışıyorsun?",
        highlight: "Have...been practicing",
      },
    },
    "future-simple": {
      negative: {
        en: "I won't practice those tricky phrases alone tonight.",
        tr: "Bu akşam o zor kalıpları tek başıma çalışmayacağım.",
        highlight: "won't practice",
      },
      question: {
        en: "Will you practice those tricky phrases with me tonight?",
        tr: "Bu akşam o zor kalıpları benimle çalışacak mısın?",
        highlight: "Will...practice",
      },
    },
    "future-continuous": {
      negative: {
        en: "At eight tonight, I won't be practicing listening exercises.",
        tr: "Bu akşam sekizde dinleme alıştırmaları yapıyor olmayacağım.",
        highlight: "won't be practicing",
      },
      question: {
        en: "Will you be practicing listening exercises at eight tonight?",
        tr: "Bu akşam sekizde dinleme alıştırmaları yapıyor olacak mısın?",
        highlight: "Will...be practicing",
      },
    },
    "future-perfect": {
      negative: {
        en: "By the end of the month, I won't have practiced three hundred sentences.",
        tr: "Ay sonuna kadar üç yüz cümle çalışmış olmayacağım.",
        highlight: "won't have practiced",
      },
      question: {
        en: "By the end of the month, will you have practiced over three hundred sentences?",
        tr: "Ay sonuna kadar üç yüzden fazla cümle çalışmış olacak mısın?",
        highlight: "will...have practiced",
      },
    },
    "future-perfect-continuous": {
      negative: {
        en: "By December, I won't have been practicing daily for a whole year.",
        tr: "Aralıkta tam bir yıldır her gün çalışıyor olmayacağım.",
        highlight: "won't have been practicing",
      },
      question: {
        en: "By December, will you have been practicing daily for a whole year?",
        tr: "Aralıkta tam bir yıldır her gün çalışıyor olacak mısın?",
        highlight: "will...have been practicing",
      },
    },
  },
  coffee: {
    "past-simple": {
      negative: {
        en: "We didn't wait at the corner café for twenty minutes.",
        tr: "Köşedeki kafede yirmi dakika beklemedik.",
        highlight: "didn't wait",
      },
      question: {
        en: "Did you wait at the corner café for twenty minutes?",
        tr: "Köşedeki kafede yirmi dakika mı beklediniz?",
        highlight: "Did...wait",
      },
    },
    "past-continuous": {
      negative: {
        en: "I wasn't waiting for my coffee when I noticed an old friend.",
        tr: "Eski bir arkadaşımı fark ettiğimde kahvemi beklemiyordum.",
        highlight: "wasn't waiting",
      },
      question: {
        en: "Were you waiting for your coffee when you noticed an old friend?",
        tr: "Eski arkadaşını fark ettiğinde kahveni mi bekliyordun?",
        highlight: "Were...waiting",
      },
    },
    "past-perfect": {
      negative: {
        en: "She hadn't ordered the coffees yet before I arrived.",
        tr: "Ben varmadan önce kahveleri henüz sipariş etmemişti.",
        highlight: "hadn't ordered",
      },
      question: {
        en: "Had she already ordered two coffees before you arrived?",
        tr: "Sen varmadan önce çoktan iki kahve sipariş etmiş miydi?",
        highlight: "Had...ordered",
      },
    },
    "past-perfect-continuous": {
      negative: {
        en: "They hadn't been waiting long when the train pulled in.",
        tr: "Tren geldiğinde uzun süredir beklemiyorlardı.",
        highlight: "hadn't been waiting",
      },
      question: {
        en: "Had they been waiting for half an hour when the train finally pulled in?",
        tr: "Tren sonunda geldiğinde yarım saattir mi bekliyorlardı?",
        highlight: "Had...been waiting",
      },
    },
    "present-simple": {
      negative: {
        en: "He doesn't drink black coffee before work.",
        tr: "İşten önce sade kahve içmez.",
        highlight: "doesn't drink",
      },
      question: {
        en: "Does he always drink a black coffee before work?",
        tr: "İşten önce her zaman sade kahve içer mi?",
        highlight: "Does...drink",
      },
    },
    "present-continuous": {
      negative: {
        en: "I'm not waiting outside the café anymore — I went inside.",
        tr: "Artık kafenin dışında beklemiyorum — içeri geçtim.",
        highlight: "I'm not waiting",
      },
      question: {
        en: "Are you waiting for me right outside the café?",
        tr: "Tam kafenin dışında beni mi bekliyorsun?",
        highlight: "Are...waiting",
      },
    },
    "present-perfect": {
      negative: {
        en: "I haven't had any coffee yet today.",
        tr: "Bugün henüz hiç kahve içmedim.",
        highlight: "haven't had",
      },
      question: {
        en: "Have you already had two cups of coffee today?",
        tr: "Bugün şimdiden iki fincan kahve içtin mi?",
        highlight: "Have...had",
      },
    },
    "present-perfect-continuous": {
      negative: {
        en: "I haven't been waiting here for twenty minutes — only five.",
        tr: "Yirmi dakikadır burada beklemiyorum — sadece beş dakikadır.",
        highlight: "haven't been waiting",
      },
      question: {
        en: "Have you been waiting here for twenty minutes?",
        tr: "Yirmi dakikadır burada mı bekliyorsun?",
        highlight: "Have...been waiting",
      },
    },
    "future-simple": {
      negative: {
        en: "I won't wait by the side door — I'll be at the main entrance.",
        tr: "Yan kapıda beklemeyeceğim — ana girişte olacağım.",
        highlight: "won't wait",
      },
      question: {
        en: "Will you wait for me by the main entrance?",
        tr: "Beni ana girişin yanında bekleyecek misin?",
        highlight: "Will...wait",
      },
    },
    "future-continuous": {
      negative: {
        en: "When your bus arrives, I won't be waiting across the street.",
        tr: "Otobüsün geldiğinde caddenin karşısında bekliyor olmayacağım.",
        highlight: "won't be waiting",
      },
      question: {
        en: "Will you be waiting across the street when my bus arrives?",
        tr: "Otobüsüm geldiğinde caddenin karşısında bekliyor olacak mısın?",
        highlight: "Will...be waiting",
      },
    },
    "future-perfect": {
      negative: {
        en: "By the time you finish, the café won't have closed yet.",
        tr: "Sen bitirdiğinde kafe henüz kapanmış olmayacak.",
        highlight: "won't have closed",
      },
      question: {
        en: "Will the café have closed by the time we finish?",
        tr: "Biz bitirdiğimizde kafe kapanmış olacak mı?",
        highlight: "Will...have closed",
      },
    },
    "future-perfect-continuous": {
      negative: {
        en: "In ten minutes, we won't have been waiting for an hour yet.",
        tr: "On dakika sonra henüz bir saattir bekliyor olmayacağız.",
        highlight: "won't have been waiting",
      },
      question: {
        en: "In ten minutes, will we have been waiting for over an hour?",
        tr: "On dakika sonra bir saatten fazladır bekliyor olacak mıyız?",
        highlight: "will...have been waiting",
      },
    },
  },
  rain: {
    "past-simple": {
      negative: {
        en: "It didn't rain at all yesterday afternoon.",
        tr: "Dün öğleden sonra hiç yağmur yağmadı.",
        highlight: "didn't rain",
      },
      question: {
        en: "Did it rain heavily all afternoon yesterday?",
        tr: "Dün bütün öğleden sonra şiddetli yağmur yağdı mı?",
        highlight: "Did...rain",
      },
    },
    "past-continuous": {
      negative: {
        en: "It wasn't raining anymore when we stepped out of the theater.",
        tr: "Tiyatrodan çıktığımızda artık yağmur yağmıyordu.",
        highlight: "wasn't raining",
      },
      question: {
        en: "Was it still raining when you stepped out of the theater?",
        tr: "Tiyatrodan çıktığınızda hâlâ yağmur yağıyor muydu?",
        highlight: "Was...raining",
      },
    },
    "past-perfect": {
      negative: {
        en: "The rain hadn't stopped by the time we reached the coast.",
        tr: "Sahile ulaştığımızda yağmur henüz durmamıştı.",
        highlight: "hadn't stopped",
      },
      question: {
        en: "Had the rain stopped by the time you reached the coast?",
        tr: "Sahile ulaştığınızda yağmur durmuş muydu?",
        highlight: "Had...stopped",
      },
    },
    "past-perfect-continuous": {
      negative: {
        en: "It hadn't been raining for days, so the trails stayed dry.",
        tr: "Günlerdir yağmur yağmıyordu, bu yüzden patikalar kuru kaldı.",
        highlight: "hadn't been raining",
      },
      question: {
        en: "Had it been raining for days before the streets flooded?",
        tr: "Sokaklar su altında kalmadan önce günlerdir yağmur mu yağıyordu?",
        highlight: "Had...been raining",
      },
    },
    "present-simple": {
      negative: {
        en: "It doesn't rain much here in August.",
        tr: "Burada ağustosta pek yağmur yağmaz.",
        highlight: "doesn't rain",
      },
      question: {
        en: "Does it ever rain here in August?",
        tr: "Burada ağustosta hiç yağmur yağar mı?",
        highlight: "Does...rain",
      },
    },
    "present-continuous": {
      negative: {
        en: "It isn't pouring outside right now — it's just drizzling.",
        tr: "Şu an dışarıda sağanak yağmıyor — sadece çiseliyor.",
        highlight: "isn't pouring",
      },
      question: {
        en: "Is it pouring outside right now?",
        tr: "Şu an dışarıda bardaktan boşanırcasına mı yağıyor?",
        highlight: "Is...pouring",
      },
    },
    "present-perfect": {
      negative: {
        en: "It hasn't rained at all this week, so the lawn is dry.",
        tr: "Bu hafta hiç yağmur yağmadı, bu yüzden çimler kuru.",
        highlight: "hasn't rained",
      },
      question: {
        en: "Has it rained twice already this week?",
        tr: "Bu hafta şimdiden iki kez yağmur yağdı mı?",
        highlight: "Has...rained",
      },
    },
    "present-perfect-continuous": {
      negative: {
        en: "It hasn't been raining nonstop since early morning.",
        tr: "Sabahın erken saatlerinden beri aralıksız yağmıyor.",
        highlight: "hasn't been raining",
      },
      question: {
        en: "Has it been raining nonstop since early morning?",
        tr: "Sabahın erken saatlerinden beri aralıksız mı yağıyor?",
        highlight: "Has...been raining",
      },
    },
    "future-simple": {
      negative: {
        en: "The forecast says it won't rain tomorrow evening.",
        tr: "Hava tahmini yarın akşam yağmur yağmayacağını söylüyor.",
        highlight: "won't rain",
      },
      question: {
        en: "Will it rain tomorrow evening?",
        tr: "Yarın akşam yağmur yağacak mı?",
        highlight: "Will...rain",
      },
    },
    "future-continuous": {
      negative: {
        en: "It won't be raining when we land in Seattle.",
        tr: "Seattle'a indiğimizde yağmur yağıyor olmayacak.",
        highlight: "won't be raining",
      },
      question: {
        en: "Will it still be raining when we land in Seattle?",
        tr: "Seattle'a indiğimizde hâlâ yağmur yağıyor olacak mı?",
        highlight: "Will...be raining",
      },
    },
    "future-perfect": {
      negative: {
        en: "The storm won't have passed by sunrise.",
        tr: "Gün doğumuna kadar fırtına geçmiş olmayacak.",
        highlight: "won't have passed",
      },
      question: {
        en: "Will the storm have passed by sunrise?",
        tr: "Gün doğumuna kadar fırtına geçmiş olacak mı?",
        highlight: "Will...have passed",
      },
    },
    "future-perfect-continuous": {
      negative: {
        en: "By midnight, it won't have been raining for twelve hours.",
        tr: "Gece yarısında on iki saattir yağmur yağıyor olmayacak.",
        highlight: "won't have been raining",
      },
      question: {
        en: "By midnight, will it have been raining for twelve hours straight?",
        tr: "Gece yarısında aralıksız on iki saattir yağmur yağıyor olacak mı?",
        highlight: "will...have been raining",
      },
    },
  },
  book: {
    "past-simple": {
      negative: {
        en: "I didn't read that novel on the flight to Rome.",
        tr: "O romanı Roma uçuşunda okumadım.",
        highlight: "didn't read",
      },
      question: {
        en: "Did you read that novel on the flight to Rome?",
        tr: "O romanı Roma uçuşunda mı okudun?",
        highlight: "Did...read",
      },
    },
    "past-continuous": {
      negative: {
        en: "I wasn't reading the last chapter when the lights dimmed.",
        tr: "Işıklar kısıldığında son bölümü okumuyordum.",
        highlight: "wasn't reading",
      },
      question: {
        en: "Were you reading the last chapter when the lights dimmed?",
        tr: "Işıklar kısıldığında son bölümü mü okuyordun?",
        highlight: "Were...reading",
      },
    },
    "past-perfect": {
      negative: {
        en: "I hadn't read the book before I watched the movie.",
        tr: "Filmi izlemeden önce kitabı okumamıştım.",
        highlight: "hadn't read",
      },
      question: {
        en: "Had you already read the book before you watched the movie?",
        tr: "Filmi izlemeden önce kitabı çoktan okumuş muydun?",
        highlight: "Had...read",
      },
    },
    "past-perfect-continuous": {
      negative: {
        en: "I hadn't been reading for long when my eyes got tired.",
        tr: "Gözlerim yorulduğunda uzun süredir okumuyordum.",
        highlight: "hadn't been reading",
      },
      question: {
        en: "Had you been reading for two hours when your eyes got tired?",
        tr: "Gözlerin yorulduğunda iki saattir mi okuyordun?",
        highlight: "Had...been reading",
      },
    },
    "present-simple": {
      negative: {
        en: "I don't read twenty pages every night.",
        tr: "Her gece yirmi sayfa okumam.",
        highlight: "don't read",
      },
      question: {
        en: "Do you read twenty pages every night before bed?",
        tr: "Her gece uyumadan önce yirmi sayfa okur musun?",
        highlight: "Do...read",
      },
    },
    "present-continuous": {
      negative: {
        en: "I'm not reading a biography these days — I'm reading sci-fi.",
        tr: "Bu aralar biyografi okumuyorum — bilim kurgu okuyorum.",
        highlight: "I'm not reading",
      },
      question: {
        en: "Are you reading a fascinating biography these days?",
        tr: "Bu aralar büyüleyici bir biyografi mi okuyorsun?",
        highlight: "Are...reading",
      },
    },
    "present-perfect": {
      negative: {
        en: "I haven't read three chapters yet today.",
        tr: "Bugün henüz üç bölüm okumadım.",
        highlight: "haven't read",
      },
      question: {
        en: "Have you read three chapters already today?",
        tr: "Bugün şimdiden üç bölüm okudun mu?",
        highlight: "Have...read",
      },
    },
    "present-perfect-continuous": {
      negative: {
        en: "I haven't been reading all afternoon — I took a walk.",
        tr: "Bütün öğleden sonra kitap okumuyorum — yürüyüşe çıktım.",
        highlight: "haven't been reading",
      },
      question: {
        en: "Have you been reading all afternoon without checking your phone?",
        tr: "Bütün öğleden sonra telefonuna bakmadan mı kitap okuyorsun?",
        highlight: "Have...been reading",
      },
    },
    "future-simple": {
      negative: {
        en: "I won't read your draft tonight — I'll review it in the morning.",
        tr: "Taslağını bu akşam okumayacağım — sabah inceleyeceğim.",
        highlight: "won't read",
      },
      question: {
        en: "Will you read my draft carefully tonight?",
        tr: "Taslağımı bu akşam dikkatlice okuyacak mısın?",
        highlight: "Will...read",
      },
    },
    "future-continuous": {
      negative: {
        en: "On Sunday morning, I won't be reading on the balcony.",
        tr: "Pazar sabahı balkonda kitap okuyor olmayacağım.",
        highlight: "won't be reading",
      },
      question: {
        en: "Will you be reading on the balcony on Sunday morning?",
        tr: "Pazar sabahı balkonda kitap okuyor olacak mısın?",
        highlight: "Will...be reading",
      },
    },
    "future-perfect": {
      negative: {
        en: "I won't have read the entire series by the end of summer.",
        tr: "Yaz sonuna kadar tüm seriyi okumuş olmayacağım.",
        highlight: "won't have read",
      },
      question: {
        en: "Will you have read the entire series by the end of summer?",
        tr: "Yaz sonuna kadar tüm seriyi okumuş olacak mısın?",
        highlight: "Will...have read",
      },
    },
    "future-perfect-continuous": {
      negative: {
        en: "By ten o'clock, I won't have been reading for three hours.",
        tr: "Saat onda üç saattir okuyor olmayacağım.",
        highlight: "won't have been reading",
      },
      question: {
        en: "By ten o'clock, will you have been reading for three hours nonstop?",
        tr: "Saat onda aralıksız üç saattir okuyor olacak mısın?",
        highlight: "will...have been reading",
      },
    },
  },
  flight: {
    "past-perfect-continuous": {
      negative: {
        en: "We hadn't been comparing flights for long before we spotted that deal.",
        tr: "O fırsatı yakalamadan önce uzun süredir uçuş karşılaştırmıyorduk.",
        highlight: "hadn't been comparing",
      },
      question: {
        en: "Had you been comparing flights for two hours before you picked one?",
        tr: "Birini seçmeden önce iki saattir uçuşları mı karşılaştırıyordunuz?",
        highlight: "Had...been comparing",
      },
    },
    "past-perfect": {
      negative: {
        en: "We hadn't booked the return flight yet when the hotel confirmed.",
        tr: "Otel onayladığında dönüş uçuşunu henüz ayırtmamıştık.",
        highlight: "hadn't booked",
      },
      question: {
        en: "Had you already booked the return flight before the hotel confirmed?",
        tr: "Otel onaylamadan önce dönüş uçuşunu çoktan ayırtmış mıydınız?",
        highlight: "Had...booked",
      },
    },
    "past-continuous": {
      negative: {
        en: "We weren't booking our tickets yet when the fare dropped.",
        tr: "Fiyat düştüğünde biletlerimizi henüz ayırtmıyorduk.",
        highlight: "weren't booking",
      },
      question: {
        en: "Were you booking your tickets when the fare suddenly dropped?",
        tr: "Fiyat aniden düştüğünde biletlerinizi mi ayırtıyordunuz?",
        highlight: "Were...booking",
      },
    },
    "past-simple": {
      negative: {
        en: "We didn't book a nonstop flight to Denver last night.",
        tr: "Dün gece Denver'a aktarmasız bir uçuş ayırtmadık.",
        highlight: "didn't book",
      },
      question: {
        en: "Did you book a nonstop flight to Denver last night?",
        tr: "Dün gece Denver'a aktarmasız bir uçuş ayırttınız mı?",
        highlight: "Did...book",
      },
    },
    "present-perfect-continuous": {
      negative: {
        en: "We haven't been tracking ticket prices since January.",
        tr: "Ocak ayından beri bilet fiyatlarını takip etmiyoruz.",
        highlight: "haven't been tracking",
      },
      question: {
        en: "Have you been tracking ticket prices since early January?",
        tr: "Ocak başından beri bilet fiyatlarını mı takip ediyorsunuz?",
        highlight: "Have...been tracking",
      },
    },
    "present-perfect": {
      negative: {
        en: "I haven't booked our seats or downloaded the boarding passes yet.",
        tr: "Henüz koltuklarımızı ayırtmadım ve biniş kartlarını indirmedim.",
        highlight: "haven't booked",
      },
      question: {
        en: "Have you booked our seats and downloaded the boarding passes?",
        tr: "Koltuklarımızı ayırtıp biniş kartlarını indirdin mi?",
        highlight: "Have...booked",
      },
    },
    "present-simple": {
      negative: {
        en: "She doesn't book a window seat on red-eye flights.",
        tr: "Gece uçuşlarında cam kenarı koltuk ayırtmaz.",
        highlight: "doesn't book",
      },
      question: {
        en: "Does she always book a window seat on morning flights?",
        tr: "Sabah uçuşlarında her zaman cam kenarı koltuk mu ayırtır?",
        highlight: "Does...book",
      },
    },
    "present-continuous": {
      negative: {
        en: "I am not booking a shuttle right now — I'm checking our gate.",
        tr: "Şu an servis ayırtmıyorum — kapımıza bakıyorum.",
        highlight: "am not booking",
      },
      question: {
        en: "Are you booking a shuttle to the airport right now?",
        tr: "Şu anda havalimanına bir servis mi ayırtıyorsun?",
        highlight: "Are...booking",
      },
    },
    "future-simple": {
      negative: {
        en: "I won't book an earlier flight if the meeting runs late.",
        tr: "Toplantı uzarsa daha erken bir uçuş ayırtmayacağım.",
        highlight: "won't book",
      },
      question: {
        en: "Will you book an earlier flight if the meeting ends early?",
        tr: "Toplantı erken biterse daha erken bir uçuş ayırtacak mısın?",
        highlight: "Will...book",
      },
    },
    "future-continuous": {
      negative: {
        en: "At this time tomorrow, we won't be waiting at security anymore.",
        tr: "Yarın bu saatte artık güvenlikte bekliyor olmayacağız.",
        highlight: "won't be waiting",
      },
      question: {
        en: "Will you be boarding your flight to Boston at this time tomorrow?",
        tr: "Yarın bu saatte Boston uçağınıza biniyor olacak mısınız?",
        highlight: "Will...be boarding",
      },
    },
    "future-perfect": {
      negative: {
        en: "By Friday evening, we won't have booked the rental car yet.",
        tr: "Cuma akşamına kadar kiralık aracı henüz ayırtmış olmayacağız.",
        highlight: "won't have booked",
      },
      question: {
        en: "Will you have booked every hotel along the route by Friday evening?",
        tr: "Cuma akşamına kadar güzergâhtaki her oteli ayırtmış olacak mısınız?",
        highlight: "Will...have booked",
      },
    },
    "future-perfect-continuous": {
      negative: {
        en: "By noon, we won't have been flying for eleven hours yet.",
        tr: "Öğlene kadar henüz on bir saattir uçuyor olmayacağız.",
        highlight: "won't have been flying",
      },
      question: {
        en: "By the time we land, will we have been flying for eleven hours?",
        tr: "İndiğimizde on bir saattir uçuyor olacak mıyız?",
        highlight: "will...have been flying",
      },
    },
  },
  fitness: {
    "past-perfect-continuous": {
      negative: {
        en: "She hadn't been running uphill for long when her knee tightened.",
        tr: "Dizi kasıldığında uzun süredir yokuş yukarı koşmuyordu.",
        highlight: "hadn't been running",
      },
      question: {
        en: "Had she been running uphill for forty minutes before her knee tightened?",
        tr: "Dizi kasılmadan önce kırk dakikadır yokuş yukarı mı koşuyordu?",
        highlight: "Had...been running",
      },
    },
    "past-perfect": {
      negative: {
        en: "He hadn't trained with a coach before he entered his first race.",
        tr: "İlk yarışına katılmadan önce bir antrenörle çalışmamıştı.",
        highlight: "hadn't trained",
      },
      question: {
        en: "Had he trained for months before he entered his first half marathon?",
        tr: "İlk yarı maratonuna katılmadan önce aylarca antrenman yapmış mıydı?",
        highlight: "Had...trained",
      },
    },
    "past-continuous": {
      negative: {
        en: "He wasn't stretching by the track when the coach blew the whistle.",
        tr: "Antrenör düdüğü çaldığında pist kenarında esneme yapmıyordu.",
        highlight: "wasn't stretching",
      },
      question: {
        en: "Was he stretching by the track when the coach blew the whistle?",
        tr: "Antrenör düdüğü çaldığında pist kenarında esneme mi yapıyordu?",
        highlight: "Was...stretching",
      },
    },
    "past-simple": {
      negative: {
        en: "He didn't train with the local running club last spring.",
        tr: "Geçen bahar yerel koşu kulübüyle antrenman yapmadı.",
        highlight: "didn't train",
      },
      question: {
        en: "Did he train with a local running club all spring?",
        tr: "Bütün bahar yerel bir koşu kulübüyle antrenman yaptı mı?",
        highlight: "Did...train",
      },
    },
    "present-perfect-continuous": {
      negative: {
        en: "They haven't been swimming together since October.",
        tr: "Ekimden beri birlikte yüzmüyorlar.",
        highlight: "haven't been swimming",
      },
      question: {
        en: "Have they been swimming together since last October?",
        tr: "Geçen ekimden beri birlikte mi yüzüyorlar?",
        highlight: "Have...been swimming",
      },
    },
    "present-perfect": {
      negative: {
        en: "I haven't completed twelve strength workouts this month yet.",
        tr: "Bu ay henüz on iki güç antrenmanı tamamlamadım.",
        highlight: "haven't completed",
      },
      question: {
        en: "Have you completed twelve strength workouts so far this month?",
        tr: "Bu ay şu ana kadar on iki güç antrenmanı tamamladın mı?",
        highlight: "Have...completed",
      },
    },
    "present-simple": {
      negative: {
        en: "I don't jog around the park when the paths are icy.",
        tr: "Yollar buzlu olduğunda parkın etrafında koşmam.",
        highlight: "don't jog",
      },
      question: {
        en: "Do you jog five miles around the park every Tuesday morning?",
        tr: "Her salı sabahı parkın etrafında beş mil koşar mısın?",
        highlight: "Do...jog",
      },
    },
    "present-continuous": {
      negative: {
        en: "She isn't training for a full marathon this season.",
        tr: "Bu sezon tam maraton için antrenman yapmıyor.",
        highlight: "isn't training",
      },
      question: {
        en: "Is she training for the Chicago marathon this season?",
        tr: "Bu sezon Şikago maratonu için mi antrenman yapıyor?",
        highlight: "Is...training",
      },
    },
    "future-simple": {
      negative: {
        en: "I won't join you at the gym tonight — my legs are sore.",
        tr: "Bu akşam spor salonunda sana katılmayacağım — bacaklarım ağrıyor.",
        highlight: "won't join",
      },
      question: {
        en: "Will you join me at the gym right after work?",
        tr: "İşten hemen sonra spor salonunda bana katılacak mısın?",
        highlight: "Will...join",
      },
    },
    "future-continuous": {
      negative: {
        en: "At seven tomorrow morning, we won't be sleeping in.",
        tr: "Yarın sabah yedide uyuyor olmayacağız.",
        highlight: "won't be sleeping",
      },
      question: {
        en: "Will you be cycling along the river trail at seven tomorrow morning?",
        tr: "Yarın sabah yedide nehir parkurunda bisiklet sürüyor olacak mısınız?",
        highlight: "Will...be cycling",
      },
    },
    "future-perfect": {
      negative: {
        en: "By the end of August, she won't have missed a single session.",
        tr: "Ağustos sonuna kadar tek bir antrenmanı bile kaçırmış olmayacak.",
        highlight: "won't have missed",
      },
      question: {
        en: "Will she have logged over two hundred miles by the end of August?",
        tr: "Ağustos sonuna kadar iki yüz milden fazla koşmuş olacak mı?",
        highlight: "Will...have logged",
      },
    },
    "future-perfect-continuous": {
      negative: {
        en: "By next spring, I won't have been lifting weights for five years yet.",
        tr: "Gelecek baharda henüz beş yıldır ağırlık çalışıyor olmayacağım.",
        highlight: "won't have been lifting",
      },
      question: {
        en: "By next spring, will you have been lifting weights for three full years?",
        tr: "Gelecek baharda tam üç yıldır ağırlık çalışıyor olacak mısın?",
        highlight: "will...have been lifting",
      },
    },
  },
};

/**
 * 8 Senaryo × 12 Zaman = 96 İleri / Karmaşık (B2–C2) Çok Cümlecikli US English Örneği.
 * Her örnek yan zaman çıpası + ana fiil mimarisi + olumsuz/soru dönüşümleri içerir.
 */
export const ADVANCED_TENSE_EXAMPLES: Record<
  string,
  Record<TenseId, AdvancedTenseExample>
> = {
  work: {
    "past-perfect-continuous": {
      en: "Before the board finally approved the budget, the engineering team had been revising the launch roadmap for six straight weeks.",
      tr: "Yönetim kurulu bütçeyi sonunda onaylamadan önce mühendislik ekibi tam altı haftadır lansman yol haritasını güncelliyordu.",
      highlight: "had been revising",
      anchorClauseEn: "Before the board finally approved the budget,",
      anchorLabelTr: "Kurul onayı (V2)",
      timeContextTr:
        "Onay anına gelindiğinde geride kalan 6 haftalık kesintisiz emeği ve baskıyı aynı cümlede bağlar.",
      negative: {
        en: "The engineering team hadn't been revising the launch roadmap for six weeks before the board approved the budget.",
        tr: "Yönetim kurulu bütçeyi onaylamadan önce mühendislik ekibi altı haftadır yol haritasını güncellemiyordu.",
        highlight: "hadn't been revising",
      },
      question: {
        en: "Had the engineering team been revising the launch roadmap for six weeks before the board approved the budget?",
        tr: "Yönetim kurulu bütçeyi onaylamadan önce mühendislik ekibi altı haftadır yol haritasını mı güncelliyordu?",
        highlight: "Had...been revising",
      },
      slots: [
        slot("anchor", "Zaman Çıpası (Past Simple)", "Before the board finally approved the budget,"),
        slot("subject", "Özne", "the engineering team"),
        slot("aux", "Süreç Köprüsü", "had been"),
        slot("verb", "Akış Fiili (V-ing)", "revising"),
        slot("complement", "Nesne + Süre", "the launch roadmap for six straight weeks."),
      ],
    },
    "past-perfect": {
      en: "By the time the client joined the Zoom call, we had already finalized every metric in the quarterly report.",
      tr: "Müşteri Zoom görüşmesine katıldığında üç aylık rapordaki tüm metrikleri çoktan kesinleştirmiştik.",
      highlight: "had already finalized",
      anchorClauseEn: "By the time the client joined the Zoom call,",
      anchorLabelTr: "Müşteri katıldı",
      timeContextTr:
        "İki geçmiş olay arasında 'metrikleri kesinleştirme' işinin görüşme başlamadan önce bittiğini netleştirir.",
      negative: {
        en: "By the time the client joined the Zoom call, we hadn't finalized every metric in the quarterly report yet.",
        tr: "Müşteri Zoom görüşmesine katıldığında üç aylık rapordaki tüm metrikleri henüz kesinleştirmemiştik.",
        highlight: "hadn't finalized",
      },
      question: {
        en: "Had you already finalized every metric in the quarterly report by the time the client joined the call?",
        tr: "Müşteri görüşmeye katıldığında üç aylık rapordaki tüm metrikleri çoktan kesinleştirmiş miydiniz?",
        highlight: "Had...finalized",
      },
      slots: [
        slot("anchor", "2. Olay Çıpası (Past Simple)", "By the time the client joined the Zoom call,"),
        slot("subject", "Özne", "we"),
        slot("aux", "Önceki Geçmiş", "had already"),
        slot("verb", "Fiil (V3)", "finalized"),
        slot("complement", "Nesne", "every metric in the quarterly report."),
      ],
    },
    "past-continuous": {
      en: "We were still cross-checking the revenue projections when the CFO requested an emergency briefing.",
      tr: "CFO acil bir brifing istediğinde gelir tahminlerini hâlâ çapraz kontrol ediyorduk.",
      highlight: "were still cross-checking",
      anchorClauseEn: "when the CFO requested an emergency briefing.",
      anchorLabelTr: "CFO brifing istedi",
      timeContextTr:
        "Uzun süren kontrol sürecinin tam ortasında beklenmedik CFO talebinin sahneyi kestiğini gösterir.",
      negative: {
        en: "We weren't cross-checking the revenue projections anymore when the CFO requested an emergency briefing.",
        tr: "CFO acil brifing istediğinde artık gelir tahminlerini çapraz kontrol etmiyorduk.",
        highlight: "weren't cross-checking",
      },
      question: {
        en: "Were you still cross-checking the revenue projections when the CFO requested an emergency briefing?",
        tr: "CFO acil brifing istediğinde gelir tahminlerini hâlâ çapraz kontrol ediyor muydunuz?",
        highlight: "Were...cross-checking",
      },
      slots: [
        slot("subject", "Özne", "We"),
        slot("aux", "Geçmiş Akış", "were still"),
        slot("verb", "Akış Fiili (V-ing)", "cross-checking"),
        slot("complement", "Nesne", "the revenue projections"),
        slot("anchor", "Kesen Olay (Past Simple)", "when the CFO requested an emergency briefing."),
      ],
    },
    "past-simple": {
      en: "As soon as legal signed off on the numbers, the product team submitted the revised quarterly report.",
      tr: "Hukuk ekibi rakamları onaylar onaylamaz ürün ekibi revize edilmiş üç aylık raporu teslim etti.",
      highlight: "submitted",
      anchorClauseEn: "As soon as legal signed off on the numbers,",
      anchorLabelTr: "Hukuk onayı",
      timeContextTr:
        "Geçmişte peş peşe gerçekleşip kapanan iki net adımı ('onayladı → teslim etti') Past Simple taşır.",
      negative: {
        en: "Even after legal signed off on the numbers, the product team didn't submit the revised report until Monday.",
        tr: "Hukuk ekibi rakamları onayladıktan sonra bile ürün ekibi revize raporu pazartesiye kadar teslim etmedi.",
        highlight: "didn't submit",
      },
      question: {
        en: "Did the product team submit the revised quarterly report as soon as legal signed off?",
        tr: "Hukuk ekibi onay verir vermez ürün ekibi revize edilmiş üç aylık raporu teslim etti mi?",
        highlight: "Did...submit",
      },
      slots: [
        slot("anchor", "Ön Koşul / Zaman", "As soon as legal signed off on the numbers,"),
        slot("subject", "Özne", "the product team"),
        slot("verb", "Ana Fiil (V2)", "submitted"),
        slot("complement", "Nesne", "the revised quarterly report."),
      ],
    },
    "present-perfect-continuous": {
      en: "Our analysts have been refining the Q4 forecast nonstop ever since the new pricing tier rolled out.",
      tr: "Yeni fiyatlandırma paketi devreye girdiğinden beri analistlerimiz 4. çeyrek tahminini aralıksız iyileştiriyor.",
      highlight: "have been refining",
      anchorClauseEn: "ever since the new pricing tier rolled out.",
      anchorLabelTr: "Paket çıktı (başlangıç)",
      timeContextTr:
        "'ever since + Past Simple' başlangıç noktasından bugüne dek hiç durmadan devam eden yoğun süreci anlatır.",
      negative: {
        en: "Our analysts haven't been refining the Q4 forecast since the new pricing tier rolled out.",
        tr: "Yeni fiyatlandırma paketi çıktığından beri analistlerimiz 4. çeyrek tahminini güncellemiyor.",
        highlight: "haven't been refining",
      },
      question: {
        en: "Have the analysts been refining the Q4 forecast nonstop since the new pricing tier rolled out?",
        tr: "Yeni fiyatlandırma paketi çıktığından beri analistler 4. çeyrek tahminini aralıksız mı iyileştiriyor?",
        highlight: "Have...been refining",
      },
      slots: [
        slot("subject", "Özne", "Our analysts"),
        slot("aux", "Süreç Köprüsü", "have been"),
        slot("verb", "Akış Fiili (V-ing)", "refining"),
        slot("complement", "Nesne", "the Q4 forecast nonstop"),
        slot("anchor", "Başlangıç Çıpası", "ever since the new pricing tier rolled out."),
      ],
    },
    "present-perfect": {
      en: "We have just uploaded the audited quarterly report, so the stakeholders can sign off on it immediately.",
      tr: "Denetlenmiş üç aylık raporu az önce yükledik; paydaşlar hemen onay verebilir.",
      highlight: "have just uploaded",
      anchorClauseEn: "so the stakeholders can sign off on it immediately.",
      anchorLabelTr: "Şu an onaya hazır",
      timeContextTr:
        "Az önce biten eylemin ('have just uploaded') tam şu an doğurduğu doğrudan sonucu ('can sign off') bağlar.",
      negative: {
        en: "We haven't uploaded the audited quarterly report yet, so the stakeholders can't sign off on it.",
        tr: "Denetlenmiş üç aylık raporu henüz yüklemedik; bu yüzden paydaşlar onay veremiyor.",
        highlight: "haven't uploaded",
      },
      question: {
        en: "Have you already uploaded the audited quarterly report so the stakeholders can sign off?",
        tr: "Paydaşların onaylayabilmesi için denetlenmiş üç aylık raporu şimdiden yüklediniz mi?",
        highlight: "Have...uploaded",
      },
      slots: [
        slot("subject", "Özne", "We"),
        slot("aux", "have / has", "have just"),
        slot("verb", "Fiil (V3)", "uploaded"),
        slot("complement", "Nesne", "the audited quarterly report,"),
        slot("anchor", "Bugünkü Sonuç", "so the stakeholders can sign off on it immediately."),
      ],
    },
    "present-continuous": {
      en: "While the engineers run final load tests, the design leads are consolidating user feedback into the executive summary.",
      tr: "Mühendisler son yük testlerini çalıştırırken tasarım liderleri kullanıcı geri bildirimlerini yönetici özetinde topluyor.",
      highlight: "are consolidating",
      anchorClauseEn: "While the engineers run final load tests,",
      anchorLabelTr: "Paralel şu an",
      timeContextTr:
        "Tam şu anda ofiste eşzamanlı yürüyen canlı iş akışını göz önünde canlandırır.",
      negative: {
        en: "The design leads aren't consolidating user feedback into the executive summary right now.",
        tr: "Tasarım liderleri şu anda kullanıcı geri bildirimlerini yönetici özetinde toplamıyor.",
        highlight: "aren't consolidating",
      },
      question: {
        en: "Are the design leads consolidating user feedback into the executive summary right now?",
        tr: "Tasarım liderleri şu anda kullanıcı geri bildirimlerini yönetici özetinde mi topluyor?",
        highlight: "Are...consolidating",
      },
      slots: [
        slot("anchor", "Eşzamanlı Bağlam", "While the engineers run final load tests,"),
        slot("subject", "Özne", "the design leads"),
        slot("aux", "am / is / are", "are"),
        slot("verb", "Akış Fiili (V-ing)", "consolidating"),
        slot("complement", "Nesne", "user feedback into the executive summary."),
      ],
    },
    "present-simple": {
      en: "Whenever a major release wraps up, our leads compile a concise post-mortem report for the entire department.",
      tr: "Büyük bir sürüm her tamamlandığında liderlerimiz tüm departman için özlü bir değerlendirme raporu derler.",
      highlight: "compile",
      anchorClauseEn: "Whenever a major release wraps up,",
      anchorLabelTr: "Her sürüm sonunda",
      timeContextTr:
        "'Whenever...' koşuluyla geçmişte, şimdi ve gelecekte hep geçerli kurumsal standart rutini anlatır.",
      negative: {
        en: "Our leads don't compile a full post-mortem report unless a major release wraps up.",
        tr: "Büyük bir sürüm tamamlanmadıkça liderlerimiz kapsamlı değerlendirme raporu derlemez.",
        highlight: "don't compile",
      },
      question: {
        en: "Do your leads compile a post-mortem report whenever a major release wraps up?",
        tr: "Büyük bir sürüm her tamamlandığında liderleriniz değerlendirme raporu derler mi?",
        highlight: "Do...compile",
      },
      slots: [
        slot("anchor", "Tekrar Koşulu", "Whenever a major release wraps up,"),
        slot("subject", "Özne", "our leads"),
        slot("verb", "Ana Fiil (V1)", "compile"),
        slot("complement", "Nesne", "a concise post-mortem report for the entire department."),
      ],
    },
    "future-simple": {
      en: "Once legal clears the wording, I will circulate the finalized brief to all regional directors.",
      tr: "Hukuk ekibi metni onayladığında kesinleşmiş özeti tüm bölge direktörlerine ileteceğim.",
      highlight: "will circulate",
      anchorClauseEn: "Once legal clears the wording,",
      anchorLabelTr: "Koşul (Present!)",
      timeContextTr:
        "Altın kural: Gelecek zaman yan cümleciğinde ('once / when / as soon as') will konmaz, Present Simple kullanılır; 'will' yalnızca ana cümlede yer alır.",
      negative: {
        en: "I won't circulate the finalized brief to regional directors until legal clears the wording.",
        tr: "Hukuk ekibi metni onaylayana kadar kesinleşmiş özeti bölge direktörlerine iletmeyeceğim.",
        highlight: "won't circulate",
      },
      question: {
        en: "Will you circulate the finalized brief to all regional directors once legal clears the wording?",
        tr: "Hukuk ekibi metni onayladığında kesinleşmiş özeti tüm bölge direktörlerine iletecek misin?",
        highlight: "Will...circulate",
      },
      slots: [
        slot("anchor", "Gelecek Koşulu (V1!)", "Once legal clears the wording,"),
        slot("subject", "Özne", "I"),
        slot("aux", "Gelecek", "will"),
        slot("verb", "Yalın Fiil (V1)", "circulate"),
        slot("complement", "Nesne", "the finalized brief to all regional directors."),
      ],
    },
    "future-continuous": {
      en: "At this time tomorrow, the operations team will be presenting the quarterly rollout plan to the San Francisco office.",
      tr: "Yarın bu saatlerde operasyon ekibi üç aylık dağıtım planını San Francisco ofisine sunuyor olacak.",
      highlight: "will be presenting",
      anchorClauseEn: "At this time tomorrow,",
      anchorLabelTr: "Yarın bu saatte",
      timeContextTr:
        "Yarın tam aynı saat kesitinde canlı olarak sürmekte olacak toplantı sahnesini dondurur.",
      negative: {
        en: "At this time tomorrow, the operations team won't be presenting to the San Francisco office yet.",
        tr: "Yarın bu saatlerde operasyon ekibi henüz San Francisco ofisine sunum yapıyor olmayacak.",
        highlight: "won't be presenting",
      },
      question: {
        en: "Will the operations team be presenting the rollout plan to the San Francisco office at this time tomorrow?",
        tr: "Yarın bu saatlerde operasyon ekibi San Francisco ofisine dağıtım planını sunuyor olacak mı?",
        highlight: "Will...be presenting",
      },
      slots: [
        slot("anchor", "Gelecek Saat Kesiti", "At this time tomorrow,"),
        slot("subject", "Özne", "the operations team"),
        slot("aux", "will be", "will be"),
        slot("verb", "Akış Fiili (V-ing)", "presenting"),
        slot("complement", "Nesne", "the quarterly rollout plan to the San Francisco office."),
      ],
    },
    "future-perfect": {
      en: "By the time Monday's kickoff begins, we will have reconciled every discrepancy in the annual report.",
      tr: "Pazartesi açılış toplantısı başladığında yıllık rapordaki tüm tutarsızlıkları gidermiş olacağız.",
      highlight: "will have reconciled",
      anchorClauseEn: "By the time Monday's kickoff begins,",
      anchorLabelTr: "Pazartesi açılışı",
      timeContextTr:
        "'By the time + Present Simple' sınırı geldiğinde geriye dönüp bakınca işin tamamlanmış olacağını garantiler.",
      negative: {
        en: "By the time Monday's kickoff begins, we won't have reconciled every discrepancy in the annual report.",
        tr: "Pazartesi açılış toplantısı başladığında yıllık rapordaki tüm tutarsızlıkları gidermiş olmayacağız.",
        highlight: "won't have reconciled",
      },
      question: {
        en: "Will we have reconciled every discrepancy in the annual report by the time Monday's kickoff begins?",
        tr: "Pazartesi açılış toplantısı başladığında yıllık rapordaki tüm tutarsızlıkları gidermiş olacak mıyız?",
        highlight: "Will...have reconciled",
      },
      slots: [
        slot("anchor", "Son Tarih Çıpası (V1!)", "By the time Monday's kickoff begins,"),
        slot("subject", "Özne", "we"),
        slot("aux", "will have", "will have"),
        slot("verb", "Fiil (V3)", "reconciled"),
        slot("complement", "Nesne", "every discrepancy in the annual report."),
      ],
    },
    "future-perfect-continuous": {
      en: "By next quarter's review, this cross-functional squad will have been tracking retention metrics for three consecutive years.",
      tr: "Gelecek çeyrek değerlendirmesinde bu çok disiplinli ekip üst üste üç yıldır kullanıcı bağlılığı metriklerini izliyor olacak.",
      highlight: "will have been tracking",
      anchorClauseEn: "By next quarter's review,",
      anchorLabelTr: "Gelecek çeyrek",
      timeContextTr:
        "Gelecekteki bir kilometre taşında 3 yıllık kesintisiz veri takibinin birikimini vurgular.",
      negative: {
        en: "By next quarter's review, the squad won't have been tracking those metrics for three full years yet.",
        tr: "Gelecek çeyrek değerlendirmesinde ekip o metrikleri henüz tam üç yıldır izliyor olmayacak.",
        highlight: "won't have been tracking",
      },
      question: {
        en: "By next quarter's review, will the squad have been tracking retention metrics for three consecutive years?",
        tr: "Gelecek çeyrek değerlendirmesinde ekip üst üste üç yıldır bağlılık metriklerini izliyor olacak mı?",
        highlight: "will...have been tracking",
      },
      slots: [
        slot("anchor", "Gelecek Dönüm Noktası", "By next quarter's review,"),
        slot("subject", "Özne", "this cross-functional squad"),
        slot("aux", "will have been", "will have been"),
        slot("verb", "Akış Fiili (V-ing)", "tracking"),
        slot("complement", "Nesne + Süre", "retention metrics for three consecutive years."),
      ],
    },
  },
  travel: {
    "past-perfect-continuous": {
      en: "She had been commuting between Brooklyn and Manhattan for six years before she finally relocated to Seattle.",
      tr: "Sonunda Seattle'a taşınmadan önce altı yıldır Brooklyn ile Manhattan arasında gidip geliyordu.",
      highlight: "had been commuting",
      anchorClauseEn: "before she finally relocated to Seattle.",
      anchorLabelTr: "Seattle'a taşındı",
      timeContextTr:
        "Taşınma kararının arkasındaki 6 yıllık yorucu gidiş-geliş sürecini vurgular.",
      negative: {
        en: "She hadn't been commuting into Manhattan for six years before she relocated to Seattle.",
        tr: "Seattle'a taşınmadan önce altı yıldır Manhattan'a gidip gelmiyordu.",
        highlight: "hadn't been commuting",
      },
      question: {
        en: "Had she been commuting between Brooklyn and Manhattan for six years before she relocated?",
        tr: "Taşınmadan önce altı yıldır Brooklyn ile Manhattan arasında mı gidip geliyordu?",
        highlight: "Had...been commuting",
      },
      slots: [
        slot("subject", "Özne", "She"),
        slot("aux", "Süreç Köprüsü", "had been"),
        slot("verb", "Akış Fiili (V-ing)", "commuting"),
        slot("complement", "Yer + Süre", "between Brooklyn and Manhattan for six years"),
        slot("anchor", "Geçmiş Çıpa (V2)", "before she finally relocated to Seattle."),
      ],
    },
    "past-perfect": {
      en: "Before she signed the lease in Berlin, she had already navigated housing markets in three other cities.",
      tr: "Berlin'de kira sözleşmesini imzalamadan önce üç başka şehirde konut piyasasını çoktan deneyimlemişti.",
      highlight: "had already navigated",
      anchorClauseEn: "Before she signed the lease in Berlin,",
      anchorLabelTr: "Kira imzalandı",
      timeContextTr:
        "Sözleşme imzalama anından önce edinilmiş geçmiş tecrübeyi kronolojik olarak öne alır.",
      negative: {
        en: "Before she signed the lease in Berlin, she hadn't navigated a foreign housing market on her own.",
        tr: "Berlin'de kira sözleşmesini imzalamadan önce tek başına yabancı bir konut piyasasıyla uğraşmamıştı.",
        highlight: "hadn't navigated",
      },
      question: {
        en: "Had she already navigated other housing markets before she signed the lease in Berlin?",
        tr: "Berlin'de kira sözleşmesini imzalamadan önce başka konut piyasalarını deneyimlemiş miydi?",
        highlight: "Had...navigated",
      },
      slots: [
        slot("anchor", "2. Olay Çıpası (V2)", "Before she signed the lease in Berlin,"),
        slot("subject", "Özne", "she"),
        slot("aux", "Önceki Geçmiş", "had already"),
        slot("verb", "Fiil (V3)", "navigated"),
        slot("complement", "Nesne", "housing markets in three other cities."),
      ],
    },
    "past-continuous": {
      en: "She was renovating a small loft near the canal when a tech startup offered her a director role.",
      tr: "Bir teknoloji girişimi ona direktörlük teklif ettiğinde kanal kenarındaki küçük bir çatı dairesini yeniliyordu.",
      highlight: "was renovating",
      anchorClauseEn: "when a tech startup offered her a director role.",
      anchorLabelTr: "Teklif geldi",
      timeContextTr:
        "Devam eden tadilat döneminin ortasında kariyerini değiştiren teklifin geldiğini gösterir.",
      negative: {
        en: "She wasn't renovating her loft anymore when the startup offered her the director role.",
        tr: "Girişim ona direktörlük teklif ettiğinde artık dairesini yenilemiyordu.",
        highlight: "wasn't renovating",
      },
      question: {
        en: "Was she renovating a loft near the canal when the startup offered her the role?",
        tr: "Girişim ona bu görevi teklif ettiğinde kanal kenarında bir daire mi yeniliyordu?",
        highlight: "Was...renovating",
      },
      slots: [
        slot("subject", "Özne", "She"),
        slot("aux", "Geçmiş Akış", "was"),
        slot("verb", "Akış Fiili (V-ing)", "renovating"),
        slot("complement", "Nesne", "a small loft near the canal"),
        slot("anchor", "Kesen Olay (V2)", "when a tech startup offered her a director role."),
      ],
    },
    "past-simple": {
      en: "After her remote contract ended in 2023, she moved to a quieter neighborhood outside the city.",
      tr: "Uzaktan çalışma sözleşmesi 2023'te sona erdikten sonra şehrin dışındaki daha sakin bir mahalleye taşındı.",
      highlight: "moved",
      anchorClauseEn: "After her remote contract ended in 2023,",
      anchorLabelTr: "2023 · Kapalı yıl",
      timeContextTr:
        "2023 gibi kapalı bir yıl belirtildiği için eylem net biçimde Past Simple'da kalır.",
      negative: {
        en: "She didn't move out of the city even after her remote contract ended in 2023.",
        tr: "Uzaktan çalışma sözleşmesi 2023'te bittikten sonra bile şehirden taşınmadı.",
        highlight: "didn't move",
      },
      question: {
        en: "Did she move to a quieter neighborhood after her remote contract ended in 2023?",
        tr: "Uzaktan çalışma sözleşmesi 2023'te bittikten sonra daha sakin bir mahalleye mi taşındı?",
        highlight: "Did...move",
      },
      slots: [
        slot("anchor", "Kapalı Zaman Çıpası", "After her remote contract ended in 2023,"),
        slot("subject", "Özne", "she"),
        slot("verb", "Ana Fiil (V2)", "moved"),
        slot("complement", "Yer", "to a quieter neighborhood outside the city."),
      ],
    },
    "present-perfect-continuous": {
      en: "She has been building a close-knit community in Berlin ever since she launched her weekend ceramics workshop.",
      tr: "Hafta sonu seramik atölyesini açtığından beri Berlin'de samimi bir topluluk kuruyor.",
      highlight: "has been building",
      anchorClauseEn: "ever since she launched her weekend ceramics workshop.",
      anchorLabelTr: "Atölye açılışı",
      timeContextTr:
        "Atölye açılışından bugüne kadar kesintisiz büyüyen canlı sosyal süreci aktarır.",
      negative: {
        en: "She hasn't been running her weekend workshop since the winter renovations started.",
        tr: "Kış tadilatı başladığından beri hafta sonu atölyesini yürütmüyor.",
        highlight: "hasn't been running",
      },
      question: {
        en: "Has she been building that community ever since she launched her ceramics workshop?",
        tr: "Seramik atölyesini açtığından beri o topluluğu mu kuruyor?",
        highlight: "Has...been building",
      },
      slots: [
        slot("subject", "Özne", "She"),
        slot("aux", "Süreç Köprüsü", "has been"),
        slot("verb", "Akış Fiili (V-ing)", "building"),
        slot("complement", "Nesne", "a close-knit community in Berlin"),
        slot("anchor", "Başlangıç Çıpası", "ever since she launched her weekend ceramics workshop."),
      ],
    },
    "present-perfect": {
      en: "She has settled into Berlin so thoroughly that she now knows every neighborhood shortcut by heart.",
      tr: "Berlin'e o kadar iyi yerleşti ki artık her mahalle kestirmesini ezbere biliyor.",
      highlight: "has settled",
      anchorClauseEn: "that she now knows every neighborhood shortcut by heart.",
      anchorLabelTr: "Şu anki ustalık",
      timeContextTr:
        "Geçmişteki yerleşme sürecinin bugün doğurduğu somut sonucu ('now knows') birleştirir.",
      negative: {
        en: "She hasn't settled into the new neighborhood completely yet, even though she loves the parks.",
        tr: "Parkları sevse de yeni mahalleye henüz tamamen yerleşmedi.",
        highlight: "hasn't settled",
      },
      question: {
        en: "Has she settled into Berlin well enough to feel completely at home?",
        tr: "Kendini tamamen evinde hissedecek kadar Berlin'e yerleşti mi?",
        highlight: "Has...settled",
      },
      slots: [
        slot("subject", "Özne", "She"),
        slot("aux", "have / has", "has"),
        slot("verb", "Fiil (V3)", "settled"),
        slot("complement", "Derece", "into Berlin so thoroughly"),
        slot("anchor", "Bugünkü Sonuç", "that she now knows every neighborhood shortcut by heart."),
      ],
    },
    "present-continuous": {
      en: "While her apartment undergoes electrical upgrades, she is temporarily house-sitting for a colleague downtown.",
      tr: "Dairesinde elektrik tesisatı yenilenirken şehir merkezindeki bir iş arkadaşının evine geçici olarak göz kulak oluyor.",
      highlight: "is temporarily house-sitting",
      anchorClauseEn: "While her apartment undergoes electrical upgrades,",
      anchorLabelTr: "Geçici tadilat",
      timeContextTr:
        "Kalıcı ikamet değil; yalnızca tadilat bitene dek geçerli geçici düzeni gösterir.",
      negative: {
        en: "She isn't house-sitting downtown this week — the electrical upgrades finished early.",
        tr: "Bu hafta şehir merkezindeki eve bakmıyor — elektrik yenilemesi erken bitti.",
        highlight: "isn't house-sitting",
      },
      question: {
        en: "Is she still house-sitting for her colleague while her apartment undergoes upgrades?",
        tr: "Dairesi yenilenirken hâlâ iş arkadaşının evine mi göz kulak oluyor?",
        highlight: "Is...house-sitting",
      },
      slots: [
        slot("anchor", "Geçici Koşul", "While her apartment undergoes electrical upgrades,"),
        slot("subject", "Özne", "she"),
        slot("aux", "am / is / are", "is temporarily"),
        slot("verb", "Akış Fiili (V-ing)", "house-sitting"),
        slot("complement", "Bağlam", "for a colleague downtown."),
      ],
    },
    "present-simple": {
      en: "Even though she travels frequently for consulting, she keeps her permanent studio in a quiet corner of Berlin.",
      tr: "Danışmanlık için sık sık seyahat etse de kalıcı stüdyosunu Berlin'in sakin bir köşesinde tutar.",
      highlight: "keeps",
      anchorClauseEn: "Even though she travels frequently for consulting,",
      anchorLabelTr: "Kalıcı düzen",
      timeContextTr:
        "Zıtlık bağlacıyla ('Even though') birlikte değişmeyen kalıcı yaşam tercihini anlatır.",
      negative: {
        en: "She doesn't keep a car in the city because the subway connects every district.",
        tr: "Metro her bölgeyi bağladığı için şehirde araba tutmaz.",
        highlight: "doesn't keep",
      },
      question: {
        en: "Does she still keep her permanent studio in Berlin despite traveling so often?",
        tr: "Bu kadar sık seyahat etmesine rağmen kalıcı stüdyosunu hâlâ Berlin'de mi tutuyor?",
        highlight: "Does...keep",
      },
      slots: [
        slot("anchor", "Zıtlık Cümleciği", "Even though she travels frequently for consulting,"),
        slot("subject", "Özne", "she"),
        slot("verb", "Ana Fiil (V-s)", "keeps"),
        slot("complement", "Kalıcı Durum", "her permanent studio in a quiet corner of Berlin."),
      ],
    },
    "future-simple": {
      en: "As soon as her residency renewal comes through, she will apply for a larger studio space.",
      tr: "Oturum yenilemesi çıkar çıkmaz daha büyük bir stüdyo alanı için başvuracak.",
      highlight: "will apply",
      anchorClauseEn: "As soon as her residency renewal comes through,",
      anchorLabelTr: "Oturum onayı (V1)",
      timeContextTr:
        "Koşul cümlesi Present Simple ('comes through'), ona bağlı gelecek adımı ise Future Simple ('will apply') taşır.",
      negative: {
        en: "She won't apply for a larger studio space until her residency renewal comes through.",
        tr: "Oturum yenilemesi çıkana kadar daha büyük bir stüdyo için başvurmayacak.",
        highlight: "won't apply",
      },
      question: {
        en: "Will she apply for a larger studio as soon as her residency renewal comes through?",
        tr: "Oturum yenilemesi çıkar çıkmaz daha büyük bir stüdyo için başvuracak mı?",
        highlight: "Will...apply",
      },
      slots: [
        slot("anchor", "Gelecek Koşulu (V1!)", "As soon as her residency renewal comes through,"),
        slot("subject", "Özne", "she"),
        slot("aux", "Gelecek", "will"),
        slot("verb", "Yalın Fiil (V1)", "apply"),
        slot("complement", "Hedef", "for a larger studio space."),
      ],
    },
    "future-continuous": {
      en: "This time next fall, she will be welcoming visiting designers to her newly expanded riverfront studio.",
      tr: "Gelecek sonbahar bu vakitlerde yeni genişletilmiş nehir kenarı stüdyosunda konuk tasarımcıları ağırlıyor olacak.",
      highlight: "will be welcoming",
      anchorClauseEn: "This time next fall,",
      anchorLabelTr: "Gelecek sonbahar",
      timeContextTr:
        "Gelecek sonbahardaki canlı ev sahipliği sahnesini bugünden göz önüne getirir.",
      negative: {
        en: "This time next fall, she won't be working out of her cramped basement studio anymore.",
        tr: "Gelecek sonbahar bu vakitlerde artık dar bodrum stüdyosunda çalışıyor olmayacak.",
        highlight: "won't be working",
      },
      question: {
        en: "Will she be welcoming visiting designers to her expanded studio this time next fall?",
        tr: "Gelecek sonbahar bu vakitlerde genişletilmiş stüdyosunda konuk tasarımcıları ağırlıyor olacak mı?",
        highlight: "Will...be welcoming",
      },
      slots: [
        slot("anchor", "Gelecek Kesit", "This time next fall,"),
        slot("subject", "Özne", "she"),
        slot("aux", "will be", "will be"),
        slot("verb", "Akış Fiili (V-ing)", "welcoming"),
        slot("complement", "Nesne + Yer", "visiting designers to her newly expanded riverfront studio."),
      ],
    },
    "future-perfect": {
      en: "By the time she turns thirty-five, she will have lived and worked across three continents.",
      tr: "Otuz beş yaşına bastığında üç farklı kıtada yaşamış ve çalışmış olacak.",
      highlight: "will have lived",
      anchorClauseEn: "By the time she turns thirty-five,",
      anchorLabelTr: "35 yaş sınırı",
      timeContextTr:
        "Gelecekteki yaş dönüm noktasına kadar birikmiş olacak yaşam deneyimlerini özetler.",
      negative: {
        en: "By the time she turns thirty-five, she won't have settled permanently in one country yet.",
        tr: "Otuz beş yaşına bastığında henüz tek bir ülkeye kalıcı olarak yerleşmemiş olacak.",
        highlight: "won't have settled",
      },
      question: {
        en: "By the time she turns thirty-five, will she have lived across three continents?",
        tr: "Otuz beş yaşına bastığında üç kıtada yaşamış olacak mı?",
        highlight: "will...have lived",
      },
      slots: [
        slot("anchor", "Dönüm Noktası (V1!)", "By the time she turns thirty-five,"),
        slot("subject", "Özne", "she"),
        slot("aux", "will have", "will have"),
        slot("verb", "Fiil (V3)", "lived and worked"),
        slot("complement", "Kapsam", "across three continents."),
      ],
    },
    "future-perfect-continuous": {
      en: "By next April, she will have been living independently abroad for a full decade without missing a beat.",
      tr: "Gelecek nisanda hiç tempo kaybetmeden tam on yıldır yurt dışında bağımsız yaşıyor olacak.",
      highlight: "will have been living",
      anchorClauseEn: "By next April,",
      anchorLabelTr: "Gelecek Nisan",
      timeContextTr:
        "Gelecek Nisan dönüm noktasında tamamlanacak 10 yıllık kesintisiz yurt dışı yaşam süresini vurgular.",
      negative: {
        en: "By next April, she won't have been living abroad for a full decade yet.",
        tr: "Gelecek nisanda henüz tam on yıldır yurt dışında yaşıyor olmayacak.",
        highlight: "won't have been living",
      },
      question: {
        en: "By next April, will she have been living independently abroad for a full decade?",
        tr: "Gelecek nisanda tam on yıldır yurt dışında bağımsız yaşıyor olacak mı?",
        highlight: "will...have been living",
      },
      slots: [
        slot("anchor", "Gelecek Dönüm Noktası", "By next April,"),
        slot("subject", "Özne", "she"),
        slot("aux", "will have been", "will have been"),
        slot("verb", "Akış Fiili (V-ing)", "living"),
        slot("complement", "Biçim + Süre", "independently abroad for a full decade."),
      ],
    },
  },
  study: {
    "past-perfect-continuous": {
      en: "He had been shadowing American podcasts for nearly two years before he felt comfortable leading client calls.",
      tr: "Müşteri görüşmelerini yönetmekte rahat hissetmeden önce neredeyse iki yıldır Amerikan podcast'lerini gölgeleme tekniğiyle çalışıyordu.",
      highlight: "had been shadowing",
      anchorClauseEn: "before he felt comfortable leading client calls.",
      anchorLabelTr: "Rahat hissetti",
      timeContextTr:
        "Özgüven kazanma anının arkasındaki 2 yıllık kesintisiz dinleme-tekrar emeğini anlatır.",
      negative: {
        en: "He hadn't been shadowing podcasts for very long before his pronunciation noticeably improved.",
        tr: "Telaffuzu belirgin biçimde gelişmeden önce çok uzun süredir gölgeleme çalışmıyordu.",
        highlight: "hadn't been shadowing",
      },
      question: {
        en: "Had he been shadowing American podcasts for nearly two years before he led client calls?",
        tr: "Müşteri görüşmelerini yönetmeden önce neredeyse iki yıldır Amerikan podcast'lerini mi takip ediyordu?",
        highlight: "Had...been shadowing",
      },
      slots: [
        slot("subject", "Özne", "He"),
        slot("aux", "Süreç Köprüsü", "had been"),
        slot("verb", "Akış Fiili (V-ing)", "shadowing"),
        slot("complement", "Nesne + Süre", "American podcasts for nearly two years"),
        slot("anchor", "Geçmiş Sonuç (V2)", "before he felt comfortable leading client calls."),
      ],
    },
    "past-perfect": {
      en: "Before the technical panel asked its first question, he had already rehearsed every tricky transition twice.",
      tr: "Teknik kurul ilk sorusunu sormadan önce tüm zorlu geçişleri iki kez çoktan prova etmişti.",
      highlight: "had already rehearsed",
      anchorClauseEn: "Before the technical panel asked its first question,",
      anchorLabelTr: "Kurul ilk soruyu sordu",
      timeContextTr:
        "Mülakatın başlamasından önce tamamlanmış zihinsel hazırlığı Past Perfect belirginleştirir.",
      negative: {
        en: "Before the technical panel started, he hadn't rehearsed the Q&A portion carefully enough.",
        tr: "Teknik kurul başlamadan önce soru-cevap bölümünü yeterince dikkatli prova etmemişti.",
        highlight: "hadn't rehearsed",
      },
      question: {
        en: "Had he already rehearsed every tricky transition before the panel asked its first question?",
        tr: "Kurul ilk sorusunu sormadan önce tüm zorlu geçişleri çoktan prova etmiş miydi?",
        highlight: "Had...rehearsed",
      },
      slots: [
        slot("anchor", "2. Geçmiş Çıpa (V2)", "Before the technical panel asked its first question,"),
        slot("subject", "Özne", "he"),
        slot("aux", "Önceki Geçmiş", "had already"),
        slot("verb", "Fiil (V3)", "rehearsed"),
        slot("complement", "Nesne", "every tricky transition twice."),
      ],
    },
    "past-continuous": {
      en: "We were debating how to phrase a nuanced idiom when our instructor stepped in with a real-life example.",
      tr: "İnce bir deyimi nasıl kuracağımızı tartışırken eğitmenimiz gerçek hayattan bir örnekle araya girdi.",
      highlight: "were debating",
      anchorClauseEn: "when our instructor stepped in with a real-life example.",
      anchorLabelTr: "Eğitmen araya girdi",
      timeContextTr:
        "Sınıftaki canlı tartışma sürerken eğitmenin zamanlamalı müdahalesini resmeder.",
      negative: {
        en: "We weren't debating grammar rules anymore when the instructor walked back in.",
        tr: "Eğitmen geri döndüğünde artık gramer kurallarını tartışmıyorduk.",
        highlight: "weren't debating",
      },
      question: {
        en: "Were you debating how to phrase that idiom when the instructor stepped in?",
        tr: "Eğitmen araya girdiğinde o deyimi nasıl kuracağınızı mı tartışıyordunuz?",
        highlight: "Were...debating",
      },
      slots: [
        slot("subject", "Özne", "We"),
        slot("aux", "Geçmiş Akış", "were"),
        slot("verb", "Akış Fiili (V-ing)", "debating"),
        slot("complement", "Konu", "how to phrase a nuanced idiom"),
        slot("anchor", "Kesen Olay (V2)", "when our instructor stepped in with a real-life example."),
      ],
    },
    "past-simple": {
      en: "After I recorded myself explaining a complex chart, I spotted three recurring verb-tense slips immediately.",
      tr: "Karmaşık bir grafiği anlatırken kendimi kaydettikten sonra sık tekrarlanan üç zaman hatasını anında fark ettim.",
      highlight: "spotted",
      anchorClauseEn: "After I recorded myself explaining a complex chart,",
      anchorLabelTr: "Kaydı dinledi",
      timeContextTr:
        "Geçmişte tamamlanan bir çalışma oturumu ve hemen ardından gelen keşfi yalın V2 ile anlatır.",
      negative: {
        en: "I didn't spot those recurring verb-tense slips until I recorded myself speaking.",
        tr: "Konuşurken kendimi kaydedene kadar o tekrarlanan zaman hatalarını fark etmedim.",
        highlight: "didn't spot",
      },
      question: {
        en: "Did you spot any recurring verb-tense slips after you recorded yourself?",
        tr: "Kendini kaydettikten sonra tekrarlanan zaman hataları fark ettin mi?",
        highlight: "Did...spot",
      },
      slots: [
        slot("anchor", "Önceki Adım", "After I recorded myself explaining a complex chart,"),
        slot("subject", "Özne", "I"),
        slot("verb", "Ana Fiil (V2)", "spotted"),
        slot("complement", "Nesne", "three recurring verb-tense slips immediately."),
      ],
    },
    "present-perfect-continuous": {
      en: "I have been fine-tuning my spoken rhythm with short daily drills ever since I started preparing for grad school.",
      tr: "Yüksek lisansa hazırlanmaya başladığımdan beri kısa günlük alıştırmalarla konuşma ritmimi inceltiyorum.",
      highlight: "have been fine-tuning",
      anchorClauseEn: "ever since I started preparing for grad school.",
      anchorLabelTr: "Hazırlık başlangıcı",
      timeContextTr:
        "Geçmişte başlayan hazırlık sürecinin bugün hâlâ günlük olarak devam ettiğini gösterir.",
      negative: {
        en: "I haven't been practicing spoken drills consistently since finals week began.",
        tr: "Final haftası başladığından beri konuşma alıştırmalarını düzenli çalışmıyorum.",
        highlight: "haven't been practicing",
      },
      question: {
        en: "Have you been fine-tuning your spoken rhythm ever since you started preparing for grad school?",
        tr: "Yüksek lisansa hazırlanmaya başladığından beri konuşma ritmini mi inceltiyorsun?",
        highlight: "Have...been fine-tuning",
      },
      slots: [
        slot("subject", "Özne", "I"),
        slot("aux", "Süreç Köprüsü", "have been"),
        slot("verb", "Akış Fiili (V-ing)", "fine-tuning"),
        slot("complement", "Nesne + Araç", "my spoken rhythm with short daily drills"),
        slot("anchor", "Başlangıç Çıpası", "ever since I started preparing for grad school."),
      ],
    },
    "present-perfect": {
      en: "I have finally mastered the difference between Past Simple and Present Perfect, so my emails sound far more natural.",
      tr: "Past Simple ile Present Perfect arasındaki farkı sonunda kavradım; bu yüzden e-postalarım çok daha doğal geliyor.",
      highlight: "have finally mastered",
      anchorClauseEn: "so my emails sound far more natural.",
      anchorLabelTr: "Şu an daha doğal",
      timeContextTr:
        "Tamamlanmış öğrenme kazanımının şu anki yazışmalara yansıyan canlı etkisini gösterir.",
      negative: {
        en: "I haven't mastered inverted conditionals yet, even though I understand the basic rules.",
        tr: "Temel kuralları anlasam da devrik koşul cümlelerinde henüz ustalaşmadım.",
        highlight: "haven't mastered",
      },
      question: {
        en: "Have you finally mastered the difference between Past Simple and Present Perfect?",
        tr: "Past Simple ile Present Perfect arasındaki farkı sonunda kavradın mı?",
        highlight: "Have...mastered",
      },
      slots: [
        slot("subject", "Özne", "I"),
        slot("aux", "have / has", "have finally"),
        slot("verb", "Fiil (V3)", "mastered"),
        slot("complement", "Nesne", "the difference between Past Simple and Present Perfect,"),
        slot("anchor", "Bugünkü Sonuç", "so my emails sound far more natural."),
      ],
    },
    "present-continuous": {
      en: "Right now, I am breaking down real conference transcripts to see how native speakers shift tenses mid-story.",
      tr: "Şu anda ana dili İngilizce olanların hikâye ortasında zamanı nasıl değiştirdiğini görmek için gerçek konferans dökümlerini inceliyorum.",
      highlight: "am breaking down",
      anchorClauseEn: "to see how native speakers shift tenses mid-story.",
      anchorLabelTr: "Tam şu anki odak",
      timeContextTr:
        "Şu an aktif yürüyen derin inceleme yöntemini ve amacını canlı akışta sunar.",
      negative: {
        en: "I'm not memorizing isolated word lists right now — I'm studying full spoken contexts.",
        tr: "Şu anda tekil kelime listeleri ezberlemiyorum — tam konuşma bağlamları çalışıyorum.",
        highlight: "I'm not memorizing",
      },
      question: {
        en: "Are you breaking down real conference transcripts to study tense shifts right now?",
        tr: "Şu anda zaman geçişlerini incelemek için gerçek konferans dökümlerini mi çözümlüyorsun?",
        highlight: "Are...breaking down",
      },
      slots: [
        slot("anchor", "Anlık İşaret", "Right now,"),
        slot("subject", "Özne", "I"),
        slot("aux", "am / is / are", "am"),
        slot("verb", "Akış Fiili (V-ing)", "breaking down"),
        slot("complement", "Nesne + Amaç", "real conference transcripts to see how native speakers shift tenses."),
      ],
    },
    "present-simple": {
      en: "Whenever I encounter an unfamiliar phrase in an article, I log it in context rather than memorizing a bare translation.",
      tr: "Bir makalede yabancı bir ifadeyle her karşılaştığımda çıplak çeviri ezberlemek yerine onu bağlamıyla kaydederim.",
      highlight: "log",
      anchorClauseEn: "Whenever I encounter an unfamiliar phrase in an article,",
      anchorLabelTr: "Sürekli yöntem",
      timeContextTr:
        "Kalıcı öğrenme ilkesini ve tekrar eden çalışma alışkanlığını Present Simple taşır.",
      negative: {
        en: "I don't rely on word-for-word translation when I study nuanced English expressions.",
        tr: "İnce anlamlı İngilizce ifadeleri çalışırken kelimesi kelimesine çeviriye dayanmam.",
        highlight: "don't rely",
      },
      question: {
        en: "Do you log unfamiliar phrases in full context whenever you read an article?",
        tr: "Bir makale okurken yabancı ifadeleri her zaman tam bağlamıyla mı kaydedersin?",
        highlight: "Do...log",
      },
      slots: [
        slot("anchor", "Tekrar Koşulu", "Whenever I encounter an unfamiliar phrase in an article,"),
        slot("subject", "Özne", "I"),
        slot("verb", "Ana Fiil (V1)", "log"),
        slot("complement", "Yöntem", "it in context rather than memorizing a bare translation."),
      ],
    },
    "future-simple": {
      en: "Once we wrap up the timeline module, I will test myself by retelling a news story in three different tenses.",
      tr: "Zaman çizelgesi modülünü bitirdiğimizde bir haber öyküsünü üç farklı zamanda yeniden anlatarak kendimi sınayacağım.",
      highlight: "will test",
      anchorClauseEn: "Once we wrap up the timeline module,",
      anchorLabelTr: "Modül bitince (V1)",
      timeContextTr:
        "'Once + Present Simple' tetikleyicisine bağlı gelecek aksiyon kararını verir.",
      negative: {
        en: "I won't move on to C1 essays until I feel completely solid on these twelve tenses.",
        tr: "Bu on iki zamanda tamamen sağlam hissedene kadar C1 kompozisyonlarına geçmeyeceğim.",
        highlight: "won't move on",
      },
      question: {
        en: "Will you test yourself by retelling a story once you wrap up this module?",
        tr: "Bu modülü bitirdiğinde bir hikâyeyi yeniden anlatarak kendini sınayacak mısın?",
        highlight: "Will...test",
      },
      slots: [
        slot("anchor", "Gelecek Koşulu (V1!)", "Once we wrap up the timeline module,"),
        slot("subject", "Özne", "I"),
        slot("aux", "Gelecek", "will"),
        slot("verb", "Yalın Fiil (V1)", "test"),
        slot("complement", "Yöntem", "myself by retelling a news story in three tenses."),
      ],
    },
    "future-continuous": {
      en: "At eight o'clock tomorrow evening, I will be walking through a mock interview with my speaking partner.",
      tr: "Yarın akşam saat sekizde konuşma partnerimle deneme mülakatı yapıyor olacağım.",
      highlight: "will be walking through",
      anchorClauseEn: "At eight o'clock tomorrow evening,",
      anchorLabelTr: "Yarın 20:00",
      timeContextTr:
        "Gelecekteki kesin saatte tam ortasında olunacak pratik oturumunu resmeder.",
      negative: {
        en: "At eight o'clock tomorrow evening, I won't be checking messages — I'll be in a mock interview.",
        tr: "Yarın akşam sekizde mesajlara bakıyor olmayacağım — deneme mülakatında olacağım.",
        highlight: "won't be checking",
      },
      question: {
        en: "Will you be walking through a mock interview with your partner at eight tomorrow?",
        tr: "Yarın sekizde partnerinle deneme mülakatı yapıyor olacak mısın?",
        highlight: "Will...be walking through",
      },
      slots: [
        slot("anchor", "Gelecek Saat", "At eight o'clock tomorrow evening,"),
        slot("subject", "Özne", "I"),
        slot("aux", "will be", "will be"),
        slot("verb", "Akış Fiili (V-ing)", "walking through"),
        slot("complement", "Nesne", "a mock interview with my speaking partner."),
      ],
    },
    "future-perfect": {
      en: "By the time registration closes in May, I will have completed every listening and speaking benchmark.",
      tr: "Mayısta kayıtlar kapandığında tüm dinleme ve konuşma hedeflerini tamamlamış olacağım.",
      highlight: "will have completed",
      anchorClauseEn: "By the time registration closes in May,",
      anchorLabelTr: "Mayıs son kayıt",
      timeContextTr:
        "Kayıt kapanış sınırından önce tüm hazırlığın bitmiş olacağını taahhüt eder.",
      negative: {
        en: "By the time registration closes in May, I won't have skipped a single speaking drill.",
        tr: "Mayısta kayıtlar kapandığında tek bir konuşma alıştırmasını bile atlamamış olacağım.",
        highlight: "won't have skipped",
      },
      question: {
        en: "Will you have completed every listening benchmark by the time registration closes?",
        tr: "Kayıtlar kapandığında tüm dinleme hedeflerini tamamlamış olacak mısın?",
        highlight: "Will...have completed",
      },
      slots: [
        slot("anchor", "Son Tarih Çıpası (V1!)", "By the time registration closes in May,"),
        slot("subject", "Özne", "I"),
        slot("aux", "will have", "will have"),
        slot("verb", "Fiil (V3)", "completed"),
        slot("complement", "Nesne", "every listening and speaking benchmark."),
      ],
    },
    "future-perfect-continuous": {
      en: "By the end of this semester, I will have been speaking English aloud for twenty minutes a day for six straight months.",
      tr: "Bu dönem sonunda üst üste altı aydır günde yirmi dakika sesli İngilizce konuşuyor olacağım.",
      highlight: "will have been speaking",
      anchorClauseEn: "By the end of this semester,",
      anchorLabelTr: "Dönem sonu",
      timeContextTr:
        "Dönem sonu sınırına ulaşıldığında aralıksız biriken 6 aylık sesli pratiği ölçer.",
      negative: {
        en: "By the end of this semester, I won't have been studying passively for six months — I'll have spoken daily.",
        tr: "Bu dönem sonunda altı aydır pasif çalışıyor olmayacağım — her gün konuşmuş olacağım.",
        highlight: "won't have been studying",
      },
      question: {
        en: "By the end of this semester, will you have been practicing aloud daily for six straight months?",
        tr: "Bu dönem sonunda üst üste altı aydır her gün sesli pratik yapıyor olacak mısın?",
        highlight: "will...have been practicing",
      },
      slots: [
        slot("anchor", "Gelecek Sınır", "By the end of this semester,"),
        slot("subject", "Özne", "I"),
        slot("aux", "will have been", "will have been"),
        slot("verb", "Akış Fiili (V-ing)", "speaking"),
        slot("complement", "Süre + Rutin", "English aloud daily for six straight months."),
      ],
    },
  },
  coffee: {
    "past-perfect-continuous": {
      en: "We had been standing in line outside the bakery for nearly forty minutes before the morning batch finally came out.",
      tr: "Sabah fırını sonunda çıkmadan önce neredeyse kırk dakikadır fırının dışında sırada bekliyorduk.",
      highlight: "had been standing",
      anchorClauseEn: "before the morning batch finally came out.",
      anchorLabelTr: "Sabah fırını çıktı",
      timeContextTr:
        "Bekleyişin sona erdiği ana kadar geçen 40 dakikalık kesintisiz sabrı vurgular.",
      negative: {
        en: "We hadn't been standing in line for forty minutes before the morning batch came out.",
        tr: "Sabah fırını çıkmadan önce kırk dakikadır sırada beklemiyorduk.",
        highlight: "hadn't been standing",
      },
      question: {
        en: "Had you really been standing in line for forty minutes before the morning batch came out?",
        tr: "Sabah fırını çıkmadan önce gerçekten kırk dakikadır sırada mı bekliyordunuz?",
        highlight: "Had...been standing",
      },
      slots: [
        slot("subject", "Özne", "We"),
        slot("aux", "Süreç Köprüsü", "had been"),
        slot("verb", "Akış Fiili (V-ing)", "standing"),
        slot("complement", "Yer + Süre", "in line outside the bakery for nearly forty minutes"),
        slot("anchor", "Geçmiş Çıpa (V2)", "before the morning batch finally came out."),
      ],
    },
    "past-perfect": {
      en: "By the time my friend texted from the subway, the barista had already saved us the quiet window booth.",
      tr: "Arkadaşım metrodan mesaj attığında barista bizim için pencere kenarındaki sakin masayı çoktan ayırmıştı.",
      highlight: "had already saved",
      anchorClauseEn: "By the time my friend texted from the subway,",
      anchorLabelTr: "Mesaj geldi",
      timeContextTr:
        "Mesajın ulaştığı geçmiş andan daha önce yapılmış jesti Past Perfect ayırır.",
      negative: {
        en: "By the time my friend texted, the barista hadn't set aside the window booth yet.",
        tr: "Arkadaşım mesaj attığında barista pencere kenarındaki masayı henüz ayırmamıştı.",
        highlight: "hadn't set aside",
      },
      question: {
        en: "Had the barista already saved the window booth by the time your friend texted?",
        tr: "Arkadaşın mesaj attığında barista pencere kenarındaki masayı çoktan ayırmış mıydı?",
        highlight: "Had...saved",
      },
      slots: [
        slot("anchor", "2. Olay Çıpası (V2)", "By the time my friend texted from the subway,"),
        slot("subject", "Özne", "the barista"),
        slot("aux", "Önceki Geçmiş", "had already"),
        slot("verb", "Fiil (V3)", "saved"),
        slot("complement", "Nesne", "us the quiet window booth."),
      ],
    },
    "past-continuous": {
      en: "I was sketching rough notes over an espresso when my former mentor walked past the café window.",
      tr: "Bir espresso eşliğinde kaba notlar karalarken eski mentorum kafenin penceresinden geçti.",
      highlight: "was sketching",
      anchorClauseEn: "when my former mentor walked past the café window.",
      anchorLabelTr: "Mentoru geçti",
      timeContextTr:
        "Kafedeki sakin odaklanma anının beklenmedik karşılaşmayla bölündüğünü anlatır.",
      negative: {
        en: "I wasn't sketching notes anymore when my former mentor walked past the window.",
        tr: "Eski mentorum pencereden geçtiğinde artık not karalamıyordum.",
        highlight: "wasn't sketching",
      },
      question: {
        en: "Were you sketching notes over an espresso when your former mentor walked past?",
        tr: "Eski mentorun pencereden geçtiğinde espresso eşliğinde not mu karalıyordun?",
        highlight: "Were...sketching",
      },
      slots: [
        slot("subject", "Özne", "I"),
        slot("aux", "Geçmiş Akış", "was"),
        slot("verb", "Akış Fiili (V-ing)", "sketching"),
        slot("complement", "Sahne", "rough notes over an espresso"),
        slot("anchor", "Kesen Olay (V2)", "when my former mentor walked past the café window."),
      ],
    },
    "past-simple": {
      en: "Because the downtown espresso bar ran out of oat milk, we grabbed iced coffee across the street.",
      tr: "Şehir merkezindeki espresso barda yulaf sütü bittiği için caddenin karşısından buzlu kahve aldık.",
      highlight: "grabbed",
      anchorClauseEn: "Because the downtown espresso bar ran out of oat milk,",
      anchorLabelTr: "Sebep (V2)",
      timeContextTr:
        "Geçmişte tek seferde yaşanıp kapanan neden-sonuç zincirini net Past Simple taşır.",
      negative: {
        en: "We didn't grab coffee across the street because the line stretched around the block.",
        tr: "Sıra köşeyi döndüğü için caddenin karşısından kahve almadık.",
        highlight: "didn't grab",
      },
      question: {
        en: "Did you grab iced coffee across the street when they ran out of oat milk?",
        tr: "Yulaf sütü bitince caddenin karşısından buzlu kahve mi aldınız?",
        highlight: "Did...grab",
      },
      slots: [
        slot("anchor", "Sebep Cümleciği (V2)", "Because the downtown espresso bar ran out of oat milk,"),
        slot("subject", "Özne", "we"),
        slot("verb", "Ana Fiil (V2)", "grabbed"),
        slot("complement", "Nesne + Yer", "iced coffee across the street."),
      ],
    },
    "present-perfect-continuous": {
      en: "I have been nursing this cold brew at the corner table since noon while waiting for the rain to let up.",
      tr: "Yağmurun dinmesini beklerken öğleden beri köşe masada bu soğuk kahveyi yudumluyorum.",
      highlight: "have been nursing",
      anchorClauseEn: "since noon while waiting for the rain to let up.",
      anchorLabelTr: "Öğleden şimdiye",
      timeContextTr:
        "Öğlen başlayıp hâlâ aynı masada devam eden sakin bekleyiş sürecini hissettirir.",
      negative: {
        en: "I haven't been sitting at this corner table since noon — I only got here twenty minutes ago.",
        tr: "Öğleden beri bu köşe masada oturmuyorum — buraya sadece yirmi dakika önce geldim.",
        highlight: "haven't been sitting",
      },
      question: {
        en: "Have you been nursing that same cold brew at the corner table since noon?",
        tr: "Öğleden beri köşe masada aynı soğuk kahveyi mi yudumluyorsun?",
        highlight: "Have...been nursing",
      },
      slots: [
        slot("subject", "Özne", "I"),
        slot("aux", "Süreç Köprüsü", "have been"),
        slot("verb", "Akış Fiili (V-ing)", "nursing"),
        slot("complement", "Nesne + Yer", "this cold brew at the corner table"),
        slot("anchor", "Başlangıç + Bağlam", "since noon while waiting for the rain to let up."),
      ],
    },
    "present-perfect": {
      en: "This neighborhood roaster has redesigned its entire espresso menu, so half the regulars are trying new blends today.",
      tr: "Bu mahalle kavurucusu tüm espresso menüsünü yeniledi; bu yüzden müdavimlerin yarısı bugün yeni harmanlar deniyor.",
      highlight: "has redesigned",
      anchorClauseEn: "so half the regulars are trying new blends today.",
      anchorLabelTr: "Bugünkü etki",
      timeContextTr:
        "Yakın geçmişte yapılan menü yenilemesinin tam bugün kafe içinde yarattığı etkiyi bağlar.",
      negative: {
        en: "The roaster hasn't changed its house espresso blend in over five years.",
        tr: "Kavurucu beş yılı aşkın süredir kendi özel espresso harmanını değiştirmedi.",
        highlight: "hasn't changed",
      },
      question: {
        en: "Has the neighborhood roaster already redesigned its entire espresso menu?",
        tr: "Mahalle kavurucusu tüm espresso menüsünü şimdiden yeniledi mi?",
        highlight: "Has...redesigned",
      },
      slots: [
        slot("subject", "Özne", "This neighborhood roaster"),
        slot("aux", "have / has", "has"),
        slot("verb", "Fiil (V3)", "redesigned"),
        slot("complement", "Nesne", "its entire espresso menu,"),
        slot("anchor", "Bugünkü Sonuç", "so half the regulars are trying new blends today."),
      ],
    },
    "present-continuous": {
      en: "Right now, the barista is dialing in a single-origin Ethiopian roast before the afternoon rush hits.",
      tr: "Şu anda barista, öğleden sonraki yoğunluk başlamadan önce tek kökenli Etiyopya kavrumunu ayarlıyor.",
      highlight: "is dialing in",
      anchorClauseEn: "before the afternoon rush hits.",
      anchorLabelTr: "Yoğunluk öncesi",
      timeContextTr:
        "Tezgâhın arkasında tam şu an gerçekleşen hassas hazırlığı canlı aktarır.",
      negative: {
        en: "The café isn't serving pour-overs right now because the grinder is being calibrated.",
        tr: "Öğütücü kalibre edildiği için kafe şu anda filtre kahve servis etmiyor.",
        highlight: "isn't serving",
      },
      question: {
        en: "Is the barista dialing in a new Ethiopian roast before the afternoon rush hits?",
        tr: "Barista öğleden sonraki yoğunluktan önce yeni bir Etiyopya kavrumu mu ayarlıyor?",
        highlight: "Is...dialing in",
      },
      slots: [
        slot("anchor", "Anlık İşaret", "Right now,"),
        slot("subject", "Özne", "the barista"),
        slot("aux", "am / is / are", "is"),
        slot("verb", "Akış Fiili (V-ing)", "dialing in"),
        slot("complement", "Nesne + Zaman", "a single-origin Ethiopian roast before the rush hits."),
      ],
    },
    "present-simple": {
      en: "Unless I have an early flight, I avoid caffeine after two o'clock so my sleep stays consistent.",
      tr: "Erken bir uçuşum olmadıkça uykum düzenli kalsın diye saat ikiden sonra kafeinden kaçınırım.",
      highlight: "avoid",
      anchorClauseEn: "Unless I have an early flight,",
      anchorLabelTr: "Koşullu rutin",
      timeContextTr:
        "'Unless...' istisnasıyla birlikte kişisel yaşam kuralını Present Simple ile kurar.",
      negative: {
        en: "I don't order espresso after two o'clock because it disrupts my sleep.",
        tr: "Uykumu bozduğu için saat ikiden sonra espresso sipariş etmem.",
        highlight: "don't order",
      },
      question: {
        en: "Do you usually avoid caffeine after two o'clock unless you have an early flight?",
        tr: "Erken bir uçuşun olmadıkça genellikle saat ikiden sonra kafeinden kaçınır mısın?",
        highlight: "Do...avoid",
      },
      slots: [
        slot("anchor", "İstisna Koşulu", "Unless I have an early flight,"),
        slot("subject", "Özne", "I"),
        slot("verb", "Ana Fiil (V1)", "avoid"),
        slot("complement", "Kural + Amaç", "caffeine after two o'clock so my sleep stays consistent."),
      ],
    },
    "future-simple": {
      en: "If your train gets delayed again, I will hold our patio table and order your usual oat latte.",
      tr: "Trenin yine gecikirse bahçedeki masamızı tutacağım ve her zamanki yulaflı latteni sipariş edeceğim.",
      highlight: "will hold",
      anchorClauseEn: "If your train gets delayed again,",
      anchorLabelTr: "Koşul (Present!)",
      timeContextTr:
        "1. Tip koşulda 'If + Present Simple' şartı gerçekleşirse devreye girecek gönüllü sözü verir.",
      negative: {
        en: "I won't order your latte until your train actually pulls into the station.",
        tr: "Trenin gerçekten istasyona girene kadar latteni sipariş etmeyeceğim.",
        highlight: "won't order",
      },
      question: {
        en: "Will you hold our patio table if my train gets delayed again?",
        tr: "Trenim yine gecikirse bahçedeki masamızı tutacak mısın?",
        highlight: "Will...hold",
      },
      slots: [
        slot("anchor", "Gelecek Şartı (V1!)", "If your train gets delayed again,"),
        slot("subject", "Özne", "I"),
        slot("aux", "Gelecek", "will"),
        slot("verb", "Yalın Fiil (V1)", "hold"),
        slot("complement", "Söz", "our patio table and order your usual oat latte."),
      ],
    },
    "future-continuous": {
      en: "When your shuttle pulls up to the curb, I will be waiting just inside the glass doors with two warm cups.",
      tr: "Servisin kaldırıma yanaştığında elimde iki sıcak fincanla cam kapıların hemen içinde bekliyor olacağım.",
      highlight: "will be waiting",
      anchorClauseEn: "When your shuttle pulls up to the curb,",
      anchorLabelTr: "Servis varışı (V1)",
      timeContextTr:
        "Servisin durduğu gelecek anı karşılayan hazır sahneyi ('will be waiting') çizer.",
      negative: {
        en: "When your shuttle pulls up, I won't be standing out in the cold — I'll be right inside.",
        tr: "Servisin yanaştığında soğukta dışarıda bekliyor olmayacağım — hemen içeride olacağım.",
        highlight: "won't be standing",
      },
      question: {
        en: "Will you be waiting inside the glass doors when my shuttle pulls up?",
        tr: "Servisim yanaştığında cam kapıların içinde bekliyor olacak mısın?",
        highlight: "Will...be waiting",
      },
      slots: [
        slot("anchor", "Gelecek An (V1!)", "When your shuttle pulls up to the curb,"),
        slot("subject", "Özne", "I"),
        slot("aux", "will be", "will be"),
        slot("verb", "Akış Fiili (V-ing)", "waiting"),
        slot("complement", "Yer + Detay", "just inside the glass doors with two warm cups."),
      ],
    },
    "future-perfect": {
      en: "By the time we wrap up this conversation, the kitchen will have already closed for the evening.",
      tr: "Bu sohbeti bitirdiğimizde mutfak akşam servisi için çoktan kapanmış olacak.",
      highlight: "will have already closed",
      anchorClauseEn: "By the time we wrap up this conversation,",
      anchorLabelTr: "Sohbet bitimi",
      timeContextTr:
        "Sohbet bitmeden önce mutfağın kapanmış olacağı gerçeğini önceden haber verir.",
      negative: {
        en: "By the time we finish our coffee, the bakery won't have closed for the night yet.",
        tr: "Kahvemizi bitirdiğimizde fırın gece için henüz kapanmış olmayacak.",
        highlight: "won't have closed",
      },
      question: {
        en: "Will the kitchen have already closed by the time we wrap up this conversation?",
        tr: "Bu sohbeti bitirdiğimizde mutfak çoktan kapanmış olacak mı?",
        highlight: "Will...have already closed",
      },
      slots: [
        slot("anchor", "Sınır Anı (V1!)", "By the time we wrap up this conversation,"),
        slot("subject", "Özne", "the kitchen"),
        slot("aux", "will have", "will have already"),
        slot("verb", "Fiil (V3)", "closed"),
        slot("complement", "Zaman", "for the evening."),
      ],
    },
    "future-perfect-continuous": {
      en: "If the flight slips another twenty minutes, we will have been waiting at this café table for nearly two hours.",
      tr: "Uçuş bir yirmi dakika daha sarkarsa neredeyse iki saattir bu kafe masasında bekliyor olacağız.",
      highlight: "will have been waiting",
      anchorClauseEn: "If the flight slips another twenty minutes,",
      anchorLabelTr: "+20 dk gecikme",
      timeContextTr:
        "Gelecekteki olası ek gecikmeyle birlikte toplam bekleme süresinin iki saate dayanacağını gösterir.",
      negative: {
        en: "Even if the flight slips ten minutes, we won't have been waiting for two full hours.",
        tr: "Uçuş on dakika sarsa bile henüz tam iki saattir bekliyor olmayacağız.",
        highlight: "won't have been waiting",
      },
      question: {
        en: "If the flight slips another twenty minutes, will we have been waiting for nearly two hours?",
        tr: "Uçuş bir yirmi dakika daha sarkarsa neredeyse iki saattir bekliyor olacak mıyız?",
        highlight: "will...have been waiting",
      },
      slots: [
        slot("anchor", "Koşul + Dönüm", "If the flight slips another twenty minutes,"),
        slot("subject", "Özne", "we"),
        slot("aux", "will have been", "will have been"),
        slot("verb", "Akış Fiili (V-ing)", "waiting"),
        slot("complement", "Yer + Süre", "at this café table for nearly two hours."),
      ],
    },
  },
  rain: {
    "past-perfect-continuous": {
      en: "Because storm fronts had been dumping heavy rain across the valley for three days, county crews closed the canyon road.",
      tr: "Fırtına cepheleri üç gündür vadiye şiddetli yağmur boşalttığı için ilçe ekipleri kanyon yolunu kapattı.",
      highlight: "had been dumping",
      anchorClauseEn: "county crews closed the canyon road.",
      anchorLabelTr: "Yol kapatıldı (V2)",
      timeContextTr:
        "Yolun kapatılmasına sebep olan 3 günlük kesintisiz yağış birikimini açıklar.",
      negative: {
        en: "It hadn't been raining hard enough to close the canyon road until Thursday night.",
        tr: "Perşembe gecesine kadar kanyon yolunu kapatacak kadar şiddetli yağmur yağmıyordu.",
        highlight: "hadn't been raining",
      },
      question: {
        en: "Had storm fronts been dumping rain across the valley for three days before the road closed?",
        tr: "Yol kapanmadan önce fırtına cepheleri üç gündür vadiye yağmur mu boşaltıyordu?",
        highlight: "Had...been dumping",
      },
      slots: [
        slot("subject", "Sebep Öznesi", "Because storm fronts"),
        slot("aux", "Süreç Köprüsü", "had been"),
        slot("verb", "Akış Fiili (V-ing)", "dumping"),
        slot("complement", "Nesne + Süre", "heavy rain across the valley for three days,"),
        slot("anchor", "Sonuç Olayı (V2)", "county crews closed the canyon road."),
      ],
    },
    "past-perfect": {
      en: "By the time the hikers reached the ridge overlook, the afternoon downpour had already cleared into crisp sunlight.",
      tr: "Yürüyüşçüler sırt seyir noktasına ulaştığında öğleden sonraki sağanak çoktan berrak gün ışığına dönmüştü.",
      highlight: "had already cleared",
      anchorClauseEn: "By the time the hikers reached the ridge overlook,",
      anchorLabelTr: "Sırta ulaştılar",
      timeContextTr:
        "Yürüyüşçülerin zirveye çıkmasından daha önce havanın açılmış olduğunu vurgular.",
      negative: {
        en: "By the time the hikers reached the ridge, the heavy fog hadn't cleared yet.",
        tr: "Yürüyüşçüler sırta ulaştığında yoğun sis henüz dağılmamıştı.",
        highlight: "hadn't cleared",
      },
      question: {
        en: "Had the afternoon downpour already cleared by the time the hikers reached the ridge?",
        tr: "Yürüyüşçüler sırta ulaştığında öğleden sonraki sağanak çoktan açılmış mıydı?",
        highlight: "Had...cleared",
      },
      slots: [
        slot("anchor", "2. Geçmiş Çıpa (V2)", "By the time the hikers reached the ridge overlook,"),
        slot("subject", "Özne", "the afternoon downpour"),
        slot("aux", "Önceki Geçmiş", "had already"),
        slot("verb", "Fiil (V3)", "cleared"),
        slot("complement", "Sonuç", "into crisp sunlight."),
      ],
    },
    "past-continuous": {
      en: "Dark clouds were rolling in over the harbor when the ferry captain announced an earlier departure.",
      tr: "Feribot kaptanı daha erken kalkış duyurduğunda kara bulutlar limanın üzerine doğru yuvarlanıyordu.",
      highlight: "were rolling in",
      anchorClauseEn: "when the ferry captain announced an earlier departure.",
      anchorLabelTr: "Kaptan duyurdu",
      timeContextTr:
        "Kaptanın erken kalkış kararını tetikleyen dramatik atmosferi arka planda oynatır.",
      negative: {
        en: "Rain clouds weren't rolling in yet when the ferry left the dock.",
        tr: "Feribot iskeleden ayrıldığında yağmur bulutları henüz yaklaşmıyordu.",
        highlight: "weren't rolling in",
      },
      question: {
        en: "Were dark clouds already rolling in over the harbor when the captain made the announcement?",
        tr: "Kaptan duyuruyu yaptığında kara bulutlar limanın üzerine doğru çoktan yaklaşıyor muydu?",
        highlight: "Were...rolling in",
      },
      slots: [
        slot("subject", "Özne", "Dark clouds"),
        slot("aux", "Geçmiş Akış", "were"),
        slot("verb", "Akış Fiili (V-ing)", "rolling in"),
        slot("complement", "Yer", "over the harbor"),
        slot("anchor", "Kesen Olay (V2)", "when the ferry captain announced an earlier departure."),
      ],
    },
    "past-simple": {
      en: "A sudden Pacific squall drenched the coastal highway right after sunset yesterday.",
      tr: "Dün gün batımından hemen sonra ani bir Pasifik fırtınası sahil otoyolunu sırılsıklam etti.",
      highlight: "drenched",
      anchorClauseEn: "right after sunset yesterday.",
      anchorLabelTr: "Dün gün batımı",
      timeContextTr:
        "'yesterday' ile kesin olarak kapanmış tek bir hava olayını güçlü bir V2 fiille anlatır.",
      negative: {
        en: "The Pacific squall didn't reach the inland valley yesterday evening.",
        tr: "Pasifik fırtınası dün akşam iç vadiye ulaşmadı.",
        highlight: "didn't reach",
      },
      question: {
        en: "Did that Pacific squall drench the coastal highway right after sunset yesterday?",
        tr: "Dün gün batımından hemen sonra o Pasifik fırtınası sahil otoyolunu sırılsıklam etti mi?",
        highlight: "Did...drench",
      },
      slots: [
        slot("subject", "Özne", "A sudden Pacific squall"),
        slot("verb", "Ana Fiil (V2)", "drenched"),
        slot("complement", "Nesne", "the coastal highway"),
        slot("anchor", "Kapalı Zaman", "right after sunset yesterday."),
      ],
    },
    "present-perfect-continuous": {
      en: "A steady drizzle has been falling across the Northwest since dawn, leaving every pine trail slick with mud.",
      tr: "Şafaktan beri Kuzeybatı boyunca düzenli bir çisenti yağıyor ve tüm çam patikalarını çamurla kayganlaştırıyor.",
      highlight: "has been falling",
      anchorClauseEn: "since dawn, leaving every pine trail slick with mud.",
      anchorLabelTr: "Şafaktan şimdiye",
      timeContextTr:
        "Şafaktan beri kesilmeden süren yağışın şu an doğada gözle görülen ıslak sonucunu aktarır.",
      negative: {
        en: "It hasn't been snowing in the foothills since Monday — the temperatures warmed up.",
        tr: "Sıcaklıklar arttığı için pazartesiden beri eteklere kar yağmıyor.",
        highlight: "hasn't been snowing",
      },
      question: {
        en: "Has that steady drizzle been falling across the valley since dawn?",
        tr: "Şafaktan beri vadi boyunca o düzenli çisenti mi yağıyor?",
        highlight: "Has...been falling",
      },
      slots: [
        slot("subject", "Özne", "A steady drizzle"),
        slot("aux", "Süreç Köprüsü", "has been"),
        slot("verb", "Akış Fiili (V-ing)", "falling"),
        slot("complement", "Yer", "across the Northwest"),
        slot("anchor", "Başlangıç + Etki", "since dawn, leaving every pine trail slick."),
      ],
    },
    "present-perfect": {
      en: "Repeated spring showers have replenished the mountain reservoirs, so water restrictions are no longer necessary.",
      tr: "Tekrarlayan bahar sağanakları dağ barajlarını yeniden doldurdu; bu yüzden su kısıtlamalarına artık gerek yok.",
      highlight: "have replenished",
      anchorClauseEn: "so water restrictions are no longer necessary.",
      anchorLabelTr: "Bugün barajlar dolu",
      timeContextTr:
        "Son haftalardaki yağışların bugün yarattığı somut ve olumlu sonucu öne çıkarır.",
      negative: {
        en: "Spring showers haven't replenished the southern reservoirs enough to lift the drought alert.",
        tr: "Bahar yağmurları kuraklık uyarısını kaldıracak kadar güney barajlarını henüz doldurmadı.",
        highlight: "haven't replenished",
      },
      question: {
        en: "Have this month's showers replenished the mountain reservoirs enough for summer?",
        tr: "Bu ayki yağmurlar dağ barajlarını yaz için yeterince doldurdu mu?",
        highlight: "Have...replenished",
      },
      slots: [
        slot("subject", "Özne", "Repeated spring showers"),
        slot("aux", "have / has", "have"),
        slot("verb", "Fiil (V3)", "replenished"),
        slot("complement", "Nesne", "the mountain reservoirs,"),
        slot("anchor", "Bugünkü Sonuç", "so water restrictions are no longer necessary."),
      ],
    },
    "present-continuous": {
      en: "Look at the radar — a fast-moving cold front is sweeping across the Midwest right now.",
      tr: "Radara bak — hızlı ilerleyen bir soğuk cephe şu anda Ortabatı'yı boydan boya geçiyor.",
      highlight: "is sweeping",
      anchorClauseEn: "Look at the radar —",
      anchorLabelTr: "Canlı radar anı",
      timeContextTr:
        "Gözle görülen anlık doğa hareketini ('Look at...') canlı akışla yakalar.",
      negative: {
        en: "The cold front isn't moving north anymore — it's stalling over the lake.",
        tr: "Soğuk cephe artık kuzeye ilerlemiyor — gölün üzerinde sabitleniyor.",
        highlight: "isn't moving",
      },
      question: {
        en: "Is that fast-moving cold front sweeping across the Midwest right now?",
        tr: "O hızlı soğuk cephe şu anda Ortabatı'yı boydan boya mı geçiyor?",
        highlight: "Is...sweeping",
      },
      slots: [
        slot("anchor", "Anlık Dikkat", "Look at the radar —"),
        slot("subject", "Özne", "a fast-moving cold front"),
        slot("aux", "am / is / are", "is"),
        slot("verb", "Akış Fiili (V-ing)", "sweeping"),
        slot("complement", "Yer + Zaman", "across the Midwest right now."),
      ],
    },
    "present-simple": {
      en: "Whenever warm ocean air meets the coastal mountains, dense fog blankets the bay within minutes.",
      tr: "Ilık okyanus havası kıyı dağlarıyla her buluştuğunda yoğun sis dakikalar içinde körfezi kaplar.",
      highlight: "blankets",
      anchorClauseEn: "Whenever warm ocean air meets the coastal mountains,",
      anchorLabelTr: "Doğa yasası",
      timeContextTr:
        "Her zaman geçerli bilimsel doğa olaylarını (0. Tip koşul) Present Simple ifade eder.",
      negative: {
        en: "Coastal fog doesn't linger past noon once the inland valley heats up.",
        tr: "İç vadi ısındığında kıyı sisi öğleden sonraya kalmaz.",
        highlight: "doesn't linger",
      },
      question: {
        en: "Does dense fog blanket the bay whenever warm ocean air meets the mountains?",
        tr: "Ilık okyanus havası dağlarla her buluştuğunda yoğun sis körfezi kaplar mı?",
        highlight: "Does...blanket",
      },
      slots: [
        slot("anchor", "Doğa Koşulu (V1)", "Whenever warm ocean air meets the coastal mountains,"),
        slot("subject", "Özne", "dense fog"),
        slot("verb", "Ana Fiil (V-s)", "blankets"),
        slot("complement", "Etki", "the bay within minutes."),
      ],
    },
    "future-simple": {
      en: "If the wind shifts east overnight, temperatures will drop nearly fifteen degrees by morning.",
      tr: "Rüzgâr gece doğuya dönerse sabahleyin sıcaklıklar neredeyse on beş derece düşecek.",
      highlight: "will drop",
      anchorClauseEn: "If the wind shifts east overnight,",
      anchorLabelTr: "Gece rüzgârı (V1)",
      timeContextTr:
        "Meteorolojik şarta bağlı gelecek tahminini ('If + V1 → will + V1') gösterir.",
      negative: {
        en: "Temperatures won't drop below freezing overnight unless the sky clears completely.",
        tr: "Gökyüzü tamamen açılmadıkça gece sıcaklıklar donma noktasının altına düşmeyecek.",
        highlight: "won't drop",
      },
      question: {
        en: "Will temperatures drop fifteen degrees by morning if the wind shifts east?",
        tr: "Rüzgâr doğuya dönerse sabaha kadar sıcaklıklar on beş derece düşecek mi?",
        highlight: "Will...drop",
      },
      slots: [
        slot("anchor", "Gelecek Şartı (V1!)", "If the wind shifts east overnight,"),
        slot("subject", "Özne", "temperatures"),
        slot("aux", "Gelecek", "will"),
        slot("verb", "Yalın Fiil (V1)", "drop"),
        slot("complement", "Miktar + Zaman", "nearly fifteen degrees by morning."),
      ],
    },
    "future-continuous": {
      en: "Around dusk tomorrow, freezing rain will be sweeping across the northern interstate, so plan to leave early.",
      tr: "Yarın alacakaranlıkta dondurucu yağmur kuzey otoyolunu süpürüyor olacak; o yüzden erken yola çıkmayı planla.",
      highlight: "will be sweeping",
      anchorClauseEn: "Around dusk tomorrow,",
      anchorLabelTr: "Yarın akşamüstü",
      timeContextTr:
        "Yarın akşamüstü sürüş anında yolda devam edecek hava koşulunu önceden resmeder.",
      negative: {
        en: "Around dusk tomorrow, freezing rain won't be affecting the southern route.",
        tr: "Yarın alacakaranlıkta dondurucu yağmur güney güzergâhını etkiliyor olmayacak.",
        highlight: "won't be affecting",
      },
      question: {
        en: "Will freezing rain still be sweeping across the northern interstate around dusk tomorrow?",
        tr: "Yarın alacakaranlıkta dondurucu yağmur hâlâ kuzey otoyolunu mu süpürüyor olacak?",
        highlight: "Will...be sweeping",
      },
      slots: [
        slot("anchor", "Gelecek Saat", "Around dusk tomorrow,"),
        slot("subject", "Özne", "freezing rain"),
        slot("aux", "will be", "will be"),
        slot("verb", "Akış Fiili (V-ing)", "sweeping"),
        slot("complement", "Güzergâh", "across the northern interstate."),
      ],
    },
    "future-perfect": {
      en: "By the time commuters hit the road at seven, the storm system will have moved well offshore.",
      tr: "İşe gidenler saat yedide yola çıktığında fırtına sistemi kıyıdan hayli uzaklaşmış olacak.",
      highlight: "will have moved",
      anchorClauseEn: "By the time commuters hit the road at seven,",
      anchorLabelTr: "Sabah 07:00 sınırı",
      timeContextTr:
        "Sabah 7 trafiğinden önce fırtınanın tamamlanıp geçmiş olacağını garanti eder.",
      negative: {
        en: "By seven in the morning, the floodwaters won't have receded from the underpass yet.",
        tr: "Sabah saat yedide sel suları alt geçitten henüz çekilmiş olmayacak.",
        highlight: "won't have receded",
      },
      question: {
        en: "Will the storm system have moved offshore by the time commuters hit the road at seven?",
        tr: "İşe gidenler saat yedide yola çıktığında fırtına sistemi kıyıdan uzaklaşmış olacak mı?",
        highlight: "Will...have moved",
      },
      slots: [
        slot("anchor", "Son Tarih Çıpası (V1!)", "By the time commuters hit the road at seven,"),
        slot("subject", "Özne", "the storm system"),
        slot("aux", "will have", "will have"),
        slot("verb", "Fiil (V3)", "moved"),
        slot("complement", "Konum", "well offshore."),
      ],
    },
    "future-perfect-continuous": {
      en: "By sunrise tomorrow, this relentless gale will have been battering the coastline for thirty-six hours straight.",
      tr: "Yarın gün doğumunda bu amansız fırtına aralıksız otuz altı saattir kıyı şeridini dövüyor olacak.",
      highlight: "will have been battering",
      anchorClauseEn: "By sunrise tomorrow,",
      anchorLabelTr: "Yarın gün doğumu",
      timeContextTr:
        "Gün doğumu sınırında fırtınanın toplam 36 saatlik kesintisiz süresini vurgular.",
      negative: {
        en: "By sunrise, the gale won't have been blowing for thirty-six hours if it breaks overnight.",
        tr: "Gece diner ise gün doğumunda fırtına otuz altı saattir esiyor olmayacak.",
        highlight: "won't have been blowing",
      },
      question: {
        en: "By sunrise tomorrow, will this gale have been battering the coastline for thirty-six hours?",
        tr: "Yarın gün doğumunda bu fırtına otuz altı saattir kıyı şeridini mi dövüyor olacak?",
        highlight: "will...have been battering",
      },
      slots: [
        slot("anchor", "Gelecek Dönüm Noktası", "By sunrise tomorrow,"),
        slot("subject", "Özne", "this relentless gale"),
        slot("aux", "will have been", "will have been"),
        slot("verb", "Akış Fiili (V-ing)", "battering"),
        slot("complement", "Nesne + Süre", "the coastline for thirty-six hours straight."),
      ],
    },
  },
  book: {
    "past-perfect-continuous": {
      en: "She had been annotating dense historical biographies for months before she finally outlined her own debut novel.",
      tr: "Kendi ilk romanının taslağını sonunda çıkarmadan önce aylardır yoğun tarihî biyografilere notlar düşüyordu.",
      highlight: "had been annotating",
      anchorClauseEn: "before she finally outlined her own debut novel.",
      anchorLabelTr: "Taslak çıktı (V2)",
      timeContextTr:
        "Roman taslağından önceki aylarca süren kesintisiz araştırma emeğini gösterir.",
      negative: {
        en: "She hadn't been annotating historical biographies for long before the plot clicked into place.",
        tr: "Kurgu yerine oturmadan önce çok uzun süredir tarihî biyografilere not düşmüyordu.",
        highlight: "hadn't been annotating",
      },
      question: {
        en: "Had she been annotating historical biographies for months before she outlined her debut novel?",
        tr: "İlk romanının taslağını çıkarmadan önce aylardır tarihî biyografilere mi not düşüyordu?",
        highlight: "Had...been annotating",
      },
      slots: [
        slot("subject", "Özne", "She"),
        slot("aux", "Süreç Köprüsü", "had been"),
        slot("verb", "Akış Fiili (V-ing)", "annotating"),
        slot("complement", "Nesne + Süre", "dense historical biographies for months"),
        slot("anchor", "Geçmiş Çıpa (V2)", "before she finally outlined her own debut novel."),
      ],
    },
    "past-perfect": {
      en: "Before the book club met on Thursday, every member had already underlined the same pivotal chapter.",
      tr: "Kitap kulübü perşembe günü buluşmadan önce her üye aynı dönüm noktası bölümünün altını çoktan çizmişti.",
      highlight: "had already underlined",
      anchorClauseEn: "Before the book club met on Thursday,",
      anchorLabelTr: "Kulüp buluştu",
      timeContextTr:
        "Toplantı başlamadan önce tüm üyelerin tamamladığı ortak okumayı Past Perfect işaretler.",
      negative: {
        en: "Before the book club met on Thursday, half the members hadn't finished the final chapter yet.",
        tr: "Kitap kulübü perşembe günü buluşmadan önce üyelerin yarısı son bölümü henüz bitirmemişti.",
        highlight: "hadn't finished",
      },
      question: {
        en: "Had every member already underlined that chapter before the book club met?",
        tr: "Kitap kulübü buluşmadan önce her üye o bölümün altını çoktan çizmiş miydi?",
        highlight: "Had...underlined",
      },
      slots: [
        slot("anchor", "2. Geçmiş Çıpa (V2)", "Before the book club met on Thursday,"),
        slot("subject", "Özne", "every member"),
        slot("aux", "Önceki Geçmiş", "had already"),
        slot("verb", "Fiil (V3)", "underlined"),
        slot("complement", "Nesne", "the same pivotal chapter."),
      ],
    },
    "past-continuous": {
      en: "I was turning the final page of the trilogy when the boarding gate announced our flight.",
      tr: "Biniş kapısı uçuşumuzu anons ettiğinde üçlemenin son sayfasını çeviriyordum.",
      highlight: "was turning",
      anchorClauseEn: "when the boarding gate announced our flight.",
      anchorLabelTr: "Uçuş anons edildi",
      timeContextTr:
        "Kitabın doruk anıyla anonsun tam üst üste bindiği sinematik kesişimi anlatır.",
      negative: {
        en: "I wasn't reading the trilogy anymore when the gate agent called our group.",
        tr: "Kapı görevlisi grubumuzu çağırdığında artık üçlemeyi okumuyordum.",
        highlight: "wasn't reading",
      },
      question: {
        en: "Were you really turning the final page when the gate announced your flight?",
        tr: "Kapı uçuşunu anons ettiğinde gerçekten son sayfayı mı çeviriyordun?",
        highlight: "Were...turning",
      },
      slots: [
        slot("subject", "Özne", "I"),
        slot("aux", "Geçmiş Akış", "was"),
        slot("verb", "Akış Fiili (V-ing)", "turning"),
        slot("complement", "Nesne", "the final page of the trilogy"),
        slot("anchor", "Kesen Olay (V2)", "when the boarding gate announced our flight."),
      ],
    },
    "past-simple": {
      en: "Even though the memoir ran over five hundred pages, I devoured the entire book over one rainy weekend.",
      tr: "Anı kitabı beş yüz sayfayı aşsa da yağmurlu bir hafta sonunda kitabın tamamını bir solukta bitirdim.",
      highlight: "devoured",
      anchorClauseEn: "over one rainy weekend.",
      anchorLabelTr: "Geçmiş hafta sonu",
      timeContextTr:
        "Geçmişte tek bir hafta sonunda başlayıp biten kapalı okuma deneyimini aktarır.",
      negative: {
        en: "I didn't finish the five-hundred-page memoir over a single weekend.",
        tr: "Beş yüz sayfalık anı kitabını tek bir hafta sonunda bitirmedim.",
        highlight: "didn't finish",
      },
      question: {
        en: "Did you really devour that entire five-hundred-page memoir over one weekend?",
        tr: "O beş yüz sayfalık anı kitabının tamamını gerçekten tek hafta sonunda mı bitirdin?",
        highlight: "Did...devour",
      },
      slots: [
        slot("anchor", "Zıtlık Bağlacı", "Even though the memoir ran over five hundred pages,"),
        slot("subject", "Özne", "I"),
        slot("verb", "Ana Fiil (V2)", "devoured"),
        slot("complement", "Nesne + Kapalı Zaman", "the entire book over one rainy weekend."),
      ],
    },
    "present-perfect-continuous": {
      en: "I have been working my way through classic American essays all spring without skipping a single Sunday.",
      tr: "Bütün bahar tek bir pazar gününü bile atlamadan klasik Amerikan denemelerini okuyorum.",
      highlight: "have been working",
      anchorClauseEn: "all spring without skipping a single Sunday.",
      anchorLabelTr: "Bütün bahar → şimdi",
      timeContextTr:
        "Bahar boyunca kopmadan bugünlere kadar devam eden okuma disiplinini vurgular.",
      negative: {
        en: "I haven't been reading fiction lately because my research papers take up every evening.",
        tr: "Araştırma makalelerim her akşamımı aldığı için son zamanlarda kurgu okumuyorum.",
        highlight: "haven't been reading",
      },
      question: {
        en: "Have you been working your way through classic American essays all spring?",
        tr: "Bütün bahar klasik Amerikan denemelerini mi okuyorsun?",
        highlight: "Have...been working",
      },
      slots: [
        slot("subject", "Özne", "I"),
        slot("aux", "Süreç Köprüsü", "have been"),
        slot("verb", "Akış Fiili (V-ing)", "working my way through"),
        slot("complement", "Nesne", "classic American essays"),
        slot("anchor", "Süre", "all spring without skipping a single Sunday."),
      ],
    },
    "present-perfect": {
      en: "I have read fourteen nonfiction books so far this year, which has completely reshaped how I take notes.",
      tr: "Bu yıl şu ana kadar on dört kurgu dışı kitap okudum; bu da not alma biçimimi tamamen değiştirdi.",
      highlight: "have read",
      anchorClauseEn: "so far this year,",
      anchorLabelTr: "Bu yıl (hâlâ açık)",
      timeContextTr:
        "Yıl henüz bitmediği ('so far this year') ve elde net sayısal sonuç ('14 kitap') olduğu için Present Perfect kullanılır.",
      negative: {
        en: "I haven't read a single biography yet this year, even though three are sitting on my shelf.",
        tr: "Rafımda üç tane dursa da bu yıl henüz tek bir biyografi okumadım.",
        highlight: "haven't read",
      },
      question: {
        en: "Have you really read fourteen nonfiction books so far this year?",
        tr: "Bu yıl şu ana kadar gerçekten on dört kurgu dışı kitap okudun mu?",
        highlight: "Have...read",
      },
      slots: [
        slot("subject", "Özne", "I"),
        slot("aux", "have / has", "have"),
        slot("verb", "Fiil (V3)", "read"),
        slot("complement", "Miktar Sonucu", "fourteen nonfiction books"),
        slot("anchor", "Açık Zaman", "so far this year."),
      ],
    },
    "present-continuous": {
      en: "These weeks, I am comparing two translations of the same novel to notice how tone shifts between eras.",
      tr: "Bu haftalarda üslubun dönemler arasında nasıl değiştiğini görmek için aynı romanın iki çevirisini karşılaştırıyorum.",
      highlight: "am comparing",
      anchorClauseEn: "These weeks,",
      anchorLabelTr: "Bu haftalarda",
      timeContextTr:
        "Tam şu saniye olmasa bile içinde bulunulan haftalarda aktif yürüyen geçici projeyi gösterir.",
      negative: {
        en: "I'm not comparing both translations anymore — I chose the sharper modern edition.",
        tr: "Artık iki çeviriyi karşılaştırmıyorum — daha keskin modern baskıyı seçtim.",
        highlight: "I'm not comparing",
      },
      question: {
        en: "Are you comparing two translations of the same novel these weeks?",
        tr: "Bu haftalarda aynı romanın iki çevirisini mi karşılaştırıyorsun?",
        highlight: "Are...comparing",
      },
      slots: [
        slot("anchor", "Geçici Dönem", "These weeks,"),
        slot("subject", "Özne", "I"),
        slot("aux", "am / is / are", "am"),
        slot("verb", "Akış Fiili (V-ing)", "comparing"),
        slot("complement", "Nesne + Amaç", "two translations of the same novel to notice tone shifts."),
      ],
    },
    "present-simple": {
      en: "Before I turn off the lamp at night, I always jot down one memorable sentence from whatever I read.",
      tr: "Gece lambayı kapatmadan önce okuduğum kitaptan mutlaka akılda kalıcı bir cümle not alırım.",
      highlight: "jot down",
      anchorClauseEn: "Before I turn off the lamp at night,",
      anchorLabelTr: "Her gece rutini",
      timeContextTr:
        "Her gece yinelenen kişisel okuma ritüelini Present Simple yalınlığıyla verir.",
      negative: {
        en: "I don't read on my phone at night because the bright screen keeps me awake.",
        tr: "Parlak ekran beni uyanık tuttuğu için gece telefonumdan kitap okumam.",
        highlight: "don't read",
      },
      question: {
        en: "Do you always jot down a memorable sentence before you turn off the lamp?",
        tr: "Lambayı kapatmadan önce her zaman akılda kalıcı bir cümle not alır mısın?",
        highlight: "Do...jot down",
      },
      slots: [
        slot("anchor", "Rutin Zamanı", "Before I turn off the lamp at night,"),
        slot("subject", "Özne", "I"),
        slot("verb", "Ana Fiil (V1)", "always jot down"),
        slot("complement", "Nesne", "one memorable sentence from whatever I read."),
      ],
    },
    "future-simple": {
      en: "As soon as the paperback edition comes out next month, I will send a copy to my brother.",
      tr: "Gelecek ay karton kapaklı baskı çıkar çıkmaz kardeşime bir kopya göndereceğim.",
      highlight: "will send",
      anchorClauseEn: "As soon as the paperback edition comes out next month,",
      anchorLabelTr: "Baskı çıkınca (V1)",
      timeContextTr:
        "'As soon as + Present Simple' şartıyla bağlı gelecek kararını kurar.",
      negative: {
        en: "I won't lend out my annotated copy until the paperback edition comes out.",
        tr: "Karton kapaklı baskı çıkana kadar notlu kopyamı ödünç vermeyeceğim.",
        highlight: "won't lend out",
      },
      question: {
        en: "Will you send a copy to your brother as soon as the paperback edition comes out?",
        tr: "Karton kapaklı baskı çıkar çıkmaz kardeşine bir kopya gönderecek misin?",
        highlight: "Will...send",
      },
      slots: [
        slot("anchor", "Gelecek Koşulu (V1!)", "As soon as the paperback edition comes out next month,"),
        slot("subject", "Özne", "I"),
        slot("aux", "Gelecek", "will"),
        slot("verb", "Yalın Fiil (V1)", "send"),
        slot("complement", "Nesne", "a copy to my brother."),
      ],
    },
    "future-continuous": {
      en: "While everyone else fights airport crowds on Friday night, I will be reading quietly on the overnight train.",
      tr: "Cuma akşamı herkes havalimanı kalabalığıyla boğuşurken ben gece treninde sessizce kitap okuyor olacağım.",
      highlight: "will be reading",
      anchorClauseEn: "While everyone else fights airport crowds on Friday night,",
      anchorLabelTr: "Cuma akşamı",
      timeContextTr:
        "Gelecekteki iki eşzamanlı sahneyi kontrastla canlandırır ('While + V1 → will be + V-ing').",
      negative: {
        en: "On Friday night, I won't be checking work emails — I'll be reading on the train.",
        tr: "Cuma akşamı iş e-postalarına bakıyor olmayacağım — trende kitap okuyor olacağım.",
        highlight: "won't be checking",
      },
      question: {
        en: "Will you be reading on the overnight train while everyone else fights airport crowds?",
        tr: "Herkes havalimanı kalabalığıyla boğuşurken sen gece treninde kitap mı okuyor olacaksın?",
        highlight: "Will...be reading",
      },
      slots: [
        slot("anchor", "Paralel Gelecek (V1!)", "While everyone else fights airport crowds on Friday night,"),
        slot("subject", "Özne", "I"),
        slot("aux", "will be", "will be"),
        slot("verb", "Akış Fiili (V-ing)", "reading"),
        slot("complement", "Yer", "quietly on the overnight train."),
      ],
    },
    "future-perfect": {
      en: "By the time December rolls around, I will have finished every single book on my annual reading list.",
      tr: "Aralık ayı geldiğinde yıllık okuma listemdeki her bir kitabı bitirmiş olacağım.",
      highlight: "will have finished",
      anchorClauseEn: "By the time December rolls around,",
      anchorLabelTr: "Aralık sınırı",
      timeContextTr:
        "Yıl sonu sınırına ulaşıldığında hedefin %100 tamamlanmış olacağını vurgular.",
      negative: {
        en: "By the time December rolls around, I won't have finished the thickest history volumes yet.",
        tr: "Aralık ayı geldiğinde en kalın tarih ciltlerini henüz bitirmiş olmayacağım.",
        highlight: "won't have finished",
      },
      question: {
        en: "Will you have finished every book on your annual list by the time December rolls around?",
        tr: "Aralık ayı geldiğinde yıllık listendeki her kitabı bitirmiş olacak mısın?",
        highlight: "Will...have finished",
      },
      slots: [
        slot("anchor", "Son Tarih Çıpası (V1!)", "By the time December rolls around,"),
        slot("subject", "Özne", "I"),
        slot("aux", "will have", "will have"),
        slot("verb", "Fiil (V3)", "finished"),
        slot("complement", "Hedef", "every single book on my annual reading list."),
      ],
    },
    "future-perfect-continuous": {
      en: "By next October, our neighborhood book club will have been meeting every second Tuesday for five straight years.",
      tr: "Gelecek ekimde mahalle kitap kulübümüz üst üste beş yıldır her ikinci salı toplanıyor olacak.",
      highlight: "will have been meeting",
      anchorClauseEn: "By next October,",
      anchorLabelTr: "Gelecek Ekim",
      timeContextTr:
        "Gelecek Ekim dönüm noktasında 5 yıllık kesintisiz kulüp geleneğini ölçer.",
      negative: {
        en: "By next October, our book club won't have been meeting at the library for five years yet.",
        tr: "Gelecek ekimde kitap kulübümüz henüz beş yıldır kütüphanede toplanıyor olmayacak.",
        highlight: "won't have been meeting",
      },
      question: {
        en: "By next October, will your book club have been meeting every second Tuesday for five years?",
        tr: "Gelecek ekimde kitap kulübünüz beş yıldır her ikinci salı toplanıyor olacak mı?",
        highlight: "will...have been meeting",
      },
      slots: [
        slot("anchor", "Gelecek Dönüm Noktası", "By next October,"),
        slot("subject", "Özne", "our neighborhood book club"),
        slot("aux", "will have been", "will have been"),
        slot("verb", "Akış Fiili (V-ing)", "meeting"),
        slot("complement", "Ritim + Süre", "every second Tuesday for five straight years."),
      ],
    },
  },
  flight: {
    "past-perfect-continuous": {
      en: "Before the airline finally opened a new gate, stranded passengers had been waiting near Terminal B for nearly five hours.",
      tr: "Hava yolu sonunda yeni bir kapı açmadan önce mahsur kalan yolcular yaklaşık beş saattir Terminal B yakınında bekliyorlardı.",
      highlight: "had been waiting",
      anchorClauseEn: "Before the airline finally opened a new gate,",
      anchorLabelTr: "Yeni kapı (V2)",
      timeContextTr:
        "Kapı açılma anına gelindiğinde birikmiş 5 saatlik bekleyişi vurgular.",
      negative: {
        en: "Before the gate reopened, passengers hadn't been receiving clear updates from the desk.",
        tr: "Kapı yeniden açılmadan önce yolcular bankodan net bilgi almıyorlardı.",
        highlight: "hadn't been receiving",
      },
      question: {
        en: "How long had passengers been waiting near Terminal B before the airline opened a new gate?",
        tr: "Hava yolu yeni bir kapı açmadan önce yolcular ne zamandır Terminal B yakınında bekliyorlardı?",
        highlight: "had...been waiting",
      },
      slots: [
        slot("anchor", "Geçmiş Sınır (V2)", "Before the airline finally opened a new gate,"),
        slot("subject", "Özne", "stranded passengers"),
        slot("aux", "had been", "had been"),
        slot("verb", "Akış Fiili (V-ing)", "waiting"),
        slot("complement", "Yer + Süre", "near Terminal B for nearly five hours."),
      ],
    },
    "past-perfect": {
      en: "By the time we reached the check-in counter, the agent had already rebooked us onto the afternoon express flight.",
      tr: "Check-in bankosuna ulaştığımızda görevli bizi çoktan öğleden sonraki ekspres uçuşa yeniden kaydetmişti.",
      highlight: "had already rebooked",
      anchorClauseEn: "By the time we reached the check-in counter,",
      anchorLabelTr: "Bankoya varış (V2)",
      timeContextTr:
        "Varış anımızdan önce tamamlanmış yeniden rezervasyonu anlatır.",
      negative: {
        en: "By the time we reached the counter, the airline hadn't released the standby list yet.",
        tr: "Bankoya ulaştığımızda hava yolu yedek listesini henüz açıklamamıştı.",
        highlight: "hadn't released",
      },
      question: {
        en: "Had the agent already rebooked you before you reached the check-in counter?",
        tr: "Check-in bankosuna ulaşmadan önce görevli biletinizi çoktan yenilemiş miydi?",
        highlight: "Had...rebooked",
      },
      slots: [
        slot("anchor", "Geçmiş Çıpa (V2)", "By the time we reached the check-in counter,"),
        slot("subject", "Özne", "the agent"),
        slot("aux", "had already", "had already"),
        slot("verb", "Fiil (V3)", "rebooked"),
        slot("complement", "Nesne + Uçuş", "us onto the afternoon express flight."),
      ],
    },
    "past-continuous": {
      en: "While we were rushing through airport security with our carry-on bags, our boarding group started lining up at Gate 14.",
      tr: "El bagajlarımızla havalimanı güvenliğinden aceleyle geçerken biniş grubumuz 14. Kapıda sıraya girmeye başladı.",
      highlight: "were rushing",
      anchorClauseEn: "While we were rushing through airport security with our carry-on bags,",
      anchorLabelTr: "Güvenlik geçişi",
      timeContextTr:
        "Devam eden acele geçişi ve o esnada başlayan biniş sırasını aynı kareye koyar.",
      negative: {
        en: "We weren't checking any luggage when our boarding group lined up at Gate 14.",
        tr: "Biniş grubumuz 14. Kapıda sıraya girdiğinde bavul teslim etmiyorduk.",
        highlight: "weren't checking",
      },
      question: {
        en: "Were you still rushing through security when your boarding group started lining up?",
        tr: "Biniş grubunuz sıraya girmeye başladığında hâlâ güvenlikten mi geçiyordunuz?",
        highlight: "Were...rushing",
      },
      slots: [
        slot("anchor", "Arka Plan Akışı", "While we were rushing through airport security with our carry-on bags,"),
        slot("subject", "Özne", "our boarding group"),
        slot("verb", "Kesen Olay (V2)", "started"),
        slot("complement", "Eylem + Yer", "lining up at Gate 14."),
      ],
    },
    "past-simple": {
      en: "Once the pilot announced a tailwind over the Rockies, the flight touched down in San Francisco twenty minutes ahead of schedule.",
      tr: "Pilot Rocky Dağları üzerinde kuyruk rüzgârı olduğunu duyurduktan sonra uçak San Francisco'ya planlanandan yirmi dakika erken indi.",
      highlight: "touched down",
      anchorClauseEn: "Once the pilot announced a tailwind over the Rockies,",
      anchorLabelTr: "Pilot anonsu",
      timeContextTr:
        "Geçmişte art arda gerçekleşen iki net olayı V2 + V2 dizisiyle verir.",
      negative: {
        en: "The flight didn't miss its connecting window in San Francisco despite the brief delay.",
        tr: "Kısa gecikmeye rağmen uçuş San Francisco'daki aktarma penceresini kaçırmadı.",
        highlight: "didn't miss",
      },
      question: {
        en: "Did the flight touch down ahead of schedule once the pilot caught the tailwind?",
        tr: "Pilot kuyruk rüzgârını yakalayınca uçak planlanandan erken mi indi?",
        highlight: "Did...touch down",
      },
      slots: [
        slot("anchor", "Önceki Olay (V2)", "Once the pilot announced a tailwind over the Rockies,"),
        slot("subject", "Özne", "the flight"),
        slot("verb", "Ana Fiil (V2)", "touched down"),
        slot("complement", "Varış + Zaman", "in San Francisco twenty minutes ahead of schedule."),
      ],
    },
    "present-perfect-continuous": {
      en: "Ever since the holiday fare sale went live this morning, travelers have been refreshing the booking page every few minutes.",
      tr: "Tatil indirimi bu sabah yayına girdiğinden beri yolcular birkaç dakikada bir rezervasyon sayfasını yeniliyor.",
      highlight: "have been refreshing",
      anchorClauseEn: "Ever since the holiday fare sale went live this morning,",
      anchorLabelTr: "Sabah indiriminden beri",
      timeContextTr:
        "Sabah başlayan ve hâlâ kesintisiz süren yoğun aktiviteyi taşır.",
      negative: {
        en: "Travelers haven't been finding many direct seats since the sale went live.",
        tr: "İndirim başladığından beri yolcular pek fazla aktarmasız koltuk bulamıyor.",
        highlight: "haven't been finding",
      },
      question: {
        en: "Have you been refreshing the booking page ever since the sale went live?",
        tr: "İndirim yayına girdiğinden beri rezervasyon sayfasını mı yeniliyorsun?",
        highlight: "Have...been refreshing",
      },
      slots: [
        slot("anchor", "Başlangıç Noktası", "Ever since the holiday fare sale went live this morning,"),
        slot("subject", "Özne", "travelers"),
        slot("aux", "have been", "have been"),
        slot("verb", "Akış Fiili (V-ing)", "refreshing"),
        slot("complement", "Nesne + Sıklık", "the booking page every few minutes."),
      ],
    },
    "present-perfect": {
      en: "Now that the airline has added two weekly nonstop routes, visiting family on the West Coast has become much simpler.",
      tr: "Hava yolu haftada iki aktarmasız sefer eklediğine göre Batı Yakası'ndaki aileyi ziyaret etmek çok daha kolaylaştı.",
      highlight: "has added",
      anchorClauseEn: "Now that the airline has added two weekly nonstop routes,",
      anchorLabelTr: "Güncel sonuç",
      timeContextTr:
        "Yeni eklenen seferlerin bugünkü yaşamı doğrudan kolaylaştırdığını gösterir.",
      negative: {
        en: "The regional carrier hasn't restored its direct winter flights to Portland yet.",
        tr: "Bölgesel hava yolu Portland'a direkt kış uçuşlarını henüz geri getirmedi.",
        highlight: "hasn't restored",
      },
      question: {
        en: "Has the airline added any nonstop routes to the West Coast this year?",
        tr: "Hava yolu bu yıl Batı Yakası'na aktarmasız sefer ekledi mi?",
        highlight: "Has...added",
      },
      slots: [
        slot("anchor", "Güncel Sebep (has + V3)", "Now that the airline has added two weekly nonstop routes,"),
        slot("subject", "Özne", "visiting family on the West Coast"),
        slot("aux", "has", "has"),
        slot("verb", "Fiil (V3)", "become"),
        slot("complement", "Sonuç", "much simpler."),
      ],
    },
    "present-simple": {
      en: "Whenever a major winter storm threatens the Midwest hub, airlines waive change fees automatically for affected passengers.",
      tr: "Büyük bir kış fırtınası Ortabatı aktarma merkezini tehdit ettiğinde hava yolları etkilenen yolcular için değişiklik ücretini otomatik olarak kaldırır.",
      highlight: "waive",
      anchorClauseEn: "Whenever a major winter storm threatens the Midwest hub,",
      anchorLabelTr: "Her fırtınada",
      timeContextTr:
        "Koşul oluştuğunda her zaman işleyen standart havacılık politikasını anlatır.",
      negative: {
        en: "Most budget carriers don't include a free carry-on bag in their basic fare.",
        tr: "Çoğu ekonomik hava yolu temel tarifeye ücretsiz kabin bagajı dâhil etmez.",
        highlight: "don't include",
      },
      question: {
        en: "Do airlines automatically waive change fees whenever a storm threatens the hub?",
        tr: "Bir fırtına aktarma merkezini tehdit ettiğinde hava yolları değişiklik ücretini otomatik kaldırır mı?",
        highlight: "Do...waive",
      },
      slots: [
        slot("anchor", "Yinelenen Koşul", "Whenever a major winter storm threatens the Midwest hub,"),
        slot("subject", "Özne", "airlines"),
        slot("verb", "Genel Kural (V1)", "waive"),
        slot("complement", "Nesne + Koşul", "change fees automatically for affected passengers."),
      ],
    },
    "present-continuous": {
      en: "Because the airport is renovating Concourse C this summer, passengers are taking a temporary shuttle between gates.",
      tr: "Havalimanı bu yaz C Salonunu yenilediği için yolcular kapılar arasında geçici bir servis kullanıyor.",
      highlight: "are taking",
      anchorClauseEn: "Because the airport is renovating Concourse C this summer,",
      anchorLabelTr: "Bu yaz (geçici)",
      timeContextTr:
        "Sadece bu yaz dönemi boyunca yürürlükte olan geçici düzenlemeyi verir.",
      negative: {
        en: "The airport isn't closing Concourse C completely while crews replace the flooring.",
        tr: "Ekipler zemini yenilerken havalimanı C Salonunu tamamen kapatmıyor.",
        highlight: "isn't closing",
      },
      question: {
        en: "Are passengers still taking a temporary shuttle while crews renovate Concourse C?",
        tr: "Ekipler C Salonunu yenilerken yolcular hâlâ geçici servis mi kullanıyor?",
        highlight: "Are...taking",
      },
      slots: [
        slot("anchor", "Geçici Neden", "Because the airport is renovating Concourse C this summer,"),
        slot("subject", "Özne", "passengers"),
        slot("aux", "are", "are"),
        slot("verb", "Süren Eylem (V-ing)", "taking"),
        slot("complement", "Nesne", "a temporary shuttle between gates."),
      ],
    },
    "future-simple": {
      en: "As soon as our hotel sends the confirmation code, I will finalize the airport transfer and share the itinerary.",
      tr: "Otelimiz onay kodunu gönderir göndermez havalimanı transferini kesinleştirip seyahat planını paylaşacağım.",
      highlight: "will finalize",
      anchorClauseEn: "As soon as our hotel sends the confirmation code,",
      anchorLabelTr: "Onay gelir gelmez (V1!)",
      timeContextTr:
        "'As soon as' yan cümlesinde will kullanılmaz (V1); ana cümlede 'will + V1' gelir.",
      negative: {
        en: "I won't finalize the airport transfer until the hotel sends the confirmation code.",
        tr: "Otel onay kodunu gönderene kadar havalimanı transferini kesinleştirmeyeceğim.",
        highlight: "won't finalize",
      },
      question: {
        en: "Will you share the itinerary as soon as the hotel sends the confirmation code?",
        tr: "Otel onay kodunu gönderir göndermez seyahat planını paylaşacak mısın?",
        highlight: "Will...share",
      },
      slots: [
        slot("anchor", "Gelecek Çıpası (V1!)", "As soon as our hotel sends the confirmation code,"),
        slot("subject", "Özne", "I"),
        slot("aux", "will", "will"),
        slot("verb", "Fiil (V1)", "finalize"),
        slot("complement", "Nesne", "the airport transfer and share the itinerary."),
      ],
    },
    "future-continuous": {
      en: "While you wrap up your Friday shift in Seattle, we will be cruising at thirty-five thousand feet over the Atlantic.",
      tr: "Sen Seattle'da cuma mesaini toparlarken biz Atlantik üzerinde otuz beş bin fitte uçuyor olacağız.",
      highlight: "will be cruising",
      anchorClauseEn: "While you wrap up your Friday shift in Seattle,",
      anchorLabelTr: "Cuma mesaisi (V1!)",
      timeContextTr:
        "Gelecekteki iki eşzamanlı sahneyi sinematik kontrastla kurar.",
      negative: {
        en: "At five o'clock Friday, we won't be answering calls — we'll be flying over the Atlantic.",
        tr: "Cuma saat beşte telefonlara bakıyor olmayacağız — Atlantik üzerinde uçuyor olacağız.",
        highlight: "won't be answering",
      },
      question: {
        en: "Will you already be cruising over the Atlantic while I finish my Friday shift?",
        tr: "Ben cuma mesaimi bitirirken siz çoktan Atlantik üzerinde uçuyor olacak mısınız?",
        highlight: "Will...be cruising",
      },
      slots: [
        slot("anchor", "Paralel Gelecek (V1!)", "While you wrap up your Friday shift in Seattle,"),
        slot("subject", "Özne", "we"),
        slot("aux", "will be", "will be"),
        slot("verb", "Akış Fiili (V-ing)", "cruising"),
        slot("complement", "İrtifa + Konum", "at thirty-five thousand feet over the Atlantic."),
      ],
    },
    "future-perfect": {
      en: "By the time the conference kicks off on Monday morning, our international speakers will have cleared customs and checked in.",
      tr: "Konferans pazartesi sabahı başladığında uluslararası konuşmacılarımız gümrükten geçmiş ve otele giriş yapmış olacaklar.",
      highlight: "will have cleared",
      anchorClauseEn: "By the time the conference kicks off on Monday morning,",
      anchorLabelTr: "Pazartesi açılışı (V1!)",
      timeContextTr:
        "Açılış anından önce tamamlanmış olacak lojistik adımları güvenceye alır.",
      negative: {
        en: "By Monday morning, the late arrivals won't have recovered from jet lag yet.",
        tr: "Pazartesi sabahına kadar geç gelenler henüz saat farkı yorgunluğunu atlatmış olmayacak.",
        highlight: "won't have recovered",
      },
      question: {
        en: "Will all international speakers have checked in by the time the conference kicks off?",
        tr: "Konferans başladığında tüm uluslararası konuşmacılar otele giriş yapmış olacak mı?",
        highlight: "Will...have checked",
      },
      slots: [
        slot("anchor", "Son Tarih Çıpası (V1!)", "By the time the conference kicks off on Monday morning,"),
        slot("subject", "Özne", "our international speakers"),
        slot("aux", "will have", "will have"),
        slot("verb", "Fiil (V3)", "cleared"),
        slot("complement", "Sonuç", "customs and checked in."),
      ],
    },
    "future-perfect-continuous": {
      en: "By the time the connecting flight touches down in Austin, we will have been traveling door to door for nearly sixteen hours.",
      tr: "Aktarmalı uçuş Austin'e indiğinde kapıdan kapıya neredeyse on altı saattir yolda oluyor olacağız.",
      highlight: "will have been traveling",
      anchorClauseEn: "By the time the connecting flight touches down in Austin,",
      anchorLabelTr: "Austin inişi (V1!)",
      timeContextTr:
        "İniş anında dolacak toplam kapıdan kapıya seyahat süresini hesaplar.",
      negative: {
        en: "By noon, we won't have been sitting in the terminal for more than two hours.",
        tr: "Öğlene kadar terminalde iki saatten fazla oturuyor olmayacağız.",
        highlight: "won't have been sitting",
      },
      question: {
        en: "Will we have been traveling for sixteen hours by the time we reach Austin?",
        tr: "Austin'e ulaştığımızda on altı saattir yolda oluyor olacak mıyız?",
        highlight: "Will...have been traveling",
      },
      slots: [
        slot("anchor", "Gelecek Sınırı (V1!)", "By the time the connecting flight touches down in Austin,"),
        slot("subject", "Özne", "we"),
        slot("aux", "will have been", "will have been"),
        slot("verb", "Akış Fiili (V-ing)", "traveling"),
        slot("complement", "Süre", "door to door for nearly sixteen hours."),
      ],
    },
  },
  fitness: {
    "past-perfect-continuous": {
      en: "Before she finally qualified for the Boston marathon, Maya had been building her weekly mileage steadily for nearly two years.",
      tr: "Sonunda Boston maratonuna katılma hakkı kazanmadan önce Maya neredeyse iki yıldır haftalık koşu mesafesini istikrarlı biçimde artırıyordu.",
      highlight: "had been building",
      anchorClauseEn: "Before she finally qualified for the Boston marathon,",
      anchorLabelTr: "Barajı geçiş (V2)",
      timeContextTr:
        "Başarı anının arkasındaki 2 yıllık kesintisiz antrenman birikimini gösterir.",
      negative: {
        en: "Before she hired a coach, Maya hadn't been tracking her recovery sleep closely.",
        tr: "Bir antrenörle çalışmadan önce Maya toparlanma uykusunu yakından takip etmiyordu.",
        highlight: "hadn't been tracking",
      },
      question: {
        en: "Had Maya been building her weekly mileage for two years before she qualified?",
        tr: "Barajı geçmeden önce Maya iki yıldır haftalık mesafesini mi artırıyordu?",
        highlight: "Had...been building",
      },
      slots: [
        slot("anchor", "Geçmiş Sınır (V2)", "Before she finally qualified for the Boston marathon,"),
        slot("subject", "Özne", "Maya"),
        slot("aux", "had been", "had been"),
        slot("verb", "Akış Fiili (V-ing)", "building"),
        slot("complement", "Nesne + Süre", "her weekly mileage steadily for nearly two years."),
      ],
    },
    "past-perfect": {
      en: "By the time the starting horn sounded at dawn, every runner had already taped their race bib and warmed up.",
      tr: "Şafakta başlangıç kornası çaldığında her koşucu göğüs numarasını çoktan takmış ve ısınmıştı.",
      highlight: "had already taped",
      anchorClauseEn: "By the time the starting horn sounded at dawn,",
      anchorLabelTr: "Başlangıç kornası (V2)",
      timeContextTr:
        "Yarış startından önce bitmiş olan tüm hazırlıkları netleştirir.",
      negative: {
        en: "By the time the race started, several newcomers hadn't checked the water-station map.",
        tr: "Yarış başladığında bazı yeni katılımcılar su istasyonu haritasına bakmamıştı.",
        highlight: "hadn't checked",
      },
      question: {
        en: "Had every runner already warmed up by the time the starting horn sounded?",
        tr: "Başlangıç kornası çaldığında her koşucu çoktan ısınmış mıydı?",
        highlight: "Had...warmed up",
      },
      slots: [
        slot("anchor", "Geçmiş Çıpa (V2)", "By the time the starting horn sounded at dawn,"),
        slot("subject", "Özne", "every runner"),
        slot("aux", "had already", "had already"),
        slot("verb", "Fiil (V3)", "taped"),
        slot("complement", "Hazırlık", "their race bib and warmed up."),
      ],
    },
    "past-continuous": {
      en: "While the runners were climbing the steepest hill at mile nine, volunteers were handing out cold electrolyte cups along the curb.",
      tr: "Koşucular dokuzuncu mildeki en dik yokuşu tırmanırken gönüllüler kaldırım boyunca soğuk elektrolit bardakları dağıtıyordu.",
      highlight: "were climbing",
      anchorClauseEn: "While the runners were climbing the steepest hill at mile nine,",
      anchorLabelTr: "Dokuzuncu mil yokuşu",
      timeContextTr:
        "Yarış sırasında eşzamanlı akan iki hareketli sahneyi yan yana kurar.",
      negative: {
        en: "The lead pack wasn't slowing down even while they were climbing the hill at mile nine.",
        tr: "Öncü grup dokuzuncu mildeki yokuşu tırmanırken bile yavaşlamıyordu.",
        highlight: "wasn't slowing down",
      },
      question: {
        en: "Were volunteers handing out electrolyte cups while the runners were climbing the hill?",
        tr: "Koşucular yokuşu tırmanırken gönüllüler elektrolit bardakları mı dağıtıyordu?",
        highlight: "Were...handing out",
      },
      slots: [
        slot("anchor", "Eşzamanlı Akış", "While the runners were climbing the steepest hill at mile nine,"),
        slot("subject", "Özne", "volunteers"),
        slot("aux", "were", "were"),
        slot("verb", "Paralel Akış (V-ing)", "handing out"),
        slot("complement", "Nesne + Yer", "cold electrolyte cups along the curb."),
      ],
    },
    "past-simple": {
      en: "As soon as she crossed the finish line under four hours, her teammates cheered and wrapped a foil blanket around her shoulders.",
      tr: "Dört saatin altında bitiş çizgisini geçer geçmez takım arkadaşları tezahürat yaptı ve omuzlarına termal battaniye sardı.",
      highlight: "cheered",
      anchorClauseEn: "As soon as she crossed the finish line under four hours,",
      anchorLabelTr: "Bitiş çizgisi",
      timeContextTr:
        "Bitiş anında peş peşe yaşanan iki canlı geçmiş olayı bağlar.",
      negative: {
        en: "She didn't stop walking right away after she crossed the finish line.",
        tr: "Bitiş çizgisini geçtikten hemen sonra yürümeyi bırakmadı.",
        highlight: "didn't stop",
      },
      question: {
        en: "Did her teammates cheer as soon as she crossed the finish line?",
        tr: "Bitiş çizgisini geçer geçmez takım arkadaşları tezahürat yaptı mı?",
        highlight: "Did...cheer",
      },
      slots: [
        slot("anchor", "Önceki Olay (V2)", "As soon as she crossed the finish line under four hours,"),
        slot("subject", "Özne", "her teammates"),
        slot("verb", "Ana Fiil (V2)", "cheered"),
        slot("complement", "Devamı", "and wrapped a foil blanket around her shoulders."),
      ],
    },
    "present-perfect-continuous": {
      en: "Ever since his physical therapist adjusted his running form, David has been finishing long runs without any ankle pain.",
      tr: "Fizyoterapisti koşu formunu düzelttiğinden beri David uzun koşuları hiç bilek ağrısı olmadan bitiriyor.",
      highlight: "has been finishing",
      anchorClauseEn: "Ever since his physical therapist adjusted his running form,",
      anchorLabelTr: "Form düzeltmesinden beri",
      timeContextTr:
        "Geçmişteki değişiklikten bugüne kesintisiz devam eden olumlu sonucu anlatır.",
      negative: {
        en: "David hasn't been skipping his post-run mobility drills since he changed his form.",
        tr: "Formunu değiştirdiğinden beri David koşu sonrası esneme egzersizlerini aksatmıyor.",
        highlight: "hasn't been skipping",
      },
      question: {
        en: "Has David been finishing long runs pain-free since his therapist adjusted his form?",
        tr: "Terapisti formunu düzelttiğinden beri David uzun koşuları ağrısız mı bitiriyor?",
        highlight: "Has...been finishing",
      },
      slots: [
        slot("anchor", "Başlangıç Çıpası", "Ever since his physical therapist adjusted his running form,"),
        slot("subject", "Özne", "David"),
        slot("aux", "has been", "has been"),
        slot("verb", "Akış Fiili (V-ing)", "finishing"),
        slot("complement", "Sonuç", "long runs without any ankle pain."),
      ],
    },
    "present-perfect": {
      en: "Since our company launched a wellness challenge in March, more than forty employees have signed up for the city 5K.",
      tr: "Şirketimiz mart ayında sağlıklı yaşam meydan okumasını başlattığından beri kırktan fazla çalışan şehir 5K koşusuna kaydoldu.",
      highlight: "have signed up",
      anchorClauseEn: "Since our company launched a wellness challenge in March,",
      anchorLabelTr: "Mart başlangıcından beri",
      timeContextTr:
        "Marttan bugüne kadar biriken somut katılım sayısını verir.",
      negative: {
        en: "Only a few beginners haven't picked up their race packets from the front desk yet.",
        tr: "Yalnızca birkaç yeni katılımcı yarış paketini resepsiyondan henüz almadı.",
        highlight: "haven't picked up",
      },
      question: {
        en: "How many employees have signed up for the city 5K since March?",
        tr: "Marttan beri kaç çalışan şehir 5K koşusuna kaydoldu?",
        highlight: "have signed up",
      },
      slots: [
        slot("anchor", "Başlangıç Noktası", "Since our company launched a wellness challenge in March,"),
        slot("subject", "Özne", "more than forty employees"),
        slot("aux", "have", "have"),
        slot("verb", "Fiil (V3)", "signed up"),
        slot("complement", "Hedef", "for the city 5K."),
      ],
    },
    "present-simple": {
      en: "Whenever athletes increase their weekly mileage too quickly, minor tendon injuries show up almost immediately.",
      tr: "Sporcular haftalık mesafelerini çok hızlı artırdıklarında küçük tendon sakatlıkları neredeyse anında ortaya çıkar.",
      highlight: "show up",
      anchorClauseEn: "Whenever athletes increase their weekly mileage too quickly,",
      anchorLabelTr: "Her aşırı yüklenmede",
      timeContextTr:
        "Spor biliminde her zaman geçerli sebep-sonuç kuralını anlatır.",
      negative: {
        en: "Experienced coaches don't raise weekly mileage by more than ten percent at once.",
        tr: "Deneyimli antrenörler haftalık mesafeyi tek seferde yüzde ondan fazla artırmaz.",
        highlight: "don't raise",
      },
      question: {
        en: "Do tendon injuries really show up whenever athletes ramp up mileage too fast?",
        tr: "Sporcular mesafeyi çok hızlı artırdığında tendon sakatlıkları gerçekten hemen çıkar mı?",
        highlight: "Do...show up",
      },
      slots: [
        slot("anchor", "Genel Koşul", "Whenever athletes increase their weekly mileage too quickly,"),
        slot("subject", "Özne", "minor tendon injuries"),
        slot("verb", "Genel Sonuç (V1)", "show up"),
        slot("complement", "Zarf", "almost immediately."),
      ],
    },
    "present-continuous": {
      en: "While the outdoor track is undergoing repairs this month, our club is doing speed intervals along the lakefront path.",
      tr: "Açık pist bu ay onarımdan geçerken kulübümüz hız intervallerini göl kenarı parkurunda yapıyor.",
      highlight: "is doing",
      anchorClauseEn: "While the outdoor track is undergoing repairs this month,",
      anchorLabelTr: "Bu ayki onarım",
      timeContextTr:
        "Sadece bu aya özgü geçici antrenman değişikliğini anlatır.",
      negative: {
        en: "Our club isn't canceling Tuesday track nights while the stadium is under repair.",
        tr: "Stadyum onarımdayken kulübümüz salı akşamı hız antrenmanlarını iptal etmiyor.",
        highlight: "isn't canceling",
      },
      question: {
        en: "Where is your club doing speed intervals while the track is undergoing repairs?",
        tr: "Pist onarımdan geçerken kulübünüz hız intervallerini nerede yapıyor?",
        highlight: "is...doing",
      },
      slots: [
        slot("anchor", "Geçici Süreç", "While the outdoor track is undergoing repairs this month,"),
        slot("subject", "Özne", "our club"),
        slot("aux", "is", "is"),
        slot("verb", "Geçici Eylem (V-ing)", "doing"),
        slot("complement", "Yer", "speed intervals along the lakefront path."),
      ],
    },
    "future-simple": {
      en: "Once the heat advisory lifts later this evening, I will lace up my sneakers and head out for an easy four-mile jog.",
      tr: "Bu akşam sıcaklık uyarısı kalkar kalkmaz spor ayakkabılarımı bağlayıp rahat bir dört millik koşuya çıkacağım.",
      highlight: "will lace up",
      anchorClauseEn: "Once the heat advisory lifts later this evening,",
      anchorLabelTr: "Uyarı kalkınca (V1!)",
      timeContextTr:
        "'Once + V1' yan cümlesi gelecek koşulunu verir; ana karar 'will + V1' ile gelir.",
      negative: {
        en: "I won't run outdoors today if the heat advisory stays in effect.",
        tr: "Sıcaklık uyarısı yürürlükte kalırsa bugün açık havada koşmayacağım.",
        highlight: "won't run",
      },
      question: {
        en: "Will you head out for a jog once the heat advisory lifts this evening?",
        tr: "Bu akşam sıcaklık uyarısı kalkınca koşuya çıkacak mısın?",
        highlight: "Will...head out",
      },
      slots: [
        slot("anchor", "Gelecek Çıpası (V1!)", "Once the heat advisory lifts later this evening,"),
        slot("subject", "Özne", "I"),
        slot("aux", "will", "will"),
        slot("verb", "Fiil (V1)", "lace up"),
        slot("complement", "Plan", "my sneakers and head out for an easy four-mile jog."),
      ],
    },
    "future-continuous": {
      en: "While the rest of the neighborhood is still brewing coffee on Saturday morning, our pace group will be cruising past the bay bridge.",
      tr: "Cumartesi sabahı mahallenin geri kalanı hâlâ kahve demlerken tempo grubumuz körfez köprüsünü geçiyor olacak.",
      highlight: "will be cruising",
      anchorClauseEn: "While the rest of the neighborhood is still brewing coffee on Saturday morning,",
      anchorLabelTr: "Cumartesi sabahı",
      timeContextTr:
        "Cumartesi sabahı eşzamanlı akacak hareketli koşu sahnesini çizer.",
      negative: {
        en: "At six thirty Saturday, our pace group won't be lingering at the trailhead.",
        tr: "Cumartesi altı buçukta tempo grubumuz parkur başında oyalanıyor olmayacak.",
        highlight: "won't be lingering",
      },
      question: {
        en: "Will your pace group be running past the bay bridge early Saturday morning?",
        tr: "Cumartesi sabah erken saatte tempo grubunuz körfez köprüsünden geçiyor olacak mı?",
        highlight: "Will...be running",
      },
      slots: [
        slot("anchor", "Paralel Gelecek", "While the rest of the neighborhood is still brewing coffee on Saturday morning,"),
        slot("subject", "Özne", "our pace group"),
        slot("aux", "will be", "will be"),
        slot("verb", "Akış Fiili (V-ing)", "cruising"),
        slot("complement", "Konum", "past the bay bridge."),
      ],
    },
    "future-perfect": {
      en: "By the time race weekend arrives in October, our whole training group will have completed three twenty-mile practice runs.",
      tr: "Ekimde yarış hafta sonu geldiğinde tüm antrenman grubumuz üç adet yirmi millik deneme koşusunu tamamlamış olacak.",
      highlight: "will have completed",
      anchorClauseEn: "By the time race weekend arrives in October,",
      anchorLabelTr: "Ekim yarış hafta sonu (V1!)",
      timeContextTr:
        "Yarış tarihine varıldığında bitirilmiş olacak kilometre taşını belirler.",
      negative: {
        en: "By the end of September, we won't have started our final taper week yet.",
        tr: "Eylül sonuna kadar son yük azaltma haftamıza henüz başlamış olmayacağız.",
        highlight: "won't have started",
      },
      question: {
        en: "Will your training group have completed three twenty-mile runs by October?",
        tr: "Ekime kadar antrenman grubunuz üç yirmi millik koşuyu tamamlamış olacak mı?",
        highlight: "Will...have completed",
      },
      slots: [
        slot("anchor", "Son Tarih Çıpası (V1!)", "By the time race weekend arrives in October,"),
        slot("subject", "Özne", "our whole training group"),
        slot("aux", "will have", "will have"),
        slot("verb", "Fiil (V3)", "completed"),
        slot("complement", "Hedef", "three twenty-mile practice runs."),
      ],
    },
    "future-perfect-continuous": {
      en: "By next June, our Saturday cycling crew will have been riding the coastal loop together for four consecutive summers.",
      tr: "Gelecek haziranda cumartesi bisiklet ekibimiz art arda dört yazdır kıyı parkurunu birlikte sürüyor olacak.",
      highlight: "will have been riding",
      anchorClauseEn: "By next June,",
      anchorLabelTr: "Gelecek Haziran",
      timeContextTr:
        "Gelecek Haziran dönüm noktasında 4 yazlık kesintisiz spor geleneğini vurgular.",
      negative: {
        en: "By next June, the newest members won't have been riding with the crew for a full year yet.",
        tr: "Gelecek haziranda en yeni üyeler henüz tam bir yıldır ekiple sürüyor olmayacak.",
        highlight: "won't have been riding",
      },
      question: {
        en: "By next June, will your cycling crew have been riding the coastal loop for four summers?",
        tr: "Gelecek haziranda bisiklet ekibiniz dört yazdır kıyı parkurunu birlikte sürüyor olacak mı?",
        highlight: "will...have been riding",
      },
      slots: [
        slot("anchor", "Gelecek Dönüm Noktası", "By next June,"),
        slot("subject", "Özne", "our Saturday cycling crew"),
        slot("aux", "will have been", "will have been"),
        slot("verb", "Akış Fiili (V-ing)", "riding"),
        slot("complement", "Rota + Süre", "the coastal loop together for four consecutive summers."),
      ],
    },
  },
};

/**
 * Aktif senaryo, zaman, karmaşıklık (Temel / İleri) ve kip (Olumlu / Olumsuz / Soru)
 * seçimlerine göre ekranda gösterilecek gerçek cümleyi, vurguları ve "Nasıl Kurulur?" bloklarını üretir.
 */
export function resolveTimelineSentenceView(params: {
  scenarioId: string;
  tenseId: TenseId;
  complexity: TenseComplexity;
  polarity: TensePolarity;
}): ResolvedTimelineSentenceView {
  const { scenarioId, tenseId, complexity, polarity } = params;
  const scenario =
    TENSE_SCENARIOS.find((s) => s.id === scenarioId) ?? TENSE_SCENARIOS[0];
  const guide = TENSE_GUIDANCE[tenseId][polarity];

  if (complexity === "advanced") {
    const advMap =
      ADVANCED_TENSE_EXAMPLES[scenario.id] ?? ADVANCED_TENSE_EXAMPLES.work;
    const adv = advMap[tenseId];
    if (polarity === "positive") {
      return {
        en: adv.en,
        tr: adv.tr,
        highlight: adv.highlight,
        anchorClauseEn: adv.anchorClauseEn,
        anchorLabelTr: adv.anchorLabelTr,
        timeContextTr: adv.timeContextTr,
        formula: guide.formula,
        howToTr: guide.howToTr,
        slots: adv.slots,
      };
    }
    const form = polarity === "negative" ? adv.negative : adv.question;
    return {
      en: form.en,
      tr: form.tr,
      highlight: form.highlight,
      anchorLabelTr: adv.anchorLabelTr,
      timeContextTr: adv.timeContextTr,
      formula: guide.formula,
      howToTr: guide.howToTr,
      slots: guide.slots,
    };
  }

  const corePos = scenario.examples[tenseId];
  if (polarity === "positive") {
    return {
      en: corePos.en,
      tr: corePos.tr,
      highlight: corePos.highlight,
      timeContextTr: corePos.timeContextTr,
      formula: guide.formula,
      howToTr: guide.howToTr,
      slots: guide.slots,
    };
  }

  const corePolMap =
    CORE_SCENARIO_POLARITIES[scenario.id] ?? CORE_SCENARIO_POLARITIES.work;
  const form =
    polarity === "negative"
      ? corePolMap[tenseId].negative
      : corePolMap[tenseId].question;

  return {
    en: form.en,
    tr: form.tr,
    highlight: form.highlight,
    timeContextTr: corePos.timeContextTr,
    formula: guide.formula,
    howToTr: guide.howToTr,
    slots: guide.slots,
  };
}
