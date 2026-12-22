import type { DialogueScenario } from "./dialogue-types";

/**
 * C1–C2 Gerçek Hayat Amerikan İngilizcesi Diyalogları (8 Senaryo)
 * 1-on-1 Terfi & Maaş, Sistem Mimarisi, Gergin Toplantı Debrief, Scope Creep,
 * Yönetim Kurulu Sunumu, New York Podcast Yayını, Kurumsal Sözleşme Redlines,
 * Blameless Post-Mortem.
 * Üst düzey ama asla yapmacık olmayan gerçek Amerikan iş, medya ve mühendislik dili.
 */
export const DIALOGUE_SCENARIOS_C1_C2: readonly DialogueScenario[] = [
  // =========================================================================
  // C1 — İleri Gerçek İş & Sosyal ABD (4 Senaryo)
  // =========================================================================
  {
    id: "dlg-c1-01",
    level: "C1",
    category: "work",
    titleTr: "Yöneticiyle 1-on-1 Terfi & Maaş Görüşmesi",
    settingTr: "New York · Birebir performans toplantısı",
    durationSec: 56,
    defaultUserRole: "A",
    speakers: {
      A: {
        name: "Jordan",
        roleTr: "Kıdemli Mühendis",
        gender: "M",
        preferredVoiceId: "en_US-ryan-medium",
      },
      B: {
        name: "Sarah",
        roleTr: "Mühendislik Direktörü",
        gender: "F",
        preferredVoiceId: "en_US-lessac-medium",
      },
    },
    turns: [
      {
        id: "dlg-c1-01-t1",
        speaker: "A",
        en: "Hey Sarah, thanks for making time today. Since we're heading into the Q3 review cycle, I wanted to check in on my path to Staff Engineer and make sure we're aligned.",
        tr: "Selam Sarah, bugün vakit ayırdığın için sağ ol. Üçüncü çeyrek değerlendirme dönemine girerken Staff Engineer yolumda aynı sayfada mıyız konuşmak istedim.",
        breathGroups: [
          "Hey Sarah, thanks for making time today.",
          "Since we're heading into the Q3 review cycle,",
          "I wanted to check in on my path to Staff Engineer",
          "and make sure we're aligned.",
        ],
        keyExpression: {
          en: "make sure we're aligned",
          tr: "aynı sayfada olduğumuzdan emin olmak",
        },
      },
      {
        id: "dlg-c1-01-t2",
        speaker: "B",
        en: "Of course, I'm glad you brought it up. Your technical execution has been rock-solid all year, especially leading the checkout migration.",
        tr: "Tabii ki, bunu açmana sevindim. Yıl boyunca teknik performansın kaya gibi sağlamdı, özellikle ödeme geçişini yönetmen harikaydı.",
        breathGroups: [
          "Of course, I'm glad you brought it up.",
          "Your technical execution has been rock-solid all year,",
          "especially leading the checkout migration.",
        ],
      },
      {
        id: "dlg-c1-01-t3",
        speaker: "A",
        en: "I appreciate that. On top of the migration, I've been mentoring two mid-level engineers and cutting our on-call alert noise in half. Is there anything still missing before you'd feel comfortable putting my packet up?",
        tr: "Teşekkür ederim. Geçişin yanında iki orta kıdemli mühendise mentorluk yapıyorum ve nöbet alarm gürültümüzü yarıya indirdim. Terfi dosyamı komiteye sunmak için hâlâ eksik gördüğün bir şey var mı?",
        breathGroups: [
          "I appreciate that.",
          "On top of the migration,",
          "I've been mentoring two mid-level engineers and cutting our on-call alert noise in half.",
          "Is there anything still missing before you'd feel comfortable putting my packet up?",
        ],
        keyExpression: {
          en: "putting my packet up",
          tr: "terfi dosyamı değerlendirme kuruluna sunmak (ABD teknoloji sektörü jargonu)",
        },
      },
      {
        id: "dlg-c1-01-t4",
        speaker: "B",
        en: "Honestly, the one gap the calibration panel will look for is cross-team visibility. If you drive the Q3 latency roadmap with the mobile team, that gives me a slam-dunk case.",
        tr: "Açıkçası kalibrasyon kurulunun bakacağı tek eksik, ekipler arası görünürlük. Mobil ekiple üçüncü çeyrek gecikme yol haritasını sırtlarsan elimde reddedilemez bir dosya olur.",
        breathGroups: [
          "Honestly, the one gap the calibration panel will look for",
          "is cross-team visibility.",
          "If you drive the Q3 latency roadmap with the mobile team,",
          "that gives me a slam-dunk case.",
        ],
        keyExpression: {
          en: "a slam-dunk case",
          tr: "tartışmasız, garantili güçlü gerekçe",
        },
      },
      {
        id: "dlg-c1-01-t5",
        speaker: "A",
        en: "Love how concrete that is. If I own that roadmap and hit the p99 targets, are we also on the same page about bringing my comp to the mid-band for Staff?",
        tr: "Bu kadar somut olması harika. O yol haritasını sahiplenip p99 hedeflerini tutturursam, maaşımı Staff orta bandına çekme konusunda da hemfikir miyiz?",
        breathGroups: [
          "Love how concrete that is.",
          "If I own that roadmap and hit the p99 targets,",
          "are we also on the same page about bringing my comp to the mid-band for Staff?",
        ],
        keyExpression: {
          en: "bringing my comp to the mid-band",
          tr: "ücret paketini (compensation) ilgili seviyenin orta bandına çekmek",
        },
      },
      {
        id: "dlg-c1-01-t6",
        speaker: "B",
        en: "Yes, assuming the promo goes through, I'll push for mid-band. Let's write those milestones down in our shared doc so we can track them every two weeks.",
        tr: "Evet, terfi onaylandığı takdirde orta bant için bastıracağım. Gel bu hedefleri ortak dokümanımıza yazalım ki iki haftada bir takip edelim.",
        breathGroups: [
          "Yes, assuming the promo goes through,",
          "I'll push for mid-band.",
          "Let's write those milestones down in our shared doc",
          "so we can track them every two weeks.",
        ],
      },
    ],
    culturalNoteTr:
      "ABD kurumsal kültüründe terfi konuşmaları tehdit veya sitemle değil, somut etki ('impact') ve 'What's still missing for my packet?' gibi işbirlikçi net sorularla yürütülür.",
  },
  {
    id: "dlg-c1-02",
    level: "C1",
    category: "work",
    titleTr: "Sistem Mimarisi Tartışması (Microservice vs Monolith)",
    settingTr: "Seattle · Mimari tasarım incelemesi",
    durationSec: 56,
    defaultUserRole: "B",
    speakers: {
      A: {
        name: "Derek",
        roleTr: "Platform Mimarı",
        gender: "M",
        preferredVoiceId: "en_US-ryan-medium",
      },
      B: {
        name: "Maya",
        roleTr: "Baş Mühendis",
        gender: "F",
        preferredVoiceId: "en_US-lessac-medium",
      },
    },
    turns: [
      {
        id: "dlg-c1-02-t1",
        speaker: "A",
        en: "I read through your RFC, and I'm on board with cleaning up billing. I'm just not convinced we need to spin it out into its own microservice yet.",
        tr: "Tasarım önerini baştan sona okudum, faturalandırmayı toparlama fikrine katılıyorum. Sadece şimdiden ayrı bir mikroservise bölmemiz gerektiğine ikna olmadım.",
        breathGroups: [
          "I read through your RFC,",
          "and I'm on board with cleaning up billing.",
          "I'm just not convinced we need to spin it out into its own microservice yet.",
        ],
        keyExpression: {
          en: "spin it out into",
          tr: "ayrı bir servis veya modül olarak dışarı ayırmak",
        },
      },
      {
        id: "dlg-c1-02-t2",
        speaker: "B",
        en: "Fair pushback. My main worry is blast radius, though. Right now a bad deploy in marketing emails can lock the exact same database tables billing relies on.",
        tr: "Haklı bir itiraz. Benim asıl endişem etki yarıçapı. Şu an pazarlama e-postalarındaki hatalı bir güncelleme, faturalandırmanın kullandığı veritabanı tablolarını kilitleyebiliyor.",
        breathGroups: [
          "Fair pushback.",
          "My main worry is blast radius, though.",
          "Right now a bad deploy in marketing emails",
          "can lock the exact same database tables billing relies on.",
        ],
        keyExpression: {
          en: "Fair pushback / blast radius",
          tr: "Haklı itiraz / bir arızanın etkileyeceği kapsam",
        },
      },
      {
        id: "dlg-c1-02-t3",
        speaker: "A",
        en: "Yeah, that's definitely scary, I don't want that either. Still, splitting out a brand-new service means distributed transactions, extra on-call, and a whole new deploy pipeline for a six-person team.",
        tr: "Evet o kesinlikle korkutucu, ben de onu istemem. Yine de yepyeni bir servis ayırmak altı kişilik ekip için dağıtık işlemler, ekstra nöbet yükü ve sıfırdan dağıtım hattı demek.",
        breathGroups: [
          "Yeah, that's definitely scary, I don't want that either.",
          "Still, splitting out a brand-new service means distributed transactions,",
          "extra on-call, and a whole new deploy pipeline for a six-person team.",
        ],
      },
      {
        id: "dlg-c1-02-t4",
        speaker: "B",
        en: "What if we meet in the middle? Keep it in the same repo as a strict modular boundary, move billing to its own Postgres schema, and only extract the service if our team actually doubles?",
        tr: "Ortada buluşsak nasıl olur? Aynı repoda sıkı modül sınırıyla tutalım, faturalandırmayı kendi Postgres şemasına taşıyalım ve servisi ancak ekibimiz gerçekten iki katına çıkarsa ayıralım?",
        breathGroups: [
          "What if we meet in the middle?",
          "Keep it in the same repo as a strict modular boundary,",
          "move billing to its own Postgres schema,",
          "and only extract the service if our team actually doubles?",
        ],
        keyExpression: {
          en: "meet in the middle",
          tr: "ortada buluşmak / dengeli bir ara yol bulmak",
        },
      },
      {
        id: "dlg-c1-02-t5",
        speaker: "A",
        en: "Now that I can get behind. We isolate the failure mode this quarter without signing up for a distributed-systems tax we can't afford yet.",
        tr: "İşte buna tamamen katılırım. Bu çeyrekte arıza riskini izole ederiz, henüz altından kalkamayacağımız dağıtık sistem maliyetine de girmemiş oluruz.",
        breathGroups: [
          "Now that I can get behind.",
          "We isolate the failure mode this quarter",
          "without signing up for a distributed-systems tax we can't afford yet.",
        ],
        keyExpression: {
          en: "that I can get behind",
          tr: "işte bunu gönül rahatlığıyla desteklerim",
        },
      },
      {
        id: "dlg-c1-02-t6",
        speaker: "B",
        en: "Awesome. I'll update the RFC with the schema-isolation plan and tag you for a quick sign-off before Friday.",
        tr: "Süper. Öneri dokümanını şema izolasyonu planıyla güncelleyip cumadan önce hızlı bir onay için seni etiketleyeceğim.",
        breathGroups: [
          "Awesome.",
          "I'll update the RFC with the schema-isolation plan",
          "and tag you for a quick sign-off before Friday.",
        ],
      },
    ],
    culturalNoteTr:
      "ABD mühendislik kültüründe fikir ayrılığı kişisel alınmaz; 'Fair pushback' (haklı itiraz) ile karşı tarafı onaylayıp hemen somut trade-off (ödünleşim) konuşmak yüksek kıdem işaretidir.",
  },
  {
    id: "dlg-c1-03",
    level: "C1",
    category: "social",
    titleTr: "Gergin Toplantı Sonrası Yapıcı Yüzleşme",
    settingTr: "Chicago · Toplantı çıkışı kahve köşesi",
    durationSec: 52,
    defaultUserRole: "A",
    speakers: {
      A: {
        name: "Olivia",
        roleTr: "Tasarım Lideri",
        gender: "F",
        preferredVoiceId: "en_US-lessac-medium",
      },
      B: {
        name: "Ben",
        roleTr: "Ürün Yöneticisi",
        gender: "M",
        preferredVoiceId: "en_US-ryan-medium",
      },
    },
    turns: [
      {
        id: "dlg-c1-03-t1",
        speaker: "A",
        en: "Hey Ben, do you have two minutes? I wanted to clear the air after the roadmap review before things get weird.",
        tr: "Selam Ben, iki dakikan var mı? Yol haritası toplantısından sonra aramız soğumadan havayı temizlemek istedim.",
        breathGroups: [
          "Hey Ben, do you have two minutes?",
          "I wanted to clear the air after the roadmap review",
          "before things get weird.",
        ],
        keyExpression: {
          en: "clear the air",
          tr: "gerginliği konuşup havayı temizlemek",
        },
      },
      {
        id: "dlg-c1-03-t2",
        speaker: "B",
        en: "Yeah, for sure. Honestly, I was just about to slack you anyway. I realized I came in a little hot when I cut off your research readout.",
        tr: "Evet, tabii ki. Açıkçası ben de tam sana Slack'ten yazmak üzereydim. Araştırma sunumunu böldüğümde biraz sert girdiğimi fark ettim.",
        breathGroups: [
          "Yeah, for sure.",
          "Honestly, I was just about to slack you anyway.",
          "I realized I came in a little hot",
          "when I cut off your research readout.",
        ],
        keyExpression: {
          en: "came in a little hot",
          tr: "konuya gereğinden sert/gergin girmek",
        },
      },
      {
        id: "dlg-c1-03-t3",
        speaker: "A",
        en: "I appreciate you saying that. In front of leadership it felt like our user testing got brushed aside, and I know we're both just trying to hit the same deadline.",
        tr: "Bunu söylemen çok değerli. Yönetimin önünde kullanıcı testlerimiz kenara itilmiş gibi hissettim; halbuki ikimizin de aynı teslim tarihini yakalamaya çalıştığını biliyorum.",
        breathGroups: [
          "I appreciate you saying that.",
          "In front of leadership it felt like our user testing got brushed aside,",
          "and I know we're both just trying to hit the same deadline.",
        ],
        keyExpression: {
          en: "got brushed aside",
          tr: "önemsenmeyip geçiştirilmek",
        },
      },
      {
        id: "dlg-c1-03-t4",
        speaker: "B",
        en: "You're totally right, that wasn't fair to your team. I was stressing over the sales commitment, and I shouldn't have put you on the spot like that.",
        tr: "Sonuna kadar haklısın, ekibine karşı adil değildi. Satış ekibine verilen söz yüzünden gerilmiştim, seni herkesin önünde öyle zor durumda bırakmamalıydım.",
        breathGroups: [
          "You're totally right, that wasn't fair to your team.",
          "I was stressing over the sales commitment,",
          "and I shouldn't have put you on the spot like that.",
        ],
        keyExpression: {
          en: "put someone on the spot",
          tr: "birini hazırlıksız/zor durumda bırakmak",
        },
      },
      {
        id: "dlg-c1-03-t5",
        speaker: "A",
        en: "No hard feelings at all. Next time, let's do a quick five-minute sync the afternoon before so we walk in with one story.",
        tr: "Hiç kırgınlık yok. Bir dahaki sefere bir önceki öğleden sonra beş dakikalık hızlı bir eşitleme yapalım ki toplantıya tek ağızdan girelim.",
        breathGroups: [
          "No hard feelings at all.",
          "Next time, let's do a quick five-minute sync the afternoon before",
          "so we walk in with one story.",
        ],
        keyExpression: {
          en: "No hard feelings",
          tr: "Kırgınlık yok / aramız iyi",
        },
      },
      {
        id: "dlg-c1-03-t6",
        speaker: "B",
        en: "Deal. I'll throw a recurring hold on our calendars right now. Thanks for being straight with me.",
        tr: "Anlaştık. Takvimlerimize düzenli bir kısa blok koyuyorum hemen. Bana karşı açık olduğun için teşekkürler.",
        breathGroups: [
          "Deal.",
          "I'll throw a recurring hold on our calendars right now.",
          "Thanks for being straight with me.",
        ],
      },
    ],
    culturalNoteTr:
      "Amerikan iş kültüründe sorunları koridorda fısıldamak yerine doğrudan ama suçlamadan ('it felt like...', 'clear the air') konuşup geleceğe yönelik pratik bir kural koymak büyük saygı görür.",
  },
  {
    id: "dlg-c1-04",
    level: "C1",
    category: "work",
    titleTr: "Müşteriyle Kapsam Kayması (Scope Creep) Pazarlığı",
    settingTr: "Boston · Müşteri haftalık durum görüşmesi",
    durationSec: 54,
    defaultUserRole: "B",
    speakers: {
      A: {
        name: "Greg",
        roleTr: "Müşteri Direktörü",
        gender: "M",
        preferredVoiceId: "en_US-ryan-medium",
      },
      B: {
        name: "Hannah",
        roleTr: "Proje Lideri",
        gender: "F",
        preferredVoiceId: "en_US-lessac-medium",
      },
    },
    turns: [
      {
        id: "dlg-c1-04-t1",
        speaker: "A",
        en: "The new dashboard looks super clean, Hannah. Since you're already in the code, could we sneak in custom role permissions and a full audit log before the fifteenth?",
        tr: "Yeni panel çok temiz görünüyor Hannah. Hazır kodun içindeyken ayın on beşinden önce özel rol yetkileriyle tam denetim kaydını da araya sıkıştırabilir miyiz?",
        breathGroups: [
          "The new dashboard looks super clean, Hannah.",
          "Since you're already in the code,",
          "could we sneak in custom role permissions and a full audit log before the fifteenth?",
        ],
        keyExpression: {
          en: "sneak in",
          tr: "plan dışı bir işi sessizce araya sıkıştırmak",
        },
      },
      {
        id: "dlg-c1-04-t2",
        speaker: "B",
        en: "I'm glad you're loving the dashboard! Both of those are great additions, and we can definitely build them. I just want to be upfront that they aren't a quick tweak.",
        tr: "Paneli sevmenize sevindim! İkisi de çok güzel eklemeler ve kesinlikle yapabiliriz. Sadece şimdiden açık olayım, bunlar ufak bir dokunuş değil.",
        breathGroups: [
          "I'm glad you're loving the dashboard!",
          "Both of those are great additions, and we can definitely build them.",
          "I just want to be upfront that they aren't a quick tweak.",
        ],
        keyExpression: {
          en: "be upfront / not a quick tweak",
          tr: "en baştan açık olmak / ufak bir düzeltme olmamak",
        },
      },
      {
        id: "dlg-c1-04-t3",
        speaker: "A",
        en: "Really? We figured it's mostly just hiding a few buttons based on the user's title.",
        tr: "Gerçekten mi? Biz çoğunlukla kullanıcının unvanına göre birkaç butonu gizlemek gibi düşünmüştük.",
        breathGroups: [
          "Really?",
          "We figured it's mostly just hiding a few buttons",
          "based on the user's title.",
        ],
      },
      {
        id: "dlg-c1-04-t4",
        speaker: "B",
        en: "On the surface it looks that way, yeah. Under the hood, though, every API endpoint has to enforce those rules and log immutable events, which is about two full sprints of work.",
        tr: "Yüzeyde öyle görünüyor, evet. Ama kaputun altında her API ucunun bu kuralları doğrulaması ve değiştirilemez kayıt tutması gerekiyor; bu da yaklaşık iki tam sprint iş demek.",
        breathGroups: [
          "On the surface it looks that way, yeah.",
          "Under the hood, though,",
          "every API endpoint has to enforce those rules and log immutable events,",
          "which is about two full sprints of work.",
        ],
        keyExpression: {
          en: "Under the hood",
          tr: "arka planda / işin teknik mutfağında",
        },
      },
      {
        id: "dlg-c1-04-t5",
        speaker: "A",
        en: "Got it, we definitely can't blow past the fifteenth because of the board demo. What are our options here?",
        tr: "Anladım, yönetim kurulu demosu yüzünden ayın on beşini kesinlikle aşamayız. Burada seçeneklerimiz neler?",
        breathGroups: [
          "Got it, we definitely can't blow past the fifteenth",
          "because of the board demo.",
          "What are our options here?",
        ],
      },
      {
        id: "dlg-c1-04-t6",
        speaker: "B",
        en: "Two clean paths: we ship the locked scope on the fifteenth and spin up a Phase Two change order for permissions right after, or we bump the launch by three weeks. Which works better for your demo?",
        tr: "İki net yol var: kilitlenen kapsamı ayın on beşinde teslim edip hemen ardından yetkiler için ikinci faz ek sözleşmesi açarız, ya da lansmanı üç hafta öteleriz. Demonuz için hangisi daha iyi uyar?",
        breathGroups: [
          "Two clean paths:",
          "we ship the locked scope on the fifteenth and spin up a Phase Two change order for permissions right after,",
          "or we bump the launch by three weeks.",
          "Which works better for your demo?",
        ],
        keyExpression: {
          en: "change order / bump the launch",
          tr: "ek kapsam sözleşmesi / lansman tarihini ileri atmak",
        },
      },
    ],
    culturalNoteTr:
      "ABD'de müşteriye sertçe 'Hayır, bu sözleşmede yok' demek yerine 'Evet yapabiliriz, iki net seçeneğimiz var...' (Yes, and here are the trade-offs) yaklaşımı hem sınırı korur hem güveni artırır.",
  },

  // =========================================================================
  // C2 — Ustalık & Üst Düzey Strateji ABD (4 Senaryo)
  // =========================================================================
  {
    id: "dlg-c2-01",
    level: "C2",
    category: "pro",
    titleTr: "Yönetim Kurulunda Büyüme vs Kârlılık Savunması",
    settingTr: "New York · Çeyreklik yönetim kurulu toplantısı",
    durationSec: 58,
    defaultUserRole: "A",
    speakers: {
      A: {
        name: "Elena",
        roleTr: "Büyüme Başkan Yardımcısı",
        gender: "F",
        preferredVoiceId: "en_US-lessac-medium",
      },
      B: {
        name: "Arthur",
        roleTr: "Yönetim Kurulu Üyesi",
        gender: "M",
        preferredVoiceId: "en_US-ryan-medium",
      },
    },
    turns: [
      {
        id: "dlg-c2-01-t1",
        speaker: "A",
        en: "Before we vote on the Q4 budget, I want to make the case for keeping our enterprise marketing spend flat rather than trimming it twenty percent.",
        tr: "Dördüncü çeyrek bütçesini oylamadan önce, kurumsal pazarlama harcamamızı yüzde yirmi kısmak yerine sabit tutmamızın gerekçesini paylaşmak istiyorum.",
        breathGroups: [
          "Before we vote on the Q4 budget,",
          "I want to make the case for keeping our enterprise marketing spend flat",
          "rather than trimming it twenty percent.",
        ],
        keyExpression: {
          en: "make the case for / keep spend flat",
          tr: "bir tezi savunmak / harcamayı sabit tutmak",
        },
      },
      {
        id: "dlg-c2-01-t2",
        speaker: "B",
        en: "Elena, you know the macro picture. Cash preservation is front and center right now, and our payback window already crept out to sixteen months.",
        tr: "Elena, makro tabloyu biliyorsun. Şu an nakdi korumak bir numaralı gündemimiz ve müşteri edinim geri dönüş süremiz şimdiden on altı aya çıktı.",
        breathGroups: [
          "Elena, you know the macro picture.",
          "Cash preservation is front and center right now,",
          "and our payback window already crept out to sixteen months.",
        ],
        keyExpression: {
          en: "front and center / payback window",
          tr: "bir numaralı öncelik / yatırımın geri dönüş süresi",
        },
      },
      {
        id: "dlg-c2-01-t3",
        speaker: "A",
        en: "I hear you on the blended number, and that's actually why I broke it down by segment. Mid-market payback is sitting at nine months with hundred-and-twenty-percent net retention; it's the bottom-tier SMB ads dragging the average down.",
        tr: "Karma ortalamada haklısın, zaten tam bu yüzden rakamı segmente göre böldüm. Orta ölçekli müşteri geri dönüşü yüzde yüz yirmi net tutunma ile dokuz ayda; ortalamayı aşağı çeken alt segment KOBİ reklamları.",
        breathGroups: [
          "I hear you on the blended number,",
          "and that's actually why I broke it down by segment.",
          "Mid-market payback is sitting at nine months with hundred-and-twenty-percent net retention;",
          "it's the bottom-tier SMB ads dragging the average down.",
        ],
      },
      {
        id: "dlg-c2-01-t4",
        speaker: "B",
        en: "Alright, that's a very different story. So you're proposing we cut the SMB channel completely and reallocate those dollars into mid-market?",
        tr: "Tamam, bu çok farklı bir tablo. Yani KOBİ kanalını tamamen kesip o bütçeyi orta ölçekli segmente kaydırmayı mı öneriyorsun?",
        breathGroups: [
          "Alright, that's a very different story.",
          "So you're proposing we cut the SMB channel completely",
          "and reallocate those dollars into mid-market?",
        ],
      },
      {
        id: "dlg-c2-01-t5",
        speaker: "A",
        en: "Exactly. We still hit your margin target by year-end, we don't starve our Q1 pipeline, and if mid-market conversion dips below eighteen percent in sixty days, I'll pull the plug myself.",
        tr: "Aynen öyle. Yıl sonu kâr marjı hedefini yine tutturuyoruz, birinci çeyrek satış hattımızı da kurutmuyoruz; üstelik altmış gün içinde dönüşüm yüzde on sekizin altına inerse fişi kendim çekerim.",
        breathGroups: [
          "Exactly.",
          "We still hit your margin target by year-end,",
          "we don't starve our Q1 pipeline,",
          "and if mid-market conversion dips below eighteen percent in sixty days, I'll pull the plug myself.",
        ],
        keyExpression: {
          en: "pull the plug",
          tr: "bir projeyi/harcamayı bizzat durdurmak",
        },
      },
      {
        id: "dlg-c2-01-t6",
        speaker: "B",
        en: "With a sixty-day guardrail like that, I'm in. Put the revised split in the board deck and let's approve it.",
        tr: "Böyle altmış günlük net bir emniyet sınırı varsa ben varım. Güncel bütçe dağılımını yönetim kurulu sunumuna koy, onaylayalım.",
        breathGroups: [
          "With a sixty-day guardrail like that, I'm in.",
          "Put the revised split in the board deck and let's approve it.",
        ],
      },
    ],
    culturalNoteTr:
      "ABD'de yönetim kurulu düzeyinde bile dil süslü akademisyen İngilizcesi değil; 'blended number', 'guardrail', 'I'm in', 'pull the plug' gibi keskin, veriye dayalı ve pratik bir Amerikan iş dilidir.",
  },
  {
    id: "dlg-c2-02",
    level: "C2",
    category: "social",
    titleTr: "New York Podcast Yayını: Yapay Zekâ ve İş Gücü",
    settingTr: "Brooklyn · Canlı teknoloji & kültür podcast stüdyosu",
    durationSec: 58,
    defaultUserRole: "B",
    speakers: {
      A: {
        name: "Devon",
        roleTr: "Podcast Sunucusu",
        gender: "M",
        preferredVoiceId: "en_US-ryan-medium",
      },
      B: {
        name: "Nadia",
        roleTr: "Konuk Yazar",
        gender: "F",
        preferredVoiceId: "en_US-lessac-medium",
      },
    },
    turns: [
      {
        id: "dlg-c2-02-t1",
        speaker: "A",
        en: "Nadia, every time I open my feed, half the internet says automation's wiping out white-collar jobs by next Tuesday, and the other half calls it pure hype. Where do you actually land?",
        tr: "Nadia, akışımı her açtığımda internetin yarısı otomasyonun gelecek salıya kadar beyaz yaka işlerini bitireceğini söylüyor, diğer yarısı ise tamamen balon diyor. Sen gerçekten nerede duruyorsun?",
        breathGroups: [
          "Nadia, every time I open my feed,",
          "half the internet says automation's wiping out white-collar jobs by next Tuesday,",
          "and the other half calls it pure hype.",
          "Where do you actually land?",
        ],
        keyExpression: {
          en: "Where do you actually land?",
          tr: "Sen bu tartışmada gerçekte hangi taraftasın?",
        },
      },
      {
        id: "dlg-c2-02-t2",
        speaker: "B",
        en: "Honestly, both extremes miss the messy middle. Jobs don't usually vanish overnight; what happens first is the grunt work gets compressed, and suddenly one experienced person can do what used to take a team of four.",
        tr: "Açıkçası iki uç da asıl karmaşık orta alanı kaçırıyor. İşler genelde bir gecede yok olmaz; önce angarya işler sıkışır ve bir anda deneyimli bir kişi eskiden dört kişinin yaptığı işi çıkarır hale gelir.",
        breathGroups: [
          "Honestly, both extremes miss the messy middle.",
          "Jobs don't usually vanish overnight;",
          "what happens first is the grunt work gets compressed,",
          "and suddenly one experienced person can do what used to take a team of four.",
        ],
        keyExpression: {
          en: "the messy middle / grunt work",
          tr: "gri/karmaşık orta alan / rutin angarya işler",
        },
      },
      {
        id: "dlg-c2-02-t3",
        speaker: "A",
        en: "Wait, pause right there, because that hits a nerve for recent grads. If software eats the junior tasks, how does anybody actually become that experienced person?",
        tr: "Dur orada bir saniye, çünkü bu yeni mezunların tam kanayan yarasına dokunuyor. Yazılım giriş seviyesi görevleri yutarsa, insanlar o deneyimli kişiye nasıl dönüşecek?",
        breathGroups: [
          "Wait, pause right there,",
          "because that hits a nerve for recent grads.",
          "If software eats the junior tasks,",
          "how does anybody actually become that experienced person?",
        ],
        keyExpression: {
          en: "hits a nerve",
          tr: "tam hassas noktaya / kanayan yaraya dokunmak",
        },
      },
      {
        id: "dlg-c2-02-t4",
        speaker: "B",
        en: "That's the million-dollar question nobody's budgeting for. Companies that stop hiring juniors today are basically hollowing out their own leadership bench five years from now.",
        tr: "Kimsenin bütçe ayırmadığı asıl kritik soru tam da bu. Bugün genç yetenek alımını durduran şirketler, aslında beş yıl sonraki kendi liderlik kadrolarının altını oyuyor.",
        breathGroups: [
          "That's the million-dollar question nobody's budgeting for.",
          "Companies that stop hiring juniors today",
          "are basically hollowing out their own leadership bench five years from now.",
        ],
        keyExpression: {
          en: "hollowing out their bench",
          tr: "gelecekteki kadro/yedek derinliğinin içini boşaltmak",
        },
      },
      {
        id: "dlg-c2-02-t5",
        speaker: "A",
        en: "So the winners aren't just the folks who automate fastest, they're the ones who redesign apprenticeship.",
        tr: "Yani kazananlar sadece en hızlı otomasyona geçenler değil, çıraklık ve yetiştirme modelini yeniden tasarlayanlar olacak.",
        breathGroups: [
          "So the winners aren't just the folks who automate fastest,",
          "they're the ones who redesign apprenticeship.",
        ],
      },
      {
        id: "dlg-c2-02-t6",
        speaker: "B",
        en: "One hundred percent. Taste, judgment, and knowing when the machine is confidently wrong, that's the moat now.",
        tr: "Yüzde yüz. Sağduyu, muhakeme ve makinenin ne zaman kendinden emin biçimde yanıldığını yakalayabilmek, asıl rekabet avantajı artık bu.",
        breathGroups: [
          "One hundred percent.",
          "Taste, judgment, and knowing when the machine is confidently wrong,",
          "that's the moat now.",
        ],
        keyExpression: {
          en: "that's the moat",
          tr: "asıl korunaklı rekabet avantajı budur",
        },
      },
    ],
    culturalNoteTr:
      "Amerikan podcast kültüründe entelektüel konular bile akademik bir kuru dille değil; 'hits a nerve', 'messy middle', 'million-dollar question' gibi canlı, ritmik konuşma kalıplarıyla tartışılır.",
  },
  {
    id: "dlg-c2-03",
    level: "C2",
    category: "pro",
    titleTr: "Kurumsal Sözleşme Madde Pazarlığı (Redlines)",
    settingTr: "San Francisco · Hukuk & satın alma görüşmesi",
    durationSec: 56,
    defaultUserRole: "B",
    speakers: {
      A: {
        name: "Diane",
        roleTr: "Kurumsal Avukat",
        gender: "F",
        preferredVoiceId: "en_US-lessac-medium",
      },
      B: {
        name: "Sam",
        roleTr: "Kurucu Ortak",
        gender: "M",
        preferredVoiceId: "en_US-ryan-medium",
      },
    },
    turns: [
      {
        id: "dlg-c2-03-t1",
        speaker: "A",
        en: "Thanks for jumping on, Sam. We're super close on the master agreement, there are just two redlines left before we can route it for signature.",
        tr: "Bağlandığın için sağ ol Sam. Ana hizmet sözleşmesinde sona çok yaklaştık, imzaya göndermeden önce sadece iki düzeltme maddesi kaldı.",
        breathGroups: [
          "Thanks for jumping on, Sam.",
          "We're super close on the master agreement,",
          "there are just two redlines left before we can route it for signature.",
        ],
        keyExpression: {
          en: "redlines / route it for signature",
          tr: "sözleşmedeki kırmızı revizyon maddeleri / imzaya yönlendirmek",
        },
      },
      {
        id: "dlg-c2-03-t2",
        speaker: "B",
        en: "Awesome, let's knock them out. I saw your note on the liability cap, and uncapped liability is a non-starter for our board, especially at this deal size.",
        tr: "Harika, ikisini de çözelim. Sorumluluk üst sınırıyla ilgili notunu gördüm, sınırsız sorumluluk bu anlaşma ölçeğinde yönetim kurulumuz için kesinlikle kabul edilemez bir kırmızı çizgi.",
        breathGroups: [
          "Awesome, let's knock them out.",
          "I saw your note on the liability cap,",
          "and uncapped liability is a non-starter for our board,",
          "especially at this deal size.",
        ],
        keyExpression: {
          en: "a non-starter",
          tr: "baştan kabul edilemez / kırmızı çizgi",
        },
      },
      {
        id: "dlg-c2-03-t3",
        speaker: "A",
        en: "I get that on general damages, totally reasonable. Our sticking point is data breaches, and our security team won't sign off on a standard twelve-month cap there.",
        tr: "Genel tazminatta bunu anlıyorum, gayet makul. Bizim takıldığımız nokta veri ihlalleri, güvenlik ekibimiz orada standart on iki aylık üst sınıra onay vermiyor.",
        breathGroups: [
          "I get that on general damages, totally reasonable.",
          "Our sticking point is data breaches,",
          "and our security team won't sign off on a standard twelve-month cap there.",
        ],
        keyExpression: {
          en: "sticking point",
          tr: "pazarlıkta tıkanılan pürüz noktası",
        },
      },
      {
        id: "dlg-c2-03-t4",
        speaker: "B",
        en: "Here's what we've done with Fortune five-hundred clients: keep general liability at twelve months of fees, and add a super-cap of two-x fees strictly for gross negligence or a confirmed data breach.",
        tr: "Fortune 500 müşterilerimizle şunu yaptık: genel sorumluluğu on iki aylık sözleşme bedelinde tutalım, yalnızca ağır ihmal veya doğrulanmış veri ihlali için bedelin iki katı özel bir üst sınır ekleyelim.",
        breathGroups: [
          "Here's what we've done with Fortune five-hundred clients:",
          "keep general liability at twelve months of fees,",
          "and add a super-cap of two-x fees strictly for gross negligence or a confirmed data breach.",
        ],
      },
      {
        id: "dlg-c2-03-t5",
        speaker: "A",
        en: "Two-x on breaches plus your cyber insurance certificate should get our CISO comfortable. What about the thirty-day convenience termination?",
        tr: "İhlallerde iki katı sınır artı siber sigorta sertifikanız güvenlik direktörümüzü rahatlatacaktır. Peki otuz günlük sebepsiz fesih maddesi ne olacak?",
        breathGroups: [
          "Two-x on breaches plus your cyber insurance certificate",
          "should get our CISO comfortable.",
          "What about the thirty-day convenience termination?",
        ],
      },
      {
        id: "dlg-c2-03-t6",
        speaker: "B",
        en: "We can't do termination for convenience in year one since we're waiving your onboarding fee, but we're happy to add a thirty-day cure period for any SLA miss. Sound fair?",
        tr: "Kurulum ücretinizi sildiğimiz için ilk yılda sebepsiz fesih koyamayız ama herhangi bir SLA ihlalinde otuz günlük telafi süresi eklemeye açığız. Adil mi?",
        breathGroups: [
          "We can't do termination for convenience in year one",
          "since we're waiving your onboarding fee,",
          "but we're happy to add a thirty-day cure period for any SLA miss.",
          "Sound fair?",
        ],
        keyExpression: {
          en: "waiving the fee / cure period",
          tr: "ücretten feragat etmek / sözleşmedeki hatayı düzeltme süresi",
        },
      },
    ],
    culturalNoteTr:
      "ABD B2B sözleşme pazarlıklarında avukatlar bile günlük iş İngilizcesi ('sticking point', 'non-starter', 'knock them out', 'super-cap') konuşur; katı hukuk metni sadece kağıtta kalır.",
  },
  {
    id: "dlg-c2-04",
    level: "C2",
    category: "pro",
    titleTr: "Kesinti Sonrası Suçlamasız Post-Mortem",
    settingTr: "Seattle · Mühendislik olay inceleme toplantısı",
    durationSec: 56,
    defaultUserRole: "A",
    speakers: {
      A: {
        name: "Rachel",
        roleTr: "Olay Lideri",
        gender: "F",
        preferredVoiceId: "en_US-lessac-medium",
      },
      B: {
        name: "Marcus",
        roleTr: "Altyapı Lideri",
        gender: "M",
        preferredVoiceId: "en_US-ryan-medium",
      },
    },
    turns: [
      {
        id: "dlg-c2-04-t1",
        speaker: "A",
        en: "Thanks everyone for hopping on. Quick reminder before we dig in: this is a blameless post-mortem. We're here to harden the system, not point fingers at whoever ran the deploy.",
        tr: "Katılan herkese teşekkürler. Detaylara girmeden kısa bir hatırlatma: bu suçlamasız bir kesinti incelemesi. Dağıtımı kimin tetiklediğine parmak sallamaya değil, sistemi sağlamlaştırmaya geldik.",
        breathGroups: [
          "Thanks everyone for hopping on.",
          "Quick reminder before we dig in: this is a blameless post-mortem.",
          "We're here to harden the system,",
          "not point fingers at whoever ran the deploy.",
        ],
        keyExpression: {
          en: "blameless post-mortem / point fingers",
          tr: "suçlamasız olay incelemesi / suçlu aramak",
        },
      },
      {
        id: "dlg-c2-04-t2",
        speaker: "B",
        en: "Appreciate that framing, Rachel. Walking through the timeline, the config push went out at two-oh-four, and our connection pool saturated within ninety seconds.",
        tr: "Bu çerçeve için sağ ol Rachel. Zaman çizelgesine bakınca yapılandırma güncellemesi iki sıfır dörtte çıktı ve doksan saniye içinde bağlantı havuzumuz doldu.",
        breathGroups: [
          "Appreciate that framing, Rachel.",
          "Walking through the timeline, the config push went out at two-oh-four,",
          "and our connection pool saturated within ninety seconds.",
        ],
      },
      {
        id: "dlg-c2-04-t3",
        speaker: "A",
        en: "What threw me off was why the canary didn't catch it. Why did a single bad flag make it all the way to hundred-percent traffic?",
        tr: "Beni asıl şaşırtan, kanarya dağıtımının bunu neden yakalamadığı oldu. Tek bir hatalı bayrak nasıl yüzde yüz trafiğe kadar ulaştı?",
        breathGroups: [
          "What threw me off was why the canary didn't catch it.",
          "Why did a single bad flag make it all the way to hundred-percent traffic?",
        ],
        keyExpression: {
          en: "What threw me off",
          tr: "Beni asıl şaşırtan / kafamı karıştıran şey",
        },
      },
      {
        id: "dlg-c2-04-t4",
        speaker: "B",
        en: "Good catch. Turns out feature flags bypass the canary pipeline completely and replicate globally in real time. Nobody had ever wired up an automatic rollback on error-rate spikes for flag changes.",
        tr: "Güzel yakaladın. Meğer özellik bayrakları kanarya hattını tamamen atlayıp gerçek zamanlı tüm sunuculara yayılıyormuş. Kimse bayrak değişikliklerinde hata oranı fırlayınca otomatik geri alma bağlamamış.",
        breathGroups: [
          "Good catch.",
          "Turns out feature flags bypass the canary pipeline completely",
          "and replicate globally in real time.",
          "Nobody had ever wired up an automatic rollback on error-rate spikes for flag changes.",
        ],
      },
      {
        id: "dlg-c2-04-t5",
        speaker: "A",
        en: "Okay, that's a massive systemic gap, not human error. Let's make progressive flag rollouts and an automated kill switch our top two P-zero action items this week.",
        tr: "Tamam, bu insan hatası değil devasa bir sistem açığı. Kademeli bayrak açılımını ve otomatik acil durdurma anahtarını bu haftanın ilk iki kritik aksiyon maddesi yapalım.",
        breathGroups: [
          "Okay, that's a massive systemic gap, not human error.",
          "Let's make progressive flag rollouts and an automated kill switch",
          "our top two P-zero action items this week.",
        ],
        keyExpression: {
          en: "systemic gap / kill switch",
          tr: "sistemsel açık / tek tuşla acil kesme anahtarı",
        },
      },
      {
        id: "dlg-c2-04-t6",
        speaker: "B",
        en: "On it. I'll own the kill switch with SRE and have a working dry run ready to demo by Thursday afternoon.",
        tr: "Bende. Acil kesme anahtarını SRE ekibiyle sahipleniyorum, perşembe öğleden sonra çalışan bir provasını göstermeye hazır edeceğim.",
        breathGroups: [
          "On it.",
          "I'll own the kill switch with SRE",
          "and have a working dry run ready to demo by Thursday afternoon.",
        ],
        keyExpression: {
          en: "On it / dry run",
          tr: "Bende, hemen ilgileniyorum / canlı öncesi tam prova",
        },
      },
    ],
    culturalNoteTr:
      "Silikon Vadisi ve Seattle teknoloji şirketlerinde 'blameless post-mortem' kültürü esastır: 'Kim hata yaptı?' yerine 'Sistem bu hatanın üretime çıkmasına neden izin verdi?' sorusu sorulur.",
  },
];
